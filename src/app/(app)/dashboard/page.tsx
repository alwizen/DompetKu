"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  formatIDR,
  formatCompactIDR,
  formatDate,
  formatMonthYear,
  monthStartISO,
} from "@/lib/format";
import { isSettled } from "@/lib/types";
import { EXPENSE_CATEGORIES } from "@/lib/categories";
import { useWalletData } from "@/lib/wallet-store";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  PlusIcon,
  WalletIcon,
} from "@/components/icons";
import { CashflowChart } from "@/components/MonthlyChart";
import { BudgetCard } from "@/components/BudgetCard";
import { CategoryDonut } from "@/components/CategoryDonut";
import { ReminderCard } from "@/components/ReminderCard";
import { TransactionModal } from "@/components/TransactionModal";

type AnalyticsTab = "cashflow" | "category" | "budget";

const HIDE_BALANCE_KEY = "dompetku-hide-balance";
const hideListeners = new Set<() => void>();

function subscribeHideBalance(cb: () => void) {
  hideListeners.add(cb);
  return () => {
    hideListeners.delete(cb);
  };
}

function getHideBalanceSnapshot(): boolean {
  try {
    return window.localStorage.getItem(HIDE_BALANCE_KEY) === "1";
  } catch {
    return false;
  }
}

function toggleHideBalance() {
  const next = !getHideBalanceSnapshot();
  try {
    window.localStorage.setItem(HIDE_BALANCE_KEY, next ? "1" : "0");
  } catch {
    // ignore
  }
  hideListeners.forEach((cb) => cb());
}

const MASK = "Rp ••••••";

function shiftMonth(value: string, delta: number): string {
  const [y, m] = value.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function DashboardPage() {
  const {
    userName,
    transactions: txs,
    debts,
    budgets,
    accounts,
    categories: customCategories,
    loading,
    error,
    refreshAll,
    refreshBudgets,
  } = useWalletData();

  const currentMonth = useMemo(() => monthStartISO().slice(0, 7), []);
  const [month, setMonth] = useState(currentMonth);
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>("cashflow");
  const [txOpen, setTxOpen] = useState(false);
  const hideBalance = useSyncExternalStore(
    subscribeHideBalance,
    getHideBalanceSnapshot,
    () => false,
  );

  const {
    balance,
    accountBalances,
    accountNameMap,
    debtsOpenCount,
    debtsRemaining,
    recvOpenCount,
    recvRemaining,
  } = useMemo(() => {
    const accBal = new Map<string, number>();
    const accNames = new Map<string, string>();
    let initSum = 0;
    for (const a of accounts) {
      initSum += a.initial_balance;
      accBal.set(a.id, a.initial_balance);
      accNames.set(a.id, a.name);
    }

    let txNet = 0;
    for (const t of txs) {
      const delta = t.type === "income" ? t.amount : -t.amount;
      txNet += delta;
      if (t.account_id) {
        accBal.set(t.account_id, (accBal.get(t.account_id) ?? 0) + delta);
      }
    }

    let dCount = 0;
    let dRem = 0;
    let rCount = 0;
    let rRem = 0;
    for (const d of debts) {
      if (isSettled(d)) continue;
      const rem = d.amount - d.paid_amount;
      if (d.kind === "debt") {
        dCount++;
        dRem += rem;
      } else {
        rCount++;
        rRem += rem;
      }
    }

    return {
      balance: initSum + txNet,
      accountBalances: accBal,
      accountNameMap: accNames,
      debtsOpenCount: dCount,
      debtsRemaining: dRem,
      recvOpenCount: rCount,
      recvRemaining: rRem,
    };
  }, [accounts, txs, debts]);

  const { monthLabel, monthIncome, monthExpense, spent, donutData } = useMemo(() => {
    const [my, mm] = month.split("-").map(Number);
    const start = `${month}-01`;
    const end = `${month}-${String(new Date(my, mm, 0).getDate()).padStart(2, "0")}`;
    const label = formatMonthYear(my, mm - 1);

    let inc = 0;
    let exp = 0;
    const byCat: Record<string, number> = {};

    for (const t of txs) {
      if (t.occurred_on < start || t.occurred_on > end) continue;
      if (t.type === "income") {
        inc += t.amount;
      } else {
        exp += t.amount;
        byCat[t.category] = (byCat[t.category] ?? 0) + t.amount;
      }
    }

    const donut = Object.entries(byCat).map(([category, amount]) => ({
      category,
      amount,
    }));

    return {
      monthLabel: label,
      monthIncome: inc,
      monthExpense: exp,
      spent: byCat,
      donutData: donut,
    };
  }, [month, txs]);

  const budgetCategories = useMemo(
    () =>
      Array.from(
        new Set([
          ...EXPENSE_CATEGORIES,
          ...customCategories.filter((c) => c.kind === "expense").map((c) => c.name),
          ...budgets.map((b) => b.category),
        ]),
      ),
    [customCategories, budgets],
  );

  const recent = useMemo(() => txs.slice(0, 6), [txs]);
  const firstName = userName ? userName.split(" ")[0] : "";

  return (
    <div className="space-y-5">
      {/* Compact Header with Month Picker */}
      <header className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight sm:text-2xl">
            {firstName ? `Halo, ${firstName}` : "Ringkasan"}
          </h1>
          <p className="text-xs muted">Pantau arus kas harianmu</p>
        </div>

        <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-1 py-1">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            className="grid size-7 place-items-center rounded-lg hover:bg-[var(--hover)]"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeftIcon className="size-4" />
          </button>
          <span className="min-w-[6.2rem] text-center text-xs font-semibold">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            disabled={month >= currentMonth}
            className="grid size-7 place-items-center rounded-lg hover:bg-[var(--hover)] disabled:opacity-35"
            aria-label="Bulan berikutnya"
          >
            <ChevronRightIcon className="size-4" />
          </button>
        </div>
      </header>

      {error ? (
        <ErrorBox message={error} onRetry={refreshAll} />
      ) : (
        <>
          {/* Hero Balance Card */}
          <section className="hero-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-medium text-white/75">Total saldo</p>
                  <button
                    type="button"
                    onClick={toggleHideBalance}
                    aria-pressed={hideBalance}
                    aria-label={hideBalance ? "Tampilkan saldo" : "Sembunyikan saldo"}
                    className="grid size-6 place-items-center rounded-md text-white/75 hover:bg-white/15 hover:text-white"
                  >
                    {hideBalance ? (
                      <EyeOffIcon className="size-4" />
                    ) : (
                      <EyeIcon className="size-4" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-3xl font-bold tracking-tight tabular sm:text-4xl">
                  {loading ? "Rp ..." : hideBalance ? MASK : formatIDR(balance)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTxOpen(true)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white hover:bg-white/25"
              >
                <PlusIcon className="size-4" />
                Catat
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-black/15 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-white/75">
                  <ArrowDownLeftIcon className="size-3.5 text-emerald-300" />
                  <span>Masuk</span>
                </div>
                <p className="mt-0.5 truncate text-sm font-bold tabular text-white sm:text-base">
                  {loading ? "..." : hideBalance ? MASK : formatIDR(monthIncome)}
                </p>
              </div>
              <div className="rounded-xl bg-black/15 px-3 py-2.5">
                <div className="flex items-center gap-1.5 text-[11px] text-white/75">
                  <ArrowUpRightIcon className="size-3.5 text-rose-300" />
                  <span>Keluar</span>
                </div>
                <p className="mt-0.5 truncate text-sm font-bold tabular text-white sm:text-base">
                  {loading ? "..." : hideBalance ? MASK : formatIDR(monthExpense)}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 text-xs text-white/80">
              <span>Selisih {monthLabel}</span>
              <span className="font-bold tabular text-white">
                {loading
                  ? "..."
                  : hideBalance
                    ? MASK
                    : `${monthIncome - monthExpense >= 0 ? "+" : ""}${formatIDR(
                        monthIncome - monthExpense,
                      )}`}
              </span>
            </div>
          </section>

          {/* Horizontal Swipeable Wallets Strip */}
          {accounts.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-sm font-bold">Dompet</h2>
                <Link
                  href="/accounts"
                  className="text-xs font-semibold text-[var(--brand-strong)] hover:underline"
                >
                  Kelola
                </Link>
              </div>
              <div className="no-scrollbar -mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0">
                {accounts.map((a) => (
                  <Link
                    key={a.id}
                    href="/accounts"
                    className="card flex min-w-[9.5rem] shrink-0 snap-start flex-col justify-between gap-2 p-3 hover:bg-[var(--hover)]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                        <WalletIcon className="size-3.5" />
                      </span>
                      <span className="truncate text-xs font-semibold">
                        {a.name}
                      </span>
                    </div>
                    <p className="text-sm font-bold tabular">
                      {hideBalance
                        ? MASK
                        : formatCompactIDR(accountBalances.get(a.id) ?? 0)}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Compact Hutang & Piutang Strip */}
          <section className="grid grid-cols-2 gap-2.5">
            <Link
              href="/debts"
              className="card p-3.5 hover:bg-[var(--hover)]"
            >
              <p className="text-[11px] font-semibold muted">Hutang saya</p>
              <p className="mt-1 truncate text-base font-bold tabular text-[var(--amber)] sm:text-lg">
                {loading ? "..." : hideBalance ? MASK : formatIDR(debtsRemaining)}
              </p>
              <p className="mt-0.5 text-[11px] muted">
                {loading ? "" : `${debtsOpenCount} belum lunas`}
              </p>
            </Link>
            <Link
              href="/debts"
              className="card p-3.5 hover:bg-[var(--hover)]"
            >
              <p className="text-[11px] font-semibold muted">Piutang saya</p>
              <p className="mt-1 truncate text-base font-bold tabular text-[var(--sky)] sm:text-lg">
                {loading ? "..." : hideBalance ? MASK : formatIDR(recvRemaining)}
              </p>
              <p className="mt-0.5 text-[11px] muted">
                {loading ? "" : `${recvOpenCount} belum lunas`}
              </p>
            </Link>
          </section>

          {/* Urgent Due-Date Reminders (renders only when due/overdue items exist) */}
          <ReminderCard debts={debts} />

          {/* Tabbed Analytics Card — renders only active panel for lean mobile DOM */}
          <section className="card p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-sm font-bold">Analitik & Anggaran</h2>
              <div className="segmented sm:w-64">
                {(
                  [
                    ["cashflow", "Arus kas"],
                    ["category", "Kategori"],
                    ["budget", "Anggaran"],
                  ] as [AnalyticsTab, string][]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setAnalyticsTab(value)}
                    aria-pressed={analyticsTab === value}
                    className="!py-1.5 !text-xs"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {analyticsTab === "cashflow" && (
              <CashflowChart transactions={txs} embedded />
            )}
            {analyticsTab === "category" && (
              <CategoryDonut data={donutData} embedded />
            )}
            {analyticsTab === "budget" && (
              <BudgetCard
                budgets={budgets}
                spent={spent}
                categories={budgetCategories}
                onSaved={refreshBudgets}
                embedded
              />
            )}
          </section>

          {/* Recent Transactions */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-sm font-bold">Transaksi terakhir</h2>
              <Link
                href="/transactions"
                className="text-xs font-semibold text-[var(--brand-strong)] hover:underline"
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
                  <button
                    type="button"
                    onClick={() => setTxOpen(true)}
                    className="btn btn-primary"
                  >
                    <PlusIcon className="size-4" />
                    Catat transaksi
                  </button>
                }
              />
            ) : (
              <ul className="card divide-y divide-[var(--border)] overflow-hidden">
                {recent.map((t) => {
                  const isInc = t.type === "income";
                  const accName = t.account_id ? accountNameMap.get(t.account_id) : null;
                  return (
                    <li key={t.id} className="cv-auto flex items-center gap-3 px-4 py-3">
                      <span
                        className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                          isInc
                            ? "bg-[var(--income-soft)] text-[var(--income-text)]"
                            : "bg-[var(--expense-soft)] text-[var(--expense-text)]"
                        }`}
                      >
                        {isInc ? (
                          <ArrowDownLeftIcon className="size-4" />
                        ) : (
                          <ArrowUpRightIcon className="size-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {t.category}
                          {t.note ? (
                            <span className="font-normal muted"> · {t.note}</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] muted">
                          {formatDate(t.occurred_on)}
                          {accName ? ` · ${accName}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-sm font-bold tabular ${
                          isInc
                            ? "text-[var(--income-text)]"
                            : "text-[var(--expense-text)]"
                        }`}
                      >
                        {isInc ? "+" : "-"}
                        {formatIDR(t.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <TransactionModal open={txOpen} onClose={() => setTxOpen(false)} />
    </div>
  );
}
