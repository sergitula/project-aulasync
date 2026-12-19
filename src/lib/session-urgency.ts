import { timeToMinutes } from "@/lib/date-utils";

export type SessionUrgencyLevel = "urgent_today" | "today" | "upcoming";

export interface SessionUrgencyResult {
  level: SessionUrgencyLevel;
  badgeLabel: string | null;
  minutesUntilStart: number | null;
}

export function classifyUpcomingSessionUrgency(params: {
  slotDate: string;
  startTime: string;
  todayIso: string;
  nowTimeShort: string;
  status: "booked" | "confirmed";
}): SessionUrgencyResult {
  if (params.slotDate !== params.todayIso) {
    return {
      level: "upcoming",
      badgeLabel: null,
      minutesUntilStart: null,
    };
  }

  const startMins = timeToMinutes(params.startTime);
  const nowMins = timeToMinutes(params.nowTimeShort);
  const minutesUntilStart = startMins - nowMins;

  if (params.status !== "confirmed" || minutesUntilStart <= 120) {
    return {
      level: "urgent_today",
      badgeLabel:
        minutesUntilStart <= 120 && minutesUntilStart > 0
          ? "HOY · EN BREVE"
          : "HOY · URGENTE",
      minutesUntilStart,
    };
  }

  return {
    level: "today",
    badgeLabel: "HOY",
    minutesUntilStart,
  };
}
