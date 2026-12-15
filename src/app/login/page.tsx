"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { GoogleIcon, WalletIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signInWithGoogle() {
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const next =
      new URLSearchParams(window.location.search).get("next") || "/dashboard";

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          next,
        )}`,
      },
    });

    if (error) {
      setError("Gagal masuk dengan Google. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <div className="fixed right-4 top-4 z-10">
        <ThemeToggle />
      </div>
      <section className="clay-brand m-6 hidden flex-col justify-between rounded-[2rem] p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-white/15">
            <WalletIcon className="size-6" />
          </span>
          <span className="text-xl font-bold tracking-tight">Dompetku</span>
        </div>

        <div className="max-w-sm">
          <h1 className="text-4xl font-bold leading-tight">
            Uang keluar masuk, hutang piutang, semua rapi di satu tempat.
          </h1>
          <p className="mt-4 leading-relaxed text-white/80">
            Catat transaksi harian, pantau siapa yang masih berhutang, dan lihat
            saldo kapan saja. Ringan, cepat, dan bisa dipasang seperti aplikasi.
          </p>

          <div className="mt-8 rounded-[1.5rem] bg-white/10 p-5 backdrop-blur-sm shadow-[inset_1px_1px_2px_rgba(255,255,255,0.25),inset_-2px_-2px_6px_rgba(0,0,0,0.15)]">
            <p className="text-sm text-white/75">Saldo bulan ini</p>
            <p className="mt-1 text-3xl font-bold tabular">Rp 3.240.000</p>
            <div className="mt-4 flex gap-3 text-sm">
              <span className="rounded-lg bg-white/15 px-3 py-1.5">
                Masuk +Rp 5.100.000
              </span>
              <span className="rounded-lg bg-white/15 px-3 py-1.5">
                Keluar -Rp 1.860.000
              </span>
            </div>
          </div>
        </div>

        <p className="text-sm text-white/70">
          Data tersimpan aman di akun Google kamu.
        </p>
      </section>

      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="clay-badge size-11">
              <WalletIcon className="size-6" />
            </span>
            <span className="text-xl font-bold tracking-tight">Dompetku</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight">
            Masuk ke Dompetku
          </h2>
          <p className="mt-2 muted">
            Gunakan akun Google kamu. Tidak perlu membuat password baru.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)] shadow-[var(--neu-in)]"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={loading}
            className="btn btn-ghost mt-6 w-full !py-3 text-[0.95rem]"
          >
            <GoogleIcon className="size-5" />
            {loading ? "Mengalihkan ke Google..." : "Lanjutkan dengan Google"}
          </button>

          <p className="mt-6 text-center text-xs muted leading-relaxed">
            Dengan masuk, kamu menyetujui penggunaan akun Google untuk
            autentikasi. Kami tidak melihat atau menyimpan password-mu.
          </p>
        </div>
      </section>
    </main>
  );
}
