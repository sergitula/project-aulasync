"use client";

import {
  Fragment,
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import Link from "next/link";
import {
  LuCheck,
  LuChevronLeft,
  LuChevronRight,
  LuInfo,
  LuMessageCircle,
  LuMonitor,
  LuCalendarOff,
  LuUser,
} from "react-icons/lu";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { ToggleChip } from "@/components/toggle-chip";
import { buildWhatsAppHref } from "@/lib/format-utils";
import type { Database } from "@/types/database.types";
import { useActionToast } from "@/lib/use-action-toast";
import {
  formatDurationMinutes,
  formatIsoDateLong,
  formatTimeShort,
  timeToMinutes,
} from "@/lib/date-utils";
import { bookSlotAction, type BookSlotActionState } from "./actions";
import { cancelOwnBookingSessionAction } from "@/app/mis-clases/actions";

export type PublicAvailabilitySlot =
  Database["public"]["Functions"]["get_public_schedule_availability"]["Returns"][number];

type SubjectOption = {
  id: string;
  name: string;
};

export interface MyBookingInfo {
  slot_id: string;
  session_group_id: string;
  modality: "presencial" | "virtual";
  topic: string | null;
  group_code: string | null;
  subject_name: string | null;
}

interface StudentDisplayCols {
  subject: boolean;
  modality: boolean;
  topicGroup: boolean;
}

const DEFAULT_STUDENT_COLS: StudentDisplayCols = {
  subject: true,
  modality: true,
  topicGroup: false,
};
const STUDENT_COLS_KEY = "aulasync.studentTableCols";
const STUDENT_COLS_EVENT = "aulasync:student-cols-change";
const DEFAULT_STUDENT_COLS_JSON = JSON.stringify(DEFAULT_STUDENT_COLS);

function subscribeStudentCols(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(STUDENT_COLS_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(STUDENT_COLS_EVENT, cb);
  };
}

function getStudentColsSnapshot(): string {
  try {
    return (
      window.localStorage.getItem(STUDENT_COLS_KEY) ?? DEFAULT_STUDENT_COLS_JSON
    );
  } catch {
    return DEFAULT_STUDENT_COLS_JSON;
  }
}

function getStudentColsServerSnapshot(): string {
  return DEFAULT_STUDENT_COLS_JSON;
}

interface ScheduleGridClientProps {
  slots: PublicAvailabilitySlot[];
  subjects: SubjectOption[];
  isAuthenticated: boolean;
  isAdmin?: boolean;
  profileCompleted: boolean;
  canBook: boolean;
  targetStudentId?: string;
  myBookings: MyBookingInfo[];
  studentBookingEnabled?: boolean;
  recessEnabled?: boolean;
  recessReturnDate?: string | null;
  recessMessage?: string | null;
  teacherName?: string;
  teacherWhatsapp?: string | null;
}

function formatShortHeaderDate(isoDate: string): {
  weekday: string;
  dayMonth: string;
} {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const weekday = new Intl.DateTimeFormat("es-AR", {
    weekday: "short",
    timeZone: "UTC",
  }).format(dt);
  const dayMonth = new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
  }).format(dt);
  return { weekday, dayMonth };
}

function isSlotBookableNormally(
  slot: PublicAvailabilitySlot,
  mySlotSet: Set<string>
) {
  if (slot.is_blocked || mySlotSet.has(slot.slot_id)) return false;
  if (slot.active_bookings_count === 0) return true;
  if (
    slot.effective_capacity_mode === "mixed" &&
    slot.active_bookings_count < slot.effective_max_capacity
  ) {
    return true;
  }
  return false;
}

function computeStudentDurationOptions(
  startSlot: PublicAvailabilitySlot,
  daySlots: PublicAvailabilitySlot[],
  mySlotSet: Set<string>,
  isJoiningGroup: boolean
) {
  const startIdx = daySlots.findIndex((s) => s.slot_id === startSlot.slot_id);
  if (startIdx === -1) return [];

  const options: {
    slots: PublicAvailabilitySlot[];
    slotIds: string[];
    label: string;
  }[] = [];
  const collected: PublicAvailabilitySlot[] = [];

  for (let i = startIdx; i < daySlots.length && collected.length < 8; i++) {
    const candidate = daySlots[i];
    if (
      collected.length > 0 &&
      candidate.start_time !== collected[collected.length - 1].end_time
    ) {
      break;
    }

    if (isJoiningGroup) {
      const sameGroup =
        !candidate.is_blocked &&
        !mySlotSet.has(candidate.slot_id) &&
        candidate.strict_subject_id === startSlot.strict_subject_id &&
        candidate.strict_group_code?.toLowerCase() ===
          startSlot.strict_group_code?.toLowerCase() &&
        (candidate.strict_topic ?? "").toLowerCase() ===
          (startSlot.strict_topic ?? "").toLowerCase();
      if (!sameGroup) break;
    } else if (!isSlotBookableNormally(candidate, mySlotSet)) {
      break;
    }

    collected.push(candidate);
    const totalMin =
      timeToMinutes(candidate.end_time) - timeToMinutes(startSlot.start_time);
    options.push({
      slots: [...collected],
      slotIds: collected.map((c) => c.slot_id),
      label: `${formatDurationMinutes(totalMin)} (${formatTimeShort(startSlot.start_time)} – ${formatTimeShort(candidate.end_time)})`,
    });
  }

  return options;
}

function SlotBookingForm({
  slot,
  daySlots,
  mySlotSet,
  subjects,
  isJoiningGroup,
  targetStudentId,
  onClose,
}: {
  slot: PublicAvailabilitySlot;
  daySlots: PublicAvailabilitySlot[];
  mySlotSet: Set<string>;
  subjects: SubjectOption[];
  isJoiningGroup: boolean;
  targetStudentId?: string;
  onClose: () => void;
}) {
  const [state, formAction, isPending] = useActionState<
    BookSlotActionState,
    FormData
  >(bookSlotAction, {});

  useActionToast(state, {
    successTitle: "Clase reservada",
    errorTitle: "No se pudo reservar",
  });

  const durationOptions = useMemo(
    () =>
      computeStudentDurationOptions(slot, daySlots, mySlotSet, isJoiningGroup),
    [slot, daySlots, mySlotSet, isJoiningGroup]
  );

  const defaultIndex = isJoiningGroup
    ? Math.max(0, durationOptions.length - 1)
    : durationOptions.length >= 2
      ? 1
      : 0;

  const [selectedOptIdx, setSelectedOptIdx] = useState(defaultIndex);
  const [mainSubjectId, setMainSubjectId] = useState(subjects[0]?.id ?? "");
  const [splitSubjects, setSplitSubjects] = useState(false);
  const [perBlockSubjects, setPerBlockSubjects] = useState<
    Record<string, string>
  >({});
  const [modality, setModality] = useState<"presencial" | "virtual">(
    "presencial"
  );

  const currentOption = durationOptions[selectedOptIdx] ?? durationOptions[0];
  const currentSlots = currentOption?.slots ?? [slot];

  const computedSubjectIds = isJoiningGroup
    ? currentSlots.map(() => slot.strict_subject_id ?? "")
    : splitSubjects && currentSlots.length >= 2
      ? currentSlots.map((s) => perBlockSubjects[s.slot_id] ?? mainSubjectId)
      : currentSlots.map(() => mainSubjectId);

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
    >
      <input
        type="hidden"
        name="slot_ids"
        value={currentSlots.map((s) => s.slot_id).join(",")}
      />
      <input
        type="hidden"
        name="subject_ids"
        value={computedSubjectIds.join(",")}
      />
      <input type="hidden" name="modality" value={modality} />
      {targetStudentId ? (
        <input type="hidden" name="target_student_id" value={targetStudentId} />
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-700">
          Modalidad de clase:
        </span>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            onClick={() => setModality("presencial")}
            className={
              modality === "presencial"
                ? "inline-flex items-center gap-1 rounded-md bg-[#1E3A8A] px-3 py-1 text-xs font-semibold text-white"
                : "inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            }
          >
            <LuUser className="h-3.5 w-3.5" />
            <span>Presencial</span>
          </button>
          <button
            type="button"
            onClick={() => setModality("virtual")}
            className={
              modality === "virtual"
                ? "inline-flex items-center gap-1 rounded-md bg-[#1E3A8A] px-3 py-1 text-xs font-semibold text-white"
                : "inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            }
          >
            <LuMonitor className="h-3.5 w-3.5" />
            <span>Virtual</span>
          </button>
        </div>
      </div>

      {isJoiningGroup && slot.strict_subject_id ? (
        <>
          <input
            type="hidden"
            name="group_code"
            value={slot.strict_group_code ?? ""}
          />
          <input type="hidden" name="topic" value={slot.strict_topic ?? ""} />

          <div className="space-y-1 text-xs text-slate-700">
            <p className="font-semibold text-slate-900">
              Unirme a la clase compartida del grupo
            </p>
            <p>
              Materia:{" "}
              <span className="font-medium">{slot.strict_subject_name}</span> ·
              Grupo:{" "}
              <span className="font-medium">{slot.strict_group_code}</span>
              {slot.strict_topic ? ` · Tema: ${slot.strict_topic}` : ""}
            </p>
          </div>

          <div className="max-w-xs">
            <label className="block text-xs font-medium text-slate-700">
              Duración
            </label>
            <select
              value={selectedOptIdx}
              onChange={(e) => setSelectedOptIdx(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
            >
              {durationOptions.map((opt, idx) => (
                <option key={opt.slotIds.join(",")} value={idx}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </>
      ) : (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Duración de la clase
              </label>
              <select
                value={selectedOptIdx}
                onChange={(e) => setSelectedOptIdx(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                {durationOptions.map((opt, idx) => (
                  <option key={opt.slotIds.join(",")} value={idx}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                {splitSubjects ? "Materia base" : "Materia"}
              </label>
              <select
                name="subject_id"
                required
                value={mainSubjectId}
                onChange={(e) => setMainSubjectId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              >
                <option value="">Elegir materia...</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Tema a ver (opcional)
              </label>
              <input
                name="topic"
                type="text"
                placeholder="Ej. Ecuaciones, Cinemática"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Grupo / Curso (opcional)
              </label>
              <input
                name="group_code"
                type="text"
                placeholder="Ej. 4°A (para compartir clase)"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          {currentSlots.length >= 2 && subjects.length >= 2 ? (
            <div className="space-y-2.5">
              <ToggleChip
                variant="card"
                checked={splitSubjects}
                onChange={(e) => setSplitSubjects(e.target.checked)}
              >
                <span className="font-medium">
                  Combinar más de una materia en esta sesión (elegir materia por
                  tramo)
                </span>
              </ToggleChip>

              {splitSubjects ? (
                <div className="grid gap-2 pt-1 sm:grid-cols-2 lg:grid-cols-3">
                  {currentSlots.map((blk) => (
                    <div
                      key={blk.slot_id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                    >
                      <span className="font-mono text-[11px] font-medium text-slate-700">
                        {formatTimeShort(blk.start_time)}–
                        {formatTimeShort(blk.end_time)}
                      </span>
                      <select
                        value={perBlockSubjects[blk.slot_id] ?? mainSubjectId}
                        onChange={(e) =>
                          setPerBlockSubjects((prev) => ({
                            ...prev,
                            [blk.slot_id]: e.target.value,
                          }))
                        }
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900"
                      >
                        {subjects.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={isPending || Boolean(state.success)}
          className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white hover:bg-[#172554] disabled:opacity-60"
        >
          {isPending
            ? "Reservando..."
            : isJoiningGroup
              ? "Confirmar inscripción al grupo"
              : "Confirmar reserva"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          Cerrar
        </button>
      </div>
    </form>
  );
}

export function ScheduleGridClient({
  slots,
  subjects,
  isAuthenticated,
  isAdmin = false,
  profileCompleted,
  canBook,
  targetStudentId,
  myBookings,
  studentBookingEnabled = true,
  recessEnabled = false,
  recessReturnDate = null,
  recessMessage = null,
  teacherName = "el docente",
  teacherWhatsapp = null,
}: ScheduleGridClientProps) {
  const onlineBookingPaused = recessEnabled || !studentBookingEnabled;
  const teacherWhatsappHref = buildWhatsAppHref(
    teacherWhatsapp,
    recessEnabled
      ? "Hola! Vi el aviso de receso en AulaSync y quería hacerte una consulta."
      : "Hola! Vi tus horarios disponibles en AulaSync y quería coordinar una clase."
  );
  const [viewMode, setViewMode] = useState<"list" | "table">("list");
  const [shiftFilter, setShiftFilter] = useState<"all" | "morning" | "afternoon">(
    "all"
  );
  const [weekPage, setWeekPage] = useState<number>(0);
  const [selectedListDay, setSelectedListDay] = useState<string>("all");
  const [showConfirmDetails, setShowConfirmDetails] = useState(false);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const bookingPanelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeSlotId) return;
    if (viewMode !== "table") return;
    requestAnimationFrame(() => {
      bookingPanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }, [activeSlotId, viewMode]);
  const [cancelConfirmSession, setCancelConfirmSession] = useState<{
    sessionGroupId: string;
    label: string;
  } | null>(null);
  const [isCancelling, startCancelTransition] = useTransition();

  const myBookingBySlot = useMemo(() => {
    const map = new Map<string, MyBookingInfo>();
    for (const b of myBookings) {
      map.set(b.slot_id, b);
    }
    return map;
  }, [myBookings]);

  const studentColsRaw = useSyncExternalStore(
    subscribeStudentCols,
    getStudentColsSnapshot,
    getStudentColsServerSnapshot
  );
  let studentCols: StudentDisplayCols = DEFAULT_STUDENT_COLS;
  try {
    studentCols = {
      ...DEFAULT_STUDENT_COLS,
      ...(JSON.parse(studentColsRaw) as Partial<StudentDisplayCols>),
    };
  } catch {
    studentCols = DEFAULT_STUDENT_COLS;
  }

  function toggleStudentCol(key: keyof StudentDisplayCols) {
    const next: StudentDisplayCols = {
      ...studentCols,
      [key]: !studentCols[key],
    };
    try {
      window.localStorage.setItem(STUDENT_COLS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(STUDENT_COLS_EVENT));
    } catch {
      // Ignorar
    }
  }

  const mySlotSet = useMemo(
    () => new Set(myBookings.map((b) => b.slot_id)),
    [myBookings]
  );

  const filteredSlots = useMemo(() => {
    if (shiftFilter === "all") return slots;
    return slots.filter((s) => s.shift === shiftFilter);
  }, [slots, shiftFilter]);

  const grouped = useMemo(() => {
    return filteredSlots.reduce<Record<string, PublicAvailabilitySlot[]>>(
      (acc, slot) => {
        if (!acc[slot.slot_date]) acc[slot.slot_date] = [];
        acc[slot.slot_date].push(slot);
        return acc;
      },
      {}
    );
  }, [filteredSlots]);

  // Datos para Vista Tabla semanal
  const allDates = useMemo(() => Object.keys(grouped).sort(), [grouped]);
  const tableDates = useMemo(
    () => allDates.slice(weekPage * 7, weekPage * 7 + 7),
    [allDates, weekPage]
  );

  const tableRows = useMemo(() => {
    const timeKeySet = new Map<string, { start: string; end: string }>();
    for (const dateIso of tableDates) {
      for (const s of grouped[dateIso] ?? []) {
        const key = `${s.start_time}-${s.end_time}`;
        if (!timeKeySet.has(key)) {
          timeKeySet.set(key, { start: s.start_time, end: s.end_time });
        }
      }
    }
    return Array.from(timeKeySet.entries())
      .sort((a, b) => a[1].start.localeCompare(b[1].start))
      .map(([key, val]) => ({ key, ...val }));
  }, [tableDates, grouped]);

  let activeSlotInfo: {
    dateIso: string;
    slot: PublicAvailabilitySlot;
    daySlots: PublicAvailabilitySlot[];
    canJoinGroup: boolean;
  } | null = null;

  if (activeSlotId) {
    for (const [dateIso, daySlots] of Object.entries(grouped)) {
      const found = daySlots.find((s) => s.slot_id === activeSlotId);
      if (found) {
        const isStrict = found.effective_capacity_mode === "strict";
        const canJoinGroup =
          !found.is_blocked &&
          isStrict &&
          found.active_bookings_count > 0 &&
          Boolean(found.strict_group_code);
        activeSlotInfo = { dateIso, slot: found, daySlots, canJoinGroup };
        break;
      }
    }
  }

  const filterBtn = (
    value: "all" | "morning" | "afternoon",
    label: string
  ) => (
    <button
      type="button"
      onClick={() => setShiftFilter(value)}
      className={
        shiftFilter === value
          ? "shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-semibold text-white sm:text-sm"
          : "shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:text-sm"
      }
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar inline-flex flex-nowrap gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          {filterBtn("all", "Todos los turnos")}
          {filterBtn("morning", "Turno mañana")}
          {filterBtn("afternoon", "Turno tarde")}
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={
                viewMode === "list"
                  ? "rounded-md bg-[#1E3A8A] px-3 py-1 text-xs font-medium text-white"
                  : "rounded-md px-3 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              }
            >
              Vista Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={
                viewMode === "table"
                  ? "rounded-md bg-[#1E3A8A] px-3 py-1 text-xs font-medium text-white"
                  : "rounded-md px-3 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              }
            >
              Vista Tabla
            </button>
          </div>
        </div>
      </div>

      {recessEnabled ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-400/35 dark:bg-amber-950/20 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <LuCalendarOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" />
            <div className="space-y-1">
              <p className="font-semibold">
                Período de receso activo
                {recessReturnDate ? (
                  <span className="font-normal">
                    {" "}
                    · Regreso estimado:{" "}
                    <strong className="capitalize">
                      {formatIsoDateLong(recessReturnDate)}
                    </strong>
                  </span>
                ) : null}
              </p>
              <p className="text-xs leading-relaxed opacity-90">
                {recessMessage?.trim() ||
                  "Las reservas online están pausadas temporalmente durante el receso. Podés consultar tu cuenta corriente y tarifas con normalidad."}
              </p>
            </div>
          </div>
          {teacherWhatsappHref ? (
            <a
              href={teacherWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#052E22] dark:hover:bg-emerald-400"
            >
              <LuMessageCircle className="h-3.5 w-3.5" />
              <span>Escribir por WhatsApp</span>
            </a>
          ) : null}
        </div>
      ) : !studentBookingEnabled ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-sky-300/60 bg-blue-50/60 p-4 text-sm text-slate-800 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-500/30 dark:text-slate-200">
          <div className="flex items-start gap-2.5">
            <LuInfo className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#1E3A8A]" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                Agenda en modo solo consulta — Coordinación directa con{" "}
                {teacherName}
              </p>
              <p className="text-xs text-slate-600">
                Las reservas online desde la web están pausadas temporalmente.
                Consultá aquí la disponibilidad y coordiná tu horario
                personalmente con el docente.
              </p>
            </div>
          </div>
          {teacherWhatsappHref ? (
            <a
              href={teacherWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#052E22] dark:hover:bg-emerald-400"
            >
              <LuMessageCircle className="h-3.5 w-3.5" />
              <span>Coordinar por WhatsApp</span>
            </a>
          ) : null}
        </div>
      ) : null}

      {isAdmin ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-slate-700">
          <span>
            Estás viendo la grilla pública en <strong>modo vista previa docente</strong>.
            Para inscribir alumnos manualmente, usá tu Agenda docente.
          </span>
          <Link
            href="/admin/horarios"
            className="font-semibold text-[#1E3A8A] hover:underline"
          >
            Ir a Agenda docente →
          </Link>
        </div>
      ) : !onlineBookingPaused && !isAuthenticated ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-slate-700">
          Estás viendo la grilla como invitado.{" "}
          <Link
            href="/login"
            className="font-semibold text-[#1E3A8A] hover:underline"
          >
            Iniciá sesión con Google para reservar tu horario
          </Link>
          .
        </div>
      ) : !onlineBookingPaused && !profileCompleted ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-slate-700">
          <Link
            href="/onboarding"
            className="font-semibold text-[#1E3A8A] hover:underline"
          >
            Completá tus datos reales
          </Link>{" "}
          antes de confirmar una reserva.
        </div>
      ) : !onlineBookingPaused && !canBook ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 text-sm leading-relaxed text-amber-900">
          <p className="font-semibold">
            Tu cuenta está registrada y pendiente de alta docente.
          </p>
          <p className="mt-0.5 text-xs">
            Para poder reservar turnos online es necesario que el docente dé el
            alta a tu cuenta (tras tu primera clase presencial o coordinación
            previa). Mientras tanto, podés consultar los horarios disponibles y
            las tarifas vigentes.
          </p>
        </div>
      ) : null}

      {/* Aviso compacto de confirmación obligatoria (se oculta en período de receso) */}
      {!recessEnabled ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs text-amber-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2">
              <LuInfo className="h-4 w-4 shrink-0" />
              <span>
                <strong>Confirmación obligatoria:</strong> todas las clases
                deben confirmarse antes de comenzar.
              </span>
            </p>
            <button
              type="button"
              onClick={() => setShowConfirmDetails((v) => !v)}
              className="shrink-0 font-semibold underline hover:opacity-80"
            >
              {showConfirmDetails ? "Ocultar detalles" : "Ver detalles"}
            </button>
          </div>
          {showConfirmDetails ? (
            <p className="mt-2 border-t border-amber-200/70 pt-2 leading-relaxed">
              Recibirás un aviso automático por{" "}
              <strong>correo electrónico</strong> con botones para confirmar o
              liberar tu lugar al instante, y también podés confirmar
              directamente por <strong>WhatsApp</strong> con el docente.
            </p>
          ) : null}
        </div>
      ) : null}

      {isAuthenticated && myBookings.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 sm:space-y-0 sm:px-4 sm:py-2.5">
          <span className="block font-medium text-slate-600">
            Mostrar en mis turnos
          </span>
          <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
            {(
              [
                { key: "subject", label: "Materia" },
                { key: "modality", label: "Modalidad" },
                { key: "topicGroup", label: "Tema / Grupo" },
              ] as const
            ).map((opt) => {
              const active = studentCols[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleStudentCol(opt.key)}
                  className={
                    active
                      ? "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition-colors sm:min-h-0 sm:py-1 dark:border-[#6EE7B7]/40 dark:bg-[#6EE7B7]/12 dark:text-[#6EE7B7]"
                      : "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 sm:min-h-0 sm:py-1"
                  }
                >
                  {active ? <LuCheck className="h-3.5 w-3.5 shrink-0" /> : null}
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {Object.keys(grouped).length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600">
          No hay franjas horarias publicadas para este filtro en los próximos
          días.
        </div>
      ) : viewMode === "table" ? (
        /* VISTA TABLA TRADICIONAL */
        <div className="space-y-4">
          {allDates.length > 7 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-600">
                Tocá cualquier horario libre para elegir duración y reservar.
              </p>
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={weekPage === 0}
                  onClick={() => setWeekPage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <LuChevronLeft className="h-3.5 w-3.5" />
                  <span>Semana anterior</span>
                </button>
                <span className="px-2 font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                  {weekPage + 1} / {Math.ceil(allDates.length / 7)}
                </span>
                <button
                  type="button"
                  disabled={(weekPage + 1) * 7 >= allDates.length}
                  onClick={() =>
                    setWeekPage((p) =>
                      (p + 1) * 7 < allDates.length ? p + 1 : p
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span>Semana siguiente</span>
                  <LuChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ) : null}

          {activeSlotInfo &&
          !onlineBookingPaused &&
          !isAdmin &&
          isAuthenticated &&
          profileCompleted &&
          canBook ? (
            <div
              ref={bookingPanelRef}
              className="scroll-mt-24 rounded-2xl border border-[#1E3A8A]/30 bg-white p-4 shadow-xs"
            >
              <p className="mb-2 text-xs font-semibold capitalize text-[#1E3A8A]">
                Reservando el {formatIsoDateLong(activeSlotInfo.dateIso)} desde{" "}
                {formatTimeShort(activeSlotInfo.slot.start_time)}
              </p>
              <SlotBookingForm
                key={activeSlotInfo.slot.slot_id}
                slot={activeSlotInfo.slot}
                daySlots={activeSlotInfo.daySlots}
                mySlotSet={mySlotSet}
                subjects={subjects}
                isJoiningGroup={activeSlotInfo.canJoinGroup}
                targetStudentId={targetStudentId}
                onClose={() => setActiveSlotId(null)}
              />
            </div>
          ) : null}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table
              className={`w-full border-separate border-spacing-0 text-left text-xs ${
                tableDates.length <= 2
                  ? ""
                  : tableDates.length === 3
                    ? "min-w-[440px]"
                    : "min-w-[640px]"
              }`}
            >
              <thead>
                <tr className="bg-slate-50">
                  <th className="sticky left-0 z-10 w-24 border-b border-r border-slate-200 bg-slate-50 px-3 py-3 font-semibold text-slate-700 sm:w-28 dark:text-slate-200">
                    Horario
                  </th>
                  {tableDates.map((dateIso) => {
                    const { weekday, dayMonth } = formatShortHeaderDate(dateIso);
                    return (
                      <th
                        key={dateIso}
                        className="border-b border-slate-200 px-2 py-3 text-center font-semibold text-slate-800"
                      >
                        <div className="capitalize">{weekday}</div>
                        <div className="font-mono text-[11px] font-normal text-slate-500">
                          {dayMonth}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, rowIdx) => {
                  const isAfternoon = timeToMinutes(row.start) >= 13 * 60;
                  const prevIsMorning =
                    rowIdx > 0 &&
                    timeToMinutes(tableRows[rowIdx - 1].start) < 13 * 60;
                  const showShiftDivider =
                    shiftFilter === "all" && isAfternoon && prevIsMorning;

                  return (
                    <Fragment key={row.key}>
                      {showShiftDivider ? (
                        <tr className="bg-slate-50">
                          <td
                            colSpan={tableDates.length + 1}
                            className="border-y border-slate-200 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase"
                          >
                            Turno tarde
                          </td>
                        </tr>
                      ) : null}
                      <tr className="hover:bg-slate-50/40">
                        <td className="sticky left-0 z-10 whitespace-nowrap border-b border-r border-slate-200 bg-white px-3 py-2.5 font-mono text-[11px] font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                          {formatTimeShort(row.start)}–{formatTimeShort(row.end)}
                        </td>
                    {tableDates.map((dateIso) => {
                      const cellSlot = (grouped[dateIso] ?? []).find(
                        (s) =>
                          s.start_time === row.start && s.end_time === row.end
                      );

                      if (!cellSlot) {
                        return (
                          <td
                            key={dateIso}
                            className="border-b border-slate-100 px-2 py-2 text-center text-slate-300"
                          >
                            —
                          </td>
                        );
                      }

                      const alreadyMine = mySlotSet.has(cellSlot.slot_id);
                      const isStrict =
                        cellSlot.effective_capacity_mode === "strict";
                      const isEmpty = cellSlot.active_bookings_count === 0;
                      const canJoinGroup =
                        !cellSlot.is_blocked &&
                        isStrict &&
                        !isEmpty &&
                        Boolean(cellSlot.strict_group_code);
                      const hasMixedSpace =
                        !cellSlot.is_blocked &&
                        !isStrict &&
                        cellSlot.active_bookings_count <
                          cellSlot.effective_max_capacity;
                      const isBookable =
                        !cellSlot.is_blocked &&
                        !alreadyMine &&
                        (isEmpty || canJoinGroup || hasMixedSpace);
                      const isSelected = activeSlotId === cellSlot.slot_id;

                      if (cellSlot.is_blocked) {
                        return (
                          <td
                            key={dateIso}
                            className="border-b border-slate-100 px-1.5 py-1.5 text-center"
                          >
                            <span className="inline-block w-full rounded-md bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">
                              Bloqueado
                            </span>
                          </td>
                        );
                      }

                      if (alreadyMine) {
                        const myBooking = myBookingBySlot.get(cellSlot.slot_id);
                        const mySessionId = myBooking?.session_group_id;
                        const extraParts: string[] = [];
                        if (studentCols.subject && myBooking?.subject_name) {
                          extraParts.push(myBooking.subject_name);
                        }
                        if (studentCols.modality && myBooking) {
                          extraParts.push(
                            myBooking.modality === "virtual"
                              ? "Virtual"
                              : "Presencial"
                          );
                        }
                        const topicGroupText =
                          studentCols.topicGroup &&
                          (myBooking?.topic || myBooking?.group_code)
                            ? [myBooking?.group_code, myBooking?.topic]
                                .filter(Boolean)
                                .join(" · ")
                            : null;

                        return (
                          <td
                            key={dateIso}
                            className="border-b border-slate-100 px-1.5 py-1.5 text-center"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSlotId(null);
                                if (mySessionId) {
                                  setCancelConfirmSession({
                                    sessionGroupId: mySessionId,
                                    label: `${formatIsoDateLong(dateIso)} (${formatTimeShort(cellSlot.start_time)}–${formatTimeShort(cellSlot.end_time)})`,
                                  });
                                }
                              }}
                              title="Hacé clic para cancelar tu reserva"
                              className="inline-flex w-full flex-col items-center justify-center rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white shadow-xs ring-1 ring-emerald-700/20 transition-colors hover:bg-red-600 dark:bg-[#6EE7B7] dark:text-[#052E22] dark:ring-[#6EE7B7]/40 dark:hover:bg-red-500 dark:hover:text-white"
                            >
                              <span>Tu turno ×</span>
                              {extraParts.length > 0 ? (
                                <span className="truncate text-[10px] font-medium opacity-90">
                                  {extraParts.join(" · ")}
                                </span>
                              ) : null}
                              {topicGroupText ? (
                                <span className="truncate text-[10px] font-normal opacity-80">
                                  {topicGroupText}
                                </span>
                              ) : null}
                            </button>
                          </td>
                        );
                      }

                      if (!isBookable) {
                        return (
                          <td
                            key={dateIso}
                            className="border-b border-slate-100 px-1.5 py-1.5 text-center"
                          >
                            <span className="inline-block w-full rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-500">
                              Ocupado
                            </span>
                          </td>
                        );
                      }

                      const cellLabel = canJoinGroup
                        ? `Grupo ${cellSlot.strict_group_code}`
                        : hasMixedSpace
                          ? `Mixto (${cellSlot.effective_max_capacity - cellSlot.active_bookings_count})`
                          : "Libre";

                      if (onlineBookingPaused) {
                        return (
                          <td
                            key={dateIso}
                            className="border-b border-slate-100 px-1.5 py-1.5 text-center"
                          >
                            <span
                              title={
                                recessEnabled
                                  ? "Período de receso activo"
                                  : "Coordinación directa con el docente"
                              }
                              className="inline-block w-full rounded-md bg-teal-50 px-2 py-1 text-[11px] font-medium text-[#0F766E] opacity-80"
                            >
                              {cellLabel}
                            </span>
                          </td>
                        );
                      }

                      if (!isAuthenticated || !profileCompleted) {
                        return (
                          <td
                            key={dateIso}
                            className="border-b border-slate-100 px-1.5 py-1.5 text-center"
                          >
                            <Link
                              href={isAuthenticated ? "/onboarding" : "/login"}
                              className="inline-block w-full rounded-md bg-teal-50 px-2 py-1 text-[11px] font-medium text-[#0F766E] hover:bg-teal-100"
                            >
                              {cellLabel}
                            </Link>
                          </td>
                        );
                      }

                      if (!canBook) {
                        return (
                          <td
                            key={dateIso}
                            className="border-b border-slate-100 px-1.5 py-1.5 text-center"
                          >
                            <span
                              title={
                                isAdmin
                                  ? "Vista previa docente"
                                  : "Requiere alta docente para reservar"
                              }
                              className="inline-block w-full rounded-md bg-teal-50 px-2 py-1 text-[11px] font-medium text-[#0F766E] opacity-80"
                            >
                              {cellLabel}
                            </span>
                          </td>
                        );
                      }

                      return (
                        <td
                          key={dateIso}
                          className="border-b border-slate-100 px-1.5 py-1.5 text-center"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setActiveSlotId(
                                isSelected ? null : cellSlot.slot_id
                              )
                            }
                            className={
                              isSelected
                                ? "w-full rounded-md bg-[#1E3A8A] px-2 py-1 text-[11px] font-medium text-white"
                                : canJoinGroup
                                  ? "w-full rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-[#1E3A8A] hover:bg-blue-100"
                                  : "w-full rounded-md bg-teal-50 px-2 py-1 text-[11px] font-medium text-[#0F766E] hover:bg-teal-100"
                            }
                          >
                            {cellLabel}
                          </button>
                        </td>
                      );
                    })}
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">
              <span>
                <strong className="font-mono text-slate-400">—</strong> Sin
                franja publicada
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* VISTA LISTA COMPACTA */
        <div className="space-y-6">
          {allDates.length > 1 ? (
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedListDay("all")}
                className={
                  selectedListDay === "all"
                    ? "shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                    : "shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                }
              >
                Todos los días
              </button>
              {allDates.map((d) => {
                const { weekday, dayMonth } = formatShortHeaderDate(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedListDay(d)}
                    className={
                      selectedListDay === d
                        ? "shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold capitalize text-white"
                        : "shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium capitalize text-slate-600 hover:bg-slate-50"
                    }
                  >
                    {weekday} {dayMonth}
                  </button>
                );
              })}
            </div>
          ) : null}

          {Object.entries(grouped)
            .filter(
              ([dateIso]) =>
                selectedListDay === "all" || dateIso === selectedListDay
            )
            .map(([dateIso, daySlots]) => (
            <section key={dateIso} className="space-y-3">
              <h2 className="text-sm font-semibold capitalize text-slate-800">
                {formatIsoDateLong(dateIso)}
              </h2>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {daySlots.map((slot) => {
                  const alreadyMine = mySlotSet.has(slot.slot_id);
                  const isStrict = slot.effective_capacity_mode === "strict";
                  const isEmpty = slot.active_bookings_count === 0;
                  const canJoinGroup =
                    !slot.is_blocked &&
                    isStrict &&
                    !isEmpty &&
                    Boolean(slot.strict_group_code);
                  const hasMixedSpace =
                    !slot.is_blocked &&
                    !isStrict &&
                    slot.active_bookings_count < slot.effective_max_capacity;
                  const isBookable =
                    !slot.is_blocked &&
                    !alreadyMine &&
                    (isEmpty || canJoinGroup || hasMixedSpace);

                  let statusBadge: { label: string; className: string };
                  if (slot.is_blocked) {
                    statusBadge = {
                      label: "Bloqueado",
                      className: "bg-red-50 text-red-700",
                    };
                  } else if (alreadyMine) {
                    statusBadge = {
                      label: "Ya reservaste",
                      className: "bg-teal-50 text-[#0F766E]",
                    };
                  } else if (isEmpty) {
                    statusBadge = {
                      label: "Disponible",
                      className: "bg-teal-50 text-[#0F766E]",
                    };
                  } else if (canJoinGroup) {
                    statusBadge = {
                      label: `Compartible (${slot.strict_subject_name} · ${slot.strict_group_code})`,
                      className: "bg-blue-50 text-[#1E3A8A]",
                    };
                  } else if (hasMixedSpace) {
                    const remaining =
                      slot.effective_max_capacity - slot.active_bookings_count;
                    statusBadge = {
                      label: `${remaining} cupo(s) disponibles (mixto)`,
                      className: "bg-teal-50 text-[#0F766E]",
                    };
                  } else {
                    statusBadge = {
                      label: "Completo",
                      className: "bg-slate-100 text-slate-600",
                    };
                  }

                  return (
                    <div
                      key={slot.slot_id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-slate-900">
                              {formatTimeShort(slot.start_time)} –{" "}
                              {formatTimeShort(slot.end_time)}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                              {slot.shift === "morning" ? "Mañana" : "Tarde"}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadge.className}`}
                            >
                              {statusBadge.label}
                            </span>
                          </div>

                          {alreadyMine ? (
                            (() => {
                              const myBooking = myBookingBySlot.get(
                                slot.slot_id
                              );
                              if (!myBooking) return null;
                              const parts: string[] = [];
                              if (studentCols.subject && myBooking.subject_name) {
                                parts.push(myBooking.subject_name);
                              }
                              if (studentCols.modality) {
                                parts.push(
                                  myBooking.modality === "virtual"
                                    ? "Virtual"
                                    : "Presencial"
                                );
                              }
                              if (
                                studentCols.topicGroup &&
                                (myBooking.group_code || myBooking.topic)
                              ) {
                                parts.push(
                                  [myBooking.group_code, myBooking.topic]
                                    .filter(Boolean)
                                    .join(" · ")
                                );
                              }
                              if (parts.length === 0) return null;
                              return (
                                <p className="text-xs font-medium text-[#0F766E]">
                                  Tu reserva: {parts.join(" · ")}
                                </p>
                              );
                            })()
                          ) : null}

                          {canJoinGroup && slot.strict_topic ? (
                            <p className="text-xs text-slate-500">
                              Tema del grupo: {slot.strict_topic}
                            </p>
                          ) : null}
                        </div>

                        <div>
                          {alreadyMine ? (
                            (() => {
                              const mySessionId = myBookingBySlot.get(
                                slot.slot_id
                              )?.session_group_id;
                              if (!mySessionId) return null;
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCancelConfirmSession({
                                      sessionGroupId: mySessionId,
                                      label: `${formatIsoDateLong(dateIso)} (${formatTimeShort(slot.start_time)}–${formatTimeShort(slot.end_time)})`,
                                    })
                                  }
                                  className="rounded-lg border border-red-200 px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                >
                                  Cancelar mi reserva
                                </button>
                              );
                            })()
                          ) : isBookable && !onlineBookingPaused ? (
                            isAuthenticated && profileCompleted ? (
                              canBook ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveSlotId(
                                      activeSlotId === slot.slot_id
                                        ? null
                                        : slot.slot_id
                                    )
                                  }
                                  className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172554]"
                                >
                                  {canJoinGroup
                                    ? "Unirme a este grupo"
                                    : "Reservar desde aquí"}
                                </button>
                              ) : !isAdmin ? (
                                <span className="inline-block rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                                  Requiere alta docente
                                </span>
                              ) : null
                            ) : (
                              <Link
                                href={
                                  isAuthenticated ? "/onboarding" : "/login"
                                }
                                className="inline-block rounded-lg border border-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-[#1E3A8A] hover:bg-blue-50"
                              >
                                {isAuthenticated
                                  ? "Completar perfil"
                                  : "Ingresar para reservar"}
                              </Link>
                            )
                          ) : null}
                        </div>
                      </div>

                      {activeSlotId === slot.slot_id &&
                      isBookable &&
                      !onlineBookingPaused ? (
                        <div className="mt-3">
                          <SlotBookingForm
                            key={slot.slot_id}
                            slot={slot}
                            daySlots={daySlots}
                            mySlotSet={mySlotSet}
                            subjects={subjects}
                            isJoiningGroup={canJoinGroup}
                            targetStudentId={targetStudentId}
                            onClose={() => setActiveSlotId(null)}
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelConfirmSession)}
        title="¿Cancelar tu reserva?"
        description={
          <>
            Vas a cancelar tu turno del{" "}
            <strong className="capitalize">
              {cancelConfirmSession?.label ?? ""}
            </strong>
            . Se liberarán todos los bloques de esta sesión al instante para que
            otro alumno pueda reservarlos.
          </>
        }
        confirmLabel="Sí, cancelar reserva"
        cancelLabel="Mantener turno"
        variant="danger"
        isPending={isCancelling}
        onCancel={() => setCancelConfirmSession(null)}
        formAction={(fd) => {
          startCancelTransition(async () => {
            await cancelOwnBookingSessionAction(fd);
            setCancelConfirmSession(null);
            toast.success("Reserva cancelada", {
              description: "El horario quedó libre nuevamente en la grilla.",
            });
          });
        }}
      >
        <input
          type="hidden"
          name="session_group_id"
          value={cancelConfirmSession?.sessionGroupId ?? ""}
        />
      </ConfirmModal>
    </div>
  );
}
