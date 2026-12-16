"use client";

import { memo, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
import { Modal } from "@/components/Modal";
import type { Budget } from "@/lib/types";

export const BudgetCard = memo(function BudgetCard({
  budgets,
  spent,
  categories,
  onSaved,
  embedded = false,
}: {
  budgets: Budget[];
  spent: Record<string, number>;
  categories: string[];
  onSaved: () => void;
  embedded?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});

  function openEdit() {
    const next: Record<string, string> = {};
    for (const c of categories) {
      const b = budgets.find((x) => x.category === c);
      next[c] = b ? formatAmountInput(String(b.amount)) : "";
    }
    setDraft(next);
    setError(null);
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const rows: { category: string; amount: number }[] = [];
    const zeroed: string[] = [];
    for (const c of categories) {
      const amount = parseAmountInput(draft[c] ?? "");
      const had = budgets.some((b) => b.category === c);
      if (amount > 0) rows.push({ category: c, amount: Math.round(amount) });
      else if (had) zeroed.push(c);
    }

    const supabase = createClient();
    if (rows.length > 0) {
      const { error: err } = await supabase
        .from("budgets")
        .upsert(rows, { onConflict: "user_id,category" });
      if (err) {
        setError("Gagal menyimpan anggaran.");
        setSaving(false);
        return;
      }
    }
    if (zeroed.length > 0) {
      const { error: err } = await supabase
        .from("budgets")
        .delete()
        .in("category", zeroed);
      if (err) {
        setError("Gagal menghapus anggaran.");
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setOpen(false);
    onSaved();
  }

  const active = useMemo(
    () =>
      budgets
        .map((b) => ({ ...b, spent: spent[b.category] ?? 0 }))
        .sort((a, b) => b.spent / b.amount - a.spent / a.amount),
    [budgets, spent],
  );

  const content = (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide muted">
          {active.length > 0 ? `${active.length} kategori dipantau` : "Limit bulanan"}
        </p>
        <button
          type="button"
          onClick={openEdit}
          className="text-xs font-semibold text-[var(--brand-strong)] hover:underline"
        >
          Atur limit
        </button>
      </div>

      {active.length === 0 ? (
        <div className="py-6 text-center">
          <p className="text-sm muted">
            Belum ada anggaran. Tetapkan limit per kategori agar pengeluaran terkendali.
          </p>
          <button
            type="button"
            onClick={openEdit}
            className="btn btn-subtle mt-3 !py-1.5 !text-xs"
          >
            Atur anggaran
          </button>
        </div>
      ) : (
        <ul className="space-y-3.5">
          {active.map((b) => {
            const over = b.spent > b.amount;
            const warn = !over && b.spent / b.amount >= 0.8;
            const pct = Math.min(100, Math.round((b.spent / b.amount) * 100));
            return (
              <li key={b.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium">{b.category}</span>
                  <span
                    className={`shrink-0 text-xs font-semibold tabular ${
                      over
                        ? "text-[var(--expense-text)]"
                        : warn
                          ? "text-[var(--amber)]"
                          : "muted"
                    }`}
                  >
                    {formatIDR(b.spent)} / {formatIDR(b.amount)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className={`h-full rounded-full ${
                      over
                        ? "bg-[var(--expense-text)]"
                        : warn
                          ? "bg-[var(--amber)]"
                          : "bg-[var(--income-text)]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal open={open} title="Atur anggaran bulanan" onClose={() => setOpen(false)}>
        <form onSubmit={save} className="space-y-4">
          <p className="text-xs muted">
            Isi limit per kategori (kosongkan untuk menghapus). Berlaku setiap bulan.
          </p>
          <div className="space-y-3">
            {categories.map((c) => (
              <div key={c}>
                <label htmlFor={`budget-${c}`} className="label">
                  {c}
                </label>
                <input
                  id={`budget-${c}`}
                  type="text"
                  inputMode="numeric"
                  value={draft[c] ?? ""}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      [c]: formatAmountInput(e.target.value),
                    }))
                  }
                  placeholder="Tanpa limit"
                  className="input"
                />
              </div>
            ))}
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
    </>
  );

  if (embedded) return <div>{content}</div>;
  return <section className="card p-4 sm:p-5">{content}</section>;
});
