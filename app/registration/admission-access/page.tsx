'use client';

import { useMemo, useState } from 'react';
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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { LoadingOverlay, LoadingScreen } from '@/components/ui/spinner';
import type { AdmissionRecord } from '@/types/database';
import {
  ArrowRight,
  BadgeCheck,
  FileBadge2,
  Search,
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
          description="Use your application number or admission number to unlock the MUST registration flow."
          icon={<FileBadge2 className="w-7 h-7" />}
        />

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card className="bg-gradient-to-br from-[var(--avocado-50)] to-white border-[var(--avocado-100)]">
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Application Number"
                placeholder="APP2026-0001"
                value={applicationNumber}
                onChange={(event) => setApplicationNumber(event.target.value)}
              />
              <Input
                label="Admission Number"
                placeholder="ADM2026-0001"
                value={admissionNumber}
                onChange={(event) => setAdmissionNumber(event.target.value)}
              />
            </div>

            <Alert variant="info" size="sm">
              We use this step to load your provisional admission details before
              payments, UNEB verification, and identity checks.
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

        {matchedAdmission && (
          <Card variant="elevated">
            <CardHeader noBorder>
              <CardTitle size="sm">Matched Admission Record</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[var(--success-bg)] flex items-center justify-center">
                  <BadgeCheck className="w-6 h-6 text-[var(--success)]" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-[var(--foreground)]">
                    {matchedAdmission.full_name}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {matchedAdmission.program_name}
                  </p>
                  <p className="text-sm text-[var(--muted)]">
                    {matchedAdmission.faculty}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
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
                  label="Status"
                  value={matchedAdmission.admission_status}
                />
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

function AdmissionDetail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/80 p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-[var(--foreground)]">
        {value}
      </p>
    </div>
  );
}
