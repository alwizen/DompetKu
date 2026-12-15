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
import { Modal } from "@/components/Modal";
import { PlusIcon, EditIcon, TrashIcon } from "@/components/icons";
import type {
  Category,
  RecurringFrequency,
  RecurringTransaction,
  TxType,
} from "@/lib/types";

interface RuleForm {
  id: string | null;
  type: TxType;
  amount: string;
  category: string;
  note: string;
  frequency: RecurringFrequency;
  next_date: string;
}

const FREQ_LABEL: Record<RecurringFrequency, string> = {
  weekly: "Mingguan",
  monthly: "Bulanan",
};

export function RecurringCard({
  customCategories,
  onChanged,
}: {
  customCategories: Category[];
  onChanged: () => void;
}) {
  const [rules, setRules] = useState<RecurringTransaction[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<RuleForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("recurring_transactions")
      .select("*")
      .order("created_at", { ascending: false });
    setRules(data ?? []);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data awal
    load();
  }, [load]);

  function openNew() {
    setForm({
      id: null,
      type: "expense",
      amount: "",
      category: EXPENSE_CATEGORIES[0],
      note: "",
      frequency: "monthly",
      next_date: todayISO(),
    });
    setError(null);
    setOpen(true);
  }

  function openEdit(r: RecurringTransaction) {
    setForm({
      id: r.id,
      type: r.type,
      amount: formatAmountInput(String(r.amount)),
      category: r.category,
      note: r.note ?? "",
      frequency: r.frequency,
      next_date: r.next_date,
    });
    setError(null);
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const amount = parseAmountInput(form.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Jumlah harus lebih dari 0.");
      return;
    }
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const payload = {
      type: form.type,
      amount: Math.round(amount),
      category: form.category,
      note: form.note.trim() || null,
      frequency: form.frequency,
      next_date: form.next_date,
    };
    const res = form.id
      ? await supabase.from("recurring_transactions").update(payload).eq("id", form.id)
      : await supabase.from("recurring_transactions").insert({ ...payload, active: true });
    if (res.error) {
      setError("Gagal menyimpan. Coba lagi.");
      setSaving(false);
      return;
    }
    setSaving(false);
    setOpen(false);
    await load();
    onChanged();
  }

  async function toggle(r: RecurringTransaction) {
    const supabase = createClient();
    await supabase
      .from("recurring_transactions")
      .update({ active: !r.active })
      .eq("id", r.id);
    load();
    onChanged();
  }

  async function remove(r: RecurringTransaction) {
    if (!window.confirm(`Hapus transaksi berulang "${r.category}"?`)) return;
    const supabase = createClient();
    await supabase.from("recurring_transactions").delete().eq("id", r.id);
    load();
  }

  const categories = form
    ? [
        ...(form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
        ...customCategories.filter((c) => c.kind === form.type).map((c) => c.name),
      ]
    : [];

  function setType(type: TxType) {
    const list = [
      ...(type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES),
      ...customCategories.filter((c) => c.kind === type).map((c) => c.name),
    ];
    setForm((f) =>
      f
        ? {
            ...f,
            type,
            category: list.includes(f.category) ? f.category : list[0],
          }
        : f,
    );
  }

  return (
    <section className="card p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-semibold">Transaksi berulang</h2>
        <button type="button" onClick={openNew} className="btn btn-ghost !px-3 !py-1.5 !text-xs">
          <PlusIcon className="size-4" />
          Tambah
        </button>
      </div>

      {rules.length === 0 ? (
        <p className="text-sm muted">
          Belum ada aturan berulang. Tambahkan untuk mencatat gaji, sewa, atau
          langganan otomatis tiap periode.
        </p>
      ) : (
        <ul className="space-y-2">
          {rules.map((r) => (
            <li
              key={r.id}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 ${
                r.active ? "bg-[var(--surface-2)]" : "opacity-60"
              }`}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {r.category}
                  {r.note ? <span className="font-normal muted"> · {r.note}</span> : null}
                </p>
                <p className="text-xs muted">
                  {FREQ_LABEL[r.frequency]} · berikutnya {formatDate(r.next_date)}
                </p>
              </div>
              <span
                className={`shrink-0 text-sm font-semibold tabular ${
                  r.type === "income"
                    ? "text-[var(--income-text)]"
                    : "text-[var(--expense-text)]"
                }`}
              >
                {r.type === "income" ? "+" : "-"}
                {formatIDR(r.amount)}
              </span>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => toggle(r)}
                  className="btn !border-0 !p-1.5 text-xs"
                  aria-label={r.active ? "Nonaktifkan" : "Aktifkan"}
                >
                  {r.active ? "Pause" : "Aktif"}
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(r)}
                  className="btn !border-0 !p-1.5"
                  aria-label="Edit aturan"
                >
                  <EditIcon className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  className="btn !border-0 !p-1.5 text-[var(--muted)] hover:text-[var(--danger)]"
                  aria-label="Hapus aturan"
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
        title={form?.id ? "Edit transaksi berulang" : "Tambah transaksi berulang"}
        onClose={() => setOpen(false)}
      >
        {form && (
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
              <label htmlFor="rule-amount" className="label">
                Jumlah (Rp)
              </label>
              <input
                id="rule-amount"
                type="text"
                inputMode="numeric"
                required
                value={form.amount}
                onChange={(e) =>
                  setForm((f) =>
                    f ? { ...f, amount: formatAmountInput(e.target.value) } : f,
                  )
                }
                placeholder="Contoh: 50.000"
                className="input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rule-category" className="label">
                  Kategori
                </label>
                <select
                  id="rule-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((f) => (f ? { ...f, category: e.target.value } : f))
                  }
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
                <label htmlFor="rule-frequency" className="label">
                  Frekuensi
                </label>
                <select
                  id="rule-frequency"
                  value={form.frequency}
                  onChange={(e) =>
                    setForm((f) =>
                      f
                        ? { ...f, frequency: e.target.value as RecurringFrequency }
                        : f,
                    )
                  }
                  className="select"
                >
                  <option value="monthly">Bulanan</option>
                  <option value="weekly">Mingguan</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rule-next" className="label">
                Tanggal berikutnya
              </label>
              <input
                id="rule-next"
                type="date"
                required
                value={form.next_date}
                onChange={(e) =>
                  setForm((f) => (f ? { ...f, next_date: e.target.value } : f))
                }
                className="input"
              />
            </div>

            <div>
              <label htmlFor="rule-note" className="label">
                Catatan (opsional)
              </label>
              <input
                id="rule-note"
                type="text"
                maxLength={120}
                value={form.note}
                onChange={(e) =>
                  setForm((f) => (f ? { ...f, note: e.target.value } : f))
                }
                className="input"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm text-[var(--danger)]">
                {error}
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
        )}
      </Modal>
    </section>
  );
}
