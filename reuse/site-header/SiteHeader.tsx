"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type NavigationItem = {
  label: string;
  href: string;
};

type SiteHeaderProps = {
  links: NavigationItem[];
  brand?: ReactNode;
  tagline?: ReactNode;
  homeHref?: string;
  menuLabel?: string;
  className?: string;
};

export default function SiteHeader({
  links,
  brand = "Brand",
  tagline,
  homeHref = "/",
  menuLabel = "Main navigation",
  className,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const classNames = ["reuse-site-header", className]
    .filter(Boolean)
    .join(" ");

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    function closeMenuOnOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function closeMenuOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", closeMenuOnOutsideClick);
    document.addEventListener("keydown", closeMenuOnEscape);

    return () => {
      document.removeEventListener("mousedown", closeMenuOnOutsideClick);
      document.removeEventListener("keydown", closeMenuOnEscape);
    };
  }, [menuOpen]);

  return (
    <header className={classNames}>
      <Link className="reuse-site-header__brand" href={homeHref}>
        {brand}
      </Link>

      {tagline && (
        <span className="reuse-site-header__tagline">{tagline}</span>
      )}

      <div className="reuse-site-header__menu-wrap" ref={menuRef}>
        <button
          className={`reuse-site-header__toggle ${menuOpen ? "is-open" : ""}`}
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="reuse-site-header-menu"
        >
          <span />
          <span />
        </button>

        {menuOpen && (
          <nav
            className="reuse-site-header__menu"
            id="reuse-site-header-menu"
            aria-label={menuLabel}
          >
            {links.map((link) => (
              <Link
                key={`${link.href}-${link.label}`}
                href={link.href}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}