"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";

export interface SubjectActionResult {
  error?: string;
  success?: string;
}

export async function createSubject(
  _prev: SubjectActionResult,
  formData: FormData
): Promise<SubjectActionResult> {
  const { supabase } = await requireAdmin();
  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (name.length < 2 || name.length > 80) {
    return { error: "El nombre de la materia debe tener entre 2 y 80 caracteres." };
  }

  const { error } = await supabase
    .from("subjects")
    .insert({ name, is_active: true });

  if (error) {
    if (error.code === "23505") {
      return { error: "Ya existe una materia con ese nombre." };
    }
    return { error: "No se pudo crear la materia. Intentá nuevamente." };
  }

  revalidatePath("/admin/materias");
  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
  return { success: `Materia "${name}" agregada correctamente.` };
}

export async function renameSubject(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");

  if (!id || name.length < 2 || name.length > 80) {
    return;
  }

  await supabase.from("subjects").update({ name }).eq("id", id);

  revalidatePath("/admin/materias");
  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
}

export async function toggleSubjectActive(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("next_active") === "true";

  if (!id) return;

  await supabase
    .from("subjects")
    .update({ is_active: nextActive })
    .eq("id", id);

  revalidatePath("/admin/materias");
  revalidatePath("/admin/horarios");
  revalidatePath("/horarios");
}
