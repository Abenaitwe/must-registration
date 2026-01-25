'use client';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  const sizeStyles = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  };

  return (
    <div
      className={`
        ${sizeStyles[size]}
        border-[var(--avocado-200)]
        border-t-[var(--avocado-600)]
        rounded-full
        animate-spin
        ${className}
      `}
      role="status"
      aria-label="Loading"
    />
  );
}

export function LoadingScreen({ message = 'Loading...' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
      <Spinner size="lg" />
      <p className="mt-4 text-[var(--muted)] text-center">{message}</p>
    </div>
  );
}

export function LoadingOverlay({ message = 'Processing...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
      <div className="bg-white p-8 rounded-[var(--radius-xl)] shadow-[var(--shadow-lg)] flex flex-col items-center">
        <Spinner size="lg" />
        <p className="mt-4 text-[var(--foreground)] font-medium">{message}</p>
      </div>
    </div>
  );
}
