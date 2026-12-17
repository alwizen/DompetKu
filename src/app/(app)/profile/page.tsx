"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useWalletData } from "@/lib/wallet-store";
import { formatIDR, monthStartISO } from "@/lib/format";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  CheckIcon,
  LogoutIcon,
  UserIcon,
} from "@/components/icons";

type SummaryScope = "month" | "all";

function getInitials(name: string, email: string): string {
  const src = name.trim() || email.trim();
  if (!src) return "?";
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

export default function ProfilePage() {
  const router = useRouter();
  const { userId, userName, userEmail, transactions, loading, setUserName } =
    useWalletData();

  const [scope, setScope] = useState<SummaryScope>("month");
  const [nameInput, setNameInput] = useState(userName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const initials = getInitials(nameInput || userName, userEmail);
  const isDirty = nameInput.trim() !== userName.trim();

  const summary = useMemo(() => {
    const monthPrefix = monthStartISO().slice(0, 7);
    let income = 0;
    let expense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    for (const t of transactions) {
      if (scope === "month" && !t.occurred_on.startsWith(monthPrefix)) continue;
      if (t.type === "income") {
        income += t.amount;
        incomeCount++;
      } else {
        expense += t.amount;
        expenseCount++;
      }
    }

    return {
      income,
      expense,
      net: income - expense,
      incomeCount,
      expenseCount,
      totalCount: incomeCount + expenseCount,
    };
  }, [transactions, scope]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError("Nama tidak boleh kosong.");
      return;
    }

    setSaving(true);
    setError(null);
    setSaved(false);

    const supabase = createClient();
    const { error: err } = await supabase.auth.updateUser({
      data: { full_name: trimmed, name: trimmed },
    });

    if (err) {
      setError("Gagal menyimpan nama. Periksa koneksi lalu coba lagi.");
      setSaving(false);
      return;
    }

    setUserName(trimmed);
    setSaving(false);
    setSaved(true);
    router.refresh();
  }

  function clearCacheBeforeSignout() {
    try {
      window.localStorage.removeItem(`dompetku-cache-v1:${userId}`);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-lg font-bold tracking-tight sm:text-2xl">Saya</h1>
        <p className="text-xs muted">Ringkasan akun, profil, dan pengaturan.</p>
      </header>

      {/* Profile Summary Card */}
      <section className="card flex items-center gap-4 p-4 sm:p-5">
        <span className="brand-badge size-14 shrink-0 !rounded-2xl text-lg font-bold">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold">
            {userName || "Pengguna"}
          </p>
          <p className="truncate text-xs muted">{userEmail}</p>
        </div>
      </section>

      {/* Income & Expense Summary Card */}
      <section className="card p-4 sm:p-5">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Ringkasan arus kas</h2>
          <div className="flex items-center gap-1 rounded-lg bg-[var(--surface-2)] p-0.5">
            {(
              [
                ["month", "Bulan ini"],
                ["all", "Semua"],
              ] as [SummaryScope, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setScope(value)}
                aria-pressed={scope === value}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                  scope === value
                    ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                    : "muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="surface-inset p-3">
            <div className="flex items-center gap-1.5 text-xs muted">
              <span className="grid size-5 place-items-center rounded-md bg-[var(--income-soft)] text-[var(--income-text)]">
                <ArrowDownLeftIcon className="size-3.5" />
              </span>
              <span>Pemasukan</span>
            </div>
            <p className="mt-2 truncate text-base font-bold tabular text-[var(--income-text)] sm:text-lg">
              {loading ? "..." : formatIDR(summary.income)}
            </p>
            <p className="mt-0.5 text-[11px] muted">
              {loading ? "" : `${summary.incomeCount} transaksi`}
            </p>
          </div>

          <div className="surface-inset p-3">
            <div className="flex items-center gap-1.5 text-xs muted">
              <span className="grid size-5 place-items-center rounded-md bg-[var(--expense-soft)] text-[var(--expense-text)]">
                <ArrowUpRightIcon className="size-3.5" />
              </span>
              <span>Pengeluaran</span>
            </div>
            <p className="mt-2 truncate text-base font-bold tabular text-[var(--expense-text)] sm:text-lg">
              {loading ? "..." : formatIDR(summary.expense)}
            </p>
            <p className="mt-0.5 text-[11px] muted">
              {loading ? "" : `${summary.expenseCount} transaksi`}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
          <span className="muted">
            Selisih ({summary.totalCount} transaksi)
          </span>
          <span
            className={`font-bold tabular ${
              summary.net >= 0
                ? "text-[var(--income-text)]"
                : "text-[var(--expense-text)]"
            }`}
          >
            {loading
              ? "..."
              : `${summary.net >= 0 ? "+" : ""}${formatIDR(summary.net)}`}
          </span>
        </div>
      </section>

      {/* Edit Name Card */}
      <section className="card p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <UserIcon className="size-4 text-[var(--brand-strong)]" />
          <h2 className="text-sm font-bold">Edit profil</h2>
        </div>

        <form onSubmit={saveProfile} className="space-y-4">
          <div>
            <label htmlFor="profile-name" className="label">
              Nama tampilan
            </label>
            <input
              id="profile-name"
              type="text"
              required
              maxLength={60}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (saved) setSaved(false);
                if (error) setError(null);
              }}
              placeholder="Masukkan namamu"
              className="input"
            />
          </div>

          <div>
            <label htmlFor="profile-email" className="label">
              Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={userEmail}
              disabled
              className="input opacity-65"
            />
            <p className="mt-1 text-[11px] muted">
              Terhubung dengan akun Google kamu.
            </p>
          </div>

          {error && (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {error}
            </p>
          )}

          {saved && (
            <p
              role="status"
              className="flex items-center gap-1.5 text-sm font-medium text-[var(--income-text)]"
            >
              <CheckIcon className="size-4" />
              Nama berhasil diperbarui.
            </p>
          )}

          <button
            type="submit"
            disabled={saving || !isDirty}
            className="btn btn-primary w-full sm:w-auto"
          >
            {saving ? "Menyimpan..." : "Simpan perubahan"}
          </button>
        </form>
      </section>

      {/* Appearance Card */}
      <section className="card flex items-center justify-between gap-3 p-4 sm:p-5">
        <div>
          <h2 className="text-sm font-bold">Tampilan tema</h2>
          <p className="text-xs muted">Ganti antara mode terang dan gelap.</p>
        </div>
        <ThemeToggle />
      </section>

      {/* Sign Out Card */}
      <section className="card p-4 sm:p-5">
        <h2 className="text-sm font-bold">Sesi akun</h2>
        <p className="mt-0.5 text-xs muted">
          Keluar dari akun Dompetku di perangkat ini.
        </p>
        <form
          action="/auth/signout"
          method="post"
          onSubmit={clearCacheBeforeSignout}
          className="mt-4"
        >
          <button type="submit" className="btn btn-danger w-full sm:w-auto">
            <LogoutIcon className="size-4" />
            Keluar dari akun
          </button>
        </form>
      </section>

      <footer className="space-y-2 pt-1 text-center text-xs muted">
        <div className="flex items-center justify-center gap-4">
          <Link href="/privacy" className="hover:text-[var(--text)] hover:underline">
            Kebijakan Privasi
          </Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-[var(--text)] hover:underline">
            Syarat & Ketentuan
          </Link>
        </div>
        <p>
          Dibuat dengan <span className="text-rose-500">♥</span> di Tegal -{" "}
          <a
            href="https://solu8i.tech"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--text)] hover:text-[var(--brand-strong)] hover:underline"
          >
            solu8i.tech
          </a>
        </p>
      </footer>
    </div>
  );
}
