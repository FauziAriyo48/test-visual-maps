"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { sendMagicLink } from "@/utils/supabase/auth";

export default function MagicLinkForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const callbackFailed = searchParams.get("error") === "magic_link_failed";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSent(false);

    try {
      const { error } = await sendMagicLink(
        email,
        `${window.location.origin}/auth/callback`,
      );
      if (error) {
        setError(error.message);
        return;
      }
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal mengirim tautan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {callbackFailed && (
        <p className="text-sm text-red-400" role="alert">
          Tautan masuk gagal atau sudah kedaluwarsa. Minta tautan baru.
        </p>
      )}
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      {sent && (
        <p className="text-sm text-green-300" role="status">
          Tautan masuk sudah dikirim. Periksa inbox dan folder spam.
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <label htmlFor="email" className="text-sm text-white/80">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded-lg border border-white/15 bg-black/40 px-3 py-2"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-white py-3 font-semibold text-black disabled:opacity-50"
        >
          {busy ? "Mengirim tautan..." : "Kirim tautan login"}
        </button>
      </form>
    </>
  );
}