-- Quarantine unresolved source records from lesson examples and source exercises.
-- Source/lesson publication remains independent from question-bank assessment readiness.
DO $migration$
DECLARE
  v_definition text;
  v_updated text;
BEGIN
  v_definition := pg_get_functiondef('public.sync_curriculum_from_sources(text)'::regprocedure);
  v_updated := replace(v_definition,
    $old$OR lower(f.flag) LIKE '%needs_review%'$old$,
    $new$OR lower(f.flag) LIKE '%needs_review%'
                      OR lower(f.flag) LIKE '%source_text_contradiction%'
                      OR lower(f.flag) LIKE '%weekday_assumption_missing%'
                      OR lower(f.flag) LIKE '%unit_conversion_error%'
                      OR lower(f.flag) LIKE '%mixed_length_negative%'
                      OR lower(f.flag) LIKE '%angle_name_vertex_mismatch%'
                      OR lower(f.flag) LIKE '%no_solution_found%'
                      OR lower(f.flag) LIKE '%contradictory_source_text%'
                      OR lower(f.flag) LIKE '%unresolved%'$new$);
  IF v_updated = v_definition THEN RAISE EXCEPTION 'Could not find source flag filters; no change was applied.'; END IF;
  v_definition := v_updated;
  v_updated := replace(v_definition,
    $old$AND COALESCE((item ->> 'needs_figure')::boolean, false) = false$old$,
    $new$AND COALESCE((item ->> 'needs_figure')::boolean, false) = false
                 AND COALESCE((item ->> 'needs_review')::boolean, false) = false
                 AND COALESCE(item ->> 'review_status', '') <> 'needs_source_clarification'$new$);
  IF v_updated = v_definition THEN RAISE EXCEPTION 'Could not find source-item review filters; no change was applied.'; END IF;
  EXECUTE v_updated;
END
$migration$;

-- Remove only unresolved source examples/exercises already materialized into lessons.
-- Other lesson content and teacher edits are left untouched.
WITH flagged_items AS (
  SELECT cs.source_key, c->>'id' AS concept_key, item->>'id' AS source_id
  FROM public.curriculum_sources cs
  CROSS JOIN LATERAL jsonb_array_elements(cs.content->'strand'->'topics') topic
  CROSS JOIN LATERAL jsonb_array_elements(topic->'concepts') c
  CROSS JOIN LATERAL jsonb_array_elements(COALESCE(c->'blocks','[]'::jsonb)) b
  CROSS JOIN LATERAL jsonb_array_elements(COALESCE(b->'items','[]'::jsonb)) item
  WHERE cs.grade=7 AND cs.subject_id='mathematics'
    AND b->>'type' IN ('examples','exercise','assessment','practice')
    AND (
      COALESCE(item->>'needs_review','false')='true'
      OR COALESCE(item->>'review_status','')='needs_source_clarification'
      OR COALESCE(item->>'needs_figure','false')='true'
      OR EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(COALESCE(item->'flags','[]'::jsonb)) f(flag)
        WHERE lower(f.flag) ~ '(source_arithmetic_inconsistency|missing_figure|insufficient_geometry|needs_source_clarification|source_text_contradiction|weekday_assumption_missing|unit_conversion_error|mixed_length_negative|angle_name_vertex_mismatch|no_solution_found|contradictory_source_text|unresolved|needs_review)'
      )
    )
)
UPDATE public.lessons l
SET worked_examples = COALESCE((
      SELECT jsonb_agg(e.ex ORDER BY e.ord)
      FROM jsonb_array_elements(COALESCE(l.worked_examples,'[]'::jsonb)) WITH ORDINALITY e(ex,ord)
      WHERE NOT EXISTS (
        SELECT 1 FROM flagged_items f
        WHERE f.source_key=l.source_key AND f.concept_key=l.concept_key AND f.source_id=e.ex->>'id'
      )
    ),'[]'::jsonb),
    practice_problems = COALESCE((
      SELECT jsonb_agg(p.item ORDER BY p.ord)
      FROM jsonb_array_elements(COALESCE(l.practice_problems,'[]'::jsonb)) WITH ORDINALITY p(item,ord)
      WHERE NOT EXISTS (
        SELECT 1 FROM flagged_items f
        WHERE f.source_key=l.source_key AND f.concept_key=l.concept_key AND f.source_id=p.item->>'source_id'
      )
    ),'[]'::jsonb),
    updated_at=now()
WHERE EXISTS (
  SELECT 1 FROM flagged_items f
  WHERE f.source_key=l.source_key AND f.concept_key=l.concept_key
    AND (
      EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(l.worked_examples,'[]'::jsonb)) e WHERE e->>'id'=f.source_id)
      OR EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(l.practice_problems,'[]'::jsonb)) p WHERE p->>'source_id'=f.source_id)
    )
);
