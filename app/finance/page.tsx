"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { getUser } from "@/utils/supabase/auth";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import Header from "../components/Header";
import QuickCalculator from "./QuickCalculator";

type Account = {
  id: number;
  name: string;
  balance: number | null;
  created_at: string;
};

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

type PaymentSchedule = {
  id: number;
  user_uuid: string;
  account_id: number | null;
  title: string;
  amount: number;
  due_date: string;
  frequency: "once" | "monthly";
  created_at: string;
};

const formatAmount = (amount: number) =>
  `Rp ${amount.toLocaleString("id-ID", { maximumFractionDigits: 2 })}`;

export default function FinancePage() {
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentSchedules, setPaymentSchedules] = useState<PaymentSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    amount: "",
    type: "expense" as "income" | "expense",
    description: "",
    accountId: "",
  });
  const [accountForm, setAccountForm] = useState({ name: "", balance: "" });
  const [scheduleForm, setScheduleForm] = useState({ title: "", amount: "", dueDate: new Date().toISOString().slice(0, 10), frequency: "once" as "once" | "monthly", accountId: "" });

  useEffect(() => {
    let isMounted = true;

    async function initialize() {
      try {
        const currentUser = await getUser();
        if (!isMounted) return;
        setUser(currentUser);
        if (currentUser) await loadFinanceData(currentUser.id);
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

  async function loadFinanceData(userId: string) {
    setLoading(true);
    try {
      const supabase = createClient();
      const [accountResult, transactionResult, scheduleResult] = await Promise.all([
        supabase
          .from("accounts")
          .select("*")
          .eq("user_uuid", userId)
          .order("created_at", { ascending: true }),
        supabase
          .from("transactions")
          .select("*")
          .eq("user_uuid", userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("payment_schedules")
          .select("*")
          .eq("user_uuid", userId)
          .order("due_date", { ascending: true }),
      ]);

      if (accountResult.error) {
        setErrorMessage(accountResult.error.message);
        return;
      }
      if (transactionResult.error) {
        setErrorMessage(transactionResult.error.message);
        return;
      }
      if (scheduleResult.error) {
        setErrorMessage(scheduleResult.error.message);
        return;
      }

      setAccounts(accountResult.data ?? []);
      setTransactions(transactionResult.data ?? []);
      setPaymentSchedules(scheduleResult.data ?? []);
      setErrorMessage(null);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal memuat data keuangan.");
    } finally {
      setLoading(false);
    }
  }

  async function addPaymentSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const amount = Number(scheduleForm.amount);
    if (!scheduleForm.title.trim() || !Number.isFinite(amount) || amount <= 0 || !scheduleForm.dueDate) {
      setErrorMessage("Isi nama tagihan, jumlah yang valid, dan tanggal jatuh tempo.");
      return;
    }
    setSaving(true);
    setErrorMessage(null);
    try {
      const { error } = await createClient().from("payment_schedules").insert({
        user_uuid: user.id,
        account_id: scheduleForm.accountId ? Number(scheduleForm.accountId) : null,
        title: scheduleForm.title.trim(),
        amount,
        due_date: scheduleForm.dueDate,
        frequency: scheduleForm.frequency,
      });
      if (error) { setErrorMessage(error.message); return; }
      setScheduleForm({ ...scheduleForm, title: "", amount: "" });
      await loadFinanceData(user.id);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal menambahkan jadwal pembayaran.");
    } finally {
      setSaving(false);
    }
  }

  async function markSchedulePaid(schedule: PaymentSchedule) {
    if (!user) return;
    if (!schedule.account_id) {
      setErrorMessage("Pilih rekening pada jadwal sebelum menandai pembayaran.");
      return;
    }
    setSaving(true);
    setErrorMessage(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("mark_payment_schedule_paid", { schedule_id: schedule.id });
      if (error) { setErrorMessage(error.message); return; }
      await loadFinanceData(user.id);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal mencatat pembayaran.");
    } finally {
      setSaving(false);
    }
  }

  async function deletePaymentSchedule(schedule: PaymentSchedule) {
    if (!user || !window.confirm(`Hapus jadwal “${schedule.title}”?`)) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const { error } = await createClient().from("payment_schedules").delete().eq("id", schedule.id).eq("user_uuid", user.id);
      if (error) { setErrorMessage(error.message); return; }
      await loadFinanceData(user.id);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal menghapus jadwal.");
    } finally {
      setSaving(false);
    }
  }

  async function addAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      setErrorMessage("Silakan masuk sebelum menambahkan rekening.");
      return;
    }

    const openingBalance = Number(accountForm.balance);
    if (!accountForm.name.trim() || !Number.isFinite(openingBalance)) {
      setErrorMessage("Isi nama rekening dan saldo awal yang valid.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    try {
      const { error } = await createClient().from("accounts").insert({
        user_uuid: user.id,
        name: accountForm.name.trim(),
        balance: openingBalance,
      });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setAccountForm({ name: "", balance: "" });
      await loadFinanceData(user.id);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "Gagal menambahkan rekening.");
    } finally {
      setSaving(false);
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
    if (!accounts.some((account) => String(account.id) === form.accountId)) {
      setErrorMessage("Pilih rekening untuk transaksi ini.");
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
        account_id: Number(form.accountId),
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
      cancelEdit();
      await loadFinanceData(user.id);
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
      accountId: transaction.account_id === null ? "" : String(transaction.account_id),
    });
    setErrorMessage(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ amount: "", type: "expense", description: "", accountId: "" });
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
      await loadFinanceData(user.id);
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
  const balance = accounts.reduce((total, account) => {
    const netTransactions = transactions
      .filter((transaction) => transaction.account_id === account.id)
      .reduce((net, transaction) => net + (transaction.type === "income" ? transaction.amount : -transaction.amount), 0);
    return total + (account.balance ?? 0) + netTransactions;
  }, 0);

  return (
    <>
      <Header />
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-bold">Keuangan</h1>
            <Link href="/login" className="text-xs text-white/60 underline">Ganti akun</Link>
          </div>

          {errorMessage && <p className="mb-4 text-sm text-red-400" role="alert">{errorMessage}</p>}

          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-white/10 p-4">
              <div className="text-xs text-white/50">Total saldo</div>
              <div className="text-2xl font-bold">{formatAmount(balance)}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="text-xs text-white/50">Pemasukan</div>
              <div className="text-xl font-bold text-green-400">+{formatAmount(income)}</div>
            </div>
            <div className="rounded-xl bg-white/10 p-4">
              <div className="text-xs text-white/50">Pengeluaran</div>
              <div className="text-xl font-bold text-red-400">-{formatAmount(expense)}</div>
            </div>
          </div>

          <section className="mb-6">
            <h2 className="mb-3 text-lg font-semibold">Saldo per rekening</h2>
            {accounts.length === 0 ? (
              <p className="rounded-lg bg-white/5 p-4 text-sm text-white/60">Belum ada rekening. Tambahkan rekening di bawah.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#111713]/80 shadow-lg shadow-black/10">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                  <thead className="bg-white/[0.06] text-xs uppercase tracking-wider text-white/55">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Rekening</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Saldo awal</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Pemasukan</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Pengeluaran</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Saldo sekarang</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.map((account) => {
                      const accountTransactions = transactions.filter((t) => t.account_id === account.id);
                      const accountIncome = accountTransactions
                        .filter((t) => t.type === "income")
                        .reduce((total, t) => total + t.amount, 0);
                      const accountExpense = accountTransactions
                        .filter((t) => t.type === "expense")
                        .reduce((total, t) => total + t.amount, 0);
                      const openingBalance = account.balance ?? 0;

                      return (
                        <tr key={account.id} className="border-t border-white/10 transition-colors hover:bg-white/[0.04]">
                          <th scope="row" className="px-4 py-3 font-medium">{account.name}</th>
                          <td className="px-4 py-3 text-right">{formatAmount(openingBalance)}</td>
                          <td className="px-4 py-3 text-right text-green-400">+{formatAmount(accountIncome)}</td>
                          <td className="px-4 py-3 text-right text-red-400">-{formatAmount(accountExpense)}</td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatAmount(openingBalance + accountIncome - accountExpense)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <form onSubmit={addAccount} className="mb-6 flex flex-col gap-3 rounded-xl bg-white/10 p-4 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="account-name" className="mb-1 block text-xs text-white/60">Nama rekening</label>
              <input
                id="account-name"
                type="text"
                placeholder="Contoh: Rekening pribadi"
                value={accountForm.name}
                onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
                className="w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white"
                required
              />
            </div>
            <div className="flex-1">
              <label htmlFor="account-balance" className="mb-1 block text-xs text-white/60">Saldo awal (Rp)</label>
              <input
                id="account-balance"
                type="number"
                step="0.01"
                placeholder="0"
                value={accountForm.balance}
                onChange={(e) => setAccountForm({ ...accountForm, balance: e.target.value })}
                className="w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white"
                required
              />
            </div>
            <button disabled={saving} className="rounded-lg bg-white px-4 py-2 font-medium text-black disabled:opacity-50">
              {saving ? "Menyimpan..." : "Tambah rekening"}
            </button>
          </form>

          <form onSubmit={addTransaction} className="mb-6 flex flex-col gap-3 rounded-xl bg-white/10 p-4 sm:flex-row sm:flex-wrap">
            <h2 className="w-full font-semibold">{editingId === null ? "Tambah transaksi" : "Edit transaksi"}</h2>
            <input
              type="number"
              placeholder="Jumlah (Rp)"
              min="0.01"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="flex-1 rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white"
              required
            />
            <select
              aria-label="Rekening transaksi"
              value={form.accountId}
              onChange={(e) => setForm({ ...form, accountId: e.target.value })}
              className="rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white"
              required
              disabled={accounts.length === 0}
            >
              <option value="">Pilih rekening</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>{account.name}</option>
              ))}
            </select>
            <select
              aria-label="Jenis transaksi"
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
            <button disabled={saving || accounts.length === 0} className="rounded-lg bg-white px-4 py-2 font-medium text-black disabled:opacity-50">
              {saving ? "Menyimpan..." : editingId === null ? "Tambah transaksi" : "Simpan perubahan"}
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

          <section className="mb-8">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold">Jadwal pembayaran</h2>
                <p className="mt-1 text-xs text-white/50">Tagihan sekali bayar atau bulanan. Pembayaran dicatat setelah kamu menekan tombol.</p>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/60">{paymentSchedules.length} jadwal aktif</span>
            </div>
            <form onSubmit={addPaymentSchedule} className="mb-4 grid grid-cols-1 gap-3 rounded-xl bg-white/10 p-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label htmlFor="schedule-title" className="mb-1 block text-xs text-white/60">Nama pembayaran</label>
                <input id="schedule-title" type="text" placeholder="Contoh: Internet rumah" value={scheduleForm.title} onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })} className="w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white" required />
              </div>
              <div>
                <label htmlFor="schedule-amount" className="mb-1 block text-xs text-white/60">Jumlah (Rp)</label>
                <input id="schedule-amount" type="number" min="0.01" step="0.01" placeholder="0" value={scheduleForm.amount} onChange={(e) => setScheduleForm({ ...scheduleForm, amount: e.target.value })} className="w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white" required />
              </div>
              <div>
                <label htmlFor="schedule-date" className="mb-1 block text-xs text-white/60">Jatuh tempo</label>
                <input id="schedule-date" type="date" value={scheduleForm.dueDate} onChange={(e) => setScheduleForm({ ...scheduleForm, dueDate: e.target.value })} className="w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-white" required />
              </div>
              <div>
                <label htmlFor="schedule-frequency" className="mb-1 block text-xs text-white/60">Frekuensi</label>
                <select id="schedule-frequency" value={scheduleForm.frequency} onChange={(e) => setScheduleForm({ ...scheduleForm, frequency: e.target.value as "once" | "monthly" })} className="w-full rounded-lg border border-white/20 bg-[#171b18] px-3 py-2 text-white">
                  <option value="once">Sekali bayar</option>
                  <option value="monthly">Setiap bulan</option>
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label htmlFor="schedule-account" className="mb-1 block text-xs text-white/60">Bayar dari rekening</label>
                <select id="schedule-account" value={scheduleForm.accountId} onChange={(e) => setScheduleForm({ ...scheduleForm, accountId: e.target.value })} className="w-full rounded-lg border border-white/20 bg-[#171b18] px-3 py-2 text-white">
                  <option value="">Pilih rekening (bisa nanti)</option>
                  {accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
                </select>
              </div>
              <button type="submit" disabled={saving} className="self-end rounded-lg bg-lime-300 px-4 py-2 font-semibold text-black disabled:opacity-50">{saving ? "Menyimpan..." : "Tambah jadwal"}</button>
            </form>
            {paymentSchedules.length === 0 ? (
              <p className="rounded-lg bg-white/5 p-4 text-sm text-white/50">Belum ada jadwal pembayaran.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#111713]/80 shadow-lg shadow-black/10">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead className="bg-white/[0.06] text-xs uppercase tracking-wider text-white/55"><tr>
                    <th scope="col" className="px-4 py-3 font-medium">Pembayaran</th>
                    <th scope="col" className="px-4 py-3 font-medium">Jatuh tempo</th>
                    <th scope="col" className="px-4 py-3 font-medium">Frekuensi</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Jumlah</th>
                    <th scope="col" className="px-4 py-3 font-medium">Aksi</th>
                  </tr></thead>
                  <tbody>{paymentSchedules.map((schedule) => {
                    const due = new Date(`${schedule.due_date}T00:00:00`);
                    const overdue = due < new Date(new Date().toDateString());
                    const account = accounts.find((item) => item.id === schedule.account_id);
                    return <tr key={schedule.id} className="border-t border-white/10 transition-colors hover:bg-white/[0.04]">
                      <th scope="row" className="px-4 py-3 font-medium">{schedule.title}<span className="mt-1 block text-xs font-normal text-white/40">{account?.name ?? "Rekening belum dipilih"}</span></th>
                      <td className={`whitespace-nowrap px-4 py-3 ${overdue ? "text-red-300" : "text-white/70"}`}>{due.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}{overdue && <span className="ml-2 text-[10px]">Terlambat</span>}</td>
                      <td className="px-4 py-3 text-white/60">{schedule.frequency === "monthly" ? "Bulanan" : "Sekali"}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">{formatAmount(schedule.amount)}</td>
                      <td className="px-4 py-3"><div className="flex gap-2">
                        <button type="button" onClick={() => void markSchedulePaid(schedule)} disabled={saving || !schedule.account_id} title={!schedule.account_id ? "Pilih rekening sebelum mencatat pembayaran" : undefined} className="whitespace-nowrap rounded-lg bg-lime-300 px-3 py-1.5 text-xs font-semibold text-black disabled:cursor-not-allowed disabled:opacity-40">Tandai dibayar</button>
                        <button type="button" onClick={() => void deletePaymentSchedule(schedule)} disabled={saving} aria-label={`Hapus jadwal ${schedule.title}`} className="rounded-lg border border-red-400/40 px-3 py-1.5 text-xs text-red-300 disabled:opacity-50">Hapus</button>
                      </div></td>
                    </tr>;
                  })}</tbody>
                </table>
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">Daftar transaksi</h2>
            {transactions.length === 0 ? (
              <p className="text-white/50">Belum ada transaksi.</p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#111713]/80 shadow-lg shadow-black/10">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead className="bg-white/[0.06] text-xs uppercase tracking-wider text-white/55">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Tanggal</th>
                      <th scope="col" className="px-4 py-3 font-medium">Keterangan</th>
                      <th scope="col" className="px-4 py-3 font-medium">Rekening</th>
                      <th scope="col" className="px-4 py-3 font-medium">Jenis</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Jumlah</th>
                      <th scope="col" className="px-4 py-3 font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((transaction) => {
                      const account = accounts.find((item) => item.id === transaction.account_id);

                      return (
                        <tr key={transaction.id} className="border-t border-white/10 transition-colors hover:bg-white/[0.04]">
                          <td className="whitespace-nowrap px-4 py-3 text-white/60">
                            {new Date(transaction.created_at).toLocaleDateString("id-ID")}
                          </td>
                          <td className="max-w-56 wrap-break-word px-4 py-3 font-medium">
                            {transaction.description ?? "(tanpa keterangan)"}
                          </td>
                          <td className="px-4 py-3">{account?.name ?? "Belum dipilih"}</td>
                          <td className={`px-4 py-3 ${transaction.type === "income" ? "text-green-400" : "text-red-400"}`}>
                            {transaction.type === "income" ? "Pemasukan" : "Pengeluaran"}
                          </td>
                          <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${transaction.type === "income" ? "text-green-400" : "text-red-400"}`}>
                            {transaction.type === "income" ? "+" : "-"}{formatAmount(transaction.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => editTransaction(transaction)}
                                disabled={saving}
                                className="rounded-lg border border-white/20 px-3 py-1.5 font-medium hover:bg-white/10 disabled:opacity-50"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteTransaction(transaction)}
                                disabled={saving}
                                className="rounded-lg border border-red-400/40 px-3 py-1.5 font-medium text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
      <QuickCalculator />
    </>
  );
}
