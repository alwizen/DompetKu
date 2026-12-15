import { formatIDR } from "@/lib/format";

const PALETTE = [
  "#ec4899",
  "#f59e0b",
  "#0ea5e9",
  "#8b5cf6",
  "#10b981",
  "#ef4444",
  "#14b8a6",
  "#f97316",
];

export interface CategorySlice {
  category: string;
  amount: number;
}

export function CategoryDonut({
  title,
  data,
}: {
  title: string;
  data: CategorySlice[];
}) {
  const sorted = [...data].sort((a, b) => b.amount - a.amount);
  const top = sorted.slice(0, 6);
  const restTotal = sorted.slice(6).reduce((s, d) => s + d.amount, 0);
  const slices =
    restTotal > 0
      ? [...top, { category: "Lainnya", amount: restTotal }]
      : top;

  const total = slices.reduce((s, d) => s + d.amount, 0);
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const arcs: {
    category: string;
    amount: number;
    color: string;
    dash: number;
    offset: number;
  }[] = [];
  let cursor = 0;
  for (let i = 0; i < slices.length; i++) {
    const d = slices[i];
    const dash = (d.amount / total) * circ;
    arcs.push({
      category: d.category,
      amount: d.amount,
      color: PALETTE[i % PALETTE.length],
      dash,
      offset: cursor,
    });
    cursor += dash;
  }

  return (
    <section className="card p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>

      {total === 0 ? (
        <p className="py-8 text-center text-sm muted">
          Belum ada pengeluaran di periode ini.
        </p>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <svg viewBox="0 0 160 160" className="size-40">
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="var(--surface-2)"
                strokeWidth="22"
              />
              {arcs.map((a) => (
                <circle
                  key={a.category}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={a.color}
                  strokeWidth="22"
                  strokeDasharray={`${a.dash} ${circ - a.dash}`}
                  strokeDashoffset={-a.offset}
                  transform="rotate(-90 80 80)"
                />
              ))}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] muted">Total</span>
              <span className="text-sm font-bold tabular">{formatIDR(total)}</span>
            </div>
          </div>

          <ul className="w-full min-w-0 space-y-2">
            {arcs.map((a) => (
              <li key={a.category} className="flex items-center gap-2 text-sm">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ background: a.color }}
                />
                <span className="min-w-0 flex-1 truncate">{a.category}</span>
                <span className="shrink-0 font-medium tabular">
                  {formatIDR(a.amount)}
                </span>
                <span className="w-9 shrink-0 text-right text-xs muted">
                  {Math.round((a.amount / total) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
