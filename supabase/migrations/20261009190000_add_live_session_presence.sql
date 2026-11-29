create table if not exists public.live_sessions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id text not null,
  current_activity text not null default 'workspace',
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  primary key (user_id, session_id),
  constraint live_sessions_session_id_length check (char_length(session_id) between 16 and 128)
);

create index if not exists live_sessions_last_seen_idx on public.live_sessions (last_seen desc);
create index if not exists live_sessions_user_id_idx on public.live_sessions (user_id);
alter table public.live_sessions enable row level security;

drop policy if exists "Users manage their own live sessions" on public.live_sessions;
create policy "Users manage their own live sessions"
on public.live_sessions for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Super admins can view live sessions" on public.live_sessions;
create policy "Super admins can view live sessions"
on public.live_sessions for select
to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'super_admin' and p.is_active = true
  )
);

grant select, insert, update, delete on public.live_sessions to authenticated;
