import { getCurrentSessionProfile } from "@/lib/auth/session";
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

  if (role !== "guest") {
    const { user, profile } = await getCurrentSessionProfile();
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
    }
  }

  return (
    <AppNavbarClient
      role={role}
      profileCompleted={profileCompleted}
      activePath={activePath}
      displayName={displayName}
      email={email}
      avatarUrl={avatarUrl}
    />
  );
}
