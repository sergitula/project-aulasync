"use client";

import { useActionState, useState } from "react";
import { LuChevronDown, LuPhone, LuPlus } from "react-icons/lu";
import { ConfirmModal } from "@/components/confirm-modal";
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
  const [state, formAction, isPending] = useActionState<
    PricingActionState,
    FormData
  >(updatePricingItem, {});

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

      {state.error ? (
        <p className="text-xs text-red-700">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="text-xs text-[#0F766E]">{state.success}</p>
      ) : null}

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
  const [state, formAction, isPending] = useActionState<
    PricingActionState,
    FormData
  >(createPricingItem, {});
  const [contactState, contactAction, isSavingContact] = useActionState<
    PricingActionState,
    FormData
  >(updateTeacherContactAction, {});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<PricingRow | null>(
    null
  );
  const [showCreateForm, setShowCreateForm] = useState(items.length === 0);
  const [showContactForm, setShowContactForm] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => {
            setShowCreateForm((v) => !v);
            setShowContactForm(false);
          }}
          className={
            showCreateForm
              ? "inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs"
              : "inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/20 dark:text-[#6EE7B7]"
          }
        >
          <LuPlus className="h-4 w-4" />
          <span>Publicar nueva tarifa o promoción</span>
          <LuChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              showCreateForm ? "rotate-180" : ""
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => {
            setShowContactForm((v) => !v);
            setShowCreateForm(false);
          }}
          className={
            showContactForm
              ? "inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs"
              : "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          }
        >
          <LuPhone className="h-3.5 w-3.5" />
          <span>Contacto del docente</span>
          <LuChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              showContactForm ? "rotate-180" : ""
            }`}
          />
        </button>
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

          <form action={contactAction} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nombre del profesor
                </label>
                <input
                  name="teacher_display_name"
                  type="text"
                  required
                  defaultValue={teacherDisplayName}
                  placeholder="Ej. Franco Tula"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Teléfono / WhatsApp (con código de área o país)
                </label>
                <input
                  name="teacher_whatsapp"
                  type="text"
                  defaultValue={teacherWhatsapp}
                  placeholder="Ej. +54 9 383 4043809"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            {contactState.error ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {contactState.error}
              </p>
            ) : null}
            {contactState.success ? (
              <p className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-[#0F766E]">
                {contactState.success}
              </p>
            ) : null}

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
          Los ítems activos se muestran en la cartelera pública `/precios`. La
          tarifa marcada como <strong>Tarifa base por hora</strong> se sugiere
          automáticamente al marcar una clase como &quot;Dictada&quot;.
        </p>

        <form action={formAction} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Título
              </label>
              <input
                name="title"
                type="text"
                required
                placeholder="Ej. Hora de clase particular"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Tipo
              </label>
              <select
                name="item_type"
                defaultValue="single_class"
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
                name="price_amount"
                type="number"
                step="0.01"
                min={0}
                required
                placeholder="Ej. 10000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Orden visual
              </label>
              <input
                name="sort_order"
                type="number"
                defaultValue={items.length + 1}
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
                name="description"
                rows={3}
                placeholder="Ej. 60 minutos personalizados de Matemática, Física o Química. Incluye material de práctica."
                className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Condiciones (opcional)
              </label>
              <textarea
                name="conditions"
                rows={3}
                placeholder="Ej. Válido para consumir en 30 días. Se abona por transferencia o efectivo."
                className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              name="is_default_base_rate"
              defaultChecked={items.length === 0}
              className="rounded border-slate-300"
            />
            Usar como tarifa base sugerida por hora al marcar clases como
            &quot;Dictada&quot;
          </label>

          {state.error ? (
            <p className="text-sm text-red-700">{state.error}</p>
          ) : null}
          {state.success ? (
            <p className="text-sm text-[#0F766E]">{state.success}</p>
          ) : null}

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
          <h2 className="text-base font-semibold text-slate-900">
            Cartelera actual ({items.length})
          </h2>
        </div>

        {items.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            Todavía no cargaste precios ni promociones.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id} className="px-6 py-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {item.title}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#1E3A8A]">
                        {formatCurrency(Number(item.price_amount), currency)}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700">
                        {TYPE_LABELS[item.item_type] ?? item.item_type}
                      </span>
                      {item.is_default_base_rate ? (
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-[#0F766E]">
                          Tarifa base por hora
                        </span>
                      ) : null}
                      {!item.is_active ? (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          Oculta
                        </span>
                      ) : null}
                    </div>
                    {item.description || item.conditions ? (
                      <div className="space-y-1 text-xs text-slate-500">
                        {item.description ? (
                          <p className="whitespace-pre-line">{item.description}</p>
                        ) : null}
                        {item.conditions ? (
                          <p className="whitespace-pre-line text-slate-400">
                            {item.conditions}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!item.is_default_base_rate ? (
                      <form action={setDefaultBaseRateAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          type="submit"
                          className="rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-1.5 text-xs font-medium text-[#0F766E] hover:bg-teal-50"
                        >
                          Usar como base/hora
                        </button>
                      </form>
                    ) : null}

                    <button
                      type="button"
                      onClick={() =>
                        setEditingId(editingId === item.id ? null : item.id)
                      }
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Editar
                    </button>

                    <form action={togglePricingItemActiveAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input
                        type="hidden"
                        name="next_active"
                        value={String(!item.is_active)}
                      />
                      <button
                        type="submit"
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {item.is_active ? "Ocultar" : "Mostrar"}
                      </button>
                    </form>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItem(item)}
                      className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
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
              </li>
            ))}
          </ul>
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
          await deletePricingItemAction(fd);
          setConfirmDeleteItem(null);
        }}
      >
        <input type="hidden" name="id" value={confirmDeleteItem?.id ?? ""} />
      </ConfirmModal>
    </div>
  );
}
