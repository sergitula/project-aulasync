"use server";

import { revalidatePath } from "next/cache";
import { requireCompletedProfile } from "@/lib/auth/session";

export async function cancelOwnBookingSessionAction(formData: FormData) {
  const { supabase } = await requireCompletedProfile();
  const sessionGroupId = String(formData.get("session_group_id") ?? "");
  if (!sessionGroupId) return;

  await supabase.rpc("cancel_own_booking_session", {
    p_session_group_id: sessionGroupId,
  });

  revalidatePath("/mis-clases");
  revalidatePath("/horarios");
  revalidatePath("/admin/horarios");
}
