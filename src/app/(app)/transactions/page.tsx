"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatCompactIDR,
  formatGroupDate,
  todayISO,
  yesterdayISO,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import {
  EXPORT_RANGES,
  exportCsv,
  exportPdf,
  filterByRange,
  rangeLabel,
  type ExportRange,
} from "@/lib/export";
import { parseTransactionRows } from "@/lib/csv";
import { useWalletData } from "@/lib/wallet-store";
import type { Transaction, TxType } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { ManageCategoriesModal } from "@/components/ManageCategoriesModal";
import { RecurringCard } from "@/components/RecurringCard";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  DownloadIcon,
  PlusIcon,
  RepeatIcon,
  SearchIcon,
  SlidersIcon,
  TrashIcon,
} from "@/components/icons";

type Filter = "all" | TxType;

interface FormState {
  id: string | null;
  type: TxType;
  amount: string;
  category: string;
  note: string;
  occurred_on: string;
  account_id: string;
}

const PAGE_SIZE = 40;

const emptyForm = (): FormState => ({
  id: null,
  type: "expense",
  amount: "",
  category: EXPENSE_CATEGORIES[0],
  note: "",
  occurred_on: todayISO(),
  account_id: "",
});

export default function TransactionsPage() {
  const {
    transactions: txs,
    accounts,
    categories: customCategories,
    recurring,
    loading,
    error: storeError,
    setTransactions,
    refreshTransactions,
    refreshCategories,
    refreshAll,
  } = useWalletData();

  const [localError, setLocalError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Compact drawers/sheets for secondary tools (keeps transaction list above the fold!)
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [recurringOpen, setRecurringOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);

  const [catOpen, setCatOpen] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const [exportRange, setExportRange] = useState<ExportRange>("30d");
  const [exportFrom, setExportFrom] = useState(todayISO);
  const [exportTo, setExportTo] = useState(todayISO);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  function openNew() {
    setForm(emptyForm());
    setFormError(null);
    setOpen(true);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("new") === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- open form from quick-add button
      openNew();
      window.history.replaceState({}, "", "/transactions");
    }
  }, []);

  async function addCategory(kind: TxType, name: string) {
    setCatError(null);
    const supabase = createClient();
    const { error } = await supabase.from("categories").insert({ kind, name });
    if (error) {
      setCatError("Gagal menambah kategori. Coba lagi.");
      return;
    }
    refreshCategories();
  }

  async function deleteCategory(id: string) {
    setCatError(null);
    const supabase = createClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      setCatError("Gagal menghapus kategori.");
      return;
    }
    refreshCategories();
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportMsg(null);

    const text = await file.text();
    const { rows, invalid } = parseTransactionRows(text);
    if (rows.length === 0) {
      setImportMsg("Tidak ada baris valid. Pastikan format CSV sesuai hasil export.");
      return;
    }
    const skipped = invalid > 0 ? `, ${invalid} baris dilewati` : "";
    if (!window.confirm(`Impor ${rows.length} transaksi${skipped}?`)) return;

    const supabase = createClient();
    const { error } = await supabase.from("transactions").insert(rows);
    if (error) {
      setImportMsg("Gagal mengimpor transaksi.");
      return;
    }
    setImportMsg(`${rows.length} transaksi berhasil diimpor${skipped}.`);
    refreshTransactions();
  }

  function openEdit(t: Transaction) {
    setForm({
      id: t.id,
      type: t.type,
      amount: formatAmountInput(String(t.amount)),
      category: t.category,
      note: t.note ?? "",
      occurred_on: t.occurred_on,
      account_id: t.account_id ?? "",
    });
    setFormError(null);
    setOpen(true);
  }

  function setType(type: TxType) {
    const list = [
      ...(type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
      ...customCategories.filter((c) => c.kind === type).map((c) => c.name),
    ];
    setForm((f) => ({
      ...f,
      type,
      category: list.includes(f.category) ? f.category : list[0],
    }));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseAmountInput(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Jumlah harus lebih dari 0.");
      return;
    }
    if (!form.category) {
      setFormError("Pilih kategori.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const supabase = createClient();
    const payload = {
      type: form.type,
      amount: Math.round(amount),
      category: form.category,
      note: form.note.trim() || null,
      occurred_on: form.occurred_on,
      account_id: form.account_id || null,
    };
    const res = form.id
      ? await supabase.from("transactions").update(payload).eq("id", form.id)
      : await supabase.from("transactions").insert(payload);
    if (res.error) {
      setFormError("Gagal menyimpan. Coba lagi.");
      setSaving(false);
      return;
    }
    setSaving(false);
    setOpen(false);
    refreshTransactions();
  }

  async function remove(t: Transaction) {
    if (!window.confirm("Hapus transaksi ini? Tindakan ini tidak bisa dibatalkan."))
      return;
    // Optimistic removal for instant feel
    const prevTxs = txs;
    setTransactions((prev) => prev.filter((x) => x.id !== t.id));
    setOpen(false);

    const supabase = createClient();
    const { error } = await supabase.from("transactions").delete().eq("id", t.id);
    if (error) {
      setTransactions(prevTxs);
      setLocalError("Gagal menghapus transaksi.");
    }
  }

  const allCategories = useMemo(
    () => Array.from(new Set(txs.map((t) => t.category))).sort(),
    [txs],
  );
  const accountName = useMemo(
    () => new Map(accounts.map((a) => [a.id, a.name])),
    [accounts],
  );

  const extraFilterCount =
    (dateFrom ? 1 : 0) + (dateTo ? 1 : 0) + (categoryFilter !== "all" ? 1 : 0);
  const hasFilters =
    search !== "" || extraFilterCount > 0 || filter !== "all";

  const { shown, income, expense } = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const filtered: Transaction[] = [];
    let inc = 0;
    let exp = 0;

    for (const t of txs) {
      if (filter !== "all" && t.type !== filter) continue;
      if (categoryFilter !== "all" && t.category !== categoryFilter) continue;
      if (dateFrom && t.occurred_on < dateFrom) continue;
      if (dateTo && t.occurred_on > dateTo) continue;
      if (
        q &&
        !t.category.toLowerCase().includes(q) &&
        !(t.note ?? "").toLowerCase().includes(q)
      ) {
        continue;
      }
      filtered.push(t);
      if (t.type === "income") inc += t.amount;
      else exp += t.amount;
    }
    return { shown: filtered, income: inc, expense: exp };
  }, [txs, filter, categoryFilter, dateFrom, dateTo, deferredSearch]);

  const visibleSlice = useMemo(
    () => shown.slice(0, visibleCount),
    [shown, visibleCount],
  );

  const grouped = useMemo(() => {
    const today = todayISO();
    const yesterday = yesterdayISO();
    const map = new Map<
      string,
      { date: string; label: string; net: number; items: Transaction[] }
    >();
    for (const t of visibleSlice) {
      let g = map.get(t.occurred_on);
      if (!g) {
        g = {
          date: t.occurred_on,
          label: formatGroupDate(t.occurred_on, today, yesterday),
          net: 0,
          items: [],
        };
        map.set(t.occurred_on, g);
      }
      g.net += t.type === "income" ? t.amount : -t.amount;
      g.items.push(t);
    }
    return Array.from(map.values());
  }, [visibleSlice]);

  const defaultCategories =
    form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const formCategories = useMemo(
    () => [
      ...defaultCategories,
      ...customCategories
        .filter((c) => c.kind === form.type && !defaultCategories.includes(c.name))
        .map((c) => c.name),
    ],
    [defaultCategories, customCategories, form.type],
  );

  const exportRows = useMemo(
    () => (toolsOpen ? filterByRange(txs, exportRange, exportFrom, exportTo) : []),
    [toolsOpen, txs, exportRange, exportFrom, exportTo],
  );

  const error = localError || storeError;
  const activeRecurringCount = recurring.filter((r) => r.active).length;

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold tracking-tight sm:text-2xl">Transaksi</h1>
          <p className="text-xs muted">
            {shown.length} catatan{hasFilters ? " cocok" : ""}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRecurringOpen(true)}
            className="btn btn-subtle !px-2.5 !py-2 !text-xs"
            title="Transaksi berulang"
          >
            <RepeatIcon className="size-4" />
            <span className="hidden sm:inline">Berulang</span>
            {activeRecurringCount > 0 && (
              <span className="rounded-full bg-[var(--brand-soft)] px-1.5 text-[10px] font-bold text-[var(--brand-strong)]">
                {activeRecurringCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setImportMsg(null);
              setToolsOpen(true);
            }}
            className="btn btn-subtle !px-2.5 !py-2 !text-xs"
            title="Export & Import"
          >
            <DownloadIcon className="size-4" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <button
            type="button"
            onClick={openNew}
            className="btn btn-primary !px-3 !py-2 !text-xs sm:!px-4 sm:!text-sm"
          >
            <PlusIcon className="size-4" />
            <span>Tambah</span>
          </button>
        </div>
      </header>

      {/* Compact 3-column Summary Strip */}
      <section className="card grid grid-cols-3 divide-x divide-[var(--border)] py-3 text-center">
        <div className="px-2">
          <p className="text-[11px] muted">Masuk</p>
          <p className="mt-0.5 truncate text-xs font-bold tabular text-[var(--income-text)] sm:text-sm">
            {formatCompactIDR(income)}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] muted">Keluar</p>
          <p className="mt-0.5 truncate text-xs font-bold tabular text-[var(--expense-text)] sm:text-sm">
            {formatCompactIDR(expense)}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] muted">Selisih</p>
          <p className="mt-0.5 truncate text-xs font-bold tabular sm:text-sm">
            {formatCompactIDR(income - expense)}
          </p>
        </div>
      </section>

      {/* Search + Quick Type Chips + Filter Toggle */}
      <section className="space-y-2.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Cari catatan atau kategori..."
              className="input !pl-9"
              aria-label="Cari transaksi"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className={`btn shrink-0 !px-3 ${
              extraFilterCount > 0 || filtersOpen
                ? "border-transparent bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                : "btn-ghost"
            }`}
            aria-label="Filter tanggal & kategori"
          >
            <SlidersIcon className="size-4" />
            {extraFilterCount > 0 && (
              <span className="text-xs font-bold">{extraFilterCount}</span>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(
              [
                ["all", "Semua"],
                ["expense", "Keluar"],
                ["income", "Masuk"],
              ] as [Filter, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setFilter(value);
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-pressed={filter === value}
                className="chip"
              >
                {label}
              </button>
            ))}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDateFrom("");
                setDateTo("");
                setCategoryFilter("all");
                setFilter("all");
                setVisibleCount(PAGE_SIZE);
              }}
              className="text-xs font-semibold text-[var(--brand-strong)] hover:underline"
            >
              Reset
            </button>
          )}
        </div>

        {filtersOpen && (
          <div className="card grid grid-cols-2 gap-3 p-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="filter-from" className="label">
                Dari tanggal
              </label>
              <input
                id="filter-from"
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="filter-to" className="label">
                Sampai tanggal
              </label>
              <input
                id="filter-to"
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="input"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="filter-category" className="label">
                Kategori
              </label>
              <select
                id="filter-category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="select"
              >
                <option value="all">Semua kategori</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </section>

      {/* Date-Grouped Transaction List */}
      {error ? (
        <ErrorBox
          message={error}
          onRetry={() => {
            setLocalError(null);
            refreshAll();
          }}
        />
      ) : loading ? (
        <LoadingList rows={5} />
      ) : shown.length === 0 ? (
        <EmptyState
          title={
            hasFilters ? "Tidak ada transaksi yang cocok" : "Belum ada transaksi"
          }
          description={
            hasFilters
              ? "Coba ubah kata kunci atau filter tanggal."
              : "Catat pemasukan atau pengeluaran supaya saldo selalu akurat."
          }
          action={
            <button type="button" onClick={openNew} className="btn btn-primary">
              <PlusIcon className="size-4" />
              Catat transaksi
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <section key={group.date}>
              <div className="mb-1.5 flex items-center justify-between px-1">
                <h2 className="text-xs font-bold uppercase tracking-wide muted">
                  {group.label}
                </h2>
                <span className="text-xs font-semibold tabular muted">
                  {group.net >= 0 ? "+" : ""}
                  {formatIDR(group.net)}
                </span>
              </div>
              <ul className="card divide-y divide-[var(--border)] overflow-hidden">
                {group.items.map((t) => {
                  const isInc = t.type === "income";
                  const acc = t.account_id ? accountName.get(t.account_id) : null;
                  return (
                    <li
                      key={t.id}
                      className="cv-auto flex items-center gap-3 px-3.5 py-3 hover:bg-[var(--hover)]"
                    >
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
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
                          </p>
                          {(t.note || acc) && (
                            <p className="truncate text-xs muted">
                              {t.note}
                              {t.note && acc ? " · " : ""}
                              {acc}
                            </p>
                          )}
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
                      </button>

                      <button
                        type="button"
                        onClick={() => remove(t)}
                        className="grid size-8 shrink-0 place-items-center rounded-lg muted hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        aria-label={`Hapus transaksi ${t.category}`}
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}

          {visibleCount < shown.length && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="btn btn-subtle w-full sm:w-auto"
              >
                Tampilkan lebih banyak ({shown.length - visibleCount} lagi)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Transaction Sheet */}
      <Modal
        open={open}
        title={form.id ? "Edit transaksi" : "Tambah transaksi"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={save} className="space-y-4">
          <div className="segmented">
            {(
              [
                ["expense", "Uang keluar"],
                ["income", "Uang masuk"],
              ] as [TxType, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setType(value)}
                aria-pressed={form.type === value}
              >
                {label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="amount" className="label">
              Jumlah (Rp)
            </label>
            <input
              id="amount"
              type="text"
              inputMode="numeric"
              required
              autoFocus={!form.id}
              value={form.amount}
              onChange={(e) =>
                setForm((f) => ({ ...f, amount: formatAmountInput(e.target.value) }))
              }
              placeholder="Contoh: 50.000"
              className="input !text-lg font-bold tabular"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="category" className="label">
                  Kategori
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCatError(null);
                    setCatOpen(true);
                  }}
                  className="mb-1 text-xs font-semibold text-[var(--brand-strong)] hover:underline"
                >
                  Kelola
                </button>
              </div>
              <select
                id="category"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="select"
              >
                {formCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="date" className="label">
                Tanggal
              </label>
              <input
                id="date"
                type="date"
                required
                value={form.occurred_on}
                onChange={(e) =>
                  setForm((f) => ({ ...f, occurred_on: e.target.value }))
                }
                className="input"
              />
            </div>
          </div>

          {accounts.length > 0 && (
            <div>
              <label htmlFor="account" className="label">
                Dompet (opsional)
              </label>
              <select
                id="account"
                value={form.account_id}
                onChange={(e) =>
                  setForm((f) => ({ ...f, account_id: e.target.value }))
                }
                className="select"
              >
                <option value="">Tanpa dompet</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="note" className="label">
              Catatan (opsional)
            </label>
            <input
              id="note"
              type="text"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Contoh: makan siang tim"
              className="input"
              maxLength={120}
            />
          </div>

          {formError && (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {formError}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn btn-subtle flex-1"
            >
              Batal
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Recurring Rules Sheet */}
      <Modal
        open={recurringOpen}
        title="Transaksi berulang"
        onClose={() => setRecurringOpen(false)}
      >
        <RecurringCard
          customCategories={customCategories}
          onChanged={refreshTransactions}
          embedded
        />
      </Modal>

      {/* Export & Import Sheet */}
      <Modal
        open={toolsOpen}
        title="Export & Import"
        onClose={() => setToolsOpen(false)}
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="export-range" className="label">
              Rentang data export
            </label>
            <select
              id="export-range"
              value={exportRange}
              onChange={(e) => setExportRange(e.target.value as ExportRange)}
              className="select"
            >
              {EXPORT_RANGES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {exportRange === "custom" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="export-from" className="label">
                  Dari
                </label>
                <input
                  id="export-from"
                  type="date"
                  value={exportFrom}
                  max={exportTo || undefined}
                  onChange={(e) => setExportFrom(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="export-to" className="label">
                  Sampai
                </label>
                <input
                  id="export-to"
                  type="date"
                  value={exportTo}
                  min={exportFrom || undefined}
                  onChange={(e) => setExportTo(e.target.value)}
                  className="input"
                />
              </div>
            </div>
          )}

          <p className="text-xs muted">
            {exportRows.length} transaksi siap diunduh
          </p>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => exportCsv(exportRows)}
              disabled={exportRows.length === 0}
              className="btn btn-primary"
            >
              Unduh CSV / Excel
            </button>
            <button
              type="button"
              onClick={() =>
                exportPdf(exportRows, rangeLabel(exportRange, exportFrom, exportTo))
              }
              disabled={exportRows.length === 0}
              className="btn btn-subtle"
            >
              Cetak PDF
            </button>
          </div>

          <div className="border-t border-[var(--border)] pt-4">
            <p className="label">Impor dari CSV</p>
            <label className="btn btn-ghost w-full cursor-pointer">
              Pilih file CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleImport}
                className="hidden"
              />
            </label>
            {importMsg && (
              <p className="mt-2 text-xs font-medium text-[var(--brand-strong)]">
                {importMsg}
              </p>
            )}
          </div>
        </div>
      </Modal>

      <ManageCategoriesModal
        open={catOpen}
        onClose={() => setCatOpen(false)}
        categories={customCategories}
        onAdd={addCategory}
        onDelete={deleteCategory}
        error={catError}
      />
    </div>
  );
}
