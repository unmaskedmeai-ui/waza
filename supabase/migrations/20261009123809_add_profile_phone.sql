-- Staff phone numbers are distinct from learner guardian_phone.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
COMMENT ON COLUMN public.profiles.phone IS 'Direct contact phone for staff or account holder; learner guardian phone remains in guardian_phone.';
