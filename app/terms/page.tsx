import type { Metadata } from "next";
import Link from "next/link";
import Header from "../components/Header";

export const metadata: Metadata = {
  title: "Syarat dan Ketentuan | Courtline Tennis",
  description: "Syarat penggunaan Courtline Tennis.",
};

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="flex-1 px-6 py-12">
        <article className="mx-auto max-w-3xl space-y-8 leading-7 text-white/80">
          <header className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Courtline Tennis</p>
            <h1 className="text-3xl font-bold text-white">Syarat dan Ketentuan</h1>
            <p className="text-sm text-white/55">Berlaku sejak: 28 Desember 2026</p>
            <p>
              Dengan mengakses Courtline Tennis, Anda setuju menggunakan layanan sesuai syarat ini dan hukum
              yang berlaku. Jika tidak setuju, hentikan penggunaan layanan.
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Akun</h2>
            <p>
              Anda bertanggung jawab menjaga keamanan akun, menggunakan alamat email yang dapat Anda akses,
              dan memastikan informasi login tidak digunakan oleh pihak lain. Anda bertanggung jawab atas
              aktivitas yang dilakukan melalui akun Anda. Hubungi pengelola jika menduga akun disalahgunakan.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Penggunaan fitur keuangan</h2>
            <p>
              Fitur Keuangan membantu Anda mencatat transaksi pribadi. Anda bertanggung jawab atas ketepatan
              data yang dimasukkan dan salinan data yang ingin disimpan. Aplikasi ini hanya alat pencatatan,
              bukan bank, layanan pembayaran, akuntan, atau penasihat keuangan dan pajak. Informasi saldo
              dihitung dari transaksi yang tercatat dan tidak memverifikasi rekening atau transaksi eksternal.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Peta dan lokasi</h2>
            <p>
              Fitur peta menggunakan layanan peta pihak ketiga. Lokasi perangkat hanya diminta jika Anda memilih
              fitur lokasi, dan izin dapat ditolak melalui browser. Koordinat titik peta yang dipilih dapat
              dikirim ke Open-Meteo untuk memperoleh perkiraan elevasi. Ketersediaan dan ketepatan data pihak
              ketiga berada di luar kendali kami.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Penggunaan yang diperbolehkan</h2>
            <p>
              Jangan menggunakan layanan untuk aktivitas melanggar hukum, mencoba mengakses akun atau data orang
              lain, mengganggu keamanan atau ketersediaan layanan, atau mengirim konten berbahaya. Kami dapat
              membatasi akses jika diperlukan untuk melindungi pengguna atau layanan.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Ketersediaan dan batas tanggung jawab</h2>
            <p>
              Layanan disediakan sebagaimana tersedia. Kami berupaya menjaga layanan tetap berfungsi, tetapi
              tidak menjamin layanan selalu tersedia, bebas kesalahan, atau data pihak ketiga selalu akurat.
              Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian yang timbul dari gangguan,
              kehilangan data, kesalahan input, atau keputusan keuangan yang dibuat berdasarkan catatan aplikasi.
              Ketentuan ini tidak membatasi tanggung jawab yang tidak dapat dikesampingkan menurut hukum.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Perubahan layanan dan syarat</h2>
            <p>
              Fitur atau syarat dapat berubah untuk alasan operasional, keamanan, atau hukum. Perubahan syarat
              akan dipublikasikan di halaman ini dengan tanggal berlaku yang diperbarui. Penggunaan berkelanjutan
              setelah perubahan berlaku berarti Anda menerima syarat yang diperbarui.
            </p>
          </section>

          <p className="border-t border-white/10 pt-5 text-sm">
            Baca juga <Link className="text-amber-300 underline" href="/privacy">Kebijakan Privasi</Link>.
          </p>
        </article>
      </main>
    </>
  );
}