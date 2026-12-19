import { describe, expect, it } from "vitest";
import { classifyUpcomingSessionUrgency } from "@/lib/session-urgency";

describe("classifyUpcomingSessionUrgency — pruebas y contra-pruebas", () => {
  it("marca HOY · EN BREVE si falta menos de 2 horas aunque ya esté confirmada", () => {
    const res = classifyUpcomingSessionUrgency({
      slotDate: "2026-12-19",
      startTime: "10:00:00",
      todayIso: "2026-12-19",
      nowTimeShort: "08:30",
      status: "confirmed",
    });

    expect(res.level).toBe("urgent_today");
    expect(res.badgeLabel).toBe("HOY · EN BREVE");
    expect(res.minutesUntilStart).toBe(90);
  });

  it("marca HOY · URGENTE si es hoy y sigue sin confirmar aunque falten más de 2 horas", () => {
    const res = classifyUpcomingSessionUrgency({
      slotDate: "2026-12-19",
      startTime: "18:00:00",
      todayIso: "2026-12-19",
      nowTimeShort: "09:00",
      status: "booked",
    });

    expect(res.level).toBe("urgent_today");
    expect(res.badgeLabel).toBe("HOY · URGENTE");
  });

  it("marca HOY (ámbar) si es hoy, ya está confirmada y faltan más de 2 horas", () => {
    const res = classifyUpcomingSessionUrgency({
      slotDate: "2026-12-19",
      startTime: "18:00:00",
      todayIso: "2026-12-19",
      nowTimeShort: "09:00",
      status: "confirmed",
    });

    expect(res.level).toBe("today");
    expect(res.badgeLabel).toBe("HOY");
  });

  it("contra-prueba: nunca marca urgente una clase de mañana o días posteriores", () => {
    const res = classifyUpcomingSessionUrgency({
      slotDate: "2026-12-20",
      startTime: "08:00:00",
      todayIso: "2026-12-19",
      nowTimeShort: "23:30",
      status: "booked",
    });

    expect(res.level).toBe("upcoming");
    expect(res.badgeLabel).toBeNull();
  });
});
