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
    <div className="min-h-screen min-h-[100dvh] flex flex-col bg-[var(--background-subtle)]">
      {/* Header - Sticky with glass effect */}
      <header className="sticky top-0 z-[var(--z-sticky)] bg-white/90 backdrop-blur-xl border-b border-[var(--border)]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          {/* Top bar with logo and user */}
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              {/* MUST Logo */}
              <div className="w-10 h-10 bg-gradient-to-br from-[var(--avocado-600)] to-[var(--avocado-700)] rounded-[var(--radius-md)] flex items-center justify-center shadow-[var(--shadow-sm)]">
                <span className="text-white font-bold text-lg tracking-tight">M</span>
              </div>
              <div className="hidden sm:block">
                <h1 className="text-[15px] font-semibold text-[var(--foreground)] tracking-tight">
                  MUST Registration
                </h1>
                <p className="text-xs text-[var(--muted)]">
                  Student Portal
                </p>
              </div>
            </div>

            {/* User info */}
            {studentName && (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[var(--avocado-100)] flex items-center justify-center">
                  <span className="text-sm font-semibold text-[var(--avocado-700)]">
                    {studentName.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm font-medium text-[var(--foreground)] hidden sm:block max-w-[150px] truncate">
                  {studentName}
                </span>
              </div>
            )}
          </div>

          {/* Progress Steps */}
          {showProgress && (
            <div className="pb-4">
              <ProgressSteps steps={steps} currentStep={currentStep} />
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="animate-fade-in-up">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 sm:py-8 text-center border-t border-[var(--border-subtle)] bg-white">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-5 h-5 rounded bg-[var(--avocado-700)] flex items-center justify-center">
              <span className="text-white font-bold text-[10px]">M</span>
            </div>
            <p className="text-sm font-medium text-[var(--foreground)]">
              Mbarara University of Science and Technology
            </p>
          </div>
          <p className="text-xs text-[var(--muted)]">
            © {new Date().getFullYear()} Student Registration Portal
          </p>
        </div>
      </footer>
    </div>
  );
}

// Page header component for step pages
interface StepPageHeaderProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
}

export function StepPageHeader({ title, description, icon }: StepPageHeaderProps) {
  return (
    <div className="mb-6 sm:mb-8">
      {icon && (
        <div className="w-14 h-14 rounded-2xl bg-[var(--avocado-100)] flex items-center justify-center mb-4 text-[var(--avocado-600)]">
          {icon}
        </div>
      )}
      <h2 className="text-2xl sm:text-[28px] font-semibold text-[var(--foreground)] tracking-tight leading-tight">
        {title}
      </h2>
      {description && (
        <p className="text-[15px] sm:text-base text-[var(--muted)] mt-2 leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}

// Section divider
export function SectionDivider({ label }: { label?: string }) {
  if (!label) {
    return <div className="h-px bg-[var(--border)] my-6" />;
  }

  return (
    <div className="flex items-center gap-4 my-6">
      <div className="flex-1 h-px bg-[var(--border)]" />
      <span className="text-xs uppercase tracking-wider text-[var(--muted)] font-medium">
        {label}
      </span>
      <div className="flex-1 h-px bg-[var(--border)]" />
    </div>
  );
}
