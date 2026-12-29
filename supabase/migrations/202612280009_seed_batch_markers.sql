alter table public.life_areas add column if not exists seed_batch_id uuid;
alter table public.tasks add column if not exists seed_batch_id uuid;
alter table public.projects add column if not exists seed_batch_id uuid;
alter table public.events add column if not exists seed_batch_id uuid;
alter table public.notes add column if not exists seed_batch_id uuid;
alter table public.reminders add column if not exists seed_batch_id uuid;
alter table public.notifications add column if not exists seed_batch_id uuid;
alter table public.note_task_links add column if not exists seed_batch_id uuid;
alter table public.note_project_links add column if not exists seed_batch_id uuid;

create index if not exists life_areas_seed_batch_idx on public.life_areas (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists tasks_seed_batch_idx on public.tasks (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists projects_seed_batch_idx on public.projects (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists events_seed_batch_idx on public.events (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists notes_seed_batch_idx on public.notes (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists reminders_seed_batch_idx on public.reminders (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists notifications_seed_batch_idx on public.notifications (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists note_task_links_seed_batch_idx on public.note_task_links (owner_id, seed_batch_id) where seed_batch_id is not null;
create index if not exists note_project_links_seed_batch_idx on public.note_project_links (owner_id, seed_batch_id) where seed_batch_id is not null;
