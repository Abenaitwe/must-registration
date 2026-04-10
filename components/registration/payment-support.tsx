'use client';

import { Smartphone } from 'lucide-react';

export function PaymentMethodOption({
  name,
  icon,
  selected,
  onClick,
}: {
  name: string;
  icon: 'mtn' | 'airtel';
  selected: boolean;
  onClick: () => void;
}) {
  const iconColors = {
    mtn: selected ? 'bg-yellow-400' : 'bg-gray-100',
    airtel: selected ? 'bg-red-500' : 'bg-gray-100',
  };

  const iconTextColors = {
    mtn: selected ? 'text-black' : 'text-gray-400',
    airtel: selected ? 'text-white' : 'text-gray-400',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        w-full flex items-center gap-4 p-4
        rounded-[var(--radius-md)] border-2
        transition-all duration-200 ease-out
        ${
          selected
            ? 'border-[var(--avocado-500)] bg-[var(--avocado-50)]'
            : 'border-[var(--border)] bg-white hover:border-[var(--avocado-200)] hover:bg-[var(--avocado-25)]'
        }
      `}
    >
      <div
        className={`
          w-10 h-10 rounded-[var(--radius-sm)] flex items-center justify-center
          transition-colors duration-200
          ${iconColors[icon]}
        `}
      >
        <Smartphone className={`w-5 h-5 ${iconTextColors[icon]}`} />
      </div>

      <span
        className={`
          flex-1 text-left font-medium
          ${selected ? 'text-[var(--foreground)]' : 'text-[var(--muted)]'}
        `}
      >
        {name}
      </span>

      <div
        className={`
          w-5 h-5 rounded-full border-2 flex items-center justify-center
          transition-all duration-200
          ${
            selected
              ? 'border-[var(--avocado-600)] bg-[var(--avocado-600)]'
              : 'border-[var(--border)]'
          }
        `}
      >
        {selected && <div className="w-2 h-2 rounded-full bg-white" />}
      </div>
    </button>
  );
}

export function PaymentDetailItem({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-white/80 p-3">
      <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
        {label}
      </p>
      <p
        className={`mt-1 text-sm ${
          emphasis ? 'font-semibold text-[var(--foreground)]' : 'text-[var(--foreground-secondary)]'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export function formatPaymentMethod(method: string | null | undefined) {
  if (!method) return 'Not selected yet';

  const normalized = method.toLowerCase();

  if (normalized === 'mtn') {
    return 'MTN Mobile Money';
  }

  if (normalized === 'airtel') {
    return 'Airtel Money';
  }

  return method;
}
