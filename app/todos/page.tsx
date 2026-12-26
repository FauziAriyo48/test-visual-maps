import { Suspense } from "react";
import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

async function Todos() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  let todos: { id: number; name: string }[] = [];
  let errorMessage: string | null = null;

  try {
    const { data, error } = await supabase.from("todos").select();
    if (error) {
      errorMessage = error.message;
    } else {
      todos = data ?? [];
    }
  } catch {
    errorMessage = "Koneksi database gagal. Cek env vars.";
  }

  if (errorMessage) {
    return <p>Gagal memuat data: {errorMessage}</p>;
  }

  return (
    <ul>
      {todos.map((todo) => (
        <li key={todo.id}>{todo.name}</li>
      ))}
    </ul>
  );
}

export default function Page() {
  return (
    <main>
      <h1>Todos</h1>
      <Suspense fallback={<p>Loading...</p>}>
        <Todos />
      </Suspense>
    </main>
  );
}