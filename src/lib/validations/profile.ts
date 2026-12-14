export interface ProfileFormErrors {
  first_name?: string;
  last_name?: string;
  whatsapp?: string;
  form?: string;
}

export interface ProfileFormValues {
  first_name: string;
  last_name: string;
  whatsapp: string;
}

export interface ProfileValidationResult {
  valid: boolean;
  errors: ProfileFormErrors;
  values: ProfileFormValues;
}

const NAME_PATTERN = /^[\p{L}\p{M}'\-\s]+$/u;
const WHATSAPP_ALLOWED_CHARS = /^\+?[\d\s\-()]+$/;

export function validateProfileInput(input: {
  first_name: string;
  last_name: string;
  whatsapp: string;
}): ProfileValidationResult {
  const first_name = input.first_name.trim().replace(/\s+/g, " ");
  const last_name = input.last_name.trim().replace(/\s+/g, " ");
  const whatsappRaw = input.whatsapp.trim().replace(/\s+/g, " ");
  const digitsOnly = whatsappRaw.replace(/\D/g, "");

  const errors: ProfileFormErrors = {};

  if (!first_name) {
    errors.first_name = "Ingresá tu nombre real.";
  } else if (first_name.length < 2 || first_name.length > 80) {
    errors.first_name = "El nombre debe tener entre 2 y 80 caracteres.";
  } else if (!NAME_PATTERN.test(first_name)) {
    errors.first_name = "El nombre solo puede contener letras y espacios.";
  }

  if (!last_name) {
    errors.last_name = "Ingresá tu apellido.";
  } else if (last_name.length < 2 || last_name.length > 80) {
    errors.last_name = "El apellido debe tener entre 2 y 80 caracteres.";
  } else if (!NAME_PATTERN.test(last_name)) {
    errors.last_name = "El apellido solo puede contener letras y espacios.";
  }

  if (!whatsappRaw) {
    errors.whatsapp = "Ingresá tu número de WhatsApp.";
  } else if (!WHATSAPP_ALLOWED_CHARS.test(whatsappRaw)) {
    errors.whatsapp =
      "Usá solo números y opcionalmente +, espacios o guiones (ej. +54 9 11 1234-5678).";
  } else if (digitsOnly.length < 8 || digitsOnly.length > 15) {
    errors.whatsapp = "El número de WhatsApp debe tener entre 8 y 15 dígitos.";
  }

  const normalizedWhatsapp = whatsappRaw.startsWith("+")
    ? `+${digitsOnly}`
    : digitsOnly;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      first_name,
      last_name,
      whatsapp: normalizedWhatsapp,
    },
  };
}
