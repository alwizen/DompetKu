import type { SupabaseClient } from "@supabase/supabase-js";
import { todayISO } from "./format";
import type { RecurringFrequency, RecurringTransaction } from "./types";

function addPeriod(dateISO: string, frequency: RecurringFrequency): string {
  const d = new Date(`${dateISO}T00:00:00`);
  if (frequency === "weekly") {
    d.setDate(d.getDate() + 7);
  } else {
    const day = d.getDate();
    d.setMonth(d.getMonth() + 1);
    if (d.getDate() < day) d.setDate(0);
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export async function runRecurring(supabase: SupabaseClient): Promise<number> {
  const today = todayISO();
  const { data } = await supabase
    .from("recurring_transactions")
    .select("*")
    .eq("active", true)
    .lte("next_date", today);

  if (!data || data.length === 0) return 0;

  const rows: {
    type: string;
    amount: number;
    category: string;
    note: string | null;
    occurred_on: string;
  }[] = [];
  const updates: { id: string; next_date: string }[] = [];

  for (const r of data as RecurringTransaction[]) {
    let next = r.next_date;
    let guard = 0;
    while (next <= today && guard < 60) {
      rows.push({
        type: r.type,
        amount: r.amount,
        category: r.category,
        note: r.note,
        occurred_on: next,
      });
      next = addPeriod(next, r.frequency);
      guard++;
    }
    if (next !== r.next_date) updates.push({ id: r.id, next_date: next });
  }

  if (rows.length > 0) {
    await supabase.from("transactions").insert(rows);
  }
  await Promise.all(
    updates.map((u) =>
      supabase
        .from("recurring_transactions")
        .update({ next_date: u.next_date })
        .eq("id", u.id),
    ),
  );

  return rows.length;
}
