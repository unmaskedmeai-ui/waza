import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

// Retrieve credentials from environment variables or localStorage (for dynamic runtime configuration)
const getEnvOrStorage = (key: string, storageKey: string, fallback = ''): string => {
  const envValues: Record<string, string | undefined> = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
  const envValue = envValues[key];
  if (typeof envValue === 'string' && envValue) return envValue;
  if (typeof window !== 'undefined') {
    const val = window.localStorage.getItem(storageKey);
    if (val) return val;
  }
  return fallback;
};

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConnected: boolean;
}

export const getSupabaseConfig = (): SupabaseConfig => {
  const url = getEnvOrStorage('NEXT_PUBLIC_SUPABASE_URL', 'waza_supabase_url', '');
  const anonKey = getEnvOrStorage('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'waza_supabase_anon_key', '');
  return {
    url,
    anonKey,
    isConnected: Boolean(url && anonKey && url.startsWith('http')),
  };
};

export const saveSupabaseConfig = (url: string, anonKey: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('waza_supabase_url', url.trim());
    localStorage.setItem('waza_supabase_anon_key', anonKey.trim());
    // Invalidate cached client
    cachedClient = null;
  }
};

let cachedClient: SupabaseClient | null = null;

export const getSupabase = (): SupabaseClient | null => {
  if (cachedClient) return cachedClient;
  const config = getSupabaseConfig();
  if (config.isConnected) {
    try {
      cachedClient = createBrowserClient(config.url, config.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      });
      return cachedClient;
    } catch (err) {
      console.warn('Failed to initialize Supabase client:', err);
      return null;
    }
  }
  return null;
};


export async function invokeNextApi<T = any>(
  functionName: string,
  body: unknown
): Promise<{ data: T | null; error: { message: string; context?: Response } | null }> {
  if (!/^[a-z0-9-]+$/.test(functionName)) {
    return { data: null, error: { message: 'Invalid API operation.' } };
  }
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: { message: 'Supabase is not configured.' } };
  const { data: authData, error: authError } = await supabase.auth.getSession();
  if (authError) return { data: null, error: { message: authError.message } };
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authData.session?.access_token) headers.Authorization = `Bearer ${authData.session.access_token}`;
  try {
    const response = await fetch(`/api/${functionName}`, {
      method: 'POST',
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      body: JSON.stringify(body ?? {}),
    });
    const data = await response.json().catch(() => null) as T | null;
    if (!response.ok) {
      const message = data && typeof data === 'object' && 'error' in data && typeof (data as any).error === 'string'
        ? (data as any).error
        : `Request failed with status ${response.status}.`;
      return { data, error: { message, context: response } };
    }
    return { data, error: null };
  } catch (error) {
    return { data: null, error: { message: error instanceof Error ? error.message : 'The request failed.' } };
  }
}

export interface TableDocumentation {
  name: string;
  category: string;
  description: string;
  primaryKey: string;
  foreignKeys: string[];
  rlsPolicy: string;
  keyColumns: { name: string; type: string; purpose: string }[];
}

export const SUPABASE_TABLES_CATALOG: TableDocumentation[] = [
  {
    name: 'schools',
    category: 'Tenancy & Institutions',
    description: 'Stores institutional entities, billing status, accreditation codes, and student enrollment totals.',
    primaryKey: 'id (UUID)',
    foreignKeys: [],
    rlsPolicy: 'Restricted; admins manage, members read their own school.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Unique institutional identifier' },
      { name: 'name', type: 'TEXT', purpose: 'Official school name' },
      { name: 'code', type: 'TEXT UNIQUE', purpose: 'Short school code (e.g. WZA-001)' },
      { name: 'county', type: 'TEXT', purpose: 'Kenyan County location' },
      { name: 'billing_status', type: 'billing_status', purpose: 'active, overdue, trial, suspended' },
      { name: 'plan_name', type: 'TEXT', purpose: 'Subscribed tier (e.g. Institutional Pro)' },
      { name: 'learner_count', type: 'INT', purpose: 'Active learner enrollment tally' },
    ],
  },
  {
    name: 'profiles',
    category: 'Authentication & Personnel',
    description: 'Extends Supabase auth.users with CBC role metadata, grade level, guardian contacts, and admission numbers.',
    primaryKey: 'id (UUID -> auth.users.id)',
    foreignKeys: ['school_id -> schools.id'],
    rlsPolicy: 'Users read/update own record. Admins have access across their school.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Matches auth.users(id)' },
      { name: 'email', type: 'TEXT UNIQUE', purpose: 'Contact & login email' },
      { name: 'full_name', type: 'TEXT', purpose: 'Official legal name' },
      { name: 'role', type: 'user_role', purpose: 'learner, teacher, admin, super_admin' },
      { name: 'admission_no', type: 'TEXT', purpose: 'Student admission / staff ID' },
      { name: 'guardian_phone', type: 'TEXT', purpose: 'Parent M-Pesa phone number' },
      { name: 'grade', type: 'INT', purpose: 'Grade 7, 8, or 9 (Junior School)' },
      { name: 'payment_status', type: 'payment_status', purpose: 'paid, unpaid, or trial' },
      { name: 'days_remaining', type: 'INT', purpose: 'Active access validity in days' },
    ],
  },
  {
    name: 'curriculum_units',
    category: 'CBC Curriculum',
    description: 'Curriculum strands and sub-strands aligned with Kenya KICD syllabi for Junior Secondary School.',
    primaryKey: 'id (UUID)',
    foreignKeys: [],
    rlsPolicy: 'Public read for authenticated users; write restricted to Super Admins.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Primary key' },
      { name: 'subject_id', type: 'TEXT', purpose: 'mathematics, pre_technical, integrated_science' },
      { name: 'grade', type: 'INT', purpose: 'Grade 7, 8, or 9' },
      { name: 'strand_title', type: 'TEXT', purpose: 'Broad curriculum strand' },
      { name: 'sub_strand_title', type: 'TEXT', purpose: 'Specific sub-strand concept' },
      { name: 'learning_outcomes', type: 'TEXT[]', purpose: 'Array of CBC competency goals' },
    ],
  },
  {
    name: 'lessons',
    category: 'Content & Studios',
    description: 'Step-by-step interactive lessons with worked examples, whiteboard diagrams, hints, and practice problems.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['unit_id -> curriculum_units.id'],
    rlsPolicy: 'Authenticated read; teachers and admins author content.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Primary key' },
      { name: 'unit_id', type: 'UUID', purpose: 'Links to parent curriculum strand' },
      { name: 'title', type: 'TEXT', purpose: 'Lesson title' },
      { name: 'worked_examples', type: 'JSONB', purpose: 'Array of step-by-step solved problems' },
      { name: 'practice_problems', type: 'JSONB', purpose: 'Interactive self-paced student drills' },
    ],
  },
  {
    name: 'questions',
    category: 'Assessments & Practice',
    description: 'Institutional question bank with difficulty tiers, CBE scoring rubrics, and misconception explanations.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['lesson_id -> lessons.id'],
    rlsPolicy: 'Authenticated read; teachers manage items.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Question identifier' },
      { name: 'question_text', type: 'TEXT', purpose: 'Question prompt' },
      { name: 'difficulty', type: 'TEXT', purpose: 'easy, medium, hard' },
      { name: 'options', type: 'JSONB', purpose: 'Multiple choice or structured options' },
      { name: 'correct_answer', type: 'TEXT', purpose: 'Verified answer key' },
      { name: 'step_by_step_explanation', type: 'TEXT', purpose: 'Pedagogical feedback' },
    ],
  },
  {
    name: 'learner_mastery',
    category: 'Competency Tracking',
    description: 'Tracks competency levels (EE, ME, AE, BE) and percentage mastery per learner per sub-strand.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['learner_id -> profiles.id'],
    rlsPolicy: 'Learners read/write their own records; teachers/admins view cohort mastery.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Record ID' },
      { name: 'learner_id', type: 'UUID', purpose: 'Student reference' },
      { name: 'concept_id', type: 'TEXT', purpose: 'Curriculum concept tag' },
      { name: 'mastery_percentage', type: 'INT', purpose: '0-100% mastery score' },
      { name: 'competency_level', type: 'competency_level', purpose: 'EE, ME, AE, or BE' },
      { name: 'attempts_count', type: 'INT', purpose: 'Total practice attempts logged' },
    ],
  },
  {
    name: 'assessments',
    category: 'Exams & Evaluations',
    description: 'Standardized CBC milestone examinations with time limits and question papers.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['created_by -> profiles.id', 'school_id -> schools.id'],
    rlsPolicy: 'Published assessments readable by learners; created by educators.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Assessment ID' },
      { name: 'title', type: 'TEXT', purpose: 'Exam title' },
      { name: 'total_marks', type: 'INT', purpose: 'Maximum obtainable marks' },
      { name: 'time_limit_minutes', type: 'INT', purpose: 'Allotted exam duration' },
      { name: 'questions', type: 'JSONB', purpose: 'Embedded examination question set' },
    ],
  },
  {
    name: 'assessment_submissions',
    category: 'Grading & AI Marking',
    description: 'Handwritten and digital exam submissions with Gemini OCR transcription, rubrics, and teacher feedback.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['assessment_id -> assessments.id', 'learner_id -> profiles.id', 'reviewed_by -> profiles.id'],
    rlsPolicy: 'Learners view their own work; educators review and adjust marks.',
    keyColumns: [
      { name: 'id', type: 'UUID', purpose: 'Submission record' },
      { name: 'image_url', type: 'TEXT', purpose: 'Supabase Storage link to handwritten scan' },
      { name: 'ocr_transcription', type: 'TEXT', purpose: 'Gemini multimodal OCR extracted text' },
      { name: 'score', type: 'INT', purpose: 'Awarded score' },
      { name: 'percentage', type: 'NUMERIC', purpose: 'Generated computed percentage' },
      { name: 'competency_grade', type: 'competency_level', purpose: 'EE, ME, AE, or BE' },
      { name: 'status', type: 'submission_status', purpose: 'submitted, ai_marked, verified, flagged' },
    ],
  },
  {
    name: 'mpesa_transactions',
    category: 'Billing & Daraja API',
    description: 'Real-time ledger for Safaricom Daraja STK Push callbacks, receipt verification, and account credit.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['learner_id -> profiles.id'],
    rlsPolicy: 'Admins full read; learners view their own transactions.',
    keyColumns: [
      { name: 'checkout_request_id', type: 'TEXT UNIQUE', purpose: 'Safaricom Checkout Request ID' },
      { name: 'phone_number', type: 'TEXT', purpose: 'Parent mobile number' },
      { name: 'amount', type: 'NUMERIC(10,2)', purpose: 'Paid amount in KES' },
      { name: 'status', type: 'mpesa_status', purpose: 'PENDING, COMPLETED, FAILED' },
      { name: 'mpesa_receipt_number', type: 'TEXT', purpose: 'Safaricom M-Pesa receipt code' },
      { name: 'days_credited', type: 'INT', purpose: 'Days added to subscription' },
    ],
  },
  {
    name: 'subscription_audit_logs',
    category: 'Compliance & Auditing',
    description: 'Immutable ledger recording all manual and automated subscription day adjustments.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['learner_id -> profiles.id', 'admin_id -> profiles.id'],
    rlsPolicy: 'Admin and Super Admin access.',
    keyColumns: [
      { name: 'learner_name', type: 'TEXT', purpose: 'Learner name' },
      { name: 'previous_days', type: 'INT', purpose: 'Balance before adjustment' },
      { name: 'new_days', type: 'INT', purpose: 'Balance after adjustment' },
      { name: 'delta_days', type: 'INT', purpose: 'Delta (+/- days)' },
      { name: 'fee_plan', type: 'TEXT', purpose: 'Plan name' },
      { name: 'reason', type: 'TEXT', purpose: 'Justification or Daraja reference' },
    ],
  },
  {
    name: 'audit_logs',
    category: 'System Security',
    description: 'Security and administrative trail tracking pricing updates, faculty invites, and OCR validations.',
    primaryKey: 'id (UUID)',
    foreignKeys: ['actor_id -> profiles.id'],
    rlsPolicy: 'Admin and Super Admin read-only access.',
    keyColumns: [
      { name: 'actor_name', type: 'TEXT', purpose: 'Name of person performing action' },
      { name: 'actor_role', type: 'TEXT', purpose: 'Role of actor' },
      { name: 'action', type: 'TEXT', purpose: 'Action code (e.g. INVITE_STAFF)' },
      { name: 'entity', type: 'TEXT', purpose: 'Target entity' },
      { name: 'metadata', type: 'JSONB', purpose: 'Detailed event context' },
    ],
  },
];

/**
 * Complete SQL Migration script for Supabase PostgreSQL
 */
export const SUPABASE_PRODUCTION_SCHEMA_SQL = `-- ==============================================================================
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
    CREATE TYPE user_role AS ENUM ('learner', 'teacher', 'admin', 'super_admin');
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

-- Table: schools (Institutions / Multi-tenancy Root)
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

-- Table: profiles (Extends Supabase auth.users)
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

-- Table: curriculum_units (CBC Strands & Sub-strands)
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

-- Table: lessons (Interactive Lesson Studio Content)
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

-- Table: questions (Institutional Question Bank)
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

-- Table: learner_mastery (CBC Competency Tracking)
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

-- Table: assessments (Standardized CBC Milestone Exams)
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

-- Table: assessment_submissions (Handwritten & Digital Exam Submissions)
CREATE TABLE IF NOT EXISTS public.assessment_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID REFERENCES public.assessments(id) ON DELETE SET NULL,
    learner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    learner_name TEXT NOT NULL,
    subject_id TEXT NOT NULL,
    title TEXT NOT NULL,
    image_url TEXT,
    ocr_transcription TEXT,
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

-- Table: mpesa_transactions (Safaricom Daraja API Ledger)
CREATE TABLE IF NOT EXISTS public.mpesa_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    checkout_request_id TEXT UNIQUE NOT NULL,
    merchant_request_id TEXT,
    phone_number TEXT NOT NULL,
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

-- Table: subscription_audit_logs (Immutable Fee & Access Adjustment Ledger)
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

-- Table: audit_logs (General Security & Verification Access Trail)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    action TEXT NOT NULL,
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
        WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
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
`;


/** Return the current Supabase access token for authenticated same-origin API calls. */
export async function getSupabaseAuthHeaders(): Promise<Record<string, string>> {
  const supabase = getSupabase();
  if (!supabase) return {};
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session?.access_token) return {};
  return { Authorization: `Bearer ${data.session.access_token}` };
}


export async function registerLearnerWithPhone(input: {
  firstName: string;
  lastName: string;
  grade: number;
  guardianName: string;
  guardianPhone: string;
  password: string;
}): Promise<{ success: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { success: false, error: 'Registration service is not configured.' };
  const { data, error } = await invokeNextApi('register-learner', input);
  if (error) return { success: false, error: error.message || 'Learner registration failed.' };
  if (!data?.success) return { success: false, error: data?.error || 'Learner registration failed.' };
  return { success: true };
}


export async function registerTeacherAccount(input: {
  fullName: string;
  email: string;
  phone?: string;
  subjects: string[];
}): Promise<{ success: boolean; email?: string; error?: string; message?: string }> {
  const supabase = getSupabase();
  if (!supabase || !getSupabaseConfig().isConnected) {
    return { success: false, error: 'Teacher registration service is not configured.' };
  }
  const { data, error } = await invokeNextApi('register-teacher', {
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone?.trim() || '',
      subjects: [...new Set(input.subjects)],
    });
  if (error) {
    // The Next.js route helper includes the response context for actionable messages.
    let message = error.message || 'Teacher registration failed.';
    const context = (error as { context?: unknown }).context;
    if (context instanceof Response) {
      try {
        const payload = await context.clone().json() as { error?: unknown; message?: unknown };
        if (typeof payload.error === 'string' && payload.error.trim()) message = payload.error;
        else if (typeof payload.message === 'string' && payload.message.trim()) message = payload.message;
      } catch {
        // Keep the SDK message if the response is not JSON.
      }
    }
    return { success: false, error: message };
  }
  if (!data?.success) return { success: false, error: data?.error || 'Teacher registration failed.' };
  return { success: true, email: data.email, message: data.message };
}
