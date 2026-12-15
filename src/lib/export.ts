import { formatIDR, formatDate, todayISO } from "./format";
import type { Transaction } from "./types";

export type ExportRange = "today" | "7d" | "30d" | "custom";

export const EXPORT_RANGES: { value: ExportRange; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "7d", label: "7 hari terakhir" },
  { value: "30d", label: "1 bulan terakhir" },
  { value: "custom", label: "Rentang tanggal" },
];

function offsetISO(days: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function filterByRange(
  txs: Transaction[],
  range: ExportRange,
  from: string,
  to: string,
): Transaction[] {
  if (range === "custom") {
    return txs.filter(
      (t) => (!from || t.occurred_on >= from) && (!to || t.occurred_on <= to),
    );
  }
  if (range === "today") {
    const today = todayISO();
    return txs.filter((t) => t.occurred_on === today);
  }
  const start = offsetISO(range === "7d" ? -6 : -29);
  return txs.filter((t) => t.occurred_on >= start);
}

export function rangeLabel(range: ExportRange, from: string, to: string): string {
  if (range === "custom") {
    const a = from ? formatDate(from) : "awal";
    const b = to ? formatDate(to) : "akhir";
    return `${a} – ${b}`;
  }
  return EXPORT_RANGES.find((r) => r.value === range)?.label ?? "Semua";
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportCsv(txs: Transaction[]) {
  const rows = [["Tanggal", "Jenis", "Kategori", "Catatan", "Jumlah (Rp)"]];
  for (const t of txs) {
    rows.push([
      t.occurred_on,
      t.type === "income" ? "Masuk" : "Keluar",
      t.category,
      t.note ?? "",
      String(t.amount),
    ]);
  }
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  download(blob, `transaksi-${todayISO()}.csv`);
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function exportPdf(txs: Transaction[], label: string) {
  const w = window.open("", "_blank");
  if (!w) return;

  const income = txs
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);
  const expense = txs
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const rows = txs
    .map(
      (t) => `<tr>
        <td>${formatDate(t.occurred_on)}</td>
        <td>${t.type === "income" ? "Masuk" : "Keluar"}</td>
        <td>${esc(t.category)}</td>
        <td>${esc(t.note ?? "")}</td>
        <td class="num">${formatIDR(t.amount)}</td>
      </tr>`,
    )
    .join("");

  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8" />
    <title>Laporan Transaksi</title>
    <style>
      * { box-sizing: border-box; }
      body { font-family: system-ui, sans-serif; color: #22303f; padding: 32px; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      .sub { color: #6b7a8c; font-size: 13px; margin-bottom: 20px; }
      .totals { display: flex; gap: 24px; margin-bottom: 20px; font-size: 13px; }
      .totals strong { font-size: 15px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; }
      th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
      th { background: #f1f5f9; font-weight: 600; }
      .num { text-align: right; white-space: nowrap; }
      @media print { body { padding: 0; } }
    </style></head>
    <body>
      <h1>Laporan Transaksi</h1>
      <p class="sub">Rentang: ${esc(label)} · ${txs.length} transaksi</p>
      <div class="totals">
        <span>Masuk: <strong>${formatIDR(income)}</strong></span>
        <span>Keluar: <strong>${formatIDR(expense)}</strong></span>
        <span>Selisih: <strong>${formatIDR(income - expense)}</strong></span>
      </div>
      <table>
        <thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Catatan</th><th class="num">Jumlah</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </body></html>`);
  w.document.close();
  w.focus();
  setTimeout(() => w.print(), 300);
}
