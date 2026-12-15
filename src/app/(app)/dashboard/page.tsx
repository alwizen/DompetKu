"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatIDR, formatDate, monthStartISO } from "@/lib/format";
import type { Account, Budget, Category, Debt, Transaction } from "@/lib/types";
import { isSettled } from "@/lib/types";
import { EXPENSE_CATEGORIES } from "@/lib/categories";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import { SwapIcon, PlusIcon } from "@/components/icons";
import { CashflowChart } from "@/components/MonthlyChart";
import { BudgetCard } from "@/components/BudgetCard";
import { CategoryDonut } from "@/components/CategoryDonut";
import { ReminderCard } from "@/components/ReminderCard";

function shiftMonth(value: string, delta: number): string {
  const [y, m] = value.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function DashboardPage() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [customCategories, setCustomCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");

  const currentMonth = monthStartISO().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [txRes, debtRes, budgetRes, catRes, accRes, userRes] = await Promise.all([
      supabase.from("transactions").select("*").order("occurred_on", { ascending: false }),
      supabase.from("debts").select("*"),
      supabase.from("budgets").select("*"),
      supabase.from("categories").select("*"),
      supabase.from("accounts").select("*").order("created_at", { ascending: true }),
      supabase.auth.getUser(),
    ]);

    if (txRes.error || debtRes.error) {
      setError("Gagal memuat data. Periksa koneksi lalu coba lagi.");
      setLoading(false);
      return;
    }

    setError(null);
    setTxs(txRes.data ?? []);
    setDebts(debtRes.data ?? []);
    setBudgets(budgetRes.data ?? []);
    setCustomCategories(catRes.data ?? []);
    setAccounts(accRes.data ?? []);
    const meta = userRes.data.user?.user_metadata;
    setName((meta?.full_name as string) ?? (meta?.name as string) ?? "");
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data awal
    load();
  }, [load]);

  const initialTotal = accounts.reduce((s, a) => s + a.initial_balance, 0);
  const balance =
    initialTotal +
    txs.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);

  const accountBalances = new Map<string, number>();
  for (const a of accounts) accountBalances.set(a.id, a.initial_balance);
  for (const t of txs) {
    if (!t.account_id) continue;
    const cur = accountBalances.get(t.account_id) ?? 0;
    accountBalances.set(
      t.account_id,
      cur + (t.type === "income" ? t.amount : -t.amount),
    );
  }

  const debtsOpen = debts.filter((d) => d.kind === "debt" && !isSettled(d));
  const debtsRemaining = debtsOpen.reduce((s, d) => s + (d.amount - d.paid_amount), 0);
  const recvOpen = debts.filter((d) => d.kind === "receivable" && !isSettled(d));
  const recvRemaining = recvOpen.reduce((s, d) => s + (d.amount - d.paid_amount), 0);

  const [my, mm] = month.split("-").map(Number);
  const monthStart = `${month}-01`;
  const monthEnd = `${month}-${String(new Date(my, mm, 0).getDate()).padStart(2, "0")}`;
  const monthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date(my, mm - 1, 1));

  const monthTx = txs.filter(
    (t) => t.occurred_on >= monthStart && t.occurred_on <= monthEnd,
  );
  const monthIncome = monthTx
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const monthExpense = monthTx
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const spent: Record<string, number> = {};
  const expenseByCategory: Record<string, number> = {};
  for (const t of monthTx) {
    if (t.type !== "expense") continue;
    spent[t.category] = (spent[t.category] ?? 0) + t.amount;
    expenseByCategory[t.category] = (expenseByCategory[t.category] ?? 0) + t.amount;
  }
  const donutData = Object.entries(expenseByCategory).map(([category, amount]) => ({
    category,
    amount,
  }));
  const budgetCategories = Array.from(
    new Set([
      ...EXPENSE_CATEGORIES,
      ...customCategories.filter((c) => c.kind === "expense").map((c) => c.name),
      ...budgets.map((b) => b.category),
    ]),
  );

  const recent = txs.slice(0, 6);

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {name ? `Halo, ${name.split(" ")[0]}` : "Dashboard"}
          </h1>
          <p className="mt-1 muted text-sm">Ringkasan keuanganmu hari ini.</p>
        </div>
        <Link
          href="/transactions?new=1"
          className="btn btn-primary shrink-0"
        >
          <PlusIcon className="size-4" />
          <span className="hidden sm:inline">Catat transaksi</span>
        </Link>
      </header>

      {error ? (
        <ErrorBox
          message={error}
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      ) : (
        <>
          <section className="clay-brand p-6 text-white">
            <p className="text-sm text-white/75">Saldo saat ini</p>
            <p className="mt-1 text-3xl font-bold tabular sm:text-4xl">
              {loading ? "..." : formatIDR(balance)}
            </p>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <Link
              href="/debts"
              className="card p-4 transition-colors hover:bg-[var(--surface-2)]"
            >
              <p className="text-xs font-medium muted">Hutang saya</p>
              <p className="mt-1 text-lg font-bold tabular text-[var(--amber)]">
                {loading ? "..." : formatIDR(debtsRemaining)}
              </p>
              <p className="mt-1 text-xs muted">
                {loading ? "" : `${debtsOpen.length} belum lunas`}
              </p>
            </Link>
            <Link
              href="/debts"
              className="card p-4 transition-colors hover:bg-[var(--surface-2)]"
            >
              <p className="text-xs font-medium muted">Piutang saya</p>
              <p className="mt-1 text-lg font-bold tabular text-[var(--sky)]">
                {loading ? "..." : formatIDR(recvRemaining)}
              </p>
              <p className="mt-1 text-xs muted">
                {loading ? "" : `${recvOpen.length} belum lunas`}
              </p>
            </Link>
          </section>

          {accounts.length > 0 && (
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="font-semibold">Dompet</h2>
                <Link
                  href="/accounts"
                  className="text-xs font-medium text-[var(--brand-strong)] hover:underline"
                >
                  Kelola
                </Link>
              </div>
              <ul className="space-y-2">
                {accounts.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 truncate font-medium">{a.name}</span>
                    <span className="shrink-0 font-semibold tabular">
                      {formatIDR(accountBalances.get(a.id) ?? 0)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <ReminderCard debts={debts} />

          <section className="card p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Ringkasan bulan</h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMonth((m) => shiftMonth(m, -1))}
                  className="btn btn-ghost !p-2"
                  aria-label="Bulan sebelumnya"
                >
                  ‹
                </button>
                <span className="min-w-28 text-center text-sm font-medium">
                  {monthLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setMonth((m) => shiftMonth(m, 1))}
                  disabled={month >= currentMonth}
                  className="btn btn-ghost !p-2"
                  aria-label="Bulan berikutnya"
                >
                  ›
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="clay-inset flex items-center justify-between gap-2 p-3 sm:block">
                <p className="text-xs muted">Masuk</p>
                <p className="text-sm font-semibold tabular text-[var(--income-text)] sm:mt-1">
                  {loading ? "..." : formatIDR(monthIncome)}
                </p>
              </div>
              <div className="clay-inset flex items-center justify-between gap-2 p-3 sm:block">
                <p className="text-xs muted">Keluar</p>
                <p className="text-sm font-semibold tabular text-[var(--expense-text)] sm:mt-1">
                  {loading ? "..." : formatIDR(monthExpense)}
                </p>
              </div>
              <div className="clay-inset flex items-center justify-between gap-2 p-3 sm:block">
                <p className="text-xs muted">Selisih</p>
                <p className="text-sm font-semibold tabular sm:mt-1">
                  {loading ? "..." : formatIDR(monthIncome - monthExpense)}
                </p>
              </div>
            </div>
          </section>

          <BudgetCard
            budgets={budgets}
            spent={spent}
            categories={budgetCategories}
            onSaved={load}
          />

          <CategoryDonut
            title={`Pengeluaran per kategori · ${monthLabel}`}
            data={donutData}
          />

          <CashflowChart transactions={txs} />

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Transaksi terakhir</h2>
              <Link
                href="/transactions"
                className="text-sm font-medium text-[var(--brand-strong)] hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            {loading ? (
              <LoadingList rows={4} />
            ) : recent.length === 0 ? (
              <EmptyState
                title="Belum ada transaksi"
                description="Mulai catat pemasukan atau pengeluaran pertamamu."
                action={
                  <Link href="/transactions" className="btn btn-primary">
                    Catat transaksi
                  </Link>
                }
              />
            ) : (
              <ul className="card divide-y divide-[var(--border)] overflow-hidden">
                {recent.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                    <span
                      className={`grid size-9 shrink-0 place-items-center rounded-lg ${
                        t.type === "income"
                          ? "bg-[var(--income-soft)] text-[var(--income-text)]"
                          : "bg-[var(--expense-soft)] text-[var(--expense-text)]"
                      }`}
                    >
                      <SwapIcon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {t.category}
                        {t.note ? (
                          <span className="font-normal muted"> · {t.note}</span>
                        ) : null}
                      </p>
                      <p className="text-xs muted">{formatDate(t.occurred_on)}</p>
                    </div>
                    <span
                      className={`shrink-0 text-sm font-semibold tabular ${
                        t.type === "income"
                          ? "text-[var(--income-text)]"
                          : "text-[var(--expense-text)]"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"}
                      {formatIDR(t.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
