-- Dompetku: penguatan Row Level Security (RLS) untuk rilis publik
-- Jalankan di Supabase SQL Editor. Idempotent, aman dijalankan ulang.

-- 1. Pastikan pembayaran hutang/piutang hanya bisa mengacu ke debt milik user yang sama
drop policy if exists "own debt payments" on public.debt_payments;
create policy "own debt payments" on public.debt_payments
  for all
  using (
    user_id = auth.uid()
    and exists (
      select 1
      from public.debts d
      where d.id = debt_id
        and d.user_id = auth.uid()
    )
  )
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.debts d
      where d.id = debt_id
        and d.user_id = auth.uid()
    )
  );

-- 2. Pastikan transaksi hanya bisa dihubungkan ke dompet (account) milik user yang sama
drop policy if exists "own transactions" on public.transactions;
create policy "own transactions" on public.transactions
  for all
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and (
      account_id is null
      or exists (
        select 1
        from public.accounts a
        where a.id = account_id
          and a.user_id = auth.uid()
      )
    )
  );

-- 3. Perketat fungsi trigger sync_debt_paid agar selalu konsisten dengan user pemilik debt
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
  select coalesce(sum(p.amount), 0)
    into total
  from public.debt_payments p
  join public.debts d on d.id = p.debt_id
  where p.debt_id = target
    and p.user_id = d.user_id;

  update public.debts
    set paid_amount = total
  where id = target;

  return null;
end;
$$;
