"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  validateProfileInput,
  type ProfileFormErrors,
  type ProfileFormValues,
} from "@/lib/validations/profile";

export interface OnboardingActionState {
  errors: ProfileFormErrors;
  values: ProfileFormValues;
}

export async function completeOnboarding(
  _prevState: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  const rawInput = {
    first_name: String(formData.get("first_name") ?? ""),
    last_name: String(formData.get("last_name") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
  };

  const validation = validateProfileInput(rawInput);

  if (!validation.valid) {
    return {
      errors: validation.errors,
      values: {
        first_name: rawInput.first_name,
        last_name: rawInput.last_name,
        whatsapp: rawInput.whatsapp,
      },
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: updatedProfile, error } = await supabase
    .from("profiles")
    .update({
      first_name: validation.values.first_name,
      last_name: validation.values.last_name,
      whatsapp: validation.values.whatsapp,
      profile_completed: true,
    })
    .eq("auth_user_id", user.id)
    .select("role")
    .single();

  if (error || !updatedProfile) {
    return {
      errors: {
        form: "No pudimos guardar tus datos en este momento. Intentá nuevamente.",
      },
      values: rawInput,
    };
  }

  redirect(updatedProfile.role === "admin" ? "/admin" : "/perfil");
}
