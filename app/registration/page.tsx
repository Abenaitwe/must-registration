'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useRegistration } from '@/lib/registration-context';
import { LoadingScreen } from '@/components/ui/spinner';

const STEP_ROUTES: Record<number, string> = {
  1: '/registration/step-1-functional-fees',
  2: '/registration/step-2-guild-fees',
  3: '/registration/step-3-academic-verification',
  4: '/registration/step-4-id-photo',
  5: '/registration/step-5-liveness',
  6: '/registration/final-confirmation',
};

export default function RegistrationIndexPage() {
  const { currentStep, isLoading, verificationState } = useRegistration();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && currentStep) {
      // Check if all steps are completed
      if (verificationState?.completed_at) {
        router.replace('/registration/complete');
      } else {
        router.replace(STEP_ROUTES[currentStep] || STEP_ROUTES[1]);
      }
    }
  }, [currentStep, isLoading, verificationState, router]);

  return <LoadingScreen message="Loading your registration progress..." />;
}
