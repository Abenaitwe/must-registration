'use client';

import { forwardRef, InputHTMLAttributes, TextareaHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  inputSize?: 'sm' | 'md' | 'lg';
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      inputSize = 'md',
      className = '',
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || props.name;

    const sizeStyles = {
      sm: 'py-2 text-sm min-h-[40px]',
      md: 'py-3 text-[15px] min-h-[48px]',
      lg: 'py-3.5 text-base min-h-[52px]',
    };

    const iconSizes = {
      sm: 'w-4 h-4',
      md: 'w-[18px] h-[18px]',
      lg: 'w-5 h-5',
    };

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[15px] font-medium text-[var(--foreground)] mb-2"
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className={`absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)] ${iconSizes[inputSize]}`}>
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`
              w-full px-4
              ${leftIcon ? 'pl-11' : ''}
              ${rightIcon ? 'pr-11' : ''}
              ${sizeStyles[inputSize]}
              bg-white 
              border border-[var(--input-border)]
              rounded-[var(--radius-md)]
              text-[var(--foreground)] 
              placeholder:text-[var(--muted-foreground)]
              transition-all duration-200 ease-out
              focus:outline-none 
              focus:border-[var(--avocado-500)] 
              focus:ring-[3px] 
              focus:ring-[var(--avocado-100)]
              hover:border-[var(--avocado-300)]
              ${
                error
                  ? 'border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error-bg)] hover:border-[var(--error)]'
                  : ''
              }
              disabled:bg-[var(--background-muted)] 
              disabled:text-[var(--muted)]
              disabled:cursor-not-allowed
              disabled:hover:border-[var(--input-border)]
              ${className}
            `}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            {...props}
          />
          {rightIcon && (
            <div className={`absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted)] ${iconSizes[inputSize]}`}>
              {rightIcon}
            </div>
          )}
        </div>
        {error && (
          <p id={`${inputId}-error`} className="mt-2 text-sm text-[var(--error)] flex items-center gap-1.5">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={`${inputId}-hint`} className="mt-2 text-sm text-[var(--muted)]">
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

// Textarea component
interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className = '', id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[15px] font-medium text-[var(--foreground)] mb-2"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          className={`
            w-full px-4 py-3
            bg-white 
            border border-[var(--input-border)]
            rounded-[var(--radius-md)]
            text-[var(--foreground)] text-[15px]
            placeholder:text-[var(--muted-foreground)]
            transition-all duration-200 ease-out
            focus:outline-none 
            focus:border-[var(--avocado-500)] 
            focus:ring-[3px] 
            focus:ring-[var(--avocado-100)]
            hover:border-[var(--avocado-300)]
            resize-y min-h-[120px]
            ${
              error
                ? 'border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error-bg)] hover:border-[var(--error)]'
                : ''
            }
            disabled:bg-[var(--background-muted)] 
            disabled:text-[var(--muted)]
            disabled:cursor-not-allowed
            ${className}
          `}
          aria-invalid={error ? 'true' : 'false'}
          {...props}
        />
        {error && (
          <p className="mt-2 text-sm text-[var(--error)] flex items-center gap-1.5">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p className="mt-2 text-sm text-[var(--muted)]">{hint}</p>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

// Select component
interface SelectProps extends InputHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string; label: string; disabled?: boolean }[];
  placeholder?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, options, placeholder, className = '', id, ...props }, ref) => {
    const inputId = id || props.name;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[15px] font-medium text-[var(--foreground)] mb-2"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={inputId}
            className={`
              w-full px-4 py-3 pr-10
              bg-white 
              border border-[var(--input-border)]
              rounded-[var(--radius-md)]
              text-[var(--foreground)] text-[15px]
              transition-all duration-200 ease-out
              focus:outline-none 
              focus:border-[var(--avocado-500)] 
              focus:ring-[3px] 
              focus:ring-[var(--avocado-100)]
              hover:border-[var(--avocado-300)]
              appearance-none
              min-h-[48px]
              cursor-pointer
              ${
                error
                  ? 'border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error-bg)] hover:border-[var(--error)]'
                  : ''
              }
              disabled:bg-[var(--background-muted)] 
              disabled:text-[var(--muted)]
              disabled:cursor-not-allowed
              ${className}
            `}
            aria-invalid={error ? 'true' : 'false'}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--muted)]">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
        {error && (
          <p className="mt-2 text-sm text-[var(--error)] flex items-center gap-1.5">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p className="mt-2 text-sm text-[var(--muted)]">{hint}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';

export { Input, Textarea, Select };
export type { InputProps, TextareaProps, SelectProps };
