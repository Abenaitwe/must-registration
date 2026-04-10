'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRegistration } from '@/lib/registration-context';
import { RegistrationLayout, StepPageHeader } from '@/components/registration/registration-layout';
import {
  PaymentDetailItem,
  PaymentMethodOption,
  formatPaymentMethod,
} from '@/components/registration/payment-support';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardSection,
} from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { LoadingScreen, LoadingOverlay } from '@/components/ui/spinner';
import { CheckCircle2, Users, ArrowRight, Shield } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Payment } from '@/types/database';
import { calculatePaymentAmount, getPaymentConfig } from '@/lib/payments/config';

const paymentConfig = getPaymentConfig('guild_fees');
const paymentAmounts = calculatePaymentAmount('guild_fees');

export default function GuildFeesPage() {
  const { student, verificationState, isLoading, canAccessStep, refreshState } =
    useRegistration();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [isInitiating, setIsInitiating] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<'mtn' | 'airtel'>('mtn');
  const router = useRouter();
  const supabase = createClient();

  // Guard: Check if user can access this step
  useEffect(() => {
    if (!isLoading && !canAccessStep(2)) {
      router.replace('/registration');
    }
  }, [isLoading, canAccessStep, router]);

  // Fetch existing payment if any
  useEffect(() => {
    async function fetchPayment() {
      if (!student?.id) return;

      const { data } = await supabase
        .from('payments')
        .select('*')
        .eq('student_id', student.id)
        .eq('payment_type', 'guild_fees')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        setPayment(data);
      }
    }

    fetchPayment();
  }, [student?.id, supabase]);

  // Check if already completed
  useEffect(() => {
    if (verificationState?.step_2_guild_fees === 'completed') {
      router.replace('/registration/step-3-academic-verification');
    }
  }, [verificationState, router]);

  async function initiatePayment() {
    if (!student) return;

    setIsInitiating(true);
    setError(null);

    try {
      const response = await fetch('/api/pesapal/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: student.id,
          paymentType: 'guild_fees',
          amount: paymentAmounts.baseAmount,
          surcharge: paymentAmounts.surcharge,
          paymentMethod: selectedMethod,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to initiate payment');
      }

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        throw new Error(
          'Payment session was created but no checkout link was returned. Please try again.'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initiate payment');
    } finally {
      setIsInitiating(false);
    }
  }

  async function checkPaymentStatus() {
    if (!payment?.pesapal_order_id) return;

    setIsChecking(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/pesapal/status?orderId=${payment.pesapal_order_id}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to check payment status');
      }

      await refreshState();

      const { data: updatedPayment } = await supabase
        .from('payments')
        .select('*')
        .eq('id', payment.id)
        .maybeSingle();

      if (updatedPayment) {
        const paymentData = updatedPayment as Payment;
        setPayment(paymentData);

        if (paymentData.status === 'completed') {
          router.push('/registration/step-3-academic-verification');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check payment status');
    } finally {
      setIsChecking(false);
    }
  }

  if (isLoading) {
    return <LoadingScreen message="Loading payment information..." />;
  }

  const isPending = !payment || payment.status === 'pending';
  const isProcessing = payment?.status === 'processing';
  const isCompleted = payment?.status === 'completed';
  const isFailed = payment?.status === 'failed';
  const paymentMetadata = (payment?.metadata || {}) as Record<string, unknown>;
  const selectedMethodLabel = formatPaymentMethod(
    typeof paymentMetadata.selected_method === 'string'
      ? paymentMetadata.selected_method
      : selectedMethod
  );
  const transactionReference =
    payment?.payment_reference || payment?.pesapal_tracking_id || payment?.pesapal_order_id;

  return (
    <RegistrationLayout
      currentStep={2}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
    >
      {isInitiating && <LoadingOverlay message="Connecting to payment gateway..." />}

      <div className="space-y-6">
        {/* Page Header */}
        <StepPageHeader
          title="Guild Fees Payment"
          description="Pay your student guild (HFB) fees to complete this step."
          icon={<Users className="w-7 h-7" />}
        />

        {/* Error Alert */}
        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card className="bg-gradient-to-br from-[var(--flesh-50)] to-white border-[var(--flesh-200)]">
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-[var(--flesh-700)]">
                  Fee Destination
                </p>
                <h3 className="mt-1 text-xl font-semibold text-[var(--foreground)]">
                  {paymentConfig.name}
                </h3>
                <p className="mt-2 max-w-xl text-sm text-[var(--muted)]">
                  {paymentConfig.purpose}
                </p>
              </div>
              <div className="rounded-[var(--radius-lg)] bg-white px-4 py-3 shadow-[var(--shadow-sm)]">
                <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                  Amount Due
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--avocado-700)]">
                  UGX {paymentAmounts.totalAmount.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <PaymentDetailItem
                label="Beneficiary"
                value={paymentConfig.beneficiary}
                emphasis
              />
              <PaymentDetailItem
                label="Settlement Account"
                value={`${paymentConfig.destinationAccountLabel} - ${paymentConfig.destinationAccountHint}`}
              />
            </div>

            <Alert variant="info" size="sm">
              {paymentConfig.separationNote}
            </Alert>
          </CardContent>
        </Card>

        {/* Success State */}
        {isCompleted && (
          <Card variant="success">
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-green-800">Payment Successful</p>
                  <p className="text-sm text-green-700">
                    Your guild fees have been confirmed.
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <PaymentDetailItem
                  label="Payment Method"
                  value={selectedMethodLabel}
                />
                <PaymentDetailItem
                  label="Reference"
                  value={transactionReference || 'Awaiting reference'}
                  emphasis
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Processing State */}
        {isProcessing && (
          <Card variant="warning">
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                  <div className="w-5 h-5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
                </div>
                <div>
                  <p className="font-semibold text-amber-800">Payment Processing</p>
                  <p className="text-sm text-amber-700">
                    Pesapal has received your request and we are waiting for final confirmation.
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <PaymentDetailItem
                  label="Payment Method"
                  value={selectedMethodLabel}
                />
                <PaymentDetailItem
                  label="Tracking Reference"
                  value={transactionReference || 'Pending gateway reference'}
                  emphasis
                />
              </div>
              <Button
                variant="secondary"
                onClick={checkPaymentStatus}
                isLoading={isChecking}
                fullWidth
              >
                Check Payment Status
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Failed State */}
        {isFailed && (
          <Card variant="error">
            <CardContent className="space-y-4">
              <p className="font-semibold text-red-800">Payment Failed</p>
              <p className="text-sm text-red-700">
                Your payment could not be processed. Please try again.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <PaymentDetailItem
                  label="Payment Method"
                  value={selectedMethodLabel}
                />
                <PaymentDetailItem
                  label="Last Reference"
                  value={transactionReference || 'No reference captured'}
                />
              </div>
              <Button onClick={initiatePayment} isLoading={isInitiating} fullWidth>
                Retry Payment
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Payment Form - Only show when pending */}
        {isPending && (
          <>
            {/* Guild Info Card */}
            <Card className="bg-gradient-to-br from-[var(--flesh-50)] to-[var(--avocado-50)] border-[var(--flesh-200)]">
              <CardContent className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white rounded-[var(--radius-md)] flex items-center justify-center shadow-[var(--shadow-sm)]">
                  <Users className="w-6 h-6 text-[var(--avocado-600)]" />
                </div>
                <div>
                  <p className="font-semibold text-[var(--foreground)]">
                    MUST Students Guild
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    Your membership supports student activities and welfare
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Payment Summary Card */}
            <Card variant="elevated">
              <CardHeader noBorder>
                <CardTitle size="sm">Payment Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <CardSection>
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--muted)]">{paymentConfig.name}</span>
                    <span className="font-medium">
                      UGX {paymentAmounts.baseAmount.toLocaleString()}
                    </span>
                  </div>
                </CardSection>
                <CardSection>
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--muted)]">
                      Service Charge ({paymentConfig.surchargePercent}%)
                    </span>
                    <span className="font-medium">
                      UGX {paymentAmounts.surcharge.toLocaleString()}
                    </span>
                  </div>
                </CardSection>
                <div className="flex justify-between items-center pt-4">
                  <span className="text-lg font-semibold text-[var(--foreground)]">Total</span>
                  <span className="text-2xl font-bold text-[var(--avocado-700)]">
                    UGX {paymentAmounts.totalAmount.toLocaleString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Payment Method Selection */}
            <Card>
              <CardHeader noBorder>
                <CardTitle size="sm">Select Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <PaymentMethodOption
                  name="MTN Mobile Money"
                  icon="mtn"
                  selected={selectedMethod === 'mtn'}
                  onClick={() => setSelectedMethod('mtn')}
                />
                <PaymentMethodOption
                  name="Airtel Money"
                  icon="airtel"
                  selected={selectedMethod === 'airtel'}
                  onClick={() => setSelectedMethod('airtel')}
                />
                
                {/* Security note */}
                <div className="flex items-center gap-2 pt-3 text-[var(--muted)]">
                  <Shield className="w-4 h-4" />
                  <p className="text-xs">
                    Secured by Pesapal. Your payment details are encrypted.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Pay Button */}
            <Button
              size="xl"
              fullWidth
              onClick={initiatePayment}
              isLoading={isInitiating}
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              Pay UGX {paymentAmounts.totalAmount.toLocaleString()}
            </Button>
          </>
        )}

        {/* Continue button if completed */}
        {isCompleted && (
          <Button
            size="xl"
            fullWidth
            onClick={() => router.push('/registration/step-3-academic-verification')}
            rightIcon={<ArrowRight className="w-5 h-5" />}
          >
            Continue to Academic Verification
          </Button>
        )}
      </div>
    </RegistrationLayout>
  );
}
