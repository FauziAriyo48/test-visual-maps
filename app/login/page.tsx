import Header from "../components/Header";
import { Suspense } from "react";
import AuthForm from "./AuthForm";

export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="flex flex-1 items-center justify-center p-6">
        <section className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-white/15 bg-white/5 p-6">
          <h1 className="text-2xl font-bold">Masuk ke akun</h1>
          <p className="text-sm text-white/70">
            Masuk menggunakan email dan password, atau buat akun baru.
          </p>
          <Suspense fallback={<p role="status">Memuat login...</p>}>
            <AuthForm />
          </Suspense>
        </section>
      </main>
    </>
  );
}
