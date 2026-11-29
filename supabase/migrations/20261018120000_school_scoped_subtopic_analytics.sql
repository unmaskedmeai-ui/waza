-- Expose persisted subtopic progress to the learner and authorized school analytics views.
-- The same-school predicate prevents staff from reading another school's learner history.
alter table public.subtopic_progress enable row level security;
alter table public.subtopic_assessment_attempts enable row level security;

drop policy if exists "Learners and school staff read subtopic progress" on public.subtopic_progress;
create policy "Learners and school staff read subtopic progress"
on public.subtopic_progress
for select
to authenticated
using (
  learner_id = (select auth.uid())
  or (select private.is_platform_admin())
  or exists (
    select 1
    from public.profiles learner
    join public.profiles staff on staff.school_id = learner.school_id
    where learner.id = subtopic_progress.learner_id
      and staff.id = (select auth.uid())
      and staff.is_active = true
      and staff.role = any (array['teacher'::public.user_role, 'school_admin'::public.user_role, 'admin'::public.user_role])
  )
);

drop policy if exists "Learners and school staff read subtopic assessment attempts" on public.subtopic_assessment_attempts;
create policy "Learners and school staff read subtopic assessment attempts"
on public.subtopic_assessment_attempts
for select
to authenticated
using (
  learner_id = (select auth.uid())
  or (select private.is_platform_admin())
  or exists (
    select 1
    from public.profiles learner
    join public.profiles staff on staff.school_id = learner.school_id
    where learner.id = subtopic_assessment_attempts.learner_id
      and staff.id = (select auth.uid())
      and staff.is_active = true
      and staff.role = any (array['teacher'::public.user_role, 'school_admin'::public.user_role, 'admin'::public.user_role])
  )
);
