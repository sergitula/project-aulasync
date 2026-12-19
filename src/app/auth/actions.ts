"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import { ADMIN_VIEW_MODE_COOKIE } from "@/lib/auth/view-mode";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_VIEW_MODE_COOKIE);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function toggleAdminViewModeAction(formData: FormData) {
  const { profile } = await getCurrentSessionProfile();
  if (!profile || profile.role !== "admin") {
    return;
  }

  const targetMode = String(formData.get("mode") ?? "admin");
  const cookieStore = await cookies();

  if (targetMode === "student") {
    cookieStore.set(ADMIN_VIEW_MODE_COOKIE, "student", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    revalidatePath("/", "layout");
    redirect("/horarios");
  }

  cookieStore.delete(ADMIN_VIEW_MODE_COOKIE);
  revalidatePath("/", "layout");
  redirect("/admin");
}
