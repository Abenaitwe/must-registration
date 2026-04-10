'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  onDismiss?: () => void;
  size?: 'sm' | 'md';
}

const Alert = forwardRef<HTMLDivElement, AlertProps>(
  ({ children, variant = 'info', title, onDismiss, size = 'md', className = '', ...props }, ref) => {
    const variantStyles = {
      info: {
        container: 'bg-[var(--info-bg)] border-[var(--info-border)]',
        icon: <Info className="w-5 h-5 text-[var(--info)]" />,
        title: 'text-[var(--info)]',
        text: 'text-sky-700',
      },
      success: {
        container: 'bg-[var(--success-bg)] border-[var(--success-border)]',
        icon: <CheckCircle2 className="w-5 h-5 text-[var(--success)]" />,
        title: 'text-[var(--success)]',
        text: 'text-green-700',
      },
      warning: {
        container: 'bg-[var(--warning-bg)] border-[var(--warning-border)]',
        icon: <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />,
        title: 'text-[var(--warning)]',
        text: 'text-amber-700',
      },
      error: {
        container: 'bg-[var(--error-bg)] border-[var(--error-border)]',
        icon: <AlertCircle className="w-5 h-5 text-[var(--error)]" />,
        title: 'text-[var(--error)]',
        text: 'text-red-700',
      },
    };

    const sizeStyles = {
      sm: 'p-3 gap-2.5',
      md: 'p-4 gap-3',
    };

    const styles = variantStyles[variant];

    return (
      <div
        ref={ref}
        role="alert"
        className={`
          flex items-start
          border rounded-[var(--radius-md)]
          animate-fade-in
          ${styles.container}
          ${sizeStyles[size]}
          ${className}
        `}
        {...props}
      >
        <div className="flex-shrink-0 mt-0.5">{styles.icon}</div>
        <div className="flex-1 min-w-0">
          {title && (
            <h5 className={`font-semibold text-[15px] mb-1 ${styles.title}`}>{title}</h5>
          )}
          <div className={`text-sm leading-relaxed ${styles.text}`}>{children}</div>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="flex-shrink-0 p-1 rounded-[var(--radius-sm)] hover:bg-black/5 transition-colors -mr-1"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4 text-current opacity-60" />
          </button>
        )}
      </div>
    );
  }
);

Alert.displayName = 'Alert';

// Inline alert for forms
interface InlineAlertProps {
  variant: 'error' | 'success' | 'warning';
  children: React.ReactNode;
}

const InlineAlert = ({ variant, children }: InlineAlertProps) => {
  const styles = {
    error: 'text-[var(--error)]',
    success: 'text-[var(--success)]',
    warning: 'text-[var(--warning)]',
  };

  const icons = {
    error: <AlertCircle className="w-4 h-4" />,
    success: <CheckCircle2 className="w-4 h-4" />,
    warning: <AlertTriangle className="w-4 h-4" />,
  };

  return (
    <p className={`flex items-center gap-1.5 text-sm ${styles[variant]}`}>
      {icons[variant]}
      {children}
    </p>
  );
};

export { Alert, InlineAlert };
