-- Keep cached days_remaining aligned with authoritative subscription expiry.
-- Expired or missing-expiry learner subscriptions must be unpaid and inactive.
WITH desired AS (
  SELECT
    id,
    CASE
      WHEN subscription_expires_at IS NULL THEN 0
      ELSE GREATEST(
        0,
        CEIL(EXTRACT(EPOCH FROM (subscription_expires_at - now())) / 86400)::integer
      )
    END AS computed_days,
    subscription_expires_at IS NULL OR subscription_expires_at <= now() AS expired
  FROM public.profiles
  WHERE role = 'learner'::user_role
),
repaired AS (
  UPDATE public.profiles AS p
  SET
    days_remaining = d.computed_days,
    payment_status = CASE WHEN d.expired THEN 'unpaid'::payment_status ELSE p.payment_status END,
    is_active = CASE WHEN d.expired THEN false ELSE p.is_active END,
    updated_at = now()
  FROM desired AS d
  WHERE p.id = d.id
    AND (
      p.days_remaining IS DISTINCT FROM d.computed_days
      OR (
        d.expired
        AND (
          p.payment_status IS DISTINCT FROM 'unpaid'::payment_status
          OR p.is_active IS DISTINCT FROM false
        )
      )
    )
  RETURNING p.id
)
SELECT COUNT(*)::integer AS learner_profiles_repaired FROM repaired;
