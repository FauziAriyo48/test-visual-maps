"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { getUser } from "@/utils/supabase/auth";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import Header from "../components/Header";

type Transaction = {
  id: number;
  user_uuid: string;
  account_id: number | null;
  amount: number;
  type: "income" | "expense";
  category: string | null;
  description: string | null;
  created_at: string;
};

export default function FinancePage() {
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ amount: "", type: "expense" as "income" | "expense", description: "" });

  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      try {
        const currentUser = await getUser();
        if (!isMounted) return;
        setUser(currentUser);
        if (currentUser) await loadTransactions();
      } catch (cause) {
        if (isMounted) {
          setErrorMessage(cause instanceof Error ? cause.message : "Gagal memuat akun.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    void initialize();
    return () => {
      isMounted = false;
    };
  }, []);

  async function loadTransactions() {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setTransactions(data ?? []);
      setErrorMessage(null);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal memuat transaksi.");
    } finally {
      setLoading(false);
    }
  }

  async function addTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setErrorMessage("Silakan masuk sebelum menambahkan transaksi.");
      return;
    }
    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      setErrorMessage("Jumlah transaksi harus lebih besar dari 0.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    try {
      const supabase = createClient();
      const transactionData = {
        amount: Number(form.amount),
        type: form.type,
        description: form.description.trim(),
      };
      const { error } = editingId === null
        ? await supabase
          .from("transactions")
          .insert({
            user_uuid: user.id,
            ...transactionData,
          })
        : await supabase
          .from("transactions")
          .update(transactionData)
          .eq("id", editingId)
          .eq("user_uuid", user.id);
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setEditingId(null);
      setForm({ amount: "", type: "expense", description: "" });
      await loadTransactions();
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  function editTransaction(transaction: Transaction) {
    setEditingId(transaction.id);
    setForm({
      amount: String(transaction.amount),
      type: transaction.type,
      description: transaction.description ?? "",
    });
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ amount: "", type: "expense", description: "" });
    setErrorMessage(null);
  }

  async function deleteTransaction(transaction: Transaction) {
    if (!user || !window.confirm(`Hapus transaksi “${transaction.description ?? "tanpa keterangan"}”?`)) return;

    setSaving(true);
    setErrorMessage(null);
    try {
      const { error } = await createClient()
        .from("transactions")
        .delete()
        .eq("id", transaction.id)
        .eq("user_uuid", user.id);
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      if (editingId === transaction.id) cancelEdit();
      await loadTransactions();
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal menghapus transaksi.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header />
        <main className="flex-1 p-6">
          <p role="status">Memuat data keuangan...</p>
        </main>
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Header />
        <main className="flex flex-1 flex-col items-center justify-center p-6">
          <h1 className="mb-6 text-2xl font-bold">Keuangan</h1>
          <div className="text-center">
            <p className="mb-4">Login untuk mengelola keuangan pribadimu.</p>
            <Link href="/login" className="rounded-lg bg-white px-6 py-2 font-medium text-black">Masuk</Link>
          </div>
        </main>
      </>
    );
  }

  const income = transactions.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0);
  const balance = income - expense;

  return (
    <>
      <Header />
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-bold">Keuangan</h1>
            <Link href="/login" className="text-xs text-white/60 underline">Ganti akun</Link>
          </div>

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white/10 p-4">
              <div className="text-xs text-white/50">Saldo</div>
              <div className="text-2xl font-bold">{balance.toLocaleString("id-ID")}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="text-xs text-white/50">Pemasukan</div>
              <div className="text-xl font-bold text-green-400">+{income.toLocaleString("id-ID")}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="text-xs text-white/50">Pengeluaran</div>
              <div className="text-xl font-bold text-red-400">-{expense.toLocaleString("id-ID")}</div>
            </div>
          </div>

          <form onSubmit={addTransaction} className="mb-6 flex flex-col gap-3 rounded-xl bg-white/10 p-4 sm:flex-row sm:flex-wrap">
            <h2 className="w-full font-semibold">{editingId === null ? "Tambah transaksi" : "Edit transaksi"}</h2>
            <input
              type="number"
              placeholder="Jumlah"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="flex-1 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white"
              required
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as "income" | "expense" })}
              className="rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white"
            >
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
            <input
              type="text"
              placeholder="Keterangan"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="flex-1 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white"
              required
            />
            <button disabled={saving} className="rounded-lg bg-white px-4 py-2 font-medium text-black disabled:opacity-50">
              {saving ? "Menyimpan..." : editingId === null ? "Tambah" : "Simpan perubahan"}
            </button>
            {editingId !== null && (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="rounded-lg border border-white/20 px-4 py-2 font-medium text-white disabled:opacity-50"
              >
                Batal
              </button>
            )}
          </form>

          {errorMessage && <p className="mb-4 text-sm text-red-400" role="alert">{errorMessage}</p>}

          {loading ? (
            <p role="status">Memuat transaksi...</p>
          ) : transactions.length === 0 ? (
            <p className="text-white/50">Belum ada transaksi.</p>
          ) : (
            <ul className="space-y-3">
              {transactions.map((t) => (
                <li key={t.id} className="flex flex-col gap-3 rounded-lg border border-white/10 bg-white/5 p-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="wrap-break-word font-medium">{t.description ?? "(tanpa keterangan)"}</div>
                    <div className="text-xs text-white/50">{new Date(t.created_at).toLocaleString("id-ID")}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                    <div className={`mr-2 font-bold ${t.type === "income" ? "text-green-400" : "text-red-400"}`}>
                      {t.type === "income" ? "+" : "-"} {t.amount.toLocaleString("id-ID")}
                    </div>
                    <button
                      type="button"
                      onClick={() => editTransaction(t)}
                      disabled={saving}
                      className="rounded-lg border border-white/20 px-3 py-1.5 text-sm font-medium hover:bg-white/10 disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteTransaction(t)}
                      disabled={saving}
                      className="rounded-lg border border-red-400/40 px-3 py-1.5 text-sm font-medium text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </>
  );
}