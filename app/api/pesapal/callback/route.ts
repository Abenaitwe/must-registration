import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { getTransactionStatus } from '@/lib/pesapal';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const orderTrackingId = searchParams.get('OrderTrackingId');
  const orderMerchantReference = searchParams.get('OrderMerchantReference');

  if (!orderTrackingId || !orderMerchantReference) {
    return NextResponse.redirect(
      new URL('/registration?error=invalid_callback', request.url)
    );
  }

  try {
    const adminClient = createAdminClient();

    // Fetch payment record
    const { data: payment, error: paymentError } = await adminClient
      .from('payments')
      .select('*, students!inner(*)')
      .eq('pesapal_order_id', orderMerchantReference)
      .single();

    if (paymentError || !payment) {
      console.error('Payment not found:', paymentError);
      return NextResponse.redirect(
        new URL('/registration?error=payment_not_found', request.url)
      );
    }

    // Get transaction status from Pesapal
    const transactionStatus = await getTransactionStatus(orderTrackingId);

    // Map Pesapal status codes to our status
    let status: string = 'pending';

    switch (transactionStatus.status_code) {
      case 0: // INVALID
        status = 'failed';
        break;
      case 1: // COMPLETED
        status = 'completed';
        break;
      case 2: // FAILED
        status = 'failed';
        break;
      case 3: // REVERSED
        status = 'cancelled';
        break;
      default:
        status = 'processing';
    }

    const paymentRecord = payment as {
      id: string;
      payment_type: string;
      student_id: string;
      metadata?: Record<string, unknown>;
    };

    // Update payment record
    await adminClient
      .from('payments')
      .update({
        status,
        payment_method: transactionStatus.payment_method,
        payment_reference: transactionStatus.confirmation_code,
        callback_received_at: new Date().toISOString(),
        metadata: {
          ...(paymentRecord.metadata || {}),
          pesapal_status: transactionStatus.payment_status_description,
          payment_account: transactionStatus.payment_account,
        },
      } as never)
      .eq('id', paymentRecord.id);

    // Update verification state
    const stepField =
      paymentRecord.payment_type === 'functional_fees'
        ? 'step_1_functional_fees'
        : 'step_2_guild_fees';

    const updateData: Record<string, unknown> = {
      [stepField]: status === 'completed' ? 'completed' : status === 'failed' ? 'failed' : 'processing',
    };

    // Advance to next step if completed
    if (status === 'completed') {
      const nextStep = paymentRecord.payment_type === 'functional_fees' ? 2 : 3;
      updateData.current_step = nextStep;
    }

    await adminClient
      .from('verification_states')
      .update(updateData as never)
      .eq('student_id', paymentRecord.student_id);

    // Redirect based on payment type and status
    let redirectPath = '/registration';
    if (status === 'completed') {
      redirectPath =
        paymentRecord.payment_type === 'functional_fees'
          ? '/registration/step-2-guild-fees'
          : '/registration/step-3-academic-verification';
    } else if (status === 'failed') {
      redirectPath =
        paymentRecord.payment_type === 'functional_fees'
          ? '/registration/step-1-functional-fees?error=payment_failed'
          : '/registration/step-2-guild-fees?error=payment_failed';
    }

    return NextResponse.redirect(new URL(redirectPath, request.url));
  } catch (error) {
    console.error('Callback error:', error);
    return NextResponse.redirect(
      new URL('/registration?error=callback_error', request.url)
    );
  }
}
