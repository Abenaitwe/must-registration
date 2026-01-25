'use client';

import { ReactNode } from 'react';
import { ProgressSteps } from '@/components/ui/progress-steps';
import type { VerificationState } from '@/types/database';

interface RegistrationLayoutProps {
  children: ReactNode;
  currentStep: number;
  verificationState?: VerificationState;
  studentName?: string;
}

const STEPS = [
  { number: 1, title: 'Functional Fees' },
  { number: 2, title: 'Guild Fees' },
  { number: 3, title: 'Academic Verification' },
  { number: 4, title: 'ID Photo' },
  { number: 5, title: 'Liveness Check' },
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
}: RegistrationLayoutProps) {
  const steps = STEPS.map((step) => ({
    ...step,
    status: getStepStatus(step.number, currentStep, verificationState),
  }));

  return (
    <div className="min-h-screen bg-[var(--avocado-50)]">
      {/* Header */}
      <header className="bg-white border-b border-[var(--border)] sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {/* MUST Logo placeholder */}
              <div className="w-10 h-10 bg-[var(--avocado-700)] rounded-[var(--radius-md)] flex items-center justify-center">
                <span className="text-white font-bold text-lg">M</span>
              </div>
              <div>
                <h1 className="text-lg font-semibold text-[var(--foreground)]">
                  MUST Registration
                </h1>
                {studentName && (
                  <p className="text-sm text-[var(--muted)]">{studentName}</p>
                )}
              </div>
            </div>
          </div>
          <ProgressSteps steps={steps} currentStep={currentStep} />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 py-6 md:py-8">
        <div className="animate-fade-in">{children}</div>
      </main>

      {/* Footer */}
      <footer className="mt-auto py-6 text-center text-sm text-[var(--muted)]">
        <p>Mbarara University of Science and Technology</p>
        <p className="mt-1">© {new Date().getFullYear()} Student Registration Portal</p>
      </footer>
    </div>
  );
}
