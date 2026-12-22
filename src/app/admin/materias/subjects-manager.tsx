"use client";

import { useActionState, useState } from "react";
import { LuPlus } from "react-icons/lu";
import { toast } from "sonner";
import { CountBadge } from "@/components/count-badge";
import type { Database } from "@/types/database.types";
import { withActionToast } from "@/lib/use-action-toast";
import {
  createSubject,
  renameSubject,
  toggleSubjectActive,
  type SubjectActionResult,
} from "./actions";

type SubjectRow = Database["public"]["Tables"]["subjects"]["Row"];

export function SubjectsManager({ subjects }: { subjects: SubjectRow[] }) {
  const [, formAction, isPending] = useActionState<
    SubjectActionResult,
    FormData
  >(
    withActionToast(createSubject, {
      successTitle: "Materia agregada",
      errorTitle: "No se pudo agregar",
    }),
    {}
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(subjects.length === 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Materias
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administrá las materias disponibles para tus clases particulares.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0D5F59] sm:shrink-0"
        >
          <LuPlus className="h-4 w-4" />
          <span>{showCreateForm ? "Cerrar formulario" : "Agregar materia"}</span>
        </button>
      </div>

      {showCreateForm ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Agregar materia
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Las materias activas aparecen como opción al reservar turnos.
          </p>

          <form
            action={formAction}
            className="mt-4 flex flex-col gap-3 sm:flex-row"
          >
            <input
              name="name"
              type="text"
              required
              placeholder="Ej. Matemática, Física, Química, Programación"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]/20"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isPending}
                className="flex-1 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-60 sm:flex-none"
              >
                {isPending ? "Agregando..." : "Guardar materia"}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Cancelar
              </button>
            </div>
          </form>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <span>Catálogo de materias</span>
            <CountBadge count={subjects.length} />
          </h2>
        </div>

        {subjects.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            Todavía no cargaste materias. Agregá la primera arriba para habilitar
            las reservas.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {subjects.map((subject) => (
              <li
                key={subject.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
              >
                {editingId === subject.id ? (
                  <form
                    action={async (fd) => {
                      await renameSubject(fd);
                      setEditingId(null);
                      toast.success("Materia renombrada");
                    }}
                    className="flex flex-1 flex-wrap items-center gap-2"
                  >
                    <input type="hidden" name="id" value={subject.id} />
                    <input
                      name="name"
                      type="text"
                      defaultValue={subject.name}
                      required
                      className="min-w-48 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#172554]"
                    >
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-slate-900">
                      {subject.name}
                    </span>
                    <span
                      className={
                        subject.is_active
                          ? "rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-[#0F766E]"
                          : "rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600"
                      }
                    >
                      {subject.is_active ? "Activa" : "Inactiva"}
                    </span>
                  </div>
                )}

                {editingId !== subject.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingId(subject.id)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Renombrar
                    </button>
                    <form
                      action={async (fd) => {
                        await toggleSubjectActive(fd);
                        toast.success(
                          subject.is_active
                            ? "Materia desactivada"
                            : "Materia reactivada",
                          { description: subject.name }
                        );
                      }}
                    >
                      <input type="hidden" name="id" value={subject.id} />
                      <input
                        type="hidden"
                        name="next_active"
                        value={String(!subject.is_active)}
                      />
                      <button
                        type="submit"
                        title={
                          subject.is_active
                            ? "Oculta la materia para nuevas reservas sin borrar el historial de clases pasadas."
                            : "Vuelve a habilitar la materia para nuevas reservas."
                        }
                        className={
                          subject.is_active
                            ? "rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
                            : "rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-400/50 hover:bg-emerald-50 hover:text-emerald-800"
                        }
                      >
                        {subject.is_active ? "Desactivar" : "Reactivar"}
                      </button>
                    </form>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
