-- Persist per-learner assessment assignment and allow school Admin accounts to manage
-- their own school's assessments and read its payment ledger.
create table if not exists public.assessment_assignments (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  learner_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  status text not null default 'assigned' check (status in ('assigned','started','submitted','cancelled')),
  unique (assessment_id, learner_id)
);
alter table public.assessment_assignments enable row level security;

drop policy if exists "Learners and their school staff read assessment assignments" on public.assessment_assignments;
create policy "Learners and their school staff read assessment assignments"
on public.assessment_assignments for select using (
  learner_id = (select auth.uid())
  or private.is_platform_admin()
  or exists (
    select 1 from public.profiles learner
    join public.profiles staff on staff.school_id = learner.school_id
    where learner.id = assessment_assignments.learner_id
      and staff.id = (select auth.uid()) and staff.is_active = true
      and staff.role in ('teacher','school_admin','admin')
  )
);

drop policy if exists "School staff assign assessments to own learners" on public.assessment_assignments;
create policy "School staff assign assessments to own learners"
on public.assessment_assignments for insert with check (
  private.is_platform_admin()
  or exists (
    select 1 from public.assessments a
    join public.profiles staff on staff.id = (select auth.uid())
    join public.profiles learner on learner.id = assessment_assignments.learner_id
    where a.id = assessment_assignments.assessment_id
      and a.school_id = staff.school_id and learner.school_id = staff.school_id
      and staff.is_active = true and staff.role in ('teacher','school_admin','admin')
  )
);

drop policy if exists "School staff cancel assessment assignments" on public.assessment_assignments;
create policy "School staff cancel assessment assignments"
on public.assessment_assignments for update
using (
  private.is_platform_admin()
  or exists (
    select 1 from public.assessments a
    join public.profiles staff on staff.id = (select auth.uid())
    where a.id = assessment_assignments.assessment_id
      and a.school_id = staff.school_id and staff.is_active = true
      and staff.role in ('teacher','school_admin','admin')
  )
)
with check (
  private.is_platform_admin()
  or exists (
    select 1 from public.assessments a
    join public.profiles staff on staff.id = (select auth.uid())
    where a.id = assessment_assignments.assessment_id
      and a.school_id = staff.school_id and staff.is_active = true
      and staff.role in ('teacher','school_admin','admin')
  )
);

drop policy if exists "Admins create assessments for own school" on public.assessments;
create policy "Admins create assessments for own school"
on public.assessments for insert with check (
  exists (select 1 from public.profiles p where p.id = (select auth.uid())
    and p.is_active = true and p.role = 'admin' and p.school_id = assessments.school_id)
);

drop policy if exists "Admins update assessments for own school" on public.assessments;
create policy "Admins update assessments for own school"
on public.assessments for update
using (exists (select 1 from public.profiles p where p.id = (select auth.uid())
  and p.is_active = true and p.role = 'admin' and p.school_id = assessments.school_id))
with check (exists (select 1 from public.profiles p where p.id = (select auth.uid())
  and p.is_active = true and p.role = 'admin' and p.school_id = assessments.school_id));

drop policy if exists "Admins read M-Pesa ledger for own school" on public.mpesa_transactions;
create policy "Admins read M-Pesa ledger for own school"
on public.mpesa_transactions for select using (
  exists (
    select 1 from public.profiles p
    join public.profiles learner on learner.id = mpesa_transactions.learner_id
    where p.id = (select auth.uid()) and p.is_active = true
      and p.role in ('admin','school_admin') and learner.school_id = p.school_id
  )
);


-- Allow active school educators and Admin accounts to edit only already-approved
-- curriculum source rows. Approval status cannot be changed by this policy.
drop policy if exists "School staff edit approved curriculum source content" on public.curriculum_sources;
create policy "School staff edit approved curriculum source content"
on public.curriculum_sources for update
using (
  approval_status = 'approved'
  and exists (
    select 1 from public.profiles p where p.id = (select auth.uid())
      and p.is_active = true and p.role in ('teacher','admin','school_admin','super_admin')
  )
)
with check (
  approval_status = 'approved'
  and exists (
    select 1 from public.profiles p where p.id = (select auth.uid())
      and p.is_active = true and p.role in ('teacher','admin','school_admin','super_admin')
  )
);
