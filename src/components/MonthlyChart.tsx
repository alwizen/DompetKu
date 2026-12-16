"use client";

import { memo, useMemo, useState } from "react";
import { formatIDR, formatShortMonth } from "@/lib/format";
import type { Transaction } from "@/lib/types";

type RangeKey = "7d" | "30d" | "3m" | "6m" | "12m";

const RANGES: { value: RangeKey; label: string }[] = [
  { value: "7d", label: "7H" },
  { value: "30d", label: "30H" },
  { value: "3m", label: "3B" },
  { value: "6m", label: "6B" },
  { value: "12m", label: "1T" },
];

interface Bucket {
  key: string;
  label: string;
  income: number;
  expense: number;
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

const pad = (n: number) => String(n).padStart(2, "0");

function buildData(range: RangeKey, txs: Transaction[]): Bucket[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const buckets: Bucket[] = [];
  const lookup = new Map<string, Bucket>();
  const monthly = range.endsWith("m");

  if (!monthly) {
    const days = range === "7d" ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = iso(d);
      const bucket = { key, label: String(d.getDate()), income: 0, expense: 0 };
      buckets.push(bucket);
      lookup.set(key, bucket);
    }
  } else {
    const count = range === "3m" ? 3 : range === "6m" ? 6 : 12;
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      const bucket = {
        key,
        label: formatShortMonth(d),
        income: 0,
        expense: 0,
      };
      buckets.push(bucket);
      lookup.set(key, bucket);
    }
  }

  for (const t of txs) {
    const key = monthly ? t.occurred_on.slice(0, 7) : t.occurred_on;
    const bucket = lookup.get(key);
    if (!bucket) continue;
    if (t.type === "income") bucket.income += t.amount;
    else bucket.expense += t.amount;
  }

  return buckets;
}

export const CashflowChart = memo(function CashflowChart({
  transactions,
  embedded = false,
}: {
  transactions: Transaction[];
  embedded?: boolean;
}) {
  const [range, setRange] = useState<RangeKey>("6m");
  const [active, setActive] = useState<number | null>(null);
  const data = useMemo(() => buildData(range, transactions), [range, transactions]);
  const max = useMemo(
    () => Math.max(1, ...data.flatMap((d) => [d.income, d.expense])),
    [data],
  );
  const labelStep = data.length > 7 ? Math.ceil(data.length / 6) : 1;
  const activeItem = active !== null ? data[active] : null;

  const content = (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[var(--income-text)]" />
            Masuk
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[var(--expense-text)]" />
            Keluar
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-[var(--surface-2)] p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.value}
              type="button"
              onClick={() => {
                setRange(r.value);
                setActive(null);
              }}
              aria-pressed={range === r.value}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                range === r.value
                  ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                  : "muted"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-end gap-1 sm:gap-2">
        {data.map((d, i) => (
          <button
            key={d.key}
            type="button"
            onClick={() => setActive(active === i ? null : i)}
            className="flex flex-1 flex-col items-center gap-1.5 rounded-lg py-0.5"
            aria-label={`${d.label}: masuk ${formatIDR(d.income)}, keluar ${formatIDR(d.expense)}`}
          >
            <div className="flex h-36 w-full items-end justify-center gap-0.5 sm:gap-1">
              <div
                className={`chart-bar chart-bar-income w-1/2 max-w-3.5 rounded-t-md ${
                  active !== null && active !== i ? "opacity-35" : ""
                }`}
                style={{ height: barHeight(d.income, max) }}
              />
              <div
                className={`chart-bar chart-bar-expense w-1/2 max-w-3.5 rounded-t-md ${
                  active !== null && active !== i ? "opacity-35" : ""
                }`}
                style={{ height: barHeight(d.expense, max) }}
              />
            </div>
            <span className="h-3.5 whitespace-nowrap text-[10px] font-medium muted">
              {i % labelStep === 0 ? d.label : ""}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-3">
        {activeItem ? (
          <div className="surface-inset flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-xs">
            <span className="font-semibold">{activeItem.label}</span>
            <span className="font-semibold tabular text-[var(--income-text)]">
              +{formatIDR(activeItem.income)}
            </span>
            <span className="font-semibold tabular text-[var(--expense-text)]">
              -{formatIDR(activeItem.expense)}
            </span>
          </div>
        ) : (
          <p className="text-center text-[11px] muted">
            Ketuk batang grafik untuk lihat rincian
          </p>
        )}
      </div>
    </>
  );

  if (embedded) return <div>{content}</div>;
  return <section className="card p-4 sm:p-5">{content}</section>;
});

function barHeight(value: number, max: number): string {
  if (value <= 0) return "0%";
  return `max(4px, ${(value / max) * 100}%)`;
}
