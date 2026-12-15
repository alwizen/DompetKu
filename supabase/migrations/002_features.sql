-- Dompetku: fitur tambahan (kategori custom, anggaran, transaksi berulang)
-- Jalankan di Supabase SQL Editor. Idempotent, aman diulang.

-- ===== Kategori custom =====
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('income', 'expense')),
  name text not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, name)
);

-- ===== Anggaran bulanan per kategori =====
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category text not null,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  unique (user_id, category)
);

-- ===== Transaksi berulang =====
create table if not exists public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0),
  category text not null default 'Lainnya',
  note text,
  frequency text not null check (frequency in ('weekly', 'monthly')),
  next_date date not null default current_date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists recurring_next_date_idx
  on public.recurring_transactions (user_id, next_date);

-- ===== Row Level Security =====
alter table public.categories enable row level security;
alter table public.budgets enable row level security;
alter table public.recurring_transactions enable row level security;

drop policy if exists "own categories" on public.categories;
create policy "own categories" on public.categories
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own budgets" on public.budgets;
create policy "own budgets" on public.budgets
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own recurring" on public.recurring_transactions;
create policy "own recurring" on public.recurring_transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
