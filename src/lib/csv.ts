import type { TxType } from "./types";

export interface ImportRow {
  type: TxType;
  amount: number;
  category: string;
  note: string | null;
  occurred_on: string;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function normalizeType(value: string): TxType | null {
  const v = value.trim().toLowerCase();
  if (v === "masuk" || v === "income" || v === "pemasukan") return "income";
  if (v === "keluar" || v === "expense" || v === "pengeluaran") return "expense";
  return null;
}

function normalizeDate(value: string): string | null {
  const v = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return null;
}

export function parseTransactionRows(text: string): {
  rows: ImportRow[];
  invalid: number;
} {
  const raw = parseCsv(text);
  const rows: ImportRow[] = [];
  let invalid = 0;

  const start = raw[0]?.[0]?.toLowerCase().includes("tanggal") ? 1 : 0;

  for (let i = start; i < raw.length; i++) {
    const cells = raw[i].map((c) => c.trim());
    if (cells.every((c) => c === "")) continue;

    const date = normalizeDate(cells[0] ?? "");
    const type = normalizeType(cells[1] ?? "");
    const amount = Number((cells[4] ?? "").replace(/[^\d]/g, ""));
    const category = cells[2] ?? "";

    if (!date || !type || !Number.isFinite(amount) || amount <= 0) {
      invalid++;
      continue;
    }

    rows.push({
      type,
      amount: Math.round(amount),
      category: category || "Lainnya",
      note: cells[3]?.trim() || null,
      occurred_on: date,
    });
  }

  return { rows, invalid };
}
