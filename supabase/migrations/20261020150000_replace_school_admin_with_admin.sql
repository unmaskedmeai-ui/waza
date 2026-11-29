-- Canonical administrator model: Admin and Super Admin only.
-- School metadata remains optional grouping data, not an authorization boundary.
UPDATE public.profiles
SET role = 'admin'::public.user_role,
    updated_at = now()
WHERE role::text = 'school_admin';

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role IN ('admin'::public.user_role, 'super_admin'::public.user_role)
      AND p.is_active = true
  );
$function$;

-- Retain the helper temporarily for existing policies, but Admin is platform-wide.
CREATE OR REPLACE FUNCTION private.is_school_admin_of(target_school uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = (SELECT auth.uid())
      AND p.role = 'admin'::public.user_role
      AND p.is_active = true
  );
$function$;

-- Update every existing public policy that depended on the retired role or
-- school-admin helper. Preserve each policy's command/roles while granting
-- active Admin and Super Admin the same platform-wide access as administrators.
DO $migration$
DECLARE
  pol record;
  roles_sql text;
  using_sql text;
  check_sql text;
  statement_sql text;
BEGIN
  FOR pol IN
    SELECT *
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        coalesce(qual, '') ILIKE '%school_admin%'
        OR coalesce(with_check, '') ILIKE '%school_admin%'
        OR coalesce(qual, '') ILIKE '%is_school_admin_of%'
        OR coalesce(with_check, '') ILIKE '%is_school_admin_of%'
      )
  LOOP
    SELECT string_agg(
      CASE WHEN r::text = 'public' THEN 'PUBLIC' ELSE quote_ident(r::text) END,
      ', '
    )
    INTO roles_sql
    FROM unnest(pol.roles) AS role_list(r);

    using_sql := pol.qual;
    check_sql := pol.with_check;

    IF using_sql IS NOT NULL THEN
      using_sql := regexp_replace(using_sql, '''school_admin''::(public[.])?user_role', '''admin''::public.user_role', 'gi');
      using_sql := format('(%s) OR private.is_admin()', using_sql);
    END IF;

    IF check_sql IS NOT NULL THEN
      check_sql := regexp_replace(check_sql, '''school_admin''::(public[.])?user_role', '''admin''::public.user_role', 'gi');
      check_sql := format('(%s) OR private.is_admin()', check_sql);
    END IF;

    EXECUTE format('DROP POLICY %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);

    statement_sql := format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s',
      pol.policyname,
      pol.schemaname,
      pol.tablename,
      pol.permissive,
      pol.cmd,
      coalesce(roles_sql, 'PUBLIC')
    );

    IF using_sql IS NOT NULL THEN
      statement_sql := statement_sql || format(' USING (%s)', using_sql);
    END IF;
    IF check_sql IS NOT NULL THEN
      statement_sql := statement_sql || format(' WITH CHECK (%s)', check_sql);
    END IF;

    EXECUTE statement_sql;
  END LOOP;
END
$migration$;
