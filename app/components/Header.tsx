"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getUser, signOut } from "@/utils/supabase/auth";

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  useEffect(() => {
    getUser().then((u) => setUser(u));
  }, []);

  async function handleSignOut() {
    if (!window.confirm("Apakah Anda yakin ingin keluar?")) return;

    setIsSigningOut(true);
    setSignOutError(null);

    try {
      const { error } = await signOut();
      if (error) {
        setSignOutError(error.message);
        setIsSigningOut(false);
        return;
      }

      setUser(null);
      router.replace("/login");
    } catch (cause) {
      setSignOutError(cause instanceof Error ? cause.message : "Gagal keluar dari akun.");
      setIsSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-white/10 bg-black/40 px-6 py-3 backdrop-blur">
      <Link href="/" className="font-bold">Courtline Tennis</Link>
      <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <Link href="/maps" className="text-white/80 hover:text-white">World Map</Link>
        <Link href="/learn-more" className="text-white/80 hover:text-white">Learn More</Link>
        <Link href="/todos" className="text-white/80 hover:text-white">Todos</Link>
        {user ? (
          <>
            <Link href="/finance" className="text-white/80 hover:text-white">Keuangan</Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={isSigningOut}
              className="rounded-lg border border-white/20 bg-white/5 px-3 py-1 text-xs text-white/80 hover:bg-white/10 disabled:cursor-wait disabled:opacity-50"
            >
              {isSigningOut ? "Keluar..." : "Keluar"}
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="rounded-lg bg-white px-4 py-1 text-xs font-medium text-black"
          >
            Masuk
          </Link>
        )}
      </nav>
      {signOutError && (
        <p className="w-full text-right text-xs text-red-400" role="alert">
          Gagal keluar: {signOutError}
        </p>
      )}
    </header>
  );
}