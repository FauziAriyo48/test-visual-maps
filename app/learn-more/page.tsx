import Link from "next/link";
import Header from "../components/Header";

const sessions = [
  {
    number: "01",
    name: "Daily Planning",
    description:
      "Satukan tugas dan rencana harian agar lebih mudah fokus pada hal yang perlu dilakukan.",
    bestFor: "UNTUK RUTINITAS HARIAN",
    href: "/todos",
  },
  {
    number: "02",
    name: "Monthly Finances",
    description:
      "Catat rekening, pemasukan, pengeluaran, dan jadwal pembayaran berulang dalam satu tempat.",
    bestFor: "UNTUK RENCANA KEUANGAN BULANAN",
    href: "/finance",
  },
  {
    number: "03",
    name: "Explore the Map",
    description:
      "Temukan tempat dan jelajahi peta saat kamu membutuhkan arah atau inspirasi.",
    bestFor: "UNTUK MENJELAJAHI TEMPAT",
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
        <p className="overline">LEBIH MUDAH MENJALANI KESEHARIAN</p>
        <h1>
          Satu ruang untuk
          <br />
          <em>hal penting.</em>
        </h1>
        <p className="learn-intro">
          CourtLine menyatukan fitur praktis untuk kebutuhan harian dan bulanan.
          Pilih fitur yang kamu perlukan dan mulai dari satu tempat.
        </p>

        <div className="session-grid">
          {sessions.map((session) => (
            <Link className="tool-card" href={session.href} key={session.number}>
              <span>{session.number}</span>
              <h2>{session.name}</h2>
              <p>{session.description}</p>
              <strong>{session.bestFor}</strong>
              <span className="tool-card-arrow" aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>

        <Link className="learn-back-button" href="/">
          KEMBALI KE COURTLINE <b>↗</b>
        </Link>
      </section>

      <footer className="learn-footer">
        <span>COURTLINE</span>
        <span>FITUR PRAKTIS, SETIAP HARI</span>
      </footer>
    </main>
  );
}