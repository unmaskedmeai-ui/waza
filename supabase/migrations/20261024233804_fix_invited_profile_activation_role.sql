-- Replace the retired school_admin role in the auth confirmation trigger.
-- Without this, confirming invited staff can fail when the removed enum is cast.
CREATE OR REPLACE FUNCTION private.activate_invited_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL
     AND OLD.email_confirmed_at IS NULL THEN
    UPDATE public.profiles
    SET invitation_status = 'active',
        is_active = true
    WHERE id = NEW.id
      AND invitation_status = 'invited'
      AND role IN ('teacher'::public.user_role, 'admin'::public.user_role);
  END IF;
  RETURN NEW;
END;
$function$;
