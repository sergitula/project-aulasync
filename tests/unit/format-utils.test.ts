import { describe, expect, it } from "vitest";
import {
  buildWhatsAppHref,
  formatArPhone,
  formatDateTime24h,
  formatIsoDateShort,
  pluralize,
} from "@/lib/format-utils";
import { formatCurrency } from "@/lib/format-currency";

describe("format-utils", () => {
  it("pluraliza correctamente en español sin (s)", () => {
    expect(pluralize(0, "sesión", "sesiones")).toBe("0 sesiones");
    expect(pluralize(1, "sesión", "sesiones")).toBe("1 sesión");
    expect(pluralize(4, "materia", "materias")).toBe("4 materias");
    expect(pluralize(1, "habilitado", "habilitados")).toBe("1 habilitado");
  });

  it("formatea fechas ISO a DD/MM/YYYY", () => {
    expect(formatIsoDateShort("2026-12-22")).toBe("22/12/2026");
  });

  it("formatea timestamps en formato 24h sin segundos ni a. m. / p. m.", () => {
    const out = formatDateTime24h(
      "2026-12-21T14:13:45.000Z",
      "America/Argentina/Buenos_Aires"
    );
    expect(out).toBe("21/12/2026 · 11:13");
    expect(out).not.toMatch(/a\.\s?m\.|p\.\s?m\./i);
  });

  it("formatea teléfonos argentinos legibles y genera enlaces wa.me", () => {
    expect(formatArPhone("3834518991")).toBe("383 451-8991");
    expect(formatArPhone("+54 9 383 4043809")).toBe("+54 9 383 404-3809");
    expect(buildWhatsAppHref("3834518991")).toBe("https://wa.me/5493834518991");
    expect(buildWhatsAppHref("123")).toBeNull();
  });

  it("formatea ARS compacto sin espacio extra tras $", () => {
    expect(formatCurrency(8000, "ARS")).toBe("$8.000");
    expect(formatCurrency(66000, "ARS")).toBe("$66.000");
  });
});
