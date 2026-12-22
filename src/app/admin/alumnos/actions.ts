"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { validateProfileInput } from "@/lib/validations/profile";

export interface StudentActionState {
  error?: string;
  success?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createManualStudent(
  _prev: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { supabase } = await requireAdmin();

  const validation = validateProfileInput({
    first_name: String(formData.get("first_name") ?? ""),
    last_name: String(formData.get("last_name") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
  });

  if (!validation.valid) {
    const firstError =
      validation.errors.first_name ??
      validation.errors.last_name ??
      validation.errors.whatsapp ??
      "Revisá los datos ingresados.";
    return { error: firstError };
  }

  const rawEmail = String(formData.get("email") ?? "").trim().toLowerCase();
  const teacherNotes = String(formData.get("teacher_notes") ?? "").trim();
  if (rawEmail && !EMAIL_PATTERN.test(rawEmail)) {
    return { error: "El correo electrónico ingresado no tiene un formato válido." };
  }

  const { error } = await supabase.from("profiles").insert({
    first_name: validation.values.first_name,
    last_name: validation.values.last_name,
    whatsapp: validation.values.whatsapp,
    email: rawEmail || null,
    teacher_notes: teacherNotes || null,
    role: "student",
    profile_completed: true,
    can_book: true,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        error: "Ya existe un alumno registrado con ese correo electrónico.",
      };
    }
    return { error: "No se pudo crear el alumno manual. Intentá nuevamente." };
  }

  revalidatePath("/admin/alumnos");
  revalidatePath("/admin/horarios");
  return {
    success: `Alumno ${validation.values.first_name} ${validation.values.last_name} creado correctamente.`,
  };
}

export async function updateStudentByAdmin(
  _prev: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return { error: "No se identificó el alumno a editar." };
  }

  const validation = validateProfileInput({
    first_name: String(formData.get("first_name") ?? ""),
    last_name: String(formData.get("last_name") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
  });

  if (!validation.valid) {
    const firstError =
      validation.errors.first_name ??
      validation.errors.last_name ??
      validation.errors.whatsapp ??
      "Revisá los datos ingresados.";
    return { error: firstError };
  }

  // Verificar si el alumno está vinculado con Google para proteger el correo
  const { data: existingProfile, error: fetchError } = await supabase
    .from("profiles")
    .select("auth_user_id")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existingProfile) {
    return { error: "No se encontró el alumno especificado." };
  }

  const teacherNotes = String(formData.get("teacher_notes") ?? "").trim();

  const updatePayload: {
    first_name: string;
    last_name: string;
    whatsapp: string;
    profile_completed: boolean;
    teacher_notes: string | null;
    email?: string | null;
  } = {
    first_name: validation.values.first_name,
    last_name: validation.values.last_name,
    whatsapp: validation.values.whatsapp,
    profile_completed: true,
    teacher_notes: teacherNotes || null,
  };

  // Solo permitir editar correo cuando es alumno manual (sin auth_user_id)
  if (!existingProfile.auth_user_id && formData.has("email")) {
    const rawEmail = String(formData.get("email") ?? "").trim().toLowerCase();
    if (rawEmail && !EMAIL_PATTERN.test(rawEmail)) {
      return {
        error: "El correo electrónico ingresado no tiene un formato válido.",
      };
    }
    updatePayload.email = rawEmail || null;
  }

  const { error } = await supabase
    .from("profiles")
    .update(updatePayload)
    .eq("id", id);

  if (error) {
    if (error.code === "23505") {
      return {
        error: "Ya existe otro alumno registrado con ese correo electrónico.",
      };
    }
    return { error: "No se pudieron guardar los cambios del alumno." };
  }

  revalidatePath("/admin/alumnos");
  revalidatePath("/admin/horarios");
  return { success: "Datos del alumno actualizados." };
}

export async function toggleStudentActiveByAdmin(
  _prev: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("next_active") === "true";

  if (!id) {
    return { error: "No se identificó el alumno." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      is_active: nextActive,
      archived_at: nextActive ? null : new Date().toISOString(),
    })
    .eq("id", id)
    .eq("role", "student");

  if (error) {
    return {
      error: nextActive
        ? "No se pudo reactivar el alumno."
        : "No se pudo dar de baja al alumno.",
    };
  }

  revalidatePath("/admin/alumnos");
  revalidatePath("/admin/horarios");
  revalidatePath("/admin/cuenta-corriente");
  revalidatePath("/admin");

  return {
    success: nextActive
      ? "Alumno reactivado correctamente."
      : "Alumno archivado. Su historial contable y reportes se mantienen intactos.",
  };
}

export async function deleteStudentByAdmin(
  _prev: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return { error: "No se identificó el alumno a eliminar." };
  }

  // Leer auth_user_id antes de borrar el perfil para limpiar también auth.users si existía cuenta Google
  const { data: targetProfile } = await supabase
    .from("profiles")
    .select("auth_user_id, role")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase.rpc("admin_delete_student", {
    p_student_id: id,
  });

  if (error) {
    return { error: error.message };
  }

  if (targetProfile?.auth_user_id && targetProfile.role === "student") {
    try {
      const serviceClient = createServiceRoleClient();
      if (serviceClient) {
        await serviceClient.auth.admin.deleteUser(targetProfile.auth_user_id);
      }
    } catch {
      // El perfil ya se borró; completeOnboarding también recrea el perfil si reingresa
    }
  }

  revalidatePath("/admin/alumnos");
  revalidatePath("/admin/horarios");
  revalidatePath("/admin/cuenta-corriente");
  revalidatePath("/admin");

  return { success: "Alumno eliminado definitivamente." };
}

export async function toggleStudentCanBookByAdmin(
  _prev: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const nextCanBook = formData.get("next_can_book") === "true";

  if (!id) {
    return { error: "No se identificó el alumno." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ can_book: nextCanBook })
    .eq("id", id)
    .eq("role", "student");

  if (error) {
    return {
      error: "No se pudo actualizar el permiso de reservas del alumno.",
    };
  }

  revalidatePath("/admin/alumnos");
  revalidatePath("/admin");
  revalidatePath("/horarios");

  return {
    success: nextCanBook
      ? "Alumno habilitado para reservar turnos online."
      : "Permiso de reservas pausado para este alumno.",
  };
}

export async function linkParentToStudentAction(
  _prev: StudentActionState,
  formData: FormData
): Promise<StudentActionState> {
  const { supabase } = await requireAdmin();
  const parentId = String(formData.get("parent_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");
  const label =
    String(formData.get("relationship_label") ?? "").trim() ||
    "Padre / Madre / Tutor";

  if (!parentId || !studentId) {
    return { error: "Seleccioná el alumno a vincular." };
  }
  if (parentId === studentId) {
    return { error: "Un perfil no puede vincularse consigo mismo." };
  }

  const { error } = await supabase.from("parent_student_links").insert({
    parent_id: parentId,
    student_id: studentId,
    relationship_label: label,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Este vínculo Padre/Tutor ↔ Alumno ya existe." };
    }
    return { error: "No se pudo crear el vínculo familiar." };
  }

  revalidatePath("/admin/alumnos");
  revalidatePath("/horarios");
  revalidatePath("/mis-clases");
  revalidatePath("/mi-cuenta");
  return { success: "Vínculo Padre/Tutor guardado correctamente." };
}

export async function unlinkParentFromStudentAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const linkId = String(formData.get("link_id") ?? "");
  if (!linkId) return;

  await supabase.from("parent_student_links").delete().eq("id", linkId);

  revalidatePath("/admin/alumnos");
  revalidatePath("/horarios");
  revalidatePath("/mis-clases");
  revalidatePath("/mi-cuenta");
}
