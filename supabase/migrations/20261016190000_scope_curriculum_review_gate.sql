-- Grade 7 Mathematics curriculum release scope and assessment review gate.
-- Learner RPCs return only approved, published Grade 7 Mathematics content.
CREATE OR REPLACE FUNCTION public.get_curriculum_map()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_uid uuid := (SELECT auth.uid()); v_admin boolean := private.is_platform_admin();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in to view the curriculum.' USING errcode = '28000'; END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(s.strand ORDER BY s.so) FROM (
      SELECT min(u.strand_order) AS so,
        jsonb_build_object('strand_id',u.strand_id,'strand_title',min(u.strand_title),'strand_order',min(u.strand_order),
          'topics',jsonb_agg(jsonb_build_object(
            'topic_key',u.topic_key,'title',u.sub_strand_title,'order',u.topic_order,
            'unlocked',(v_admin OR private.topic_unlocked(v_uid,u.topic_key)),
            'levels',jsonb_build_object('easy',private.level_status(v_uid,u.topic_key,'easy',v_admin),
              'medium',private.level_status(v_uid,u.topic_key,'medium',v_admin),
              'hard',private.level_status(v_uid,u.topic_key,'hard',v_admin)),
            'subtopics',(SELECT COALESCE(jsonb_agg(jsonb_build_object('concept_key',l.concept_key,'lesson_id',l.id,'title',l.title,'order',l.subtopic_order) ORDER BY l.subtopic_order),'[]'::jsonb)
              FROM public.lessons l WHERE l.unit_id=u.id AND l.grade=7 AND l.subject_id='mathematics')
          ) ORDER BY u.topic_order)) AS strand
      FROM public.curriculum_units u
      JOIN public.curriculum_sources src ON src.source_key=u.source_key
      WHERE u.is_published=true AND u.topic_key IS NOT NULL AND u.grade=7 AND u.subject_id='mathematics'
        AND src.approval_status='approved'
      GROUP BY u.strand_id
    ) s
  ),'[]'::jsonb);
END
$function$;

CREATE OR REPLACE FUNCTION public.get_practice_set(p_concept_key text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in to practise.' USING errcode='28000'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.lessons l JOIN public.curriculum_units u ON u.id=l.unit_id
    JOIN public.curriculum_sources src ON src.source_key=u.source_key
    WHERE l.concept_key=p_concept_key AND l.grade=7 AND l.subject_id='mathematics'
      AND u.grade=7 AND u.subject_id='mathematics' AND u.is_published=true AND src.approval_status='approved'
  ) THEN RAISE EXCEPTION 'This Grade 7 Mathematics lesson is not available.' USING errcode='P0002'; END IF;
  RETURN COALESCE((
    SELECT jsonb_agg(jsonb_build_object('id',q.id,'seq',q.seq,'tier',q.tier,'stem',q.stem,
      'options',(SELECT jsonb_agg(jsonb_build_object('k',o.ord-1,'text',o.val) ORDER BY random())
        FROM jsonb_array_elements_text(q.options) WITH ORDINALITY o(val,ord))) ORDER BY q.seq)
    FROM public.question_bank q WHERE q.concept_key=p_concept_key AND q.is_active=true AND q.review_status='teacher_approved'
  ),'[]'::jsonb);
END
$function$;

CREATE OR REPLACE FUNCTION public.check_practice_answer(p_question_id uuid,p_k integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE q public.question_bank%rowtype;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in to practise.' USING errcode='28000'; END IF;
  SELECT qb.* INTO q FROM public.question_bank qb
    JOIN public.lessons l ON l.concept_key=qb.concept_key
    JOIN public.curriculum_units u ON u.id=l.unit_id
    JOIN public.curriculum_sources src ON src.source_key=u.source_key
    WHERE qb.id=p_question_id AND qb.is_active=true AND qb.review_status='teacher_approved'
      AND l.grade=7 AND l.subject_id='mathematics' AND u.grade=7 AND u.subject_id='mathematics'
      AND u.is_published=true AND src.approval_status='approved' LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'Reviewed practice question not found.' USING errcode='P0002'; END IF;
  RETURN jsonb_build_object('correct',p_k=q.correct_index,'correct_k',q.correct_index,
    'correct_text',q.options->>q.correct_index,'explanation',q.explanation);
END
$function$;

-- Keep assessment start restricted to approved Grade 7 Mathematics topics.
CREATE OR REPLACE FUNCTION public.start_level_attempt(p_topic_key text,p_tier text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_uid uuid := (SELECT auth.uid()); v_ids uuid[]; v_orders jsonb := '{}'::jsonb;
  v_id uuid; v_attempt uuid; v_perm jsonb; v_available int; v_tier_count int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Sign in to start an assessment.' USING errcode='28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=v_uid AND p.is_active) THEN
    RAISE EXCEPTION 'Your account is not active.' USING errcode='42501'; END IF;
  IF p_tier NOT IN ('easy','medium','hard') THEN RAISE EXCEPTION 'Unknown level.' USING errcode='22023'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.curriculum_units u JOIN public.curriculum_sources s ON s.source_key=u.source_key
    WHERE u.topic_key=p_topic_key AND u.grade=7 AND u.subject_id='mathematics' AND u.is_published=true AND s.approval_status='approved') THEN
    RAISE EXCEPTION 'This Grade 7 Mathematics topic is not published and approved.' USING errcode='42501'; END IF;
  IF NOT private.is_platform_admin() AND NOT private.level_unlocked(v_uid,p_topic_key,p_tier) THEN
    RAISE EXCEPTION 'This level is locked. Pass the previous level first.' USING errcode='P0001'; END IF;
  SELECT count(*),count(*) FILTER (WHERE q.tier=p_tier) INTO v_available,v_tier_count
    FROM public.question_bank q JOIN public.lessons l ON l.concept_key=q.concept_key
    JOIN public.curriculum_units u ON u.id=l.unit_id
    WHERE u.topic_key=p_topic_key AND u.grade=7 AND u.subject_id='mathematics' AND u.is_published=true
      AND q.is_active=true AND q.review_status='teacher_approved';
  IF v_available<10 OR v_tier_count<3 THEN
    RAISE EXCEPTION 'This topic is not assessment-ready: it requires 10 reviewed questions overall and at least 3 reviewed questions at this level.' USING errcode='P0002'; END IF;
  SELECT a.id INTO v_attempt FROM public.level_attempts a WHERE a.learner_id=v_uid AND a.topic_key=p_topic_key
    AND a.tier=p_tier AND a.status='in_progress' AND a.started_at>now()-interval '12 hours'
    ORDER BY a.started_at DESC LIMIT 1;
  IF v_attempt IS NOT NULL THEN RETURN private.attempt_payload(v_attempt); END IF;
  SELECT array_agg(s.id ORDER BY s.seq,s.rk) INTO v_ids FROM (
    SELECT q.id,q.seq,random() AS rk FROM public.question_bank q
      JOIN public.lessons l ON l.concept_key=q.concept_key JOIN public.curriculum_units u ON u.id=l.unit_id
      WHERE u.topic_key=p_topic_key AND u.grade=7 AND u.subject_id='mathematics' AND u.is_published=true
        AND q.is_active=true AND q.review_status='teacher_approved' AND q.tier=p_tier ORDER BY q.seq,random() LIMIT 10
  ) s;
  IF COALESCE(cardinality(v_ids),0)<3 THEN RAISE EXCEPTION 'This level has fewer than three reviewed questions.' USING errcode='P0002'; END IF;
  FOREACH v_id IN ARRAY v_ids LOOP
    SELECT jsonb_agg(g.n ORDER BY g.r) INTO v_perm FROM (SELECT n,random() AS r FROM generate_series(0,3) n) g;
    v_orders := v_orders || jsonb_build_object(v_id::text,v_perm);
  END LOOP;
  INSERT INTO public.level_attempts(learner_id,topic_key,tier,question_ids,option_orders,total)
    VALUES(v_uid,p_topic_key,p_tier,v_ids,v_orders,cardinality(v_ids)) RETURNING id INTO v_attempt;
  RETURN private.attempt_payload(v_attempt);
END
$function$;

-- A strand cannot be newly published unless every lesson has exactly 10 active,
-- teacher-approved questions and at least 3 approved questions in every tier.
CREATE OR REPLACE FUNCTION public.publish_strand(p_strand_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_status text; v_bad text[]; v_n int; v_topics int;
BEGIN
  IF NOT private.is_super_admin() THEN RAISE EXCEPTION 'Only an active Super Admin can publish.' USING errcode='42501'; END IF;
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
  SELECT array_agg(l.concept_key) INTO v_bad FROM public.lessons l JOIN public.curriculum_units u ON u.id=l.unit_id
    WHERE u.strand_id=p_strand_id AND u.grade=7 AND u.subject_id='mathematics' AND u.topic_key IS NOT NULL
      AND ((SELECT count(*) FROM public.question_bank q WHERE q.concept_key=l.concept_key AND q.is_active AND q.review_status='teacher_approved')<>10
        OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key=l.concept_key AND q.is_active AND q.review_status='teacher_approved' AND q.tier='easy')<3
        OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key=l.concept_key AND q.is_active AND q.review_status='teacher_approved' AND q.tier='medium')<3
        OR (SELECT count(*) FROM public.question_bank q WHERE q.concept_key=l.concept_key AND q.is_active AND q.review_status='teacher_approved' AND q.tier='hard')<3);
  IF v_bad IS NOT NULL THEN RAISE EXCEPTION 'Subtopics without 10 approved active questions and at least 3 per tier: %',array_to_string(v_bad,', ') USING errcode='P0001'; END IF;
  UPDATE public.curriculum_units SET is_published=true,updated_at=now()
    WHERE strand_id=p_strand_id AND grade=7 AND subject_id='mathematics' AND topic_key IS NOT NULL;
  GET DIAGNOSTICS v_n=ROW_COUNT;
  INSERT INTO public.audit_logs(actor_id,actor_name,actor_role,action,entity,metadata)
    SELECT p.id,p.full_name,p.role::text,'curriculum_publish','curriculum',jsonb_build_object('strand',p_strand_id,'topics',v_n)
    FROM public.profiles p WHERE p.id=(SELECT auth.uid());
  RETURN jsonb_build_object('success',true,'strand',p_strand_id,'topics_published',v_n);
END
$function$;

CREATE OR REPLACE FUNCTION public.unpublish_strand(p_strand_id text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE v_n int;
BEGIN
  IF NOT private.is_super_admin() THEN RAISE EXCEPTION 'Only an active Super Admin can unpublish.' USING errcode='42501'; END IF;
  UPDATE public.curriculum_units SET is_published=false,updated_at=now()
    WHERE strand_id=p_strand_id AND grade=7 AND subject_id='mathematics' AND topic_key IS NOT NULL;
  GET DIAGNOSTICS v_n=ROW_COUNT;
  RETURN jsonb_build_object('success',true,'strand',p_strand_id,'topics_unpublished',v_n);
END
$function$;

-- Privileged curriculum mutation functions are invoked by the authenticated Edge Function
-- using service_role after it validates the caller's Super Admin role.
REVOKE EXECUTE ON FUNCTION public.load_lesson_supplements(text) FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.load_question_batch(text) FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_curriculum_from_sources(text) FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.publish_strand(text) FROM PUBLIC,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.unpublish_strand(text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.load_lesson_supplements(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.load_question_batch(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.sync_curriculum_from_sources(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.publish_strand(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.unpublish_strand(text) TO service_role;

REVOKE EXECUTE ON FUNCTION public.get_curriculum_map() FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.get_practice_set(text) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.check_practice_answer(uuid,integer) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.start_level_attempt(text,text) FROM PUBLIC,anon;
REVOKE EXECUTE ON FUNCTION public.submit_level_attempt(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_curriculum_map() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_practice_set(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_practice_answer(uuid,integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_level_attempt(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_level_attempt(uuid,jsonb) TO authenticated;
