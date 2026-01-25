import { NextRequest, NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { getTransactionStatus } from '@/lib/pesapal';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const orderId = searchParams.get('orderId');

  if (!orderId) {
    return NextResponse.json({ error: 'Order ID required' }, { status: 400 });
  }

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

    // Fetch payment record
    const { data: payment, error: paymentError } = await supabase
      .from('payments')
      .select('*, students!inner(*)')
      .eq('pesapal_order_id', orderId)
      .single();

    if (paymentError || !payment) {
      return NextResponse.json({ error: 'Payment not found' }, { status: 404 });
    }

    const paymentRecord = payment as {
      id: string;
      status: string;
      payment_reference: string;
      payment_method: string;
      pesapal_tracking_id: string;
      payment_type: string;
      student_id: string;
      students: { user_id: string };
    };

    // Verify payment belongs to user's student
    if (paymentRecord.students.user_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // If already completed or failed, return current status
    if (paymentRecord.status === 'completed' || paymentRecord.status === 'failed') {
      return NextResponse.json({
        status: paymentRecord.status,
        paymentReference: paymentRecord.payment_reference,
        paymentMethod: paymentRecord.payment_method,
      });
    }

    // Check status with Pesapal
    if (!paymentRecord.pesapal_tracking_id) {
      return NextResponse.json({
        status: paymentRecord.status,
        message: 'Payment not yet processed by gateway',
      });
    }

    const transactionStatus = await getTransactionStatus(
      paymentRecord.pesapal_tracking_id
    );

    // Map status
    let status: string = 'pending';

    switch (transactionStatus.status_code) {
      case 0:
        status = 'failed';
        break;
      case 1:
        status = 'completed';
        break;
      case 2:
        status = 'failed';
        break;
      case 3:
        status = 'cancelled';
        break;
      default:
        status = 'processing';
    }

    // Update payment record
    await adminClient
      .from('payments')
      .update({
        status,
        payment_method: transactionStatus.payment_method,
        payment_reference: transactionStatus.confirmation_code,
      } as never)
      .eq('id', paymentRecord.id);

    // Update verification state if completed
    if (status === 'completed') {
      const stepField =
        paymentRecord.payment_type === 'functional_fees'
          ? 'step_1_functional_fees'
          : 'step_2_guild_fees';

      const nextStep = paymentRecord.payment_type === 'functional_fees' ? 2 : 3;

      await adminClient
        .from('verification_states')
        .update({
          [stepField]: 'completed',
          current_step: nextStep,
        } as never)
        .eq('student_id', paymentRecord.student_id);
    }

    return NextResponse.json({
      status,
      paymentReference: transactionStatus.confirmation_code,
      paymentMethod: transactionStatus.payment_method,
      description: transactionStatus.payment_status_description,
    });
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { error: 'Failed to check status' },
      { status: 500 }
    );
  }
}
