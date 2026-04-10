// Database types for Supabase tables

export type StepStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type PaymentType = 'functional_fees' | 'guild_fees';
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
export type ImageType = 'id_photo' | 'liveness_frame' | 'document';
export type ExamLevel = 'S4' | 'S6';
export type VerificationMethod = 'automatic' | 'document_upload';

export interface Student {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  application_number: string | null;
  admission_number: string | null;
  program_name: string | null;
  faculty: string | null;
  intake_year: number | null;
  date_of_birth: string | null;
  national_id: string | null;
  registration_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdmissionRecord {
  id: string;
  application_number: string;
  admission_number: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  program_name: string;
  faculty: string;
  intake_year: number;
  admission_status: string;
  created_at: string;
}

export interface VerificationState {
  id: string;
  student_id: string;
  current_step: number;
  step_1_functional_fees: StepStatus;
  step_2_guild_fees: StepStatus;
  step_3_academic: StepStatus;
  step_4_photo: StepStatus;
  step_5_liveness: StepStatus;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  student_id: string;
  payment_type: PaymentType;
  pesapal_order_id: string | null;
  pesapal_tracking_id: string | null;
  payment_reference: string | null;
  amount: number;
  service_surcharge: number;
  total_amount: number;
  currency: string;
  status: PaymentStatus;
  payment_method: string | null;
  callback_received_at: string | null;
  ipn_received_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AcademicRecord {
  id: string;
  index_number: string;
  exam_level: ExamLevel;
  candidate_name: string;
  school_name: string | null;
  year: number | null;
  subjects: Record<string, string>;
  aggregate: number | null;
  points: number | null;
  division: string | null;
  created_at: string;
}

export interface StudentAcademicVerification {
  id: string;
  student_id: string;
  s4_index_number: string | null;
  s6_index_number: string | null;
  s4_verified: boolean;
  s6_verified: boolean;
  s4_record_id: string | null;
  s6_record_id: string | null;
  fallback_document_url: string | null;
  verification_method: VerificationMethod | null;
  created_at: string;
  updated_at: string;
}

export interface Image {
  id: string;
  student_id: string;
  image_type: ImageType;
  storage_path: string;
  storage_bucket: string;
  file_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface LivenessEvent {
  action: 'blink' | 'smile' | 'turn_left' | 'turn_right';
  detected: boolean;
  timestamp: string;
  confidence?: number;
}

export interface LivenessVerification {
  id: string;
  student_id: string;
  id_photo_image_id: string | null;
  id_photo_embedding: number[] | null;
  liveness_embedding: number[] | null;
  similarity_score: number | null;
  similarity_threshold: number;
  liveness_passed: boolean;
  face_match_passed: boolean;
  liveness_events: LivenessEvent[];
  created_at: string;
}

// API Response types
export interface RegistrationProgress {
  student: Student;
  verificationState: VerificationState;
  currentStep: number;
  canProceed: boolean;
}

// Pesapal types
export interface PesapalAuthResponse {
  token: string;
  expiryDate: string;
  error?: {
    error_type: string;
    code: string;
    message: string;
  };
  status: string;
  message: string;
}

export interface PesapalOrderRequest {
  id: string;
  currency: string;
  amount: number;
  description: string;
  callback_url: string;
  notification_id: string;
  billing_address: {
    email_address: string;
    phone_number?: string;
    first_name: string;
    last_name?: string;
    country_code?: string;
  };
}

export interface PesapalOrderResponse {
  order_tracking_id: string;
  merchant_reference: string;
  redirect_url: string;
  error?: {
    error_type: string;
    code: string;
    message: string;
  };
  status: string;
}

export interface PesapalIPNPayload {
  OrderTrackingId: string;
  OrderMerchantReference: string;
  OrderNotificationType: string;
}

export interface PesapalTransactionStatus {
  payment_method: string;
  amount: number;
  created_date: string;
  confirmation_code: string;
  payment_status_description: string;
  description: string;
  message: string;
  payment_account: string;
  call_back_url: string;
  status_code: number;
  merchant_reference: string;
  currency: string;
  error?: {
    error_type: string;
    code: string;
    message: string;
  };
  status: string;
}

// Supabase Database type for type-safe queries
export interface Database {
  public: {
    Tables: {
      students: {
        Row: Student;
        Insert: Omit<Student, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Student, 'id' | 'created_at'>>;
      };
      admission_records: {
        Row: AdmissionRecord;
        Insert: Omit<AdmissionRecord, 'id' | 'created_at'>;
        Update: Partial<Omit<AdmissionRecord, 'id' | 'created_at'>>;
      };
      verification_states: {
        Row: VerificationState;
        Insert: Omit<VerificationState, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<VerificationState, 'id' | 'created_at'>>;
      };
      payments: {
        Row: Payment;
        Insert: Omit<Payment, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Payment, 'id' | 'created_at'>>;
      };
      academic_records: {
        Row: AcademicRecord;
        Insert: Omit<AcademicRecord, 'id' | 'created_at'>;
        Update: Partial<Omit<AcademicRecord, 'id' | 'created_at'>>;
      };
      student_academic_verifications: {
        Row: StudentAcademicVerification;
        Insert: Omit<StudentAcademicVerification, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<StudentAcademicVerification, 'id' | 'created_at'>>;
      };
      images: {
        Row: Image;
        Insert: Omit<Image, 'id' | 'created_at'>;
        Update: Partial<Omit<Image, 'id' | 'created_at'>>;
      };
      liveness_verifications: {
        Row: LivenessVerification;
        Insert: Omit<LivenessVerification, 'id' | 'created_at'>;
        Update: Partial<Omit<LivenessVerification, 'id' | 'created_at'>>;
      };
    };
  };
}
