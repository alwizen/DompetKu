"use client";

import { useMemo, useState } from "react";
import { formatIDR } from "@/lib/format";
import type { Transaction } from "@/lib/types";

type RangeKey = "today" | "yesterday" | "7d" | "30d" | "3m" | "6m" | "12m";

const RANGES: { value: RangeKey; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "yesterday", label: "Kemarin" },
  { value: "7d", label: "7 hari terakhir" },
  { value: "30d", label: "1 bulan terakhir" },
  { value: "3m", label: "3 bulan" },
  { value: "6m", label: "6 bulan" },
  { value: "12m", label: "1 tahun" },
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

  const addDaily = (d: Date, label?: string) => {
    const key = iso(d);
    const bucket = { key, label: label ?? String(d.getDate()), income: 0, expense: 0 };
    buckets.push(bucket);
    lookup.set(key, bucket);
  };

  if (range === "today") {
    addDaily(today, "Hari ini");
  } else if (range === "yesterday") {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    addDaily(y, "Kemarin");
  } else if (range === "7d" || range === "30d") {
    const days = range === "7d" ? 7 : 30;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      addDaily(d);
    }
  } else {
    const count = range === "3m" ? 3 : range === "6m" ? 6 : 12;
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      const bucket = {
        key,
        label: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(d),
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

export function CashflowChart({ transactions }: { transactions: Transaction[] }) {
  const [range, setRange] = useState<RangeKey>("6m");
  const [active, setActive] = useState<number | null>(null);
  const data = useMemo(() => buildData(range, transactions), [range, transactions]);
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const labelStep = data.length > 7 ? Math.ceil(data.length / 6) : 1;

  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold">Arus kas</h2>
        <select
          value={range}
          onChange={(e) => {
            setRange(e.target.value as RangeKey);
            setActive(null);
          }}
          className="select !w-auto !py-1.5 text-xs"
          aria-label="Pilih rentang arus kas"
        >
          {RANGES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-4 flex gap-3 text-xs muted">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[var(--brand)]" />
          Masuk
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[var(--danger)]" />
          Keluar
        </span>
      </div>

      <div className="flex items-end gap-1 sm:gap-2">
        {data.map((d, i) => (
          <button
            key={d.key}
            type="button"
            onClick={() => setActive(active === i ? null : i)}
            className="flex flex-1 flex-col items-center gap-2 rounded-lg"
            aria-label={`${d.label}: masuk ${formatIDR(d.income)}, keluar ${formatIDR(d.expense)}`}
          >
            <div className="flex h-40 w-full items-end justify-center gap-0.5 sm:gap-1">
              <div
                className={`chart-bar chart-bar-income w-1/2 max-w-4 rounded-t-lg ${
                  active !== null && active !== i ? "opacity-50" : ""
                }`}
                style={{ height: barHeight(d.income, max) }}
                title={`Masuk ${formatIDR(d.income)}`}
              />
              <div
                className={`chart-bar chart-bar-expense w-1/2 max-w-4 rounded-t-lg ${
                  active !== null && active !== i ? "opacity-50" : ""
                }`}
                style={{ height: barHeight(d.expense, max) }}
                title={`Keluar ${formatIDR(d.expense)}`}
              />
            </div>
            <span className="h-3 whitespace-nowrap text-[11px] muted">
              {i % labelStep === 0 ? d.label : ""}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-3 min-h-[2.5rem]">
        {active !== null ? (
          <div className="clay-inset flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-xs">
            <span className="font-semibold">{data[active].label}</span>
            <span className="text-[var(--income-text)]">
              Masuk {formatIDR(data[active].income)}
            </span>
            <span className="text-[var(--expense-text)]">
              Keluar {formatIDR(data[active].expense)}
            </span>
          </div>
        ) : (
          <p className="text-center text-[11px] muted">
            Ketuk batang untuk melihat detail
          </p>
        )}
      </div>
    </section>
  );
}

function barHeight(value: number, max: number): string {
  if (value <= 0) return "0%";
  return `max(4px, ${(value / max) * 100}%)`;
}
