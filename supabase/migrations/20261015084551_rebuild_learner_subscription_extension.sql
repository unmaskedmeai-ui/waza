ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'admin';

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS subscription_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS subscription_last_extended_at timestamptz,
  ADD COLUMN IF NOT EXISTS subscription_last_extended_by uuid;

UPDATE public.profiles
SET subscription_expires_at = now() + make_interval(days => GREATEST(COALESCE(days_remaining, 0), 0))
WHERE role::text = 'learner'
  AND subscription_expires_at IS NULL
  AND COALESCE(days_remaining, 0) > 0;

CREATE OR REPLACE FUNCTION public.extend_learner_subscription(
  p_learner_id uuid,
  p_days_to_add integer,
  p_profile jsonb DEFAULT '{}'::jsonb,
  p_actor_id uuid DEFAULT NULL
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_current public.profiles%ROWTYPE;
  v_updated public.profiles%ROWTYPE;
  v_now timestamptz := clock_timestamp();
  v_base timestamptz;
  v_expiry timestamptz;
  v_days integer;
BEGIN
  IF p_learner_id IS NULL THEN RAISE EXCEPTION 'LEARNER_ID_REQUIRED'; END IF;
  IF p_days_to_add IS NULL OR p_days_to_add < 0 OR p_days_to_add > 3650 THEN
    RAISE EXCEPTION 'DAYS_TO_ADD_OUT_OF_RANGE';
  END IF;

  SELECT * INTO v_current FROM public.profiles WHERE id = p_learner_id FOR UPDATE;
  IF NOT FOUND OR v_current.role::text <> 'learner' THEN RAISE EXCEPTION 'LEARNER_NOT_FOUND'; END IF;

  v_base := COALESCE(
    v_current.subscription_expires_at,
    CASE WHEN COALESCE(v_current.days_remaining, 0) > 0
      THEN v_now + make_interval(days => v_current.days_remaining)
      ELSE v_now
    END
  );
  IF p_days_to_add > 0 THEN
    v_expiry := GREATEST(v_base, v_now) + make_interval(days => p_days_to_add);
  ELSE
    v_expiry := v_current.subscription_expires_at;
  END IF;

  v_days := CASE
    WHEN v_expiry IS NULL OR v_expiry <= v_now THEN 0
    ELSE CEIL(EXTRACT(EPOCH FROM (v_expiry - v_now)) / 86400.0)::integer
  END;

  UPDATE public.profiles
  SET
    full_name = COALESCE(NULLIF(BTRIM(p_profile->>'name'), ''), full_name),
    first_name = COALESCE(NULLIF(BTRIM(p_profile->>'name'), ''), full_name),
    admission_no = CASE WHEN p_profile ? 'admissionNo' THEN NULLIF(BTRIM(p_profile->>'admissionNo'), '') ELSE admission_no END,
    grade = CASE WHEN p_profile ? 'grade' AND (p_profile->>'grade') ~ '^[789]$' THEN (p_profile->>'grade')::integer ELSE grade END,
    stream = CASE WHEN p_profile ? 'stream' THEN NULLIF(BTRIM(p_profile->>'stream'), '') ELSE stream END,
    school_name = CASE WHEN p_profile ? 'schoolName' THEN NULLIF(BTRIM(p_profile->>'schoolName'), '') ELSE school_name END,
    guardian_name = CASE WHEN p_profile ? 'guardianName' THEN NULLIF(BTRIM(p_profile->>'guardianName'), '') ELSE guardian_name END,
    guardian_phone = CASE WHEN p_profile ? 'guardianPhone' THEN NULLIF(BTRIM(p_profile->>'guardianPhone'), '') ELSE guardian_phone END,
    subscription_expires_at = v_expiry,
    days_remaining = v_days,
    payment_status = CASE WHEN v_days > 0 THEN 'paid'::public.payment_status ELSE 'unpaid'::public.payment_status END,
    is_active = (v_days > 0),
    subscription_last_extended_at = CASE WHEN p_days_to_add > 0 THEN v_now ELSE subscription_last_extended_at END,
    subscription_last_extended_by = CASE WHEN p_days_to_add > 0 THEN p_actor_id ELSE subscription_last_extended_by END,
    updated_at = v_now
  WHERE id = p_learner_id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.extend_learner_subscription(uuid, integer, jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.extend_learner_subscription(uuid, integer, jsonb, uuid) TO service_role;
