"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatDate,
  todayISO,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
import { useWalletData } from "@/lib/wallet-store";
import type { Debt, DebtKind, DebtPayment } from "@/lib/types";
import { isSettled } from "@/lib/types";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorBox, LoadingList } from "@/components/StateViews";
import { PlusIcon, TrashIcon, EditIcon, HandCoinsIcon } from "@/components/icons";

interface DebtForm {
  id: string | null;
  kind: DebtKind;
  counterparty: string;
  amount: string;
  due_date: string;
  note: string;
}

interface PayForm {
  id: string | null;
  original: number;
  debt: Debt | null;
  amount: string;
  paid_on: string;
  note: string;
}

export default function DebtsPage() {
  const {
    debts,
    debtPayments: payments,
    loading,
    error: storeError,
    setDebts,
    refreshDebts,
    refreshAll,
  } = useWalletData();

  const [localError, setLocalError] = useState<string | null>(null);
  const [tab, setTab] = useState<DebtKind>("debt");

  const [debtOpen, setDebtOpen] = useState(false);
  const [debtForm, setDebtForm] = useState<DebtForm | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState<PayForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const paymentsByDebt = useMemo(() => {
    const map = new Map<string, DebtPayment[]>();
    for (const p of payments) {
      const arr = map.get(p.debt_id) ?? [];
      arr.push(p);
      map.set(p.debt_id, arr);
    }
    return map;
  }, [payments]);

  function openNewDebt(kind: DebtKind) {
    setDebtForm({
      id: null,
      kind,
      counterparty: "",
      amount: "",
      due_date: "",
      note: "",
    });
    setFormError(null);
    setDebtOpen(true);
  }

  function openEditDebt(d: Debt) {
    setDebtForm({
      id: d.id,
      kind: d.kind,
      counterparty: d.counterparty,
      amount: formatAmountInput(String(d.amount)),
      due_date: d.due_date ?? "",
      note: d.note ?? "",
    });
    setFormError(null);
    setDebtOpen(true);
  }

  function openPay(d: Debt) {
    setPayForm({
      id: null,
      original: 0,
      debt: d,
      amount: formatAmountInput(String(d.amount - d.paid_amount)),
      paid_on: todayISO(),
      note: "",
    });
    setFormError(null);
    setPayOpen(true);
  }

  function openEditPayment(d: Debt, p: DebtPayment) {
    setPayForm({
      id: p.id,
      original: p.amount,
      debt: d,
      amount: formatAmountInput(String(p.amount)),
      paid_on: p.paid_on,
      note: p.note ?? "",
    });
    setFormError(null);
    setPayOpen(true);
  }

  async function saveDebt(e: React.FormEvent) {
    e.preventDefault();
    if (!debtForm) return;
    const amount = parseAmountInput(debtForm.amount);
    if (!debtForm.counterparty.trim()) {
      setFormError("Nama orang atau pihak harus diisi.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Jumlah harus lebih dari 0.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const supabase = createClient();
    const payload = {
      kind: debtForm.kind,
      counterparty: debtForm.counterparty.trim(),
      amount: Math.round(amount),
      due_date: debtForm.due_date || null,
      note: debtForm.note.trim() || null,
    };
    const res = debtForm.id
      ? await supabase.from("debts").update(payload).eq("id", debtForm.id)
      : await supabase.from("debts").insert(payload);
    if (res.error) {
      setFormError("Gagal menyimpan. Coba lagi.");
      setSaving(false);
      return;
    }
    setSaving(false);
    setDebtOpen(false);
    refreshDebts();
  }

  async function savePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payForm || !payForm.debt) return;
    const d = payForm.debt;
    const amount = parseAmountInput(payForm.amount);
    const remaining = d.amount - d.paid_amount + payForm.original;
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Jumlah harus lebih dari 0.");
      return;
    }
    if (amount > remaining) {
      setFormError("Jumlah melebihi sisa yang belum dibayar.");
      return;
    }
    setSaving(true);
    setFormError(null);
    const supabase = createClient();
    const payload = {
      amount: Math.round(amount),
      paid_on: payForm.paid_on,
      note: payForm.note.trim() || null,
    };
    const res = payForm.id
      ? await supabase.from("debt_payments").update(payload).eq("id", payForm.id)
      : await supabase.from("debt_payments").insert({
          debt_id: d.id,
          ...payload,
        });
    if (res.error) {
      setFormError("Gagal menyimpan pembayaran.");
      setSaving(false);
      return;
    }
    setSaving(false);
    setPayOpen(false);
    refreshDebts();
  }

  async function removePayment(p: DebtPayment) {
    if (!window.confirm("Hapus catatan pembayaran ini?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("debt_payments").delete().eq("id", p.id);
    if (error) {
      setLocalError("Gagal menghapus pembayaran.");
      return;
    }
    refreshDebts();
  }

  async function removeDebt(d: Debt) {
    if (
      !window.confirm(
        `Hapus data ${d.kind === "debt" ? "hutang" : "piutang"} "${d.counterparty}"? Beserta riwayat pembayarannya.`,
      )
    )
      return;
    const prev = debts;
    setDebts((list) => list.filter((x) => x.id !== d.id));
    const supabase = createClient();
    const { error } = await supabase.from("debts").delete().eq("id", d.id);
    if (error) {
      setDebts(prev);
      setLocalError("Gagal menghapus data.");
    }
  }

  const today = todayISO();
  const { list, openCount, outstanding, debtOpenCount, recvOpenCount } = useMemo(() => {
    let dOpen = 0;
    let rOpen = 0;
    const filtered: Debt[] = [];
    let out = 0;
    let curOpen = 0;

    for (const d of debts) {
      const settled = isSettled(d);
      if (!settled) {
        if (d.kind === "debt") dOpen++;
        else rOpen++;
      }
      if (d.kind === tab) {
        filtered.push(d);
        if (!settled) {
          curOpen++;
          out += d.amount - d.paid_amount;
        }
      }
    }
    return {
      list: filtered,
      openCount: curOpen,
      outstanding: out,
      debtOpenCount: dOpen,
      recvOpenCount: rOpen,
    };
  }, [debts, tab]);

  const isDebtTab = tab === "debt";
  const error = localError || storeError;

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold tracking-tight sm:text-2xl">
            Hutang & Piutang
          </h1>
          <p className="text-xs muted">Catat pinjaman & pantau cicilan.</p>
        </div>
        <button
          type="button"
          onClick={() => openNewDebt(tab)}
          className="btn btn-primary !py-2"
        >
          <PlusIcon className="size-4" />
          <span>Tambah</span>
        </button>
      </header>

      <div className="segmented">
        {(
          [
            ["debt", "Hutang saya", debtOpenCount],
            ["receivable", "Piutang saya", recvOpenCount],
          ] as [DebtKind, string, number][]
        ).map(([value, label, count]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
          >
            <span>{label}</span>
            {count > 0 && (
              <span className="rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold">
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      <section
        className={`card border-transparent p-4 ${
          isDebtTab ? "bg-[var(--amber-soft)]" : "bg-[var(--sky-soft)]"
        }`}
      >
        <p className="text-xs font-semibold muted">
          {isDebtTab ? "Total yang harus saya bayar" : "Total yang harus ditagih"}
        </p>
        <p
          className={`mt-1 text-2xl font-bold tracking-tight tabular ${
            isDebtTab ? "text-[var(--amber)]" : "text-[var(--sky)]"
          }`}
        >
          {loading ? "..." : formatIDR(outstanding)}
        </p>
        <p className="mt-0.5 text-xs muted">
          {loading ? "" : `${openCount} belum lunas dari ${list.length} catatan`}
        </p>
      </section>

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
      ) : list.length === 0 ? (
        <EmptyState
          title={isDebtTab ? "Belum ada hutang" : "Belum ada piutang"}
          description={
            isDebtTab
              ? "Catat uang yang kamu pinjam supaya tidak lupa."
              : "Catat uang yang dipinjam orang lain darimu."
          }
          action={
            <button
              type="button"
              onClick={() => openNewDebt(tab)}
              className="btn btn-primary"
            >
              <PlusIcon className="size-4" />
              {isDebtTab ? "Tambah hutang" : "Tambah piutang"}
            </button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {list.map((d) => {
            const paid = Math.min(d.paid_amount, d.amount);
            const remaining = d.amount - paid;
            const settled = isSettled(d);
            const overdue = !settled && Boolean(d.due_date && d.due_date < today);
            const pct = Math.min(100, Math.round((paid / d.amount) * 100));
            const history = paymentsByDebt.get(d.id) ?? [];

            return (
              <li key={d.id} className="cv-auto card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold sm:text-base">
                      {d.counterparty}
                    </p>
                    <p className="mt-0.5 text-xs muted tabular">
                      {formatIDR(d.amount)}
                      {d.due_date ? (
                        <span className={overdue ? " font-semibold text-[var(--danger)]" : ""}>
                          {" "}
                          · tempo {formatDate(d.due_date)}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      settled
                        ? "bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                        : overdue
                          ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                          : "bg-[var(--surface-2)] muted"
                    }`}
                  >
                    {settled ? "Lunas" : `Sisa ${formatIDR(remaining)}`}
                  </span>
                </div>

                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className={`h-full rounded-full ${
                      settled
                        ? "bg-[var(--brand)]"
                        : isDebtTab
                          ? "bg-[var(--amber)]"
                          : "bg-[var(--sky)]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] muted tabular">
                  <span>Terbayar {formatIDR(paid)}</span>
                  <span>{pct}%</span>
                </div>

                {d.note && <p className="mt-2 text-xs muted">{d.note}</p>}

                {history.length > 0 && (
                  <details className="mt-3 border-t border-[var(--border)] pt-2.5">
                    <summary className="cursor-pointer text-xs font-semibold text-[var(--brand-strong)]">
                      Riwayat pembayaran ({history.length})
                    </summary>
                    <ul className="mt-2 space-y-1.5">
                      {history.map((p) => (
                        <li
                          key={p.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="min-w-0 truncate muted">
                            {formatDate(p.paid_on)}
                            {p.note ? ` · ${p.note}` : ""}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <span className="font-semibold tabular">
                              {formatIDR(p.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditPayment(d, p)}
                              className="grid size-7 place-items-center rounded-lg muted hover:bg-[var(--hover)]"
                              aria-label="Edit pembayaran"
                            >
                              <EditIcon className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removePayment(p)}
                              className="grid size-7 place-items-center rounded-lg muted hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                              aria-label="Hapus pembayaran"
                            >
                              <TrashIcon className="size-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                <div className="mt-3.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openPay(d)}
                    disabled={settled}
                    className="btn btn-primary flex-1 !py-2 !text-xs"
                  >
                    <HandCoinsIcon className="size-4" />
                    {settled ? "Sudah lunas" : "Catat bayar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditDebt(d)}
                    className="btn btn-subtle !p-2"
                    aria-label={`Edit ${d.counterparty}`}
                  >
                    <EditIcon className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDebt(d)}
                    className="btn btn-subtle !p-2 muted hover:text-[var(--danger)]"
                    aria-label={`Hapus ${d.counterparty}`}
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Add / Edit Debt Sheet */}
      <Modal
        open={debtOpen}
        title={debtForm?.id ? "Edit catatan" : "Tambah catatan"}
        onClose={() => setDebtOpen(false)}
      >
        {debtForm && (
          <form onSubmit={saveDebt} className="space-y-4">
            <div className="segmented">
              {(
                [
                  ["debt", "Saya berhutang"],
                  ["receivable", "Orang berhutang"],
                ] as [DebtKind, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setDebtForm((f) => (f ? { ...f, kind: value } : f))}
                  aria-pressed={debtForm.kind === value}
                >
                  {label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor="counterparty" className="label">
                Nama orang / pihak
              </label>
              <input
                id="counterparty"
                type="text"
                required
                autoFocus={!debtForm.id}
                maxLength={80}
                value={debtForm.counterparty}
                onChange={(e) =>
                  setDebtForm((f) => (f ? { ...f, counterparty: e.target.value } : f))
                }
                placeholder="Contoh: Budi"
                className="input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="debt-amount" className="label">
                  Jumlah (Rp)
                </label>
                <input
                  id="debt-amount"
                  type="text"
                  inputMode="numeric"
                  required
                  value={debtForm.amount}
                  onChange={(e) =>
                    setDebtForm((f) =>
                      f ? { ...f, amount: formatAmountInput(e.target.value) } : f,
                    )
                  }
                  placeholder="Contoh: 200.000"
                  className="input"
                />
              </div>
              <div>
                <label htmlFor="due-date" className="label">
                  Jatuh tempo
                </label>
                <input
                  id="due-date"
                  type="date"
                  value={debtForm.due_date}
                  onChange={(e) =>
                    setDebtForm((f) => (f ? { ...f, due_date: e.target.value } : f))
                  }
                  className="input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="debt-note" className="label">
                Catatan (opsional)
              </label>
              <input
                id="debt-note"
                type="text"
                maxLength={120}
                value={debtForm.note}
                onChange={(e) =>
                  setDebtForm((f) => (f ? { ...f, note: e.target.value } : f))
                }
                placeholder="Contoh: pinjam buat servis motor"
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
                onClick={() => setDebtOpen(false)}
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

      {/* Payment Sheet */}
      <Modal
        open={payOpen}
        title={payForm?.id ? "Edit pembayaran" : "Catat pembayaran"}
        onClose={() => setPayOpen(false)}
      >
        {payForm?.debt && (
          <form onSubmit={savePayment} className="space-y-4">
            <p className="text-sm muted">
              {payForm.debt.counterparty} · sisa{" "}
              <span className="font-bold text-[var(--text)] tabular">
                {formatIDR(payForm.debt.amount - payForm.debt.paid_amount)}
              </span>
            </p>

            <div>
              <label htmlFor="pay-amount" className="label">
                Jumlah dibayar (Rp)
              </label>
              <input
                id="pay-amount"
                type="text"
                inputMode="numeric"
                required
                value={payForm.amount}
                onChange={(e) =>
                  setPayForm((f) =>
                    f ? { ...f, amount: formatAmountInput(e.target.value) } : f,
                  )
                }
                className="input !text-lg font-bold tabular"
              />
            </div>

            <div>
              <label htmlFor="pay-date" className="label">
                Tanggal
              </label>
              <input
                id="pay-date"
                type="date"
                required
                value={payForm.paid_on}
                onChange={(e) =>
                  setPayForm((f) => (f ? { ...f, paid_on: e.target.value } : f))
                }
                className="input"
              />
            </div>

            <div>
              <label htmlFor="pay-note" className="label">
                Catatan (opsional)
              </label>
              <input
                id="pay-note"
                type="text"
                maxLength={120}
                value={payForm.note}
                onChange={(e) =>
                  setPayForm((f) => (f ? { ...f, note: e.target.value } : f))
                }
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
                onClick={() => setPayOpen(false)}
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
