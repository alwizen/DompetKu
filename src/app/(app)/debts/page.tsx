"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  formatIDR,
  formatDate,
  todayISO,
  formatAmountInput,
  parseAmountInput,
} from "@/lib/format";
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
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<DebtPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<DebtKind>("debt");

  const [debtOpen, setDebtOpen] = useState(false);
  const [debtForm, setDebtForm] = useState<DebtForm | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState<PayForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [debtRes, payRes] = await Promise.all([
      supabase.from("debts").select("*").order("created_at", { ascending: false }),
      supabase
        .from("debt_payments")
        .select("*")
        .order("paid_on", { ascending: false }),
    ]);
    if (debtRes.error || payRes.error) {
      setError("Gagal memuat data hutang/piutang.");
      setLoading(false);
      return;
    }
    setError(null);
    setDebts(debtRes.data ?? []);
    setPayments(payRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data awal
    load();
  }, [load]);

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
    load();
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
    load();
  }

  async function removePayment(p: DebtPayment) {
    if (!window.confirm("Hapus catatan pembayaran ini?")) return;
    const supabase = createClient();
    const { error } = await supabase.from("debt_payments").delete().eq("id", p.id);
    if (error) {
      setError("Gagal menghapus pembayaran.");
      return;
    }
    load();
  }

  async function removeDebt(d: Debt) {
    if (
      !window.confirm(
        `Hapus data ${d.kind === "debt" ? "hutang" : "piutang"} "${d.counterparty}"? Beserta riwayat pembayarannya.`,
      )
    )
      return;
    const supabase = createClient();
    const { error } = await supabase.from("debts").delete().eq("id", d.id);
    if (error) {
      setError("Gagal menghapus data.");
      return;
    }
    setDebts((prev) => prev.filter((x) => x.id !== d.id));
  }

  const list = debts.filter((d) => d.kind === tab);
  const open = list.filter((d) => !isSettled(d));
  const outstanding = open.reduce((s, d) => s + (d.amount - d.paid_amount), 0);
  const isDebtTab = tab === "debt";

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hutang & Piutang</h1>
          <p className="mt-1 text-sm muted">Catat pinjaman dan tagihan.</p>
        </div>
        <button
          type="button"
          onClick={() => openNewDebt(tab)}
          className="btn btn-primary"
        >
          <PlusIcon className="size-4" />
          <span className="hidden sm:inline">Tambah</span>
        </button>
      </header>

      <div className="segmented">
        {(
          [
            ["debt", "Hutang saya"],
            ["receivable", "Piutang saya"],
          ] as [DebtKind, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
          >
            {label}
          </button>
        ))}
      </div>

      <section
        className={`card p-5 ${
          isDebtTab ? "bg-[var(--amber-soft)]" : "bg-[var(--sky-soft)]"
        }`}
      >
        <p className="text-xs font-medium muted">
          {isDebtTab ? "Total yang harus saya bayar" : "Total yang harus ditagih"}
        </p>
        <p
          className={`mt-1 text-2xl font-bold tabular ${
            isDebtTab ? "text-[var(--amber)]" : "text-[var(--sky)]"
          }`}
        >
          {loading ? "..." : formatIDR(outstanding)}
        </p>
        <p className="mt-1 text-xs muted">
          {loading ? "" : `${open.length} belum lunas dari ${list.length} catatan`}
        </p>
      </section>

      {error ? (
        <ErrorBox
          message={error}
          onRetry={() => {
            setLoading(true);
            load();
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
            const pct = Math.min(100, Math.round((paid / d.amount) * 100));
            const history = paymentsByDebt.get(d.id) ?? [];
            return (
              <li key={d.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{d.counterparty}</p>
                    <p className="text-sm muted tabular">
                      {formatIDR(d.amount)}
                      {d.due_date ? ` · jatuh tempo ${formatDate(d.due_date)}` : ""}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                      settled
                        ? "bg-[var(--brand-soft)] text-[var(--brand-strong)]"
                        : "bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                  >
                    {settled ? "Lunas" : `Sisa ${formatIDR(remaining)}`}
                  </span>
                </div>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                  <div
                    className={`h-full rounded-full ${
                      settled ? "bg-[var(--brand)]" : "bg-[var(--amber)]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1 text-xs muted">
                  Terbayar {formatIDR(paid)} dari {formatIDR(d.amount)}
                </p>

                {d.note && <p className="mt-2 text-sm muted">{d.note}</p>}

                {history.length > 0 && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-medium text-[var(--brand-strong)]">
                      Riwayat pembayaran ({history.length})
                    </summary>
                    <ul className="mt-2 space-y-1.5">
                      {history.map((p) => (
                        <li
                          key={p.id}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span className="min-w-0 truncate muted">
                            {formatDate(p.paid_on)}
                            {p.note ? ` · ${p.note}` : ""}
                          </span>
                          <div className="flex shrink-0 items-center gap-1">
                            <span className="font-medium tabular">
                              {formatIDR(p.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditPayment(d, p)}
                              className="btn !border-0 !p-1.5"
                              aria-label="Edit pembayaran"
                            >
                              <EditIcon className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removePayment(p)}
                              className="btn !border-0 !p-1.5 text-[var(--muted)] hover:text-[var(--danger)]"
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

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => openPay(d)}
                    disabled={settled}
                    className="btn btn-primary flex-1 !py-2 text-sm"
                  >
                    <HandCoinsIcon className="size-4" />
                    Bayar
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditDebt(d)}
                    className="btn btn-ghost !p-2"
                    aria-label={`Edit ${d.counterparty}`}
                  >
                    <EditIcon className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDebt(d)}
                    className="btn btn-ghost !p-2 text-[var(--muted)] hover:text-[var(--danger)]"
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

      <Modal
        open={payOpen}
        title={payForm?.id ? "Edit pembayaran" : "Catat pembayaran"}
        onClose={() => setPayOpen(false)}
      >
        {payForm?.debt && (
          <form onSubmit={savePayment} className="space-y-4">
            <p className="text-sm muted">
              {payForm.debt.counterparty} · sisa{" "}
              <span className="font-semibold text-[var(--text)] tabular">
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
                className="input"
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
