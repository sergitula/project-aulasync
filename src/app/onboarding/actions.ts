"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service";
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
    .maybeSingle();

  if (error) {
    return {
      errors: {
        form: "No pudimos guardar tus datos en este momento. Intentá nuevamente.",
      },
      values: rawInput,
    };
  }

  if (updatedProfile) {
    redirect(updatedProfile.role === "admin" ? "/admin" : "/perfil");
  }

  // Doble blindaje: si el perfil fue eliminado anteriormente pero el usuario seguía en auth.users,
  // recreamos su fila en profiles (pendiente de alta docente) para que pueda completar su registro sin errores.
  const serviceClient = createServiceRoleClient();
  if (serviceClient) {
    const { data: createdProfile, error: insertError } = await serviceClient
      .from("profiles")
      .insert({
        auth_user_id: user.id,
        email: user.email?.toLowerCase() ?? null,
        first_name: validation.values.first_name,
        last_name: validation.values.last_name,
        whatsapp: validation.values.whatsapp,
        role: "student",
        profile_completed: true,
        can_book: false,
        is_active: true,
      })
      .select("role")
      .maybeSingle();

    if (!insertError && createdProfile) {
      redirect(createdProfile.role === "admin" ? "/admin" : "/perfil");
    }
  }

  return {
    errors: {
      form: "No pudimos guardar tus datos en este momento. Intentá nuevamente.",
    },
    values: rawInput,
  };
}
