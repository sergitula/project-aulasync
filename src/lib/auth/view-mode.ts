import { cookies } from "next/headers";

export const ADMIN_VIEW_MODE_COOKIE = "aulasync_view_as";

export async function getAdminViewAsStudent(): Promise<boolean> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(ADMIN_VIEW_MODE_COOKIE)?.value === "student";
  } catch {
    return false;
  }
}
