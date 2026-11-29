create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  learner_id uuid not null references public.profiles(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  score integer not null default 0 check (score >= 0),
  total_questions integer not null check (total_questions > 0),
  percentage numeric(5,2) not null default 0 check (percentage >= 0 and percentage <= 100),
  started_at timestamptz not null default now(),
  submitted_at timestamptz not null default now()
);
create index if not exists assessment_attempts_learner_submitted_idx on public.assessment_attempts (learner_id, submitted_at desc);
create index if not exists assessment_attempts_assessment_idx on public.assessment_attempts (assessment_id, submitted_at desc);
alter table public.assessment_attempts enable row level security;
grant select, insert on public.assessment_attempts to authenticated;
drop policy if exists "Learners read own assigned assessment attempts" on public.assessment_attempts;
create policy "Learners read own assigned assessment attempts"
on public.assessment_attempts for select to authenticated
using (learner_id = (select auth.uid()) or (select private.is_platform_admin()) or exists (
  select 1 from public.profiles learner join public.profiles staff on staff.school_id = learner.school_id
  where learner.id = assessment_attempts.learner_id and staff.id = (select auth.uid())
    and staff.is_active = true and staff.role = any (array['teacher'::public.user_role,'school_admin'::public.user_role,'admin'::public.user_role])
));
drop policy if exists "Learners submit assigned assessment attempts" on public.assessment_attempts;
create policy "Learners submit assigned assessment attempts"
on public.assessment_attempts for insert to authenticated
with check (
  learner_id = (select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'learner'::public.user_role and p.is_active = true
  )
  and exists (
    select 1 from public.assessment_assignments aa
    join public.assessments a on a.id = aa.assessment_id
    where aa.assessment_id = assessment_attempts.assessment_id
      and aa.learner_id = assessment_attempts.learner_id
      and a.is_active = true
  )
);