"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { updatePassword } from "@/utils/supabase/auth";

export default function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak sama.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await updatePassword(password);
      if (updateError) {
        setError(updateError.message);
        return;
      }

      router.replace("/login?password_updated=1");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Password gagal diperbarui.");
    } finally {
      setBusy(false);
    }
  }

  const authError = searchParams.get("error") === "auth_failed";

  return (
    <div className="flex flex-col gap-4">
      {authError && <p className="text-sm text-red-400" role="alert">Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan baru.</p>}
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-2 text-sm text-white/80" htmlFor="new-password">
          Password baru
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-white outline-none focus:border-white/40"
          />
        </label>
        <label className="flex flex-col gap-2 text-sm text-white/80" htmlFor="confirm-password">
          Ulangi password baru
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-white outline-none focus:border-white/40"
          />
        </label>
        <button type="submit" disabled={busy} className="rounded-lg bg-white px-4 py-3 font-semibold text-black disabled:opacity-50">
          {busy ? "Menyimpan..." : "Simpan password baru"}
        </button>
      </form>
      <Link href="/login" className="text-center text-sm text-white/70 underline hover:text-white">
        Kembali ke halaman masuk
      </Link>
    </div>
  );
}