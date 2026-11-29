-- Persist which active learners can see a session, independent of school names.
ALTER TABLE public.online_class_sessions
  ADD COLUMN IF NOT EXISTS target_all_learners boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS target_learner_ids uuid[] NOT NULL DEFAULT '{}'::uuid[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'online_class_sessions_audience_check'
      AND conrelid = 'public.online_class_sessions'::regclass
  ) THEN
    ALTER TABLE public.online_class_sessions
      ADD CONSTRAINT online_class_sessions_audience_check
      CHECK (target_all_learners OR cardinality(target_learner_ids) > 0);
  END IF;
END $$;

DROP POLICY IF EXISTS "Authenticated learners can view school online classes" ON public.online_class_sessions;
DROP POLICY IF EXISTS "Authenticated staff can create online classes" ON public.online_class_sessions;
DROP POLICY IF EXISTS "Authenticated staff can update online classes" ON public.online_class_sessions;
DROP POLICY IF EXISTS "Authenticated staff can delete online classes" ON public.online_class_sessions;

CREATE POLICY "Active users can view assigned online classes"
ON public.online_class_sessions
FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active IS TRUE
      AND (
        p.role IN ('admin'::public.user_role, 'super_admin'::public.user_role)
        OR (
          p.role = 'teacher'::public.user_role
          AND online_class_sessions.created_by = (SELECT auth.uid())
        )
        OR (
          p.role = 'learner'::public.user_role
          AND p.grade = online_class_sessions.grade
          AND (
            online_class_sessions.target_all_learners
            OR p.id = ANY(online_class_sessions.target_learner_ids)
          )
          AND online_class_sessions.status <> 'cancelled'
        )
      )
  )
);

CREATE POLICY "Active staff create online classes"
ON public.online_class_sessions
FOR INSERT TO authenticated
WITH CHECK (
  created_by = (SELECT auth.uid())
  AND EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active IS TRUE
      AND p.role IN ('teacher'::public.user_role, 'admin'::public.user_role, 'super_admin'::public.user_role)
  )
);

CREATE POLICY "Owners and admins update online classes"
ON public.online_class_sessions
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active IS TRUE
      AND (
        p.role IN ('admin'::public.user_role, 'super_admin'::public.user_role)
        OR (
          p.role = 'teacher'::public.user_role
          AND online_class_sessions.created_by = (SELECT auth.uid())
        )
      )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active IS TRUE
      AND (
        p.role IN ('admin'::public.user_role, 'super_admin'::public.user_role)
        OR (
          p.role = 'teacher'::public.user_role
          AND online_class_sessions.created_by = (SELECT auth.uid())
        )
      )
  )
);

CREATE POLICY "Owners and admins delete online classes"
ON public.online_class_sessions
FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.profiles AS p
    WHERE p.id = (SELECT auth.uid())
      AND p.is_active IS TRUE
      AND (
        p.role IN ('admin'::public.user_role, 'super_admin'::public.user_role)
        OR (
          p.role = 'teacher'::public.user_role
          AND online_class_sessions.created_by = (SELECT auth.uid())
        )
      )
  )
);
