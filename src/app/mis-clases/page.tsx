import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { requireCompletedProfile } from "@/lib/auth/session";
import { resolveEffectiveStudentContext } from "@/lib/auth/linked-students";
import {
  formatDurationMinutes,
  formatIsoDateLong,
  formatTimeShort,
  timeToMinutes,
} from "@/lib/date-utils";
import { AppNavbar } from "@/components/app-navbar";
import { LinkedStudentBanner } from "@/components/linked-student-banner";
import { PageLoadingState } from "@/components/page-loading-state";
import { CancelSessionButton } from "./cancel-session-button";

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  booked: {
    label: "Reservada",
    className: "bg-blue-50 text-[#1E3A8A]",
  },
  confirmed: {
    label: "Asistencia confirmada",
    className: "bg-teal-50 text-[#0F766E]",
  },
  cancelled_by_student: {
    label: "Cancelada por vos",
    className: "bg-slate-100 text-slate-600",
  },
  cancelled_by_admin: {
    label: "Suspendida por docente",
    className: "bg-red-50 text-red-700",
  },
  taught: {
    label: "Dictada",
    className: "bg-teal-50 text-[#0F766E]",
  },
  not_taught: {
    label: "No dictada",
    className: "bg-amber-50 text-amber-800",
  },
};

interface RawStudentBooking {
  id: string;
  session_group_id: string;
  status: string;
  modality: string;
  group_code: string | null;
  topic: string | null;
  slot: {
    slot_date: string;
    start_time: string;
    end_time: string;
    shift: "morning" | "afternoon";
  } | null;
  subject: {
    name: string;
  } | null;
}

interface GroupedSession {
  sessionGroupId: string;
  status: string;
  modality: "presencial" | "virtual";
  slotDate: string | null;
  startTime: string | null;
  endTime: string | null;
  durationMinutes: number;
  subjectName: string;
  groupCode: string | null;
  topic: string | null;
}

function groupBookingsIntoSessions(items: RawStudentBooking[]): GroupedSession[] {
  const map = new Map<string, RawStudentBooking[]>();
  for (const item of items) {
    const key = `${item.session_group_id}::${item.status}`;
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }

  const sessions: GroupedSession[] = [];
  for (const group of map.values()) {
    const sorted = [...group].sort((a, b) =>
      (a.slot?.start_time ?? "").localeCompare(b.slot?.start_time ?? "")
    );
    const first = sorted[0];
    const last = sorted[sorted.length - 1];
    const startTime = first.slot?.start_time ?? null;
    const endTime = last.slot?.end_time ?? null;
    const durationMinutes =
      startTime && endTime
        ? timeToMinutes(endTime) - timeToMinutes(startTime)
        : 0;

    const uniqueSubjects = Array.from(
      new Set(
        sorted
          .map((item) => item.subject?.name)
          .filter((name): name is string => Boolean(name))
      )
    );

    sessions.push({
      sessionGroupId: first.session_group_id,
      status: first.status,
      modality: first.modality === "virtual" ? "virtual" : "presencial",
      slotDate: first.slot?.slot_date ?? null,
      startTime,
      endTime,
      durationMinutes,
      subjectName:
        uniqueSubjects.length > 0 ? uniqueSubjects.join(", ") : "Materia",
      groupCode: first.group_code,
      topic: first.topic,
    });
  }

  return sessions.sort((a, b) => {
    const dateCmp = (a.slotDate ?? "").localeCompare(b.slotDate ?? "");
    if (dateCmp !== 0) return dateCmp;
    return (a.startTime ?? "").localeCompare(b.startTime ?? "");
  });
}

async function MyClassesContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{ hijo?: string }>;
}) {
  await connection();
  const [{ supabase, profile }, searchParams] = await Promise.all([
    requireCompletedProfile(),
    searchParamsPromise,
  ]);

  const studentCtx = await resolveEffectiveStudentContext(
    supabase,
    profile,
    searchParams?.hijo
  );

  const { data } = await supabase
    .from("bookings")
    .select(
      `
      id,
      session_group_id,
      status,
      modality,
      group_code,
      topic,
      slot:schedule_slots!bookings_slot_id_fkey (
        slot_date,
        start_time,
        end_time,
        shift
      ),
      subject:subjects!bookings_subject_id_fkey (
        name
      )
    `
    )
    .eq("student_id", studentCtx.targetStudent.id)
    .order("created_at", { ascending: false });

  const sessions = groupBookingsIntoSessions(
    (data ?? []) as unknown as RawStudentBooking[]
  );
  const upcoming = sessions.filter(
    (s) => s.status === "booked" || s.status === "confirmed"
  );
  const history = sessions
    .filter((s) => s.status !== "booked" && s.status !== "confirmed")
    .reverse();

  return (
    <>
      <AppNavbar
        role={profile.role === "admin" ? "admin" : "student"}
        profileCompleted
        activePath="/mis-clases"
      />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        {studentCtx.isParentMode ? (
          <LinkedStudentBanner
            basePath="/mis-clases"
            linkedStudents={studentCtx.linkedStudents}
            activeStudentId={studentCtx.targetStudent.id}
            activeStudentName={studentCtx.targetStudent.name}
          />
        ) : null}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Mis clases
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Consultá tus sesiones reservadas o cancelá una asistencia para
              liberar los horarios al instante.
            </p>
          </div>
          <Link
            href="/horarios"
            className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172554]"
          >
            Reservar nuevo turno
          </Link>
        </div>

        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Próximas clases ({upcoming.length})
            </h2>

            {upcoming.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center text-sm text-slate-500">
                No tenés clases activas por ahora.{" "}
                <Link
                  href="/horarios"
                  className="font-medium text-[#1E3A8A] hover:underline"
                >
                  Ver horarios disponibles
                </Link>
              </div>
            ) : (
              <div className="grid gap-3">
                {upcoming.map((session) => {
                  const statusInfo = STATUS_LABELS[session.status] ?? {
                    label: session.status,
                    className: "bg-slate-100 text-slate-700",
                  };
                  return (
                    <div
                      key={`${session.sessionGroupId}-${session.status}`}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold capitalize text-slate-900">
                            {session.slotDate
                              ? formatIsoDateLong(session.slotDate)
                              : "Fecha"}
                          </span>
                          {session.startTime && session.endTime ? (
                            <span className="font-mono text-sm text-slate-700">
                              {formatTimeShort(session.startTime)} –{" "}
                              {formatTimeShort(session.endTime)}
                            </span>
                          ) : null}
                          {session.durationMinutes > 0 ? (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                              {formatDurationMinutes(session.durationMinutes)}
                            </span>
                          ) : null}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#1E3A8A]">
                            {session.modality === "virtual"
                              ? "Virtual"
                              : "Presencial"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {session.subjectName}
                          {session.groupCode
                            ? ` · Grupo: ${session.groupCode}`
                            : ""}
                          {session.topic ? ` · Tema: ${session.topic}` : ""}
                        </p>
                      </div>

                      <CancelSessionButton
                        sessionGroupId={session.sessionGroupId}
                        summary={`${session.subjectName} (${
                          session.slotDate
                            ? formatIsoDateLong(session.slotDate)
                            : "Fecha"
                        }${
                          session.startTime && session.endTime
                            ? ` · ${formatTimeShort(session.startTime)}–${formatTimeShort(session.endTime)}`
                            : ""
                        })`}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {history.length > 0 ? (
            <section className="space-y-3">
              <h2 className="text-base font-semibold text-slate-900">
                Historial ({history.length})
              </h2>
              <div className="grid gap-3">
                {history.map((session) => {
                  const statusInfo = STATUS_LABELS[session.status] ?? {
                    label: session.status,
                    className: "bg-slate-100 text-slate-700",
                  };
                  return (
                    <div
                      key={`${session.sessionGroupId}-${session.status}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/80 p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium capitalize text-slate-800">
                            {session.slotDate
                              ? formatIsoDateLong(session.slotDate)
                              : "Fecha"}
                          </span>
                          {session.startTime && session.endTime ? (
                            <span className="font-mono text-xs text-slate-600">
                              {formatTimeShort(session.startTime)} –{" "}
                              {formatTimeShort(session.endTime)}
                            </span>
                          ) : null}
                          {session.durationMinutes > 0 ? (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                              {formatDurationMinutes(session.durationMinutes)}
                            </span>
                          ) : null}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.className}`}
                          >
                            {statusInfo.label}
                          </span>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#1E3A8A]">
                            {session.modality === "virtual"
                              ? "Virtual"
                              : "Presencial"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {session.subjectName}
                          {session.topic ? ` · Tema: ${session.topic}` : ""}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </main>
    </>
  );
}

export default function MyClassesPage({
  searchParams,
}: {
  searchParams: Promise<{ hijo?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="classes"
          title="Cargando tus clases..."
          subtitle="Buscando tus reservas y confirmaciones"
        />
      }
    >
      <MyClassesContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
