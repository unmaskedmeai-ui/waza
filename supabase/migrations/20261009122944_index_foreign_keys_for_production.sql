-- Add covering indexes for foreign keys flagged by the Supabase performance advisor.
-- Non-destructive and safe to re-run.
BEGIN;
CREATE INDEX IF NOT EXISTS idx_assessment_submissions_assessment_id ON public.assessment_submissions (assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_submissions_reviewed_by ON public.assessment_submissions (reviewed_by);
CREATE INDEX IF NOT EXISTS idx_assessments_created_by ON public.assessments (created_by);
CREATE INDEX IF NOT EXISTS idx_assessments_school_id ON public.assessments (school_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON public.audit_logs (actor_id);
CREATE INDEX IF NOT EXISTS idx_mpesa_transactions_learner_id ON public.mpesa_transactions (learner_id);
CREATE INDEX IF NOT EXISTS idx_questions_lesson_id ON public.questions (lesson_id);
CREATE INDEX IF NOT EXISTS idx_subscription_audit_logs_admin_id ON public.subscription_audit_logs (admin_id);
COMMIT;
