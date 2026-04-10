import { NextRequest, NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { getNotificationId, submitOrder, PAYMENT_CONFIG } from '@/lib/pesapal';
import { v4 as uuidv4 } from 'uuid';
import type { PaymentType } from '@/types/database';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const adminClient = createAdminClient();

    // Verify user is authenticated
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { studentId, paymentType, amount, surcharge, paymentMethod } = body;

    if (!studentId || !paymentType || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (
      paymentType !== 'functional_fees' &&
      paymentType !== 'guild_fees'
    ) {
      return NextResponse.json({ error: 'Invalid payment type' }, { status: 400 });
    }

    if (
      paymentMethod &&
      paymentMethod !== 'mtn' &&
      paymentMethod !== 'airtel'
    ) {
      return NextResponse.json(
        { error: 'Invalid payment method' },
        { status: 400 }
      );
    }

    // Verify student belongs to user
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .eq('user_id', user.id)
      .single();

    if (studentError || !student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const studentRecord = student as { id: string; email: string; phone: string; full_name: string };

    // Check for existing pending/processing payment
    const { data: existingPayment } = await supabase
      .from('payments')
      .select('id, pesapal_order_id, status, metadata')
      .eq('student_id', studentId)
      .eq('payment_type', paymentType)
      .in('status', ['pending', 'processing'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPayment) {
      const existingRecord = existingPayment as {
        id: string;
        pesapal_order_id: string;
        status: string;
        metadata?: { redirect_url?: string };
      };
      if (existingRecord.pesapal_order_id) {
        // Return existing payment redirect URL
        return NextResponse.json({
          message: 'Payment already initiated',
          paymentId: existingRecord.id,
          status: existingRecord.status,
          redirectUrl: existingRecord.metadata?.redirect_url || null,
        });
      }
    }

    const orderId = uuidv4();
    const totalAmount = amount + (surcharge || 0);
    const typedPaymentType = paymentType as PaymentType;
    const config = PAYMENT_CONFIG[typedPaymentType];
    const appUrl = new URL(request.url).origin;
    const notificationId = await getNotificationId(appUrl);

    // Create payment record
    const { data: payment, error: paymentError } = await adminClient
      .from('payments')
      .insert({
        student_id: studentId,
        payment_type: paymentType,
        pesapal_order_id: orderId,
        amount,
        service_surcharge: surcharge || 0,
        total_amount: totalAmount,
        currency: 'UGX',
        status: 'pending',
        metadata: {
          purpose: config.purpose,
          beneficiary: config.beneficiary,
          destination_account: config.destinationAccountLabel,
          selected_method: paymentMethod || null,
        },
      } as never)
      .select()
      .single();

    if (paymentError) {
      console.error('Payment insert error:', paymentError);
      return NextResponse.json(
        { error: 'Failed to create payment record' },
        { status: 500 }
      );
    }

    const paymentRecord = payment as { id: string };

    // Update verification state to processing
    const stepField =
      paymentType === 'functional_fees'
        ? 'step_1_functional_fees'
        : 'step_2_guild_fees';

    await adminClient
      .from('verification_states')
      .update({ [stepField]: 'processing' } as never)
      .eq('student_id', studentId);

    // Submit order to Pesapal
    try {
      const pesapalResponse = await submitOrder({
        id: orderId,
        currency: 'UGX',
        amount: totalAmount,
        description: config.description,
        callback_url: `${appUrl}/api/pesapal/callback`,
        notification_id: notificationId,
        billing_address: {
          email_address: studentRecord.email,
          phone_number: studentRecord.phone || undefined,
          first_name: studentRecord.full_name.split(' ')[0],
          last_name: studentRecord.full_name.split(' ').slice(1).join(' ') || undefined,
          country_code: 'UG',
        },
      });

      // Update payment with tracking ID
      await adminClient
        .from('payments')
        .update({
          pesapal_tracking_id: pesapalResponse.order_tracking_id,
          status: 'processing',
          metadata: {
            purpose: config.purpose,
            beneficiary: config.beneficiary,
            destination_account: config.destinationAccountLabel,
            selected_method: paymentMethod || null,
            redirect_url: pesapalResponse.redirect_url,
          },
        } as never)
        .eq('id', paymentRecord.id);

      return NextResponse.json({
        paymentId: paymentRecord.id,
        orderId: orderId,
        trackingId: pesapalResponse.order_tracking_id,
        redirectUrl: pesapalResponse.redirect_url,
      });
    } catch (pesapalError) {
      console.error('Pesapal error:', pesapalError);

      // Mark payment as failed
      await adminClient
        .from('payments')
        .update({
          status: 'failed',
          metadata: {
            purpose: config.purpose,
            beneficiary: config.beneficiary,
            destination_account: config.destinationAccountLabel,
            selected_method: paymentMethod || null,
            error:
              pesapalError instanceof Error
                ? pesapalError.message
                : 'Payment gateway error',
          },
        } as never)
        .eq('id', paymentRecord.id);

      await adminClient
        .from('verification_states')
        .update({ [stepField]: 'failed' } as never)
        .eq('student_id', studentId);

      return NextResponse.json(
        {
          error:
            pesapalError instanceof Error
              ? pesapalError.message
              : 'Payment gateway error',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Initiate payment error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
