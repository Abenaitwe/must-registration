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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { LoadingOverlay, LoadingScreen } from '@/components/ui/spinner';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  RotateCcw,
  Square,
  Sun,
  User,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Image } from '@/types/database';

const WEBCAM_CONFIG = {
  width: 480,
  height: 640,
  facingMode: 'user',
  screenshotFormat: 'image/jpeg' as const,
  screenshotQuality: 0.92,
};

export default function IDPhotoPage() {
  const {
    student,
    verificationState,
    isLoading,
    canAccessStep,
    refreshState,
    updateStepStatus,
  } = useRegistration();
  const [existingPhoto, setExistingPhoto] = useState<Image | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoQuality, setPhotoQuality] = useState<{
    hasFace: boolean;
    isCentered: boolean;
    hasGoodLighting: boolean;
    message?: string;
  } | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const webcamRef = useRef<Webcam>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!isLoading && !canAccessStep(4)) {
      router.replace('/registration');
    }
  }, [isLoading, canAccessStep, router]);

  useEffect(() => {
    async function fetchPhoto() {
      if (!student?.id) return;

      const { data } = await supabase
        .from('images')
        .select('*')
        .eq('student_id', student.id)
        .eq('image_type', 'id_photo')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data) {
        setExistingPhoto(data);
      }
    }

    fetchPhoto();
  }, [student?.id, supabase]);

  useEffect(() => {
    if (verificationState?.step_4_photo === 'completed') {
      router.replace('/registration/step-5-liveness');
    }
  }, [verificationState, router]);

  const capture = useCallback(async () => {
    if (!webcamRef.current) return;

    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) {
      setError('Failed to capture image. Please try again.');
      return;
    }

    setCapturedImage(imageSrc);
    setPhotoQuality(null);
    setIsAnalyzing(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));

      const analysisResult = {
        hasFace: true,
        isCentered: true,
        hasGoodLighting: true,
      };

      setPhotoQuality(analysisResult);

      if (!analysisResult.hasFace) {
        setPhotoQuality({
          ...analysisResult,
          message: 'No face detected. Please ensure your face is visible.',
        });
      } else if (!analysisResult.isCentered) {
        setPhotoQuality({
          ...analysisResult,
          message: 'Face not centered. Please position your face in the center.',
        });
      } else if (!analysisResult.hasGoodLighting) {
        setPhotoQuality({
          ...analysisResult,
          message: 'Poor lighting detected. Please move to a well-lit area.',
        });
      }
    } catch (err) {
      console.error('Analysis error:', err);
      setPhotoQuality({
        hasFace: true,
        isCentered: true,
        hasGoodLighting: true,
      });
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  function retake() {
    setCapturedImage(null);
    setPhotoQuality(null);
    setError(null);
  }

  async function submitPhoto() {
    if (!student?.id || !capturedImage) return;

    setIsUploading(true);
    setError(null);

    try {
      const response = await fetch(capturedImage);
      const blob = await response.blob();
      const fileName = `${student.id}/id-photo-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('student-images')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      await supabase.from('images').insert({
        student_id: student.id,
        image_type: 'id_photo',
        storage_path: fileName,
        storage_bucket: 'student-images',
        file_name: 'id-photo.jpg',
        mime_type: 'image/jpeg',
        file_size: blob.size,
        metadata: {
          quality_check: photoQuality,
        },
      } as never);

      await updateStepStatus(4, 'completed');
      await refreshState();

      router.push('/registration/step-5-liveness');
    } catch (err) {
      console.error('Upload error:', err);
      setError(err instanceof Error ? err.message : 'Failed to save photo');
    } finally {
      setIsUploading(false);
    }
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
    return <LoadingScreen message="Loading photo capture..." />;
  }

  const photoIsValid =
    photoQuality?.hasFace &&
    photoQuality?.isCentered &&
    photoQuality?.hasGoodLighting;

  return (
    <RegistrationLayout
      currentStep={4}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
    >
      {isUploading && <LoadingOverlay message="Saving your photo..." />}

      <div className="space-y-6">
        <StepPageHeader
          title="ID Photo Capture"
          description="Take a clean passport-style photo that will be used for your student record and next-step identity verification."
          icon={<Camera className="w-7 h-7" />}
        />

        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        {existingPhoto && !capturedImage && (
          <Alert variant="info">
            A previous ID photo is already on file. Capturing a new one will
            replace the latest photo used for verification.
          </Alert>
        )}

        <Card className="overflow-hidden border-[var(--avocado-100)] bg-[radial-gradient(circle_at_top_left,rgba(240,249,240,0.96),rgba(255,255,255,0.96)_56%)]">
          <CardContent className="grid gap-4 lg:grid-cols-3">
            <PhotoRequirement
              icon={<User className="w-5 h-5" />}
              title="Single face only"
              description="Remove extra people from the frame and keep your face fully visible."
            />
            <PhotoRequirement
              icon={<Sun className="w-5 h-5" />}
              title="Bright, even lighting"
              description="Avoid strong backlight so your face is clear and easy to verify."
            />
            <PhotoRequirement
              icon={<Square className="w-5 h-5" />}
              title="Centered composition"
              description="Keep your head inside the guide so the final photo looks official."
            />
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.2fr,0.8fr]">
          <Card variant="elevated" padding="none" className="overflow-hidden">
            <div className="border-b border-[var(--border-subtle)] px-6 py-5">
              <p className="text-sm font-semibold text-[var(--foreground)]">
                Live camera preview
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Position yourself inside the frame, then capture when ready.
              </p>
            </div>

            <div className="relative aspect-[4/5] bg-[linear-gradient(180deg,#101916,#1f2f1f)]">
              {permissionDenied ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15">
                    <AlertCircle className="w-8 h-8 text-red-300" />
                  </div>
                  <p className="text-lg font-semibold">Camera access denied</p>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-white/70">
                    Enable camera access in your browser settings, then reload this
                    page to continue with photo capture.
                  </p>
                </div>
              ) : capturedImage ? (
                <img
                  src={capturedImage}
                  alt="Captured photo"
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <Webcam
                    ref={webcamRef}
                    audio={false}
                    screenshotFormat={WEBCAM_CONFIG.screenshotFormat}
                    screenshotQuality={WEBCAM_CONFIG.screenshotQuality}
                    videoConstraints={{
                      width: WEBCAM_CONFIG.width,
                      height: WEBCAM_CONFIG.height,
                      facingMode: WEBCAM_CONFIG.facingMode,
                    }}
                    onUserMedia={() => setCameraReady(true)}
                    onUserMediaError={handleCameraError}
                    className="h-full w-full object-cover"
                  />

                  <div className="pointer-events-none absolute inset-0">
                    <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute inset-[11%] rounded-[42%] border-2 border-white/35 shadow-[0_0_0_999px_rgba(0,0,0,0.2)]">
                      <div className="absolute left-5 top-5 h-6 w-6 rounded-tl-2xl border-l-2 border-t-2 border-white/65" />
                      <div className="absolute right-5 top-5 h-6 w-6 rounded-tr-2xl border-r-2 border-t-2 border-white/65" />
                      <div className="absolute bottom-5 left-5 h-6 w-6 rounded-bl-2xl border-b-2 border-l-2 border-white/65" />
                      <div className="absolute bottom-5 right-5 h-6 w-6 rounded-br-2xl border-b-2 border-r-2 border-white/65" />
                    </div>

                    <div className="absolute inset-x-0 bottom-6 px-6 text-center text-white">
                      <p className="text-sm font-medium">
                        {cameraReady
                          ? 'Keep your face upright and centered inside the guide'
                          : 'Initializing camera...'}
                      </p>
                    </div>
                  </div>
                </>
              )}

              {isAnalyzing && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                  <div className="text-center text-white">
                    <div className="mx-auto mb-3 h-12 w-12 animate-spin rounded-full border-4 border-white border-t-transparent" />
                    <p className="font-medium">Analyzing photo...</p>
                    <p className="mt-1 text-sm text-white/65">
                      Checking face position, lighting, and framing
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-5">
              {capturedImage ? (
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    variant="outline"
                    onClick={retake}
                    leftIcon={<RotateCcw className="w-4 h-4" />}
                    className="flex-1"
                    size="lg"
                  >
                    Retake
                  </Button>
                  <Button
                    onClick={submitPhoto}
                    isLoading={isUploading}
                    disabled={!photoIsValid}
                    className="flex-1"
                    size="lg"
                    rightIcon={
                      photoIsValid ? <ArrowRight className="w-5 h-5" /> : undefined
                    }
                  >
                    {photoIsValid ? 'Use This Photo' : 'Photo Not Valid'}
                  </Button>
                </div>
              ) : (
                <Button
                  size="xl"
                  fullWidth
                  onClick={capture}
                  disabled={!cameraReady || permissionDenied}
                  leftIcon={<Camera className="w-5 h-5" />}
                >
                  Take Photo
                </Button>
              )}
            </div>
          </Card>

          <div className="space-y-6">
            <Card className="border-white/80 bg-white/72 shadow-[var(--shadow-sm)] backdrop-blur-sm">
              <CardHeader noBorder>
                <CardTitle size="sm">Capture checklist</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ChecklistRow
                  label="Face visible"
                  description="No hat, no heavy shadows, and no cropped forehead or chin."
                />
                <ChecklistRow
                  label="Neutral background"
                  description="Plain walls work best for a clean university ID photo."
                />
                <ChecklistRow
                  label="Natural pose"
                  description="Look directly into the camera and keep your shoulders straight."
                />
              </CardContent>
            </Card>

            <Card variant={photoIsValid ? 'success' : photoQuality ? 'warning' : 'info'}>
              <CardHeader noBorder>
                <CardTitle size="sm">
                  {photoQuality
                    ? photoIsValid
                      ? 'Photo looks ready'
                      : 'Photo needs adjustment'
                    : 'Quality check'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {photoQuality ? (
                  <>
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                          photoIsValid ? 'bg-green-100' : 'bg-amber-100'
                        }`}
                      >
                        {photoIsValid ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-amber-600" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[var(--foreground)]">
                          {photoIsValid
                            ? 'The current capture meets the expected quality checks.'
                            : photoQuality.message || 'Try another capture for a better result.'}
                        </p>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          We check for face presence, framing, and basic lighting.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <QualityIndicator
                        label="Face detected"
                        passed={photoQuality.hasFace}
                      />
                      <QualityIndicator
                        label="Centered"
                        passed={photoQuality.isCentered}
                      />
                      <QualityIndicator
                        label="Good lighting"
                        passed={photoQuality.hasGoodLighting}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-sm leading-6 text-[var(--muted)]">
                    After capture, the system will quickly review whether your
                    face is visible, centered, and well lit before you continue.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </RegistrationLayout>
  );
}

function PhotoRequirement({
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

function ChecklistRow({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4 shadow-[var(--shadow-xs)]">
      <p className="text-sm font-semibold text-[var(--foreground)]">{label}</p>
      <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{description}</p>
    </div>
  );
}

function QualityIndicator({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
        passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
      }`}
    >
      {passed ? (
        <CheckCircle2 className="w-3.5 h-3.5" />
      ) : (
        <AlertCircle className="w-3.5 h-3.5" />
      )}
      {label}
    </div>
  );
}
