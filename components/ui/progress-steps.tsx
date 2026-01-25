'use client';

import { Check } from 'lucide-react';

interface Step {
  number: number;
  title: string;
  status: 'pending' | 'current' | 'completed' | 'failed';
}

interface ProgressStepsProps {
  steps: Step[];
  currentStep: number;
}

export function ProgressSteps({ steps, currentStep }: ProgressStepsProps) {
  return (
    <div className="w-full">
      {/* Mobile: Horizontal compact view */}
      <div className="flex items-center justify-between md:hidden">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center">
            <StepCircle step={step} currentStep={currentStep} />
            {index < steps.length - 1 && (
              <div
                className={`
                  h-0.5 w-6 mx-1
                  ${step.status === 'completed' ? 'bg-[var(--avocado-500)]' : 'bg-gray-200'}
                `}
              />
            )}
          </div>
        ))}
      </div>

      {/* Mobile: Current step label */}
      <div className="mt-3 text-center md:hidden">
        <p className="text-sm font-medium text-[var(--avocado-700)]">
          Step {currentStep} of {steps.length}
        </p>
        <p className="text-base font-semibold text-[var(--foreground)]">
          {steps[currentStep - 1]?.title}
        </p>
      </div>

      {/* Desktop: Full vertical/horizontal view */}
      <div className="hidden md:flex md:items-center md:justify-between">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center flex-1">
            <div className="flex items-center">
              <StepCircle step={step} currentStep={currentStep} />
              <div className="ml-3">
                <p
                  className={`
                    text-xs uppercase tracking-wide
                    ${step.status === 'current' ? 'text-[var(--avocado-600)]' : 'text-[var(--muted)]'}
                  `}
                >
                  Step {step.number}
                </p>
                <p
                  className={`
                    text-sm font-medium
                    ${step.status === 'current' ? 'text-[var(--foreground)]' : 'text-[var(--muted)]'}
                    ${step.status === 'completed' ? 'text-[var(--avocado-700)]' : ''}
                  `}
                >
                  {step.title}
                </p>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`
                  flex-1 h-0.5 mx-4
                  ${step.status === 'completed' ? 'bg-[var(--avocado-500)]' : 'bg-gray-200'}
                `}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function StepCircle({ step, currentStep }: { step: Step; currentStep: number }) {
  const isCurrent = step.number === currentStep;
  const isCompleted = step.status === 'completed';
  const isFailed = step.status === 'failed';

  return (
    <div
      className={`
        flex items-center justify-center
        w-10 h-10 rounded-full
        font-semibold text-sm
        transition-all duration-300
        ${
          isCompleted
            ? 'bg-[var(--avocado-500)] text-white'
            : isCurrent
            ? 'bg-[var(--avocado-700)] text-white shadow-lg shadow-[var(--avocado-500)]/30'
            : isFailed
            ? 'bg-[var(--error)] text-white'
            : 'bg-gray-100 text-[var(--muted)]'
        }
      `}
    >
      {isCompleted ? (
        <Check className="w-5 h-5" />
      ) : (
        step.number
      )}
    </div>
  );
}

// Simplified linear progress bar for very small screens
export function ProgressBar({ currentStep, totalSteps }: { currentStep: number; totalSteps: number }) {
  const progress = ((currentStep - 1) / (totalSteps - 1)) * 100;

  return (
    <div className="w-full">
      <div className="flex justify-between mb-2">
        <span className="text-sm font-medium text-[var(--avocado-700)]">
          Step {currentStep} of {totalSteps}
        </span>
        <span className="text-sm text-[var(--muted)]">
          {Math.round((currentStep / totalSteps) * 100)}%
        </span>
      </div>
      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[var(--avocado-500)] rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
