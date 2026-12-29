create type public.reminder_status as enum ('scheduled', 'cancelled', 'fired');
create type public.notification_channel as enum ('in_app', 'expo_push');
create type public.delivery_state as enum ('pending', 'processing', 'sent', 'retryable_failed', 'permanent_failed');

alter table public.tasks
    add constraint tasks_owner_id_id_unique unique (owner_id, id);

alter table public.reminders
    add column status public.reminder_status not null default 'scheduled',
    add column completed_at timestamptz,
    add column dismissed_at timestamptz;

alter table public.reminders
    add constraint reminders_owner_id_id_unique unique (owner_id, id),
    add constraint reminders_task_owner_fk foreign key (owner_id, task_id)
        references public.tasks (owner_id, id) on delete restrict,
    add constraint reminders_event_owner_fk foreign key (owner_id, event_id)
        references public.events (owner_id, id) on delete restrict,
    add constraint reminders_lifecycle_check check (
        (status = 'scheduled' and completed_at is null and dismissed_at is null)
        or (status = 'cancelled' and completed_at is null and dismissed_at is not null)
        or (status = 'fired' and completed_at is not null and dismissed_at is null)
    );

create index reminders_due_idx on public.reminders (owner_id, remind_at)
    where status = 'scheduled';
create index reminders_status_updated_idx on public.reminders (owner_id, status, updated_at);

create table public.notifications (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    reminder_id uuid,
    kind text not null,
    title text not null,
    body text not null,
    created_at timestamptz not null default now(),
    read_at timestamptz,
    constraint notifications_owner_id_id_unique unique (owner_id, id),
    constraint notifications_owner_reminder_fk foreign key (owner_id, reminder_id)
        references public.reminders (owner_id, id) on delete restrict,
    constraint notifications_kind_check check (kind in ('reminder', 'daily_review')),
    constraint notifications_title_length_check check (char_length(title) between 1 and 240),
    constraint notifications_body_length_check check (char_length(body) between 1 and 500)
);

create index notifications_unread_idx on public.notifications (owner_id, created_at desc)
    where read_at is null;

create table public.device_push_tokens (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    expo_push_token text not null,
    enabled boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint device_push_tokens_owner_token_unique unique (owner_id, expo_push_token)
);

create trigger device_push_tokens_set_updated_at before update on public.device_push_tokens
for each row execute function public.set_updated_at();

create table public.daily_review_deliveries (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    local_date date not null,
    scheduled_for timestamptz not null,
    channel public.notification_channel not null,
    state public.delivery_state not null default 'pending',
    attempt_count integer not null default 0,
    next_attempt_at timestamptz,
    lease_until timestamptz,
    provider_message_id text,
    last_error text,
    sent_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint daily_review_unique_occurrence unique (owner_id, local_date, channel),
    constraint daily_review_attempt_count_check check (attempt_count >= 0 and attempt_count <= 5)
);

create index daily_review_due_idx on public.daily_review_deliveries (state, scheduled_for);
create trigger daily_review_set_updated_at before update on public.daily_review_deliveries
for each row execute function public.set_updated_at();

create table public.notification_deliveries (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    reminder_id uuid not null,
    notification_id uuid,
    channel public.notification_channel not null,
    occurrence_key text not null,
    state public.delivery_state not null default 'pending',
    attempt_count integer not null default 0,
    next_attempt_at timestamptz,
    lease_until timestamptz,
    provider_message_id text,
    last_error text,
    sent_at timestamptz,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint deliveries_owner_reminder_fk foreign key (owner_id, reminder_id)
        references public.reminders (owner_id, id) on delete restrict,
    constraint deliveries_owner_notification_fk foreign key (owner_id, notification_id)
        references public.notifications (owner_id, id) on delete restrict,
    constraint deliveries_attempt_count_check check (attempt_count >= 0 and attempt_count <= 5),
    constraint deliveries_unique_occurrence_channel unique (reminder_id, occurrence_key, channel)
);

create index deliveries_due_idx on public.notification_deliveries (state, next_attempt_at);
create index deliveries_owner_reminder_idx on public.notification_deliveries (owner_id, reminder_id);
create index deliveries_processing_lease_idx on public.notification_deliveries (lease_until)
    where state = 'processing';

create trigger deliveries_set_updated_at before update on public.notification_deliveries
for each row execute function public.set_updated_at();

alter table public.notifications enable row level security;
alter table public.daily_review_deliveries enable row level security;
alter table public.notification_deliveries enable row level security;
alter table public.device_push_tokens enable row level security;

create policy daily_review_owner_all on public.daily_review_deliveries for all
using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy notifications_owner_all on public.notifications for all
using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy device_push_tokens_owner_all on public.device_push_tokens for all
using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy deliveries_owner_all on public.notification_deliveries for all
using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
