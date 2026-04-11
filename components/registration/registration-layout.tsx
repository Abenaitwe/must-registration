'use client';

import { ReactNode } from 'react';
import { ProgressSteps } from '@/components/ui/progress-steps';
import type { VerificationState } from '@/types/database';

interface RegistrationLayoutProps {
  children: ReactNode;
  currentStep: number;
  verificationState?: VerificationState;
  studentName?: string;
  showProgress?: boolean;
}

const STEPS = [
  { number: 1, title: 'Functional Fees' },
  { number: 2, title: 'Guild Fees' },
  { number: 3, title: 'Academic Verification' },
  { number: 4, title: 'ID Photo' },
  { number: 5, title: 'Liveness Check' },
  { number: 6, title: 'Final Review' },
];

function getStepStatus(
  stepNumber: number,
  currentStep: number,
  verificationState?: VerificationState
): 'pending' | 'current' | 'completed' | 'failed' {
  if (!verificationState) {
    return stepNumber === currentStep ? 'current' : 'pending';
  }

  const stepMap: Record<number, keyof VerificationState> = {
    1: 'step_1_functional_fees',
    2: 'step_2_guild_fees',
    3: 'step_3_academic',
    4: 'step_4_photo',
    5: 'step_5_liveness',
  };

  const stepKey = stepMap[stepNumber];
  const status = verificationState[stepKey] as string;

  if (status === 'completed') return 'completed';
  if (status === 'failed') return 'failed';
  if (stepNumber === currentStep) return 'current';
  return 'pending';
}

export function RegistrationLayout({
  children,
  currentStep,
  verificationState,
  studentName,
  showProgress = true,
}: RegistrationLayoutProps) {
  const steps = STEPS.map((step) => ({
    ...step,
    status: getStepStatus(step.number, currentStep, verificationState),
  }));

  return (
    <div className="relative min-h-screen min-h-[100dvh] overflow-hidden bg-[var(--background-subtle)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-[radial-gradient(circle_at_top,rgba(184,228,184,0.75),transparent_62%)]" />
      <div className="pointer-events-none absolute -left-20 bottom-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(216,242,216,0.9),transparent_68%)] blur-2xl" />
      <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(238,246,196,0.65),transparent_68%)] blur-2xl" />

      <div className="relative flex min-h-screen min-h-[100dvh] flex-col">
        <header className="sticky top-0 z-[var(--z-sticky)] border-b border-white/70 bg-white/82 backdrop-blur-xl">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <div className="flex items-center justify-between py-3 sm:h-20">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 rounded-[20px] bg-[var(--flesh-200)] blur-md opacity-80" />
                  <div className="relative flex h-11 w-11 items-center justify-center rounded-[18px] bg-gradient-to-br from-[var(--avocado-600)] via-[var(--avocado-700)] to-[var(--avocado-800)] shadow-[var(--shadow-primary)]">
                    <span className="text-lg font-bold tracking-tight text-white">M</span>
                  </div>
                </div>

                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-[var(--avocado-100)] bg-white/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--avocado-700)] shadow-[var(--shadow-xs)]">
                    Secure registration
                  </div>
                  <h1 className="mt-2 text-[15px] font-semibold tracking-tight text-[var(--foreground)] sm:text-base">
                    MUST Registration
                  </h1>
                  <p className="text-xs text-[var(--muted)]">
                    Student onboarding portal
                  </p>
                </div>
              </div>

              {studentName && (
                <div className="flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-2.5 py-2 shadow-[var(--shadow-xs)]">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--avocado-100)]">
                    <span className="text-sm font-semibold text-[var(--avocado-700)]">
                      {studentName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--muted)]">
                      Active student
                    </p>
                    <span className="block max-w-[180px] truncate text-sm font-medium text-[var(--foreground)]">
                      {studentName}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {showProgress && (
              <div className="pb-4">
                <ProgressSteps steps={steps} currentStep={currentStep} />
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto flex-1 w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
          <div className="animate-fade-in-up">{children}</div>
        </main>

        <footer className="border-t border-white/70 bg-white/72 py-6 sm:py-8 backdrop-blur-sm">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <div className="mb-3 flex items-center justify-center gap-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--avocado-700)] shadow-[var(--shadow-sm)]">
                <span className="text-xs font-bold text-white">M</span>
              </div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                Mbarara University of Science and Technology
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--muted)]">
              <span>Student registration portal</span>
              <span className="h-1 w-1 rounded-full bg-[var(--avocado-300)]" />
              <span>Secure online onboarding</span>
              <span className="h-1 w-1 rounded-full bg-[var(--avocado-300)]" />
              <span>&copy; {new Date().getFullYear()}</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

interface StepPageHeaderProps {
  title: string;
  description?: string;
  icon?: ReactNode;
}

export function StepPageHeader({
  title,
  description,
  icon,
}: StepPageHeaderProps) {
  return (
    <div className="mb-6 sm:mb-8">
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--avocado-700)]">
        Registration step
      </p>

      {icon && (
        <div className="mb-4 inline-flex items-center gap-3 rounded-[24px] border border-white/80 bg-white/72 px-4 py-3 text-[var(--avocado-600)] shadow-[var(--shadow-sm)] backdrop-blur-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--avocado-100)]">
            {icon}
          </div>
          <div className="text-left">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
              MUST online registration
            </p>
            <p className="text-sm font-medium text-[var(--foreground)]">
              Guided student onboarding
            </p>
          </div>
        </div>
      )}

      <h2 className="text-2xl font-semibold leading-tight tracking-tight text-[var(--foreground)] sm:text-[28px]">
        {title}
      </h2>

      {description && (
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--muted)] sm:text-base">
          {description}
        </p>
      )}
    </div>
  );
}

export function SectionDivider({ label }: { label?: string }) {
  if (!label) {
    return <div className="my-6 h-px bg-[var(--border)]" />;
  }

  return (
    <div className="my-6 flex items-center gap-4">
      <div className="h-px flex-1 bg-[var(--border)]" />
      <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
        {label}
      </span>
      <div className="h-px flex-1 bg-[var(--border)]" />
    </div>
  );
}
