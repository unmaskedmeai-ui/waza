-- Approved curriculum source documents are stored as JSONB in Supabase, not bundled in the frontend.
create table if not exists public.curriculum_sources (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  title text not null,
  subject_id text not null,
  grade integer not null check (grade in (7,8,9)),
  strand_id text not null,
  schema_version text,
  source_metadata jsonb not null default '{}'::jsonb,
  content jsonb not null,
  approval_status text not null default 'approved' check (approval_status in ('draft','approved','archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists curriculum_sources_lookup_idx
  on public.curriculum_sources (subject_id, grade, approval_status, strand_id);
alter table public.curriculum_sources enable row level security;
drop policy if exists "Authenticated users read approved curriculum sources" on public.curriculum_sources;
create policy "Authenticated users read approved curriculum sources"
  on public.curriculum_sources for select to authenticated
  using (approval_status = 'approved');
drop policy if exists "Super admins manage curriculum sources" on public.curriculum_sources;
create policy "Super admins manage curriculum sources"
  on public.curriculum_sources for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin'));
