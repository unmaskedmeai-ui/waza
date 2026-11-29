ALTER TABLE public.question_bank
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

-- Only the source-approved Algebra bank was manually audited in this pass.
-- Draft-source questions remain inactive until their source and answer keys are reviewed.
UPDATE public.question_bank q
SET review_status = 'teacher_approved',
    is_active = true,
    reviewed_at = now(),
    reviewed_by = '39ebb7a8-1481-4d8d-a61b-a50c651c2298'::uuid
FROM public.lessons l
JOIN public.curriculum_units u ON u.id = l.unit_id AND u.strand_id = 'algebra' AND u.is_published = true
JOIN public.curriculum_sources s ON s.source_key = l.source_key AND s.approval_status = 'approved'
WHERE q.concept_key = l.concept_key
  AND q.review_status = 'authored'
  AND length(trim(q.stem)) > 0
  AND length(trim(q.explanation)) > 0
  AND jsonb_typeof(q.options) = 'array'
  AND jsonb_array_length(q.options) = 4
  AND q.correct_index BETWEEN 0 AND 3
  AND (SELECT count(DISTINCT opt) FROM jsonb_array_elements_text(q.options) AS opt) = 4;

-- A question cannot be active merely because it was authored. Draft or unreviewed strands
-- must not leak into the learner assessment path.
UPDATE public.question_bank q
SET is_active = false
WHERE q.review_status <> 'teacher_approved'
   OR NOT EXISTS (
     SELECT 1
     FROM public.lessons l
     JOIN public.curriculum_units u ON u.id = l.unit_id AND u.is_published = true
     JOIN public.curriculum_sources s ON s.source_key = l.source_key AND s.approval_status = 'approved'
     WHERE l.concept_key = q.concept_key
   );

CREATE OR REPLACE FUNCTION public.start_level_attempt(p_topic_key text, p_tier text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_ids uuid[];
  v_orders jsonb := '{}'::jsonb;
  v_id uuid;
  v_attempt uuid;
  v_perm jsonb;
  v_available int;
  v_tier_count int;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to start an assessment.' USING errcode = '28000';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_uid AND p.is_active) THEN
    RAISE EXCEPTION 'Your account is not active.' USING errcode = '42501';
  END IF;
  IF p_tier NOT IN ('easy', 'medium', 'hard') THEN
    RAISE EXCEPTION 'Unknown level.' USING errcode = '22023';
  END IF;
  IF NOT EXISTS (
    SELECT 1
    FROM public.curriculum_units u
    JOIN public.curriculum_sources s ON s.source_key = u.source_key
    WHERE u.topic_key = p_topic_key
      AND u.is_published = true
      AND s.approval_status = 'approved'
  ) THEN
    RAISE EXCEPTION 'This topic has not passed curriculum review.' USING errcode = '42501';
  END IF;
  IF NOT private.is_platform_admin() AND NOT private.level_unlocked(v_uid, p_topic_key, p_tier) THEN
    RAISE EXCEPTION 'This level is locked. Pass the previous level first.' USING errcode = 'P0001';
  END IF;

  SELECT count(*), count(*) FILTER (WHERE q.tier = p_tier)
    INTO v_available, v_tier_count
  FROM public.question_bank q
  JOIN public.lessons l ON l.concept_key = q.concept_key
  JOIN public.curriculum_units u ON u.id = l.unit_id
  WHERE u.topic_key = p_topic_key
    AND u.is_published = true
    AND q.is_active = true
    AND q.review_status = 'teacher_approved';

  IF v_available < 10 OR v_tier_count < 3 THEN
    RAISE EXCEPTION 'This topic is not assessment-ready: it requires 10 reviewed questions overall and at least 3 reviewed questions at this level.' USING errcode = 'P0002';
  END IF;

  SELECT a.id INTO v_attempt
  FROM public.level_attempts a
  WHERE a.learner_id = v_uid
    AND a.topic_key = p_topic_key
    AND a.tier = p_tier
    AND a.status = 'in_progress'
    AND a.started_at > now() - interval '12 hours'
  ORDER BY a.started_at DESC LIMIT 1;
  IF v_attempt IS NOT NULL THEN
    RETURN private.attempt_payload(v_attempt);
  END IF;

  SELECT array_agg(s.id ORDER BY s.seq, s.rk) INTO v_ids
  FROM (
    SELECT q.id, q.seq, random() AS rk
    FROM public.question_bank q
    JOIN public.lessons l ON l.concept_key = q.concept_key
    JOIN public.curriculum_units u ON u.id = l.unit_id
    WHERE u.topic_key = p_topic_key
      AND u.is_published = true
      AND q.is_active = true
      AND q.review_status = 'teacher_approved'
      AND q.tier = p_tier
    ORDER BY q.seq, random()
    LIMIT 10
  ) s;

  IF COALESCE(cardinality(v_ids), 0) < 3 THEN
    RAISE EXCEPTION 'This level has fewer than three reviewed questions.' USING errcode = 'P0002';
  END IF;

  FOREACH v_id IN ARRAY v_ids LOOP
    SELECT jsonb_agg(g.n ORDER BY g.r) INTO v_perm
    FROM (SELECT n, random() AS r FROM generate_series(0, 3) n) g;
    v_orders := v_orders || jsonb_build_object(v_id::text, v_perm);
  END LOOP;

  INSERT INTO public.level_attempts (learner_id, topic_key, tier, question_ids, option_orders, total)
  VALUES (v_uid, p_topic_key, p_tier, v_ids, v_orders, cardinality(v_ids))
  RETURNING id INTO v_attempt;

  RETURN private.attempt_payload(v_attempt);
END
$function$;

REVOKE ALL ON FUNCTION public.start_level_attempt(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_level_attempt(text, text) TO authenticated, service_role;
