import type { Metadata } from "next";
import Link from "next/link";
import Header from "../components/Header";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | Courtline Tennis",
  description: "Kebijakan privasi Courtline Tennis dan cara data akun, transaksi, serta lokasi digunakan.",
};

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="flex-1 px-6 py-12">
        <article className="mx-auto max-w-3xl space-y-8 leading-7 text-white/80">
          <header className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">Courtline Tennis</p>
            <h1 className="text-3xl font-bold text-white">Kebijakan Privasi</h1>
            <p className="text-sm text-white/55">Terakhir diperbarui: 28 Desember 2026</p>
            <p>
              Kebijakan ini menjelaskan informasi yang diproses ketika Anda menggunakan Courtline Tennis,
              termasuk fitur login, pencatatan keuangan pribadi, dan peta.
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Informasi yang kami proses</h2>
            <ul className="list-disc space-y-2 pl-6">
              <li>
                <strong className="text-white">Informasi akun:</strong> alamat email dan identitas dasar yang
                diberikan oleh penyedia login, seperti Google jika Anda memilih Masuk dengan Google. Informasi
                ini digunakan untuk membuat sesi dan mengenali akun Anda.
              </li>
              <li>
                <strong className="text-white">Data transaksi:</strong> jumlah, jenis transaksi, keterangan,
                serta waktu transaksi yang Anda masukkan di fitur Keuangan.
              </li>
              <li>
                <strong className="text-white">Lokasi dan titik peta:</strong> browser hanya meminta lokasi
                perangkat setelah Anda menekan tombol lokasi. Aplikasi menampilkan lokasi tersebut di perangkat
                dan tidak menyimpannya ke akun. Jika Anda memilih titik pada peta, koordinat titik tersebut
                dikirim ke Open-Meteo untuk meminta data elevasi.
              </li>
              <li>
                <strong className="text-white">Data teknis permintaan:</strong> penyedia hosting dan layanan
                yang digunakan aplikasi dapat memproses informasi teknis yang diperlukan untuk mengirim halaman,
                menjaga keamanan, dan menjalankan layanan.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Cara informasi digunakan</h2>
            <ul className="list-disc space-y-2 pl-6">
              <li>Mengautentikasi akun dan menjaga sesi login tetap berjalan.</li>
              <li>Menyimpan dan menampilkan transaksi yang Anda catat, termasuk perhitungan saldo pribadi.</li>
              <li>Menampilkan peta, mencari elevasi titik yang Anda pilih, dan menjalankan fitur yang Anda minta.</li>
              <li>Menjaga keamanan, mencegah penyalahgunaan, dan memperbaiki masalah layanan.</li>
            </ul>
            <p>Kami tidak menjual data pribadi atau data transaksi Anda.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Penyimpanan dan penyedia layanan</h2>
            <p>
              Data akun dan transaksi disimpan atau diproses melalui Supabase. Website di-host melalui Vercel.
              Fitur peta mengambil ubin peta dari OpenStreetMap/OpenTopoMap, dan permintaan elevasi dikirim ke
              Open-Meteo. Saat layanan pihak ketiga diminta browser, penyedia tersebut dapat menerima informasi
              teknis seperti alamat IP dan data permintaan yang diperlukan untuk memberikan layanannya. Pemakaian
              layanan tersebut tunduk pada kebijakan privasi masing-masing penyedia.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Keamanan dan akses</h2>
            <p>
              Akses ke transaksi dibatasi pada akun pemilik melalui autentikasi dan kebijakan akses database.
              Kami menerapkan perlindungan yang wajar, tetapi tidak ada transmisi atau penyimpanan elektronik
              yang dapat dijamin aman sepenuhnya. Jaga kerahasiaan kredensial akun Anda.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Pilihan dan penghapusan data</h2>
            <p>
              Anda dapat menghapus transaksi melalui fitur yang tersedia di aplikasi. Untuk meminta bantuan
              terkait akun atau penghapusan akun beserta data terkait, hubungi pengelola melalui alamat kontak
              yang tercantum di Google OAuth consent screen. Permintaan akan ditinjau untuk memastikan keamanan
              dan kepemilikan akun.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold text-white">Perubahan kebijakan</h2>
            <p>
              Kebijakan ini dapat diperbarui apabila fitur atau cara pemrosesan berubah. Versi terbaru akan
              dipublikasikan di halaman ini beserta tanggal pembaruannya.
            </p>
          </section>

          <p className="border-t border-white/10 pt-5 text-sm">
            Lihat juga <Link className="text-amber-300 underline" href="/terms">Syarat dan Ketentuan</Link>.
          </p>
        </article>
      </main>
    </>
  );
}