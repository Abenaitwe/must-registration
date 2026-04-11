'use client';

import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useRegistration } from '@/lib/registration-context';
import {
  RegistrationLayout,
  StepPageHeader,
} from '@/components/registration/registration-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { LoadingScreen } from '@/components/ui/spinner';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  GraduationCap,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { AcademicRecord, StudentAcademicVerification } from '@/types/database';

export default function AcademicVerificationPage() {
  const {
    student,
    verificationState,
    isLoading,
    canAccessStep,
    refreshState,
    updateStepStatus,
  } = useRegistration();
  const [s4Index, setS4Index] = useState('');
  const [s6Index, setS6Index] = useState('');
  const [s4Record, setS4Record] = useState<AcademicRecord | null>(null);
  const [s6Record, setS6Record] = useState<AcademicRecord | null>(null);
  const [verification, setVerification] =
    useState<StudentAcademicVerification | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUploadFallback, setShowUploadFallback] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!isLoading && !canAccessStep(3)) {
      router.replace('/registration');
    }
  }, [isLoading, canAccessStep, router]);

  useEffect(() => {
    async function fetchVerification() {
      if (!student?.id) return;

      const { data } = await supabase
        .from('student_academic_verifications')
        .select('*')
        .eq('student_id', student.id)
        .maybeSingle();

      if (data) {
        const verificationData = data as StudentAcademicVerification;
        setVerification(verificationData);
        setS4Index(verificationData.s4_index_number || '');
        setS6Index(verificationData.s6_index_number || '');
      }
    }

    fetchVerification();
  }, [student?.id, supabase]);

  useEffect(() => {
    if (verificationState?.step_3_academic === 'completed') {
      router.replace('/registration/step-4-id-photo');
    }
  }, [verificationState, router]);

  async function searchRecords() {
    if (!s4Index && !s6Index) {
      setError('Please enter at least one index number');
      return;
    }

    setIsSearching(true);
    setError(null);
    setS4Record(null);
    setS6Record(null);

    try {
      const results: { s4?: AcademicRecord; s6?: AcademicRecord } = {};

      if (s4Index) {
        const { data: s4Data, error: s4Error } = await supabase
          .from('academic_records')
          .select('*')
          .eq('index_number', s4Index.trim().toUpperCase())
          .eq('exam_level', 'S4')
          .maybeSingle();

        if (s4Error) {
          console.error('S4 search error:', s4Error);
        }

        if (s4Data) {
          results.s4 = s4Data;
          setS4Record(s4Data);
        }
      }

      if (s6Index) {
        const { data: s6Data, error: s6Error } = await supabase
          .from('academic_records')
          .select('*')
          .eq('index_number', s6Index.trim().toUpperCase())
          .eq('exam_level', 'S6')
          .maybeSingle();

        if (s6Error) {
          console.error('S6 search error:', s6Error);
        }

        if (s6Data) {
          results.s6 = s6Data;
          setS6Record(s6Data);
        }
      }

      if (!results.s4 && !results.s6) {
        setError(
          'No records found. Please verify your index numbers or use document upload.'
        );
        setShowUploadFallback(true);
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('Failed to search records. Please try again.');
    } finally {
      setIsSearching(false);
    }
  }

  async function submitVerification() {
    if (!student?.id) return;

    const hasAutoVerification = s4Record || s6Record;
    const hasDocumentUpload = uploadedFile || verification?.fallback_document_url;

    if (!hasAutoVerification && !hasDocumentUpload) {
      setError('Please verify your records or upload supporting documents');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      let documentUrl = verification?.fallback_document_url;

      if (uploadedFile) {
        const fileExt = uploadedFile.name.split('.').pop();
        const fileName = `${student.id}/academic-doc-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('student-images')
          .upload(fileName, uploadedFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('student-images')
          .getPublicUrl(fileName);

        documentUrl = urlData.publicUrl;

        await supabase.from('images').insert({
          student_id: student.id,
          image_type: 'document',
          storage_path: fileName,
          storage_bucket: 'student-images',
          file_name: uploadedFile.name,
          mime_type: uploadedFile.type,
          file_size: uploadedFile.size,
        } as never);
      }

      const verificationData = {
        student_id: student.id,
        s4_index_number: s4Index.trim().toUpperCase() || null,
        s6_index_number: s6Index.trim().toUpperCase() || null,
        s4_verified: !!s4Record,
        s6_verified: !!s6Record,
        s4_record_id: s4Record?.id || null,
        s6_record_id: s6Record?.id || null,
        fallback_document_url: documentUrl,
        verification_method:
          s4Record || s6Record ? 'automatic' : 'document_upload',
      };

      if (verification) {
        await supabase
          .from('student_academic_verifications')
          .update(verificationData as never)
          .eq('id', verification.id);
      } else {
        await supabase
          .from('student_academic_verifications')
          .insert(verificationData as never);
      }

      await updateStepStatus(3, 'completed');
      await refreshState();

      router.push('/registration/step-4-id-photo');
    } catch (err) {
      console.error('Submit error:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to submit verification'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Please upload an image (JPG, PNG) or PDF file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    setUploadedFile(file);
    setError(null);
  }

  if (isLoading) {
    return <LoadingScreen message="Loading verification status..." />;
  }

  const hasVerifiedRecord = !!(s4Record || s6Record);
  const hasDocumentUpload = !!(uploadedFile || verification?.fallback_document_url);
  const canSubmit = hasVerifiedRecord || hasDocumentUpload;

  return (
    <RegistrationLayout
      currentStep={3}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
    >
      <div className="space-y-6">
        <StepPageHeader
          title="Academic Verification"
          description="Verify your UNEB records using your index numbers, or upload supporting documents if an automatic match is not available."
          icon={<GraduationCap className="w-7 h-7" />}
        />

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card className="overflow-hidden border-[var(--avocado-100)] bg-[radial-gradient(circle_at_top_left,rgba(240,249,240,0.96),rgba(255,255,255,0.96)_58%)]">
          <CardContent className="grid gap-4 lg:grid-cols-3">
            <VerificationTip
              icon={<Search className="w-5 h-5" />}
              title="Automatic lookup first"
              description="Enter your S.4 and S.6 index numbers and we will search for matching academic records."
            />
            <VerificationTip
              icon={<ShieldCheck className="w-5 h-5" />}
              title="Saved to your registration"
              description="Any verified record or uploaded document is attached to your profile for review and audit."
            />
            <VerificationTip
              icon={<Upload className="w-5 h-5" />}
              title="Fallback is built in"
              description="If no automatic match is found, you can continue by uploading a results slip or transcript."
            />
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.18fr,0.82fr]">
          <Card variant="elevated">
            <CardHeader noBorder>
              <CardTitle size="sm">Enter Your UNEB Index Numbers</CardTitle>
              <CardDescription>
                Provide one or both records depending on the qualification used
                for admission.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="grid gap-4">
                <Input
                  label="S.4 (O-Level) Index Number"
                  placeholder="U0001/001"
                  value={s4Index}
                  onChange={(event) => setS4Index(event.target.value)}
                  leftIcon={<FileCheck2 className="w-4 h-4" />}
                  hint="Example: your UCE index number"
                />
                <Input
                  label="S.6 (A-Level) Index Number"
                  placeholder="U0002/001"
                  value={s6Index}
                  onChange={(event) => setS6Index(event.target.value)}
                  leftIcon={<GraduationCap className="w-4 h-4" />}
                  hint="Example: your UACE index number"
                />
              </div>

              <div className="flex flex-wrap gap-3 text-sm text-[var(--foreground-secondary)]">
                <div className="rounded-full border border-[var(--avocado-100)] bg-[var(--avocado-50)] px-3 py-2">
                  O-Level and A-Level supported
                </div>
                <div className="rounded-full border border-[var(--avocado-100)] bg-[var(--avocado-50)] px-3 py-2">
                  No physical queue required
                </div>
              </div>

              <Button
                onClick={searchRecords}
                isLoading={isSearching}
                leftIcon={<Search className="w-4 h-4" />}
                size="lg"
                fullWidth
              >
                Verify Records
              </Button>
            </CardContent>
          </Card>

          <Card className="border-white/80 bg-white/72 shadow-[var(--shadow-sm)] backdrop-blur-sm">
            <CardHeader noBorder>
              <CardTitle size="sm">Document Upload Fallback</CardTitle>
              <CardDescription>
                Use this route if automatic verification is unavailable for your
                record.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <label
                htmlFor="doc-upload"
                className="block rounded-[var(--radius-lg)] border border-dashed border-[var(--avocado-300)] bg-[var(--avocado-25)] p-5 transition-colors hover:border-[var(--avocado-400)] hover:bg-[var(--avocado-50)]"
              >
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                  id="doc-upload"
                />

                {uploadedFile ? (
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[var(--avocado-700)] shadow-[var(--shadow-xs)]">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                        {uploadedFile.name}
                      </p>
                      <p className="text-sm text-[var(--muted)]">
                        Ready to submit with your verification.
                      </p>
                    </div>
                  </div>
                ) : verification?.fallback_document_url ? (
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[var(--success)] shadow-[var(--shadow-xs)]">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--foreground)]">
                        Supporting document already uploaded
                      </p>
                      <p className="text-sm text-[var(--muted)]">
                        You can continue or replace it with a new file.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[var(--avocado-700)] shadow-[var(--shadow-xs)]">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[var(--foreground)]">
                      Upload a results slip or transcript
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                      Accepted formats: JPG, PNG, WEBP, or PDF up to 5MB.
                    </p>
                  </div>
                )}
              </label>

              {(showUploadFallback || hasDocumentUpload) && (
                <Alert variant="warning" size="sm">
                  Uploaded documents may require manual review before the
                  university completes its final checks.
                </Alert>
              )}

              <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Best results
                </p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Make sure the candidate name, school, year, and grades are clearly
                  visible in the uploaded image or PDF.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {s4Record && (
          <AcademicRecordCard record={s4Record} level="O-Level (S.4)" verified />
        )}

        {s6Record && (
          <AcademicRecordCard record={s6Record} level="A-Level (S.6)" verified />
        )}

        <Card variant="elevated" className="overflow-hidden">
          <div className="border-b border-[var(--border-subtle)] bg-[linear-gradient(135deg,rgba(240,253,244,0.92),rgba(255,255,255,1))] px-6 py-5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Verification status
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Continue once at least one verified record or fallback document is
                  available.
                </p>
              </div>

              <div className="rounded-full border border-[var(--avocado-100)] bg-white px-4 py-2 text-sm font-medium text-[var(--avocado-700)]">
                {hasVerifiedRecord
                  ? 'UNEB record found'
                  : hasDocumentUpload
                  ? 'Document uploaded'
                  : 'Awaiting verification input'}
              </div>
            </div>
          </div>

          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatusTile
                label="O-Level"
                value={s4Record ? 'Verified' : s4Index ? 'Entered' : 'Not added'}
              />
              <StatusTile
                label="A-Level"
                value={s6Record ? 'Verified' : s6Index ? 'Entered' : 'Not added'}
              />
              <StatusTile
                label="Fallback"
                value={
                  hasDocumentUpload ? 'Available' : showUploadFallback ? 'Recommended' : 'Optional'
                }
              />
            </div>

            <Button
              size="lg"
              fullWidth
              onClick={submitVerification}
              isLoading={isSubmitting}
              disabled={!canSubmit}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              {hasVerifiedRecord ? 'Continue to ID Photo' : 'Submit Documents'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </RegistrationLayout>
  );
}

function VerificationTip({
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

function AcademicRecordCard({
  record,
  level,
  verified,
}: {
  record: AcademicRecord;
  level: string;
  verified: boolean;
}) {
  return (
    <Card variant={verified ? 'success' : 'default'} className="overflow-hidden">
      <div className="border-b border-[var(--success-border)] bg-white/75 px-6 py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--success)]">
              Results matched
            </p>
            <p className="mt-1 text-xl font-semibold text-[var(--foreground)]">
              {level}
            </p>
            <p className="mt-2 text-sm text-[var(--foreground-secondary)]">
              {record.candidate_name}
            </p>
            <p className="text-sm text-[var(--muted)]">
              {record.index_number} • {record.school_name} • {record.year}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-2 text-sm font-medium text-[var(--success)]">
            <CheckCircle2 className="w-4 h-4" />
            Verified
          </div>
        </div>
      </div>

      <CardContent className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-4">
          {Object.entries(record.subjects).map(([subject, grade]) => (
            <div
              key={subject}
              className="rounded-[var(--radius-md)] border border-white/70 bg-white/80 p-3 text-center shadow-[var(--shadow-xs)]"
            >
              <span className="block text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                {subject}
              </span>
              <span className="mt-1 block text-sm font-semibold text-[var(--foreground)]">
                {grade}
              </span>
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {record.aggregate && (
            <StatusTile label="Aggregate" value={record.aggregate} emphasis />
          )}
          {record.division && (
            <StatusTile label="Division" value={record.division} emphasis />
          )}
          {record.points && (
            <StatusTile label="Points" value={String(record.points)} emphasis />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function StatusTile({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string | number;
  emphasis?: boolean;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4 shadow-[var(--shadow-xs)]">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
        {label}
      </p>
      <p
        className={`mt-2 text-sm ${
          emphasis
            ? 'font-semibold text-[var(--foreground)]'
            : 'text-[var(--foreground-secondary)]'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
