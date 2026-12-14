import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export async function getCurrentSessionProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  return { supabase, user, profile };
}

export async function requireCompletedProfile() {
  const { supabase, user, profile } = await getCurrentSessionProfile();
  if (!user) {
    redirect("/login");
  }
  if (!profile || !profile.profile_completed) {
    redirect("/onboarding");
  }
  return { supabase, user, profile };
}

export async function requireAdmin() {
  const { supabase, user, profile } = await requireCompletedProfile();
  if (profile.role !== "admin") {
    redirect("/horarios");
  }
  return { supabase, user, profile };
}
