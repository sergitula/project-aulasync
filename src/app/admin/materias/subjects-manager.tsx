"use client";

import { useActionState, useState } from "react";
import type { Database } from "@/types/database.types";
import {
  createSubject,
  renameSubject,
  toggleSubjectActive,
  type SubjectActionResult,
} from "./actions";

type SubjectRow = Database["public"]["Tables"]["subjects"]["Row"];

export function SubjectsManager({ subjects }: { subjects: SubjectRow[] }) {
  const [state, formAction, isPending] = useActionState<
    SubjectActionResult,
    FormData
  >(createSubject, {});
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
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
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-60"
          >
            {isPending ? "Agregando..." : "Agregar materia"}
          </button>
        </form>

        {state.error ? (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {state.error}
          </p>
        ) : null}
        {state.success ? (
          <p role="status" className="mt-3 text-sm text-[#0F766E]">
            {state.success}
          </p>
        ) : null}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Catálogo de materias ({subjects.length})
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
                    <form action={toggleSubjectActive}>
                      <input type="hidden" name="id" value={subject.id} />
                      <input
                        type="hidden"
                        name="next_active"
                        value={String(!subject.is_active)}
                      />
                      <button
                        type="submit"
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
