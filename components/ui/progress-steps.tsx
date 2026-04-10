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
  variant?: 'default' | 'compact';
}

export function ProgressSteps({ steps, currentStep, variant = 'default' }: ProgressStepsProps) {
  if (variant === 'compact') {
    return <ProgressStepsCompact steps={steps} />;
  }

  return (
    <div className="w-full">
      {/* Mobile: Compact horizontal dots with progress bar */}
      <div className="md:hidden">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-[var(--avocado-700)]">
            Step {currentStep} of {steps.length}
          </p>
          <p className="text-sm text-[var(--muted)]">
            {Math.round((currentStep / steps.length) * 100)}% complete
          </p>
        </div>
        
        {/* Progress bar */}
        <div className="h-1 bg-[var(--avocado-100)] rounded-full overflow-hidden mb-3">
          <div
            className="h-full bg-gradient-to-r from-[var(--avocado-500)] to-[var(--avocado-400)] rounded-full transition-all duration-500 ease-out"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />
        </div>

        {/* Current step title */}
        <p className="text-[17px] font-semibold text-[var(--foreground)] tracking-tight">
          {steps[currentStep - 1]?.title}
        </p>
      </div>

      {/* Desktop: Full step indicators */}
      <div className="hidden md:block">
        <div className="flex items-start justify-between relative">
          {/* Background line */}
          <div className="absolute top-5 left-0 right-0 h-[2px] bg-[var(--avocado-100)]" />
          
          {/* Progress line */}
          <div 
            className="absolute top-5 left-0 h-[2px] bg-gradient-to-r from-[var(--avocado-600)] to-[var(--avocado-500)] transition-all duration-500 ease-out"
            style={{ 
              width: `${((currentStep - 1) / (steps.length - 1)) * 100}%`,
            }}
          />

          {steps.map((step) => (
            <div
              key={step.number}
              className="relative flex flex-col items-center z-10"
              style={{ flex: 1 }}
            >
              <StepCircle step={step} />
              <div className="mt-3 text-center">
                <p
                  className={`
                    text-[11px] uppercase tracking-wider font-medium mb-0.5
                    ${step.status === 'current' 
                      ? 'text-[var(--avocado-600)]' 
                      : step.status === 'completed'
                      ? 'text-[var(--avocado-500)]'
                      : 'text-[var(--muted-foreground)]'
                    }
                  `}
                >
                  Step {step.number}
                </p>
                <p
                  className={`
                    text-[13px] font-medium max-w-[100px]
                    ${step.status === 'current' 
                      ? 'text-[var(--foreground)]' 
                      : step.status === 'completed'
                      ? 'text-[var(--avocado-700)]'
                      : 'text-[var(--muted)]'
                    }
                  `}
                >
                  {step.title}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepCircle({ step }: { step: Step }) {
  const isCompleted = step.status === 'completed';
  const isCurrent = step.status === 'current';
  const isFailed = step.status === 'failed';

  return (
    <div
      className={`
        relative flex items-center justify-center
        w-10 h-10 rounded-full
        font-semibold text-sm
        transition-all duration-300 ease-out
        ${
          isCompleted
            ? 'bg-[var(--avocado-500)] text-white'
            : isCurrent
            ? 'bg-[var(--avocado-700)] text-white shadow-[0_0_0_4px_var(--avocado-100)]'
            : isFailed
            ? 'bg-[var(--error)] text-white'
            : 'bg-white border-2 border-[var(--avocado-200)] text-[var(--muted)]'
        }
      `}
    >
      {/* Pulse animation for current step */}
      {isCurrent && (
        <span className="absolute inset-0 rounded-full bg-[var(--avocado-500)] animate-ping opacity-20" />
      )}
      
      {isCompleted ? (
        <Check className="w-5 h-5" strokeWidth={2.5} />
      ) : isFailed ? (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ) : (
        <span className={isCurrent ? 'relative z-10' : ''}>{step.number}</span>
      )}
    </div>
  );
}

// Compact variant for very tight spaces
function ProgressStepsCompact({ steps }: { steps: Step[] }) {
  return (
    <div className="flex items-center gap-1.5">
      {steps.map((step) => (
        <div
          key={step.number}
          className={`
            h-1.5 flex-1 rounded-full transition-all duration-300
            ${step.status === 'completed' 
              ? 'bg-[var(--avocado-500)]' 
              : step.status === 'current'
              ? 'bg-[var(--avocado-700)]'
              : 'bg-[var(--avocado-100)]'
            }
          `}
        />
      ))}
    </div>
  );
}

// Simplified linear progress bar
export function ProgressBar({ 
  currentStep, 
  totalSteps,
  showLabel = true,
  size = 'md'
}: { 
  currentStep: number; 
  totalSteps: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const progress = ((currentStep - 1) / (totalSteps - 1)) * 100;

  const sizeStyles = {
    sm: 'h-1',
    md: 'h-1.5',
    lg: 'h-2',
  };

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between mb-2">
          <span className="text-sm font-medium text-[var(--avocado-700)]">
            Step {currentStep} of {totalSteps}
          </span>
          <span className="text-sm text-[var(--muted)]">
            {Math.round((currentStep / totalSteps) * 100)}%
          </span>
        </div>
      )}
      <div className={`${sizeStyles[size]} bg-[var(--avocado-100)] rounded-full overflow-hidden`}>
        <div
          className="h-full bg-gradient-to-r from-[var(--avocado-600)] to-[var(--avocado-400)] rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

// Numbered step indicator for step pages
export function StepIndicator({ 
  stepNumber, 
  totalSteps,
  title,
  subtitle
}: { 
  stepNumber: number; 
  totalSteps: number;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex items-center justify-center w-12 h-12 rounded-[var(--radius-lg)] bg-gradient-to-br from-[var(--avocado-600)] to-[var(--avocado-700)] text-white font-bold text-lg shadow-[var(--shadow-primary)]">
        {stepNumber}
      </div>
      <div className="flex-1 pt-1">
        <p className="text-xs uppercase tracking-wider text-[var(--muted)] font-medium mb-0.5">
          Step {stepNumber} of {totalSteps}
        </p>
        <h2 className="text-xl font-semibold text-[var(--foreground)] tracking-tight">
          {title}
        </h2>
        {subtitle && (
          <p className="text-[15px] text-[var(--muted)] mt-1">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
