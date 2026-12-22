"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { LuArrowRight } from "react-icons/lu";
import { CountBadge } from "@/components/count-badge";
import {
  formatDurationMinutes,
  formatIsoDateLong,
  formatTimeShort,
} from "@/lib/date-utils";
import { pluralize } from "@/lib/format-utils";
import { classifyUpcomingSessionUrgency } from "@/lib/session-urgency";
import { UpcomingSessionNotifyButton } from "./upcoming-session-notify-button";

export interface UpcomingSessionItem {
  sessionGroupId: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  totalMinutes: number;
  status: "booked" | "confirmed";
  confirmationSentAt: string | null;
  hasStudentEmail: boolean;
  modality: "presencial" | "virtual";
  studentName: string;
  subjectLabel: string;
}

export function UpcomingSessionsPanel({
  sessions,
  todayIso,
  nowTimeShort,
  hasAlerts,
}: {
  sessions: UpcomingSessionItem[];
  todayIso: string;
  nowTimeShort: string;
  hasAlerts: boolean;
}) {
  const [filter, setFilter] = useState<"today" | "all">("today");

  const todayCount = useMemo(
    () => sessions.filter((s) => s.slotDate === todayIso).length,
    [sessions, todayIso]
  );

  const visibleSessions = useMemo(() => {
    const base =
      filter === "today"
        ? sessions.filter((s) => s.slotDate === todayIso)
        : sessions;
    return base.slice(0, 8);
  }, [sessions, filter, todayIso]);

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 ${
        hasAlerts ? "lg:col-span-7" : "lg:col-span-12"
      }`}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
        <div className="flex items-start justify-between gap-2 sm:block">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Próximas clases
            </h2>
            <p className="text-xs text-slate-500">
              {filter === "today"
                ? "Sesiones activas de hoy ordenadas por horario."
                : "Todas tus próximas sesiones activas ordenadas por horario."}
            </p>
          </div>
          <Link
            href="/admin/horarios"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline sm:hidden dark:text-[#6EE7B7]"
          >
            Agenda
            <LuArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="grid w-full grid-cols-2 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => setFilter("today")}
              className={
                filter === "today"
                  ? "inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1E3A8A] px-2.5 py-1.5 font-semibold text-white sm:py-1"
                  : "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium text-slate-600 hover:text-slate-900 sm:py-1"
              }
            >
              <span>Solo hoy</span>
              <CountBadge count={todayCount} active={filter === "today"} />
            </button>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={
                filter === "all"
                  ? "inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1E3A8A] px-2.5 py-1.5 font-semibold text-white sm:py-1"
                  : "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium text-slate-600 hover:text-slate-900 sm:py-1"
              }
            >
              <span>Todas</span>
              <CountBadge count={sessions.length} active={filter === "all"} />
            </button>
          </div>

          <Link
            href="/admin/horarios"
            className="hidden items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline sm:inline-flex dark:text-[#6EE7B7]"
          >
            Ver agenda
            <LuArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {visibleSessions.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
          {filter === "today" && sessions.length > 0 ? (
            <div className="space-y-2">
              <p>No tenés clases pendientes para hoy.</p>
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="text-xs font-semibold text-emerald-700 hover:underline dark:text-[#6EE7B7]"
              >
                Ver {sessions.length === 1 ? "la" : "las"}{" "}
                {pluralize(sessions.length, "clase", "clases")} de próximos días
                →
              </button>
            </div>
          ) : (
            <p>No hay próximas clases reservadas por el momento.</p>
          )}
        </div>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {visibleSessions.map((session) => {
            const urgency = classifyUpcomingSessionUrgency({
              slotDate: session.slotDate,
              startTime: session.startTime,
              todayIso,
              nowTimeShort,
              status: session.status,
            });

            const borderStyle =
              urgency.level === "urgent_today"
                ? "border-l-4 border-l-red-500 border-red-200/70 bg-red-50/40 dark:border-red-500/35 dark:bg-red-950/20"
                : urgency.level === "today"
                  ? "border-l-4 border-l-amber-500 border-amber-200/70 bg-amber-50/35 dark:border-amber-500/35 dark:bg-amber-950/15"
                  : "border-l-4 border-l-sky-500/50 border-slate-200 bg-slate-50/40";

            return (
              <li
                key={session.sessionGroupId}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-3 ${borderStyle}`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {session.studentName}{" "}
                      <span className="font-normal text-slate-500">
                        · {session.subjectLabel}
                      </span>
                    </p>
                    {urgency.level === "urgent_today" && urgency.badgeLabel ? (
                      <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-red-700 dark:text-red-300">
                        {urgency.badgeLabel}
                      </span>
                    ) : urgency.level === "today" ? (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-800 dark:text-amber-300">
                        HOY
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span className="capitalize">
                      {session.slotDate === todayIso
                        ? "Hoy"
                        : formatIsoDateLong(session.slotDate)}
                    </span>
                    <span>·</span>
                    <span className="font-mono font-medium text-slate-700">
                      {formatTimeShort(session.startTime)}–
                      {formatTimeShort(session.endTime)}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                      {formatDurationMinutes(session.totalMinutes)}
                    </span>
                    <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                      {session.modality === "virtual"
                        ? "Virtual"
                        : "Presencial"}
                    </span>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between pt-1 sm:w-auto sm:pt-0">
                  <UpcomingSessionNotifyButton
                    sessionGroupId={session.sessionGroupId}
                    status={session.status}
                    confirmationSentAt={session.confirmationSentAt}
                    hasEmail={session.hasStudentEmail}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
