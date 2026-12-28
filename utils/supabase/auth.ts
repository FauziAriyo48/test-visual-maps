import { createClient } from "./client";

export async function sendMagicLink(email: string, redirectTo: string) {
  return createClient().auth.signInWithOtp({
    email,
    options: { emailRedirectTo: redirectTo },
  });
}

export async function signInWithPassword(email: string, password: string) {
  return createClient().auth.signInWithPassword({ email, password });
}

export async function signInWithGoogle(redirectTo: string) {
  return createClient().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
}

export async function signUpWithPassword(email: string, password: string, redirectTo: string) {
  return createClient().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: redirectTo },
  });
}

export async function sendPasswordReset(email: string, redirectTo: string) {
  return createClient().auth.resetPasswordForEmail(email, { redirectTo });
}

export async function updatePassword(password: string) {
  return createClient().auth.updateUser({ password });
}

export async function signOut() {
  const supabase = createClient();
  return supabase.auth.signOut();
}

export async function getUser() {
  const supabase = createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}
