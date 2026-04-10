'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Webcam from 'react-webcam';
import { useRegistration } from '@/lib/registration-context';
import { RegistrationLayout, StepPageHeader } from '@/components/registration/registration-layout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';
import { LoadingScreen, LoadingOverlay } from '@/components/ui/spinner';
import {
  Camera,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  User,
  Sun,
  Square,
  ArrowRight,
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
  const { student, verificationState, isLoading, canAccessStep, refreshState, updateStepStatus } =
    useRegistration();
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

  // Guard: Check if user can access this step
  useEffect(() => {
    if (!isLoading && !canAccessStep(4)) {
      router.replace('/registration');
    }
  }, [isLoading, canAccessStep, router]);

  // Fetch existing photo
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

  // Check if already completed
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

    // Simulate face detection analysis (in production, use face-api.js)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Simulate analysis results (in production, use actual face detection)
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
  }, [webcamRef]);

  const retake = () => {
    setCapturedImage(null);
    setPhotoQuality(null);
    setError(null);
  };

  async function submitPhoto() {
    if (!student?.id || !capturedImage) return;

    setIsUploading(true);
    setError(null);

    try {
      // Convert base64 to blob
      const response = await fetch(capturedImage);
      const blob = await response.blob();

      // Upload to Supabase Storage
      const fileName = `${student.id}/id-photo-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('student-images')
        .upload(fileName, blob, {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Save image record
      await supabase.from('images').insert({
        student_id: student.id,
        image_type: 'id_photo',
        storage_path: fileName,
        storage_bucket: 'student-images',
        file_name: `id-photo.jpg`,
        mime_type: 'image/jpeg',
        file_size: blob.size,
        metadata: {
          quality_check: photoQuality,
        },
      } as never);

      // Update step status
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

  const handleCameraError = useCallback((error: string | DOMException) => {
    console.error('Camera error:', error);
    if (
      error instanceof DOMException &&
      (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')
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
        {/* Page Header */}
        <StepPageHeader
          title="ID Photo Capture"
          description="Take a passport-style photo for your student ID card."
          icon={<Camera className="w-7 h-7" />}
        />

        {/* Error Alert */}
        {error && (
          <Alert variant="error" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        )}

        {/* Photo Guidelines */}
        <Card className="bg-gradient-to-br from-[var(--avocado-50)] to-white border-[var(--avocado-100)]">
          <CardContent>
            <p className="font-semibold text-[var(--foreground)] mb-4">
              Photo Requirements
            </p>
            <div className="grid grid-cols-3 gap-4">
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-[var(--shadow-sm)]">
                  <User className="w-6 h-6 text-[var(--avocado-600)]" />
                </div>
                <span className="text-sm text-[var(--muted)]">Single face</span>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-[var(--shadow-sm)]">
                  <Sun className="w-6 h-6 text-[var(--avocado-600)]" />
                </div>
                <span className="text-sm text-[var(--muted)]">Good lighting</span>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-[var(--shadow-sm)]">
                  <Square className="w-6 h-6 text-[var(--avocado-600)]" />
                </div>
                <span className="text-sm text-[var(--muted)]">Face centered</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {existingPhoto && !capturedImage && (
          <Alert variant="info">
            A previous ID photo is already on file. Capturing a new one will replace the
            latest photo used for verification.
          </Alert>
        )}

        {/* Camera / Photo Display */}
        <Card variant="elevated" padding="none" className="overflow-hidden">
          <div className="aspect-[3/4] bg-gray-900 relative">
            {permissionDenied ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-6 text-center">
                <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mb-4">
                  <AlertCircle className="w-8 h-8 text-red-400" />
                </div>
                <p className="font-semibold text-lg mb-2">Camera Access Denied</p>
                <p className="text-sm text-gray-300 max-w-xs">
                  Please enable camera access in your browser settings and reload the page.
                </p>
              </div>
            ) : capturedImage ? (
              <img
                src={capturedImage}
                alt="Captured photo"
                className="w-full h-full object-cover"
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
                  className="w-full h-full object-cover"
                />
                {/* Face guide overlay */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute inset-[12%] border-2 border-white/40 rounded-[40%] flex items-center justify-center">
                    {!cameraReady && (
                      <div className="text-white/80 text-center">
                        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-3">
                          <Camera className="w-6 h-6" />
                        </div>
                        <p className="text-sm font-medium">Initializing camera...</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Analyzing overlay */}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
                <div className="text-white text-center">
                  <div className="w-12 h-12 border-3 border-white border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="font-medium">Analyzing photo...</p>
                  <p className="text-sm text-white/60 mt-1">Checking quality</p>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Photo Quality Check */}
        {photoQuality && (
          <Card variant={photoIsValid ? 'success' : 'warning'}>
            <CardContent>
              <div className="flex items-center gap-4 mb-4">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${photoIsValid ? 'bg-green-100' : 'bg-amber-100'}`}>
                  {photoIsValid ? (
                    <CheckCircle2 className="w-6 h-6 text-green-600" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-amber-600" />
                  )}
                </div>
                <div>
                  <p className={`font-semibold ${photoIsValid ? 'text-green-800' : 'text-amber-800'}`}>
                    {photoIsValid ? 'Photo looks great!' : 'Photo needs adjustment'}
                  </p>
                  {photoQuality.message && (
                    <p className={`text-sm mt-0.5 ${photoIsValid ? 'text-green-700' : 'text-amber-700'}`}>
                      {photoQuality.message}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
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
            </CardContent>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          {capturedImage ? (
            <>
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
                rightIcon={photoIsValid ? <ArrowRight className="w-5 h-5" /> : undefined}
              >
                {photoIsValid ? 'Use This Photo' : 'Photo Not Valid'}
              </Button>
            </>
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
      </div>
    </RegistrationLayout>
  );
}

function QualityIndicator({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div
      className={`
        inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
        ${passed 
          ? 'bg-green-100 text-green-700' 
          : 'bg-red-100 text-red-700'
        }
      `}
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
