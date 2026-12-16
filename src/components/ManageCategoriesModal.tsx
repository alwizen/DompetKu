"use client";

import { useState } from "react";
import { Modal } from "@/components/Modal";
import { TrashIcon } from "@/components/icons";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import type { Category, TxType } from "@/lib/types";

export function ManageCategoriesModal({
  open,
  onClose,
  categories,
  onAdd,
  onDelete,
  error,
}: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  onAdd: (kind: TxType, name: string) => void;
  onDelete: (id: string) => void;
  error: string | null;
}) {
  const [kind, setKind] = useState<TxType>("expense");
  const [name, setName] = useState("");

  const defaults = kind === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const custom = categories.filter((c) => c.kind === kind);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd(kind, trimmed);
    setName("");
  }

  return (
    <Modal open={open} title="Kelola kategori" onClose={onClose}>
      <div className="segmented">
        {(
          [
            ["expense", "Pengeluaran"],
            ["income", "Pemasukan"],
          ] as [TxType, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setKind(value)}
            aria-pressed={kind === value}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-4 flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="Nama kategori baru"
          className="input"
          aria-label="Nama kategori baru"
        />
        <button type="submit" className="btn btn-primary shrink-0">
          Tambah
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}

      <div className="mt-5">
        <p className="label">Kategori bawaan</p>
        <div className="flex flex-wrap gap-1.5">
          {defaults.map((c) => (
            <span
              key={c}
              className="rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs muted"
            >
              {c}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <p className="label">Kategori custom</p>
        {custom.length === 0 ? (
          <p className="text-sm muted">Belum ada kategori custom.</p>
        ) : (
          <ul className="space-y-1.5">
            {custom.map((c) => (
              <li
                key={c.id}
                className="flex items-center justify-between rounded-xl bg-[var(--surface-2)] px-3 py-2 text-sm"
              >
                <span className="truncate font-medium">{c.name}</span>
                <button
                  type="button"
                  onClick={() => onDelete(c.id)}
                  className="btn !border-0 !bg-transparent !p-1.5 muted hover:text-[var(--danger)]"
                  aria-label={`Hapus kategori ${c.name}`}
                >
                  <TrashIcon className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 flex justify-end">
        <button type="button" onClick={onClose} className="btn btn-subtle w-full sm:w-auto">
          Selesai
        </button>
      </div>
    </Modal>
  );
}
