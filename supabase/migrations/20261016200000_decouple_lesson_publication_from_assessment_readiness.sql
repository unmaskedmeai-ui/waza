-- Separate source/lesson publication from assessment question-bank readiness.
-- Safe, reviewed lesson content remains available even while its MCQ bank is under review.
DO $migration$
DECLARE
  v_definition text;
  v_updated text;
BEGIN
  v_definition := pg_get_functiondef('public.sync_curriculum_from_sources(text)'::regprocedure);
  v_updated := replace(v_definition,
$old$      v_publish_topic := src.approval_status = 'approved'
        AND jsonb_typeof(topic -> 'concepts') = 'array'
        AND jsonb_array_length(topic -> 'concepts') > 0
        AND NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(topic -> 'concepts') c
          WHERE (
            SELECT count(*)
            FROM public.question_bank q
            WHERE q.concept_key = c ->> 'id'
              AND q.is_active = true
              AND q.review_status = 'teacher_approved'
              AND length(trim(q.stem)) > 0
              AND length(trim(q.explanation)) > 0
              AND jsonb_typeof(q.options) = 'array'
              AND jsonb_array_length(q.options) = 4
              AND q.correct_index BETWEEN 0 AND 3
              AND (SELECT count(DISTINCT opt) FROM jsonb_array_elements_text(q.options) AS opt) = 4
          ) < 10
            OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key = c ->> 'id' AND q.is_active = true AND q.review_status = 'teacher_approved' AND q.tier = 'easy') < 3
            OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key = c ->> 'id' AND q.is_active = true AND q.review_status = 'teacher_approved' AND q.tier = 'medium') < 3
            OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key = c ->> 'id' AND q.is_active = true AND q.review_status = 'teacher_approved' AND q.tier = 'hard') < 3
        );$old$,
$new$      v_publish_topic := src.approval_status = 'approved'
        AND jsonb_typeof(topic -> 'concepts') = 'array'
        AND jsonb_array_length(topic -> 'concepts') > 0
        AND NOT EXISTS (
          SELECT 1
          FROM jsonb_array_elements(topic -> 'concepts') c
          WHERE jsonb_typeof(c -> 'blocks') IS DISTINCT FROM 'array'
             OR jsonb_array_length(COALESCE(c -> 'blocks', '[]'::jsonb)) = 0
        );$new$);
  IF v_updated = v_definition THEN
    RAISE EXCEPTION 'Could not find the current sync publication gate; no change was applied.';
  END IF;
  EXECUTE v_updated;
END
$migration$;

-- The legacy strand publisher follows the same lesson-only publication rule.
CREATE OR REPLACE FUNCTION public.publish_strand(p_strand_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_status text; v_bad text[]; v_n int; v_topics int;
BEGIN
  IF NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Only an active Super Admin can publish.' USING errcode='42501';
  END IF;
  SELECT cs.approval_status INTO v_status FROM public.curriculum_sources cs
    WHERE cs.strand_id=p_strand_id AND cs.subject_id='mathematics' AND cs.grade=7;
  IF v_status IS NULL THEN RAISE EXCEPTION 'No Grade 7 Mathematics source found for strand %.',p_strand_id USING errcode='P0002'; END IF;
  IF v_status<>'approved' THEN RAISE EXCEPTION 'Source for % is not approved. Review the source before publishing.',p_strand_id USING errcode='P0001'; END IF;
  SELECT count(*) INTO v_topics FROM public.curriculum_units u
    WHERE u.strand_id=p_strand_id AND u.grade=7 AND u.subject_id='mathematics' AND u.topic_key IS NOT NULL;
  IF v_topics=0 THEN RAISE EXCEPTION 'No Grade 7 Mathematics topics exist for strand %.',p_strand_id USING errcode='P0002'; END IF;
  SELECT array_agg(u.topic_key) INTO v_bad FROM public.curriculum_units u
    WHERE u.strand_id=p_strand_id AND u.grade=7 AND u.subject_id='mathematics' AND u.topic_key IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.lessons l WHERE l.unit_id=u.id AND l.concept_key IS NOT NULL);
  IF v_bad IS NOT NULL THEN RAISE EXCEPTION 'Topics without lessons: %',array_to_string(v_bad,', ') USING errcode='P0001'; END IF;
  UPDATE public.curriculum_units SET is_published=true,updated_at=now()
    WHERE strand_id=p_strand_id AND grade=7 AND subject_id='mathematics' AND topic_key IS NOT NULL;
  GET DIAGNOSTICS v_n=ROW_COUNT;
  INSERT INTO public.audit_logs(actor_id,actor_name,actor_role,action,entity,metadata)
    SELECT p.id,p.full_name,p.role::text,'curriculum_publish','curriculum',jsonb_build_object('strand',p_strand_id,'topics',v_n)
    FROM public.profiles p WHERE p.id=(SELECT auth.uid());
  RETURN jsonb_build_object('success',true,'strand',p_strand_id,'topics_published',v_n);
END
$function$;
