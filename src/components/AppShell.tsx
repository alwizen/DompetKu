"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, SwapIcon, HandCoinsIcon, LogoutIcon, WalletIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: HomeIcon },
  { href: "/transactions", label: "Transaksi", Icon: SwapIcon },
  { href: "/accounts", label: "Dompet", Icon: WalletIcon },
  { href: "/debts", label: "Hutang/Piutang", Icon: HandCoinsIcon },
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
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[var(--surface)] px-4 py-6 lg:shadow-[6px_0_24px_-18px_rgba(0,0,0,0.45)]">
        <Link href="/dashboard" className="flex items-center gap-3 px-2">
          <span className="clay-badge size-10">
            <WalletIcon className="size-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">Dompetku</span>
        </Link>

        <nav className="mt-8 flex flex-col gap-1.5" aria-label="Navigasi utama">
          {NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className="nav-item"
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="clay-inset mt-auto p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 px-1">
              <p className="truncate text-sm font-semibold">{name || "Pengguna"}</p>
              <p className="truncate text-[11px] muted">{email}</p>
            </div>
            <ThemeToggle />
          </div>
          <form action="/auth/signout" method="post" className="mt-3">
            <button type="submit" className="btn btn-ghost w-full !py-1.5 !text-xs">
              <LogoutIcon className="size-4" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <div className="flex-1 lg:ml-64">
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between bg-[var(--bg)]/85 px-4 py-3 backdrop-blur shadow-[0_8px_20px_-16px_rgba(0,0,0,0.5)]">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="clay-badge size-8">
              <WalletIcon className="size-4" />
            </span>
            <span className="font-bold tracking-tight">Dompetku</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="btn btn-ghost !px-2.5 !py-2"
                aria-label="Keluar"
              >
                <LogoutIcon className="size-4" />
              </button>
            </form>
          </div>
        </header>

        <main className="mx-auto w-full max-w-3xl px-4 py-6 pb-28 lg:px-8 lg:py-10 lg:pb-10">
          {children}
        </main>
      </div>

      <nav
        className="lg:hidden fixed inset-x-0 bottom-0 z-20 bg-[var(--surface)]/95 backdrop-blur shadow-[0_-8px_24px_-16px_rgba(0,0,0,0.5)]"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 px-3 py-1">
          {NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className="nav-tab"
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
