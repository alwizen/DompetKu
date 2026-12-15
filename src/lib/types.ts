export type TxType = "income" | "expense";
export type DebtKind = "debt" | "receivable";

export interface Transaction {
  id: string;
  user_id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string | null;
  occurred_on: string;
  created_at: string;
}

export interface Debt {
  id: string;
  user_id: string;
  kind: DebtKind;
  counterparty: string;
  amount: number;
  paid_amount: number;
  due_date: string | null;
  note: string | null;
  created_at: string;
}

export interface DebtPayment {
  id: string;
  debt_id: string;
  user_id: string;
  amount: number;
  paid_on: string;
  note: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  kind: TxType;
  name: string;
  created_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  created_at: string;
}

export type RecurringFrequency = "weekly" | "monthly";

export interface RecurringTransaction {
  id: string;
  user_id: string;
  type: TxType;
  amount: number;
  category: string;
  note: string | null;
  frequency: RecurringFrequency;
  next_date: string;
  active: boolean;
  created_at: string;
}

export const isSettled = (d: Pick<Debt, "amount" | "paid_amount">) =>
  d.paid_amount >= d.amount;
