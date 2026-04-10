'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { useRegistration } from '@/lib/registration-context';
import { RegistrationLayout } from '@/components/registration/registration-layout';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@/components/ui/card';
import { LoadingScreen } from '@/components/ui/spinner';
import {
  CheckCircle2,
  Download,
  Share2,
  Copy,
  LogOut,
  QrCode,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function CompletePage() {
  const { student, verificationState, isLoading } = useRegistration();
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [idPhotoUrl, setIdPhotoUrl] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  // Redirect if not completed
  useEffect(() => {
    if (!isLoading && !verificationState?.completed_at) {
      if (verificationState?.current_step === 6) {
        router.replace('/registration/final-confirmation');
      } else {
        router.replace('/registration');
      }
    }
  }, [isLoading, verificationState, router]);

  // Generate QR code
  useEffect(() => {
    async function generateQR() {
      if (!student?.registration_token) return;

      try {
        const qrData = JSON.stringify({
          token: student.registration_token,
          name: student.full_name,
          email: student.email,
          timestamp: verificationState?.completed_at,
        });

        const url = await QRCode.toDataURL(qrData, {
          width: 256,
          margin: 2,
          color: {
            dark: '#2d5f2d',
            light: '#ffffff',
          },
        });

        setQrCodeUrl(url);
      } catch (err) {
        console.error('QR generation error:', err);
      }
    }

    generateQR();
  }, [student, verificationState?.completed_at]);

  // Fetch ID photo
  useEffect(() => {
    async function fetchIdPhoto() {
      if (!student?.id) return;

      const { data: imageData } = await supabase
        .from('images')
        .select('storage_path')
        .eq('student_id', student.id)
        .eq('image_type', 'id_photo')
        .maybeSingle();

      if (imageData) {
        const image = imageData as { storage_path: string };
        const { data: urlData } = supabase.storage
          .from('student-images')
          .getPublicUrl(image.storage_path);

        setIdPhotoUrl(urlData.publicUrl);
      }
    }

    fetchIdPhoto();
  }, [student?.id, supabase]);

  async function copyToken() {
    if (!student?.registration_token) return;

    try {
      await navigator.clipboard.writeText(student.registration_token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Copy error:', err);
    }
  }

  async function downloadQR() {
    if (!qrCodeUrl) return;

    const link = document.createElement('a');
    link.download = `MUST-Registration-${student?.registration_token}.png`;
    link.href = qrCodeUrl;
    link.click();
  }

  async function shareResult() {
    if (!student) return;

    try {
      await navigator.share({
        title: 'MUST Registration Complete',
        text: `I've completed my student registration at MUST! Token: ${student.registration_token}`,
        url: window.location.href,
      });
    } catch {
      // Share API not available or user cancelled
      console.log('Share cancelled or not available');
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (isLoading) {
    return <LoadingScreen message="Loading registration details..." />;
  }

  const completedDate = verificationState?.completed_at
    ? new Date(verificationState.completed_at)
    : new Date();

  return (
    <RegistrationLayout
      currentStep={6}
      verificationState={verificationState ?? undefined}
      studentName={student?.full_name}
      showProgress={false}
    >
      <div className="space-y-6 pb-8">
        {/* Success Header */}
        <div className="text-center py-6">
          <div className="w-20 h-20 bg-[var(--success-bg)] rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl md:text-3xl font-bold text-[var(--foreground)]">
            Registration Complete!
          </h2>
          <p className="text-[var(--muted)] mt-2">
            Congratulations! You have successfully completed your registration.
          </p>
        </div>

        {/* Registration Card */}
        <Card variant="elevated" className="overflow-hidden">
          {/* Header with accent color */}
          <div className="bg-gradient-to-r from-[var(--avocado-700)] to-[var(--avocado-600)] p-6 text-white">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-white rounded-[var(--radius-lg)] flex items-center justify-center">
                <span className="text-[var(--avocado-700)] font-bold text-xl">M</span>
              </div>
              <div>
                <p className="text-white/80 text-sm">Mbarara University of Science and Technology</p>
                <h3 className="font-bold text-xl">Student Registration</h3>
              </div>
            </div>
          </div>

          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Student Info */}
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-4">
                  {idPhotoUrl && (
                    <img
                      src={idPhotoUrl}
                      alt="Student photo"
                      className="w-24 h-28 object-cover rounded-[var(--radius-md)] border-2 border-[var(--border)]"
                    />
                  )}
                  <div>
                    <h4 className="text-xl font-semibold text-[var(--foreground)]">
                      {student?.full_name}
                    </h4>
                    <p className="text-[var(--muted)]">{student?.email}</p>
                    {student?.phone && (
                      <p className="text-[var(--muted)]">{student.phone}</p>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--border)]">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-[var(--muted)]">Registration Date</p>
                      <p className="font-medium">
                        {completedDate.toLocaleDateString('en-UG', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--muted)]">Academic Year</p>
                      <p className="font-medium">{new Date().getFullYear()}/{new Date().getFullYear() + 1}</p>
                    </div>
                    <div>
                      <p className="text-[var(--muted)]">Admission Number</p>
                      <p className="font-medium">
                        {student?.admission_number || 'Not linked'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[var(--muted)]">Programme</p>
                      <p className="font-medium">
                        {student?.program_name || 'Not linked'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Registration Token */}
                <div className="bg-[var(--avocado-50)] p-4 rounded-[var(--radius-md)]">
                  <p className="text-sm text-[var(--muted)] mb-1">
                    Registration Token
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="text-lg font-mono font-bold text-[var(--avocado-700)] flex-1">
                      {student?.registration_token}
                    </code>
                    <button
                      onClick={copyToken}
                      className="p-2 hover:bg-[var(--avocado-100)] rounded-[var(--radius-sm)] transition-colors"
                      title="Copy token"
                    >
                      {copied ? (
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      ) : (
                        <Copy className="w-5 h-5 text-[var(--avocado-600)]" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center justify-center p-4 bg-white rounded-[var(--radius-md)] border border-[var(--border)]">
                {qrCodeUrl ? (
                  <img
                    src={qrCodeUrl}
                    alt="Registration QR Code"
                    className="w-40 h-40 md:w-48 md:h-48"
                  />
                ) : (
                  <div className="w-40 h-40 md:w-48 md:h-48 bg-gray-100 rounded flex items-center justify-center">
                    <QrCode className="w-12 h-12 text-gray-300" />
                  </div>
                )}
                <p className="text-xs text-[var(--muted)] mt-2 text-center">
                  Scan to verify registration
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <Button
            variant="outline"
            onClick={downloadQR}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Download QR
          </Button>
          {'share' in navigator && (
            <Button
              variant="outline"
              onClick={shareResult}
              leftIcon={<Share2 className="w-4 h-4" />}
            >
              Share
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={handleLogout}
            leftIcon={<LogOut className="w-4 h-4" />}
            className="md:col-start-3"
          >
            Sign Out
          </Button>
        </div>

        {/* Next Steps */}
        <Card variant="bordered">
          <CardHeader>
            <CardTitle className="text-lg">What&apos;s Next?</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span>
                  Save your registration token and QR code for future reference
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span>
                  Visit the MUST campus to collect your student ID card
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span>
                  Check your email for course registration information
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                <span>
                  Present your QR code at the registration desk for verification
                </span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Footer Message */}
        <div className="text-center py-4">
          <p className="text-[var(--muted)] text-sm">
            Welcome to Mbarara University of Science and Technology!
          </p>
          <p className="text-[var(--avocado-600)] font-medium mt-1">
            🎓 Your journey starts here
          </p>
        </div>
      </div>
    </RegistrationLayout>
  );
}
