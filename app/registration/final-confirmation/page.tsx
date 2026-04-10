'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useRegistration } from '@/lib/registration-context';
import { RegistrationLayout, StepPageHeader } from '@/components/registration/registration-layout';
import {
  PaymentDetailItem,
  formatPaymentMethod,
} from '@/components/registration/payment-support';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardSection,
  CardTitle,
} from '@/components/ui/card';
import { LoadingOverlay, LoadingScreen } from '@/components/ui/spinner';
import type {
  LivenessVerification,
  Payment,
  StudentAcademicVerification,
} from '@/types/database';
import {
  CheckCircle2,
  CreditCard,
  FileCheck2,
  ShieldCheck,
  Send,
} from 'lucide-react';

type CompletionResponse = {
  registrationToken: string;
  completedAt: string;
  sync: {
    status: 'skipped' | 'sent' | 'failed';
    message: string;
  };
};

export default function FinalConfirmationPage() {
  const {
    student,
    verificationState,
    isLoading,
    canAccessStep,
    refreshState,
  } = useRegistration();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [academicVerification, setAcademicVerification] =
    useState<StudentAcademicVerification | null>(null);
  const [livenessVerification, setLivenessVerification] =
    useState<LivenessVerification | null>(null);
  const [isFetching, setIsFetching] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!isLoading && verificationState?.completed_at) {
      router.replace('/registration/complete');
      return;
    }

    if (!isLoading && !canAccessStep(6)) {
      router.replace('/registration');
    }
  }, [isLoading, verificationState, canAccessStep, router]);

  useEffect(() => {
    async function fetchSummary() {
      if (!student?.id) return;

      setIsFetching(true);
      setError(null);

      try {
        const [paymentsResult, academicResult, livenessResult] = await Promise.all([
          supabase
            .from('payments')
            .select('*')
            .eq('student_id', student.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('student_academic_verifications')
            .select('*')
            .eq('student_id', student.id)
            .maybeSingle(),
          supabase
            .from('liveness_verifications')
            .select('*')
            .eq('student_id', student.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

        if (paymentsResult.error) {
          throw paymentsResult.error;
        }

        if (academicResult.error) {
          throw academicResult.error;
        }

        if (livenessResult.error) {
          throw livenessResult.error;
        }

        setPayments((paymentsResult.data || []) as Payment[]);
        setAcademicVerification(
          (academicResult.data as StudentAcademicVerification | null) || null
        );
        setLivenessVerification(
          (livenessResult.data as LivenessVerification | null) || null
        );
      } catch (err) {
        console.error('Final confirmation summary error:', err);
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load your registration summary.'
        );
      } finally {
        setIsFetching(false);
      }
    }

    fetchSummary();
  }, [student?.id, supabase]);

  const functionalPayment = useMemo(
    () =>
      payments.find(
        (payment) =>
          payment.payment_type === 'functional_fees' &&
          payment.status === 'completed'
      ) || null,
    [payments]
  );

  const guildPayment = useMemo(
    () =>
      payments.find(
        (payment) =>
          payment.payment_type === 'guild_fees' &&
          payment.status === 'completed'
      ) || null,
    [payments]
  );

  const readyToSubmit =
    !!functionalPayment &&
    !!guildPayment &&
    verificationState?.step_3_academic === 'completed' &&
    verificationState?.step_4_photo === 'completed' &&
    verificationState?.step_5_liveness === 'completed';

  async function submitRegistration() {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch('/api/registration/complete', {
        method: 'POST',
      });

      const data = (await response.json()) as CompletionResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Failed to complete registration.');
      }

      await refreshState();
      router.push('/registration/complete');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to complete registration.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading || isFetching) {
    return <LoadingScreen message="Preparing your final review..." />;
  }

  return (
    <RegistrationLayout
      currentStep={6}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
    >
      {isSubmitting && <LoadingOverlay message="Submitting registration..." />}

      <div className="space-y-6">
        <StepPageHeader
          title="Final Confirmation"
          description="Review everything one last time, then submit your registration to MUST."
          icon={<Send className="w-7 h-7" />}
        />

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card className="bg-gradient-to-br from-[var(--avocado-50)] to-white border-[var(--avocado-100)]">
          <CardContent className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-[var(--shadow-sm)]">
                <CheckCircle2 className="w-6 h-6 text-[var(--avocado-600)]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Ready to submit
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Submitting now will mark you as registered and generate your MUST
                  registration token.
                </p>
              </div>
            </div>

            <Alert variant="info" size="sm">
              If a university sync endpoint is configured, this submission will also
              send your registration record to the existing student system.
            </Alert>
          </CardContent>
        </Card>

        <Card variant="elevated">
          <CardHeader noBorder>
            <CardTitle size="sm">Payments Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <SummaryPaymentCard
              title="Functional Fees"
              payment={functionalPayment}
            />
            <SummaryPaymentCard title="Guild Fees" payment={guildPayment} />
          </CardContent>
        </Card>

        <Card variant="elevated">
          <CardHeader noBorder>
            <CardTitle size="sm">Verification Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <VerificationSummaryCard
              icon={<FileCheck2 className="w-5 h-5" />}
              title="Academic Results"
              status={
                verificationState?.step_3_academic === 'completed'
                  ? 'Verified'
                  : 'Incomplete'
              }
              tone={
                verificationState?.step_3_academic === 'completed'
                  ? 'success'
                  : 'warning'
              }
              details={[
                academicVerification?.s4_index_number
                  ? `S.4: ${academicVerification.s4_index_number}`
                  : 'S.4: Not provided',
                academicVerification?.s6_index_number
                  ? `S.6: ${academicVerification.s6_index_number}`
                  : 'S.6: Not provided',
                academicVerification?.verification_method
                  ? `Method: ${academicVerification.verification_method.replace('_', ' ')}`
                  : 'Method: Not captured',
              ]}
            />

            <VerificationSummaryCard
              icon={<ShieldCheck className="w-5 h-5" />}
              title="Identity Verification"
              status={
                verificationState?.step_4_photo === 'completed' &&
                verificationState?.step_5_liveness === 'completed'
                  ? 'Verified'
                  : 'Incomplete'
              }
              tone={
                verificationState?.step_4_photo === 'completed' &&
                verificationState?.step_5_liveness === 'completed'
                  ? 'success'
                  : 'warning'
              }
              details={[
                `ID Photo: ${
                  verificationState?.step_4_photo === 'completed'
                    ? 'Captured'
                    : 'Pending'
                }`,
                `Liveness: ${
                  verificationState?.step_5_liveness === 'completed'
                    ? 'Passed'
                    : 'Pending'
                }`,
                livenessVerification?.similarity_score != null
                  ? `Face match score: ${Math.round(
                      livenessVerification.similarity_score * 100
                    )}%`
                  : 'Face match score: Not available',
              ]}
            />
          </CardContent>
        </Card>

        <Card variant="bordered">
          <CardHeader>
            <CardTitle className="text-lg">Student Record Preview</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <PaymentDetailItem
              label="Student Name"
              value={student?.full_name || 'Unknown student'}
              emphasis
            />
            <PaymentDetailItem
              label="Email"
              value={student?.email || 'No email'}
            />
            <PaymentDetailItem
              label="Phone"
              value={student?.phone || 'No phone number'}
            />
            <PaymentDetailItem
              label="Application Number"
              value={student?.application_number || 'Not linked'}
            />
            <PaymentDetailItem
              label="Admission Number"
              value={student?.admission_number || 'Not linked'}
            />
            <PaymentDetailItem
              label="Programme"
              value={student?.program_name || 'Not linked'}
            />
            <PaymentDetailItem
              label="Faculty"
              value={student?.faculty || 'Not linked'}
            />
            <PaymentDetailItem
              label="Current Step"
              value={`Step ${verificationState?.current_step || 6} of 6`}
            />
          </CardContent>
        </Card>

        {!readyToSubmit && (
          <Alert variant="warning">
            One or more required records are still incomplete. Please return to the
            previous steps and finish them before final submission.
          </Alert>
        )}

        <Button
          size="xl"
          fullWidth
          onClick={submitRegistration}
          isLoading={isSubmitting}
          disabled={!readyToSubmit}
          rightIcon={<Send className="w-5 h-5" />}
        >
          Submit Registration
        </Button>
      </div>
    </RegistrationLayout>
  );
}

function SummaryPaymentCard({
  title,
  payment,
}: {
  title: string;
  payment: Payment | null;
}) {
  const metadata = (payment?.metadata || {}) as Record<string, unknown>;
  const reference =
    payment?.payment_reference || payment?.pesapal_tracking_id || payment?.pesapal_order_id;

  return (
    <Card className="bg-white border-[var(--border-subtle)]">
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--avocado-50)] flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-[var(--avocado-600)]" />
          </div>
          <div className="flex-1">
            <p className="font-semibold text-[var(--foreground)]">{title}</p>
            <p className="text-sm text-[var(--muted)]">
              {payment?.status === 'completed'
                ? 'Payment confirmed'
                : 'Payment record missing or incomplete'}
            </p>
          </div>
          <StatusPill
            label={payment?.status === 'completed' ? 'Paid' : 'Pending'}
            tone={payment?.status === 'completed' ? 'success' : 'warning'}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <PaymentDetailItem
            label="Total Paid"
            value={
              payment
                ? `${payment.currency} ${Number(payment.total_amount).toLocaleString()}`
                : 'Not available'
            }
            emphasis
          />
          <PaymentDetailItem
            label="Payment Method"
            value={formatPaymentMethod(
              typeof metadata.selected_method === 'string'
                ? metadata.selected_method
                : payment?.payment_method
            )}
          />
          <PaymentDetailItem
            label="Reference"
            value={reference || 'Not available'}
          />
          <PaymentDetailItem
            label="Settlement Account"
            value={
              typeof metadata.destination_account === 'string'
                ? metadata.destination_account
                : 'Not captured'
            }
          />
        </div>
      </CardContent>
    </Card>
  );
}

function VerificationSummaryCard({
  icon,
  title,
  status,
  tone,
  details,
}: {
  icon: ReactNode;
  title: string;
  status: string;
  tone: 'success' | 'warning';
  details: string[];
}) {
  return (
    <Card className="bg-white border-[var(--border-subtle)]">
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--avocado-50)] flex items-center justify-center text-[var(--avocado-600)]">
            {icon}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-[var(--foreground)]">{title}</p>
            <p className="text-sm text-[var(--muted)]">
              Review the captured verification evidence below.
            </p>
          </div>
          <StatusPill label={status} tone={tone} />
        </div>

        <div className="space-y-2">
          {details.map((detail) => (
            <CardSection key={detail} className="py-3">
              <p className="text-sm text-[var(--foreground-secondary)]">{detail}</p>
            </CardSection>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: 'success' | 'warning';
}) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        tone === 'success'
          ? 'bg-green-100 text-green-700'
          : 'bg-amber-100 text-amber-700'
      }`}
    >
      {label}
    </span>
  );
}
