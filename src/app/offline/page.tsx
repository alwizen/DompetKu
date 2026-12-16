import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="card max-w-sm p-8 text-center">
        <h1 className="text-lg font-bold">Kamu sedang offline</h1>
        <p className="mt-2 text-sm muted">
          Koneksi internet tidak tersedia. Coba lagi setelah jaringan kembali
          untuk menyinkronkan data terbaru.
        </p>
        <Link href="/dashboard" className="btn btn-primary mt-5 w-full">
          Coba lagi
        </Link>
      </div>
    </main>
  );
}
