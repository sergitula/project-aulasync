/**
 * Utilidades puras de formato y pluralización en español rioplatense (es-AR).
 */

export function pluralize(
  count: number,
  singular: string,
  plural?: string
): string {
  const abs = Math.abs(count);
  const word = abs === 1 ? singular : (plural ?? `${singular}s`);
  return `${count} ${word}`;
}

/**
 * Formatea una fecha ISO (YYYY-MM-DD) a formato legible DD/MM/YYYY.
 */
export function formatIsoDateShort(isoDate: string): string {
  const parts = isoDate.trim().split("-");
  if (parts.length !== 3) return isoDate;
  const [y, m, d] = parts;
  if (!y || !m || !d) return isoDate;
  return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}`;
}

/**
 * Formatea un timestamp ISO en formato 24h sin segundos: "21/12/2026 · 11:13".
 */
export function formatDateTime24h(
  isoTimestamp: string,
  timeZone?: string
): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;

  const opts: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  };

  const parts = new Intl.DateTimeFormat("es-AR", opts).formatToParts(dt);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.day}/${map.month}/${map.year} · ${map.hour}:${map.minute}`;
}

/**
 * Formatea un timestamp ISO completo con segundos en formato 24h (ideal para tooltips).
 */
export function formatDateTimeFull24h(
  isoTimestamp: string,
  timeZone?: string
): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;

  const opts: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  };

  const parts = new Intl.DateTimeFormat("es-AR", opts).formatToParts(dt);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}:${map.second}`;
}

/**
 * Formatea teléfonos argentinos para lectura limpia (ej. "+54 9 383 451-8991" o "383 451-8991").
 */
export function formatArPhone(raw: string | null | undefined): string {
  if (!raw) return "";
  const cleaned = raw.trim();
  const digits = cleaned.replace(/\D/g, "");
  if (digits.length < 7) return cleaned;

  // +54 9 + 10 dígitos (ej. 5493834518991 -> +54 9 383 451-8991)
  if (digits.startsWith("549") && digits.length === 13) {
    const area = digits.slice(3, 6);
    const first = digits.slice(6, 9);
    const last = digits.slice(9, 13);
    return `+54 9 ${area} ${first}-${last}`;
  }

  // +54 + 10 dígitos sin 9 (ej. 543834518991 -> +54 383 451-8991)
  if (digits.startsWith("54") && digits.length === 12) {
    const area = digits.slice(2, 5);
    const first = digits.slice(5, 8);
    const last = digits.slice(8, 12);
    return `+54 ${area} ${first}-${last}`;
  }

  // 10 dígitos locales (ej. 3834518991 -> 383 451-8991)
  if (digits.length === 10) {
    if (digits.startsWith("11")) {
      return `11 ${digits.slice(2, 6)}-${digits.slice(6, 10)}`;
    }
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
  }

  // 11 dígitos con 0 inicial (ej. 03834518991 -> 383 451-8991)
  if (digits.length === 11 && digits.startsWith("0")) {
    return formatArPhone(digits.slice(1));
  }

  return cleaned;
}

/**
 * Construye enlace directo wa.me seguro a partir de un teléfono si tiene al menos 8 dígitos.
 */
export function buildWhatsAppHref(
  rawPhone: string | null | undefined,
  message?: string
): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.length < 8) return null;
  if (digits.length === 10) {
    digits = `549${digits}`;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = `549${digits.slice(1)}`;
  }
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
