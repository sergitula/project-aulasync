import { describe, expect, it } from "vitest";
import {
  validateEmailOptional,
  validateEmailRequired,
  validateIntegerRange,
  validateNonNegativeAmount,
  validatePersonName,
  validatePositiveAmount,
  validateShortText,
  validateTimeAfter,
  validateWhatsappField,
} from "@/lib/validations/forms";

describe("validadores de formularios — pruebas y contra-pruebas", () => {
  it("acepta nombres y apellidos válidos con acentos, guiones y espacios", () => {
    expect(validatePersonName("Sofía", "el nombre")).toBe(true);
    expect(validatePersonName("María José", "el nombre")).toBe(true);
    expect(validatePersonName("O'Connor-Pérez", "el apellido")).toBe(true);
  });

  it("contra-prueba: rechaza nombres vacíos, muy cortos o con números/símbolos", () => {
    expect(validatePersonName("", "el nombre")).not.toBe(true);
    expect(validatePersonName("A", "el nombre")).not.toBe(true);
    expect(validatePersonName("Lucas123", "el nombre")).not.toBe(true);
    expect(validatePersonName("Juan@mail", "el nombre")).not.toBe(true);
  });

  it("acepta teléfonos WhatsApp válidos y permite vacío cuando es opcional", () => {
    expect(validateWhatsappField("+54 9 383 404-3809", true)).toBe(true);
    expect(validateWhatsappField("3834043809", true)).toBe(true);
    expect(validateWhatsappField("", false)).toBe(true);
  });

  it("contra-prueba: rechaza teléfonos demasiado cortos, demasiado largos o vacíos cuando es obligatorio", () => {
    expect(validateWhatsappField("", true)).not.toBe(true);
    expect(validateWhatsappField("12345", true)).not.toBe(true);
    expect(validateWhatsappField("12345678901234567", true)).not.toBe(true);
    expect(validateWhatsappField("abc", false)).not.toBe(true);
  });

  it("valida correos electrónicos requeridos y opcionales con contra-pruebas", () => {
    expect(validateEmailOptional("")).toBe(true);
    expect(validateEmailOptional("franck3914@gmail.com")).toBe(true);
    expect(validateEmailRequired("alumno@test.com")).toBe(true);

    // Contra-pruebas
    expect(validateEmailRequired("")).not.toBe(true);
    expect(validateEmailOptional("correo-sin-arroba")).not.toBe(true);
    expect(validateEmailRequired("mal@dominio")).not.toBe(true);
    expect(validateEmailRequired("espacios @gmail.com")).not.toBe(true);
  });

  it("valida montos positivos y no negativos con contra-pruebas", () => {
    expect(validatePositiveAmount(10000)).toBe(true);
    expect(validatePositiveAmount("0.5")).toBe(true);
    expect(validateNonNegativeAmount(0)).toBe(true);
    expect(validateNonNegativeAmount("8500")).toBe(true);

    // Contra-pruebas
    expect(validatePositiveAmount(0)).not.toBe(true);
    expect(validatePositiveAmount(-500)).not.toBe(true);
    expect(validatePositiveAmount("abc")).not.toBe(true);
    expect(validateNonNegativeAmount(-1)).not.toBe(true);
    expect(validateNonNegativeAmount(Number.NaN)).not.toBe(true);
  });

  it("valida rangos de enteros, textos cortos y rangos horarios con contra-pruebas", () => {
    expect(validateIntegerRange(30, 5, 1440, "Antelación")).toBe(true);
    expect(validateShortText("Deuda noviembre", 3, 200, "Motivo")).toBe(true);
    expect(validateTimeAfter("11:00", "09:30")).toBe(true);

    // Contra-pruebas
    expect(validateIntegerRange(4, 5, 1440, "Antelación")).not.toBe(true);
    expect(validateIntegerRange(1500, 5, 1440, "Antelación")).not.toBe(true);
    expect(validateIntegerRange(12.5, 5, 1440, "Antelación")).not.toBe(true);
    expect(validateShortText("ab", 3, 200, "Motivo")).not.toBe(true);
    expect(validateTimeAfter("09:00", "09:00")).not.toBe(true);
    expect(validateTimeAfter("08:30", "09:00")).not.toBe(true);
  });
});
