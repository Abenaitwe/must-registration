-- MUST Student Registration MVP - Database Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- STUDENTS TABLE
-- Core student information linked to auth.users
-- ============================================
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  application_number TEXT UNIQUE,
  admission_number TEXT UNIQUE,
  program_name TEXT,
  faculty TEXT,
  intake_year INTEGER,
  date_of_birth DATE,
  national_id TEXT,
  registration_token TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ADMISSION RECORDS TABLE
-- Provisional admission records students can link with
-- ============================================
CREATE TABLE admission_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_number TEXT UNIQUE NOT NULL,
  admission_number TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  program_name TEXT NOT NULL,
  faculty TEXT NOT NULL,
  intake_year INTEGER NOT NULL,
  admission_status TEXT DEFAULT 'provisional' CHECK (admission_status IN ('provisional', 'confirmed', 'revoked')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- VERIFICATION STATES TABLE
-- Single source of truth for registration progress
-- ============================================
CREATE TABLE verification_states (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE UNIQUE NOT NULL,
  current_step INTEGER DEFAULT 1 CHECK (current_step >= 1 AND current_step <= 6),
  step_1_functional_fees TEXT DEFAULT 'pending' CHECK (step_1_functional_fees IN ('pending', 'processing', 'completed', 'failed')),
  step_2_guild_fees TEXT DEFAULT 'pending' CHECK (step_2_guild_fees IN ('pending', 'processing', 'completed', 'failed')),
  step_3_academic TEXT DEFAULT 'pending' CHECK (step_3_academic IN ('pending', 'completed', 'failed')),
  step_4_photo TEXT DEFAULT 'pending' CHECK (step_4_photo IN ('pending', 'completed', 'failed')),
  step_5_liveness TEXT DEFAULT 'pending' CHECK (step_5_liveness IN ('pending', 'completed', 'failed')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- PAYMENTS TABLE
-- Track all Pesapal transactions
-- ============================================
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('functional_fees', 'guild_fees')),
  pesapal_order_id TEXT UNIQUE,
  pesapal_tracking_id TEXT,
  payment_reference TEXT,
  amount DECIMAL(10, 2) NOT NULL,
  service_surcharge DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL,
  currency TEXT DEFAULT 'UGX',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  payment_method TEXT,
  callback_received_at TIMESTAMPTZ,
  ipn_received_at TIMESTAMPTZ,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- ACADEMIC RECORDS TABLE (Mock UNEB)
-- Pre-populated with sample student records
-- ============================================
CREATE TABLE academic_records (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  index_number TEXT UNIQUE NOT NULL,
  exam_level TEXT NOT NULL CHECK (exam_level IN ('S4', 'S6')),
  candidate_name TEXT NOT NULL,
  school_name TEXT,
  year INTEGER,
  subjects JSONB NOT NULL,
  aggregate INTEGER,
  points INTEGER,
  division TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- STUDENT ACADEMIC VERIFICATIONS TABLE
-- Links students to their verified academic records
-- ============================================
CREATE TABLE student_academic_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  s4_index_number TEXT,
  s6_index_number TEXT,
  s4_verified BOOLEAN DEFAULT FALSE,
  s6_verified BOOLEAN DEFAULT FALSE,
  s4_record_id UUID REFERENCES academic_records(id),
  s6_record_id UUID REFERENCES academic_records(id),
  fallback_document_url TEXT,
  verification_method TEXT CHECK (verification_method IN ('automatic', 'document_upload')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- IMAGES TABLE
-- References to Supabase Storage
-- ============================================
CREATE TABLE images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  image_type TEXT NOT NULL CHECK (image_type IN ('id_photo', 'liveness_frame', 'document')),
  storage_path TEXT NOT NULL,
  storage_bucket TEXT DEFAULT 'student-images',
  file_name TEXT,
  mime_type TEXT,
  file_size INTEGER,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- LIVENESS VERIFICATIONS TABLE
-- Store face matching and liveness check results
-- ============================================
CREATE TABLE liveness_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  id_photo_image_id UUID REFERENCES images(id),
  id_photo_embedding JSONB,
  liveness_embedding JSONB,
  similarity_score DECIMAL(5, 4),
  similarity_threshold DECIMAL(5, 4) DEFAULT 0.6,
  liveness_passed BOOLEAN DEFAULT FALSE,
  face_match_passed BOOLEAN DEFAULT FALSE,
  liveness_events JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_students_user_id ON students(user_id);
CREATE INDEX idx_students_registration_token ON students(registration_token);
CREATE INDEX idx_students_application_number ON students(application_number);
CREATE INDEX idx_students_admission_number ON students(admission_number);
CREATE INDEX idx_admission_records_application_number ON admission_records(application_number);
CREATE INDEX idx_admission_records_admission_number ON admission_records(admission_number);
CREATE INDEX idx_verification_states_student_id ON verification_states(student_id);
CREATE INDEX idx_payments_student_id ON payments(student_id);
CREATE INDEX idx_payments_pesapal_order_id ON payments(pesapal_order_id);
CREATE INDEX idx_payments_pesapal_tracking_id ON payments(pesapal_tracking_id);
CREATE INDEX idx_academic_records_index_number ON academic_records(index_number);
CREATE INDEX idx_images_student_id ON images(student_id);

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE admission_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_academic_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE images ENABLE ROW LEVEL SECURITY;
ALTER TABLE liveness_verifications ENABLE ROW LEVEL SECURITY;

-- Students policies
CREATE POLICY "Users can view own student record" ON students
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own student record" ON students
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own student record" ON students
  FOR UPDATE USING (auth.uid() = user_id);

-- Admission records - readable to authenticated users for lookup/linking
CREATE POLICY "Authenticated users can view admission records" ON admission_records
  FOR SELECT TO authenticated USING (true);

-- Verification states policies
CREATE POLICY "Users can view own verification state" ON verification_states
  FOR SELECT USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own verification state" ON verification_states
  FOR INSERT WITH CHECK (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own verification state" ON verification_states
  FOR UPDATE USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

-- Payments policies
CREATE POLICY "Users can view own payments" ON payments
  FOR SELECT USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own payments" ON payments
  FOR INSERT WITH CHECK (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own payments" ON payments
  FOR UPDATE USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

-- Academic records - read-only for all authenticated users (mock UNEB data)
ALTER TABLE academic_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view academic records" ON academic_records
  FOR SELECT TO authenticated USING (true);

-- Student academic verifications policies
CREATE POLICY "Users can view own academic verifications" ON student_academic_verifications
  FOR SELECT USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own academic verifications" ON student_academic_verifications
  FOR INSERT WITH CHECK (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own academic verifications" ON student_academic_verifications
  FOR UPDATE USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

-- Images policies
CREATE POLICY "Users can view own images" ON images
  FOR SELECT USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own images" ON images
  FOR INSERT WITH CHECK (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

-- Liveness verifications policies
CREATE POLICY "Users can view own liveness verifications" ON liveness_verifications
  FOR SELECT USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can insert own liveness verifications" ON liveness_verifications
  FOR INSERT WITH CHECK (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

CREATE POLICY "Users can update own liveness verifications" ON liveness_verifications
  FOR UPDATE USING (student_id IN (SELECT id FROM students WHERE user_id = auth.uid()));

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON students
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_verification_states_updated_at
  BEFORE UPDATE ON verification_states
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_student_academic_verifications_updated_at
  BEFORE UPDATE ON student_academic_verifications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to generate registration token
CREATE OR REPLACE FUNCTION generate_registration_token()
RETURNS TEXT AS $$
BEGIN
  RETURN 'MUST-' || TO_CHAR(NOW(), 'YYYY') || '-' ||
         UPPER(SUBSTRING(MD5(RANDOM()::TEXT) FROM 1 FOR 8));
END;
$$ language 'plpgsql';

-- ============================================
-- SAMPLE MOCK UNEB DATA
-- ============================================
INSERT INTO academic_records (index_number, exam_level, candidate_name, school_name, year, subjects, aggregate, division) VALUES
-- S4 Records
('U0001/001', 'S4', 'John Mukasa', 'Mbarara High School', 2020,
  '{"ENG": "C3", "MTH": "D1", "PHY": "D2", "CHM": "C4", "BIO": "C3", "GEO": "C4", "HIS": "C5", "CRE": "C6"}',
  12, '1'),
('U0001/002', 'S4', 'Sarah Namukasa', 'Bishop Stuart University SS', 2020,
  '{"ENG": "D1", "MTH": "D1", "PHY": "D1", "CHM": "D2", "BIO": "D2", "GEO": "C3", "HIS": "C4", "CRE": "C5"}',
  8, '1'),
('U0001/003', 'S4', 'Peter Ochieng', 'St. Marys College Kisubi', 2019,
  '{"ENG": "C4", "MTH": "C3", "PHY": "C4", "CHM": "C5", "BIO": "C4", "GEO": "C5", "HIS": "C6", "CRE": "P7"}',
  18, '2'),
('U0001/004', 'S4', 'Grace Atuhaire', 'Ntare School', 2020,
  '{"ENG": "D2", "MTH": "D2", "PHY": "C3", "CHM": "C3", "BIO": "D1", "GEO": "D2", "HIS": "C4", "CRE": "C5"}',
  10, '1'),
('U0001/005', 'S4', 'David Tumusiime', 'Mbarara High School', 2021,
  '{"ENG": "C5", "MTH": "C4", "PHY": "C5", "CHM": "C6", "BIO": "C5", "GEO": "C4", "HIS": "P7", "CRE": "C6"}',
  22, '2'),

-- S6 Records
('U0002/001', 'S6', 'John Mukasa', 'Mbarara High School', 2022,
  '{"PHY": "B", "CHM": "B", "BIO": "C", "MTH": "B", "GP": "C"}',
  NULL, NULL),
('U0002/002', 'S6', 'Sarah Namukasa', 'Bishop Stuart University SS', 2022,
  '{"PHY": "A", "CHM": "A", "BIO": "B", "MTH": "A", "GP": "B"}',
  NULL, NULL),
('U0002/003', 'S6', 'Peter Ochieng', 'St. Marys College Kisubi', 2021,
  '{"PHY": "C", "CHM": "C", "BIO": "C", "MTH": "D", "GP": "C"}',
  NULL, NULL),
('U0002/004', 'S6', 'Grace Atuhaire', 'Ntare School', 2022,
  '{"PHY": "B", "CHM": "A", "BIO": "A", "MTH": "B", "GP": "B"}',
  NULL, NULL),
('U0002/005', 'S6', 'David Tumusiime', 'Mbarara High School', 2023,
  '{"PHY": "C", "CHM": "D", "BIO": "C", "MTH": "C", "GP": "D"}',
  NULL, NULL);

-- Update points for S6 records (A=6, B=5, C=4, D=3, E=2, O=1, F=0)
UPDATE academic_records SET points =
  CASE
    WHEN index_number = 'U0002/001' THEN 18  -- B+B+C+B = 5+5+4+5 = 19 (best 4)
    WHEN index_number = 'U0002/002' THEN 23  -- A+A+B+A = 6+6+5+6 = 23
    WHEN index_number = 'U0002/003' THEN 14  -- C+C+C+D = 4+4+4+3 = 15
    WHEN index_number = 'U0002/004' THEN 22  -- B+A+A+B = 5+6+6+5 = 22
    WHEN index_number = 'U0002/005' THEN 14  -- C+D+C+C = 4+3+4+4 = 15
    ELSE points
  END
WHERE exam_level = 'S6';

-- ============================================
-- SAMPLE ADMISSION DATA
-- ============================================
INSERT INTO admission_records (
  application_number,
  admission_number,
  full_name,
  email,
  phone,
  program_name,
  faculty,
  intake_year,
  admission_status
) VALUES
('APP2026-0001', 'ADM2026-0001', 'John Mukasa', 'john.mukasa@example.com', '+256700000001', 'Bachelor of Information Technology', 'Faculty of Computing and Informatics', 2026, 'provisional'),
('APP2026-0002', 'ADM2026-0002', 'Sarah Namukasa', 'sarah.namukasa@example.com', '+256700000002', 'Bachelor of Medicine and Bachelor of Surgery', 'Faculty of Medicine', 2026, 'provisional'),
('APP2026-0003', 'ADM2026-0003', 'Peter Ochieng', 'peter.ochieng@example.com', '+256700000003', 'Bachelor of Science with Education', 'Faculty of Science', 2026, 'provisional'),
('APP2026-0004', 'ADM2026-0004', 'Grace Atuhaire', 'grace.atuhaire@example.com', '+256700000004', 'Bachelor of Nursing Science', 'Faculty of Medicine', 2026, 'provisional'),
('APP2026-0005', 'ADM2026-0005', 'David Tumusiime', 'david.tumusiime@example.com', '+256700000005', 'Bachelor of Computer Science', 'Faculty of Computing and Informatics', 2026, 'provisional');

-- ============================================
-- STORAGE BUCKET SETUP (Run in Supabase Dashboard > Storage)
-- ============================================
-- Create a bucket named 'student-images' with public access disabled
-- Set file size limit to 5MB
-- Allow: image/jpeg, image/png, image/webp, application/pdf
