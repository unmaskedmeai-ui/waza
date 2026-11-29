CREATE OR REPLACE FUNCTION public.sync_curriculum_from_sources(p_source_key text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  ns constant uuid := 'b3a8f0d2-6c1e-4f7a-9d55-2e8c4a1b7f30';
  src record; topic jsonb; concept jsonb; blk jsonb; item jsonb; card jsonb;
  v_unit_id uuid; v_units int := 0; v_lessons int := 0; v_examples int := 0;
  v_practice_count int := 0; v_sources int := 0; v_strand_order int;
  v_lines text[]; v_cards jsonb; v_practice jsonb; v_figs jsonb; v_hints text[];
  v_answer text; v_question text; v_publish_topic boolean;
BEGIN
  IF NOT private.is_super_admin() THEN
    RAISE EXCEPTION 'Only an active Super Admin can sync curriculum sources.' USING errcode = '42501';
  END IF;

  UPDATE public.curriculum_units SET is_published = false, updated_at = now()
  WHERE topic_key IS NULL AND is_published = true;

  FOR src IN
    SELECT * FROM public.curriculum_sources cs
    WHERE (p_source_key IS NULL OR cs.source_key = p_source_key)
      AND jsonb_typeof(cs.content -> 'strand' -> 'topics') = 'array'
    ORDER BY cs.source_key
  LOOP
    v_sources := v_sources + 1;
    v_strand_order := CASE src.strand_id WHEN 'numbers' THEN 1 WHEN 'algebra' THEN 2 WHEN 'measurement' THEN 3 WHEN 'geometry' THEN 4 ELSE 9 END;
    FOR topic IN SELECT * FROM jsonb_array_elements(src.content -> 'strand' -> 'topics')
    LOOP
      -- Publication is derived from reviewed source + a complete, reviewed MCQ bank for
      -- every concept in the unit. Approval of the source alone never publishes a unit.
      v_publish_topic := src.approval_status = 'approved'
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
        );

      v_unit_id := extensions.uuid_generate_v5(ns, 'topic:' || (topic ->> 'id'));
      INSERT INTO public.curriculum_units
        (id, subject_id, grade, strand_title, sub_strand_title, learning_outcomes, is_published, split_units_count,
         topic_key, strand_id, strand_order, topic_order, source_key, updated_at)
      VALUES
        (v_unit_id, src.subject_id, src.grade, initcap(src.strand_id), topic ->> 'title',
         (SELECT coalesce(array_agg(c ->> 'title' ORDER BY (c ->> 'order')::int), '{}'::text[]) FROM jsonb_array_elements(topic -> 'concepts') c),
         v_publish_topic, jsonb_array_length(topic -> 'concepts'),
         topic ->> 'id', src.strand_id, v_strand_order, (topic ->> 'order')::int, src.source_key, now())
      ON CONFLICT (id) DO UPDATE SET
        subject_id = EXCLUDED.subject_id, grade = EXCLUDED.grade, sub_strand_title = EXCLUDED.sub_strand_title,
        strand_title = EXCLUDED.strand_title, learning_outcomes = EXCLUDED.learning_outcomes,
        is_published = EXCLUDED.is_published, split_units_count = EXCLUDED.split_units_count,
        topic_key = EXCLUDED.topic_key, strand_id = EXCLUDED.strand_id, strand_order = EXCLUDED.strand_order,
        topic_order = EXCLUDED.topic_order, source_key = EXCLUDED.source_key, updated_at = now();
      v_units := v_units + 1;

      FOR concept IN SELECT * FROM jsonb_array_elements(topic -> 'concepts')
      LOOP
        v_lines := '{}'; v_cards := '[]'::jsonb; v_practice := '[]'::jsonb;
        FOR blk IN SELECT * FROM jsonb_array_elements(COALESCE(concept -> 'blocks', '[]'::jsonb))
        LOOP
          IF blk ->> 'type' = 'explanation' THEN
            v_lines := v_lines || private.json_lines(coalesce(blk -> 'paragraphs', blk -> 'content'));
          ELSIF blk ->> 'type' = 'examples' AND jsonb_typeof(blk -> 'items') = 'array' THEN
            FOR item IN SELECT * FROM jsonb_array_elements(blk -> 'items')
            LOOP
              IF COALESCE((item ->> 'needs_figure')::boolean, false) = false
                 AND NOT EXISTS (
                   SELECT 1 FROM jsonb_array_elements_text(COALESCE(item -> 'flags', '[]'::jsonb)) f(flag)
                   WHERE lower(f.flag) LIKE '%source_arithmetic_inconsistency%'
                      OR lower(f.flag) LIKE '%missing_figure%'
                      OR lower(f.flag) LIKE '%insufficient_geometry%'
                      OR lower(f.flag) LIKE '%needs_source_clarification%'
                      OR lower(f.flag) LIKE '%needs_review%'
                 ) THEN
                card := private.example_card(item);
                IF card IS NOT NULL THEN v_cards := v_cards || jsonb_build_array(card); v_examples := v_examples + 1; END IF;
              END IF;
            END LOOP;
          ELSIF blk ->> 'type' IN ('exercise', 'assessment', 'practice') AND jsonb_typeof(blk -> 'items') = 'array' THEN
            FOR item IN SELECT * FROM jsonb_array_elements(blk -> 'items')
            LOOP
              v_question := NULLIF(BTRIM(COALESCE(item ->> 'stem', item ->> 'question', item ->> 'prompt')), '');
              v_answer := NULLIF(BTRIM(COALESCE(item ->> 'answer', item ->> 'correct_answer', item ->> 'solution')), '');
              IF v_question IS NOT NULL AND v_answer IS NOT NULL
                 AND COALESCE((item ->> 'needs_figure')::boolean, false) = false
                 AND NOT EXISTS (
                   SELECT 1 FROM jsonb_array_elements_text(COALESCE(item -> 'flags', '[]'::jsonb)) f(flag)
                   WHERE lower(f.flag) LIKE '%source_arithmetic_inconsistency%'
                      OR lower(f.flag) LIKE '%missing_figure%'
                      OR lower(f.flag) LIKE '%insufficient_geometry%'
                      OR lower(f.flag) LIKE '%needs_source_clarification%'
                      OR lower(f.flag) LIKE '%needs_review%'
                 ) THEN
                v_practice := v_practice || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
                  'source_id', item ->> 'id', 'question', v_question, 'answer', v_answer,
                  'steps', COALESCE(item -> 'solution_steps', item -> 'steps'),
                  'source_block', blk ->> 'type', 'review_status', 'source_answered'
                )));
                v_practice_count := v_practice_count + 1;
              END IF;
            END LOOP;
          END IF;
        END LOOP;

        v_figs := COALESCE(jsonb_path_query_array(concept, '$.blocks[*].figures[*]'), '[]'::jsonb)
               || COALESCE(jsonb_path_query_array(concept, '$.blocks[*].items[*].figures[*]'), '[]'::jsonb);
        v_hints := COALESCE((SELECT array_agg(l) FROM (SELECT l FROM unnest(v_lines) l WHERE length(l) BETWEEN 20 AND 180 LIMIT 3) h), '{}'::text[]);
        INSERT INTO public.lessons
          (id, unit_id, concept_id, concept_key, title, subject_id, grade, summary, worked_examples, practice_problems,
           hints, whiteboard_diagrams, subtopic_order, source_key, updated_at)
        VALUES
          (extensions.uuid_generate_v5(ns, 'concept:' || (concept ->> 'id')), v_unit_id, concept ->> 'id', concept ->> 'id',
           concept ->> 'title', src.subject_id, src.grade, left(array_to_string(v_lines, E'\n\n'), 6000), v_cards, v_practice,
           v_hints, v_figs, (concept ->> 'order')::int, src.source_key, now())
        ON CONFLICT (id) DO UPDATE SET
          unit_id = EXCLUDED.unit_id, concept_id = EXCLUDED.concept_id, concept_key = EXCLUDED.concept_key,
          title = EXCLUDED.title, subject_id = EXCLUDED.subject_id, grade = EXCLUDED.grade, summary = EXCLUDED.summary,
          worked_examples = EXCLUDED.worked_examples, practice_problems = EXCLUDED.practice_problems,
          hints = EXCLUDED.hints, whiteboard_diagrams = EXCLUDED.whiteboard_diagrams,
          subtopic_order = EXCLUDED.subtopic_order, source_key = EXCLUDED.source_key, updated_at = now();
        v_lessons := v_lessons + 1;
      END LOOP;
    END LOOP;
  END LOOP;

  INSERT INTO public.audit_logs (actor_id, actor_name, actor_role, action, entity, metadata)
  SELECT p.id, p.full_name, p.role::text, 'curriculum_sync', 'curriculum',
         jsonb_build_object('sources', v_sources, 'units', v_units, 'lessons', v_lessons,
                            'worked_examples', v_examples, 'practice_items', v_practice_count)
  FROM public.profiles p WHERE p.id = (SELECT auth.uid());
  RETURN jsonb_build_object('success', true, 'sources', v_sources, 'units', v_units, 'lessons', v_lessons,
                            'worked_examples', v_examples, 'practice_items', v_practice_count);
END
$function$;

REVOKE ALL ON FUNCTION public.sync_curriculum_from_sources(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_curriculum_from_sources(text) TO authenticated, service_role;

-- Reconcile existing publication flags using the same publish gate.
UPDATE public.curriculum_units u
SET is_published = (
  u.topic_key IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM public.curriculum_sources s
    WHERE s.source_key = u.source_key AND s.approval_status = 'approved'
  )
  AND EXISTS (
    SELECT 1 FROM public.lessons l WHERE l.unit_id = u.id
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.lessons l
    WHERE l.unit_id = u.id
      AND (SELECT count(*) FROM public.question_bank q
           WHERE q.concept_key = l.concept_key AND q.is_active
             AND q.review_status = 'teacher_approved'
             AND length(trim(q.stem)) > 0 AND length(trim(q.explanation)) > 0
             AND jsonb_typeof(q.options) = 'array' AND jsonb_array_length(q.options) = 4
             AND q.correct_index BETWEEN 0 AND 3
             AND (SELECT count(DISTINCT opt) FROM jsonb_array_elements_text(q.options) AS opt) = 4) < 10
  )
);
