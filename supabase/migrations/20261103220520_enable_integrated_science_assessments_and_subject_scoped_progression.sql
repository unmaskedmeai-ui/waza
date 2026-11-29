create or replace function private.subtopic_is_unlocked(p_uid uuid, p_concept_key text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select exists (
    select 1
    from public.lessons current_lesson
    join public.curriculum_units current_unit on current_unit.id = current_lesson.unit_id
    join public.curriculum_sources current_source on current_source.source_key = current_unit.source_key
    where current_lesson.concept_key = p_concept_key
      and current_lesson.subject_id in ('mathematics', 'integrated-science', 'pretechnical')
      and current_unit.grade = current_lesson.grade
      and current_unit.subject_id = current_lesson.subject_id
      and current_unit.is_published = true
      and current_source.approval_status = 'approved'
      and (
        private.is_platform_admin()
        or not exists (
          select 1
          from public.lessons previous_lesson
          join public.curriculum_units previous_unit on previous_unit.id = previous_lesson.unit_id
          join public.curriculum_sources previous_source on previous_source.source_key = previous_unit.source_key
          where previous_lesson.concept_key is not null
            and previous_lesson.grade = current_lesson.grade
            and previous_lesson.subject_id = current_lesson.subject_id
            and previous_unit.grade = current_unit.grade
            and previous_unit.subject_id = current_unit.subject_id
            and previous_unit.is_published = true
            and previous_source.approval_status = 'approved'
            and (
              coalesce(previous_unit.strand_order, 999999) < coalesce(current_unit.strand_order, 999999)
              or (
                coalesce(previous_unit.strand_order, 999999) = coalesce(current_unit.strand_order, 999999)
                and coalesce(previous_unit.topic_order, 999999) < coalesce(current_unit.topic_order, 999999)
              )
              or (
                coalesce(previous_unit.strand_order, 999999) = coalesce(current_unit.strand_order, 999999)
                and coalesce(previous_unit.topic_order, 999999) = coalesce(current_unit.topic_order, 999999)
                and coalesce(previous_lesson.subtopic_order, 999999) < coalesce(current_lesson.subtopic_order, 999999)
              )
            )
            and not exists (
              select 1 from public.subtopic_progress progress
              where progress.learner_id = p_uid
                and progress.concept_key = previous_lesson.concept_key
                and progress.passed = true
            )
        )
      )
  );
$function$;

create or replace function public.start_subtopic_assessment(p_concept_key text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_ids uuid[];
  v_orders jsonb := '{}'::jsonb;
  v_id uuid;
  v_attempt uuid;
  v_count integer;
  v_perm jsonb;
  v_grade integer;
begin
  if v_uid is null then raise exception 'Sign in to start an assessment.' using errcode='28000'; end if;
  select p.grade into v_grade from public.profiles p where p.id=v_uid and p.is_active;
  if not found then raise exception 'Your account is not active.' using errcode='42501'; end if;
  if not private.subtopic_is_unlocked(v_uid,p_concept_key) then
    raise exception 'This subtopic is locked. Pass the previous assessment with a score above 70%% first.' using errcode='42501';
  end if;

  select count(*) into v_count
  from public.question_bank q
  join public.lessons l on l.concept_key=q.concept_key
  join public.curriculum_units u on u.id=l.unit_id
  join public.curriculum_sources src on src.source_key=u.source_key
  where q.concept_key=p_concept_key and q.is_active=true and q.review_status='teacher_approved'
    and length(trim(q.stem))>0 and length(trim(q.explanation))>0
    and jsonb_typeof(q.options)='array' and jsonb_array_length(q.options)=4
    and q.correct_index between 0 and 3
    and (select count(distinct opt) from jsonb_array_elements_text(q.options) as opt)=4
    and l.grade=v_grade and u.grade=v_grade and l.subject_id=u.subject_id
    and u.subject_id in ('mathematics','integrated-science','pretechnical')
    and u.is_published=true and src.approval_status='approved';

  if v_count<10 then
    raise exception 'This subtopic assessment is not ready: it requires at least 10 reviewed questions. Available: %.',v_count using errcode='P0002';
  end if;

  select a.id into v_attempt from public.subtopic_assessment_attempts a
  where a.learner_id=v_uid and a.concept_key=p_concept_key and a.status='in_progress'
    and a.started_at>now()-interval '12 hours'
  order by a.started_at desc limit 1;
  if v_attempt is not null then return private.subtopic_attempt_payload(v_attempt); end if;

  select array_agg(sample.id order by sample.rk) into v_ids
  from (
    select q.id,random() as rk
    from public.question_bank q
    join public.lessons l on l.concept_key=q.concept_key
    join public.curriculum_units u on u.id=l.unit_id
    join public.curriculum_sources src on src.source_key=u.source_key
    where q.concept_key=p_concept_key and q.is_active=true and q.review_status='teacher_approved'
      and length(trim(q.stem))>0 and length(trim(q.explanation))>0
      and jsonb_typeof(q.options)='array' and jsonb_array_length(q.options)=4
      and q.correct_index between 0 and 3
      and (select count(distinct opt) from jsonb_array_elements_text(q.options) as opt)=4
      and l.grade=v_grade and u.grade=v_grade and l.subject_id=u.subject_id
      and u.subject_id in ('mathematics','integrated-science','pretechnical')
      and u.is_published=true and src.approval_status='approved'
    order by random() limit 10
  ) sample;

  foreach v_id in array v_ids loop
    select jsonb_agg(g.n order by g.r) into v_perm
    from (select n,random() as r from generate_series(0,3) n) g;
    v_orders := v_orders || jsonb_build_object(v_id::text,v_perm);
  end loop;

  insert into public.subtopic_assessment_attempts(learner_id,concept_key,question_ids,option_orders,total)
  values(v_uid,p_concept_key,v_ids,v_orders,cardinality(v_ids))
  returning id into v_attempt;
  return private.subtopic_attempt_payload(v_attempt);
end;
$function$;

create or replace function public.submit_subtopic_assessment(p_attempt_id uuid, p_answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  a public.subtopic_assessment_attempts%rowtype;
  q record;
  v_display integer;
  v_original integer;
  v_ok boolean;
  v_score integer:=0;
  v_pct numeric(5,2);
  v_pass boolean;
  v_results jsonb:='[]'::jsonb;
  v_next text;
begin
  if v_uid is null then raise exception 'Sign in to submit.' using errcode='28000'; end if;
  select * into a from public.subtopic_assessment_attempts where id=p_attempt_id and learner_id=v_uid for update;
  if not found then raise exception 'Assessment attempt not found.' using errcode='P0002'; end if;
  if a.status<>'in_progress' then raise exception 'This assessment was already submitted.' using errcode='P0001'; end if;
  if p_answers is null or jsonb_typeof(p_answers)<>'object' then raise exception 'Answers must be an object of question id to chosen option.' using errcode='22023'; end if;

  for q in
    select b.id,b.stem,b.options,b.correct_index,b.explanation,ids.ord
    from unnest(a.question_ids) with ordinality ids(qid,ord)
    join public.question_bank b on b.id=ids.qid order by ids.ord
  loop
    if not (p_answers ? q.id::text) then raise exception 'Answer every question before submitting.' using errcode='22023'; end if;
    v_display:=case when jsonb_typeof(p_answers->(q.id::text))='number' and (p_answers->>(q.id::text))~'^[0-3]$' then (p_answers->>(q.id::text))::int end;
    if v_display is null then raise exception 'An answer is invalid.' using errcode='22023'; end if;
    v_original:=(a.option_orders->q.id::text->>v_display)::int;
    v_ok:=v_original=q.correct_index;
    if v_ok then v_score:=v_score+1; end if;
    v_results:=v_results||jsonb_build_array(jsonb_build_object('id',q.id,'number',q.ord,'stem',q.stem,'is_correct',v_ok,
      'your_text',q.options->v_original,'correct_text',q.options->q.correct_index,'explanation',q.explanation));
  end loop;

  v_pct:=round(100.0*v_score/a.total,2); v_pass:=v_pct>70;
  update public.subtopic_assessment_attempts set answers=p_answers,score=v_score,percent=v_pct,passed=v_pass,status='submitted',submitted_at=now() where id=a.id;
  insert into public.subtopic_progress(learner_id,concept_key,best_percent,attempts,passed,passed_at,updated_at)
  values(v_uid,a.concept_key,v_pct,1,v_pass,case when v_pass then now() end,now())
  on conflict(learner_id,concept_key) do update set
    best_percent=greatest(public.subtopic_progress.best_percent,excluded.best_percent),
    attempts=public.subtopic_progress.attempts+1,
    passed=public.subtopic_progress.passed or excluded.passed,
    passed_at=coalesce(public.subtopic_progress.passed_at,excluded.passed_at),updated_at=now();

  select next_lesson.concept_key into v_next
  from public.lessons current_lesson
  join public.curriculum_units current_unit on current_unit.id=current_lesson.unit_id
  join public.lessons next_lesson on true
  join public.curriculum_units next_unit on next_unit.id=next_lesson.unit_id
  join public.curriculum_sources next_source on next_source.source_key=next_unit.source_key
  where current_lesson.concept_key=a.concept_key and next_unit.strand_id=current_unit.strand_id
    and next_unit.grade=current_unit.grade and next_unit.subject_id=current_unit.subject_id
    and next_unit.is_published=true and next_source.approval_status='approved'
    and next_lesson.concept_key is not null
    and (coalesce(next_unit.topic_order,0)>coalesce(current_unit.topic_order,0)
      or (coalesce(next_unit.topic_order,0)=coalesce(current_unit.topic_order,0)
        and coalesce(next_lesson.subtopic_order,0)>coalesce(current_lesson.subtopic_order,0)))
  order by coalesce(next_unit.topic_order,0),coalesce(next_lesson.subtopic_order,0) limit 1;

  return jsonb_build_object('attempt_id',a.id,'concept_key',a.concept_key,'score',v_score,'total',a.total,
    'percent',v_pct,'passed',v_pass,'pass_percent',70,
    'next_concept_key',case when v_pass then v_next else null end,'results',v_results);
end;
$function$;
