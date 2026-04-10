import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { syncRegisteredStudent } from '@/lib/integration/university-sync';
import type {
  LivenessVerification,
  Payment,
  Student,
  StudentAcademicVerification,
  VerificationState,
} from '@/types/database';

function generateRegistrationToken() {
  return `MUST-${new Date().getFullYear()}-${Math.random()
    .toString(36)
    .substring(2, 10)
    .toUpperCase()}`;
}

export async function POST() {
  try {
    const supabase = await createClient();
    const adminClient = createAdminClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (studentError || !student) {
      return NextResponse.json({ error: 'Student not found' }, { status: 404 });
    }

    const studentRecord = student as Student;

    const { data: verificationState, error: verificationError } = await supabase
      .from('verification_states')
      .select('*')
      .eq('student_id', studentRecord.id)
      .single();

    if (verificationError || !verificationState) {
      return NextResponse.json(
        { error: 'Verification state not found' },
        { status: 404 }
      );
    }

    const verificationRecord = verificationState as VerificationState;
    const requiredStepsCompleted =
      verificationRecord.step_1_functional_fees === 'completed' &&
      verificationRecord.step_2_guild_fees === 'completed' &&
      verificationRecord.step_3_academic === 'completed' &&
      verificationRecord.step_4_photo === 'completed' &&
      verificationRecord.step_5_liveness === 'completed';

    if (!requiredStepsCompleted) {
      return NextResponse.json(
        { error: 'Complete all verification steps before submitting registration.' },
        { status: 400 }
      );
    }

    const { data: paymentsData, error: paymentsError } = await adminClient
      .from('payments')
      .select('*')
      .eq('student_id', studentRecord.id)
      .in('payment_type', ['functional_fees', 'guild_fees'])
      .order('created_at', { ascending: false });

    if (paymentsError) {
      return NextResponse.json(
        { error: 'Failed to load payment records.' },
        { status: 500 }
      );
    }

    const payments = (paymentsData || []) as Payment[];
    const functionalPayment = payments.find(
      (payment) => payment.payment_type === 'functional_fees' && payment.status === 'completed'
    );
    const guildPayment = payments.find(
      (payment) => payment.payment_type === 'guild_fees' && payment.status === 'completed'
    );

    if (!functionalPayment || !guildPayment) {
      return NextResponse.json(
        { error: 'Completed payment records are required before final submission.' },
        { status: 400 }
      );
    }

    const { data: academicVerification } = await adminClient
      .from('student_academic_verifications')
      .select('*')
      .eq('student_id', studentRecord.id)
      .maybeSingle();

    const { data: livenessVerification } = await adminClient
      .from('liveness_verifications')
      .select('*')
      .eq('student_id', studentRecord.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const registrationToken =
      studentRecord.registration_token || generateRegistrationToken();
    const completedAt =
      verificationRecord.completed_at || new Date().toISOString();

    if (!verificationRecord.completed_at) {
      const { error: studentUpdateError } = await adminClient
        .from('students')
        .update({ registration_token: registrationToken } as never)
        .eq('id', studentRecord.id);

      if (studentUpdateError) {
        return NextResponse.json(
          { error: 'Failed to update registration token.' },
          { status: 500 }
        );
      }

      const { error: verificationUpdateError } = await adminClient
        .from('verification_states')
        .update({
          completed_at: completedAt,
          current_step: 6,
        } as never)
        .eq('id', verificationRecord.id);

      if (verificationUpdateError) {
        return NextResponse.json(
          { error: 'Failed to mark registration as complete.' },
          { status: 500 }
        );
      }
    }

    const syncResult = await syncRegisteredStudent({
      student: {
        ...studentRecord,
        registration_token: registrationToken,
      },
      verificationState: {
        ...verificationRecord,
        completed_at: completedAt,
      },
      payments: [functionalPayment, guildPayment],
      academicVerification:
        (academicVerification as StudentAcademicVerification | null) || null,
      livenessVerification:
        (livenessVerification as LivenessVerification | null) || null,
      registrationToken,
      completedAt,
    });

    if (syncResult.status === 'failed') {
      console.error('University sync failed:', syncResult.message);
    }

    return NextResponse.json({
      registrationToken,
      completedAt,
      sync: syncResult,
    });
  } catch (error) {
    console.error('Registration completion error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
