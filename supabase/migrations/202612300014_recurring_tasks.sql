create table public.recurring_task_series (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    title text not null,
    description text,
    rule_kind text not null,
    interval integer not null default 1,
    weekdays smallint[],
    start_on date not null,
    end_on date,
    local_time time without time zone not null,
    timezone text not null,
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint recurring_task_series_title_length_check check (char_length(title) between 1 and 240),
    constraint recurring_task_series_rule_kind_check check (rule_kind in ('daily', 'weekdays', 'weekly', 'monthly')),
    constraint recurring_task_series_interval_check check (interval between 1 and 365),
    constraint recurring_task_series_date_range_check check (end_on is null or end_on >= start_on),
    constraint recurring_task_series_weekdays_check check (
        (rule_kind = 'weekdays' and weekdays is not null and cardinality(weekdays) between 1 and 7)
        or (rule_kind <> 'weekdays' and weekdays is null)
    ),
    constraint recurring_task_series_owner_id_id_unique unique (owner_id, id)
);

create index recurring_task_series_owner_active_idx
    on public.recurring_task_series (owner_id, is_active, start_on);

create trigger recurring_task_series_set_updated_at
before update on public.recurring_task_series
for each row execute function public.set_updated_at();

create table public.recurring_task_occurrences (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    series_id uuid not null,
    task_id uuid,
    occurrence_key text not null,
    local_date date not null,
    local_time time without time zone not null,
    scheduled_at timestamptz,
    status text not null default 'pending',
    override jsonb,
    cancelled_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint recurring_task_occurrences_key_unique unique (series_id, occurrence_key),
    constraint recurring_task_occurrences_owner_series_fk
        foreign key (owner_id, series_id) references public.recurring_task_series (owner_id, id) on delete restrict,
    constraint recurring_task_occurrences_owner_task_fk
        foreign key (owner_id, task_id) references public.tasks (owner_id, id) on delete restrict,
    constraint recurring_task_occurrences_status_check
        check (status in ('pending', 'generated', 'skipped', 'cancelled')),
    constraint recurring_task_occurrences_task_status_check
        check ((status = 'generated' and task_id is not null) or status <> 'generated'),
    constraint recurring_task_occurrences_schedule_check
        check ((status = 'skipped' and scheduled_at is null) or status <> 'skipped')
);

create index recurring_task_occurrences_owner_date_idx
    on public.recurring_task_occurrences (owner_id, local_date);
create index recurring_task_occurrences_series_status_idx
    on public.recurring_task_occurrences (series_id, status, local_date);

create trigger recurring_task_occurrences_set_updated_at
before update on public.recurring_task_occurrences
for each row execute function public.set_updated_at();

alter table public.recurring_task_series enable row level security;
alter table public.recurring_task_occurrences enable row level security;

create policy recurring_task_series_owner_all
on public.recurring_task_series
for all
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

create policy recurring_task_occurrences_owner_all
on public.recurring_task_occurrences
for all
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

grant select, insert, update, delete on public.recurring_task_series to authenticated;
grant select, insert, update, delete on public.recurring_task_occurrences to authenticated;
