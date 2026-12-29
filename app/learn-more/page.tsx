import Link from "next/link";
import Header from "../components/Header";

const sessions = [
  {
    number: "01",
    name: "Rencana harian",
    description:
      "Catat ide, susun daftar tugas, dan simpan hal penting di satu tempat.",
    bestFor: "TUGAS & CATATAN",
    href: "/todos",
  },
  {
    number: "02",
    name: "Keuangan bulanan",
    description:
      "Pantau rekening, pemasukan, pengeluaran, dan jadwal pembayaran rutin.",
    bestFor: "ANGGARAN & PEMBAYARAN",
    href: "/finance",
  },
  {
    number: "03",
    name: "Jelajahi peta",
    description:
      "Lihat peta dunia, cari koordinat, dan temukan tempat yang ingin dijelajahi.",
    bestFor: "PETA & LOKASI",
    href: "/maps",
  },
] as const;

export default function LearnMorePage() {
  return (
    <main className="learn-page">
      <div className="learn-image" aria-hidden="true" />
      <div className="learn-shade" aria-hidden="true" />

      <Header variant="learn" />

      <section className="learn-content">
        <p className="learn-kicker">KENALI COURTLINE</p>
        <h1>
          Semua urusan,
          <br />
          <em>satu ruang.</em>
        </h1>
        <p className="learn-intro">
          Alat sederhana untuk membantu keseharian: atur rencana, kelola uang,
          dan jelajahi tempat tanpa berpindah-pindah aplikasi.
        </p>

        <div className="session-grid">
          {sessions.map((session) => (
            <Link className="tool-card" href={session.href} key={session.number}>
              <span>{session.number}</span>
              <h2>{session.name}</h2>
              <p>{session.description}</p>
              <strong>{session.bestFor}</strong>
              <span className="tool-card-link">Buka fitur <span aria-hidden="true">↗</span></span>
            </Link>
          ))}
        </div>

        <Link className="learn-back-button" href="/">
          KEMBALI KE BERANDA <b>↗</b>
        </Link>
      </section>

      <footer className="learn-footer">
        <span>COURTLINE</span>
        <span>FITUR PRAKTIS, SETIAP HARI</span>
      </footer>
    </main>
  );
}