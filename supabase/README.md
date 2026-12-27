# Supabase database setup

## Local workflow

1. Start a disposable local Supabase instance.
2. Apply migrations in `supabase/migrations/`.
3. Run `supabase/seed/life_areas.sql` against the disposable database.
4. Run `supabase/tests/rls-and-seed.sql` as a database verification script.

The current migration creates `profiles` and `life_areas`, enables RLS, and seeds the seven default Life Areas when a new auth user is created.

## Ownership rule

Every personal row is scoped to `owner_id`. Policies use `auth.uid()` and must be tested with two synthetic accounts before any shared environment deployment.

## Safety

Never run seed/test SQL against production without an explicit backup and a reviewed migration plan. Never put a service role key in this directory or in source control.
