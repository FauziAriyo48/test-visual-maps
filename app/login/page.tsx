"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn, signUp } from "@/utils/supabase/auth";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fn = mode === "login" ? signIn : signUp;
    const { error } = await fn(email, password);
    setBusy(false);
    if (error) return setError(error.message);
    router.push("/finance");
    router.refresh();
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-white/15 bg-white/5 p-6 flex flex-col gap-4">
        <h1 className="text-2xl font-bold">{mode === "login" ? "Masuk" : "Daftar"}</h1>
        <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-lg bg-black/40 px-3 py-2 border border-white/15" />
        <input type="password" required minLength={6} placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="rounded-lg bg-black/40 px-3 py-2 border border-white/15" />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button disabled={busy} className="rounded-lg bg-white text-black font-semibold py-2 disabled:opacity-50">{busy ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar"}</button>
        <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="text-sm text-white/60 underline">{mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}</button>
      </form>
    </main>
  );
}
