"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatDate,
  todayISO,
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
import type { Transaction, TxType, Category, Account } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { ManageCategoriesModal } from "@/components/ManageCategoriesModal";
import { RecurringCard } from "@/components/RecurringCard";
import { runRecurring } from "@/lib/recurring";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import { PlusIcon, SwapIcon, TrashIcon, EditIcon } from "@/components/icons";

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
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [customCategories, setCustomCategories] = useState<Category[]>([]);
  const [catOpen, setCatOpen] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  const [exportRange, setExportRange] = useState<ExportRange>("30d");
  const [exportFrom, setExportFrom] = useState(todayISO());
  const [exportTo, setExportTo] = useState(todayISO());
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    await runRecurring(supabase);
    const [txRes, accRes] = await Promise.all([
      supabase
        .from("transactions")
        .select("*")
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase.from("accounts").select("*").order("created_at", { ascending: true }),
    ]);
    if (txRes.error) {
      setError("Gagal memuat transaksi.");
      setLoading(false);
      return;
    }
    setError(null);
    setTxs(txRes.data ?? []);
    setAccounts(accRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data awal
    load();
  }, [load]);

  const loadCategories = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: true });
    setCustomCategories(data ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data awal
    loadCategories();
  }, [loadCategories]);

  async function addCategory(kind: TxType, name: string) {
    setCatError(null);
    const supabase = createClient();
    const { error } = await supabase.from("categories").insert({ kind, name });
    if (error) {
      setCatError("Gagal menambah kategori. Coba lagi.");
      return;
    }
    loadCategories();
  }

  async function deleteCategory(id: string) {
    setCatError(null);
    const supabase = createClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      setCatError("Gagal menghapus kategori.");
      return;
    }
    loadCategories();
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
    load();
  }

  function openNew() {
    setForm(emptyForm());
    setFormError(null);
    setOpen(true);
  }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("new") === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- buka form dari tombol dashboard
      openNew();
    }
  }, []);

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
    load();
  }

  async function remove(t: Transaction) {
    if (!window.confirm("Hapus transaksi ini? Tindakan ini tidak bisa dibatalkan."))
      return;
    const supabase = createClient();
    const { error } = await supabase.from("transactions").delete().eq("id", t.id);
    if (error) {
      setError("Gagal menghapus transaksi.");
      return;
    }
    setTxs((prev) => prev.filter((x) => x.id !== t.id));
  }

  const allCategories = Array.from(new Set(txs.map((t) => t.category))).sort();
  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const hasFilters =
    search !== "" ||
    dateFrom !== "" ||
    dateTo !== "" ||
    categoryFilter !== "all" ||
    filter !== "all";

  const shown = txs.filter((t) => {
    if (filter !== "all" && t.type !== filter) return false;
    if (categoryFilter !== "all" && t.category !== categoryFilter) return false;
    if (dateFrom && t.occurred_on < dateFrom) return false;
    if (dateTo && t.occurred_on > dateTo) return false;
    if (search) {
      const q = search.toLowerCase();
      if (
        !t.category.toLowerCase().includes(q) &&
        !(t.note ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });
  const income = shown.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expense = shown.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const defaultCategories =
    form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const categories = [
    ...defaultCategories,
    ...customCategories
      .filter((c) => c.kind === form.type && !defaultCategories.includes(c.name))
      .map((c) => c.name),
  ];
  const exportRows = filterByRange(txs, exportRange, exportFrom, exportTo);

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transaksi</h1>
          <p className="mt-1 text-sm muted">Semua uang masuk dan keluar.</p>
        </div>
        <button type="button" onClick={openNew} className="btn btn-primary">
          <PlusIcon className="size-4" />
          <span className="hidden sm:inline">Tambah</span>
        </button>
      </header>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="card flex items-center justify-between gap-2 p-3 sm:block">
          <p className="text-xs muted">Masuk</p>
          <p className="text-sm font-semibold tabular text-[var(--income-text)] sm:mt-1">
            {formatIDR(income)}
          </p>
        </div>
        <div className="card flex items-center justify-between gap-2 p-3 sm:block">
          <p className="text-xs muted">Keluar</p>
          <p className="text-sm font-semibold tabular text-[var(--expense-text)] sm:mt-1">
            {formatIDR(expense)}
          </p>
        </div>
        <div className="card flex items-center justify-between gap-2 p-3 sm:block">
          <p className="text-xs muted">Selisih</p>
          <p className="text-sm font-semibold tabular sm:mt-1">
            {formatIDR(income - expense)}
          </p>
        </div>
      </div>

      <div className="segmented">
        {(
          [
            ["all", "Semua"],
            ["income", "Masuk"],
            ["expense", "Keluar"],
          ] as [Filter, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="card p-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari catatan atau kategori..."
          className="input"
          aria-label="Cari transaksi"
        />
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="filter-from" className="label">
              Dari tanggal
            </label>
            <input
              id="filter-from"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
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
              onChange={(e) => setDateTo(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label htmlFor="filter-category" className="label">
              Kategori
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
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
        {hasFilters && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDateFrom("");
                setDateTo("");
                setCategoryFilter("all");
                setFilter("all");
              }}
              className="text-xs font-medium text-[var(--brand-strong)] hover:underline"
            >
              Reset filter
            </button>
          </div>
        )}
      </section>

      <section className="card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[10rem] flex-1">
            <label htmlFor="export-range" className="label">
              Export rentang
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
            <>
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
                  className="input !w-auto"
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
                  className="input !w-auto"
                />
              </div>
            </>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => exportCsv(exportRows)}
              disabled={exportRows.length === 0}
              className="btn btn-ghost"
            >
              Excel
            </button>
            <button
              type="button"
              onClick={() => exportPdf(exportRows, rangeLabel(exportRange, exportFrom, exportTo))}
              disabled={exportRows.length === 0}
              className="btn btn-ghost"
            >
              PDF
            </button>
            <label className="btn btn-ghost cursor-pointer">
              Import
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>
        </div>
        <p className="mt-3 text-xs muted">
          {exportRows.length} transaksi siap diunduh
        </p>
        {importMsg && (
          <p className="mt-2 text-xs text-[var(--brand-strong)]">{importMsg}</p>
        )}
      </section>

      <RecurringCard customCategories={customCategories} onChanged={load} />

      {error ? (
        <ErrorBox
          message={error}
          onRetry={() => {
            setLoading(true);
            load();
          }}
        />
      ) : loading ? (
        <LoadingList />
      ) : shown.length === 0 ? (
        <EmptyState
          title={
            hasFilters
              ? "Tidak ada transaksi yang cocok"
              : "Belum ada transaksi"
          }
          description={
            hasFilters
              ? "Coba ubah kata kunci atau rentang tanggal."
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
        <ul className="card divide-y divide-[var(--border)] overflow-hidden">
          {shown.map((t) => (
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
                  {t.note ? <span className="font-normal muted"> · {t.note}</span> : null}
                </p>
                <p className="text-xs muted">
                  {formatDate(t.occurred_on)}
                  {t.account_id
                    ? ` · ${accountName.get(t.account_id) ?? ""}`
                    : ""}
                </p>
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
              <div className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => openEdit(t)}
                  className="btn btn-ghost !border-0 !p-2"
                  aria-label={`Edit transaksi ${t.category}`}
                >
                  <EditIcon className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(t)}
                  className="btn !border-0 !p-2 text-[var(--muted)] hover:text-[var(--danger)]"
                  aria-label={`Hapus transaksi ${t.category}`}
                >
                  <TrashIcon className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={open}
        title={form.id ? "Edit transaksi" : "Tambah transaksi"}
        onClose={() => setOpen(false)}
      >
        <form onSubmit={save} className="space-y-4">
          <div className="segmented">
            {(
              [
                ["income", "Uang masuk"],
                ["expense", "Uang keluar"],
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
              value={form.amount}
              onChange={(e) =>
                setForm((f) => ({ ...f, amount: formatAmountInput(e.target.value) }))
              }
              placeholder="Contoh: 50.000"
              className="input"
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
                  className="mb-1 text-xs font-medium text-[var(--brand-strong)] hover:underline"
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
                {categories.map((c) => (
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
              className="btn btn-ghost flex-1"
            >
              Batal
            </button>
            <button type="submit" disabled={saving} className="btn btn-primary flex-1">
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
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
