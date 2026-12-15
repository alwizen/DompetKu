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

export const isSettled = (d: Pick<Debt, "amount" | "paid_amount">) =>
  d.paid_amount >= d.amount;
