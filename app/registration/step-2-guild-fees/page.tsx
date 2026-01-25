'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRegistration } from '@/lib/registration-context';
import { RegistrationLayout } from '@/components/registration/registration-layout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { LoadingScreen, LoadingOverlay } from '@/components/ui/spinner';
import { CreditCard, Smartphone, CheckCircle2, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Payment } from '@/types/database';

const PAYMENT_AMOUNT = 30000; // UGX
const SURCHARGE_PERCENT = 2.5;
const SURCHARGE = Math.round(PAYMENT_AMOUNT * (SURCHARGE_PERCENT / 100));
const TOTAL_AMOUNT = PAYMENT_AMOUNT + SURCHARGE;

export default function GuildFeesPage() {
  const { student, verificationState, isLoading, canAccessStep, refreshState } =
    useRegistration();
  const [payment, setPayment] = useState<Payment | null>(null);
  const [isInitiating, setIsInitiating] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
        .single();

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
          amount: PAYMENT_AMOUNT,
          surcharge: SURCHARGE,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to initiate payment');
      }

      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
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
        .single();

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

  return (
    <RegistrationLayout
      currentStep={2}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
    >
      {isInitiating && <LoadingOverlay message="Connecting to payment gateway..." />}

      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--foreground)]">
            Guild Fees Payment
          </h2>
          <p className="text-[var(--muted)] mt-1">
            Pay your student guild (HFB) fees to complete this step.
          </p>
        </div>

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Guild Info Card */}
        <Card variant="bordered" className="bg-[var(--flesh-100)]">
          <CardContent className="flex items-center gap-4 py-4">
            <div className="w-12 h-12 bg-[var(--avocado-100)] rounded-[var(--radius-md)] flex items-center justify-center">
              <Users className="w-6 h-6 text-[var(--avocado-700)]" />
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
        <Card variant="bordered">
          <CardHeader>
            <CardTitle className="text-lg">Payment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-[var(--border)]">
              <span className="text-[var(--muted)]">Guild Fees (HFB)</span>
              <span className="font-medium">UGX {PAYMENT_AMOUNT.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-[var(--border)]">
              <span className="text-[var(--muted)]">
                Service Charge ({SURCHARGE_PERCENT}%)
              </span>
              <span className="font-medium">UGX {SURCHARGE.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="font-semibold text-[var(--foreground)]">Total</span>
              <span className="text-xl font-bold text-[var(--avocado-700)]">
                UGX {TOTAL_AMOUNT.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Payment Methods */}
        <Card variant="default">
          <CardHeader>
            <CardTitle className="text-lg">Payment Method</CardTitle>
            <CardDescription>
              Select your preferred Mobile Money provider
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <PaymentMethodCard
                name="MTN MoMo"
                color="#ffcc00"
                textColor="#000"
                selected
              />
              <PaymentMethodCard
                name="Airtel Money"
                color="#ff0000"
                textColor="#fff"
              />
            </div>
            <p className="text-sm text-[var(--muted)] mt-4 text-center">
              Payments are processed through Pesapal&apos;s secure gateway.
            </p>
          </CardContent>
        </Card>

        {/* Status & Actions */}
        {isCompleted ? (
          <Card variant="success">
            <CardContent className="flex items-center gap-4 py-4">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
              <div>
                <p className="font-semibold text-green-800">Payment Successful</p>
                <p className="text-sm text-green-700">
                  Reference: {payment?.payment_reference || payment?.pesapal_tracking_id}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : isProcessing ? (
          <Card variant="warning">
            <CardContent className="py-4">
              <p className="font-semibold text-amber-800 mb-2">Payment Processing</p>
              <p className="text-sm text-amber-700 mb-4">
                Your payment is being processed. This may take a few moments.
              </p>
              <Button
                variant="secondary"
                onClick={checkPaymentStatus}
                isLoading={isChecking}
              >
                Check Status
              </Button>
            </CardContent>
          </Card>
        ) : isFailed ? (
          <Card variant="error">
            <CardContent className="py-4">
              <p className="font-semibold text-red-800 mb-2">Payment Failed</p>
              <p className="text-sm text-red-700 mb-4">
                Your payment could not be processed. Please try again.
              </p>
              <Button onClick={initiatePayment} isLoading={isInitiating}>
                Retry Payment
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Button
            size="lg"
            className="w-full"
            onClick={initiatePayment}
            isLoading={isInitiating}
            leftIcon={<CreditCard className="w-5 h-5" />}
          >
            Pay UGX {TOTAL_AMOUNT.toLocaleString()}
          </Button>
        )}

        {/* Continue button if completed */}
        {isCompleted && (
          <Button
            size="lg"
            className="w-full"
            onClick={() => router.push('/registration/step-3-academic-verification')}
          >
            Continue to Academic Verification
          </Button>
        )}
      </div>
    </RegistrationLayout>
  );
}

function PaymentMethodCard({
  name,
  color,
  textColor,
  selected = false,
}: {
  name: string;
  color: string;
  textColor: string;
  selected?: boolean;
}) {
  return (
    <div
      className={`
        p-4 rounded-[var(--radius-md)] border-2 flex items-center justify-center gap-2
        ${selected ? 'border-[var(--avocado-500)]' : 'border-[var(--border)]'}
        cursor-pointer transition-all hover:border-[var(--avocado-300)]
      `}
    >
      <Smartphone
        className="w-5 h-5"
        style={{ color: selected ? color : 'var(--muted)' }}
      />
      <span
        className={`font-medium ${selected ? 'text-[var(--foreground)]' : 'text-[var(--muted)]'}`}
      >
        {name}
      </span>
    </div>
  );
}
