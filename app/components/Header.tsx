"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getUser, signOut } from "@/utils/supabase/auth";

export default function Header() {
  const [user, setUser] = useState<{ email?: string } | null>(null);

  useEffect(() => {
    getUser().then((u) => setUser(u));
  }, []);

  return (
    <header className="border-b border-white/10 bg-black/40 px-6 py-3 flex justify-between items-center sticky top-0 z-50 backdrop-blur">
      <Link href="/" className="font-bold">Rute Keliling Dunia</Link>
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <Link href="/finance" className="text-xs text-white/80 hover:text-white">Keuangan</Link>
            <button
              onClick={async () => { await signOut(); setUser(null); }}
              className="rounded-lg border border-white/20 bg-white/5 px-3 py-1 text-xs text-white/80 hover:bg-white/10"
            >
              Keluar
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="rounded-lg bg-white text-black px-4 py-1 text-xs font-medium"
          >
            Masuk
          </Link>
        )}
      </div>
    </header>
  );
}