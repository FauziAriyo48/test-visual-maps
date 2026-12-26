"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";

const versions = [
  {
    name: "Day Court",
    kicker: "MORNING SESSION",
    description: "Bright courts, clean lines, and a fresh first serve.",
    image: "/pagi.jpeg",
    accent: "#f5d35d",
  },
  {
    name: "Night Court",
    kicker: "UNDER THE LIGHTS",
    description: "The match continues when the floodlights come on.",
    image: "/malam.jpeg",
    accent: "#78b7ee",
  },
] as const;

const versionTransitionDuration = 460;

type ProductVersion = (typeof versions)[number];

type ProductCopyProps = {
  version: ProductVersion;
  index: number;
};

function ProductCopy({ version, index }: ProductCopyProps) {
  return (
    <div className="hero-copy">
      <p className="overline">TENNIS COURT · LIVE SESSION</p>
      <h1>
        Own the
        <br />
        <em>next point.</em>
      </h1>
      <p className="hero-description">
        Every rally starts with a choice. Step onto the court, find your
        rhythm, and play the point in front of you.
      </p>
      <div className="version-copy" aria-live="polite">
        <span>
          0{index + 1} / 0{versions.length}
        </span>
        <strong>{version.kicker}</strong>
        <p>{version.description}</p>
      </div>
    </div>
  );
}

export default function Home() {
  const [isLoading, setIsLoading] = useState(true);
  const [active, setActive] = useState(0);
  const [incoming, setIncoming] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLoading(false), 1250);

    return () => window.clearTimeout(timer);
  }, []);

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

  function changeVersion(direction = 1) {
    if (incoming !== null) {
      return;
    }

    const next = (active + direction + versions.length) % versions.length;
    setIncoming(next);

    window.setTimeout(() => {
      setActive(next);
      setIncoming(null);
    }, versionTransitionDuration);
  }

  function selectVersion(index: number) {
    if (index === active || incoming !== null) {
      return;
    }

    changeVersion(index > active ? 1 : -1);
  }

  const product = versions[active];
  const nextProduct = incoming === null ? null : versions[incoming];
  const visualProduct = nextProduct ?? product;
  const pageStyle = {
    "--accent": visualProduct.accent,
  } as CSSProperties;

  return (
    <>
      <div
        className={`court-loader ${isLoading ? "is-visible" : "is-hidden"}`}
        role="status"
        aria-live="polite"
        aria-label="Loading tennis court"
      >
        <div className="loader-ball-stage" aria-hidden="true">
          <div className="loader-ball">
            <span />
          </div>
          <span className="loader-shadow" />
        </div>
        <p className="loader-kicker">COURTLINE TENNIS</p>
        <p className="loader-title">PREPARING THE COURT</p>
        <div className="loader-progress" aria-hidden="true">
          <span />
        </div>
        <span className="loader-caption">LOADING SESSION</span>
      </div>

      <main
        className={`can-page ${incoming !== null ? "is-transitioning" : ""}`}
        style={pageStyle}
      >
        <div className="scene-images" aria-hidden="true">
          <div
            className={`scene-image ${incoming !== null ? "scene-out" : ""}`}
            style={{ backgroundImage: `url(${product.image})` }}
          />
          {nextProduct && (
            <div
              className="scene-image scene-in"
              style={{ backgroundImage: `url(${nextProduct.image})` }}
            />
          )}
        </div>
        <div className="scene-shade" aria-hidden="true" />

        <header className="can-nav">
          <a
            className="can-logo"
            href="#top"
            aria-label="Courtline Tennis home"
          >
            <span>court</span>line
          </a>
          <span className="nav-tag">TENNIS COURT SESSIONS</span>
          <div className="nav-menu-wrap" ref={menuRef}>
            <button
              className={`menu-button ${menuOpen ? "is-open" : ""}`}
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="main-menu"
            >
              <i />
              <i />
            </button>
            {menuOpen && (
              <nav className="main-menu" id="main-menu" aria-label="Main navigation">
                <Link href="/" onClick={() => setMenuOpen(false)}>
                  Courtline Tennis
                </Link>
                <Link href="/learn-more" onClick={() => setMenuOpen(false)}>
                  Learn More
                </Link>
                <Link href="/maps" onClick={() => setMenuOpen(false)}>
                  World Map
                </Link>
              </nav>
            )}
          </div>
        </header>

        <section className="hero" id="top">
          <div
            className={`copy-slides ${incoming !== null ? "is-transitioning" : ""}`}
          >
            <ProductCopy version={product} index={active} />
            {nextProduct && (
              <div className="slide-in">
                <ProductCopy version={nextProduct} index={incoming as number} />
              </div>
            )}
          </div>
          <div className="hero-action">
            <Link className="learn-more-button" href="/learn-more">
              <span>LEARN MORE</span>
              <b>↗</b>
            </Link>
            <small>EXPLORE THE COURT</small>
          </div>
        </section>

        <footer className="can-footer">
          <div className="edition-picker" aria-label="Choose a court session">
            {versions.map((version, index) => (
              <button
                key={version.name}
                className={index === active ? "selected" : ""}
                type="button"
                onClick={() => selectVersion(index)}
                aria-label={`Show ${version.name}`}
                aria-pressed={index === active}
              >
                <span className="picker-number">0{index + 1}</span>
                <span>{version.name}</span>
              </button>
            ))}
          </div>
          <span className="scroll-note">
            CHOOSE YOUR SESSION <b>↗</b>
          </span>
        </footer>
      </main>
    </>
  );
}