"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { createClient } from "@/lib/supabase/client";
import { runRecurring } from "@/lib/recurring";
import { todayISO } from "@/lib/format";
import type {
  Account,
  Budget,
  Category,
  Debt,
  DebtPayment,
  RecurringTransaction,
  Transaction,
} from "@/lib/types";

interface CachedSnapshot {
  v: 1;
  savedAt: number;
  transactions: Transaction[];
  accounts: Account[];
  debts: Debt[];
  debtPayments: DebtPayment[];
  budgets: Budget[];
  categories: Category[];
  recurring: RecurringTransaction[];
}

interface WalletContextValue {
  userId: string;
  userName: string;
  userEmail: string;
  setUserName: (name: string) => void;
  transactions: Transaction[];
  accounts: Account[];
  debts: Debt[];
  debtPayments: DebtPayment[];
  budgets: Budget[];
  categories: Category[];
  recurring: RecurringTransaction[];
  loading: boolean;
  syncing: boolean;
  error: string | null;
  setTransactions: Dispatch<SetStateAction<Transaction[]>>;
  setAccounts: Dispatch<SetStateAction<Account[]>>;
  setDebts: Dispatch<SetStateAction<Debt[]>>;
  setDebtPayments: Dispatch<SetStateAction<DebtPayment[]>>;
  setBudgets: Dispatch<SetStateAction<Budget[]>>;
  setCategories: Dispatch<SetStateAction<Category[]>>;
  setRecurring: Dispatch<SetStateAction<RecurringTransaction[]>>;
  refreshAll: () => Promise<void>;
  refreshTransactions: () => Promise<void>;
  refreshAccounts: () => Promise<void>;
  refreshDebts: () => Promise<void>;
  refreshBudgets: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshRecurring: () => Promise<void>;
}

const WalletContext = createContext<WalletContextValue | null>(null);

const CACHE_PREFIX = "dompetku-cache-v1:";
const RECURRING_PREFIX = "dompetku-recurring-day:";

function readCache(userId: string): CachedSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedSnapshot;
    if (parsed?.v !== 1 || !Array.isArray(parsed.transactions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(userId: string, snapshot: Omit<CachedSnapshot, "v" | "savedAt">) {
  if (typeof window === "undefined") return;
  try {
    const payload: CachedSnapshot = {
      v: 1,
      savedAt: Date.now(),
      ...snapshot,
    };
    window.localStorage.setItem(`${CACHE_PREFIX}${userId}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function WalletDataProvider({
  userId,
  userName: initialUserName,
  userEmail,
  children,
}: {
  userId: string;
  userName: string;
  userEmail: string;
  children: React.ReactNode;
}) {
  const [userName, setUserName] = useState(initialUserName);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [debtPayments, setDebtPayments] = useState<DebtPayment[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurring, setRecurring] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasCacheRef = useRef(false);

  // Persist snapshot whenever data changes after initial load
  useEffect(() => {
    if (loading) return;
    const id = window.setTimeout(() => {
      writeCache(userId, {
        transactions,
        accounts,
        debts,
        debtPayments,
        budgets,
        categories,
        recurring,
      });
    }, 150);
    return () => window.clearTimeout(id);
  }, [
    userId,
    loading,
    transactions,
    accounts,
    debts,
    debtPayments,
    budgets,
    categories,
    recurring,
  ]);

  const refreshTransactions = useCallback(async () => {
    const supabase = createClient();
    const { data, error: err } = await supabase
      .from("transactions")
      .select("*")
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false });
    if (!err && data) setTransactions(data);
  }, []);

  const refreshAccounts = useCallback(async () => {
    const supabase = createClient();
    const { data, error: err } = await supabase
      .from("accounts")
      .select("*")
      .order("created_at", { ascending: true });
    if (!err && data) setAccounts(data);
  }, []);

  const refreshDebts = useCallback(async () => {
    const supabase = createClient();
    const [debtRes, payRes] = await Promise.all([
      supabase.from("debts").select("*").order("created_at", { ascending: false }),
      supabase.from("debt_payments").select("*").order("paid_on", { ascending: false }),
    ]);
    if (!debtRes.error && debtRes.data) setDebts(debtRes.data);
    if (!payRes.error && payRes.data) setDebtPayments(payRes.data);
  }, []);

  const refreshBudgets = useCallback(async () => {
    const supabase = createClient();
    const { data, error: err } = await supabase.from("budgets").select("*");
    if (!err && data) setBudgets(data);
  }, []);

  const refreshCategories = useCallback(async () => {
    const supabase = createClient();
    const { data, error: err } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: true });
    if (!err && data) setCategories(data);
  }, []);

  const refreshRecurring = useCallback(async () => {
    const supabase = createClient();
    const { data, error: err } = await supabase
      .from("recurring_transactions")
      .select("*")
      .order("created_at", { ascending: false });
    if (!err && data) setRecurring(data);
  }, []);

  const refreshAll = useCallback(async () => {
    setSyncing(true);
    const supabase = createClient();
    const [txRes, accRes, debtRes, payRes, budgetRes, catRes, recRes] =
      await Promise.all([
        supabase
          .from("transactions")
          .select("*")
          .order("occurred_on", { ascending: false })
          .order("created_at", { ascending: false }),
        supabase.from("accounts").select("*").order("created_at", { ascending: true }),
        supabase.from("debts").select("*").order("created_at", { ascending: false }),
        supabase
          .from("debt_payments")
          .select("*")
          .order("paid_on", { ascending: false }),
        supabase.from("budgets").select("*"),
        supabase
          .from("categories")
          .select("*")
          .order("created_at", { ascending: true }),
        supabase
          .from("recurring_transactions")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

    if (txRes.error || debtRes.error) {
      if (!hasCacheRef.current) {
        setError("Gagal memuat data. Periksa koneksi lalu coba lagi.");
      }
      setLoading(false);
      setSyncing(false);
      return;
    }

    hasCacheRef.current = true;
    setError(null);
    setTransactions(txRes.data ?? []);
    setAccounts(accRes.data ?? []);
    setDebts(debtRes.data ?? []);
    setDebtPayments(payRes.data ?? []);
    setBudgets(budgetRes.data ?? []);
    setCategories(catRes.data ?? []);
    setRecurring(recRes.data ?? []);
    setLoading(false);
    setSyncing(false);
  }, []);

  // Hydrate local cache immediately, then fetch fresh data + non-blocking daily recurring check
  useEffect(() => {
    let active = true;
    (async () => {
      await Promise.resolve();
      if (!active) return;
      const cached = readCache(userId);
      if (cached) {
        hasCacheRef.current = true;
        setTransactions(cached.transactions);
        setAccounts(cached.accounts);
        setDebts(cached.debts);
        setDebtPayments(cached.debtPayments);
        setBudgets(cached.budgets);
        setCategories(cached.categories);
        setRecurring(cached.recurring);
        setLoading(false);
      }

      await refreshAll();
      if (!active) return;
      const today = todayISO();
      const recKey = `${RECURRING_PREFIX}${userId}`;
      try {
        if (window.sessionStorage.getItem(recKey) === today) return;
        window.sessionStorage.setItem(recKey, today);
      } catch {
        // continue
      }
      const supabase = createClient();
      const inserted = await runRecurring(supabase).catch(() => 0);
      if (active && inserted > 0) {
        await Promise.all([refreshTransactions(), refreshRecurring()]);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId, refreshAll, refreshTransactions, refreshRecurring]);

  const value = useMemo<WalletContextValue>(
    () => ({
      userId,
      userName,
      userEmail,
      setUserName,
      transactions,
      accounts,
      debts,
      debtPayments,
      budgets,
      categories,
      recurring,
      loading,
      syncing,
      error,
      setTransactions,
      setAccounts,
      setDebts,
      setDebtPayments,
      setBudgets,
      setCategories,
      setRecurring,
      refreshAll,
      refreshTransactions,
      refreshAccounts,
      refreshDebts,
      refreshBudgets,
      refreshCategories,
      refreshRecurring,
    }),
    [
      userId,
      userName,
      userEmail,
      setUserName,
      transactions,
      accounts,
      debts,
      debtPayments,
      budgets,
      categories,
      recurring,
      loading,
      syncing,
      error,
      refreshAll,
      refreshTransactions,
      refreshAccounts,
      refreshDebts,
      refreshBudgets,
      refreshCategories,
      refreshRecurring,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWalletData(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWalletData must be used inside WalletDataProvider");
  }
  return ctx;
}
