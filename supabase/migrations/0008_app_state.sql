-- Wealthline — one row per user for everything that has no table of its own:
-- bills, subscriptions, shared money, shop rules, chosen logos and settings.
-- The money itself (accounts, transactions, investments, debts, goals,
-- budgets) stays in the tables it already lives in. Safe to run twice.

create table if not exists public.app_state (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

drop policy if exists "select own app_state" on public.app_state;
create policy "select own app_state" on public.app_state for select using (auth.uid() = user_id);
drop policy if exists "insert own app_state" on public.app_state;
create policy "insert own app_state" on public.app_state for insert with check (auth.uid() = user_id);
drop policy if exists "update own app_state" on public.app_state;
create policy "update own app_state" on public.app_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "delete own app_state" on public.app_state;
create policy "delete own app_state" on public.app_state for delete using (auth.uid() = user_id);
