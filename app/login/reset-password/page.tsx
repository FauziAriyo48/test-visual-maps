import { Suspense } from "react";
import Header from "../../components/Header";
import ResetPasswordForm from "./ResetPasswordForm";

export default function ResetPasswordPage() {
  return (
    <>
      <Header />
      <main className="flex flex-1 items-center justify-center p-6">
        <section className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-white/15 bg-white/5 p-6">
          <h1 className="text-2xl font-bold">Buat password baru</h1>
          <p className="text-sm text-white/70">
            Masukkan password baru untuk akunmu.
          </p>
          <Suspense fallback={<p role="status">Memuat formulir password...</p>}>
            <ResetPasswordForm />
          </Suspense>
        </section>
      </main>
    </>
  );
}