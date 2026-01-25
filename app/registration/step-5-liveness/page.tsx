'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Webcam from 'react-webcam';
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
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Eye,
  Smile,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Image, LivenessEvent } from '@/types/database';

type LivenessAction = 'blink' | 'smile';

const LIVENESS_PROMPTS: Record<LivenessAction, string> = {
  blink: 'Please blink your eyes slowly',
  smile: 'Please smile naturally',
};

export default function LivenessPage() {
  const { student, verificationState, isLoading, canAccessStep, refreshState, updateStepStatus } =
    useRegistration();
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
  const [capturedLivenessFrame, setCapturedLivenessFrame] = useState<string | null>(null);
  const webcamRef = useRef<Webcam>(null);
  const router = useRouter();
  const supabase = createClient();

  // Guard: Check if user can access this step
  useEffect(() => {
    if (!isLoading && !canAccessStep(5)) {
      router.replace('/registration');
    }
  }, [isLoading, canAccessStep, router]);

  // Fetch ID photo for comparison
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
        .single();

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

  // Check if already completed
  useEffect(() => {
    if (verificationState?.step_5_liveness === 'completed') {
      router.replace('/registration/complete');
    }
  }, [verificationState, router]);

  const startLivenessCheck = () => {
    setCurrentAction('blink');
    setLivenessEvents([]);
    setVerificationResult(null);
    setError(null);
  };

  const captureAction = useCallback(async () => {
    if (!webcamRef.current || !currentAction) return;

    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) {
      setError('Failed to capture frame');
      return;
    }

    setIsVerifying(true);

    try {
      // Simulate face detection and liveness check
      // In production, use face-api.js for actual detection
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // For demo, simulate successful detection
      const detected = Math.random() > 0.1; // 90% success rate for demo

      const event: LivenessEvent = {
        action: currentAction,
        detected,
        timestamp: new Date().toISOString(),
        confidence: detected ? 0.85 + Math.random() * 0.15 : 0.3,
      };

      setLivenessEvents((prev) => [...prev, event]);

      if (!detected) {
        setError(`${currentAction === 'blink' ? 'Blink' : 'Smile'} not detected. Please try again.`);
        setIsVerifying(false);
        return;
      }

      // Move to next action or complete
      if (currentAction === 'blink') {
        setCurrentAction('smile');
        setCapturedLivenessFrame(imageSrc);
      } else {
        // All actions complete, do face match
        await performFaceMatch(imageSrc);
      }
    } catch (err) {
      console.error('Liveness error:', err);
      setError('Verification failed. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  }, [currentAction, webcamRef]);

  async function performFaceMatch(livenessFrame: string) {
    setIsVerifying(true);

    try {
      // Simulate face matching
      // In production, use face-api.js to:
      // 1. Generate embeddings for both images
      // 2. Calculate cosine similarity
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // For demo, simulate a successful match with random score
      const similarityScore = 0.7 + Math.random() * 0.25; // 0.70 - 0.95
      const threshold = 0.6;

      const result = {
        livenessPass: true,
        faceMatchPass: similarityScore >= threshold,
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
      // Upload liveness frame
      const response = await fetch(capturedLivenessFrame);
      const blob = await response.blob();

      const fileName = `${student.id}/liveness-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('student-images')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
        });

      if (uploadError) throw uploadError;

      // Save liveness frame image record
      await supabase
        .from('images')
        .insert({
          student_id: student.id,
          image_type: 'liveness_frame',
          storage_path: fileName,
          storage_bucket: 'student-images',
          file_name: 'liveness.jpg',
          mime_type: 'image/jpeg',
          file_size: blob.size,
        } as never);

      // Get ID photo image record
      const { data: idPhotoImage } = await supabase
        .from('images')
        .select('id')
        .eq('student_id', student.id)
        .eq('image_type', 'id_photo')
        .single();

      const idPhotoRecord = idPhotoImage as { id: string } | null;

      // Save liveness verification record
      await supabase.from('liveness_verifications').insert({
        student_id: student.id,
        id_photo_image_id: idPhotoRecord?.id || null,
        similarity_score: verificationResult.similarityScore,
        similarity_threshold: 0.6,
        liveness_passed: verificationResult.livenessPass,
        face_match_passed: verificationResult.faceMatchPass,
        liveness_events: livenessEvents,
      } as never);

      // Generate registration token
      const registrationToken = `MUST-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;

      await supabase
        .from('students')
        .update({ registration_token: registrationToken } as never)
        .eq('id', student.id);

      // Update step status and mark as complete
      await updateStepStatus(5, 'completed');
      await refreshState();

      router.push('/registration/complete');
    } catch (err) {
      console.error('Submit error:', err);
      setError(err instanceof Error ? err.message : 'Failed to save verification');
    } finally {
      setIsSubmitting(false);
    }
  }

  const retry = () => {
    setVerificationResult(null);
    setLivenessEvents([]);
    setCapturedLivenessFrame(null);
    setError(null);
    setCurrentAction(null);
  };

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
      {isSubmitting && <LoadingOverlay message="Completing verification..." />}

      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold text-[var(--foreground)]">
            Liveness Verification
          </h2>
          <p className="text-[var(--muted)] mt-1">
            Complete a quick liveness check to verify your identity.
          </p>
        </div>

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* ID Photo Reference */}
        {idPhoto && (
          <Card variant="bordered">
            <CardHeader>
              <CardTitle className="text-sm">Your ID Photo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <img
                  src={idPhoto}
                  alt="Your ID photo"
                  className="w-20 h-24 object-cover rounded-[var(--radius-md)]"
                />
                <p className="text-sm text-[var(--muted)]">
                  We&apos;ll compare your live face with this photo to verify your
                  identity.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Camera View */}
        {!verificationResult && (
          <Card variant="elevated" padding="none" className="overflow-hidden">
            <div className="aspect-[3/4] bg-gray-900 relative max-h-[400px]">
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
                className="w-full h-full object-cover"
              />

              {/* Action prompt overlay */}
              {currentAction && (
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-6">
                  <div className="flex items-center gap-3 text-white">
                    {currentAction === 'blink' ? (
                      <Eye className="w-8 h-8" />
                    ) : (
                      <Smile className="w-8 h-8" />
                    )}
                    <div>
                      <p className="font-medium text-lg">
                        {LIVENESS_PROMPTS[currentAction]}
                      </p>
                      <p className="text-sm text-white/70">
                        Then tap the button below
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Verifying overlay */}
              {isVerifying && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-white text-center">
                    <div className="w-10 h-10 border-3 border-white border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                    <p>Verifying...</p>
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}

        {/* Verification Result */}
        {verificationResult && (
          <Card variant={allChecksPass ? 'success' : 'error'}>
            <CardContent className="py-6">
              <div className="text-center">
                {allChecksPass ? (
                  <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
                ) : (
                  <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                )}
                <h3 className="text-xl font-semibold mb-2">
                  {allChecksPass
                    ? 'Verification Successful!'
                    : 'Verification Failed'}
                </h3>
                <p className="text-[var(--muted)] mb-4">
                  {allChecksPass
                    ? 'Your identity has been verified. You can now complete registration.'
                    : 'We could not verify your identity. Please try again.'}
                </p>

                <div className="flex justify-center gap-4 flex-wrap">
                  <StatusBadge
                    label="Liveness"
                    passed={verificationResult.livenessPass}
                  />
                  <StatusBadge
                    label="Face Match"
                    passed={verificationResult.faceMatchPass}
                  />
                  <StatusBadge
                    label={`${Math.round(verificationResult.similarityScore * 100)}% Match`}
                    passed={verificationResult.similarityScore >= 0.6}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Progress Indicators */}
        {livenessEvents.length > 0 && !verificationResult && (
          <div className="flex gap-2 justify-center">
            <EventBadge
              action="blink"
              event={livenessEvents.find((e) => e.action === 'blink')}
              current={currentAction === 'blink'}
            />
            <EventBadge
              action="smile"
              event={livenessEvents.find((e) => e.action === 'smile')}
              current={currentAction === 'smile'}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-4">
          {!currentAction && !verificationResult && (
            <Button
              size="lg"
              onClick={startLivenessCheck}
              disabled={!cameraReady}
              className="w-full"
            >
              Start Liveness Check
            </Button>
          )}

          {currentAction && (
            <Button
              size="lg"
              onClick={captureAction}
              isLoading={isVerifying}
              leftIcon={<Camera className="w-5 h-5" />}
              className="w-full"
            >
              I&apos;ve {currentAction === 'blink' ? 'Blinked' : 'Smiled'}
            </Button>
          )}

          {verificationResult && (
            <>
              <Button
                variant="outline"
                onClick={retry}
                leftIcon={<RefreshCw className="w-4 h-4" />}
                className="flex-1"
              >
                Try Again
              </Button>
              <Button
                onClick={submitVerification}
                isLoading={isSubmitting}
                disabled={!allChecksPass}
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="flex-1"
              >
                Complete Registration
              </Button>
            </>
          )}
        </div>
      </div>
    </RegistrationLayout>
  );
}

function StatusBadge({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div
      className={`
        flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium
        ${passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
      `}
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

function EventBadge({
  action,
  event,
  current,
}: {
  action: LivenessAction;
  event?: LivenessEvent;
  current: boolean;
}) {
  const passed = event?.detected;
  const Icon = action === 'blink' ? Eye : Smile;

  return (
    <div
      className={`
        flex items-center gap-2 px-4 py-2 rounded-full text-sm
        ${
          passed
            ? 'bg-green-100 text-green-700'
            : current
            ? 'bg-[var(--avocado-100)] text-[var(--avocado-700)] ring-2 ring-[var(--avocado-400)]'
            : 'bg-gray-100 text-gray-500'
        }
      `}
    >
      <Icon className="w-4 h-4" />
      {action === 'blink' ? 'Blink' : 'Smile'}
      {passed && <CheckCircle2 className="w-4 h-4" />}
    </div>
  );
}
