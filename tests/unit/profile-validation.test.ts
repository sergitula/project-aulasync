import { describe, expect, it } from "vitest";
import { validateProfileInput } from "@/lib/validations/profile";

describe("validateProfileInput", () => {
  it("normaliza y valida datos correctos con acentos y prefijo internacional", () => {
    const res = validateProfileInput({
      first_name: "  María   José  ",
      last_name: "  O'Connor  ",
      whatsapp: " +54 9 383 404-3809 ",
    });

    expect(res.valid).toBe(true);
    expect(res.errors).toEqual({});
    expect(res.values).toEqual({
      first_name: "María José",
      last_name: "O'Connor",
      whatsapp: "+5493834043809",
    });
  });

  it("rechaza campos vacíos con mensajes en español", () => {
    const res = validateProfileInput({
      first_name: "   ",
      last_name: "",
      whatsapp: "",
    });

    expect(res.valid).toBe(false);
    expect(res.errors.first_name).toContain("nombre");
    expect(res.errors.last_name).toContain("apellido");
    expect(res.errors.whatsapp).toContain("WhatsApp");
  });

  it("rechaza números en nombre o apellido y teléfonos con pocos dígitos", () => {
    const res = validateProfileInput({
      first_name: "Lucas123",
      last_name: "A",
      whatsapp: "12345",
    });

    expect(res.valid).toBe(false);
    expect(res.errors.first_name).toBeDefined();
    expect(res.errors.last_name).toBeDefined();
    expect(res.errors.whatsapp).toContain("8 y 15");
  });

  it("rechaza letras dentro del campo WhatsApp", () => {
    const res = validateProfileInput({
      first_name: "Franco",
      last_name: "Tula",
      whatsapp: "3834abc809",
    });

    expect(res.valid).toBe(false);
    expect(res.errors.whatsapp).toBeDefined();
  });
});
