"use client";

import { useEffect } from "react";
import Link from "next/link";
import { formatIDR, formatDate, todayISO } from "@/lib/format";
import { isSettled } from "@/lib/types";
import type { Debt } from "@/lib/types";

function dayDiff(fromISO: string, toISO: string): number {
  const a = new Date(`${fromISO}T00:00:00`);
  const b = new Date(`${toISO}T00:00:00`);
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

export function ReminderCard({ debts }: { debts: Debt[] }) {
  const today = todayISO();
  const items = debts
    .filter((d) => !isSettled(d) && d.due_date)
    .map((d) => ({ debt: d, days: dayDiff(d.due_date as string, today) }))
    .filter((x) => x.days <= 7)
    .sort((a, b) => a.days - b.days);

  useEffect(() => {
    if (items.length === 0) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
      return;
    }
    const key = `reminder-notified-${today}`;
    if (localStorage.getItem(key)) return;
    const overdue = items.filter((x) => x.days < 0).length;
    new Notification("Pengingat hutang", {
      body: overdue
        ? `${overdue} tagihan terlambat, ${items.length} perlu perhatian.`
        : `${items.length} tagihan jatuh tempo dalam 7 hari.`,
    });
    localStorage.setItem(key, "1");
  }, [items, today]);

  async function enable() {
    if (typeof Notification === "undefined") {
      window.alert("Browser ini tidak mendukung notifikasi.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      new Notification("Pengingat aktif", {
        body: "Kamu akan diberi tahu saat ada tagihan mendekati jatuh tempo.",
      });
    }
  }

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-semibold">Pengingat</h2>
        <Link
          href="/debts"
          className="text-xs font-medium text-[var(--brand-strong)] hover:underline"
        >
          Kelola
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm muted">
          Tidak ada tagihan yang jatuh tempo dalam 7 hari ke depan.
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map(({ debt, days }) => (
            <li
              key={debt.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{debt.counterparty}</p>
                <p className="text-xs muted">
                  {days < 0
                    ? `Terlambat ${-days} hari · ${formatDate(debt.due_date)}`
                    : days === 0
                      ? "Jatuh tempo hari ini"
                      : `${days} hari lagi · ${formatDate(debt.due_date)}`}
                </p>
              </div>
              <span className="shrink-0 font-semibold tabular text-[var(--amber)]">
                {formatIDR(debt.amount - debt.paid_amount)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={enable}
        className="btn btn-ghost mt-3 w-full !py-1.5 !text-xs"
      >
        Aktifkan notifikasi
      </button>
    </section>
  );
}
