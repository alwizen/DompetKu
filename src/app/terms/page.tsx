import type { Metadata } from "next";
import Link from "next/link";
import { WalletIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BackButton } from "@/components/BackButton";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  description: "Ketentuan penggunaan layanan Dompetku.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="brand-badge size-9">
            <WalletIcon className="size-5" />
          </span>
          <span className="text-base font-bold tracking-tight">Dompetku</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <BackButton />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pt-4 pb-16">
        <article className="card space-y-6 p-6 sm:p-8">
          <header className="border-b border-[var(--border)] pb-4">
            <h1 className="text-2xl font-bold tracking-tight">Syarat & Ketentuan</h1>
            <p className="mt-1 text-xs muted">Terakhir diperbarui: Desember 2026</p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">1. Penggunaan Layanan</h2>
            <p className="muted">
              Dompetku adalah aplikasi pencatatan keuangan pribadi yang disediakan
              secara gratis untuk membantu kamu mencatat pemasukan, pengeluaran,
              dompet, anggaran, serta hutang dan piutang. Dompetku bukan lembaga
              keuangan, tidak memproses transfer uang nyata, dan tidak memberikan
              nasihat investasi maupun perpajakan.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">2. Akun & Keamanan</h2>
            <p className="muted">
              Akses aplikasi menggunakan autentikasi Google. Kamu bertanggung jawab
              menjaga keamanan akun Google dan perangkat yang digunakan untuk mengakses
              Dompetku, serta memastikan keakuratan data yang kamu catat.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">3. Ketersediaan & Pencadangan</h2>
            <p className="muted">
              Layanan disediakan sebagaimana adanya (<em>as-is</em>). Kami berupaya
              menjaga aplikasi tetap stabil dan dapat diakses kapan saja, namun tidak
              dapat menjamin bebas gangguan sepenuhnya. Kamu sangat disarankan untuk
              secara berkala mengunduh salinan data transaksimu melalui fitur Export
              CSV/PDF.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">4. Penggunaan yang Wajar</h2>
            <p className="muted">
              Pengguna dilarang menyalahgunakan layanan, mencoba mengakses data milik
              pengguna lain, atau melakukan tindakan yang dapat mengganggu kestabilan
              sistem.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">5. Perubahan Ketentuan</h2>
            <p className="muted">
              Ketentuan ini dapat diperbarui sewaktu-waktu. Dengan terus menggunakan
              Dompetku setelah perubahan dipublikasikan, kamu dianggap menyetujui
              ketentuan yang berlaku.
            </p>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4 text-xs muted">
            <span>
              Dibuat dengan <span className="text-rose-500">♥</span> di Tegal -{" "}
              <a
                href="https://solu8i.tech"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[var(--text)] hover:text-[var(--brand-strong)] hover:underline"
              >
                solu8i.tech
              </a>
            </span>
            <Link
              href="/privacy"
              className="font-semibold text-[var(--brand-strong)] hover:underline"
            >
              Baca Kebijakan Privasi
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
