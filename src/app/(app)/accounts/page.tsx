"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
import type { Account, AccountKind, Transaction } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import { PlusIcon, EditIcon, TrashIcon, WalletIcon } from "@/components/icons";

const KIND_LABEL: Record<AccountKind, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-wallet",
  other: "Lainnya",
};

interface AccountForm {
  id: string | null;
  name: string;
  kind: AccountKind;
  initial_balance: string;
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [txs, setTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<AccountForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [accRes, txRes] = await Promise.all([
      supabase.from("accounts").select("*").order("created_at", { ascending: true }),
      supabase.from("transactions").select("*"),
    ]);
    if (accRes.error || txRes.error) {
      setError("Gagal memuat data dompet.");
      setLoading(false);
      return;
    }
    setError(null);
    setAccounts(accRes.data ?? []);
    setTxs(txRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data awal
    load();
  }, [load]);

  function openNew() {
    setForm({ id: null, name: "", kind: "cash", initial_balance: "" });
    setFormError(null);
    setOpen(true);
  }

  function openEdit(a: Account) {
    setForm({
      id: a.id,
      name: a.name,
      kind: a.kind,
      initial_balance: a.initial_balance
        ? formatAmountInput(String(a.initial_balance))
        : "",
    });
    setFormError(null);
    setOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.name.trim()) {
      setFormError("Nama dompet harus diisi.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const supabase = createClient();
    const payload = {
      name: form.name.trim(),
      kind: form.kind,
      initial_balance: Math.round(parseAmountInput(form.initial_balance)),
    };
    const res = form.id
      ? await supabase.from("accounts").update(payload).eq("id", form.id)
      : await supabase.from("accounts").insert(payload);
    if (res.error) {
      setFormError("Gagal menyimpan dompet. Coba lagi.");
      setSaving(false);
      return;
    }
    setSaving(false);
    setOpen(false);
    load();
  }

  async function remove(a: Account) {
    if (
      !window.confirm(
        `Hapus dompet "${a.name}"? Transaksi terkait tetap ada, tapi tidak lagi terhubung ke dompet ini.`,
      )
    )
      return;
    const supabase = createClient();
    const { error } = await supabase.from("accounts").delete().eq("id", a.id);
    if (error) {
      setError("Gagal menghapus dompet.");
      return;
    }
    load();
  }

  const balances = new Map<string, number>();
  for (const a of accounts) balances.set(a.id, a.initial_balance);
  for (const t of txs) {
    if (!t.account_id) continue;
    const cur = balances.get(t.account_id) ?? 0;
    balances.set(t.account_id, cur + (t.type === "income" ? t.amount : -t.amount));
  }
  const total = accounts.reduce((s, a) => s + (balances.get(a.id) ?? 0), 0);

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dompet</h1>
          <p className="mt-1 text-sm muted">Kelola saldo tiap akun dan dompet.</p>
        </div>
        <button type="button" onClick={openNew} className="btn btn-primary">
          <PlusIcon className="size-4" />
          <span className="hidden sm:inline">Tambah</span>
        </button>
      </header>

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
      ) : accounts.length === 0 ? (
        <EmptyState
          title="Belum ada dompet"
          description="Tambahkan dompet atau akun (tunai, bank, e-wallet) untuk memisahkan saldo."
          action={
            <button type="button" onClick={openNew} className="btn btn-primary">
              Tambah dompet
            </button>
          }
        />
      ) : (
        <>
          <section className="clay-brand p-6 text-white">
            <p className="text-sm text-white/75">Total saldo dompet</p>
            <p className="mt-1 text-3xl font-bold tabular sm:text-4xl">
              {formatIDR(total)}
            </p>
          </section>

          <ul className="space-y-3">
            {accounts.map((a) => (
              <li key={a.id} className="card flex items-center gap-3 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                  <WalletIcon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{a.name}</p>
                  <p className="text-xs muted">{KIND_LABEL[a.kind]}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular">
                  {formatIDR(balances.get(a.id) ?? 0)}
                </p>
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => openEdit(a)}
                    className="btn !border-0 !p-2"
                    aria-label={`Edit ${a.name}`}
                  >
                    <EditIcon className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(a)}
                    className="btn !border-0 !p-2 text-[var(--muted)] hover:text-[var(--danger)]"
                    aria-label={`Hapus ${a.name}`}
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal
        open={open}
        title={form?.id ? "Edit dompet" : "Tambah dompet"}
        onClose={() => setOpen(false)}
      >
        {form && (
          <form onSubmit={save} className="space-y-4">
            <div>
              <label htmlFor="acc-name" className="label">
                Nama dompet
              </label>
              <input
                id="acc-name"
                type="text"
                required
                maxLength={60}
                value={form.name}
                onChange={(e) =>
                  setForm((f) => (f ? { ...f, name: e.target.value } : f))
                }
                placeholder="Contoh: BCA / GoPay / Tunai"
                className="input"
              />
            </div>

            <div>
              <label htmlFor="acc-kind" className="label">
                Jenis
              </label>
              <select
                id="acc-kind"
                value={form.kind}
                onChange={(e) =>
                  setForm((f) =>
                    f ? { ...f, kind: e.target.value as AccountKind } : f,
                  )
                }
                className="select"
              >
                {(Object.keys(KIND_LABEL) as AccountKind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="acc-balance" className="label">
                Saldo awal (opsional)
              </label>
              <input
                id="acc-balance"
                type="text"
                inputMode="numeric"
                value={form.initial_balance}
                onChange={(e) =>
                  setForm((f) =>
                    f
                      ? { ...f, initial_balance: formatAmountInput(e.target.value) }
                      : f,
                  )
                }
                placeholder="0"
                className="input"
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
        )}
      </Modal>
    </div>
  );
}
