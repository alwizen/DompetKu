import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="card max-w-sm p-8 text-center">
        <h1 className="text-xl font-bold">Kamu sedang offline</h1>
        <p className="mt-2 text-sm muted">
          Koneksi internet tidak tersedia. Data keuanganmu butuh koneksi untuk
          dimuat. Coba lagi setelah jaringan kembali.
        </p>
        <Link href="/dashboard" className="btn btn-primary mt-5">
          Coba lagi
        </Link>
      </div>
    </main>
  );
}
