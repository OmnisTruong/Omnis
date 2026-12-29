create table public.finance_accounts (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    name text not null,
    kind text not null check (kind in ('cash', 'bank', 'e_wallet')),
    currency char(3) not null check (currency = upper(currency) and currency ~ '^[A-Z]{3}$'),
    opening_balance numeric(20,4) not null default 0 check (opening_balance >= 0),
    is_archived boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint finance_accounts_name_check check (char_length(name) between 1 and 120),
    constraint finance_accounts_owner_name_unique unique (owner_id, name)
);

create table public.finance_categories (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    name text not null,
    kind text not null check (kind in ('income', 'expense')),
    is_archived boolean not null default false,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint finance_categories_name_check check (char_length(name) between 1 and 120),
    constraint finance_categories_owner_name_kind_unique unique (owner_id, name, kind)
);

create table public.finance_transactions (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    account_id uuid not null,
    transfer_account_id uuid,
    type text not null check (type in ('income', 'expense', 'transfer')),
    amount numeric(20,4) not null check (amount > 0),
    currency char(3) not null check (currency = upper(currency) and currency ~ '^[A-Z]{3}$'),
    category_id uuid,
    occurred_on date not null,
    description text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    constraint finance_transactions_transfer_shape_check check (
        (type = 'transfer' and transfer_account_id is not null and transfer_account_id <> account_id and category_id is null)
        or (type in ('income', 'expense') and transfer_account_id is null)
    ),
    constraint finance_transactions_account_owner_fk foreign key (owner_id, account_id) references public.finance_accounts (owner_id, id) on delete restrict,
    constraint finance_transactions_transfer_owner_fk foreign key (owner_id, transfer_account_id) references public.finance_accounts (owner_id, id) on delete restrict,
    constraint finance_transactions_category_owner_fk foreign key (owner_id, category_id) references public.finance_categories (owner_id, id) on delete restrict
);

create table public.finance_budgets (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    category_id uuid not null,
    month date not null check (month = date_trunc('month', month)::date),
    amount numeric(20,4) not null check (amount > 0),
    currency char(3) not null check (currency = upper(currency) and currency ~ '^[A-Z]{3}$'),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint finance_budgets_owner_category_month_unique unique (owner_id, category_id, month),
    constraint finance_budgets_category_owner_fk foreign key (owner_id, category_id) references public.finance_categories (owner_id, id) on delete restrict
);

create index finance_transactions_owner_date_idx on public.finance_transactions (owner_id, occurred_on) where deleted_at is null;
create index finance_transactions_owner_account_idx on public.finance_transactions (owner_id, account_id) where deleted_at is null;
create index finance_budgets_owner_month_idx on public.finance_budgets (owner_id, month);

create trigger finance_accounts_set_updated_at before update on public.finance_accounts for each row execute function public.set_updated_at();
create trigger finance_categories_set_updated_at before update on public.finance_categories for each row execute function public.set_updated_at();
create trigger finance_transactions_set_updated_at before update on public.finance_transactions for each row execute function public.set_updated_at();
create trigger finance_budgets_set_updated_at before update on public.finance_budgets for each row execute function public.set_updated_at();

alter table public.finance_accounts enable row level security;
alter table public.finance_categories enable row level security;
alter table public.finance_transactions enable row level security;
alter table public.finance_budgets enable row level security;

create policy finance_accounts_owner_all on public.finance_accounts for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy finance_categories_owner_all on public.finance_categories for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy finance_transactions_owner_all on public.finance_transactions for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy finance_budgets_owner_all on public.finance_budgets for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

grant select, insert, update, delete on public.finance_accounts, public.finance_categories, public.finance_transactions, public.finance_budgets to authenticated;
