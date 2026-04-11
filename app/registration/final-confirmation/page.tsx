'use client';

import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useRegistration } from '@/lib/registration-context';
import {
  RegistrationLayout,
  StepPageHeader,
} from '@/components/registration/registration-layout';
import {
  PaymentDetailItem,
  formatPaymentMethod,
} from '@/components/registration/payment-support';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardSection, CardTitle } from '@/components/ui/card';
import { LoadingOverlay, LoadingScreen } from '@/components/ui/spinner';
import type {
  LivenessVerification,
  Payment,
  StudentAcademicVerification,
} from '@/types/database';
import {
  CreditCard,
  FileCheck2,
  Send,
  ShieldCheck,
  Sparkles,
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

        if (paymentsResult.error) throw paymentsResult.error;
        if (academicResult.error) throw academicResult.error;
        if (livenessResult.error) throw livenessResult.error;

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

  const academicReady = verificationState?.step_3_academic === 'completed';
  const identityReady =
    verificationState?.step_4_photo === 'completed' &&
    verificationState?.step_5_liveness === 'completed';

  const readyToSubmit =
    !!functionalPayment && !!guildPayment && academicReady && identityReady;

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
          description="Review every requirement one more time, then submit your completed registration to MUST."
          icon={<Send className="w-7 h-7" />}
        />

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card className="overflow-hidden border-[var(--avocado-100)] bg-[radial-gradient(circle_at_top_left,rgba(240,249,240,0.96),rgba(255,255,255,0.96)_54%)]">
          <CardContent className="grid gap-6 lg:grid-cols-[1.18fr,0.82fr]">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--avocado-200)] bg-white/85 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--avocado-700)]">
                Final checkpoint
              </div>
              <div>
                <h3 className="text-[26px] font-semibold tracking-tight text-[var(--foreground)]">
                  You&apos;re one step away from a completed MUST registration.
                </h3>
                <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[var(--foreground-secondary)]">
                  Submitting here will mark the student record as registered,
                  generate the registration token, and optionally sync the final
                  registration payload to the university&apos;s existing system.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-sm text-[var(--foreground-secondary)]">
                <div className="rounded-full border border-white/80 bg-white/85 px-3 py-2 shadow-[var(--shadow-xs)]">
                  Registration token generated on submit
                </div>
                <div className="rounded-full border border-white/80 bg-white/85 px-3 py-2 shadow-[var(--shadow-xs)]">
                  Payment and verification audit preserved
                </div>
              </div>
            </div>

            <div className="grid gap-3">
              <SummaryStat
                icon={<CreditCard className="w-5 h-5" />}
                label="Payments"
                value={functionalPayment && guildPayment ? 'Complete' : 'Needs attention'}
                tone={functionalPayment && guildPayment ? 'success' : 'warning'}
              />
              <SummaryStat
                icon={<FileCheck2 className="w-5 h-5" />}
                label="Academic verification"
                value={academicReady ? 'Verified' : 'Incomplete'}
                tone={academicReady ? 'success' : 'warning'}
              />
              <SummaryStat
                icon={<ShieldCheck className="w-5 h-5" />}
                label="Identity verification"
                value={identityReady ? 'Verified' : 'Incomplete'}
                tone={identityReady ? 'success' : 'warning'}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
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
                status={academicReady ? 'Verified' : 'Incomplete'}
                tone={academicReady ? 'success' : 'warning'}
                details={[
                  academicVerification?.s4_index_number
                    ? `S.4 index: ${academicVerification.s4_index_number}`
                    : 'S.4 index: Not provided',
                  academicVerification?.s6_index_number
                    ? `S.6 index: ${academicVerification.s6_index_number}`
                    : 'S.6 index: Not provided',
                  academicVerification?.verification_method
                    ? `Method: ${formatVerificationMethod(
                        academicVerification.verification_method
                      )}`
                    : 'Method: Not captured',
                ]}
              />

              <VerificationSummaryCard
                icon={<ShieldCheck className="w-5 h-5" />}
                title="Identity Verification"
                status={identityReady ? 'Verified' : 'Incomplete'}
                tone={identityReady ? 'success' : 'warning'}
                details={[
                  `ID photo: ${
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
        </div>

        <Card variant="elevated">
          <CardHeader noBorder>
            <CardTitle size="sm">Student Record Preview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
            </div>

            <CardSection className="rounded-[var(--radius-lg)] border border-[var(--avocado-100)] bg-[var(--avocado-25)] px-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[var(--avocado-700)] shadow-[var(--shadow-xs)]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Submission outcome
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                    Once submitted, the student will receive a registration token
                    and the record will be ready for downstream sync or exam-card
                    integration.
                  </p>
                </div>
              </div>
            </CardSection>
          </CardContent>
        </Card>

        {!readyToSubmit && (
          <Alert variant="warning">
            One or more required records are still incomplete. Please return to
            the previous steps and finish them before final submission.
          </Alert>
        )}

        <Card className="overflow-hidden border-[var(--avocado-100)] bg-[linear-gradient(135deg,rgba(255,255,255,0.98),rgba(240,253,244,0.95))]">
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Ready to submit
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Final submission will mark this student as registered in the
                  portal.
                </p>
              </div>

              <div
                className={`rounded-full px-4 py-2 text-sm font-medium ${
                  readyToSubmit
                    ? 'bg-green-100 text-green-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {readyToSubmit ? 'All checks complete' : 'Missing required items'}
              </div>
            </div>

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
          </CardContent>
        </Card>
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
    payment?.payment_reference ||
    payment?.pesapal_tracking_id ||
    payment?.pesapal_order_id;

  return (
    <Card className="border-[var(--border-subtle)] bg-white">
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--avocado-50)] text-[var(--avocado-600)]">
            <CreditCard className="w-5 h-5" />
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
    <Card className="border-[var(--border-subtle)] bg-white">
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--avocado-50)] text-[var(--avocado-600)]">
            {icon}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-[var(--foreground)]">{title}</p>
            <p className="text-sm text-[var(--muted)]">
              Review the captured evidence for this verification requirement.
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

function SummaryStat({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  tone: 'success' | 'warning';
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-white/80 bg-white/85 p-4 shadow-[var(--shadow-xs)]">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--avocado-50)] text-[var(--avocado-700)]">
          {icon}
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
            {label}
          </p>
          <p
            className={`mt-1 text-sm font-semibold ${
              tone === 'success' ? 'text-green-700' : 'text-amber-700'
            }`}
          >
            {value}
          </p>
        </div>
      </div>
    </div>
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

function formatVerificationMethod(method: string) {
  return method
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
