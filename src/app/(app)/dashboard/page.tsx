"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatIDR, formatDate, monthStartISO } from "@/lib/format";
import type { Debt, Transaction } from "@/lib/types";
import { isSettled } from "@/lib/types";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import { SwapIcon, PlusIcon } from "@/components/icons";
import { CashflowChart } from "@/components/MonthlyChart";

export default function DashboardPage() {
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    const supabase = createClient();
    const [txRes, debtRes, userRes] = await Promise.all([
      supabase.from("transactions").select("*").order("occurred_on", { ascending: false }),
      supabase.from("debts").select("*"),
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
    const meta = userRes.data.user?.user_metadata;
    setName((meta?.full_name as string) ?? (meta?.name as string) ?? "");
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data awal
    load();
  }, [load]);

  const start = monthStartISO();
  const monthTx = txs.filter((t) => t.occurred_on >= start);
  const income = monthTx.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = monthTx.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance =
    txs.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);

  const debtsOpen = debts.filter((d) => d.kind === "debt" && !isSettled(d));
  const debtsRemaining = debtsOpen.reduce((s, d) => s + (d.amount - d.paid_amount), 0);
  const recvOpen = debts.filter((d) => d.kind === "receivable" && !isSettled(d));
  const recvRemaining = recvOpen.reduce((s, d) => s + (d.amount - d.paid_amount), 0);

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
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/10 p-3 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.25),inset_-2px_-2px_6px_rgba(0,0,0,0.12)]">
                <p className="text-xs text-white/70">Masuk bulan ini</p>
                <p className="mt-0.5 font-semibold tabular">
                  {loading ? "..." : formatIDR(income)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 p-3 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.25),inset_-2px_-2px_6px_rgba(0,0,0,0.12)]">
                <p className="text-xs text-white/70">Keluar bulan ini</p>
                <p className="mt-0.5 font-semibold tabular">
                  {loading ? "..." : formatIDR(expense)}
                </p>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <Link
              href="/debts"
              className="card p-4 transition-shadow hover:shadow-[var(--neu-in)]"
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
              className="card p-4 transition-shadow hover:shadow-[var(--neu-in)]"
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
