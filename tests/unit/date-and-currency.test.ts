import { describe, expect, it } from "vitest";
import {
  addDaysIso,
  formatDurationMinutes,
  formatTimeShort,
  getDayOfWeekFromIso,
  minutesToPgTime,
  timeToMinutes,
} from "@/lib/date-utils";
import { formatCurrency } from "@/lib/format-currency";

describe("date-utils", () => {
  it("suma y resta días ISO respetando cambios de mes y año", () => {
    expect(addDaysIso("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDaysIso("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("obtiene correctamente el día de la semana (0=Domingo .. 6=Sábado)", () => {
    // 2026-12-14 es lunes (1)
    expect(getDayOfWeekFromIso("2026-12-14")).toBe(1);
    // 2026-12-13 es domingo (0)
    expect(getDayOfWeekFromIso("2026-12-13")).toBe(0);
  });

  it("convierte tiempos PostgreSQL a minutos y viceversa", () => {
    expect(formatTimeShort("09:30:00")).toBe("09:30");
    expect(timeToMinutes("09:30:00")).toBe(570);
    expect(minutesToPgTime(570)).toBe("09:30:00");
    expect(minutesToPgTime(1110)).toBe("18:30:00");
  });

  it("formatea duraciones en español de forma legible", () => {
    expect(formatDurationMinutes(30)).toBe("30 min");
    expect(formatDurationMinutes(60)).toBe("1 hora");
    expect(formatDurationMinutes(90)).toBe("1 h 30 min");
    expect(formatDurationMinutes(120)).toBe("2 horas");
  });
});

describe("formatCurrency", () => {
  it("formatea montos en ARS sin decimales cuando son enteros", () => {
    const formatted = formatCurrency(15000, "ARS");
    expect(formatted).toContain("15.000");
  });

  it("usa fallback limpio ante códigos de moneda inválidos", () => {
    const formatted = formatCurrency(2500, "INVALID_CURR");
    expect(formatted).toContain("INVALID_CURR");
    expect(formatted).toContain("2.500");
  });
});
