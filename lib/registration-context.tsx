'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
} from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Student, VerificationState } from '@/types/database';
import { useRouter } from 'next/navigation';

interface RegistrationContextValue {
  student: Student | null;
  verificationState: VerificationState | null;
  isLoading: boolean;
  error: string | null;
  currentStep: number;
  hasLinkedAdmission: boolean;
  canAccessStep: (step: number) => boolean;
  refreshState: () => Promise<void>;
  updateStepStatus: (
    step: number,
    status: 'pending' | 'processing' | 'completed' | 'failed'
  ) => Promise<void>;
}

const RegistrationContext = createContext<RegistrationContextValue | undefined>(
  undefined
);

export function RegistrationProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);
  const [verificationState, setVerificationState] =
    useState<VerificationState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const fetchRegistrationState = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push('/login');
        return;
      }

      // Fetch student record
      const studentResult = await supabase
        .from('students')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (studentResult.error) {
        throw studentResult.error;
      }

      let studentData = studentResult.data;

      if (!studentData) {
        // Student doesn't exist, create one
        const { data: newStudent, error: createError } = await supabase
          .from('students')
          .insert({
            user_id: user.id,
            full_name: user.user_metadata?.full_name || 'Student',
            email: user.email!,
            phone: user.user_metadata?.phone || null,
            application_number: null,
            admission_number: null,
            program_name: null,
            faculty: null,
            intake_year: null,
          } as never)
          .select()
          .single();

        if (createError) throw createError;
        studentData = newStudent;
      }

      const studentRecord = studentData as unknown as Student;
      setStudent(studentRecord);

      // Fetch or create verification state
      const stateResult = await supabase
        .from('verification_states')
        .select('*')
        .eq('student_id', studentRecord.id)
        .maybeSingle();

      if (stateResult.error) {
        throw stateResult.error;
      }

      let stateData = stateResult.data;

      if (!stateData) {
        // Create verification state
        const { data: newState, error: createStateError } = await supabase
          .from('verification_states')
          .insert({
            student_id: studentRecord.id,
            current_step: 1,
          } as never)
          .select()
          .single();

        if (createStateError) throw createStateError;
        stateData = newState;
      }

      setVerificationState(stateData as unknown as VerificationState);
    } catch (err) {
      console.error('Error fetching registration state:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [supabase, router]);

  useEffect(() => {
    fetchRegistrationState();
  }, [fetchRegistrationState]);

  const canAccessStep = useCallback(
    (step: number): boolean => {
      if (!verificationState) return step === 1;

      // Can always access completed steps
      if (step < verificationState.current_step) return true;

      // Can access current step
      if (step === verificationState.current_step) return true;

      // Cannot skip ahead
      return false;
    },
    [verificationState]
  );

  const updateStepStatus = useCallback(
    async (
      step: number,
      status: 'pending' | 'processing' | 'completed' | 'failed'
    ) => {
      if (!verificationState) return;

      const stepMap: Record<number, string> = {
        1: 'step_1_functional_fees',
        2: 'step_2_guild_fees',
        3: 'step_3_academic',
        4: 'step_4_photo',
        5: 'step_5_liveness',
      };

      const updateData: Record<string, unknown> = {
        [stepMap[step]]: status,
      };

      // If completing a step, advance to next
      if (status === 'completed' && step === verificationState.current_step) {
        updateData.current_step = Math.min(step + 1, 6);
      }

      const { error } = await supabase
        .from('verification_states')
        .update(updateData as never)
        .eq('id', verificationState.id);

      if (error) throw error;

      await fetchRegistrationState();
    },
    [verificationState, supabase, fetchRegistrationState]
  );

  const currentStep = verificationState?.current_step || 1;
  const hasLinkedAdmission = Boolean(
    student?.application_number && student?.admission_number
  );

  return (
    <RegistrationContext.Provider
      value={{
        student,
        verificationState,
        isLoading,
        error,
        currentStep,
        hasLinkedAdmission,
        canAccessStep,
        refreshState: fetchRegistrationState,
        updateStepStatus,
      }}
    >
      {children}
    </RegistrationContext.Provider>
  );
}

export function useRegistration() {
  const context = useContext(RegistrationContext);
  if (context === undefined) {
    throw new Error(
      'useRegistration must be used within a RegistrationProvider'
    );
  }
  return context;
}
