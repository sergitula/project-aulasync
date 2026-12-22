"use client";

import { startTransition, useActionState, useState } from "react";
import { useForm } from "react-hook-form";
import {
  LuEye,
  LuEyeOff,
  LuPhone,
  LuPlus,
  LuStar,
  LuTrash2,
} from "react-icons/lu";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { CountBadge } from "@/components/count-badge";
import { FieldError } from "@/components/field-error";
import { MobileActionSheet } from "@/components/mobile-action-sheet";
import { ToggleChip } from "@/components/toggle-chip";
import { withActionToast } from "@/lib/use-action-toast";
import {
  inputBorderClass,
  validateNonNegativeAmount,
  validateShortText,
  validateWhatsappField,
} from "@/lib/validations/forms";
import type { Database } from "@/types/database.types";
import { formatCurrency } from "@/lib/format-currency";
import {
  createPricingItem,
  deletePricingItemAction,
  setDefaultBaseRateAction,
  togglePricingItemActiveAction,
  updatePricingItem,
  updateTeacherContactAction,
  type PricingActionState,
} from "./actions";

type PricingRow = Database["public"]["Tables"]["pricing_items"]["Row"];

const TYPE_LABELS: Record<string, string> = {
  single_class: "Clase individual",
  pack: "Pack de horas",
  promotion: "Promoción",
};

function EditPricingForm({
  item,
  onDone,
}: {
  item: PricingRow;
  onDone: () => void;
}) {
  const [, formAction, isPending] = useActionState<
    PricingActionState,
    FormData
  >(
    withActionToast(updatePricingItem, {
      successTitle: "Tarifa actualizada",
      errorTitle: "No se pudo actualizar la tarifa",
    }),
    {}
  );

  return (
    <form
      action={formAction}
      className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
    >
      <input type="hidden" name="id" value={item.id} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Título
          </label>
          <input
            name="title"
            type="text"
            required
            defaultValue={item.title}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Tipo
          </label>
          <select
            name="item_type"
            defaultValue={item.item_type}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          >
            <option value="single_class">Clase individual</option>
            <option value="pack">Pack de horas</option>
            <option value="promotion">Promoción</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Precio
          </label>
          <input
            name="price_amount"
            type="number"
            step="0.01"
            min={0}
            required
            defaultValue={Number(item.price_amount)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Orden
          </label>
          <input
            name="sort_order"
            type="number"
            defaultValue={item.sort_order}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Descripción
          </label>
          <textarea
            name="description"
            rows={3}
            defaultValue={item.description ?? ""}
            className="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Condiciones
          </label>
          <textarea
            name="conditions"
            rows={3}
            defaultValue={item.conditions ?? ""}
            className="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#172554] disabled:opacity-60"
        >
          {isPending ? "Guardando..." : "Guardar cambios"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs text-slate-600"
        >
          Cerrar
        </button>
      </div>
    </form>
  );
}

export function PricingManager({
  items,
  currency,
  teacherDisplayName,
  teacherWhatsapp,
}: {
  items: PricingRow[];
  currency: string;
  teacherDisplayName: string;
  teacherWhatsapp: string;
}) {
  const [, formAction, isPending] = useActionState<
    PricingActionState,
    FormData
  >(
    withActionToast(createPricingItem, {
      successTitle: "Tarifa publicada",
      errorTitle: "No se pudo publicar la tarifa",
    }),
    {}
  );
  const [, contactAction, isSavingContact] = useActionState<
    PricingActionState,
    FormData
  >(
    withActionToast(updateTeacherContactAction, {
      successTitle: "Contacto actualizado",
      errorTitle: "No se pudo guardar el contacto",
    }),
    {}
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<PricingRow | null>(
    null
  );
  const [showCreateForm, setShowCreateForm] = useState(items.length === 0);
  const [showContactForm, setShowContactForm] = useState(false);

  const contactForm = useForm<{
    teacher_display_name: string;
    teacher_whatsapp: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      teacher_display_name: teacherDisplayName,
      teacher_whatsapp: teacherWhatsapp,
    },
  });

  const createForm = useForm<{
    title: string;
    item_type: string;
    price_amount: string;
    sort_order: string;
    description: string;
    conditions: string;
    is_default_base_rate: boolean;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      title: "",
      item_type: "single_class",
      price_amount: "",
      sort_order: String(items.length + 1),
      description: "",
      conditions: "",
      is_default_base_rate: items.length === 0,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Precios y promociones
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Definí las tarifas visibles en la cartelera pública y cuál es la
            tarifa base por hora sugerida al marcar clases dictadas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((v) => !v);
              setShowContactForm(false);
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0D5F59] sm:flex-none"
          >
            <LuPlus className="h-4 w-4" />
            <span>
              {showCreateForm ? "Cerrar nueva tarifa" : "Nueva tarifa"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowContactForm((v) => !v);
              setShowCreateForm(false);
            }}
            className={
              showContactForm
                ? "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/50 bg-emerald-500/12 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors sm:flex-none dark:text-[#6EE7B7]"
                : "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:flex-none"
            }
          >
            <LuPhone className="h-3.5 w-3.5" />
            <span>Contacto del docente</span>
          </button>
        </div>
      </div>

      {showContactForm ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Datos públicos de contacto del docente
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Esta información se muestra en la tarjeta de contacto de la página{" "}
            <code>/precios</code> junto al botón directo de WhatsApp.
          </p>

          <form
            noValidate
            onSubmit={contactForm.handleSubmit((vals) => {
              const fd = new FormData();
              fd.set("teacher_display_name", vals.teacher_display_name);
              fd.set("teacher_whatsapp", vals.teacher_whatsapp);
              startTransition(() => contactAction(fd));
            })}
            className="mt-4 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nombre del profesor
                </label>
                <input
                  type="text"
                  placeholder="Ej. Franco Tula"
                  {...contactForm.register("teacher_display_name", {
                    validate: (v) =>
                      validateShortText(v, 2, 80, "El nombre del profesor"),
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(contactForm.formState.errors.teacher_display_name)
                  )}`}
                />
                <FieldError
                  message={
                    contactForm.formState.errors.teacher_display_name?.message
                  }
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Teléfono / WhatsApp (con código de área o país)
                </label>
                <input
                  type="text"
                  placeholder="Ej. +54 9 383 4043809"
                  {...contactForm.register("teacher_whatsapp", {
                    validate: (v) => validateWhatsappField(v, false),
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(contactForm.formState.errors.teacher_whatsapp)
                  )}`}
                />
                <FieldError
                  message={
                    contactForm.formState.errors.teacher_whatsapp?.message
                  }
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingContact}
              className="rounded-lg bg-[#1E3A8A] px-5 py-2 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
            >
              {isSavingContact ? "Guardando..." : "Guardar contacto"}
            </button>
          </form>
        </section>
      ) : null}

      {showCreateForm ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Publicar nueva tarifa o promoción
          </h2>
        <p className="mt-1 text-sm text-slate-600">
          Los ítems activos se muestran en la cartelera pública{" "}
          <code>/precios</code>. La tarifa marcada como{" "}
          <strong>Tarifa base por hora</strong> se sugiere automáticamente al
          marcar una clase como &quot;Dictada&quot;.
        </p>

        <form
          noValidate
          onSubmit={createForm.handleSubmit((vals) => {
            const fd = new FormData();
            fd.set("title", vals.title);
            fd.set("item_type", vals.item_type);
            fd.set("price_amount", vals.price_amount);
            fd.set("sort_order", vals.sort_order);
            fd.set("description", vals.description);
            fd.set("conditions", vals.conditions);
            if (vals.is_default_base_rate) fd.set("is_default_base_rate", "on");
            startTransition(() => formAction(fd));
            createForm.reset({
              title: "",
              item_type: "single_class",
              price_amount: "",
              sort_order: String(items.length + 2),
              description: "",
              conditions: "",
              is_default_base_rate: false,
            });
          })}
          className="mt-5 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Título
              </label>
              <input
                type="text"
                placeholder="Ej. Hora de clase particular"
                {...createForm.register("title", {
                  validate: (v) => validateShortText(v, 2, 100, "El título"),
                })}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                  Boolean(createForm.formState.errors.title)
                )}`}
              />
              <FieldError message={createForm.formState.errors.title?.message} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Tipo
              </label>
              <select
                {...createForm.register("item_type")}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="single_class">Clase individual</option>
                <option value="pack">Pack de horas</option>
                <option value="promotion">Promoción</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Precio ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                placeholder="Ej. 10000"
                {...createForm.register("price_amount", {
                  validate: (v) =>
                    v.trim() === ""
                      ? "Ingresá un precio."
                      : validateNonNegativeAmount(v, "El precio"),
                })}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                  Boolean(createForm.formState.errors.price_amount)
                )}`}
              />
              <FieldError
                message={createForm.formState.errors.price_amount?.message}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Orden visual
              </label>
              <input
                type="number"
                {...createForm.register("sort_order")}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Descripción (opcional)
              </label>
              <textarea
                rows={3}
                {...createForm.register("description")}
                placeholder="Ej. 60 minutos personalizados de Matemática, Física o Química. Incluye material de práctica."
                className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Condiciones (opcional)
              </label>
              <textarea
                rows={3}
                {...createForm.register("conditions")}
                placeholder="Ej. Válido para consumir en 30 días. Se abona por transferencia o efectivo."
                className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <ToggleChip
            variant="card"
            {...createForm.register("is_default_base_rate")}
          >
            Usar como tarifa base sugerida por hora al marcar clases como
            &quot;Dictada&quot;
          </ToggleChip>

          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
          >
            {isPending ? "Publicando..." : "Publicar tarifa"}
          </button>
        </form>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <span>Cartelera actual</span>
            <CountBadge count={items.length} />
          </h2>
        </div>

        {items.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            Todavía no cargaste precios ni promociones.
          </p>
        ) : (
          <div
            className={`grid gap-4 p-4 sm:p-6 ${
              items.length > 1 ? "md:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {items.map((item) => (
              <article
                key={item.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/40 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-700">
                        {TYPE_LABELS[item.item_type] ?? item.item_type}
                      </span>
                      {item.is_default_base_rate ? (
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-medium text-[#0F766E]">
                          Tarifa base por hora
                        </span>
                      ) : null}
                      {item.is_active ? (
                        <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:text-[#6EE7B7]">
                          Visible
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                          Oculta
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-base font-bold tabular-nums text-[#1E3A8A]">
                    {formatCurrency(Number(item.price_amount), currency)}
                  </span>
                </div>

                {item.description || item.conditions ? (
                  <div className="mt-3 space-y-2 text-xs text-slate-500">
                    {item.description ? (
                      <p className="whitespace-pre-line leading-relaxed">
                        {item.description}
                      </p>
                    ) : null}
                    {item.conditions ? (
                      <p className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-2 whitespace-pre-line text-slate-600">
                        <span className="font-semibold text-slate-700">
                          Condiciones:
                        </span>{" "}
                        {item.conditions}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {/* Barra de acciones al pie de la tarjeta */}
                <div className="mt-auto pt-4">
                  {/* Acciones compactas en móvil (< md) */}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 md:hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingId(editingId === item.id ? null : item.id)
                      }
                      className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {editingId === item.id ? "Cerrar" : "Editar"}
                    </button>

                    <MobileActionSheet
                      title={item.title}
                      subtitle={formatCurrency(Number(item.price_amount), currency)}
                      triggerLabel={`Más acciones para ${item.title}`}
                      items={[
                        {
                          id: "base-rate",
                          label: "Usar como tarifa base por hora",
                          icon: <LuStar className="h-4 w-4" />,
                          hidden: item.is_default_base_rate,
                          onSelect: () => {
                            const fd = new FormData();
                            fd.set("id", item.id);
                            startTransition(async () => {
                              await setDefaultBaseRateAction(fd);
                              toast.success("Tarifa base actualizada");
                            });
                          },
                        },
                        {
                          id: "toggle-active",
                          label: item.is_active
                            ? "Ocultar de la cartelera"
                            : "Mostrar en la cartelera",
                          icon: item.is_active ? (
                            <LuEyeOff className="h-4 w-4" />
                          ) : (
                            <LuEye className="h-4 w-4" />
                          ),
                          onSelect: () => {
                            const fd = new FormData();
                            fd.set("id", item.id);
                            fd.set("next_active", String(!item.is_active));
                            startTransition(async () => {
                              await togglePricingItemActiveAction(fd);
                              toast.success(
                                item.is_active
                                  ? "Tarifa ocultada"
                                  : "Tarifa visible nuevamente"
                              );
                            });
                          },
                        },
                        {
                          id: "delete",
                          label: "Eliminar tarifa",
                          icon: <LuTrash2 className="h-4 w-4" />,
                          variant: "danger",
                          onSelect: () => setConfirmDeleteItem(item),
                        },
                      ]}
                    />
                  </div>

                  {/* Acciones en escritorio (>= md): izquierda gestión, derecha Eliminar */}
                  <div className="hidden flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 md:flex">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {!item.is_default_base_rate ? (
                        <form
                          action={async (fd) => {
                            await setDefaultBaseRateAction(fd);
                            toast.success("Tarifa base actualizada");
                          }}
                        >
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-teal-200 bg-teal-50/60 px-2.5 py-1.5 text-xs font-medium text-[#0F766E] hover:bg-teal-50"
                          >
                            Base/hora
                          </button>
                        </form>
                      ) : null}

                      <button
                        type="button"
                        onClick={() =>
                          setEditingId(editingId === item.id ? null : item.id)
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {editingId === item.id ? "Cerrar" : "Editar"}
                      </button>

                      <form
                        action={async (fd) => {
                          await togglePricingItemActiveAction(fd);
                          toast.success(
                            item.is_active
                              ? "Tarifa ocultada"
                              : "Tarifa visible nuevamente"
                          );
                        }}
                      >
                        <input type="hidden" name="id" value={item.id} />
                        <input
                          type="hidden"
                          name="next_active"
                          value={String(!item.is_active)}
                        />
                        <button
                          type="submit"
                          className={
                            item.is_active
                              ? "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
                              : "rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-400/50 hover:bg-emerald-50 hover:text-emerald-800"
                          }
                        >
                          {item.is_active ? "Ocultar" : "Mostrar"}
                        </button>
                      </form>
                    </div>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItem(item)}
                      className="rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>

                {editingId === item.id ? (
                  <EditPricingForm
                    item={item}
                    onDone={() => setEditingId(null)}
                  />
                ) : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(confirmDeleteItem)}
        title={`¿Eliminar «${confirmDeleteItem?.title ?? ""}»?`}
        description="Esta tarifa o promoción dejará de aparecer en la cartelera pública. Esta acción no modifica los cargos ya registrados en Cuenta Corriente."
        confirmLabel="Eliminar tarifa"
        variant="danger"
        onCancel={() => setConfirmDeleteItem(null)}
        formAction={async (fd) => {
          const title = confirmDeleteItem?.title ?? "Tarifa";
          await deletePricingItemAction(fd);
          setConfirmDeleteItem(null);
          toast.success("Tarifa eliminada", {
            description: `«${title}» fue quitada de la cartelera.`,
          });
        }}
      >
        <input type="hidden" name="id" value={confirmDeleteItem?.id ?? ""} />
      </ConfirmModal>
    </div>
  );
}
