"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  todayISO,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { useWalletData } from "@/lib/wallet-store";
import type { Transaction, TxType } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { ManageCategoriesModal } from "@/components/ManageCategoriesModal";

interface FormState {
  id: string | null;
  type: TxType;
  amount: string;
  category: string;
  note: string;
  occurred_on: string;
  account_id: string;
}

function buildForm(tx: Transaction | null): FormState {
  if (tx) {
    return {
      id: tx.id,
      type: tx.type,
      amount: formatAmountInput(String(tx.amount)),
      category: tx.category,
      note: tx.note ?? "",
      occurred_on: tx.occurred_on,
      account_id: tx.account_id ?? "",
    };
  }
  return {
    id: null,
    type: "expense",
    amount: "",
    category: EXPENSE_CATEGORIES[0],
    note: "",
    occurred_on: todayISO(),
    account_id: "",
  };
}

export function TransactionModal({
  open,
  transaction = null,
  onClose,
}: {
  open: boolean;
  transaction?: Transaction | null;
  onClose: () => void;
}) {
  const {
    accounts,
    categories: customCategories,
    refreshTransactions,
    refreshCategories,
  } = useWalletData();

  const [form, setForm] = useState<FormState>(() => buildForm(transaction));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [catError, setCatError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync form when modal opens
    setForm(buildForm(transaction));
    setFormError(null);
  }, [open, transaction]);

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
    onClose();
    refreshTransactions();
  }

  return (
    <>
      <Modal
        open={open}
        title={form.id ? "Edit transaksi" : "Catat transaksi"}
        onClose={onClose}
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
            <label htmlFor="tx-amount" className="label">
              Jumlah (Rp)
            </label>
            <input
              id="tx-amount"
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
                <label htmlFor="tx-category" className="label">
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
                id="tx-category"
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
              <label htmlFor="tx-date" className="label">
                Tanggal
              </label>
              <input
                id="tx-date"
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
              <label htmlFor="tx-account" className="label">
                Dompet (opsional)
              </label>
              <select
                id="tx-account"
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
            <label htmlFor="tx-note" className="label">
              Catatan (opsional)
            </label>
            <input
              id="tx-note"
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
              onClick={onClose}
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

      <ManageCategoriesModal
        open={catOpen}
        onClose={() => setCatOpen(false)}
        categories={customCategories}
        onAdd={addCategory}
        onDelete={deleteCategory}
        error={catError}
      />
    </>
  );
}
