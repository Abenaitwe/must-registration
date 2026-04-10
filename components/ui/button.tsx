'use client';

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isLoading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      disabled,
      className = '',
      ...props
    },
    ref
  ) => {
    const baseStyles = `
      relative inline-flex items-center justify-center gap-2.5
      font-semibold rounded-[var(--radius-md)]
      transition-all duration-200 ease-out
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none
      active:scale-[0.98] active:transition-transform active:duration-75
      select-none touch-manipulation
    `;

    const variantStyles = {
      primary: `
        bg-gradient-to-b from-[var(--avocado-600)] to-[var(--avocado-700)]
        text-white
        shadow-[var(--shadow-sm),inset_0_1px_0_rgba(255,255,255,0.1)]
        hover:from-[var(--avocado-500)] hover:to-[var(--avocado-600)]
        hover:shadow-[var(--shadow-md),inset_0_1px_0_rgba(255,255,255,0.15)]
        focus-visible:ring-[var(--avocado-400)]
        active:from-[var(--avocado-700)] active:to-[var(--avocado-800)]
        active:shadow-[var(--shadow-xs)]
      `,
      secondary: `
        bg-[var(--avocado-50)]
        text-[var(--avocado-700)]
        border border-[var(--avocado-200)]
        shadow-[var(--shadow-xs)]
        hover:bg-[var(--avocado-100)]
        hover:border-[var(--avocado-300)]
        focus-visible:ring-[var(--avocado-300)]
        active:bg-[var(--avocado-200)]
      `,
      outline: `
        bg-white
        text-[var(--avocado-700)]
        border-2 border-[var(--avocado-200)]
        hover:bg-[var(--avocado-50)]
        hover:border-[var(--avocado-300)]
        focus-visible:ring-[var(--avocado-300)]
        active:bg-[var(--avocado-100)]
      `,
      ghost: `
        bg-transparent
        text-[var(--avocado-700)]
        hover:bg-[var(--avocado-50)]
        focus-visible:ring-[var(--avocado-300)]
        active:bg-[var(--avocado-100)]
      `,
      danger: `
        bg-gradient-to-b from-[var(--error-light)] to-[var(--error)]
        text-white
        shadow-[var(--shadow-sm),inset_0_1px_0_rgba(255,255,255,0.1)]
        hover:from-red-400 hover:to-red-500
        hover:shadow-[var(--shadow-md)]
        focus-visible:ring-red-300
        active:from-red-600 active:to-red-700
      `,
      success: `
        bg-gradient-to-b from-[var(--success-light)] to-[var(--success)]
        text-white
        shadow-[var(--shadow-sm),inset_0_1px_0_rgba(255,255,255,0.1)]
        hover:from-green-400 hover:to-green-500
        hover:shadow-[var(--shadow-md)]
        focus-visible:ring-green-300
        active:from-green-600 active:to-green-700
      `,
    };

    const sizeStyles = {
      sm: 'px-3.5 py-2 text-sm min-h-[36px] gap-1.5',
      md: 'px-5 py-2.5 text-[15px] min-h-[44px]',
      lg: 'px-6 py-3 text-base min-h-[50px]',
      xl: 'px-8 py-4 text-lg min-h-[56px] rounded-[var(--radius-lg)]',
    };

    const iconSizes = {
      sm: 'w-4 h-4',
      md: 'w-[18px] h-[18px]',
      lg: 'w-5 h-5',
      xl: 'w-5 h-5',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`
          ${baseStyles}
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${fullWidth ? 'w-full' : ''}
          ${className}
        `}
        {...props}
      >
        {isLoading ? (
          <Loader2 className={`${iconSizes[size]} animate-spin`} />
        ) : (
          leftIcon && (
            <span className={`flex-shrink-0 ${iconSizes[size]}`}>
              {leftIcon}
            </span>
          )
        )}
        <span className={isLoading ? 'opacity-70' : ''}>{children}</span>
        {!isLoading && rightIcon && (
          <span className={`flex-shrink-0 ${iconSizes[size]}`}>
            {rightIcon}
          </span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button };
export type { ButtonProps };
