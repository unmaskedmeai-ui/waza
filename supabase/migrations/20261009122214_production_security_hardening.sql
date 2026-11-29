-- Production hardening for the existing WazaSchool schema.
-- Safe to apply to the existing database: no tables or user data are dropped.
-- Keep this migration in source control so future environments can reproduce the hardening.

BEGIN;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role IN ('school_admin'::public.user_role, 'super_admin'::public.user_role)
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION private.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'super_admin'::public.user_role
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION private.is_school_admin_of(target_school uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'school_admin'::public.user_role
      AND p.school_id = target_school
      AND p.is_active = true
  );
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_platform_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.is_school_admin_of(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_platform_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_school_admin_of(uuid) TO authenticated, service_role;

-- A signup may create only a learner profile. Role/school/entitlement fields are server-managed.
CREATE OR REPLACE FUNCTION private.guard_profile_mutations()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL THEN
    IF TG_OP = 'INSERT' THEN
      IF NEW.id <> (SELECT auth.uid()) THEN
        RAISE EXCEPTION 'A user may only create their own profile';
      END IF;
      NEW.role := 'learner'::public.user_role;
      NEW.school_id := NULL;
      NEW.school_name := NULL;
      NEW.admission_no := NULL;
      NEW.payment_status := 'trial'::public.payment_status;
      NEW.days_remaining := 1;
      NEW.is_active := true;
    ELSIF TG_OP = 'UPDATE' AND OLD.id = (SELECT auth.uid()) THEN
      IF NEW.id IS DISTINCT FROM OLD.id
        OR NEW.email IS DISTINCT FROM OLD.email
        OR NEW.role IS DISTINCT FROM OLD.role
        OR NEW.school_id IS DISTINCT FROM OLD.school_id
        OR NEW.school_name IS DISTINCT FROM OLD.school_name
        OR NEW.admission_no IS DISTINCT FROM OLD.admission_no
        OR NEW.payment_status IS DISTINCT FROM OLD.payment_status
        OR NEW.days_remaining IS DISTINCT FROM OLD.days_remaining
        OR NEW.is_active IS DISTINCT FROM OLD.is_active
      THEN
        RAISE EXCEPTION 'Protected profile fields can only be changed by an authorized administrator';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.guard_profile_mutations() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS guard_profile_mutations ON public.profiles;
CREATE TRIGGER guard_profile_mutations
BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION private.guard_profile_mutations();

-- Supabase Auth creates the profile atomically at signup. Never trust role/school from user metadata.
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  requested_grade integer;
  requested_name text;
BEGIN
  requested_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Learner'
  );
  requested_grade := CASE
    WHEN (NEW.raw_user_meta_data ->> 'grade') ~ '^(7|8|9)$'
      THEN (NEW.raw_user_meta_data ->> 'grade')::integer
    ELSE 7
  END;

  INSERT INTO public.profiles (id, email, full_name, first_name, role, grade, guardian_phone, guardian_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, NEW.phone || '@phone.wazaschool.invalid'),
    requested_name,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'first_name'), ''), split_part(requested_name, ' ', 1)),
    'learner'::public.user_role,
    requested_grade,
    NULLIF(trim(NEW.raw_user_meta_data ->> 'guardian_phone'), ''),
    NULLIF(trim(NEW.raw_user_meta_data ->> 'guardian_name'), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION private.handle_new_auth_user();

-- Remove exposed SECURITY DEFINER helper and rebuild policies using private-schema helpers.
DROP POLICY IF EXISTS "Users view own profile" ON public.profiles;
CREATE POLICY "Users view own profile" ON public.profiles
FOR SELECT TO authenticated
USING (
  id = (SELECT auth.uid())
  OR private.is_platform_admin()
  OR private.is_school_admin_of(school_id)
);

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles
FOR UPDATE TO authenticated
USING (
  id = (SELECT auth.uid())
  OR private.is_platform_admin()
  OR private.is_school_admin_of(school_id)
)
WITH CHECK (
  id = (SELECT auth.uid())
  OR private.is_platform_admin()
  OR private.is_school_admin_of(school_id)
);

DROP POLICY IF EXISTS "Users insert own learner profile" ON public.profiles;
CREATE POLICY "Users insert own learner profile" ON public.profiles
FOR INSERT TO authenticated
WITH CHECK (
  id = (SELECT auth.uid())
  AND role = 'learner'::public.user_role
  AND school_id IS NULL
);

-- Schools: members can see only their own school; platform admins manage the platform.
DROP POLICY IF EXISTS "School members read own school" ON public.schools;
CREATE POLICY "School members read own school" ON public.schools
FOR SELECT TO authenticated
USING (
  id IN (SELECT p.school_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
  OR private.is_platform_admin()
);

DROP POLICY IF EXISTS "School admins update own school" ON public.schools;
CREATE POLICY "School admins update own school" ON public.schools
FOR UPDATE TO authenticated
USING (private.is_platform_admin() OR private.is_school_admin_of(id))
WITH CHECK (private.is_platform_admin() OR private.is_school_admin_of(id));

DROP POLICY IF EXISTS "Platform admins insert schools" ON public.schools;
CREATE POLICY "Platform admins insert schools" ON public.schools
FOR INSERT TO authenticated
WITH CHECK (private.is_platform_admin());

DROP POLICY IF EXISTS "Platform admins delete schools" ON public.schools;
CREATE POLICY "Platform admins delete schools" ON public.schools
FOR DELETE TO authenticated
USING (private.is_platform_admin());

-- Assessment visibility is tenant-scoped. Global assessments are readable by signed-in users.
DROP POLICY IF EXISTS "School members read assessments" ON public.assessments;
CREATE POLICY "School members read assessments" ON public.assessments
FOR SELECT TO authenticated
USING (
  is_active = true
  AND (
    school_id IS NULL
    OR private.is_platform_admin()
    OR private.is_school_admin_of(school_id)
    OR school_id IN (SELECT p.school_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
  )
);

DROP POLICY IF EXISTS "School staff manage assessments" ON public.assessments;
CREATE POLICY "School staff manage assessments" ON public.assessments
FOR INSERT TO authenticated
WITH CHECK (
  private.is_platform_admin()
  OR (
    school_id IN (SELECT p.school_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = (SELECT auth.uid())
        AND p.role IN ('teacher'::public.user_role, 'school_admin'::public.user_role)
        AND p.is_active = true
    )
  )
);

DROP POLICY IF EXISTS "School staff update assessments" ON public.assessments;
CREATE POLICY "School staff update assessments" ON public.assessments
FOR UPDATE TO authenticated
USING (
  private.is_platform_admin()
  OR private.is_school_admin_of(school_id)
  OR (
    school_id IN (SELECT p.school_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    AND created_by = (SELECT auth.uid())
  )
)
WITH CHECK (
  private.is_platform_admin()
  OR private.is_school_admin_of(school_id)
  OR (
    school_id IN (SELECT p.school_id FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    AND created_by = (SELECT auth.uid())
  )
);

DROP POLICY IF EXISTS "Platform admins delete assessments" ON public.assessments;
CREATE POLICY "Platform admins delete assessments" ON public.assessments
FOR DELETE TO authenticated
USING (private.is_platform_admin() OR private.is_school_admin_of(school_id));

-- Restrict existing write policies to authenticated users and tighten tenant scope.
DROP POLICY IF EXISTS "Learners insert own submissions" ON public.assessment_submissions;
CREATE POLICY "Learners insert own submissions" ON public.assessment_submissions
FOR INSERT TO authenticated
WITH CHECK (
  learner_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid()) AND p.role = 'learner'::public.user_role AND p.is_active = true
  )
);

DROP POLICY IF EXISTS "Learners view own submissions" ON public.assessment_submissions;
CREATE POLICY "Learners view own submissions" ON public.assessment_submissions
FOR SELECT TO authenticated
USING (
  learner_id = (SELECT auth.uid())
  OR private.is_platform_admin()
  OR EXISTS (
    SELECT 1
    FROM public.profiles learner
    JOIN public.profiles staff ON staff.school_id = learner.school_id
    WHERE learner.id = assessment_submissions.learner_id
      AND staff.id = (SELECT auth.uid())
      AND staff.role IN ('teacher'::public.user_role, 'school_admin'::public.user_role)
      AND staff.is_active = true
  )
);

DROP POLICY IF EXISTS "Teachers and Admins update submissions" ON public.assessment_submissions;
CREATE POLICY "Teachers and Admins update submissions" ON public.assessment_submissions
FOR UPDATE TO authenticated
USING (
  private.is_platform_admin()
  OR EXISTS (
    SELECT 1
    FROM public.profiles learner
    JOIN public.profiles staff ON staff.school_id = learner.school_id
    WHERE learner.id = assessment_submissions.learner_id
      AND staff.id = (SELECT auth.uid())
      AND staff.role IN ('teacher'::public.user_role, 'school_admin'::public.user_role)
      AND staff.is_active = true
  )
)
WITH CHECK (
  private.is_platform_admin()
  OR EXISTS (
    SELECT 1
    FROM public.profiles learner
    JOIN public.profiles staff ON staff.school_id = learner.school_id
    WHERE learner.id = assessment_submissions.learner_id
      AND staff.id = (SELECT auth.uid())
      AND staff.role IN ('teacher'::public.user_role, 'school_admin'::public.user_role)
      AND staff.is_active = true
  )
);

-- Only platform administrators can read global security/subscription audit ledgers.
DROP POLICY IF EXISTS "Admins view security audit logs" ON public.audit_logs;
CREATE POLICY "Admins view security audit logs" ON public.audit_logs
FOR SELECT TO authenticated USING (private.is_platform_admin());

DROP POLICY IF EXISTS "Admins view all audit logs" ON public.subscription_audit_logs;
CREATE POLICY "Admins view all audit logs" ON public.subscription_audit_logs
FOR SELECT TO authenticated USING (private.is_platform_admin());

DROP POLICY IF EXISTS "Learners read own mastery" ON public.learner_mastery;
CREATE POLICY "Learners read own mastery" ON public.learner_mastery
FOR SELECT TO authenticated
USING (
  learner_id = (SELECT auth.uid())
  OR private.is_platform_admin()
  OR EXISTS (
    SELECT 1 FROM public.profiles learner
    JOIN public.profiles staff ON staff.school_id = learner.school_id
    WHERE learner.id = learner_mastery.learner_id
      AND staff.id = (SELECT auth.uid())
      AND staff.role IN ('teacher'::public.user_role, 'school_admin'::public.user_role)
      AND staff.is_active = true
  )
);

DROP POLICY IF EXISTS "Learners write own mastery" ON public.learner_mastery;
CREATE POLICY "Learners write own mastery" ON public.learner_mastery
FOR INSERT TO authenticated
WITH CHECK (
  learner_id = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = (SELECT auth.uid()) AND p.role = 'learner'::public.user_role AND p.is_active = true
  )
);

DROP POLICY IF EXISTS "Learners update own mastery" ON public.learner_mastery;
CREATE POLICY "Learners update own mastery" ON public.learner_mastery
FOR UPDATE TO authenticated
USING (learner_id = (SELECT auth.uid()))
WITH CHECK (learner_id = (SELECT auth.uid()));

-- Content is read-only for signed-in clients. Trusted content ingestion must use a server-side credential.
DROP POLICY IF EXISTS "Public read curriculum" ON public.curriculum_units;
CREATE POLICY "Public read curriculum" ON public.curriculum_units
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Public read lessons" ON public.lessons;
CREATE POLICY "Public read lessons" ON public.lessons
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Public read questions" ON public.questions;
CREATE POLICY "Public read questions" ON public.questions
FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Learners view own mpesa transactions" ON public.mpesa_transactions;
CREATE POLICY "Learners view own mpesa transactions" ON public.mpesa_transactions
FOR SELECT TO authenticated
USING (learner_id = (SELECT auth.uid()) OR private.is_platform_admin());

-- No public REST execution path for the old helper.
DROP FUNCTION IF EXISTS public.is_admin();

COMMIT;
