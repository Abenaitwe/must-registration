import type {
  LivenessVerification,
  Payment,
  Student,
  StudentAcademicVerification,
  VerificationState,
} from '@/types/database';

export interface UniversityRegistrationPayload {
  student: Student;
  verificationState: VerificationState;
  payments: Payment[];
  academicVerification: StudentAcademicVerification | null;
  livenessVerification: LivenessVerification | null;
  registrationToken: string;
  completedAt: string;
}

export interface UniversitySyncResult {
  status: 'skipped' | 'sent' | 'failed';
  message: string;
  responseStatus?: number;
}

export async function syncRegisteredStudent(
  payload: UniversityRegistrationPayload
): Promise<UniversitySyncResult> {
  const endpoint = process.env.UNIVERSITY_SYNC_URL?.trim();

  if (!endpoint) {
    return {
      status: 'skipped',
      message: 'No university sync endpoint configured.',
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.UNIVERSITY_SYNC_SECRET
          ? { Authorization: `Bearer ${process.env.UNIVERSITY_SYNC_SECRET}` }
          : {}),
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const responseText = await response.text();

      return {
        status: 'failed',
        message:
          responseText ||
          `University sync failed with status ${response.status}.`,
        responseStatus: response.status,
      };
    }

    return {
      status: 'sent',
      message: 'Registration payload sent to university system.',
      responseStatus: response.status,
    };
  } catch (error) {
    return {
      status: 'failed',
      message:
        error instanceof Error
          ? error.message
          : 'University sync request failed.',
    };
  }
}
