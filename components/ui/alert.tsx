'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  onDismiss?: () => void;
}

const Alert = forwardRef<HTMLDivElement, AlertProps>(
  ({ children, variant = 'info', title, onDismiss, className = '', ...props }, ref) => {
    const variantStyles = {
      info: {
        container: 'bg-blue-50 border-blue-200 text-blue-800',
        icon: <Info className="w-5 h-5 text-blue-500" />,
      },
      success: {
        container: 'bg-[var(--success-bg)] border-green-200 text-green-800',
        icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
      },
      warning: {
        container: 'bg-[var(--warning-bg)] border-amber-200 text-amber-800',
        icon: <AlertTriangle className="w-5 h-5 text-amber-500" />,
      },
      error: {
        container: 'bg-[var(--error-bg)] border-red-200 text-red-800',
        icon: <AlertCircle className="w-5 h-5 text-red-500" />,
      },
    };

    const styles = variantStyles[variant];

    return (
      <div
        ref={ref}
        role="alert"
        className={`
          flex items-start gap-3 p-4
          border rounded-[var(--radius-md)]
          ${styles.container}
          ${className}
        `}
        {...props}
      >
        <div className="flex-shrink-0 mt-0.5">{styles.icon}</div>
        <div className="flex-1 min-w-0">
          {title && (
            <h5 className="font-semibold mb-1">{title}</h5>
          )}
          <div className="text-sm">{children}</div>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="flex-shrink-0 p-1 rounded hover:bg-black/5 transition-colors"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    );
  }
);

Alert.displayName = 'Alert';

export { Alert };
