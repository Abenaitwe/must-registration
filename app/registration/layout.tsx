'use client';

import { ReactNode } from 'react';
import { RegistrationProvider } from '@/lib/registration-context';

export default function RegistrationLayout({ children }: { children: ReactNode }) {
  return <RegistrationProvider>{children}</RegistrationProvider>;
}
