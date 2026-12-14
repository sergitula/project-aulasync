"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  validateProfileInput,
  type ProfileFormErrors,
  type ProfileFormValues,
} from "@/lib/validations/profile";

export interface ProfileActionState {
  errors: ProfileFormErrors;
  values: ProfileFormValues;
  saved: boolean;
}

export async function updateProfile(
  _prevState: ProfileActionState,
  formData: FormData
): Promise<ProfileActionState> {
  const rawInput = {
    first_name: String(formData.get("first_name") ?? ""),
    last_name: String(formData.get("last_name") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
  };

  const validation = validateProfileInput(rawInput);

  if (!validation.valid) {
    return {
      errors: validation.errors,
      values: rawInput,
      saved: false,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: validation.values.first_name,
      last_name: validation.values.last_name,
      whatsapp: validation.values.whatsapp,
      profile_completed: true,
    })
    .eq("auth_user_id", user.id);

  if (error) {
    return {
      errors: {
        form: "No se pudieron guardar los cambios. Intentá nuevamente.",
      },
      values: rawInput,
      saved: false,
    };
  }

  revalidatePath("/perfil");
  revalidatePath("/");

  return {
    errors: {},
    values: validation.values,
    saved: true,
  };
}
