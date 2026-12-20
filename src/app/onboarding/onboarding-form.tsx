"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FieldError } from "@/components/field-error";
import {
  inputBorderClass,
  validatePersonName,
  validateWhatsappField,
} from "@/lib/validations/forms";
import {
  completeOnboarding,
  type OnboardingActionState,
} from "./actions";

interface OnboardingFormValues {
  first_name: string;
  last_name: string;
  whatsapp: string;
}

interface OnboardingFormProps {
  email: string;
  initialValues: OnboardingFormValues;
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

  const lastStateRef = useRef(state);
  useEffect(() => {
    if (state === lastStateRef.current) return;
    lastStateRef.current = state;
    if (state.errors.form) {
      toast.error("No pudimos guardar tus datos", {
        description: state.errors.form,
      });
    }
  }, [state]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OnboardingFormValues>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: initialValues,
  });

  const onValidSubmit = (values: OnboardingFormValues) => {
    const fd = new FormData();
    fd.set("first_name", values.first_name);
    fd.set("last_name", values.last_name);
    fd.set("whatsapp", values.whatsapp);
    startTransition(() => formAction(fd));
  };

  const firstNameError = errors.first_name?.message ?? state.errors.first_name;
  const lastNameError = errors.last_name?.message ?? state.errors.last_name;
  const whatsappError = errors.whatsapp?.message ?? state.errors.whatsapp;

  return (
    <form
      onSubmit={handleSubmit(onValidSubmit)}
      noValidate
      className="space-y-5"
    >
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
            type="text"
            autoComplete="given-name"
            placeholder="Ej. Sofía"
            aria-invalid={Boolean(firstNameError)}
            {...register("first_name", {
              validate: (v) => validatePersonName(v, "tu nombre real"),
            })}
            className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 ${inputBorderClass(
              Boolean(firstNameError)
            )}`}
          />
          <FieldError message={firstNameError} />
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
            type="text"
            autoComplete="family-name"
            placeholder="Ej. Fernández"
            aria-invalid={Boolean(lastNameError)}
            {...register("last_name", {
              validate: (v) => validatePersonName(v, "tu apellido"),
            })}
            className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 ${inputBorderClass(
              Boolean(lastNameError)
            )}`}
          />
          <FieldError message={lastNameError} />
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
          type="tel"
          autoComplete="tel"
          placeholder="Ej. +54 9 11 2345-6789"
          aria-invalid={Boolean(whatsappError)}
          {...register("whatsapp", {
            validate: (v) => validateWhatsappField(v, true),
          })}
          className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 ${inputBorderClass(
            Boolean(whatsappError)
          )}`}
        />
        {whatsappError ? (
          <FieldError message={whatsappError} />
        ) : (
          <p className="mt-1.5 text-xs text-slate-500">
            Incluí código de área. Queda guardado en tu ficha de contacto.
          </p>
        )}
      </div>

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
