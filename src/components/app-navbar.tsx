import { getCurrentSessionProfile } from "@/lib/auth/session";
import { getAdminViewAsStudent } from "@/lib/auth/view-mode";
import { createClient } from "@/lib/supabase/server";
import { AppNavbarClient } from "./app-navbar-client";

interface AppNavbarProps {
  role: "guest" | "student" | "admin";
  profileCompleted?: boolean;
  activePath?: string;
}

export async function AppNavbar({
  role,
  profileCompleted = false,
  activePath = "",
}: AppNavbarProps) {
  let displayName: string | null = null;
  let email: string | null = null;
  let avatarUrl: string | null = null;
  let canSwitchView = false;
  let viewingAsStudent = false;
  let effectiveRole: "guest" | "student" | "admin" = role;
  let maintenanceEnabled = false;
  let recessEnabled = false;
  let recessReturnDate: string | null = null;

  const supabasePublic = await createClient();
  const [siteFlagsRes, sessionBundle] = await Promise.all([
    supabasePublic
      .from("app_settings")
      .select("maintenance_enabled, recess_enabled, recess_return_date")
      .eq("id", 1)
      .maybeSingle(),
    role !== "guest"
      ? Promise.all([getCurrentSessionProfile(), getAdminViewAsStudent()])
      : Promise.resolve(null),
  ]);

  maintenanceEnabled = Boolean(siteFlagsRes.data?.maintenance_enabled);
  recessEnabled = Boolean(siteFlagsRes.data?.recess_enabled);
  recessReturnDate = siteFlagsRes.data?.recess_return_date ?? null;

  if (sessionBundle) {
    const [{ user, profile }, viewAsStudent] = sessionBundle;
    if (user) {
      email = profile?.email ?? user.email ?? null;
      displayName =
        profile?.first_name || profile?.last_name
          ? `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim()
          : (user.user_metadata?.full_name as string | undefined) ?? email;
      avatarUrl =
        (user.user_metadata?.avatar_url as string | undefined) ??
        (user.user_metadata?.picture as string | undefined) ??
        null;

      if (profile?.role === "admin") {
        canSwitchView = true;
        if (viewAsStudent) {
          viewingAsStudent = true;
          effectiveRole = "student";
        }
      }
    }
  }

  return (
    <AppNavbarClient
      role={effectiveRole}
      profileCompleted={profileCompleted}
      activePath={activePath}
      displayName={displayName}
      email={email}
      avatarUrl={avatarUrl}
      canSwitchView={canSwitchView}
      viewingAsStudent={viewingAsStudent}
      maintenanceEnabled={maintenanceEnabled}
      recessEnabled={recessEnabled}
      recessReturnDate={recessReturnDate}
    />
  );
}
