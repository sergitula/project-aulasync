"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";

export interface PricingActionState {
  error?: string;
  success?: string;
}

export async function createPricingItem(
  _prev: PricingActionState,
  formData: FormData
): Promise<PricingActionState> {
  const { supabase } = await requireAdmin();

  const title = String(formData.get("title") ?? "").trim();
  const itemType = String(formData.get("item_type") ?? "single_class");
  const priceAmount = Number(formData.get("price_amount"));
  const description = String(formData.get("description") ?? "").trim();
  const conditions = String(formData.get("conditions") ?? "").trim();
  const sortOrder = Number(formData.get("sort_order") ?? 0);
  const setAsBase = formData.get("is_default_base_rate") === "on";

  if (title.length < 2 || title.length > 100) {
    return { error: "El título debe tener entre 2 y 100 caracteres." };
  }
  if (
    itemType !== "single_class" &&
    itemType !== "pack" &&
    itemType !== "promotion"
  ) {
    return { error: "Tipo de tarifa inválido." };
  }
  if (!Number.isFinite(priceAmount) || priceAmount < 0) {
    return { error: "Ingresá un precio válido mayor o igual a 0." };
  }

  const { data: created, error } = await supabase
    .from("pricing_items")
    .insert({
      title,
      item_type: itemType,
      price_amount: priceAmount,
      description: description || null,
      conditions: conditions || null,
      sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
      is_active: true,
      is_default_base_rate: false,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { error: "No se pudo crear la tarifa. Intentá nuevamente." };
  }

  if (setAsBase) {
    await supabase.rpc("admin_set_default_base_rate", {
      p_pricing_item_id: created.id,
    });
  }

  revalidatePath("/admin/precios");
  revalidatePath("/precios");
  revalidatePath("/admin/horarios");
  return { success: `Tarifa "${title}" publicada correctamente.` };
}

export async function updatePricingItem(
  _prev: PricingActionState,
  formData: FormData
): Promise<PricingActionState> {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const itemType = String(formData.get("item_type") ?? "single_class");
  const priceAmount = Number(formData.get("price_amount"));
  const description = String(formData.get("description") ?? "").trim();
  const conditions = String(formData.get("conditions") ?? "").trim();
  const sortOrder = Number(formData.get("sort_order") ?? 0);

  if (!id || title.length < 2 || !Number.isFinite(priceAmount) || priceAmount < 0) {
    return { error: "Revisá el título y el monto ingresados." };
  }
  if (
    itemType !== "single_class" &&
    itemType !== "pack" &&
    itemType !== "promotion"
  ) {
    return { error: "Tipo inválido." };
  }

  const { error } = await supabase
    .from("pricing_items")
    .update({
      title,
      item_type: itemType,
      price_amount: priceAmount,
      description: description || null,
      conditions: conditions || null,
      sort_order: Number.isFinite(sortOrder) ? sortOrder : 0,
    })
    .eq("id", id);

  if (error) {
    return { error: "No se pudieron guardar los cambios." };
  }

  revalidatePath("/admin/precios");
  revalidatePath("/precios");
  revalidatePath("/admin/horarios");
  return { success: "Tarifa actualizada." };
}

export async function setDefaultBaseRateAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await supabase.rpc("admin_set_default_base_rate", {
    p_pricing_item_id: id,
  });

  revalidatePath("/admin/precios");
  revalidatePath("/admin/horarios");
}

export async function togglePricingItemActiveAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("next_active") === "true";
  if (!id) return;

  await supabase
    .from("pricing_items")
    .update({ is_active: nextActive })
    .eq("id", id);

  revalidatePath("/admin/precios");
  revalidatePath("/precios");
}

export async function deletePricingItemAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await supabase.from("pricing_items").delete().eq("id", id);
  revalidatePath("/admin/precios");
  revalidatePath("/precios");
}

export async function updateTeacherContactAction(
  _prev: PricingActionState,
  formData: FormData
): Promise<PricingActionState> {
  const { supabase } = await requireAdmin();
  const teacherDisplayName = String(
    formData.get("teacher_display_name") ?? ""
  ).trim();
  const teacherWhatsapp = String(
    formData.get("teacher_whatsapp") ?? ""
  ).trim();

  if (teacherDisplayName.length < 2 || teacherDisplayName.length > 80) {
    return {
      error: "El nombre del docente debe tener entre 2 y 80 caracteres.",
    };
  }
  if (teacherWhatsapp.length > 35) {
    return { error: "El número de WhatsApp es demasiado largo." };
  }

  const { error } = await supabase
    .from("app_settings")
    .update({
      teacher_display_name: teacherDisplayName,
      teacher_whatsapp: teacherWhatsapp || null,
    })
    .eq("id", 1);

  if (error) {
    return { error: "No se pudieron guardar los datos de contacto." };
  }

  revalidatePath("/admin/precios");
  revalidatePath("/precios");
  return { success: "Datos de contacto del docente actualizados." };
}
