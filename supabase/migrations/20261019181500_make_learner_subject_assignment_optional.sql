ALTER TABLE public.profiles ALTER COLUMN assigned_subjects SET DEFAULT ARRAY[]::text[];
UPDATE public.profiles SET assigned_subjects = ARRAY[]::text[]
WHERE assigned_subjects = ARRAY['mathematics']::text[] AND assigned_teacher_id IS NULL;
