"use client";

import { useState } from "react";
import Link from "next/link";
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
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="fixed top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      <section className="hero-card m-6 hidden flex-col justify-between p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15">
            <WalletIcon className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">Dompetku</span>
        </div>

        <div className="max-w-sm">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Uang keluar masuk, hutang piutang, semua rapi di satu tempat.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/80">
            Catat transaksi harian, pantau siapa yang masih berhutang, dan lihat
            saldo kapan saja. Ringan, instan, dan nyaman seperti aplikasi native.
          </p>

          <div className="mt-8 rounded-2xl bg-black/15 p-5">
            <p className="text-xs text-white/75">Saldo bulan ini</p>
            <p className="mt-1 text-3xl font-bold tabular">Rp 3.240.000</p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-white/10 px-3 py-2">
                <p className="text-white/70">Masuk</p>
                <p className="mt-0.5 font-bold tabular">+Rp 5.100.000</p>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-2">
                <p className="text-white/70">Keluar</p>
                <p className="mt-0.5 font-bold tabular">-Rp 1.860.000</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-white/70">
          Data tersimpan aman di akun Google kamu.
        </p>
      </section>

      <section className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="brand-badge size-10">
              <WalletIcon className="size-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">Dompetku</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight">
            Masuk ke Dompetku
          </h2>
          <p className="mt-1.5 text-sm muted">
            Gunakan akun Google kamu. Tidak perlu membuat password baru.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]"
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

          <p className="mt-6 text-center text-xs leading-relaxed muted">
            Dengan masuk, kamu menyetujui{" "}
            <Link
              href="/terms"
              className="font-medium text-[var(--text)] underline-offset-2 hover:underline"
            >
              Syarat & Ketentuan
            </Link>{" "}
            serta{" "}
            <Link
              href="/privacy"
              className="font-medium text-[var(--text)] underline-offset-2 hover:underline"
            >
              Kebijakan Privasi
            </Link>{" "}
            kami. Kami tidak melihat atau menyimpan password Google-mu.
          </p>
        </div>
      </section>
    </main>
  );
}
