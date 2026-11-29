-- Allow active school staff to edit the existing published question bank.
-- RLS keeps this restricted to authenticated, active staff accounts.
drop policy if exists "Active school staff update question bank" on public.question_bank;
create policy "Active school staff update question bank"
on public.question_bank
for update
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role = any (array['teacher'::public.user_role, 'school_admin'::public.user_role, 'admin'::public.user_role, 'super_admin'::public.user_role])
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.role = any (array['teacher'::public.user_role, 'school_admin'::public.user_role, 'admin'::public.user_role, 'super_admin'::public.user_role])
  )
);
grant select, update on public.question_bank to authenticated;
