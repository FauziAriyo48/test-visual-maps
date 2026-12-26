"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { getUser } from "@/utils/supabase/auth";
import Link from "next/link";

type Transaction = {
  id: number;
  user_uuid: string;
  account_id: string | null;
  amount: number;
  type: "income" | "expense";
  category: string | null;
  description: string | null;
  created_at: string;
};

export default function FinancePage() {
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ amount: "", type: "expense" as "income" | "expense", description: "" });

  useEffect(() => {
    (async () => {
      const u = await getUser();
      setUser(u);
      if (u) loadTransactions();
      setLoading(false);
    })();
  }, []);

  async function loadTransactions() {
    const supabase = createClient();
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) {
      console.error(error);
      return;
    }
    setTransactions(data ?? []);
  }

  async function addTransaction(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { error } = await supabase
      .from("transactions")
      .insert({ amount: Number(form.amount), type: form.type, description: form.description });
    if (error) {
      alert(error.message);
      return;
    }
    setForm({ amount: "", type: "expense", description: "" });
    loadTransactions();
  }

  if (!user) {
    return (
      <div className="min-h-screen p-6 bg-gray-900 text-white flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold mb-6">Keuangan</h1>
        <div className="text-center">
          <p className="mb-4">Login untuk mengelola keuangan pribadimu.</p>
          <Link href="/login" className="rounded-lg bg-white text-black px-6 py-2 font-medium">Masuk</Link>
        </div>
      </div>
    );
  }

  const income = transactions.filter((t) => t.type === "income").reduce((a, b) => a + b.amount, 0);
  const expense = transactions.filter((t) => t.type === "expense").reduce((a, b) => a + b.amount, 0);
  const balance = income - expense;

  return (
    <div className="min-h-screen p-6 bg-gray-900 text-white">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Keuangan</h1>
          <Link href="/login" className="text-xs underline text-white/60">Ganti akun</Link>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-white/10">
            <div className="text-xs text-white/50">Saldo</div>
            <div className="text-2xl font-bold">{balance.toLocaleString("id-ID")}</div>
          </div>
          <div className="p-4 rounded-xl bg-white/10">
            <div className="text-xs text-white/50">Pemasukan</div>
            <div className="text-green-400 text-xl font-bold">+{income.toLocaleString("id-ID")}</div>
          </div>
          <div className="p-4 rounded-xl bg-white/10">
            <div className="text-xs text-white/50">Pengeluaran</div>
            <div className="text-red-400 text-xl font-bold">-{expense.toLocaleString("id-ID")}</div>
          </div>
        </div>

        <form onSubmit={addTransaction} className="p-4 rounded-xl bg-white/10 flex flex-col sm:flex-row gap-3 mb-6">
          <input
            type="number"
            placeholder="Jumlah"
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
          <button className="rounded-lg bg-white text-black px-4 py-2 font-medium">Tambah</button>
        </form>

        {loading ? (
          <p>Memuat...</p>
        ) : transactions.length === 0 ? (
          <p className="text-white/50">Belum ada transaksi.</p>
        ) : (
          <ul className="space-y-3">
            {transactions.map((t) => (
              <li key={t.id} className="p-3 rounded-lg bg-white/5 flex justify-between items-center border border-white/10">
                <div>
                  <div className="font-medium">{t.description ?? "(tanpa keterangan)"}</div>
                  <div className="text-xs text-white/50">{t.created_at}</div>
                </div>
                <div className={`font-bold ${t.type === "income" ? "text-green-400" : "text-red-400"}`}>
                  {t.type === "income" ? "+" : "-"} {t.amount.toLocaleString("id-ID")}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}