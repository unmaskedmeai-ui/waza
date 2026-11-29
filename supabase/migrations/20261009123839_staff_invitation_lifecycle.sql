-- Track invitation lifecycle separately from active/suspended account status.
BEGIN;
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS invitation_status text NOT NULL DEFAULT 'active';
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_invitation_status_check;
ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_invitation_status_check
  CHECK (invitation_status IN ('invited', 'active'));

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
      NEW.invitation_status := 'active';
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
        OR NEW.invitation_status IS DISTINCT FROM OLD.invitation_status
      THEN
        RAISE EXCEPTION 'Protected profile fields can only be changed by an authorized administrator';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.activate_invited_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND OLD.email_confirmed_at IS NULL THEN
    UPDATE public.profiles
    SET invitation_status = 'active',
        is_active = true
    WHERE id = NEW.id
      AND invitation_status = 'invited'
      AND role IN ('teacher'::public.user_role, 'school_admin'::public.user_role);
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.activate_invited_profile() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS activate_invited_profile ON auth.users;
CREATE TRIGGER activate_invited_profile
AFTER UPDATE OF email_confirmed_at ON auth.users
FOR EACH ROW EXECUTE FUNCTION private.activate_invited_profile();
COMMIT;
