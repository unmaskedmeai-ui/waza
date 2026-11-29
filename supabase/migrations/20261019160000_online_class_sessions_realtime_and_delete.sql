-- Keep online-class records and invitation events in the existing shared table.
drop policy if exists "Authenticated staff can delete online classes" on public.online_class_sessions;
create policy "Authenticated staff can delete online classes"
  on public.online_class_sessions
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and p.role = any (array['teacher'::public.user_role, 'admin'::public.user_role, 'school_admin'::public.user_role, 'super_admin'::public.user_role])
        and coalesce(p.is_active, true) = true
        and (p.role = 'super_admin'::public.user_role or p.school_name = online_class_sessions.school_name)
        and (
          p.role = any (array['admin'::public.user_role, 'school_admin'::public.user_role, 'super_admin'::public.user_role])
          or online_class_sessions.created_by = auth.uid()
        )
    )
  );

alter table public.online_class_sessions replica identity full;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'online_class_sessions'
     ) then
    alter publication supabase_realtime add table public.online_class_sessions;
  end if;
end
$$;
