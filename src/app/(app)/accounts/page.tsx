"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
import { useWalletData } from "@/lib/wallet-store";
import type { Account, AccountKind } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import { PlusIcon, EditIcon, TrashIcon, WalletIcon } from "@/components/icons";

const KIND_LABEL: Record<AccountKind, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-wallet",
  other: "Lainnya",
};

const KIND_STYLE: Record<AccountKind, string> = {
  cash: "bg-[var(--brand-soft)] text-[var(--brand-strong)]",
  bank: "bg-[var(--sky-soft)] text-[var(--sky)]",
  ewallet: "bg-[var(--amber-soft)] text-[var(--amber)]",
  other: "bg-[var(--surface-2)] muted",
};

interface AccountForm {
  id: string | null;
  name: string;
  kind: AccountKind;
  initial_balance: string;
}

export default function AccountsPage() {
  const {
    accounts,
    transactions: txs,
    loading,
    error: storeError,
    setAccounts,
    refreshAccounts,
    refreshAll,
  } = useWalletData();

  const [localError, setLocalError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<AccountForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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
    refreshAccounts();
  }

  async function remove(a: Account) {
    if (
      !window.confirm(
        `Hapus dompet "${a.name}"? Transaksi terkait tetap ada, tapi tidak lagi terhubung ke dompet ini.`,
      )
    )
      return;
    const prev = accounts;
    setAccounts((list) => list.filter((x) => x.id !== a.id));
    const supabase = createClient();
    const { error } = await supabase.from("accounts").delete().eq("id", a.id);
    if (error) {
      setAccounts(prev);
      setLocalError("Gagal menghapus dompet.");
    }
  }

  const { balances, total } = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of accounts) map.set(a.id, a.initial_balance);
    for (const t of txs) {
      if (!t.account_id) continue;
      const cur = map.get(t.account_id) ?? 0;
      map.set(t.account_id, cur + (t.type === "income" ? t.amount : -t.amount));
    }
    const sum = accounts.reduce((s, a) => s + (map.get(a.id) ?? 0), 0);
    return { balances: map, total: sum };
  }, [accounts, txs]);

  const error = localError || storeError;

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight sm:text-2xl">Dompet</h1>
          <p className="text-xs muted">Kelola saldo tiap akun & rekening.</p>
        </div>
        <button type="button" onClick={openNew} className="btn btn-primary !py-2">
          <PlusIcon className="size-4" />
          <span>Tambah</span>
        </button>
      </header>

      {error ? (
        <ErrorBox
          message={error}
          onRetry={() => {
            setLocalError(null);
            refreshAll();
          }}
        />
      ) : loading ? (
        <LoadingList rows={3} />
      ) : accounts.length === 0 ? (
        <EmptyState
          title="Belum ada dompet"
          description="Tambahkan dompet atau akun (tunai, bank, e-wallet) untuk memisahkan saldo."
          action={
            <button type="button" onClick={openNew} className="btn btn-primary">
              <PlusIcon className="size-4" />
              Tambah dompet
            </button>
          }
        />
      ) : (
        <>
          <section className="hero-card p-5">
            <p className="text-xs font-medium text-white/75">
              Total saldo {accounts.length} dompet
            </p>
            <p className="mt-1 text-3xl font-bold tracking-tight tabular sm:text-4xl">
              {formatIDR(total)}
            </p>
          </section>

          <ul className="grid gap-2.5 sm:grid-cols-2">
            {accounts.map((a) => {
              const bal = balances.get(a.id) ?? 0;
              return (
                <li key={a.id} className="card flex flex-col justify-between gap-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-xl ${KIND_STYLE[a.kind]}`}
                      >
                        <WalletIcon className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{a.name}</p>
                        <p className="text-xs muted">{KIND_LABEL[a.kind]}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        className="grid size-8 place-items-center rounded-lg muted hover:bg-[var(--hover)] hover:text-[var(--text)]"
                        aria-label={`Edit ${a.name}`}
                      >
                        <EditIcon className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(a)}
                        className="grid size-8 place-items-center rounded-lg muted hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        aria-label={`Hapus ${a.name}`}
                      >
                        <TrashIcon className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border)] pt-2.5">
                    <p className="text-[11px] muted">Saldo saat ini</p>
                    <p className="text-lg font-bold tabular">{formatIDR(bal)}</p>
                  </div>
                </li>
              );
            })}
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
                autoFocus={!form.id}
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
                className="btn btn-subtle flex-1"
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
