"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HomeIcon,
  SwapIcon,
  HandCoinsIcon,
  LogoutIcon,
  WalletIcon,
  PlusIcon,
} from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useWalletData } from "@/lib/wallet-store";

const NAV_LEFT = [
  { href: "/dashboard", label: "Beranda", Icon: HomeIcon },
  { href: "/transactions", label: "Transaksi", Icon: SwapIcon },
];

const NAV_RIGHT = [
  { href: "/accounts", label: "Dompet", Icon: WalletIcon },
  { href: "/debts", label: "Hutang", Icon: HandCoinsIcon },
];

const NAV_ALL = [
  { href: "/dashboard", label: "Beranda", Icon: HomeIcon },
  { href: "/transactions", label: "Transaksi", Icon: SwapIcon },
  { href: "/accounts", label: "Dompet", Icon: WalletIcon },
  { href: "/debts", label: "Hutang & Piutang", Icon: HandCoinsIcon },
];

export function AppShell({
  name,
  email,
  children,
}: {
  name: string;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { syncing } = useWalletData();
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-[var(--border)] bg-[var(--surface)] px-4 py-6">
        <Link href="/dashboard" className="flex items-center gap-3 px-2">
          <span className="brand-badge size-9">
            <WalletIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <span className="block text-base font-bold leading-tight tracking-tight">
              Dompetku
            </span>
            <span className="block text-[11px] muted">Keuangan pribadi</span>
          </div>
        </Link>

        <Link
          href="/transactions?new=1"
          className="btn btn-primary mt-6 w-full !py-2.5"
        >
          <PlusIcon className="size-4" />
          Catat transaksi
        </Link>

        <nav className="mt-5 flex flex-col gap-1" aria-label="Navigasi utama">
          {NAV_ALL.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              prefetch
              aria-current={isActive(href) ? "page" : undefined}
              className="nav-item"
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="surface-inset mt-auto p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 px-1">
              <p className="truncate text-sm font-semibold">
                {name || "Pengguna"}
              </p>
              <p className="truncate text-[11px] muted">{email}</p>
            </div>
            <ThemeToggle />
          </div>
          <form action="/auth/signout" method="post" className="mt-3">
            <button
              type="submit"
              className="btn btn-ghost w-full !py-1.5 !text-xs"
            >
              <LogoutIcon className="size-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col lg:ml-64">
        {/* Mobile Header: solid surface, zero backdrop-blur for 60fps scrolling */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 lg:hidden">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <span className="brand-badge size-8">
              <WalletIcon className="size-4" />
            </span>
            <span className="text-[15px] font-bold tracking-tight">Dompetku</span>
            {syncing && (
              <span
                className="size-2 rounded-full bg-[var(--brand)] opacity-75"
                title="Menyinkronkan..."
                aria-label="Menyinkronkan data"
              />
            )}
          </Link>
          <div className="flex items-center gap-1.5">
            <ThemeToggle />
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="btn btn-ghost !border-0 !p-2"
                aria-label="Keluar"
              >
                <LogoutIcon className="size-[18px] muted" />
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-24 lg:max-w-3xl lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar: opaque surface, zero backdrop-blur, center Quick Add */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--surface)] pb-safe lg:hidden"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
          {NAV_LEFT.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              prefetch
              aria-current={isActive(href) ? "page" : undefined}
              className="nav-tab"
            >
              <Icon className="size-[21px]" />
              <span>{label}</span>
            </Link>
          ))}

          <div className="flex justify-center">
            <Link
              href="/transactions?new=1"
              prefetch
              aria-label="Tambah transaksi baru"
              className="grid size-12 -translate-y-2 place-items-center rounded-2xl bg-[var(--brand)] text-white shadow-md active:scale-95"
            >
              <PlusIcon className="size-6" />
            </Link>
          </div>

          {NAV_RIGHT.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              prefetch
              aria-current={isActive(href) ? "page" : undefined}
              className="nav-tab"
            >
              <Icon className="size-[21px]" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
