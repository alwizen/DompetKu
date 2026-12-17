import type { Metadata } from "next";
import Link from "next/link";
import { WalletIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BackButton } from "@/components/BackButton";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description: "Bagaimana Dompetku menyimpan dan melindungi data keuangan pribadimu.",
};

export default function PrivacyPage() {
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
            <h1 className="text-2xl font-bold tracking-tight">Kebijakan Privasi</h1>
            <p className="mt-1 text-xs muted">Terakhir diperbarui: Desember 2026</p>
          </header>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">1. Data yang Kami Kumpulkan</h2>
            <p className="muted">
              Saat kamu masuk menggunakan akun Google, Dompetku hanya menerima
              informasi dasar profil (nama tampilan dan alamat email) untuk
              identifikasi akun. Kami tidak pernah melihat, meminta, atau menyimpan
              kata sandi akun Google-mu.
            </p>
            <p className="muted">
              Selain itu, kami menyimpan data keuangan yang kamu masukkan secara
              sukarela ke dalam aplikasi, seperti transaksi pemasukan/pengeluaran,
              daftar dompet, kategori, anggaran bulanan, transaksi berulang, serta
              catatan hutang dan piutang.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">2. Cara Data Digunakan</h2>
            <p className="muted">
              Seluruh data hanya digunakan untuk menampilkan saldo, ringkasan, grafik
              arus kas, pengingat jatuh tempo, dan fitur export/import milikmu sendiri.
              Kami tidak menjual, menyewakan, atau membagikan data keuangan pribadimu
              kepada pengiklan maupun pihak ketiga mana pun.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">3. Penyimpanan & Keamanan</h2>
            <p className="muted">
              Data akunmu disimpan secara terenkripsi menggunakan infrastruktur
              Supabase dengan kebijakan <em>Row Level Security (RLS)</em> sehingga
              setiap catatan hanya dapat diakses oleh akun pemiliknya.
            </p>
            <p className="muted">
              Untuk mempercepat tampilan di perangkat mobile (PWA), sebagian salinan
              ringkas data juga disimpan sementara pada penyimpanan lokal browser
              (<code>localStorage</code>) dan otomatis dihapus saat kamu menekan tombol
              Keluar dari menu Saya.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">4. Kendali Atas Datamu</h2>
            <p className="muted">
              Kamu memegang kendali penuh atas data yang kamu catat. Kapan saja, kamu
              dapat mengunduh riwayat transaksimu dalam format CSV/PDF, mengubah nama
              tampilan, atau menghapus transaksi, dompet, dan catatan hutang/piutang
              langsung dari dalam aplikasi.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed">
            <h2 className="text-base font-bold">5. Perubahan Kebijakan</h2>
            <p className="muted">
              Kebijakan privasi ini dapat diperbarui sewaktu-waktu seiring
              pengembangan fitur Dompetku. Tanggal pembaruan terbaru akan selalu
              dicantumkan di bagian atas halaman ini.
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
              href="/terms"
              className="font-semibold text-[var(--brand-strong)] hover:underline"
            >
              Baca Syarat & Ketentuan
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
