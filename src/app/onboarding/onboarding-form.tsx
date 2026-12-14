"use client";

import { useActionState } from "react";
import {
  completeOnboarding,
  type OnboardingActionState,
} from "./actions";

interface OnboardingFormProps {
  email: string;
  initialValues: {
    first_name: string;
    last_name: string;
    whatsapp: string;
  };
}

export function OnboardingForm({ email, initialValues }: OnboardingFormProps) {
  const initialState: OnboardingActionState = {
    errors: {},
    values: initialValues,
  };

  const [state, formAction, isPending] = useActionState(
    completeOnboarding,
    initialState
  );

  return (
    <form action={formAction} noValidate className="space-y-5">
      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-slate-700"
        >
          Correo electrónico (Google)
        </label>
        <input
          id="email"
          type="email"
          value={email}
          readOnly
          disabled
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600"
        />
        <p className="mt-1.5 text-xs text-slate-500">
          Usaremos este correo para enviarte confirmaciones de asistencia y
          avisos de turnos.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="first_name"
            className="block text-sm font-medium text-slate-700"
          >
            Nombre real
          </label>
          <input
            id="first_name"
            name="first_name"
            type="text"
            autoComplete="given-name"
            required
            defaultValue={state.values.first_name}
            placeholder="Ej. Sofía"
            aria-invalid={Boolean(state.errors.first_name)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]/20"
          />
          {state.errors.first_name ? (
            <p className="mt-1.5 text-xs text-red-700">
              {state.errors.first_name}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="last_name"
            className="block text-sm font-medium text-slate-700"
          >
            Apellido
          </label>
          <input
            id="last_name"
            name="last_name"
            type="text"
            autoComplete="family-name"
            required
            defaultValue={state.values.last_name}
            placeholder="Ej. Fernández"
            aria-invalid={Boolean(state.errors.last_name)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]/20"
          />
          {state.errors.last_name ? (
            <p className="mt-1.5 text-xs text-red-700">
              {state.errors.last_name}
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label
          htmlFor="whatsapp"
          className="block text-sm font-medium text-slate-700"
        >
          Número de WhatsApp
        </label>
        <input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          autoComplete="tel"
          required
          defaultValue={state.values.whatsapp}
          placeholder="Ej. +54 9 11 2345-6789"
          aria-invalid={Boolean(state.errors.whatsapp)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]/20"
        />
        {state.errors.whatsapp ? (
          <p className="mt-1.5 text-xs text-red-700">{state.errors.whatsapp}</p>
        ) : (
          <p className="mt-1.5 text-xs text-slate-500">
            Incluí código de área. Queda guardado en tu ficha de contacto.
          </p>
        )}
      </div>

      {state.errors.form ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.errors.form}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-[#1E3A8A] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Guardando datos..." : "Guardar y continuar"}
      </button>
    </form>
  );
}
