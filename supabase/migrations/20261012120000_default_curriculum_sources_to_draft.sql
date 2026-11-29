-- Source documents require deliberate human review. New records must never be approved by default.
alter table public.curriculum_sources
  alter column approval_status set default 'draft';
