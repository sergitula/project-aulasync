"use client";

import { startTransition, useActionState } from "react";
import { useForm } from "react-hook-form";
import { FieldError } from "@/components/field-error";
import {
  inputBorderClass,
  validatePersonName,
  validateWhatsappField,
} from "@/lib/validations/forms";
import { updateProfile, type ProfileActionState } from "./actions";

interface ProfileFormValues {
  first_name: string;
  last_name: string;
  whatsapp: string;
}

interface ProfileFormProps {
  email: string;
  initialValues: ProfileFormValues;
}

export function ProfileForm({ email, initialValues }: ProfileFormProps) {
  const initialState: ProfileActionState = {
    errors: {},
    values: initialValues,
    saved: false,
  };

  const [state, formAction, isPending] = useActionState(
    updateProfile,
    initialState
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: initialValues,
  });

  const onValidSubmit = (values: ProfileFormValues) => {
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
          Correo electrónico (notificaciones)
        </label>
        <input
          id="email"
          type="email"
          value={email}
          readOnly
          disabled
          className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600"
        />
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
            aria-invalid={Boolean(firstNameError)}
            {...register("first_name", {
              validate: (v) => validatePersonName(v, "tu nombre real"),
            })}
            className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 ${inputBorderClass(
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
            aria-invalid={Boolean(lastNameError)}
            {...register("last_name", {
              validate: (v) => validatePersonName(v, "tu apellido"),
            })}
            className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 ${inputBorderClass(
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
          aria-invalid={Boolean(whatsappError)}
          {...register("whatsapp", {
            validate: (v) => validateWhatsappField(v, true),
          })}
          className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 ${inputBorderClass(
            Boolean(whatsappError)
          )}`}
        />
        <FieldError message={whatsappError} />
      </div>

      {state.errors.form ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.errors.form}
        </div>
      ) : null}

      {state.saved ? (
        <div
          role="status"
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-[#0F766E]"
        >
          Tus datos personales fueron actualizados correctamente.
        </div>
      ) : null}

      <div className="pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Guardando..." : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
