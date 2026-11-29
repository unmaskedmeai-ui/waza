-- Remove the retired school_admin enum label without dropping role-dependent policies.
-- Policies depending on public.user_role are captured and recreated after the type is rebuilt.
CREATE TEMP TABLE _saved_user_role_policies ON COMMIT DROP AS
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND (
    coalesce(qual, '') ILIKE '%user_role%'
    OR coalesce(with_check, '') ILIKE '%user_role%'
    OR coalesce(qual, '') ILIKE '%school_admin%'
    OR coalesce(with_check, '') ILIKE '%school_admin%'
  );

DO $$
DECLARE p record;
DECLARE role_sql text;
DECLARE stmt text;
BEGIN
  FOR p IN SELECT * FROM _saved_user_role_policies LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;
END $$;

ALTER TABLE public.profiles ALTER COLUMN role DROP DEFAULT;
ALTER TYPE public.user_role RENAME TO user_role_legacy;
CREATE TYPE public.user_role AS ENUM ('learner', 'teacher', 'admin', 'super_admin');
ALTER TABLE public.profiles
  ALTER COLUMN role TYPE public.user_role
  USING role::text::public.user_role;
ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'learner'::public.user_role;
DROP TYPE public.user_role_legacy;

DO $$
DECLARE p record;
DECLARE role_sql text;
DECLARE stmt text;
BEGIN
  FOR p IN SELECT * FROM _saved_user_role_policies LOOP
    SELECT string_agg(
      CASE WHEN r::text = 'public' THEN 'PUBLIC' ELSE quote_ident(r::text) END,
      ', '
    ) INTO role_sql
    FROM unnest(p.roles) AS roles_list(r);

    stmt := format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s',
      p.policyname, p.schemaname, p.tablename, p.permissive, p.cmd, coalesce(role_sql, 'PUBLIC')
    );
    IF p.qual IS NOT NULL THEN stmt := stmt || format(' USING (%s)', p.qual); END IF;
    IF p.with_check IS NOT NULL THEN stmt := stmt || format(' WITH CHECK (%s)', p.with_check); END IF;
    EXECUTE stmt;
  END LOOP;
END $$;
