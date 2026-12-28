import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

function isEmailOtpType(
  value: string | null,
): value is "email" | "magiclink" | "signup" | "recovery" {
  return value === "email" || value === "magiclink" || value === "signup" || value === "recovery";
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const otpType = requestUrl.searchParams.get("type");

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const requestedNext = requestUrl.searchParams.get("next");
  const isPasswordReset = requestedNext === "/login/reset-password";
  const loginFailedUrl = new URL(
    isPasswordReset ? "/login/reset-password?error=auth_failed" : "/login?error=auth_failed",
    requestUrl.origin,
  );

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(loginFailedUrl);
  } else if (tokenHash && isEmailOtpType(otpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    });
    if (error) return NextResponse.redirect(loginFailedUrl);
  } else {
    return NextResponse.redirect(loginFailedUrl);
  }

  const nextPath = isPasswordReset ? "/login/reset-password" : "/finance";

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
