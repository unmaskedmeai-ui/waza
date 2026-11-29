-- Remove the obsolete school-scoped administrator helper from RLS policies.
-- Admin and Super Admin access is platform-wide; school metadata is not an authorization boundary.
CREATE TEMP TABLE _saved_admin_helper_policies ON COMMIT DROP AS
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND (
    coalesce(qual, '') ILIKE '%private.is_school_admin_of%'
    OR coalesce(with_check, '') ILIKE '%private.is_school_admin_of%'
  );

DO $$
DECLARE p record;
DECLARE role_sql text;
DECLARE stmt text;
DECLARE new_qual text;
DECLARE new_check text;
BEGIN
  FOR p IN SELECT * FROM _saved_admin_helper_policies LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', p.policyname, p.schemaname, p.tablename);
  END LOOP;

  FOR p IN SELECT * FROM _saved_admin_helper_policies LOOP
    SELECT string_agg(
      CASE WHEN r::text = 'public' THEN 'PUBLIC' ELSE quote_ident(r::text) END,
      ', '
    ) INTO role_sql
    FROM unnest(p.roles) AS roles_list(r);

    new_qual := p.qual;
    new_check := p.with_check;
    IF new_qual IS NOT NULL THEN
      new_qual := regexp_replace(new_qual, 'private\.is_school_admin_of\([^)]*\)', 'private.is_admin()', 'gi');
    END IF;
    IF new_check IS NOT NULL THEN
      new_check := regexp_replace(new_check, 'private\.is_school_admin_of\([^)]*\)', 'private.is_admin()', 'gi');
    END IF;

    stmt := format(
      'CREATE POLICY %I ON %I.%I AS %s FOR %s TO %s',
      p.policyname, p.schemaname, p.tablename, p.permissive, p.cmd, coalesce(role_sql, 'PUBLIC')
    );
    IF new_qual IS NOT NULL THEN stmt := stmt || format(' USING (%s)', new_qual); END IF;
    IF new_check IS NOT NULL THEN stmt := stmt || format(' WITH CHECK (%s)', new_check); END IF;
    EXECUTE stmt;
  END LOOP;
END $$;

DROP FUNCTION IF EXISTS private.is_school_admin_of(uuid);
