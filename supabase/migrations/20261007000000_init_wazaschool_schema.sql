-- ==============================================================================
-- WAZASCHOOL PRODUCTION DATABASE SCHEMA (SUPABASE / POSTGRESQL 16)
-- Target Platform: Next.js 15 App Router + Supabase
-- Curriculum Standard: CBC / CBE Grades 7, 8 & 9 (Kenya KICD Aligned)
-- Includes: Multi-tenancy, Row-Level Security (RLS), Triggers, & Indexes
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. ENUMS & DOMAINS
-- ==============================================================================
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('learner', 'teacher', 'school_admin', 'super_admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE billing_status AS ENUM ('active', 'overdue', 'trial', 'suspended');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('paid', 'unpaid', 'trial');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE competency_level AS ENUM ('EE', 'ME', 'AE', 'BE');
    -- EE: Exceeding Expectations (80-100%)
    -- ME: Meeting Expectations (60-79%)
    -- AE: Approaching Expectations (40-59%)
    -- BE: Below Expectations (0-39%)
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE submission_status AS ENUM ('submitted', 'ai_marked', 'verified', 'flagged');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE mpesa_status AS ENUM ('PENDING', 'COMPLETED', 'FAILED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- ==============================================================================
-- 3. TABLES
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Table: schools (Institutions / Multi-tenancy Root)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.schools (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL, -- e.g. 'WZA-001'
    county TEXT NOT NULL DEFAULT 'Nairobi',
    billing_status billing_status NOT NULL DEFAULT 'active',
    plan_name TEXT NOT NULL DEFAULT 'Institutional Pro',
    learner_count INT NOT NULL DEFAULT 0,
    teacher_count INT NOT NULL DEFAULT 0,
    average_mastery NUMERIC(5,2) NOT NULL DEFAULT 75.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: profiles (Extends Supabase auth.users)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    first_name TEXT,
    role user_role NOT NULL DEFAULT 'learner',
    school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
    school_name TEXT,
    admission_no TEXT, -- e.g. 'WZA-2026-0742'
    guardian_name TEXT,
    guardian_phone TEXT, -- Format: +254XXXXXXXXX
    grade INT CHECK (grade IN (7, 8, 9)),
    stream TEXT DEFAULT 'Alpha',
    payment_status payment_status NOT NULL DEFAULT 'paid',
    days_remaining INT NOT NULL DEFAULT 30,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: curriculum_units (CBC Strands & Sub-strands)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.curriculum_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id TEXT NOT NULL, -- 'mathematics', 'pre_technical', 'integrated_science'
    grade INT NOT NULL CHECK (grade IN (7, 8, 9)),
    strand_title TEXT NOT NULL,
    sub_strand_title TEXT NOT NULL,
    learning_outcomes TEXT[] NOT NULL DEFAULT '{}',
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    split_units_count INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: lessons (Interactive Lesson Studio Content)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id UUID REFERENCES public.curriculum_units(id) ON DELETE CASCADE,
    concept_id TEXT NOT NULL,
    title TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    grade INT NOT NULL CHECK (grade IN (7, 8, 9)),
    summary TEXT NOT NULL,
    worked_examples JSONB NOT NULL DEFAULT '[]'::jsonb,
    practice_problems JSONB NOT NULL DEFAULT '[]'::jsonb,
    hints TEXT[] NOT NULL DEFAULT '{}',
    whiteboard_diagrams JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: questions (Institutional Question Bank)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
    subject_id TEXT NOT NULL,
    grade INT NOT NULL CHECK (grade IN (7, 8, 9)),
    question_text TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
    options JSONB NOT NULL DEFAULT '[]'::jsonb,
    correct_answer TEXT NOT NULL,
    step_by_step_explanation TEXT NOT NULL,
    rubric JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: learner_mastery (CBC Competency Tracking)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learner_mastery (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    learner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    subject_id TEXT NOT NULL,
    concept_id TEXT NOT NULL,
    mastery_percentage INT NOT NULL DEFAULT 0 CHECK (mastery_percentage BETWEEN 0 AND 100),
    competency_level competency_level NOT NULL DEFAULT 'BE',
    attempts_count INT NOT NULL DEFAULT 0,
    last_evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_learner_concept UNIQUE (learner_id, concept_id)
);

-- ------------------------------------------------------------------------------
-- Table: assessments (Standardized CBC Milestone Exams)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    grade INT NOT NULL CHECK (grade IN (7, 8, 9)),
    total_marks INT NOT NULL DEFAULT 20,
    time_limit_minutes INT NOT NULL DEFAULT 45,
    questions JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    school_id UUID REFERENCES public.schools(id) ON DELETE CASCADE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: assessment_submissions (Handwritten & Digital Exam Submissions)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessment_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID REFERENCES public.assessments(id) ON DELETE SET NULL,
    learner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    learner_name TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    title TEXT NOT NULL,
    image_url TEXT, -- Uploaded handwritten exam image in Supabase Storage
    ocr_transcription TEXT, -- Extracted text via Gemini OCR
    score INT NOT NULL DEFAULT 0,
    total_marks INT NOT NULL DEFAULT 20,
    percentage NUMERIC(5,2) GENERATED ALWAYS AS (
        CASE WHEN total_marks > 0 THEN (score::numeric / total_marks::numeric) * 100 ELSE 0 END
    ) STORED,
    competency_grade competency_level NOT NULL DEFAULT 'BE',
    ai_feedback TEXT,
    teacher_remarks TEXT,
    reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status submission_status NOT NULL DEFAULT 'ai_marked',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: mpesa_transactions (Safaricom Daraja API Ledger)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mpesa_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    checkout_request_id TEXT UNIQUE NOT NULL,
    merchant_request_id TEXT,
    phone_number TEXT NOT NULL, -- e.g. '+254712345678'
    amount NUMERIC(10,2) NOT NULL,
    learner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    learner_name TEXT,
    status mpesa_status NOT NULL DEFAULT 'PENDING',
    mpesa_receipt_number TEXT,
    result_desc TEXT,
    days_credited INT NOT NULL DEFAULT 30,
    raw_callback JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- ------------------------------------------------------------------------------
-- Table: subscription_audit_logs (Immutable Fee & Access Adjustment Ledger)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscription_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    learner_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    learner_name TEXT NOT NULL,
    admission_no TEXT NOT NULL,
    school_name TEXT NOT NULL,
    admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    admin_name TEXT NOT NULL,
    admin_role TEXT NOT NULL,
    previous_days INT NOT NULL,
    new_days INT NOT NULL,
    delta_days INT NOT NULL,
    fee_plan TEXT NOT NULL,
    reason TEXT NOT NULL,
    mpesa_receipt_number TEXT,
    amount NUMERIC(10,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------------------
-- Table: audit_logs (General Security & Verification Access Trail)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL, -- e.g. 'INVITE_STAFF', 'UPDATE_PRICE', 'OCR_VERIFICATION'
    entity TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 4. PERFORMANCE INDEXES
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_school_id ON public.profiles(school_id);
CREATE INDEX IF NOT EXISTS idx_curriculum_units_subject_grade ON public.curriculum_units(subject_id, grade);
CREATE INDEX IF NOT EXISTS idx_lessons_unit_id ON public.lessons(unit_id);
CREATE INDEX IF NOT EXISTS idx_learner_mastery_learner_id ON public.learner_mastery(learner_id);
CREATE INDEX IF NOT EXISTS idx_assessment_submissions_learner ON public.assessment_submissions(learner_id);
CREATE INDEX IF NOT EXISTS idx_assessment_submissions_status ON public.assessment_submissions(status);
CREATE INDEX IF NOT EXISTS idx_mpesa_checkout_request ON public.mpesa_transactions(checkout_request_id);
CREATE INDEX IF NOT EXISTS idx_mpesa_receipt ON public.mpesa_transactions(mpesa_receipt_number);
CREATE INDEX IF NOT EXISTS idx_sub_audit_learner ON public.subscription_audit_logs(learner_id);

-- ==============================================================================
-- 5. ROW-LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learner_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mpesa_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper function: Check if current authenticated user is an administrator
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('school_admin', 'super_admin')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Profiles Policies
CREATE POLICY "Users view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id OR public.is_admin());

-- Curriculum & Lessons (Public read for all authenticated users)
CREATE POLICY "Public read curriculum"
    ON public.curriculum_units FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Public read lessons"
    ON public.lessons FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Public read questions"
    ON public.questions FOR SELECT
    USING (auth.role() = 'authenticated');

-- Learner Mastery Policies
CREATE POLICY "Learners read own mastery"
    ON public.learner_mastery FOR SELECT
    USING (auth.uid() = learner_id OR public.is_admin());

CREATE POLICY "Learners write own mastery"
    ON public.learner_mastery FOR INSERT
    WITH CHECK (auth.uid() = learner_id OR public.is_admin());

CREATE POLICY "Learners update own mastery"
    ON public.learner_mastery FOR UPDATE
    USING (auth.uid() = learner_id OR public.is_admin());

-- Assessment Submissions Policies
CREATE POLICY "Learners view own submissions"
    ON public.assessment_submissions FOR SELECT
    USING (auth.uid() = learner_id OR public.is_admin());

CREATE POLICY "Learners insert own submissions"
    ON public.assessment_submissions FOR INSERT
    WITH CHECK (auth.uid() = learner_id);

CREATE POLICY "Teachers and Admins update submissions"
    ON public.assessment_submissions FOR UPDATE
    USING (public.is_admin() OR EXISTS (
        SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'teacher'
    ));

-- M-Pesa & Subscriptions (Admins full access, learners read own)
CREATE POLICY "Learners view own mpesa transactions"
    ON public.mpesa_transactions FOR SELECT
    USING (auth.uid() = learner_id OR public.is_admin());

CREATE POLICY "Admins view all audit logs"
    ON public.subscription_audit_logs FOR SELECT
    USING (public.is_admin());

CREATE POLICY "Admins view security audit logs"
    ON public.audit_logs FOR SELECT
    USING (public.is_admin());

-- ==============================================================================
-- 6. AUTOMATED TRIGGERS (Auto-update updated_at timestamp)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_timestamp_schools ON public.schools;
CREATE TRIGGER set_timestamp_schools
BEFORE UPDATE ON public.schools
FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();

DROP TRIGGER IF EXISTS set_timestamp_profiles ON public.profiles;
CREATE TRIGGER set_timestamp_profiles
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();

DROP TRIGGER IF EXISTS set_timestamp_submissions ON public.assessment_submissions;
CREATE TRIGGER set_timestamp_submissions
BEFORE UPDATE ON public.assessment_submissions
FOR EACH ROW EXECUTE FUNCTION public.trigger_set_timestamp();
