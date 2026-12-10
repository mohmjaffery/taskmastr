-- Taskmastr: adds an icon to each activity. Safe to run more than once; keeps all existing data.
-- Run it in Supabase: SQL Editor > New query > paste all of this > Run.

alter table public.activities add column if not exists icon text not null default 'star' check (char_length(icon) <= 32);

-- Give activities that already exist a matching icon (only ones still on the default star).
update public.activities set icon = case
  when name ilike '%swim%' then 'swim'
  when name ilike '%padel%' then 'padel'
  when name ilike '%tennis%' then 'tennis'
  when name ilike '%run%' then 'run'
  when name ilike any (array['%gym%', '%arms%', '%curl%', '%weight%', '%lift%', '%core%']) then 'gym'
  when name ilike any (array['%step%', '%walk%']) then 'walk'
  else icon end
where icon = 'star';
