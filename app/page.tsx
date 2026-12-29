"use client";

import Link from "next/link";
import { useState } from "react";
import type { CSSProperties } from "react";
import Header from "./components/Header";

const versions = [
  {
    name: "Mode Siang",
    kicker: "MULAI HARI DENGAN TERATUR",
    description: "Ruang yang cerah dan tenang untuk menyusun rencana serta prioritas harian.",
    image: "/bg1.png",
    accent: "#f5d35d",
  },
  {
    name: "Mode Malam",
    kicker: "RAPIKAN HARI, SIAPKAN ESOK",
    description: "Tempat yang nyaman untuk menuntaskan hari ini dan menyiapkan hari esok.",
    image: "/bg2.png",
    accent: "#78b7ee",
  },
] as const;

const versionTransitionDuration = 650;

type ProductVersion = (typeof versions)[number];

type ProductCopyProps = {
  version: ProductVersion;
  index: number;
};

function ProductCopy({ version, index }: ProductCopyProps) {
  return (
    <div className="hero-copy">
      <p className="overline">SATU TEMPAT UNTUK KESEHARIAN</p>
      <h1>
        Semua urusanmu,
        <br />
        <em>lebih sederhana.</em>
      </h1>
      <p className="hero-description">
        Atur tugas harian, catat keuangan bulanan, jelajahi peta, dan kelola
        kebutuhan sehari-hari dari satu tempat.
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
  const [active, setActive] = useState(0);
  const [incoming, setIncoming] = useState<number | null>(null);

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

        <Header variant="home" />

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
              <span>JELAJAHI FITUR</span>
              <b>↗</b>
            </Link>
          </div>
        </section>

        <footer className="can-footer">
          <div className="edition-picker" aria-label="Choose a visual theme">
            {versions.map((version, index) => (
              <button
                key={version.name}
                className={index === active ? "selected" : ""}
                type="button"
                onClick={() => selectVersion(index)}
                aria-label={`Pilih ${version.name}`}
                aria-pressed={index === active}
              >
                <span className="picker-number">0{index + 1}</span>
                <span>{version.name}</span>
              </button>
            ))}
          </div>
          <span className="scroll-note">
            PILIH TAMPILAN
          </span>
          <nav className="footer-legal-links" aria-label="Informasi hukum">
            <Link href="/privacy">Kebijakan Privasi</Link>
            <Link href="/terms">Syarat dan Ketentuan</Link>
          </nav>
        </footer>
      </main>
    </>
  );
}