import type { Metadata } from "next";
import Link from "next/link";
import Header from "./components/Header";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan | CourtLine",
  description: "Halaman yang Anda cari tidak ditemukan.",
};

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#101411] text-[#f4f1e9]">
      <Header />
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <section className="flex w-full max-w-xl flex-col items-center text-center">
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-[#f5d35d]">
          CourtLine
        </p>
        <p className="text-8xl font-semibold leading-none tracking-tight text-white sm:text-9xl">
          404
        </p>
        <h1 className="mt-6 text-2xl font-semibold sm:text-3xl">Halaman tidak ditemukan</h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-white/65">
          Sepertinya halaman yang Anda cari tidak ada atau alamatnya sudah berubah.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-3 border border-[#f5d35d] bg-[#f5d35d] px-5 py-3 text-sm font-bold text-[#142019] transition hover:-translate-y-0.5 hover:bg-[#ffe47d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Kembali ke Beranda <span aria-hidden="true">↗</span>
        </Link>
        </section>
      </main>
    </div>
  );
}