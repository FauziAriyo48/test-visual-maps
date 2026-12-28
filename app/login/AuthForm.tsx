"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { sendPasswordReset, signInWithGoogle, signInWithPassword, signUpWithPassword } from "@/utils/supabase/auth";

type AuthMode = "sign-in" | "sign-up" | "reset-password";
type Notice = { title: string; message: string } | null;

const buttonClass = "rounded-lg bg-white px-4 py-3 font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass = "rounded-lg border border-white/20 px-4 py-3 font-medium text-white hover:bg-white/10 disabled:opacity-50";
const inputClass = "w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-white outline-none focus:border-white/40";

function getEmailError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("rate limit") || normalized.includes("too many requests")) {
    return "Terlalu banyak email diminta. Tunggu beberapa menit sebelum mencoba lagi.";
  }
  if (normalized.includes("invalid login credentials")) {
    return "Email atau password salah.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Email belum diverifikasi. Buka tautan verifikasi yang dikirim saat membuat akun.";
  }
  return message;
}

export default function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackError = searchParams.get("error") === "auth_failed";
  const recoveryComplete = searchParams.get("password_updated") === "1";
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError(null);
    setNotice(null);
    setPassword("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    try {
      if (mode === "sign-in") {
        const { error: authError } = await signInWithPassword(email.trim(), password);
        if (authError) {
          setError(getEmailError(authError.message));
          return;
        }

        router.replace("/finance");
        return;
      }

      const callbackUrl = `${window.location.origin}/auth/callback`;
      if (mode === "sign-up") {
        const { data, error: authError } = await signUpWithPassword(email.trim(), password, callbackUrl);
        if (authError) {
          setError(getEmailError(authError.message));
          return;
        }

        if (data.session) {
          router.replace("/finance");
          return;
        }

        setNotice({
          title: "Cek email untuk verifikasi",
          message: `Jika pendaftaran memerlukan verifikasi, tautan akan dikirim ke ${email.trim()}. Setelah verifikasi, Anda akan diarahkan ke halaman Keuangan.`,
        });
        return;
      }

      const { error: authError } = await sendPasswordReset(email.trim(), `${callbackUrl}?next=/login/reset-password`);
      if (authError) {
        setError(getEmailError(authError.message));
        return;
      }

      setNotice({
        title: "Cek email untuk reset password",
        message: `Jika akun untuk ${email.trim()} tersedia, tautan reset password akan dikirim.`,
      });
    } catch (cause) {
      setError(cause instanceof Error ? getEmailError(cause.message) : "Permintaan gagal. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleSignIn() {
    setGoogleBusy(true);
    setError(null);

    try {
      const callbackUrl = `${window.location.origin}/auth/callback`;
      const { error: authError } = await signInWithGoogle(callbackUrl);
      if (authError) {
        setError(authError.message);
        setGoogleBusy(false);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Gagal memulai login Google.");
      setGoogleBusy(false);
    }
  }

  if (notice) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-live="polite">
        <h2 className="text-lg font-semibold text-green-300">{notice.title}</h2>
        <p className="text-sm text-white/75">{notice.message}</p>
        <button type="button" onClick={() => changeMode("sign-in")} className={secondaryButtonClass}>
          Kembali ke halaman masuk
        </button>
      </div>
    );
  }

  const isReset = mode === "reset-password";
  const isSignUp = mode === "sign-up";

  return (
    <div className="flex flex-col gap-4">
      {(callbackError || recoveryComplete) && (
        <p className={recoveryComplete ? "text-sm text-green-300" : "text-sm text-red-400"} role={recoveryComplete ? "status" : "alert"}>
          {recoveryComplete ? "Password berhasil diperbarui. Silakan masuk." : "Tautan verifikasi atau reset tidak valid atau sudah kedaluwarsa."}
        </p>
      )}
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}

      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-sm text-white/80">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </div>

        {!isReset && (
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-sm text-white/80">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={6}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
            />
            {isSignUp && <p className="text-xs text-white/50">Minimal 6 karakter.</p>}
          </div>
        )}

        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Memproses..." : isReset ? "Kirim tautan reset" : isSignUp ? "Buat akun" : "Masuk"}
        </button>
      </form>

      <div className="flex flex-col gap-2 border-t border-white/10 pt-4">
        {mode === "sign-in" && (
          <>
            <div className="relative flex items-center justify-center" aria-hidden="true">
              <span className="absolute inset-x-0 border-t border-white/10" />
              <span className="relative bg-[#151915] px-3 text-xs text-white/50">atau</span>
            </div>
            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              disabled={busy || googleBusy}
              className="flex items-center justify-center gap-3 rounded-lg border border-white/20 bg-white px-4 py-3 font-medium text-gray-800 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.73 7.18l7.66 5.95c4.47-4.13 7.11-10.2 7.11-17.6Z" transform="translate(0 -1)" />
                <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 -1)" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.66-5.95c-2.13 1.43-4.86 2.28-8.24 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -4)" />
              </svg>
              {googleBusy ? "Mengalihkan ke Google..." : "Masuk dengan Google"}
            </button>
            <button type="button" onClick={() => changeMode("sign-up")} className={secondaryButtonClass}>
              Buat akun baru
            </button>
            <button type="button" onClick={() => changeMode("reset-password")} className="py-2 text-sm text-white/70 underline hover:text-white">
              Lupa password?
            </button>
          </>
        )}
        {mode !== "sign-in" && (
          <button type="button" onClick={() => changeMode("sign-in")} className={secondaryButtonClass}>
            Kembali ke halaman masuk
          </button>
        )}
      </div>
    </div>
  );
}