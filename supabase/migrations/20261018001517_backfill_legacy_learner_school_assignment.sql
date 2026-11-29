-- Repair legacy learner ownership only when the roster is wholly unassigned and there is exactly one active school admin.
-- This avoids assigning records across schools when any explicit school assignment already exists.
with sole_admin as (
  select min(school_name) as school_name
  from public.profiles
  where role = 'school_admin'::public.user_role
    and is_active is distinct from false
    and nullif(trim(school_name), '') is not null
  having count(*) = 1
)
update public.profiles as learner
set school_name = sole_admin.school_name,
    updated_at = now()
from sole_admin
where learner.role = 'learner'::public.user_role
  and learner.school_id is null
  and learner.school_name is null
  and not exists (
    select 1 from public.profiles assigned
    where assigned.role = 'learner'::public.user_role
      and (assigned.school_id is not null or nullif(trim(assigned.school_name), '') is not null)
  );