'use client';

import { HTMLAttributes, forwardRef } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'bordered' | 'glass' | 'success' | 'warning' | 'error' | 'info';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ children, variant = 'default', padding = 'md', hover = false, className = '', ...props }, ref) => {
    const variantStyles = {
      default: `
        bg-white 
        border border-[var(--border)]
        shadow-[var(--shadow-xs)]
      `,
      elevated: `
        bg-white 
        shadow-[var(--shadow-lg)]
        border border-transparent
      `,
      bordered: `
        bg-white 
        border-2 border-[var(--avocado-100)]
      `,
      glass: `
        bg-white/80
        backdrop-blur-xl
        border border-white/60
        shadow-[var(--shadow-md)]
      `,
      success: `
        bg-[var(--success-bg)]
        border border-[var(--success-border)]
      `,
      warning: `
        bg-[var(--warning-bg)]
        border border-[var(--warning-border)]
      `,
      error: `
        bg-[var(--error-bg)]
        border border-[var(--error-border)]
      `,
      info: `
        bg-[var(--info-bg)]
        border border-[var(--info-border)]
      `,
    };

    const paddingStyles = {
      none: '',
      sm: 'p-4',
      md: 'p-5 sm:p-6',
      lg: 'p-6 sm:p-8',
    };

    const hoverStyles = hover
      ? `
        transition-all duration-200 ease-out
        hover:shadow-[var(--shadow-md)]
        hover:border-[var(--avocado-200)]
        hover:-translate-y-0.5
        cursor-pointer
      `
      : '';

    return (
      <div
        ref={ref}
        className={`
          rounded-[var(--radius-lg)]
          ${variantStyles[variant]}
          ${paddingStyles[padding]}
          ${hoverStyles}
          ${className}
        `}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

// Card Header
interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  noBorder?: boolean;
}

const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ children, noBorder = false, className = '', ...props }, ref) => (
    <div
      ref={ref}
      className={`
        ${noBorder ? 'mb-4' : 'mb-5 pb-4 border-b border-[var(--border-subtle)]'}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )
);

CardHeader.displayName = 'CardHeader';

// Card Title
interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: 'h1' | 'h2' | 'h3' | 'h4';
  size?: 'sm' | 'md' | 'lg';
}

const CardTitle = forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ children, as: Component = 'h2', size = 'md', className = '', ...props }, ref) => {
    const sizeStyles = {
      sm: 'text-base font-semibold',
      md: 'text-lg font-semibold',
      lg: 'text-xl font-semibold',
    };

    return (
      <Component
        ref={ref}
        className={`
          ${sizeStyles[size]}
          text-[var(--foreground)]
          tracking-[-0.01em]
          ${className}
        `}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

CardTitle.displayName = 'CardTitle';

// Card Description
type CardDescriptionProps = HTMLAttributes<HTMLParagraphElement>;

const CardDescription = forwardRef<HTMLParagraphElement, CardDescriptionProps>(
  ({ children, className = '', ...props }, ref) => (
    <p
      ref={ref}
      className={`
        text-[var(--muted)] 
        text-[15px]
        leading-relaxed
        mt-1.5
        ${className}
      `}
      {...props}
    >
      {children}
    </p>
  )
);

CardDescription.displayName = 'CardDescription';

// Card Content
type CardContentProps = HTMLAttributes<HTMLDivElement>;

const CardContent = forwardRef<HTMLDivElement, CardContentProps>(
  ({ children, className = '', ...props }, ref) => (
    <div ref={ref} className={className} {...props}>
      {children}
    </div>
  )
);

CardContent.displayName = 'CardContent';

// Card Footer
interface CardFooterProps extends HTMLAttributes<HTMLDivElement> {
  bordered?: boolean;
}

const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(
  ({ children, bordered = false, className = '', ...props }, ref) => (
    <div
      ref={ref}
      className={`
        mt-6 
        flex items-center gap-3
        ${bordered ? 'pt-5 border-t border-[var(--border-subtle)]' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )
);

CardFooter.displayName = 'CardFooter';

// New: Card Section - for dividing card content
type CardSectionProps = HTMLAttributes<HTMLDivElement>;

const CardSection = forwardRef<HTMLDivElement, CardSectionProps>(
  ({ children, className = '', ...props }, ref) => (
    <div
      ref={ref}
      className={`
        py-4 
        border-b border-[var(--border-subtle)]
        last:border-b-0 last:pb-0
        first:pt-0
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  )
);

CardSection.displayName = 'CardSection';

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  CardSection,
};
