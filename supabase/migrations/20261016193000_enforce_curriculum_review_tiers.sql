-- Keep source sync publication rules aligned with the API review gate.
-- An approved source cannot make a topic visible unless every concept has 10 valid
-- approved questions and at least 3 approved active questions in each difficulty tier.
DO $migration$
DECLARE
  v_definition text;
  v_updated text;
BEGIN
  v_definition := pg_get_functiondef('public.sync_curriculum_from_sources(text)'::regprocedure);
  v_updated := replace(
    v_definition,
    E'          ) < 10\n        );',
    E'          ) < 10\n'
    || '            OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key = c ->> ''id'' AND q.is_active = true AND q.review_status = ''teacher_approved'' AND q.tier = ''easy'') < 3' || E'\n'
    || '            OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key = c ->> ''id'' AND q.is_active = true AND q.review_status = ''teacher_approved'' AND q.tier = ''medium'') < 3' || E'\n'
    || '            OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key = c ->> ''id'' AND q.is_active = true AND q.review_status = ''teacher_approved'' AND q.tier = ''hard'') < 3' || E'\n'
    || '        );'
  );
  IF v_updated = v_definition THEN
    RAISE EXCEPTION 'Could not find the expected source-sync publication gate; no change was applied.';
  END IF;
  EXECUTE v_updated;
END
$migration$;

-- The ingest-curriculum Edge Function calls this RPC using the authenticated user's JWT.
-- The function itself verifies private.is_super_admin(), so preserve that role-checked path.
GRANT EXECUTE ON FUNCTION public.sync_curriculum_from_sources(text) TO authenticated;
