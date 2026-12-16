"use client";

import { memo, useEffect, useMemo } from "react";
import Link from "next/link";
import { formatIDR, formatDate, todayISO } from "@/lib/format";
import { isSettled } from "@/lib/types";
import type { Debt } from "@/lib/types";
import { BellIcon } from "@/components/icons";

function dayDiff(fromISO: string, toISO: string): number {
  const a = new Date(`${fromISO}T00:00:00`);
  const b = new Date(`${toISO}T00:00:00`);
  return Math.round((a.getTime() - b.getTime()) / 86_400_000);
}

export const ReminderCard = memo(function ReminderCard({ debts }: { debts: Debt[] }) {
  const today = todayISO();
  const items = useMemo(
    () =>
      debts
        .filter((d) => !isSettled(d) && d.due_date)
        .map((d) => ({ debt: d, days: dayDiff(d.due_date as string, today) }))
        .filter((x) => x.days <= 7)
        .sort((a, b) => a.days - b.days),
    [debts, today],
  );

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

  // Keep dashboard clean when there are no urgent reminders
  if (items.length === 0) return null;

  return (
    <section className="card border-[var(--amber)]/30 bg-[var(--amber-soft)]/50 p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BellIcon className="size-4 text-[var(--amber)]" />
          <h2 className="text-sm font-bold">
            Pengingat jatuh tempo ({items.length})
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={enable}
            className="text-xs font-medium muted hover:text-[var(--text)]"
          >
            Notifikasi
          </button>
          <Link
            href="/debts"
            className="text-xs font-semibold text-[var(--brand-strong)] hover:underline"
          >
            Lihat
          </Link>
        </div>
      </div>

      <ul className="space-y-1.5">
        {items.slice(0, 3).map(({ debt, days }) => (
          <li
            key={debt.id}
            className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface)] px-3 py-2 text-xs sm:text-sm"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold">{debt.counterparty}</p>
              <p
                className={`text-[11px] ${
                  days < 0 ? "font-semibold text-[var(--danger)]" : "muted"
                }`}
              >
                {days < 0
                  ? `Terlambat ${-days} hari · ${formatDate(debt.due_date)}`
                  : days === 0
                    ? "Jatuh tempo hari ini"
                    : `${days} hari lagi · ${formatDate(debt.due_date)}`}
              </p>
            </div>
            <span className="shrink-0 font-bold tabular text-[var(--amber)]">
              {formatIDR(debt.amount - debt.paid_amount)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
});
