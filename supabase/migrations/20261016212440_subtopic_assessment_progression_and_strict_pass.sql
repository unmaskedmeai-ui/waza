-- Subtopic assessment progression: one question at a time, server-scored, and strict >70% pass rule.


create table if not exists public.subtopic_assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles(id) on delete cascade,
  concept_key text not null,
  question_ids uuid[] not null,
  option_orders jsonb not null default '{}'::jsonb,
  answers jsonb,
  score integer,
  total integer not null,
  percent numeric(5,2),
  passed boolean,
  status text not null default 'in_progress' check (status in ('in_progress','submitted')),
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index if not exists subtopic_attempts_learner_concept_started_idx
  on public.subtopic_assessment_attempts(learner_id,concept_key,started_at desc);
alter table public.subtopic_assessment_attempts enable row level security;

create table if not exists public.subtopic_progress (
  learner_id uuid not null references public.profiles(id) on delete cascade,
  concept_key text not null,
  best_percent numeric(5,2) not null default 0,
  attempts integer not null default 0,
  passed boolean not null default false,
  passed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (learner_id,concept_key)
);
alter table public.subtopic_progress enable row level security;


CREATE OR REPLACE FUNCTION private.subtopic_is_unlocked(p_uid uuid, p_concept_key text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.lessons current_lesson
    join public.curriculum_units current_unit on current_unit.id = current_lesson.unit_id
    join public.curriculum_sources current_source on current_source.source_key = current_unit.source_key
    where current_lesson.concept_key = p_concept_key
      and current_lesson.grade = 7 and current_lesson.subject_id = 'mathematics'
      and current_unit.grade = 7 and current_unit.subject_id = 'mathematics'
      and current_unit.is_published = true and current_source.approval_status = 'approved'
      and (private.is_platform_admin() or not exists (
        select 1 from public.lessons previous_lesson
        join public.curriculum_units previous_unit on previous_unit.id = previous_lesson.unit_id
        join public.curriculum_sources previous_source on previous_source.source_key = previous_unit.source_key
        where previous_unit.strand_id = current_unit.strand_id
          and previous_unit.grade = 7 and previous_unit.subject_id = 'mathematics'
          and previous_unit.is_published = true and previous_source.approval_status = 'approved'
          and previous_lesson.concept_key is not null
          and (coalesce(previous_unit.topic_order,0) < coalesce(current_unit.topic_order,0)
            or (coalesce(previous_unit.topic_order,0) = coalesce(current_unit.topic_order,0)
              and coalesce(previous_lesson.subtopic_order,0) < coalesce(current_lesson.subtopic_order,0)))
          and not exists (select 1 from public.subtopic_progress sp
            where sp.learner_id = p_uid and sp.concept_key = previous_lesson.concept_key and sp.passed = true)
      ))
  );
$function$
;

CREATE OR REPLACE FUNCTION public.get_subtopic_lesson(p_concept_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid := (select auth.uid()); v_lesson jsonb;
begin
  if v_uid is null then raise exception 'Sign in to view lessons.' using errcode = '28000'; end if;
  if not private.subtopic_is_unlocked(v_uid,p_concept_key) then
    raise exception 'This lesson is locked. Pass the previous subtopic assessment with a score above 70%% first.' using errcode = '42501';
  end if;
  select jsonb_build_object('id',l.id,'unit_id',l.unit_id,'concept_id',l.concept_id,'concept_key',l.concept_key,
    'title',l.title,'subject_id',l.subject_id,'grade',l.grade,'summary',l.summary,
    'worked_examples',l.worked_examples,'practice_problems',l.practice_problems,'hints',l.hints,
    'whiteboard_diagrams',l.whiteboard_diagrams,'subtopic_order',l.subtopic_order) into v_lesson
  from public.lessons l join public.curriculum_units u on u.id=l.unit_id
  join public.curriculum_sources src on src.source_key=u.source_key
  where l.concept_key=p_concept_key and l.grade=7 and l.subject_id='mathematics'
    and u.grade=7 and u.subject_id='mathematics' and u.is_published=true and src.approval_status='approved'
  limit 1;
  if v_lesson is null then raise exception 'This Grade 7 Mathematics lesson is not published and approved.' using errcode = 'P0002'; end if;
  return v_lesson;
end;
$function$
;

CREATE OR REPLACE FUNCTION private.subtopic_attempt_payload(p_attempt_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.subtopic_assessment_attempts%rowtype; v_questions jsonb := '[]'::jsonb; q record; v_options jsonb;
begin
  select * into a from public.subtopic_assessment_attempts where id=p_attempt_id;
  if not found or a.learner_id <> (select auth.uid()) then raise exception 'Assessment attempt not found.' using errcode='P0002'; end if;
  for q in select b.id,b.seq,b.tier,b.stem from unnest(a.question_ids) with ordinality ids(qid,ord)
    join public.question_bank b on b.id=ids.qid order by ids.ord
  loop
    select jsonb_agg(jsonb_build_object('k',o.ord-1,'text',qb.options ->> (o.original_index::int)) order by o.ord)
      into v_options
    from jsonb_array_elements_text(a.option_orders -> q.id::text) with ordinality o(original_index,ord)
    cross join lateral (select b.options from public.question_bank b where b.id=q.id) qb;
    v_questions := v_questions || jsonb_build_array(jsonb_build_object('id',q.id,'seq',q.seq,'tier',q.tier,'stem',q.stem,'options',coalesce(v_options,'[]'::jsonb)));
  end loop;
  return jsonb_build_object('attempt_id',a.id,'kind','subtopic','concept_key',a.concept_key,'total',a.total,'questions',v_questions);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.start_subtopic_assessment(p_concept_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid := (select auth.uid()); v_ids uuid[]; v_orders jsonb := '{}'::jsonb;
  v_id uuid; v_attempt uuid; v_count integer; v_perm jsonb;
begin
  if v_uid is null then raise exception 'Sign in to start an assessment.' using errcode='28000'; end if;
  if not exists(select 1 from public.profiles p where p.id=v_uid and p.is_active) then raise exception 'Your account is not active.' using errcode='42501'; end if;
  if not private.subtopic_is_unlocked(v_uid,p_concept_key) then
    raise exception 'This subtopic is locked. Pass the previous assessment with a score above 70%% first.' using errcode='42501';
  end if;
  select count(*) into v_count from public.question_bank q
    join public.lessons l on l.concept_key=q.concept_key join public.curriculum_units u on u.id=l.unit_id
    join public.curriculum_sources src on src.source_key=u.source_key
    where q.concept_key=p_concept_key and q.is_active=true and q.review_status='teacher_approved'
      and length(trim(q.stem))>0 and length(trim(q.explanation))>0
      and jsonb_typeof(q.options)='array' and jsonb_array_length(q.options)=4
      and q.correct_index between 0 and 3
      and (select count(distinct opt) from jsonb_array_elements_text(q.options) as opt)=4
      and l.grade=7 and l.subject_id='mathematics' and u.grade=7 and u.subject_id='mathematics'
      and u.is_published=true and src.approval_status='approved';
  if v_count<10 then raise exception 'This subtopic assessment is not ready: it requires at least 10 reviewed questions. Available: %.',v_count using errcode='P0002'; end if;
  select a.id into v_attempt from public.subtopic_assessment_attempts a
    where a.learner_id=v_uid and a.concept_key=p_concept_key and a.status='in_progress'
      and a.started_at>now()-interval '12 hours' order by a.started_at desc limit 1;
  if v_attempt is not null then return private.subtopic_attempt_payload(v_attempt); end if;
  select array_agg(sample.id order by sample.rk) into v_ids from (
    select q.id,random() as rk from public.question_bank q
    where q.concept_key=p_concept_key and q.is_active=true and q.review_status='teacher_approved'
      and length(trim(q.stem))>0 and length(trim(q.explanation))>0
      and jsonb_typeof(q.options)='array' and jsonb_array_length(q.options)=4
      and q.correct_index between 0 and 3
      and (select count(distinct opt) from jsonb_array_elements_text(q.options) as opt)=4
    order by random() limit 10
  ) sample;
  foreach v_id in array v_ids loop
    select jsonb_agg(g.n order by g.r) into v_perm from (select n,random() as r from generate_series(0,3) n) g;
    v_orders := v_orders || jsonb_build_object(v_id::text,v_perm);
  end loop;
  insert into public.subtopic_assessment_attempts(learner_id,concept_key,question_ids,option_orders,total)
    values(v_uid,p_concept_key,v_ids,v_orders,cardinality(v_ids)) returning id into v_attempt;
  return private.subtopic_attempt_payload(v_attempt);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.submit_subtopic_assessment(p_attempt_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid := (select auth.uid()); a public.subtopic_assessment_attempts%rowtype; q record;
  v_display integer; v_original integer; v_ok boolean; v_score integer:=0; v_pct numeric(5,2);
  v_pass boolean; v_results jsonb:='[]'::jsonb; v_next text;
begin
  if v_uid is null then raise exception 'Sign in to submit.' using errcode='28000'; end if;
  select * into a from public.subtopic_assessment_attempts where id=p_attempt_id and learner_id=v_uid for update;
  if not found then raise exception 'Assessment attempt not found.' using errcode='P0002'; end if;
  if a.status<>'in_progress' then raise exception 'This assessment was already submitted.' using errcode='P0001'; end if;
  if p_answers is null or jsonb_typeof(p_answers)<>'object' then raise exception 'Answers must be an object of question id to chosen option.' using errcode='22023'; end if;
  for q in select b.id,b.stem,b.options,b.correct_index,b.explanation,ids.ord
    from unnest(a.question_ids) with ordinality ids(qid,ord) join public.question_bank b on b.id=ids.qid order by ids.ord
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
  on conflict(learner_id,concept_key) do update set best_percent=greatest(public.subtopic_progress.best_percent,excluded.best_percent),
    attempts=public.subtopic_progress.attempts+1,passed=public.subtopic_progress.passed or excluded.passed,
    passed_at=coalesce(public.subtopic_progress.passed_at,excluded.passed_at),updated_at=now();
  select next_lesson.concept_key into v_next
  from public.lessons current_lesson join public.curriculum_units current_unit on current_unit.id=current_lesson.unit_id
  join public.lessons next_lesson on true join public.curriculum_units next_unit on next_unit.id=next_lesson.unit_id
  join public.curriculum_sources next_source on next_source.source_key=next_unit.source_key
  where current_lesson.concept_key=a.concept_key and next_unit.strand_id=current_unit.strand_id
    and next_unit.grade=7 and next_unit.subject_id='mathematics' and next_unit.is_published=true
    and next_source.approval_status='approved' and next_lesson.concept_key is not null
    and (coalesce(next_unit.topic_order,0)>coalesce(current_unit.topic_order,0)
      or (coalesce(next_unit.topic_order,0)=coalesce(current_unit.topic_order,0)
        and coalesce(next_lesson.subtopic_order,0)>coalesce(current_lesson.subtopic_order,0)))
  order by coalesce(next_unit.topic_order,0),coalesce(next_lesson.subtopic_order,0) limit 1;
  return jsonb_build_object('attempt_id',a.id,'concept_key',a.concept_key,'score',v_score,'total',a.total,
    'percent',v_pct,'passed',v_pass,'pass_percent',70,'next_concept_key',case when v_pass then v_next else null end,'results',v_results);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.get_curriculum_map()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid := (select auth.uid()); v_admin boolean := private.is_platform_admin();
begin
  if v_uid is null then raise exception 'Sign in to view the curriculum.' using errcode='28000'; end if;
  return coalesce((
    select jsonb_agg(s.strand order by s.so) from (
      select min(u.strand_order) as so,
        jsonb_build_object('strand_id',u.strand_id,'strand_title',min(u.strand_title),'strand_order',min(u.strand_order),
          'topics',jsonb_agg(jsonb_build_object(
            'topic_key',u.topic_key,'title',u.sub_strand_title,'order',u.topic_order,
            'unlocked',(v_admin or private.topic_unlocked(v_uid,u.topic_key)),
            'levels',jsonb_build_object('easy',private.level_status(v_uid,u.topic_key,'easy',v_admin),
              'medium',private.level_status(v_uid,u.topic_key,'medium',v_admin),
              'hard',private.level_status(v_uid,u.topic_key,'hard',v_admin)),
            'subtopics',(select coalesce(jsonb_agg(jsonb_build_object(
              'concept_key',l.concept_key,'lesson_id',l.id,'title',l.title,'order',l.subtopic_order,
              'unlocked',(v_admin or private.subtopic_is_unlocked(v_uid,l.concept_key)),
              'passed',coalesce((select sp.passed from public.subtopic_progress sp where sp.learner_id=v_uid and sp.concept_key=l.concept_key),false),
              'best_percent',coalesce((select sp.best_percent from public.subtopic_progress sp where sp.learner_id=v_uid and sp.concept_key=l.concept_key),0)
            ) order by l.subtopic_order),'[]'::jsonb)
            from public.lessons l where l.unit_id=u.id and l.grade=7 and l.subject_id='mathematics' and l.concept_key is not null)
          ) order by u.topic_order)) as strand
      from public.curriculum_units u join public.curriculum_sources src on src.source_key=u.source_key
      where u.is_published=true and u.topic_key is not null and u.grade=7 and u.subject_id='mathematics' and src.approval_status='approved'
      group by u.strand_id
    ) s
  ),'[]'::jsonb);
end
$function$
;

CREATE OR REPLACE FUNCTION public.submit_level_attempt(p_attempt_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid:=(select auth.uid()); a public.level_attempts%rowtype; q record;
  v_score int:=0; v_pct numeric; v_pass boolean; v_results jsonb:='[]'::jsonb;
  v_chosen int; v_ok boolean; v_next jsonb:=null; v_next_tier text; v_strand text; v_order int; v_nt record;
begin
  if v_uid is null then raise exception 'Sign in to submit.' using errcode='28000'; end if;
  select * into a from public.level_attempts where id=p_attempt_id and learner_id=v_uid for update;
  if not found then raise exception 'Attempt not found.' using errcode='P0002'; end if;
  if a.status<>'in_progress' then raise exception 'This attempt was already submitted.' using errcode='P0001'; end if;
  if p_answers is null or jsonb_typeof(p_answers)<>'object' then raise exception 'Answers must be an object of question id to chosen option.' using errcode='22023'; end if;
  for q in select b.id,b.stem,b.options,b.correct_index,b.explanation,x.ord
    from unnest(a.question_ids) with ordinality x(qid,ord) join public.question_bank b on b.id=x.qid order by x.ord
  loop
    v_chosen:=case when jsonb_typeof(p_answers->(q.id::text))='number' and (p_answers->>(q.id::text))~'^[0-3]$' then (p_answers->>(q.id::text))::int end;
    v_ok:=v_chosen is not null and v_chosen=q.correct_index;
    if v_ok then v_score:=v_score+1; end if;
    v_results:=v_results||jsonb_build_object('id',q.id,'number',q.ord,'stem',q.stem,'is_correct',v_ok,
      'your_k',v_chosen,'your_text',case when v_chosen is not null then q.options->>v_chosen end,
      'correct_k',q.correct_index,'correct_text',q.options->>q.correct_index,'explanation',q.explanation);
  end loop;
  v_pct:=round(100.0*v_score/a.total,2); v_pass:=v_pct>70;
  update public.level_attempts set answers=p_answers,score=v_score,percent=v_pct,passed=v_pass,status='submitted',submitted_at=now() where id=a.id;
  insert into public.level_progress(learner_id,topic_key,tier,best_percent,attempts,passed,passed_at)
  values(v_uid,a.topic_key,a.tier,v_pct,1,v_pass,case when v_pass then now() end)
  on conflict(learner_id,topic_key,tier) do update set best_percent=greatest(public.level_progress.best_percent,excluded.best_percent),
    attempts=public.level_progress.attempts+1,passed=public.level_progress.passed or excluded.passed,
    passed_at=coalesce(public.level_progress.passed_at,excluded.passed_at);
  if v_pass then
    v_next_tier:=case a.tier when 'easy' then 'medium' when 'medium' then 'hard' else null end;
    if v_next_tier is not null then v_next:=jsonb_build_object('type','level','topic_key',a.topic_key,'tier',v_next_tier);
    else
      select u.strand_id,u.topic_order into v_strand,v_order from public.curriculum_units u where u.topic_key=a.topic_key limit 1;
      select u.topic_key,u.sub_strand_title into v_nt from public.curriculum_units u
        where u.strand_id=v_strand and u.is_published=true and u.topic_order>v_order order by u.topic_order limit 1;
      v_next:=case when v_nt.topic_key is not null then jsonb_build_object('type','topic','topic_key',v_nt.topic_key,'title',v_nt.sub_strand_title,'tier','easy') else jsonb_build_object('type','strand_complete') end;
    end if;
  end if;
  return jsonb_build_object('attempt_id',a.id,'topic_key',a.topic_key,'tier',a.tier,'score',v_score,'total',a.total,
    'percent',v_pct,'passed',v_pass,'pass_percent',70,'next',v_next,'results',v_results);
end
$function$
;

revoke all on function private.subtopic_is_unlocked(uuid,text) from public,anon,authenticated;
revoke all on function private.subtopic_attempt_payload(uuid) from public,anon,authenticated;
revoke all on function public.get_subtopic_lesson(text) from public,anon;
grant execute on function public.get_subtopic_lesson(text) to authenticated;
revoke all on function public.start_subtopic_assessment(text) from public,anon;
grant execute on function public.start_subtopic_assessment(text) to authenticated;
revoke all on function public.submit_subtopic_assessment(uuid,jsonb) from public,anon;
grant execute on function public.submit_subtopic_assessment(uuid,jsonb) to authenticated;
revoke all on function public.get_curriculum_map() from public,anon;
grant execute on function public.get_curriculum_map() to authenticated;
revoke all on function public.submit_level_attempt(uuid,jsonb) from public,anon;
grant execute on function public.submit_level_attempt(uuid,jsonb) to authenticated;
