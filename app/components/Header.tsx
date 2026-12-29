"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getUser, signOut } from "@/utils/supabase/auth";
import { createClient } from "@/utils/supabase/client";

type HeaderProps = {
  variant?: "default" | "home" | "learn" | "map";
  label?: string;
};

export default function Header({ variant = "default", label }: HeaderProps) {
  const router = useRouter();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    let authEventReceived = false;
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventReceived = true;
      if (!isMounted) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    void getUser()
      .then((currentUser) => {
        if (!isMounted || authEventReceived) return;
        setUser(currentUser);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!isMounted || authEventReceived) return;
        setUser(null);
        setAuthLoading(false);
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function closeMenu(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function closeMenuOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", closeMenu);
    document.addEventListener("keydown", closeMenuOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeMenu);
      document.removeEventListener("keydown", closeMenuOnEscape);
    };
  }, [menuOpen]);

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
      setMenuOpen(false);
      router.replace("/login");
    } catch (cause) {
      setSignOutError(cause instanceof Error ? cause.message : "Gagal keluar dari akun.");
      setIsSigningOut(false);
    }
  }

  return (
    <header className={`site-header site-header--${variant}`}>
      <div className="site-header-inner">
        <Link href="/" className="can-logo" aria-label="CourtLine Dashboard">
          Court<span>Line</span>
        </Link>
        {label && <span className="site-header-label">{label}</span>}

        <div className="site-menu-wrap" ref={menuRef}>
          <button
            type="button"
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className={`menu-button site-menu-button ${menuOpen ? "is-open" : ""}`}
          >
            <i />
            <i />
          </button>
          <nav
            id="main-navigation"
            aria-label="Main navigation"
            className={`main-menu ${menuOpen ? "is-visible" : ""}`}
            aria-hidden={!menuOpen}
            inert={!menuOpen}
          >
            <Link href="/" onClick={() => setMenuOpen(false)}>Dashboard</Link>
            <Link href="/maps" onClick={() => setMenuOpen(false)}>World Map</Link>
            <Link href="/learn-more" onClick={() => setMenuOpen(false)}>Learn More</Link>
            <Link href="/todos" onClick={() => setMenuOpen(false)}>Todos</Link>
            {authLoading ? (
              <span className="site-menu-status" role="status">Memeriksa sesi...</span>
            ) : user ? (
              <>
                <Link href="/finance" onClick={() => setMenuOpen(false)}>Keuangan</Link>
                <button type="button" onClick={() => void handleSignOut()} disabled={isSigningOut}>
                  {isSigningOut ? "Keluar..." : "Keluar"}
                </button>
              </>
            ) : (
              <Link href="/login" onClick={() => setMenuOpen(false)}>Masuk</Link>
            )}
          </nav>
        </div>
      </div>
      {signOutError && <p className="site-header-error" role="alert">Gagal keluar: {signOutError}</p>}
    </header>
  );
}