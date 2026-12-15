-- Dompetku schema
-- Jalankan di Supabase SQL Editor, lalu aktifkan Google provider di Authentication > Providers.

create extension if not exists pgcrypto;

-- ===== Pemasukan / pengeluaran =====
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0),
  category text not null default 'Lainnya',
  note text,
  occurred_on date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, occurred_on desc);

-- ===== Hutang / piutang =====
-- kind: 'debt' = saya berhutang, 'receivable' = orang berhutang ke saya
create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('debt', 'receivable')),
  counterparty text not null,
  amount bigint not null check (amount > 0),
  paid_amount bigint not null default 0 check (paid_amount >= 0),
  due_date date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists debts_user_idx on public.debts (user_id, created_at desc);

-- ===== Riwayat pembayaran hutang/piutang =====
create table if not exists public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  debt_id uuid not null references public.debts (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  amount bigint not null check (amount > 0),
  paid_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists debt_payments_debt_idx on public.debt_payments (debt_id, paid_on desc);

-- paid_amount selalu sinkron dengan total pembayaran
create or replace function public.sync_debt_paid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
  total bigint;
begin
  target := coalesce(new.debt_id, old.debt_id);
  select coalesce(sum(amount), 0) into total from public.debt_payments where debt_id = target;
  update public.debts set paid_amount = total where id = target;
  return null;
end;
$$;

drop trigger if exists sync_debt_paid_trg on public.debt_payments;
create trigger sync_debt_paid_trg
  after insert or update or delete on public.debt_payments
  for each row execute function public.sync_debt_paid();

-- ===== Row Level Security =====
alter table public.transactions enable row level security;
alter table public.debts enable row level security;
alter table public.debt_payments enable row level security;

drop policy if exists "own transactions" on public.transactions;
create policy "own transactions" on public.transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own debts" on public.debts;
create policy "own debts" on public.debts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "own debt payments" on public.debt_payments;
create policy "own debt payments" on public.debt_payments
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
