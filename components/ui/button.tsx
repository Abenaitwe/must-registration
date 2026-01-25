'use client';

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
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
      leftIcon,
      rightIcon,
      disabled,
      className = '',
      ...props
    },
    ref
  ) => {
    const baseStyles = `
      inline-flex items-center justify-center gap-2
      font-semibold rounded-[var(--radius-md)]
      transition-all duration-200 ease-out
      focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed
      active:scale-[0.98]
    `;

    const variantStyles = {
      primary: `
        bg-[var(--avocado-700)] text-white
        hover:bg-[var(--avocado-600)]
        focus-visible:ring-[var(--avocado-500)]
        shadow-[var(--shadow-sm)]
        hover:shadow-[var(--shadow-md)]
      `,
      secondary: `
        bg-[var(--avocado-100)] text-[var(--avocado-800)]
        hover:bg-[var(--avocado-200)]
        focus-visible:ring-[var(--avocado-400)]
      `,
      outline: `
        border-2 border-[var(--avocado-300)] text-[var(--avocado-700)]
        hover:bg-[var(--avocado-50)] hover:border-[var(--avocado-400)]
        focus-visible:ring-[var(--avocado-400)]
        bg-transparent
      `,
      ghost: `
        text-[var(--avocado-700)]
        hover:bg-[var(--avocado-50)]
        focus-visible:ring-[var(--avocado-400)]
        bg-transparent
      `,
      danger: `
        bg-[var(--error)] text-white
        hover:bg-red-600
        focus-visible:ring-red-400
        shadow-[var(--shadow-sm)]
      `,
    };

    const sizeStyles = {
      sm: 'px-3 py-2 text-sm min-h-[36px]',
      md: 'px-5 py-3 text-base min-h-[48px]',
      lg: 'px-6 py-4 text-lg min-h-[56px]',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`
          ${baseStyles}
          ${variantStyles[variant]}
          ${sizeStyles[size]}
          ${className}
        `}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          leftIcon
        )}
        {children}
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button };
export type { ButtonProps };
