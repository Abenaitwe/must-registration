'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import QRCode from 'qrcode';
import { useRegistration } from '@/lib/registration-context';
import { RegistrationLayout } from '@/components/registration/registration-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingScreen } from '@/components/ui/spinner';
import {
  CheckCircle2,
  Copy,
  Download,
  LogOut,
  QrCode,
  Share2,
  Sparkles,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function CompletePage() {
  const { student, verificationState, isLoading } = useRegistration();
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [idPhotoUrl, setIdPhotoUrl] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    if (!isLoading && !verificationState?.completed_at) {
      if (verificationState?.current_step === 6) {
        router.replace('/registration/final-confirmation');
      } else {
        router.replace('/registration');
      }
    }
  }, [isLoading, verificationState, router]);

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
        <Card className="overflow-hidden border-[var(--success-border)] bg-[radial-gradient(circle_at_top_left,rgba(240,253,244,0.98),rgba(255,255,255,0.97)_58%)]">
          <CardContent className="space-y-5 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--success-bg)] shadow-[var(--shadow-sm)]">
              <CheckCircle2 className="h-10 w-10 text-green-500" />
            </div>
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--success-border)] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-green-700">
                Registration complete
              </div>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--foreground)]">
                Your MUST registration is now complete.
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-7 text-[var(--muted)]">
                Your registration token and QR code are ready below. Keep them safe,
                because they will help you verify your registration status later.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card variant="elevated" className="overflow-hidden">
          <div className="bg-gradient-to-r from-[var(--avocado-700)] to-[var(--avocado-600)] px-6 py-6 text-white">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-[var(--radius-lg)] bg-white shadow-[var(--shadow-sm)]">
                  <span className="text-xl font-bold text-[var(--avocado-700)]">M</span>
                </div>
                <div>
                  <p className="text-sm text-white/75">
                    Mbarara University of Science and Technology
                  </p>
                  <h3 className="text-xl font-semibold">Student Registration Record</h3>
                </div>
              </div>

              <div className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium">
                {completedDate.toLocaleDateString('en-UG', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
            </div>
          </div>

          <CardContent className="grid gap-6 lg:grid-cols-[1.08fr,0.92fr]">
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                {idPhotoUrl && (
                  <img
                    src={idPhotoUrl}
                    alt="Student photo"
                    className="h-28 w-24 rounded-[var(--radius-lg)] object-cover shadow-[var(--shadow-sm)]"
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

              <div className="grid gap-3 sm:grid-cols-2">
                <InfoTile
                  label="Admission Number"
                  value={student?.admission_number || 'Not linked'}
                />
                <InfoTile
                  label="Programme"
                  value={student?.program_name || 'Not linked'}
                />
                <InfoTile
                  label="Academic Year"
                  value={`${new Date().getFullYear()}/${new Date().getFullYear() + 1}`}
                />
                <InfoTile
                  label="Registration Date"
                  value={completedDate.toLocaleDateString('en-UG', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                />
              </div>

              <div className="rounded-[var(--radius-lg)] border border-[var(--avocado-100)] bg-[var(--avocado-25)] p-4">
                <p className="text-sm font-semibold text-[var(--foreground)]">
                  Registration token
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 rounded-[var(--radius-md)] bg-white px-3 py-3 font-mono text-lg font-bold text-[var(--avocado-700)] shadow-[var(--shadow-xs)]">
                    {student?.registration_token}
                  </code>
                  <button
                    onClick={copyToken}
                    className="rounded-[var(--radius-md)] p-3 transition-colors hover:bg-[var(--avocado-100)]"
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

            <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-white p-5 shadow-[var(--shadow-xs)]">
              <div className="flex flex-col items-center justify-center">
                {qrCodeUrl ? (
                  <img
                    src={qrCodeUrl}
                    alt="Registration QR Code"
                    className="h-44 w-44 md:h-52 md:w-52"
                  />
                ) : (
                  <div className="flex h-44 w-44 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--background-subtle)] md:h-52 md:w-52">
                    <QrCode className="h-12 w-12 text-[var(--muted-foreground)]" />
                  </div>
                )}
                <p className="mt-3 text-sm font-medium text-[var(--foreground)]">
                  Scan to verify registration
                </p>
                <p className="mt-1 text-center text-sm text-[var(--muted)]">
                  Use this QR code together with your token for verification at the
                  university.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[0.9fr,1.1fr]">
          <Card className="border-[var(--avocado-100)] bg-[linear-gradient(135deg,rgba(255,255,255,0.98),rgba(240,253,244,0.94))]">
            <CardHeader noBorder>
              <CardTitle size="sm">Save your registration proof</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                onClick={downloadQR}
                leftIcon={<Download className="w-4 h-4" />}
                fullWidth
              >
                Download QR Code
              </Button>
              {'share' in navigator && (
                <Button
                  variant="outline"
                  onClick={shareResult}
                  leftIcon={<Share2 className="w-4 h-4" />}
                  fullWidth
                >
                  Share Registration
                </Button>
              )}
              <Button
                variant="ghost"
                onClick={handleLogout}
                leftIcon={<LogOut className="w-4 h-4" />}
                fullWidth
              >
                Sign Out
              </Button>
            </CardContent>
          </Card>

          <Card variant="elevated">
            <CardHeader noBorder>
              <CardTitle size="sm">What happens next</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <NextStep>
                Save your registration token and QR code for future reference.
              </NextStep>
              <NextStep>
                Present your QR code or token whenever your registration needs to be verified.
              </NextStep>
              <NextStep>
                Follow university communication for exam cards, course registration, and ID collection.
              </NextStep>
              <div className="rounded-[var(--radius-lg)] border border-[var(--avocado-100)] bg-[var(--avocado-25)] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-[var(--avocado-700)] shadow-[var(--shadow-xs)]">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      Welcome to MUST
                    </p>
                    <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                      Your online registration journey is complete and ready for the
                      next university processes.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </RegistrationLayout>
  );
}

function InfoTile({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4 shadow-[var(--shadow-xs)]">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold text-[var(--foreground)]">
        {value}
      </p>
    </div>
  );
}

function NextStep({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-white p-4 shadow-[var(--shadow-xs)]">
      <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-500" />
      <p className="text-sm leading-6 text-[var(--foreground-secondary)]">
        {children}
      </p>
    </div>
  );
}
