export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü'\-\s]+$/;

export function validatePersonName(
  value: string,
  fieldLabel: string
): true | string {
  const clean = value.trim();
  if (clean.length < 2) {
    return `Ingresá ${fieldLabel} (mínimo 2 caracteres).`;
  }
  if (clean.length > 60) {
    return `${fieldLabel} no puede superar los 60 caracteres.`;
  }
  if (!NAME_REGEX.test(clean)) {
    return `${fieldLabel} solo puede contener letras y espacios.`;
  }
  return true;
}

export function validateWhatsappField(
  value: string,
  required = true
): true | string {
  const clean = value.trim();
  if (!clean) {
    return required ? "Ingresá un número de WhatsApp." : true;
  }
  const digits = clean.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) {
    return "Ingresá un número de WhatsApp válido (entre 8 y 15 dígitos).";
  }
  return true;
}

export function validateEmailOptional(value: string): true | string {
  const clean = value.trim();
  if (!clean) return true;
  return EMAIL_REGEX.test(clean)
    ? true
    : "Ingresá un correo electrónico con formato válido (ej. nombre@gmail.com).";
}

export function validateEmailRequired(value: string): true | string {
  const clean = value.trim();
  if (!clean) return "Ingresá un correo electrónico.";
  return EMAIL_REGEX.test(clean)
    ? true
    : "Ingresá un correo electrónico con formato válido.";
}

export function validatePositiveAmount(
  value: number | string,
  fieldLabel = "El monto"
): true | string {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return `${fieldLabel} debe ser un número mayor a 0.`;
  }
  return true;
}

export function validateNonNegativeAmount(
  value: number | string,
  fieldLabel = "El precio"
): true | string {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) {
    return `${fieldLabel} debe ser un número mayor o igual a 0.`;
  }
  return true;
}

export function validateIntegerRange(
  value: number | string,
  min: number,
  max: number,
  fieldLabel: string
): true | string {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < min || num > max) {
    return `${fieldLabel} debe ser un entero entre ${min} y ${max}.`;
  }
  return true;
}

export function validateShortText(
  value: string,
  minLen: number,
  maxLen: number,
  fieldLabel: string
): true | string {
  const clean = value.trim();
  if (clean.length < minLen) {
    return `${fieldLabel} debe tener al menos ${minLen} caracteres.`;
  }
  if (clean.length > maxLen) {
    return `${fieldLabel} no puede superar los ${maxLen} caracteres.`;
  }
  return true;
}

export function validateTimeAfter(
  endTime: string,
  startTime: string
): true | string {
  if (!endTime || !startTime) return "Completá la hora de inicio y fin.";
  if (endTime <= startTime) {
    return "La hora de fin debe ser posterior a la hora de inicio.";
  }
  return true;
}

export function inputBorderClass(hasError: boolean): string {
  return hasError
    ? "border-red-500 focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500"
    : "border-slate-300 focus:border-[#1E3A8A] focus:outline-none";
}
