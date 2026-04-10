import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { getTransactionStatus } from '@/lib/pesapal';

// IPN (Instant Payment Notification) handler
// Called by Pesapal when payment status changes
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { OrderTrackingId, OrderMerchantReference, OrderNotificationType } = body;

    console.log('IPN received:', {
      OrderTrackingId,
      OrderMerchantReference,
      OrderNotificationType,
    });

    if (!OrderTrackingId || !OrderMerchantReference) {
      return NextResponse.json(
        {
          orderNotificationType: 'IPNCHANGE',
          orderTrackingId: OrderTrackingId,
          orderMerchantReference: OrderMerchantReference,
          status: 400,
        },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();

    // Fetch payment record
    const { data: payment, error: paymentError } = await adminClient
      .from('payments')
      .select('*')
      .eq('pesapal_order_id', OrderMerchantReference)
      .single();

    if (paymentError || !payment) {
      console.error('Payment not found for IPN:', OrderMerchantReference);
      return NextResponse.json(
        {
          orderNotificationType: 'IPNCHANGE',
          orderTrackingId: OrderTrackingId,
          orderMerchantReference: OrderMerchantReference,
          status: 404,
        },
        { status: 200 } // Return 200 to acknowledge receipt
      );
    }

    // Get transaction status from Pesapal
    const transactionStatus = await getTransactionStatus(OrderTrackingId);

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
        ipn_received_at: new Date().toISOString(),
        metadata: {
          ...(paymentRecord.metadata || {}),
          pesapal_status: transactionStatus.payment_status_description,
          payment_account: transactionStatus.payment_account,
          ipn_notification_type: OrderNotificationType,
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

    if (status === 'completed') {
      const nextStep = paymentRecord.payment_type === 'functional_fees' ? 2 : 3;
      updateData.current_step = nextStep;
    }

    await adminClient
      .from('verification_states')
      .update(updateData as never)
      .eq('student_id', paymentRecord.student_id);

    // Return acknowledgment
    return NextResponse.json({
      orderNotificationType: 'IPNCHANGE',
      orderTrackingId: OrderTrackingId,
      orderMerchantReference: OrderMerchantReference,
      status: 200,
    });
  } catch (error) {
    console.error('IPN error:', error);
    return NextResponse.json(
      { error: 'Internal server error', status: 500 },
      { status: 200 } // Return 200 to acknowledge receipt
    );
  }
}

// Handle GET requests for IPN verification
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const OrderTrackingId = searchParams.get('OrderTrackingId');
  const OrderMerchantReference = searchParams.get('OrderMerchantReference');

  if (OrderTrackingId && OrderMerchantReference) {
    // Convert to POST-like handling
    const fakeRequest = new NextRequest(request.url, {
      method: 'POST',
      body: JSON.stringify({
        OrderTrackingId,
        OrderMerchantReference,
        OrderNotificationType: 'IPNCHANGE',
      }),
    });
    return POST(fakeRequest);
  }

  return NextResponse.json({ status: 'IPN endpoint active' });
}
