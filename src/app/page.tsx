import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WalletIcon, SwapIcon, HandCoinsIcon, ArrowUpRightIcon } from "@/components/icons";

const FEATURES = [
  {
    Icon: SwapIcon,
    title: "Catat cepat",
    body: "Pemasukan dan pengeluaran tercatat dalam hitungan detik, saldo selalu akurat.",
  },
  {
    Icon: HandCoinsIcon,
    title: "Hutang & piutang",
    body: "Pantau siapa yang masih berhutang lengkap dengan riwayat cicilan & pengingat.",
  },
  {
    Icon: WalletIcon,
    title: "Multi dompet & grafik",
    body: "Pisahkan saldo tunai, bank, dan e-wallet serta lihat arus kas bulanan.",
  },
];

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const authed = Boolean(user);

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="brand-badge size-9">
            <WalletIcon className="size-5" />
          </span>
          <span className="text-base font-bold tracking-tight">Dompetku</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href={authed ? "/dashboard" : "/login"}
            className="btn btn-primary"
          >
            {authed ? "Buka dashboard" : "Masuk"}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-20">
        <section className="grid items-center gap-10 py-8 lg:grid-cols-2 lg:py-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-semibold text-[var(--brand-strong)]">
              <span className="size-1.5 rounded-full bg-[var(--brand)]" />
              Ringan, cepat & siap dipasang di HP
            </span>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Atur uangmu,{" "}
              <span className="text-[var(--brand-strong)]">tanpa ribet.</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed muted sm:text-base">
              Catat pemasukan, pengeluaran, hutang, dan piutang dengan rapi.
              Saldo, anggaran, dan laporan siap kapan saja — langsung dari HP atau
              browser.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={authed ? "/dashboard" : "/login"}
                className="btn btn-primary !px-5 !py-3"
              >
                {authed ? "Lanjut ke dashboard" : "Mulai gratis dengan Google"}
              </Link>
              {!authed && (
                <Link href="/login" className="btn btn-ghost !px-5 !py-3">
                  Sudah punya akun
                </Link>
              )}
            </div>
            <p className="mt-3 text-xs muted">
              Tanpa password baru · cukup akun Google
            </p>
          </div>

          <div className="space-y-3">
            <div className="hero-card p-6">
              <p className="text-xs font-medium text-white/75">Total saldo</p>
              <p className="mt-1 text-3xl font-bold tabular">Rp 3.240.000</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-black/15 p-3">
                  <p className="text-xs text-white/75">Masuk</p>
                  <p className="mt-0.5 font-bold tabular text-white">
                    +Rp 5.100.000
                  </p>
                </div>
                <div className="rounded-xl bg-black/15 p-3">
                  <p className="text-xs text-white/75">Keluar</p>
                  <p className="mt-0.5 font-bold tabular text-white">
                    -Rp 1.860.000
                  </p>
                </div>
              </div>
            </div>

            <div className="card flex items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[var(--expense-soft)] text-[var(--expense-text)]">
                  <ArrowUpRightIcon className="size-5" />
                </span>
                <div>
                  <p className="text-sm font-bold">Makan siang</p>
                  <p className="text-xs muted">Hari ini · GoPay</p>
                </div>
              </div>
              <span className="text-sm font-bold tabular text-[var(--expense-text)]">
                -Rp 35.000
              </span>
            </div>
          </div>
        </section>

        <section className="grid gap-3.5 sm:grid-cols-3">
          {FEATURES.map(({ Icon, title, body }) => (
            <div key={title} className="card p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-3.5 text-sm font-bold">{title}</h2>
              <p className="mt-1 text-xs leading-relaxed muted">{body}</p>
            </div>
          ))}
        </section>

        <section className="card mt-10 flex flex-col items-center gap-3 p-8 text-center">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Mulai rapikan keuanganmu sekarang
          </h2>
          <p className="max-w-md text-sm muted">
            Gratis, super ringan di HP, dan data tersimpan aman di akun Google kamu.
          </p>
          <Link
            href={authed ? "/dashboard" : "/login"}
            className="btn btn-primary mt-2 !px-5 !py-3"
          >
            {authed ? "Buka dashboard" : "Masuk dengan Google"}
          </Link>
        </section>
      </main>

      <footer className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-5 pb-10 text-xs muted sm:flex-row">
        <span>Dompetku · catatan keuangan harian yang ringan & cepat.</span>
        <div className="flex items-center gap-4">
          <Link href="/privacy" className="hover:text-[var(--text)] hover:underline">
            Kebijakan Privasi
          </Link>
          <Link href="/terms" className="hover:text-[var(--text)] hover:underline">
            Syarat & Ketentuan
          </Link>
        </div>
      </footer>
    </div>
  );
}
