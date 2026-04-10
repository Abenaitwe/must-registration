'use client';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function Spinner({ size = 'md', className = '' }: SpinnerProps) {
  const sizeStyles = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-8 h-8 border-[3px]',
  };

  return (
    <div
      className={`
        ${sizeStyles[size]}
        rounded-full
        border-[var(--avocado-200)]
        border-t-[var(--avocado-600)]
        animate-spin
        ${className}
      `}
      role="status"
      aria-label="Loading"
    />
  );
}

// Full screen loading state
interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = 'Loading...' }: LoadingScreenProps) {
  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col items-center justify-center bg-[var(--background-subtle)] p-4">
      <div className="flex flex-col items-center gap-4">
        {/* Animated logo */}
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--avocado-600)] to-[var(--avocado-700)] flex items-center justify-center shadow-[var(--shadow-lg)]">
            <span className="text-white font-bold text-2xl">M</span>
          </div>
          {/* Pulsing ring */}
          <div className="absolute inset-0 rounded-2xl border-2 border-[var(--avocado-400)] animate-ping opacity-30" />
        </div>
        
        <div className="text-center">
          <p className="text-[15px] font-medium text-[var(--foreground)]">{message}</p>
          <p className="text-sm text-[var(--muted)] mt-1">Please wait...</p>
        </div>
      </div>
    </div>
  );
}

// Overlay loading state
interface LoadingOverlayProps {
  message?: string;
}

export function LoadingOverlay({ message }: LoadingOverlayProps) {
  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-black/20 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-[var(--shadow-xl)] p-6 flex flex-col items-center gap-4 animate-scale-in max-w-[280px] mx-4">
        <Spinner size="lg" />
        {message && (
          <p className="text-[15px] font-medium text-[var(--foreground)] text-center">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}

// Inline loading state for buttons/cards
interface LoadingInlineProps {
  message?: string;
}

export function LoadingInline({ message }: LoadingInlineProps) {
  return (
    <div className="flex items-center justify-center gap-3 py-4">
      <Spinner size="sm" />
      {message && (
        <p className="text-sm text-[var(--muted)]">{message}</p>
      )}
    </div>
  );
}

// Skeleton loading placeholder
interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

export function Skeleton({ 
  className = '', 
  variant = 'text',
  width,
  height
}: SkeletonProps) {
  const variantStyles = {
    text: 'rounded-[var(--radius-sm)] h-4',
    circular: 'rounded-full',
    rectangular: 'rounded-[var(--radius-md)]',
  };

  return (
    <div
      className={`
        skeleton
        ${variantStyles[variant]}
        ${className}
      `}
      style={{ width, height }}
    />
  );
}

// Skeleton for card content
export function CardSkeleton() {
  return (
    <div className="bg-white rounded-[var(--radius-lg)] border border-[var(--border)] p-6 space-y-4">
      <Skeleton className="w-32 h-5" />
      <Skeleton className="w-full h-4" />
      <Skeleton className="w-3/4 h-4" />
      <div className="pt-4">
        <Skeleton className="w-full h-12 rounded-[var(--radius-md)]" variant="rectangular" />
      </div>
    </div>
  );
}
