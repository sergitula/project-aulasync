import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const oauthError = searchParams.get("error");

  if (oauthError) {
    return NextResponse.redirect(`${origin}/login?error=oauth_cancelled`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
  }

  revalidatePath("/", "layout");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?error=session_unavailable`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, profile_completed")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (!profile || !profile.profile_completed) {
    return NextResponse.redirect(`${origin}/onboarding`);
  }

  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//") ? next : null;

  const destination =
    safeNext ?? (profile.role === "admin" ? "/admin" : "/perfil");

  return NextResponse.redirect(`${origin}${destination}`);
}
