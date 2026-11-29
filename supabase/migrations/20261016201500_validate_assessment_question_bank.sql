-- Require structurally valid reviewed questions in both practice and assessment RPCs.
-- Approval status alone is not sufficient if an item has malformed options or an invalid key.
DO $migration$
DECLARE
  v_definition text;
  v_updated text;
BEGIN
  v_definition := pg_get_functiondef('public.get_practice_set(text)'::regprocedure);
  v_updated := replace(v_definition,
    $old$AND q.is_active=true AND q.review_status='teacher_approved'$old$,
    $new$AND q.is_active=true AND q.review_status='teacher_approved'
      AND length(trim(q.stem)) > 0 AND length(trim(q.explanation)) > 0
      AND jsonb_typeof(q.options) = 'array' AND jsonb_array_length(q.options) = 4
      AND q.correct_index BETWEEN 0 AND 3
      AND (SELECT count(DISTINCT opt) FROM jsonb_array_elements_text(q.options) AS opt) = 4$new$);
  IF v_updated = v_definition THEN RAISE EXCEPTION 'Practice-set validation gate not found.'; END IF;
  EXECUTE v_updated;

  v_definition := pg_get_functiondef('public.check_practice_answer(uuid,integer)'::regprocedure);
  v_updated := replace(v_definition,
    $old$AND qb.review_status='teacher_approved'$old$,
    $new$AND qb.review_status='teacher_approved'
      AND length(trim(qb.stem)) > 0 AND length(trim(qb.explanation)) > 0
      AND jsonb_typeof(qb.options) = 'array' AND jsonb_array_length(qb.options) = 4
      AND qb.correct_index BETWEEN 0 AND 3
      AND (SELECT count(DISTINCT opt) FROM jsonb_array_elements_text(qb.options) AS opt) = 4$new$);
  IF v_updated = v_definition THEN RAISE EXCEPTION 'Practice-answer validation gate not found.'; END IF;
  EXECUTE v_updated;

  v_definition := pg_get_functiondef('public.start_level_attempt(text,text)'::regprocedure);
  v_updated := replace(v_definition,
    $old$AND q.is_active=true AND q.review_status='teacher_approved'$old$,
    $new$AND q.is_active=true AND q.review_status='teacher_approved'
      AND length(trim(q.stem)) > 0 AND length(trim(q.explanation)) > 0
      AND jsonb_typeof(q.options) = 'array' AND jsonb_array_length(q.options) = 4
      AND q.correct_index BETWEEN 0 AND 3
      AND (SELECT count(DISTINCT opt) FROM jsonb_array_elements_text(q.options) AS opt) = 4$new$);
  IF v_updated = v_definition THEN RAISE EXCEPTION 'Assessment question validation gate not found.'; END IF;
  EXECUTE v_updated;
END
$migration$;
