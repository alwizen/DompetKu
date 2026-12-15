import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/ThemeToggle";
import { WalletIcon, SwapIcon, HandCoinsIcon, PlusIcon } from "@/components/icons";

const FEATURES = [
  {
    Icon: SwapIcon,
    title: "Catat transaksi",
    body: "Pemasukan dan pengeluaran tercatat rapi, saldo selalu akurat.",
  },
  {
    Icon: HandCoinsIcon,
    title: "Hutang & piutang",
    body: "Pantau siapa yang masih berhutang, lengkap dengan riwayat cicilan.",
  },
  {
    Icon: WalletIcon,
    title: "Arus kas",
    body: "Lihat grafik pemasukan vs pengeluaran per hari, bulan, atau tahun.",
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
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <span className="clay-badge size-10">
            <WalletIcon className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">Dompetku</span>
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
        <section className="grid items-center gap-10 py-10 lg:grid-cols-2 lg:py-16">
          <div>
            <span className="clay-inset inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-[var(--brand-strong)]">
              <span className="size-2 rounded-full bg-[var(--brand)]" />
              Keuangan rapi dalam satu tempat
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Atur uangmu,{" "}
              <span className="text-[var(--brand-strong)]">tanpa ribet.</span>
            </h1>
            <p className="mt-4 max-w-md text-base leading-relaxed muted">
              Catat pemasukan, pengeluaran, hutang, dan piutang dengan rapi.
              Saldo, grafik, dan laporan siap kapan saja — langsung dari HP atau
              browser.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={authed ? "/dashboard" : "/login"}
                className="btn btn-primary !px-5 !py-3"
              >
                {authed ? "Lanjut ke dashboard" : "Mulai gratis dengan Google"}
              </Link>
              {!authed && (
                <Link href="/login" className="btn btn-ghost !px-5 !py-3">
                  Saya sudah punya akun
                </Link>
              )}
            </div>
            <p className="mt-4 text-xs muted">
              Tanpa password baru · cukup akun Google
            </p>
          </div>

          <div className="relative">
            <div className="clay-brand p-6">
              <p className="text-sm text-white/75">Saldo saat ini</p>
              <p className="mt-1 text-3xl font-bold tabular">Rp 3.240.000</p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="text-xs text-white/70">Masuk</p>
                  <p className="mt-0.5 font-semibold tabular text-white">
                    +Rp 5.100.000
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3">
                  <p className="text-xs text-white/70">Keluar</p>
                  <p className="mt-0.5 font-semibold tabular text-white">
                    -Rp 1.860.000
                  </p>
                </div>
              </div>
            </div>

            <div className="card mt-4 flex items-center justify-between gap-3 p-4">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                  <PlusIcon className="size-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Catat transaksi</p>
                  <p className="text-xs muted">Makan siang · hari ini</p>
                </div>
              </div>
              <span className="text-sm font-semibold tabular text-[var(--expense-text)]">
                -Rp 35.000
              </span>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          {FEATURES.map(({ Icon, title, body }) => (
            <div key={title} className="card p-5">
              <span className="grid size-11 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-strong)]">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-4 font-semibold">{title}</h2>
              <p className="mt-1.5 text-sm muted">{body}</p>
            </div>
          ))}
        </section>

        <section className="clay mt-10 flex flex-col items-center gap-3 p-8 text-center sm:p-10">
          <h2 className="text-2xl font-bold tracking-tight">
            Mulai rapikan keuanganmu sekarang
          </h2>
          <p className="max-w-md text-sm muted">
            Gratis, cepat, dan data tersimpan aman di akun Google kamu.
          </p>
          <Link
            href={authed ? "/dashboard" : "/login"}
            className="btn btn-primary mt-2 !px-5 !py-3"
          >
            {authed ? "Buka dashboard" : "Masuk dengan Google"}
          </Link>
        </section>
      </main>

      <footer className="mx-auto max-w-5xl px-5 pb-10 text-center text-xs muted">
        Dompetku · dibuat untuk mencatat keuangan harian dengan tenang.
      </footer>
    </div>
  );
}
