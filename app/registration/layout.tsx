'use client';

import { ReactNode, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { RegistrationProvider, useRegistration } from '@/lib/registration-context';
import { LoadingScreen } from '@/components/ui/spinner';

export default function RegistrationLayout({ children }: { children: ReactNode }) {
  return (
    <RegistrationProvider>
      <RegistrationAccessGate>{children}</RegistrationAccessGate>
    </RegistrationProvider>
  );
}

function RegistrationAccessGate({ children }: { children: ReactNode }) {
  const { isLoading, hasLinkedAdmission } = useRegistration();
  const pathname = usePathname();
  const router = useRouter();
  const isAdmissionAccessPage = pathname === '/registration/admission-access';

  useEffect(() => {
    if (isLoading) return;

    if (!hasLinkedAdmission && !isAdmissionAccessPage) {
      router.replace('/registration/admission-access');
      return;
    }

    if (hasLinkedAdmission && isAdmissionAccessPage) {
      router.replace('/registration');
    }
  }, [hasLinkedAdmission, isAdmissionAccessPage, isLoading, router]);

  if (isLoading) {
    return <LoadingScreen message="Loading your registration profile..." />;
  }

  if (!hasLinkedAdmission && !isAdmissionAccessPage) {
    return <LoadingScreen message="Redirecting to admission access..." />;
  }

  if (hasLinkedAdmission && isAdmissionAccessPage) {
    return <LoadingScreen message="Loading your registration flow..." />;
  }

  return <>{children}</>;
}
