'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRegistration } from '@/lib/registration-context';
import { RegistrationLayout } from '@/components/registration/registration-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { LoadingScreen } from '@/components/ui/spinner';
import {
  GraduationCap,
  Search,
  CheckCircle2,
  AlertCircle,
  Upload,
  FileText,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { AcademicRecord, StudentAcademicVerification } from '@/types/database';

export default function AcademicVerificationPage() {
  const { student, verificationState, isLoading, canAccessStep, refreshState, updateStepStatus } =
    useRegistration();
  const [s4Index, setS4Index] = useState('');
  const [s6Index, setS6Index] = useState('');
  const [s4Record, setS4Record] = useState<AcademicRecord | null>(null);
  const [s6Record, setS6Record] = useState<AcademicRecord | null>(null);
  const [verification, setVerification] = useState<StudentAcademicVerification | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUploadFallback, setShowUploadFallback] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const router = useRouter();
  const supabase = createClient();

  // Guard: Check if user can access this step
  useEffect(() => {
    if (!isLoading && !canAccessStep(3)) {
      router.replace('/registration');
    }
  }, [isLoading, canAccessStep, router]);

  // Fetch existing verification
  useEffect(() => {
    async function fetchVerification() {
      if (!student?.id) return;

      const { data } = await supabase
        .from('student_academic_verifications')
        .select('*')
        .eq('student_id', student.id)
        .single();

      if (data) {
        const verificationData = data as StudentAcademicVerification;
        setVerification(verificationData);
        setS4Index(verificationData.s4_index_number || '');
        setS6Index(verificationData.s6_index_number || '');
      }
    }

    fetchVerification();
  }, [student?.id, supabase]);

  // Check if already completed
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

      // Search S4 record
      if (s4Index) {
        const { data: s4Data, error: s4Error } = await supabase
          .from('academic_records')
          .select('*')
          .eq('index_number', s4Index.trim().toUpperCase())
          .eq('exam_level', 'S4')
          .single();

        if (s4Error && s4Error.code !== 'PGRST116') {
          console.error('S4 search error:', s4Error);
        }

        if (s4Data) {
          results.s4 = s4Data;
          setS4Record(s4Data);
        }
      }

      // Search S6 record
      if (s6Index) {
        const { data: s6Data, error: s6Error } = await supabase
          .from('academic_records')
          .select('*')
          .eq('index_number', s6Index.trim().toUpperCase())
          .eq('exam_level', 'S6')
          .single();

        if (s6Error && s6Error.code !== 'PGRST116') {
          console.error('S6 search error:', s6Error);
        }

        if (s6Data) {
          results.s6 = s6Data;
          setS6Record(s6Data);
        }
      }

      // Check if any records found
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

    // Validate that at least one verification method is complete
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

      // Upload document if provided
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

        // Save image record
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

      // Create or update verification record
      const verificationData = {
        student_id: student.id,
        s4_index_number: s4Index.trim().toUpperCase() || null,
        s6_index_number: s6Index.trim().toUpperCase() || null,
        s4_verified: !!s4Record,
        s6_verified: !!s6Record,
        s4_record_id: s4Record?.id || null,
        s6_record_id: s6Record?.id || null,
        fallback_document_url: documentUrl,
        verification_method: s4Record || s6Record ? 'automatic' : 'document_upload',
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

      // Update step status
      await updateStepStatus(3, 'completed');
      await refreshState();

      router.push('/registration/step-4-id-photo');
    } catch (err) {
      console.error('Submit error:', err);
      setError(err instanceof Error ? err.message : 'Failed to submit verification');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload an image (JPG, PNG) or PDF file');
        return;
      }

      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }

      setUploadedFile(file);
      setError(null);
    }
  }

  if (isLoading) {
    return <LoadingScreen message="Loading verification status..." />;
  }

  const isVerified = s4Record || s6Record;
  const canSubmit = isVerified || uploadedFile || verification?.fallback_document_url;

  return (
    <RegistrationLayout
      currentStep={3}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--foreground)]">
            Academic Verification
          </h2>
          <p className="text-[var(--muted)] mt-1">
            Verify your O-Level (S.4) and A-Level (S.6) results from UNEB.
          </p>
        </div>

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Index Number Input */}
        <Card variant="bordered">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Enter Your Index Numbers
            </CardTitle>
            <CardDescription>
              Enter your UNEB examination index numbers to verify your results
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="S.4 (O-Level) Index Number"
              placeholder="e.g., U0001/001"
              value={s4Index}
              onChange={(e) => setS4Index(e.target.value)}
              hint="Your 2020 UCE index number"
            />
            <Input
              label="S.6 (A-Level) Index Number"
              placeholder="e.g., U0002/001"
              value={s6Index}
              onChange={(e) => setS6Index(e.target.value)}
              hint="Your 2022 UACE index number"
            />
          </CardContent>
          <CardFooter>
            <Button
              onClick={searchRecords}
              isLoading={isSearching}
              leftIcon={<Search className="w-4 h-4" />}
              className="w-full"
            >
              Verify Records
            </Button>
          </CardFooter>
        </Card>

        {/* S4 Results */}
        {s4Record && (
          <RecordCard record={s4Record} level="O-Level (S.4)" verified />
        )}

        {/* S6 Results */}
        {s6Record && (
          <RecordCard record={s6Record} level="A-Level (S.6)" verified />
        )}

        {/* Document Upload Fallback */}
        {(showUploadFallback || (!s4Record && !s6Record)) && (
          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Upload className="w-5 h-5" />
                Document Upload (Fallback)
              </CardTitle>
              <CardDescription>
                If automatic verification fails, upload your result slip or academic
                transcript
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-[var(--border)] rounded-[var(--radius-md)] p-6 text-center">
                {uploadedFile ? (
                  <div className="flex items-center justify-center gap-2">
                    <FileText className="w-6 h-6 text-[var(--avocado-600)]" />
                    <span className="font-medium">{uploadedFile.name}</span>
                    <button
                      onClick={() => setUploadedFile(null)}
                      className="text-[var(--error)] text-sm ml-2"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 mx-auto text-[var(--muted)] mb-2" />
                    <p className="text-[var(--muted)] mb-4">
                      Drop your file here or click to browse
                    </p>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                      id="doc-upload"
                    />
                    <label
                      htmlFor="doc-upload"
                      className="inline-flex items-center justify-center px-5 py-3 font-semibold rounded-[var(--radius-md)] border-2 border-[var(--avocado-300)] text-[var(--avocado-700)] cursor-pointer hover:bg-[var(--avocado-50)] hover:border-[var(--avocado-400)] transition-all"
                    >
                      Choose File
                    </label>
                  </>
                )}
              </div>
              <p className="text-sm text-[var(--muted)] mt-2 text-center">
                Accepted: JPG, PNG, PDF (max 5MB)
              </p>
            </CardContent>
          </Card>
        )}

        {/* Submit Button */}
        <Button
          size="lg"
          className="w-full"
          onClick={submitVerification}
          isLoading={isSubmitting}
          disabled={!canSubmit}
        >
          {isVerified ? 'Continue to ID Photo' : 'Submit Documents'}
        </Button>
      </div>
    </RegistrationLayout>
  );
}

function RecordCard({
  record,
  level,
  verified,
}: {
  record: AcademicRecord;
  level: string;
  verified: boolean;
}) {
  return (
    <Card variant={verified ? 'success' : 'default'}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{level}</CardTitle>
          {verified && (
            <div className="flex items-center gap-1 text-green-600">
              <CheckCircle2 className="w-5 h-5" />
              <span className="text-sm font-medium">Verified</span>
            </div>
          )}
        </div>
        <CardDescription>
          Index: {record.index_number} | {record.school_name} | {record.year}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="font-medium mb-3">{record.candidate_name}</p>
        <div className="grid grid-cols-4 gap-2 text-sm">
          {Object.entries(record.subjects).map(([subject, grade]) => (
            <div
              key={subject}
              className="bg-[var(--avocado-50)] p-2 rounded text-center"
            >
              <span className="block text-xs text-[var(--muted)]">{subject}</span>
              <span className="font-semibold">{grade}</span>
            </div>
          ))}
        </div>
        {record.aggregate && (
          <p className="mt-3 text-sm text-[var(--muted)]">
            Aggregate: <span className="font-medium">{record.aggregate}</span> |
            Division: <span className="font-medium">{record.division}</span>
          </p>
        )}
        {record.points && (
          <p className="mt-1 text-sm text-[var(--muted)]">
            Points: <span className="font-medium">{record.points}</span>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
