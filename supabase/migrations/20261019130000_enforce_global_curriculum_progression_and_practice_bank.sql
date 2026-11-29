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
      and current_lesson.grade = 7
      and current_lesson.subject_id = 'mathematics'
      and current_unit.grade = 7
      and current_unit.subject_id = 'mathematics'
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
            and previous_lesson.grade = 7
            and previous_lesson.subject_id = 'mathematics'
            and previous_unit.grade = 7
            and previous_unit.subject_id = 'mathematics'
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
              select 1
              from public.subtopic_progress progress
              where progress.learner_id = p_uid
                and progress.concept_key = previous_lesson.concept_key
                and progress.passed = true
            )
        )
      )
  );
$function$;

create or replace function public.get_subtopic_practice_questions(p_concept_key text)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_uid uuid := (select auth.uid());
  v_questions jsonb;
begin
  if v_uid is null then
    raise exception 'Sign in to practise questions.' using errcode = '28000';
  end if;

  if not private.subtopic_is_unlocked(v_uid, p_concept_key) then
    raise exception 'This subtopic is locked. Pass the previous assessment with a score above 70%% first.' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', selected.id,
        'stem', selected.stem,
        'options', selected.options,
        'correct_index', selected.correct_index,
        'explanation', selected.explanation
      )
    ),
    '[]'::jsonb
  )
  into v_questions
  from (
    select q.id, q.stem, q.options, q.correct_index, q.explanation
    from public.question_bank q
    join public.lessons l on l.concept_key = q.concept_key
    join public.curriculum_units u on u.id = l.unit_id
    join public.curriculum_sources src on src.source_key = u.source_key
    where q.concept_key = p_concept_key
      and q.is_active = true
      and q.review_status = 'teacher_approved'
      and length(trim(q.stem)) > 0
      and length(trim(q.explanation)) > 0
      and jsonb_typeof(q.options) = 'array'
      and jsonb_array_length(q.options) = 4
      and q.correct_index between 0 and 3
      and (select count(distinct opt) from jsonb_array_elements_text(q.options) as opt) = 4
      and l.grade = 7 and l.subject_id = 'mathematics'
      and u.grade = 7 and u.subject_id = 'mathematics'
      and u.is_published = true
      and src.approval_status = 'approved'
    order by random()
    limit 10
  ) selected;

  return v_questions;
end;
$function$;

revoke all on function public.get_subtopic_practice_questions(text) from public;
revoke all on function public.get_subtopic_practice_questions(text) from anon;
grant execute on function public.get_subtopic_practice_questions(text) to authenticated;
