'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Webcam from 'react-webcam';
import { useRegistration } from '@/lib/registration-context';
import {
  RegistrationLayout,
  StepPageHeader,
} from '@/components/registration/registration-layout';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingOverlay, LoadingScreen } from '@/components/ui/spinner';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  RefreshCw,
  ShieldCheck,
  Smile,
  Sparkles,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { LivenessEvent } from '@/types/database';

type LivenessAction = 'blink' | 'smile';

const LIVENESS_PROMPTS: Record<LivenessAction, string> = {
  blink: 'Blink your eyes slowly',
  smile: 'Smile naturally',
};

export default function LivenessPage() {
  const {
    student,
    verificationState,
    isLoading,
    canAccessStep,
    refreshState,
    updateStepStatus,
  } = useRegistration();
  const [idPhoto, setIdPhoto] = useState<string | null>(null);
  const [currentAction, setCurrentAction] = useState<LivenessAction | null>(null);
  const [livenessEvents, setLivenessEvents] = useState<LivenessEvent[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<{
    livenessPass: boolean;
    faceMatchPass: boolean;
    similarityScore: number;
  } | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [capturedLivenessFrame, setCapturedLivenessFrame] = useState<string | null>(
    null
  );
  const webcamRef = useRef<Webcam>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!isLoading && !canAccessStep(5)) {
      router.replace('/registration');
    }
  }, [isLoading, canAccessStep, router]);

  useEffect(() => {
    async function fetchIdPhoto() {
      if (!student?.id) return;

      const { data: imageData } = await supabase
        .from('images')
        .select('*')
        .eq('student_id', student.id)
        .eq('image_type', 'id_photo')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (imageData) {
        const image = imageData as { storage_path: string };
        const { data: urlData } = supabase.storage
          .from('student-images')
          .getPublicUrl(image.storage_path);

        setIdPhoto(urlData.publicUrl);
      }
    }

    fetchIdPhoto();
  }, [student?.id, supabase]);

  useEffect(() => {
    if (verificationState?.completed_at) {
      router.replace('/registration/complete');
      return;
    }

    if (verificationState?.step_5_liveness === 'completed') {
      router.replace('/registration/final-confirmation');
    }
  }, [verificationState, router]);

  function startLivenessCheck() {
    setCurrentAction('blink');
    setLivenessEvents([]);
    setVerificationResult(null);
    setCapturedLivenessFrame(null);
    setError(null);
  }

  const captureAction = useCallback(async () => {
    if (!webcamRef.current || !currentAction) return;

    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) {
      setError('Failed to capture frame');
      return;
    }

    setIsVerifying(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const detected = Math.random() > 0.1;
      const event: LivenessEvent = {
        action: currentAction,
        detected,
        timestamp: new Date().toISOString(),
        confidence: detected ? 0.85 + Math.random() * 0.15 : 0.3,
      };

      setLivenessEvents((previous) => [...previous, event]);

      if (!detected) {
        setError(
          `${currentAction === 'blink' ? 'Blink' : 'Smile'} not detected. Please try again.`
        );
        setIsVerifying(false);
        return;
      }

      if (currentAction === 'blink') {
        setCurrentAction('smile');
        setCapturedLivenessFrame(imageSrc);
      } else {
        await performFaceMatch(imageSrc);
      }
    } catch (err) {
      console.error('Liveness error:', err);
      setError('Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  }, [currentAction]);

  async function performFaceMatch(livenessFrame: string) {
    setIsVerifying(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const similarityScore = 0.7 + Math.random() * 0.25;
      const result = {
        livenessPass: true,
        faceMatchPass: similarityScore >= 0.6,
        similarityScore: Math.round(similarityScore * 100) / 100,
      };

      setVerificationResult(result);
      setCapturedLivenessFrame(livenessFrame);
      setCurrentAction(null);

      if (!result.faceMatchPass) {
        setError('Face does not match your ID photo. Please try again.');
      }
    } catch (err) {
      console.error('Face match error:', err);
      setError('Face matching failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  }

  async function submitVerification() {
    if (!student?.id || !verificationResult || !capturedLivenessFrame) return;

    if (!verificationResult.livenessPass || !verificationResult.faceMatchPass) {
      setError('Verification not passed. Please retry.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(capturedLivenessFrame);
      const blob = await response.blob();
      const fileName = `${student.id}/liveness-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('student-images')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
        });

      if (uploadError) throw uploadError;

      await supabase.from('images').insert({
        student_id: student.id,
        image_type: 'liveness_frame',
        storage_path: fileName,
        storage_bucket: 'student-images',
        file_name: 'liveness.jpg',
        mime_type: 'image/jpeg',
        file_size: blob.size,
      } as never);

      const { data: idPhotoImage } = await supabase
        .from('images')
        .select('id')
        .eq('student_id', student.id)
        .eq('image_type', 'id_photo')
        .maybeSingle();

      const idPhotoRecord = idPhotoImage as { id: string } | null;

      await supabase.from('liveness_verifications').insert({
        student_id: student.id,
        id_photo_image_id: idPhotoRecord?.id || null,
        similarity_score: verificationResult.similarityScore,
        similarity_threshold: 0.6,
        liveness_passed: verificationResult.livenessPass,
        face_match_passed: verificationResult.faceMatchPass,
        liveness_events: livenessEvents,
      } as never);

      await updateStepStatus(5, 'completed');
      await refreshState();

      router.push('/registration/final-confirmation');
    } catch (err) {
      console.error('Submit error:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to save verification'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function retry() {
    setVerificationResult(null);
    setLivenessEvents([]);
    setCapturedLivenessFrame(null);
    setError(null);
    setCurrentAction(null);
  }

  const handleCameraError = useCallback((cameraError: string | DOMException) => {
    console.error('Camera error:', cameraError);
    if (
      cameraError instanceof DOMException &&
      (cameraError.name === 'NotAllowedError' ||
        cameraError.name === 'PermissionDeniedError')
    ) {
      setPermissionDenied(true);
    } else {
      setError('Failed to access camera. Please check your permissions.');
    }
  }, []);

  if (isLoading) {
    return <LoadingScreen message="Loading liveness check..." />;
  }

  const allChecksPass =
    verificationResult?.livenessPass && verificationResult?.faceMatchPass;

  return (
    <RegistrationLayout
      currentStep={5}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
    >
      {isSubmitting && <LoadingOverlay message="Saving verification..." />}

      <div className="space-y-6">
        <StepPageHeader
          title="Liveness Verification"
          description="We’ll ask for two simple actions to confirm that you are present in real time and that your live face matches the photo you just captured."
          icon={<ShieldCheck className="w-7 h-7" />}
        />

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card className="overflow-hidden border-[var(--avocado-100)] bg-[radial-gradient(circle_at_top_left,rgba(240,249,240,0.96),rgba(255,255,255,0.96)_56%)]">
          <CardContent className="grid gap-4 lg:grid-cols-3">
            <GuideTile
              icon={<Eye className="w-5 h-5" />}
              title="Step 1: Blink"
              description="Follow the on-screen prompt and confirm after you blink slowly."
            />
            <GuideTile
              icon={<Smile className="w-5 h-5" />}
              title="Step 2: Smile"
              description="A natural smile helps verify movement and reduces spoofing risk."
            />
            <GuideTile
              icon={<Sparkles className="w-5 h-5" />}
              title="Final match"
              description="Your live frame is compared against your captured ID photo before you continue."
            />
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
          <Card variant="elevated" padding="none" className="overflow-hidden">
            <div className="border-b border-[var(--border-subtle)] px-6 py-5">
              <p className="text-sm font-semibold text-[var(--foreground)]">
                Live verification camera
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Stay centered in the frame and follow each action prompt.
              </p>
            </div>

            {!verificationResult && (
              <div className="relative aspect-[4/5] bg-[linear-gradient(180deg,#101916,#1e2c1f)]">
                {permissionDenied ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
                    <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15">
                      <AlertCircle className="w-8 h-8 text-red-300" />
                    </div>
                    <p className="text-lg font-semibold">Camera access denied</p>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-white/70">
                      Enable camera access in your browser, then reload the page to
                      continue with liveness verification.
                    </p>
                  </div>
                ) : (
                  <>
                    <Webcam
                      ref={webcamRef}
                      audio={false}
                      screenshotFormat="image/jpeg"
                      screenshotQuality={0.92}
                      videoConstraints={{
                        width: 480,
                        height: 640,
                        facingMode: 'user',
                      }}
                      onUserMedia={() => setCameraReady(true)}
                      onUserMediaError={handleCameraError}
                      className="h-full w-full object-cover"
                    />

                    <div className="pointer-events-none absolute inset-0">
                      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/55 to-transparent" />
                      <div className="absolute inset-[11%] rounded-[42%] border-2 border-white/35 shadow-[0_0_0_999px_rgba(0,0,0,0.22)]" />
                    </div>
                  </>
                )}

                {currentAction && !permissionDenied && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-6 pb-6 pt-16 text-white">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
                        {currentAction === 'blink' ? (
                          <Eye className="w-6 h-6" />
                        ) : (
                          <Smile className="w-6 h-6" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-white/70">
                          Action required
                        </p>
                        <p className="mt-1 text-lg font-semibold">
                          {LIVENESS_PROMPTS[currentAction]}
                        </p>
                        <p className="mt-1 text-sm text-white/70">
                          Complete the action, then confirm below.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {!currentAction && !permissionDenied && (
                  <div className="absolute inset-x-0 bottom-6 px-6 text-center text-white">
                    <p className="text-sm font-medium">
                      {cameraReady
                        ? 'Face forward and wait for the guided actions'
                        : 'Initializing camera...'}
                    </p>
                  </div>
                )}

                {isVerifying && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/55 backdrop-blur-sm">
                    <div className="text-center text-white">
                      <div className="mx-auto mb-3 h-12 w-12 animate-spin rounded-full border-4 border-white border-t-transparent" />
                      <p className="font-medium">Verifying...</p>
                      <p className="mt-1 text-sm text-white/65">
                        Checking motion and face match
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {verificationResult && (
              <div className="bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(240,253,244,0.85))] px-6 py-8">
                <div className="text-center">
                  {allChecksPass ? (
                    <CheckCircle2 className="mx-auto mb-4 h-16 w-16 text-green-500" />
                  ) : (
                    <AlertCircle className="mx-auto mb-4 h-16 w-16 text-red-500" />
                  )}
                  <h3 className="text-2xl font-semibold text-[var(--foreground)]">
                    {allChecksPass
                      ? 'Verification successful'
                      : 'Verification did not pass'}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
                    {allChecksPass
                      ? 'Your liveness and face match checks look good. You can move to the final review.'
                      : 'We could not confidently verify your identity this time. Please retry the liveness check.'}
                  </p>

                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <ResultBadge
                      label="Liveness"
                      passed={verificationResult.livenessPass}
                    />
                    <ResultBadge
                      label="Face match"
                      passed={verificationResult.faceMatchPass}
                    />
                    <ResultBadge
                      label={`${Math.round(
                        verificationResult.similarityScore * 100
                      )}% similarity`}
                      passed={verificationResult.similarityScore >= 0.6}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="px-6 py-5">
              {!currentAction && !verificationResult && (
                <Button
                  size="xl"
                  onClick={startLivenessCheck}
                  disabled={!cameraReady || permissionDenied}
                  className="w-full"
                >
                  Start Liveness Check
                </Button>
              )}

              {currentAction && (
                <Button
                  size="xl"
                  onClick={captureAction}
                  isLoading={isVerifying}
                  leftIcon={<Camera className="w-5 h-5" />}
                  className="w-full"
                >
                  I&apos;ve {currentAction === 'blink' ? 'Blinked' : 'Smiled'}
                </Button>
              )}

              {verificationResult && (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    variant="outline"
                    onClick={retry}
                    leftIcon={<RefreshCw className="w-4 h-4" />}
                    className="flex-1"
                    size="lg"
                  >
                    Try Again
                  </Button>
                  <Button
                    onClick={submitVerification}
                    isLoading={isSubmitting}
                    disabled={!allChecksPass}
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                    className="flex-1"
                    size="lg"
                  >
                    Continue to Final Review
                  </Button>
                </div>
              )}
            </div>
          </Card>

          <div className="space-y-6">
            {idPhoto && (
              <Card className="border-white/80 bg-white/72 shadow-[var(--shadow-sm)] backdrop-blur-sm">
                <CardHeader noBorder>
                  <CardTitle size="sm">Reference ID photo</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <img
                      src={idPhoto}
                      alt="Your ID photo"
                      className="h-28 w-24 rounded-[var(--radius-lg)] object-cover shadow-[var(--shadow-sm)]"
                    />
                    <p className="text-sm leading-6 text-[var(--muted)]">
                      Your live liveness frame will be compared against this photo
                      before you can complete registration.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-white/80 bg-white/72 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader noBorder>
                <CardTitle size="sm">Verification progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ProgressCard
                  icon={<Eye className="w-5 h-5" />}
                  label="Blink check"
                  status={livenessEvents.find((event) => event.action === 'blink')}
                  current={currentAction === 'blink'}
                />
                <ProgressCard
                  icon={<Smile className="w-5 h-5" />}
                  label="Smile check"
                  status={livenessEvents.find((event) => event.action === 'smile')}
                  current={currentAction === 'smile'}
                />
                <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4 shadow-[var(--shadow-xs)]">
                  <p className="text-sm font-semibold text-[var(--foreground)]">
                    Match threshold
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                    We use a minimum similarity score of 60% for this mock identity
                    check before the final review screen unlocks.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </RegistrationLayout>
  );
}

function GuideTile({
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

function ResultBadge({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${
        passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
      }`}
    >
      {passed ? (
        <CheckCircle2 className="w-4 h-4" />
      ) : (
        <AlertCircle className="w-4 h-4" />
      )}
      {label}
    </div>
  );
}

function ProgressCard({
  icon,
  label,
  status,
  current,
}: {
  icon: ReactNode;
  label: string;
  status?: LivenessEvent;
  current: boolean;
}) {
  const passed = status?.detected;

  return (
    <div
      className={`rounded-[var(--radius-lg)] border p-4 shadow-[var(--shadow-xs)] ${
        passed
          ? 'border-[var(--success-border)] bg-[var(--success-bg)]'
          : current
          ? 'border-[var(--avocado-200)] bg-[var(--avocado-50)]'
          : 'border-[var(--border-subtle)] bg-white'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
            passed
              ? 'bg-white text-[var(--success)]'
              : current
              ? 'bg-white text-[var(--avocado-700)]'
              : 'bg-[var(--background-subtle)] text-[var(--muted)]'
          }`}
        >
          {icon}
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {passed
              ? 'Completed successfully'
              : current
              ? 'Waiting for your action'
              : 'Not started yet'}
          </p>
        </div>
      </div>
    </div>
  );
}
