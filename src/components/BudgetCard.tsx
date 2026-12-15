"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
import { Modal } from "@/components/Modal";
import type { Budget } from "@/lib/types";

export function BudgetCard({
  budgets,
  spent,
  categories,
  onSaved,
}: {
  budgets: Budget[];
  spent: Record<string, number>;
  categories: string[];
  onSaved: () => void;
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
      const { error } = await supabase
        .from("budgets")
        .upsert(rows, { onConflict: "user_id,category" });
      if (error) {
        setError("Gagal menyimpan anggaran.");
        setSaving(false);
        return;
      }
    }
    if (zeroed.length > 0) {
      const { error } = await supabase
        .from("budgets")
        .delete()
        .in("category", zeroed);
      if (error) {
        setError("Gagal menghapus anggaran.");
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setOpen(false);
    onSaved();
  }

  const active = budgets
    .map((b) => ({ ...b, spent: spent[b.category] ?? 0 }))
    .sort((a, b) => b.spent / b.amount - a.spent / a.amount);

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">Anggaran bulan ini</h2>
        <button
          type="button"
          onClick={openEdit}
          className="text-xs font-medium text-[var(--brand-strong)] hover:underline"
        >
          Atur
        </button>
      </div>

      {active.length === 0 ? (
        <p className="py-4 text-sm muted">
          Belum ada anggaran. Tekan “Atur” untuk menetapkan limit per kategori.
        </p>
      ) : (
        <ul className="space-y-3">
          {active.map((b) => {
            const over = b.spent > b.amount;
            const pct = Math.min(100, Math.round((b.spent / b.amount) * 100));
            return (
              <li key={b.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium">{b.category}</span>
                  <span
                    className={`tabular ${
                      over
                        ? "text-[var(--expense-text)]"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {formatIDR(b.spent)} / {formatIDR(b.amount)}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className={`h-full rounded-full ${
                      over ? "bg-[var(--expense-text)]" : "bg-[var(--income-text)]"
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
          <p className="text-sm muted">
            Isi limit per kategori (kosongkan untuk menghapus). Anggaran berlaku
            setiap bulan.
          </p>
          <div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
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
    </section>
  );
}
