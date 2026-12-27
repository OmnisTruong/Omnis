create table public.request_idempotency_keys (
    id uuid primary key default uuid_generate_v4(),
    owner_id uuid not null references public.profiles (id) on delete cascade,
    key text not null,
    request_hash text not null,
    state text not null check (state in ('in_progress', 'succeeded', 'failed')),
    response_status smallint,
    response_body jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint request_idempotency_owner_key_unique unique (owner_id, key)
);

create index request_idempotency_created_idx on public.request_idempotency_keys (created_at);

alter table public.request_idempotency_keys enable row level security;

create policy request_idempotency_select_own
on public.request_idempotency_keys
for select
using (auth.uid() = owner_id);

create policy request_idempotency_insert_own
on public.request_idempotency_keys
for insert
with check (auth.uid() = owner_id);
