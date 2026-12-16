"use client";

import { memo, useMemo, useState } from "react";
import { formatCompactIDR, formatIDR } from "@/lib/format";

const PALETTE = [
  "#059669",
  "#0284c7",
  "#d97706",
  "#e11d48",
  "#7c3aed",
  "#0d9488",
  "#ea580c",
  "#64748b",
];

export interface CategorySlice {
  category: string;
  amount: number;
}

export const CategoryDonut = memo(function CategoryDonut({
  title,
  data,
  embedded = false,
}: {
  title?: string;
  data: CategorySlice[];
  embedded?: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);

  const { arcs, total, circ, radius } = useMemo(() => {
    const sorted = [...data].sort((a, b) => b.amount - a.amount);
    const top = sorted.slice(0, 6);
    const restTotal = sorted.slice(6).reduce((s, d) => s + d.amount, 0);
    const slices =
      restTotal > 0
        ? [...top, { category: "Lainnya", amount: restTotal }]
        : top;

    const sum = slices.reduce((s, d) => s + d.amount, 0);
    const r = 56;
    const c = 2 * Math.PI * r;
    const list: {
      category: string;
      amount: number;
      pct: number;
      color: string;
      dash: number;
      offset: number;
    }[] = [];

    let cursor = 0;
    for (let i = 0; i < slices.length; i++) {
      const d = slices[i];
      const dash = sum > 0 ? (d.amount / sum) * c : 0;
      list.push({
        category: d.category,
        amount: d.amount,
        pct: sum > 0 ? Math.round((d.amount / sum) * 100) : 0,
        color: PALETTE[i % PALETTE.length],
        dash,
        offset: cursor,
      });
      cursor += dash;
    }
    return { arcs: list, total: sum, circ: c, radius: r };
  }, [data]);

  const activeArc = selected ? arcs.find((a) => a.category === selected) : null;

  const content = (
    <>
      {title && <h2 className="mb-4 text-sm font-semibold">{title}</h2>}

      {total === 0 ? (
        <p className="py-8 text-center text-sm muted">
          Belum ada pengeluaran di bulan ini.
        </p>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative shrink-0">
            <svg viewBox="0 0 160 160" className="size-36 sm:size-40">
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="var(--surface-2)"
                strokeWidth="20"
              />
              {arcs.map((a) => (
                <circle
                  key={a.category}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={a.color}
                  strokeWidth={activeArc?.category === a.category ? "24" : "20"}
                  strokeDasharray={`${Math.max(0, a.dash - 1.5)} ${circ}`}
                  strokeDashoffset={-a.offset}
                  opacity={activeArc && activeArc.category !== a.category ? 0.35 : 1}
                  transform="rotate(-90 80 80)"
                />
              ))}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
              <span className="max-w-full truncate text-[10px] font-medium muted">
                {activeArc ? activeArc.category : "Total keluar"}
              </span>
              <span className="text-xs font-bold tabular sm:text-sm">
                {formatCompactIDR(activeArc ? activeArc.amount : total)}
              </span>
            </div>
          </div>

          <ul className="w-full min-w-0 space-y-1.5">
            {arcs.map((a) => {
              const isSelected = activeArc?.category === a.category;
              return (
                <li key={a.category}>
                  <button
                    type="button"
                    onClick={() =>
                      setSelected((cur) => (cur === a.category ? null : a.category))
                    }
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs sm:text-sm ${
                      isSelected ? "bg-[var(--surface-2)]" : ""
                    }`}
                  >
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: a.color }}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {a.category}
                    </span>
                    <span className="shrink-0 font-semibold tabular">
                      {formatIDR(a.amount)}
                    </span>
                    <span className="w-8 shrink-0 text-right text-[11px] muted tabular">
                      {a.pct}%
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );

  if (embedded) return <div>{content}</div>;
  return <section className="card p-4 sm:p-5">{content}</section>;
});
