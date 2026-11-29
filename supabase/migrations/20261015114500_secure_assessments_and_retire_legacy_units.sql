-- Protect answer keys and make assessment progression server-owned.
DROP POLICY IF EXISTS "Public read questions" ON public.questions;
DROP POLICY IF EXISTS "Platform admins read questions" ON public.questions;
CREATE POLICY "Platform admins read questions"
  ON public.questions FOR SELECT TO authenticated
  USING (private.is_platform_admin());

REVOKE ALL ON TABLE public.questions FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.questions FROM authenticated;

DROP POLICY IF EXISTS "Learners write own mastery" ON public.learner_mastery;
DROP POLICY IF EXISTS "Learners update own mastery" ON public.learner_mastery;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.learner_mastery FROM anon, authenticated;

-- Hide the unrelated legacy outline from learner-facing queries without deleting history.
UPDATE public.curriculum_units
SET is_published = false, updated_at = now()
WHERE topic_key IS NULL;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.level_attempts FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.level_progress FROM anon, authenticated;

REVOKE ALL ON FUNCTION public.start_level_attempt(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_level_attempt(text, text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.submit_level_attempt(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_level_attempt(uuid, jsonb) TO authenticated, service_role;
