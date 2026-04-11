'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useRegistration } from '@/lib/registration-context';
import {
  RegistrationLayout as RegistrationShell,
  StepPageHeader,
} from '@/components/registration/registration-layout';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingOverlay, LoadingScreen } from '@/components/ui/spinner';
import type { AdmissionRecord } from '@/types/database';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  FileBadge2,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export default function AdmissionAccessPage() {
  const { student, isLoading, refreshState } = useRegistration();
  const [applicationNumber, setApplicationNumber] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [matchedAdmission, setMatchedAdmission] = useState<AdmissionRecord | null>(
    null
  );
  const [isSearching, setIsSearching] = useState(false);
  const [isLinking, setIsLinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const normalizedApplicationNumber = useMemo(
    () => applicationNumber.trim().toUpperCase(),
    [applicationNumber]
  );
  const normalizedAdmissionNumber = useMemo(
    () => admissionNumber.trim().toUpperCase(),
    [admissionNumber]
  );

  async function searchAdmissionRecord() {
    if (!normalizedApplicationNumber && !normalizedAdmissionNumber) {
      setError('Enter your application number, admission number, or both.');
      return;
    }

    setIsSearching(true);
    setError(null);
    setMatchedAdmission(null);

    try {
      let query = supabase.from('admission_records').select('*');

      if (normalizedApplicationNumber && normalizedAdmissionNumber) {
        query = query
          .eq('application_number', normalizedApplicationNumber)
          .eq('admission_number', normalizedAdmissionNumber);
      } else if (normalizedApplicationNumber) {
        query = query.eq('application_number', normalizedApplicationNumber);
      } else {
        query = query.eq('admission_number', normalizedAdmissionNumber);
      }

      const { data, error: searchError } = await query.maybeSingle();

      if (searchError) {
        throw searchError;
      }

      if (!data) {
        setError(
          'No provisional admission record matched those details. Please check your numbers and try again.'
        );
        return;
      }

      setMatchedAdmission(data as AdmissionRecord);
    } catch (err) {
      console.error('Admission lookup error:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to look up your admission record.'
      );
    } finally {
      setIsSearching(false);
    }
  }

  async function linkAdmissionRecord() {
    if (!student?.id || !matchedAdmission) return;

    setIsLinking(true);
    setError(null);

    try {
      const { error: updateError } = await supabase
        .from('students')
        .update({
          full_name: matchedAdmission.full_name,
          email: matchedAdmission.email || student.email,
          phone: matchedAdmission.phone || student.phone,
          application_number: matchedAdmission.application_number,
          admission_number: matchedAdmission.admission_number,
          program_name: matchedAdmission.program_name,
          faculty: matchedAdmission.faculty,
          intake_year: matchedAdmission.intake_year,
        } as never)
        .eq('id', student.id);

      if (updateError) {
        throw updateError;
      }

      await refreshState();
      router.push('/registration');
    } catch (err) {
      console.error('Admission link error:', err);
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to link this admission record.'
      );
    } finally {
      setIsLinking(false);
    }
  }

  if (isLoading) {
    return <LoadingScreen message="Loading your provisional admission access..." />;
  }

  return (
    <RegistrationShell
      currentStep={1}
      verificationState={undefined}
      studentName={student?.full_name}
      showProgress={false}
    >
      {isLinking && <LoadingOverlay message="Linking your admission record..." />}

      <div className="space-y-6">
        <StepPageHeader
          title="Link Provisional Admission"
          description="Connect your admission record first so the full MUST registration journey can load the right payments, programme details, and verification steps."
          icon={<FileBadge2 className="w-7 h-7" />}
        />

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card className="overflow-hidden border-[var(--avocado-100)] bg-[radial-gradient(circle_at_top_left,rgba(216,242,216,0.95),rgba(255,255,255,0.96)_58%)]">
          <CardContent className="grid gap-6 lg:grid-cols-[1.35fr,0.95fr]">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--avocado-200)] bg-white/85 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--avocado-700)]">
                Admission access
              </div>
              <div>
                <h3 className="text-[26px] font-semibold tracking-tight text-[var(--foreground)]">
                  Start with the details already approved by MUST.
                </h3>
                <p className="mt-3 max-w-2xl text-[15px] leading-7 text-[var(--foreground-secondary)]">
                  Use the numbers on your provisional admission letter. Once we
                  find a match, this record becomes the foundation for your online
                  registration, payment tracking, and identity checks.
                </p>
              </div>

              <div className="flex flex-wrap gap-3 text-sm text-[var(--foreground-secondary)]">
                <div className="rounded-full border border-white/80 bg-white/85 px-3 py-2 shadow-[var(--shadow-xs)]">
                  Application number or admission number
                </div>
                <div className="rounded-full border border-white/80 bg-white/85 px-3 py-2 shadow-[var(--shadow-xs)]">
                  Secure record matching
                </div>
                <div className="rounded-full border border-white/80 bg-white/85 px-3 py-2 shadow-[var(--shadow-xs)]">
                  Takes less than a minute
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <InsightTile
                icon={<ShieldCheck className="w-5 h-5" />}
                title="Protected lookup"
                description="Your record is matched before any payment or verification begins."
              />
              <InsightTile
                icon={<Building2 className="w-5 h-5" />}
                title="Programme-ready"
                description="Programme, faculty, and intake details flow into the next steps automatically."
              />
              <InsightTile
                icon={<Sparkles className="w-5 h-5" />}
                title="Smoother onboarding"
                description="Students only see the steps relevant to their provisional admission."
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
          <Card variant="elevated" className="overflow-hidden">
            <CardHeader noBorder>
              <CardTitle size="sm">Find Your Admission Record</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Application Number"
                  placeholder="APP2026-0001"
                  value={applicationNumber}
                  onChange={(event) => setApplicationNumber(event.target.value)}
                  leftIcon={<FileBadge2 className="w-4 h-4" />}
                  hint="Use the number on your application or admission letter."
                />
                <Input
                  label="Admission Number"
                  placeholder="ADM2026-0001"
                  value={admissionNumber}
                  onChange={(event) => setAdmissionNumber(event.target.value)}
                  leftIcon={<BadgeCheck className="w-4 h-4" />}
                  hint="If you have both numbers, enter both for a stronger match."
                />
              </div>

              <Alert variant="info" size="sm">
                This step loads your provisional admission details before payments,
                results verification, and identity checks.
              </Alert>

              <Button
                onClick={searchAdmissionRecord}
                isLoading={isSearching}
                fullWidth
                size="lg"
                leftIcon={<Search className="w-5 h-5" />}
              >
                Find My Admission Record
              </Button>
            </CardContent>
          </Card>

          <Card className="border-white/80 bg-white/72 shadow-[var(--shadow-sm)] backdrop-blur-sm">
            <CardHeader noBorder>
              <CardTitle size="sm">Before You Continue</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ChecklistItem
                title="Keep your admission letter nearby"
                description="You may need the application number, admission number, or both."
              />
              <ChecklistItem
                title="Check for typing format"
                description="Enter the letters, numbers, and dashes exactly as shown on your letter."
              />
              <ChecklistItem
                title="Continue with the matched record only"
                description="The next registration steps will use the programme and faculty from this record."
              />
            </CardContent>
          </Card>
        </div>

        {matchedAdmission && (
          <Card variant="elevated" className="overflow-hidden">
            <div className="border-b border-[var(--border-subtle)] bg-[linear-gradient(135deg,rgba(240,253,244,0.95),rgba(255,255,255,1))] px-6 py-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--success-bg)]">
                    <BadgeCheck className="w-6 h-6 text-[var(--success)]" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--success)]">
                      Record matched
                    </p>
                    <p className="mt-1 text-xl font-semibold text-[var(--foreground)]">
                      {matchedAdmission.full_name}
                    </p>
                    <p className="mt-1 text-sm text-[var(--foreground-secondary)]">
                      {matchedAdmission.program_name}
                    </p>
                    <p className="text-sm text-[var(--muted)]">
                      {matchedAdmission.faculty}
                    </p>
                  </div>
                </div>

                <div className="rounded-full border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-2 text-sm font-medium text-[var(--success)]">
                  Ready for registration
                </div>
              </div>
            </div>

            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <AdmissionDetail
                  label="Application Number"
                  value={matchedAdmission.application_number}
                />
                <AdmissionDetail
                  label="Admission Number"
                  value={matchedAdmission.admission_number}
                />
                <AdmissionDetail
                  label="Intake Year"
                  value={String(matchedAdmission.intake_year)}
                />
                <AdmissionDetail
                  label="Admission Status"
                  value={matchedAdmission.admission_status}
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.1fr,0.9fr]">
                <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--avocado-25)] p-4">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    What happens next
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[var(--foreground-secondary)]">
                    Once you continue, this provisional admission record will be
                    linked to your profile and used throughout fees, academic
                    verification, identity checks, and final submission.
                  </p>
                </div>

                <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Contact details on file
                  </p>
                  <div className="mt-3 space-y-2 text-sm text-[var(--foreground-secondary)]">
                    <p>{matchedAdmission.email || 'No email on record'}</p>
                    <p>{matchedAdmission.phone || 'No phone number on record'}</p>
                  </div>
                </div>
              </div>

              <Button
                onClick={linkAdmissionRecord}
                isLoading={isLinking}
                fullWidth
                size="lg"
                rightIcon={<ArrowRight className="w-5 h-5" />}
              >
                Continue with This Admission Record
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </RegistrationShell>
  );
}

function InsightTile({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-white/80 bg-white/85 p-4 shadow-[var(--shadow-xs)]">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--avocado-50)] text-[var(--avocado-700)]">
        {icon}
      </div>
      <p className="mt-4 text-sm font-semibold text-[var(--foreground)]">
        {title}
      </p>
      <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{description}</p>
    </div>
  );
}

function ChecklistItem({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--background)] p-4">
      <p className="text-sm font-semibold text-[var(--foreground)]">{title}</p>
      <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{description}</p>
    </div>
  );
}

function AdmissionDetail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4 shadow-[var(--shadow-xs)]">
      <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">
        {value}
      </p>
    </div>
  );
}
