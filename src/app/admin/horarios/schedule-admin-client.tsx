"use client";

import {
  Fragment,
  useActionState,
  useMemo,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import Link from "next/link";
import {
  LuBan,
  LuBell,
  LuCheck,
  LuChevronDown,
  LuChevronLeft,
  LuChevronRight,
  LuCircleX,
  LuFilter,
  LuPlus,
  LuSettings,
  LuSlidersHorizontal,
  LuTrash2,
  LuUserMinus,
  LuUsers,
} from "react-icons/lu";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { CountBadge } from "@/components/count-badge";
import { MobileActionSheet } from "@/components/mobile-action-sheet";
import { ToggleChip } from "@/components/toggle-chip";
import { formatIsoDateShort } from "@/lib/format-utils";
import { withActionToast } from "@/lib/use-action-toast";
import type { Database } from "@/types/database.types";
import {
  addDaysIso,
  DAY_OF_WEEK_LABELS,
  formatDurationMinutes,
  formatIsoDateLong,
  formatTimeShort,
  timeToMinutes,
} from "@/lib/date-utils";
import { formatCurrency } from "@/lib/format-currency";
import {
  addStudentToSlotByAdmin,
  blockSlotByAdmin,
  blockSlotsRangeByAdmin,
  clearNotificationLogsByAdmin,
  createScheduleTemplatesByRange,
  createSingleSlot,
  deleteEmptySlotsRangeByAdmin,
  deleteAllTemplates,
  deleteScheduleTemplate,
  deleteSingleEmptySlotByAdmin,
  deleteTemplatesByDay,
  forceDeleteSlotByAdmin,
  generateSlotsFromTemplates,
  markSessionNotTaughtByAdmin,
  markSessionTaughtByAdmin,
  removeStudentBookingSessionByAdmin,
  revertSessionStatusByAdmin,
  sendSingleSessionReminderByAdmin,
  triggerPendingConfirmationsByAdmin,
  unblockSlotByAdmin,
  updateAppSettings,
  updateReminderSettingsByAdmin,
  updateSlotCapacity,
  updateSlotsCapacityRangeByAdmin,
  type ScheduleActionState,
} from "./actions";

type SettingsRow = Database["public"]["Tables"]["app_settings"]["Row"];
type TemplateRow = Database["public"]["Tables"]["schedule_templates"]["Row"];
type SubjectRow = Database["public"]["Tables"]["subjects"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type NotificationLogRow =
  Database["public"]["Tables"]["notification_logs"]["Row"];

export interface AdminSlotBooking {
  id: string;
  session_group_id: string;
  confirmation_sent_at: string | null;
  status: Database["public"]["Enums"]["booking_status"];
  modality: string;
  group_code: string | null;
  topic: string | null;
  is_admin_exception: boolean;
  student: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    whatsapp: string | null;
  } | null;
  subject: {
    id: string;
    name: string;
  } | null;
}

export interface AdminSlotWithBookings {
  id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  shift: Database["public"]["Enums"]["shift_period"];
  capacity_mode: Database["public"]["Enums"]["capacity_mode"] | null;
  max_mixed_capacity: number | null;
  is_blocked: boolean;
  blocked_reason: string | null;
  bookings: AdminSlotBooking[];
}

export interface AdminPricingQuickItem {
  id: string;
  title: string;
  item_type: string;
  price_amount: number;
  is_default_base_rate: boolean;
}

interface ScheduleAdminClientProps {
  settings: SettingsRow;
  templates: TemplateRow[];
  slots: AdminSlotWithBookings[];
  subjects: SubjectRow[];
  students: ProfileRow[];
  notificationLogs: NotificationLogRow[];
  emailProvider: "resend" | "smtp" | null;
  defaultBaseRate: number | null;
  pricingItems: AdminPricingQuickItem[];
  chargeBySession: Record<string, number>;
  todayIso: string;
  nowTimeShort: string;
}

interface TableDisplayCols {
  name: boolean;
  subject: boolean;
  modality: boolean;
  groupTopic: boolean;
}

const DEFAULT_TABLE_COLS: TableDisplayCols = {
  name: true,
  subject: false,
  modality: true,
  groupTopic: false,
};

const TABLE_COLS_STORAGE_KEY = "aulasync.adminTableCols";
const DEFAULT_TABLE_COLS_JSON = JSON.stringify(DEFAULT_TABLE_COLS);
const TABLE_COLS_EVENT = "aulasync:table-cols-change";

function subscribeTableCols(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(TABLE_COLS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(TABLE_COLS_EVENT, callback);
  };
}

function getTableColsSnapshot(): string {
  try {
    return (
      window.localStorage.getItem(TABLE_COLS_STORAGE_KEY) ??
      DEFAULT_TABLE_COLS_JSON
    );
  } catch {
    return DEFAULT_TABLE_COLS_JSON;
  }
}

function getTableColsServerSnapshot(): string {
  return DEFAULT_TABLE_COLS_JSON;
}

const STUDENT_PALETTES = [
  {
    pill: "border border-sky-300 bg-sky-100 text-sky-900 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-200",
    rowBorder: "border-l-4 border-l-sky-500",
    cell: "bg-sky-100 text-sky-900 hover:bg-sky-200 dark:bg-sky-500/20 dark:text-sky-200 dark:hover:bg-sky-500/30",
  },
  {
    pill: "border border-violet-300 bg-violet-100 text-violet-900 dark:border-violet-400/40 dark:bg-violet-500/20 dark:text-violet-200",
    rowBorder: "border-l-4 border-l-violet-500",
    cell: "bg-violet-100 text-violet-900 hover:bg-violet-200 dark:bg-violet-500/20 dark:text-violet-200 dark:hover:bg-violet-500/30",
  },
  {
    pill: "border border-fuchsia-300 bg-fuchsia-100 text-fuchsia-900 dark:border-fuchsia-400/40 dark:bg-fuchsia-500/20 dark:text-fuchsia-200",
    rowBorder: "border-l-4 border-l-fuchsia-500",
    cell: "bg-fuchsia-100 text-fuchsia-900 hover:bg-fuchsia-200 dark:bg-fuchsia-500/20 dark:text-fuchsia-200 dark:hover:bg-fuchsia-500/30",
  },
  {
    pill: "border border-orange-300 bg-orange-100 text-orange-900 dark:border-orange-400/40 dark:bg-orange-500/20 dark:text-orange-200",
    rowBorder: "border-l-4 border-l-orange-500",
    cell: "bg-orange-100 text-orange-900 hover:bg-orange-200 dark:bg-orange-500/20 dark:text-orange-200 dark:hover:bg-orange-500/30",
  },
  {
    pill: "border border-cyan-300 bg-cyan-100 text-cyan-900 dark:border-cyan-400/40 dark:bg-cyan-500/20 dark:text-cyan-200",
    rowBorder: "border-l-4 border-l-cyan-500",
    cell: "bg-cyan-100 text-cyan-900 hover:bg-cyan-200 dark:bg-cyan-500/20 dark:text-cyan-200 dark:hover:bg-cyan-500/30",
  },
  {
    pill: "border border-indigo-300 bg-indigo-100 text-indigo-900 dark:border-indigo-400/40 dark:bg-indigo-500/20 dark:text-indigo-200",
    rowBorder: "border-l-4 border-l-indigo-500",
    cell: "bg-indigo-100 text-indigo-900 hover:bg-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-200 dark:hover:bg-indigo-500/30",
  },
] as const;

function getStudentPalette(studentId: string | undefined) {
  if (!studentId) return STUDENT_PALETTES[0];
  let hash = 0;
  for (let i = 0; i < studentId.length; i++) {
    hash = (hash * 31 + studentId.charCodeAt(i)) >>> 0;
  }
  return STUDENT_PALETTES[hash % STUDENT_PALETTES.length];
}

function shortStudentName(
  student: AdminSlotBooking["student"]
): string {
  if (!student) return "Alumno";
  const first = student.first_name?.trim() ?? "";
  const lastInitial = student.last_name?.trim()?.[0] ?? "";
  if (first && lastInitial) return `${first} ${lastInitial}.`;
  if (first) return first;
  return student.email?.split("@")[0] ?? "Alumno";
}

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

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

function computeAdminDurationOptions(
  startSlot: AdminSlotWithBookings,
  daySlots: AdminSlotWithBookings[]
) {
  const startIndex = daySlots.findIndex((s) => s.id === startSlot.id);
  if (startIndex === -1) return [];

  const options: { slotIds: string[]; label: string }[] = [];
  const collected: AdminSlotWithBookings[] = [];

  for (let i = startIndex; i < daySlots.length && collected.length < 8; i++) {
    const candidate = daySlots[i];
    if (candidate.is_blocked) break;
    if (
      collected.length > 0 &&
      candidate.start_time !== collected[collected.length - 1].end_time
    ) {
      break;
    }
    collected.push(candidate);
    const totalMin =
      timeToMinutes(candidate.end_time) - timeToMinutes(startSlot.start_time);
    options.push({
      slotIds: collected.map((c) => c.id),
      label: `${formatDurationMinutes(totalMin)} (${formatTimeShort(startSlot.start_time)} – ${formatTimeShort(candidate.end_time)})`,
    });
  }

  return options;
}

function BookingRowItem({
  booking,
  slot,
  daySlots,
  defaultBaseRate,
  pricingItems,
  currency,
  notifyOnRemove,
}: {
  booking: AdminSlotBooking;
  slot: AdminSlotWithBookings;
  daySlots: AdminSlotWithBookings[];
  defaultBaseRate: number | null;
  pricingItems: AdminPricingQuickItem[];
  currency: string;
  notifyOnRemove: boolean;
}) {
  const [showTaughtForm, setShowTaughtForm] = useState(false);
  const [confirmTaughtOpen, setConfirmTaughtOpen] = useState(false);
  const [confirmNotTaughtOpen, setConfirmNotTaughtOpen] = useState(false);
  const [confirmSendRemOpen, setConfirmSendRemOpen] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [taughtValidationError, setTaughtValidationError] = useState<
    string | null
  >(null);
  const [, remAction, isSendingRem] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(sendSingleSessionReminderByAdmin, {
      successTitle: "Recordatorio enviado",
      errorTitle: "No se pudo enviar el recordatorio",
    }),
    {}
  );
  const [, taughtAction, isMarkingTaught] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(markSessionTaughtByAdmin, {
      successTitle: "Clase marcada como Dictada",
      errorTitle: "No se pudo marcar como Dictada",
    }),
    {}
  );
  const [, notTaughtAction, isMarkingNotTaught] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(markSessionNotTaughtByAdmin, {
      successTitle: "Clase marcada como No dictada",
      errorTitle: "No se pudo marcar como No dictada",
    }),
    {}
  );
  const [, removeAction, isRemoving] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(removeStudentBookingSessionByAdmin, {
      successTitle: "Alumno quitado del turno",
      errorTitle: "No se pudo quitar al alumno",
    }),
    {}
  );

  // Calcular todos los bloques activos de la sesión en este día
  const sessionBlocks = daySlots
    .flatMap((ds) =>
      ds.bookings
        .filter(
          (b) =>
            b.session_group_id === booking.session_group_id &&
            (b.status === "booked" || b.status === "confirmed")
        )
        .map((b) => ({
          bookingId: b.id,
          startTime: ds.start_time,
          endTime: ds.end_time,
          minutes: timeToMinutes(ds.end_time) - timeToMinutes(ds.start_time),
          subjectName: b.subject?.name ?? "Materia",
        }))
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const effectiveBlocks =
    sessionBlocks.length > 0
      ? sessionBlocks
      : [
          {
            bookingId: booking.id,
            startTime: slot.start_time,
            endTime: slot.end_time,
            minutes: timeToMinutes(slot.end_time) - timeToMinutes(slot.start_time),
            subjectName: booking.subject?.name ?? "Materia",
          },
        ];

  const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>(() =>
    effectiveBlocks.map((b) => b.bookingId)
  );
  const [customAmount, setCustomAmount] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState<string | null>(null);

  const selectedBlocks = effectiveBlocks.filter((b) =>
    selectedBlockIds.includes(b.bookingId)
  );
  const totalSessionMinutes = effectiveBlocks.reduce(
    (sum, b) => sum + b.minutes,
    0
  );
  const selectedMinutes = selectedBlocks.reduce((sum, b) => sum + b.minutes, 0);
  const isPartialSelection =
    effectiveBlocks.length > 1 &&
    selectedBlocks.length > 0 &&
    selectedBlocks.length < effectiveBlocks.length;

  const sessionStart = effectiveBlocks[0].startTime;
  const sessionEnd = effectiveBlocks[effectiveBlocks.length - 1].endTime;
  const taughtStart = selectedBlocks[0]?.startTime ?? sessionStart;
  const taughtEnd =
    selectedBlocks[selectedBlocks.length - 1]?.endTime ?? sessionEnd;

  const suggestedAmount =
    defaultBaseRate !== null && selectedMinutes > 0
      ? String(Math.round(defaultBaseRate * (selectedMinutes / 60)))
      : "";

  const studentName = booking.student
    ? `${booking.student.first_name ?? ""} ${booking.student.last_name ?? ""}`.trim() ||
      booking.student.email ||
      "Alumno"
    : "Alumno";

  const selectedSubjects = Array.from(
    new Set(selectedBlocks.map((b) => b.subjectName))
  ).join(", ");

  const autoNote = isPartialSelection
    ? `Clase de ${selectedSubjects || booking.subject?.name || "particular"} (${formatIsoDateLong(slot.slot_date)} · ${formatTimeShort(taughtStart)}–${formatTimeShort(taughtEnd)}, ${formatDurationMinutes(selectedMinutes)} de ${formatDurationMinutes(totalSessionMinutes)} reservadas)`
    : `Clase de ${selectedSubjects || booking.subject?.name || "particular"} (${formatIsoDateLong(slot.slot_date)} · ${formatTimeShort(taughtStart)}–${formatTimeShort(taughtEnd)})`;

  const displayAmount = customAmount ?? suggestedAmount;
  const displayNote = customNote ?? autoNote;

  function toggleBlock(blockId: string) {
    setSelectedBlockIds((prev) =>
      prev.includes(blockId)
        ? prev.filter((id) => id !== blockId)
        : [...prev, blockId]
    );
    setCustomAmount(null);
    setCustomNote(null);
  }

  const accent = getStudentPalette(booking.student?.id);

  return (
    <li
      className={`space-y-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs ${accent.rowBorder}`}
    >
      {/* Vista móvil compacta (< md) */}
      <div className="space-y-2 md:hidden">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {studentName}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {booking.subject?.name ?? "Materia"} ·{" "}
              <span className="font-mono font-medium text-slate-800">
                {formatTimeShort(sessionStart)}–{formatTimeShort(sessionEnd)}
              </span>{" "}
              ({formatDurationMinutes(totalSessionMinutes)}) ·{" "}
              {booking.modality === "virtual" ? "Virtual" : "Presencial"}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F766E]">
            {booking.status === "confirmed" ? "Confirmado ✓" : "Reservado"}
          </span>
        </div>

        {booking.group_code || booking.is_admin_exception || booking.topic ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {booking.group_code ? (
              <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] text-slate-700">
                Grupo: {booking.group_code}
              </span>
            ) : null}
            {booking.is_admin_exception ? (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                Excepción docente
              </span>
            ) : null}
            {booking.topic ? (
              <span className="text-[11px] text-slate-500">
                Tema: {booking.topic}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => setShowTaughtForm((v) => !v)}
            className="min-h-9 flex-1 rounded-lg bg-[#0F766E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0D5F59]"
          >
            {showTaughtForm ? "Cerrar cobro" : "Marcar Dictada"}
          </button>

          <MobileActionSheet
            title={studentName}
            subtitle={`${booking.subject?.name ?? "Materia"} · ${formatTimeShort(sessionStart)}–${formatTimeShort(sessionEnd)}`}
            triggerLabel={`Más acciones para ${studentName}`}
            items={[
              {
                id: "reminder",
                label: isSendingRem
                  ? "Enviando recordatorio..."
                  : booking.confirmation_sent_at
                    ? "Reenviar recordatorio"
                    : "Enviar recordatorio",
                icon: <LuBell className="h-4 w-4" />,
                disabled: isSendingRem,
                hidden: !booking.student?.email,
                onSelect: () => setConfirmSendRemOpen(true),
              },
              {
                id: "not-taught",
                label: "Marcar No dictada",
                description: "Sin cargo en cuenta corriente",
                icon: <LuCircleX className="h-4 w-4" />,
                disabled: isMarkingNotTaught,
                onSelect: () => setConfirmNotTaughtOpen(true),
              },
              {
                id: "remove",
                label: isRemoving ? "Quitando..." : "Quitar del turno",
                description: "Libera la reserva completa del alumno",
                icon: <LuUserMinus className="h-4 w-4" />,
                variant: "danger",
                disabled: isRemoving,
                onSelect: () => setConfirmRemoveOpen(true),
              },
            ]}
          />
        </div>
      </div>

      {/* Vista escritorio (>= md) intacta */}
      <div className="hidden flex-wrap items-center justify-between gap-2 md:flex">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">{studentName}</span>
            <span className="text-slate-600">
              {booking.subject?.name ?? "Materia"}
            </span>
            <span
              className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${accent.pill}`}
            >
              {formatTimeShort(sessionStart)}–{formatTimeShort(sessionEnd)} ·{" "}
              {formatDurationMinutes(totalSessionMinutes)}
            </span>
            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-[#1E3A8A]">
              {booking.modality === "virtual" ? "Virtual" : "Presencial"}
            </span>
            {booking.group_code ? (
              <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] text-slate-700">
                Grupo: {booking.group_code}
              </span>
            ) : null}
            {booking.is_admin_exception ? (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                Excepción docente
              </span>
            ) : null}
            <span className="font-medium text-[#0F766E]">
              {booking.status === "confirmed" ? "Confirmado ✓" : "Reservado"}
            </span>
          </div>
          {booking.topic ? (
            <p className="text-slate-500">Tema: {booking.topic}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {booking.student?.email ? (
            <button
              type="button"
              onClick={() => setConfirmSendRemOpen(true)}
              disabled={isSendingRem}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              {isSendingRem
                ? "Enviando..."
                : booking.confirmation_sent_at
                  ? "Reenviar recordatorio"
                  : "Enviar recordatorio"}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setShowTaughtForm((v) => !v)}
            className="rounded-md bg-[#0F766E] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#0D5F59]"
          >
            Marcar Dictada
          </button>

          <button
            type="button"
            onClick={() => setConfirmNotTaughtOpen(true)}
            disabled={isMarkingNotTaught}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60"
          >
            No dictada
          </button>

          <button
            type="button"
            onClick={() => setConfirmRemoveOpen(true)}
            disabled={isRemoving}
            className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
          >
            {isRemoving ? "Quitando..." : "Quitar del turno"}
          </button>
        </div>
      </div>

      {showTaughtForm ? (
        <div className="mt-2 space-y-3 rounded-lg border border-teal-200 bg-white p-3">
          <p className="text-[11px] text-slate-600">
            Reserva total:{" "}
            <strong className="text-slate-900">
              {formatTimeShort(sessionStart)}–{formatTimeShort(sessionEnd)} (
              {formatDurationMinutes(totalSessionMinutes)})
            </strong>
            {defaultBaseRate !== null
              ? ` · Tarifa base: ${formatCurrency(defaultBaseRate, currency)}/h`
              : " · Definí una tarifa base en Admin precios para precargar el monto"}
          </p>

          {effectiveBlocks.length > 1 ? (
            <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
              <p className="text-[11px] font-medium text-slate-700">
                Bloques efectivamente dictados ({selectedBlocks.length} de{" "}
                {effectiveBlocks.length} ·{" "}
                {formatDurationMinutes(selectedMinutes)}):
              </p>
              <div className="flex flex-wrap gap-2">
                {effectiveBlocks.map((blk) => {
                  const checked = selectedBlockIds.includes(blk.bookingId);
                  return (
                    <ToggleChip
                      key={blk.bookingId}
                      variant="pill"
                      checked={checked}
                      onChange={() => toggleBlock(blk.bookingId)}
                      labelClassName={checked ? "" : "line-through opacity-75"}
                    >
                      <span className="font-mono text-[11px]">
                        {formatTimeShort(blk.startTime)}–
                        {formatTimeShort(blk.endTime)}
                      </span>
                    </ToggleChip>
                  );
                })}
              </div>
              {isPartialSelection ? (
                <p className="text-[11px] text-amber-800">
                  Los bloques destildados se marcarán automáticamente como{" "}
                  <strong>No dictada</strong> (sin cargo) y liberarán su cupo si
                  aún son futuros.
                </p>
              ) : null}
            </div>
          ) : null}

          {pricingItems.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500">
                Tarifas rápidas:
              </span>
              {pricingItems.map((item) => {
                const calculated =
                  item.item_type === "pack"
                    ? Math.round(item.price_amount)
                    : Math.round(item.price_amount * (selectedMinutes / 60));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCustomAmount(String(calculated));
                      setTaughtValidationError(null);
                    }}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50"
                  >
                    {item.title} ({formatCurrency(calculated, currency)})
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600">
                Monto a cargar ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min={0.01}
                required
                value={displayAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value);
                  setTaughtValidationError(null);
                }}
                placeholder="Ej. 15000"
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600">
                Detalle en cuenta corriente
              </label>
              <input
                type="text"
                value={displayNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>
          {taughtValidationError ? (
            <p className="text-[11px] text-red-700">{taughtValidationError}</p>
          ) : null}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isMarkingTaught || selectedBlocks.length === 0}
              onClick={() => {
                const parsed = Number(displayAmount);
                if (!Number.isFinite(parsed) || parsed <= 0) {
                  setTaughtValidationError(
                    "Ingresá un monto mayor a 0 antes de confirmar."
                  );
                  return;
                }
                setTaughtValidationError(null);
                setConfirmTaughtOpen(true);
              }}
              className="rounded-md bg-[#0F766E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0D5F59] disabled:opacity-60"
            >
              {isMarkingTaught
                ? "Guardando..."
                : isPartialSelection
                  ? `Confirmar dictada (${formatDurationMinutes(selectedMinutes)})`
                  : "Confirmar clase dictada"}
            </button>
            <button
              type="button"
              onClick={() => setShowTaughtForm(false)}
              className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600"
            >
              Cancelar
            </button>
          </div>
        </div>
      ) : null}

      {/* Modal de confirmación para Marcar Dictada (con monto formateado destacado) */}
      <ConfirmModal
        open={confirmTaughtOpen}
        title="¿Confirmar clase como Dictada?"
        description={
          <>
            Se cargará el siguiente monto en la cuenta corriente de{" "}
            <strong>{studentName}</strong>:
          </>
        }
        confirmLabel="Sí, registrar cargo"
        variant="primary"
        isPending={isMarkingTaught}
        onCancel={() => setConfirmTaughtOpen(false)}
        formAction={(fd) => {
          setConfirmTaughtOpen(false);
          taughtAction(fd);
        }}
      >
        <input
          type="hidden"
          name="session_group_id"
          value={booking.session_group_id}
        />
        <input
          type="hidden"
          name="total_blocks"
          value={effectiveBlocks.length}
        />
        {selectedBlockIds.map((id) => (
          <input
            key={id}
            type="hidden"
            name="taught_booking_ids"
            value={id}
          />
        ))}
        <input type="hidden" name="amount" value={displayAmount} />
        <input type="hidden" name="note" value={displayNote} />

        <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-center">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Monto a cobrar ({formatDurationMinutes(selectedMinutes)})
          </p>
          <p className="font-mono text-2xl font-bold text-emerald-700 dark:text-[#6EE7B7]">
            {formatCurrency(Number(displayAmount) || 0, currency)}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {displayNote}
          </p>
          {isPartialSelection ? (
            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
              Los bloques no seleccionados pasarán a No dictada sin cargo.
            </p>
          ) : null}
        </div>
      </ConfirmModal>

      {/* Modal de confirmación para Enviar Recordatorio Individual */}
      <ConfirmModal
        open={confirmSendRemOpen}
        title={
          booking.confirmation_sent_at
            ? `¿Reenviar recordatorio a ${studentName}?`
            : `¿Enviar recordatorio de asistencia a ${studentName}?`
        }
        description={
          <>
            Se enviará un correo real a{" "}
            <strong>{booking.student?.email}</strong> con los botones de
            confirmar / cancelar para la clase del{" "}
            <strong className="capitalize">
              {formatIsoDateLong(slot.slot_date)}
            </strong>{" "}
            ({formatTimeShort(sessionStart)}–{formatTimeShort(sessionEnd)}).
          </>
        }
        confirmLabel="Sí, enviar correo"
        variant="warning"
        isPending={isSendingRem}
        onCancel={() => setConfirmSendRemOpen(false)}
        formAction={(fd) => {
          setConfirmSendRemOpen(false);
          remAction(fd);
        }}
      >
        <input
          type="hidden"
          name="session_group_id"
          value={booking.session_group_id}
        />
      </ConfirmModal>

      {/* Modal de confirmación para Quitar alumno del turno */}
      <ConfirmModal
        open={confirmRemoveOpen}
        title={`¿Quitar a ${studentName} de este turno?`}
        description={
          <>
            Se eliminará <strong>toda la reserva completa</strong> de{" "}
            <strong>{studentName}</strong> ({selectedSubjects || booking.subject?.name || "Materia"},{" "}
            {formatTimeShort(sessionStart)}–{formatTimeShort(sessionEnd)} ·{" "}
            {formatDurationMinutes(totalSessionMinutes)}), liberando{" "}
            {effectiveBlocks.length} bloque(s) sin generar cargos.{" "}
            {notifyOnRemove && booking.student?.email ? (
              <span className="mt-1 block font-medium text-amber-800 dark:text-amber-300">
                Se enviará un correo avisando la baja a {booking.student.email}.
              </span>
            ) : (
              <span className="mt-1 block text-slate-500">
                No se enviará correo al alumno (podés activarlo en
                Configuración).
              </span>
            )}
          </>
        }
        confirmLabel="Sí, quitar del turno"
        variant="danger"
        isPending={isRemoving}
        onCancel={() => setConfirmRemoveOpen(false)}
        formAction={(fd) => {
          setConfirmRemoveOpen(false);
          removeAction(fd);
        }}
      >
        <input
          type="hidden"
          name="session_group_id"
          value={booking.session_group_id}
        />
      </ConfirmModal>

      {/* Modal de confirmación para Marcar No Dictada */}
      <ConfirmModal
        open={confirmNotTaughtOpen}
        title={`¿Marcar la clase de ${studentName} como No dictada?`}
        description="No se generará ningún cargo en la cuenta corriente y, si el horario aún es futuro, el cupo quedará libre. Si te equivocás, podrás revertir el estado luego."
        confirmLabel="Sí, marcar No dictada"
        variant="warning"
        isPending={isMarkingNotTaught}
        onCancel={() => setConfirmNotTaughtOpen(false)}
        formAction={(fd) => {
          setConfirmNotTaughtOpen(false);
          notTaughtAction(fd);
        }}
      >
        <input
          type="hidden"
          name="session_group_id"
          value={booking.session_group_id}
        />
      </ConfirmModal>
    </li>
  );
}

function AdminSlotCard({
  slot,
  daySlots,
  settings,
  subjects,
  students,
  defaultBaseRate,
  pricingItems,
  chargeBySession,
}: {
  slot: AdminSlotWithBookings;
  daySlots: AdminSlotWithBookings[];
  settings: SettingsRow;
  subjects: SubjectRow[];
  students: ProfileRow[];
  defaultBaseRate: number | null;
  pricingItems: AdminPricingQuickItem[];
  chargeBySession: Record<string, number>;
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBlockForm, setShowBlockForm] = useState(false);
  const [showCapacityForm, setShowCapacityForm] = useState(false);
  const [showForceDelete, setShowForceDelete] = useState(false);
  const [forceDeleteConfirmed, setForceDeleteConfirmed] = useState(false);
  const [confirmDeleteEmptyOpen, setConfirmDeleteEmptyOpen] = useState(false);
  const [isDeletingEmpty, startDeleteEmpty] = useTransition();
  const [revertTarget, setRevertTarget] = useState<{
    sessionGroupId: string;
    studentName: string;
    isTaught: boolean;
  } | null>(null);

  const [, addAction, isAdding] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(addStudentToSlotByAdmin, {
      successTitle: "Alumno inscripto",
      errorTitle: "No se pudo inscribir al alumno",
    }),
    {}
  );
  const [, blockAction, isBlocking] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(blockSlotByAdmin, {
      successTitle: "Turno bloqueado",
      errorTitle: "No se pudo bloquear el turno",
    }),
    {}
  );
  const [, forceDelAction, isForceDeleting] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(forceDeleteSlotByAdmin, {
      successTitle: "Turno eliminado",
      errorTitle: "No se pudo eliminar el turno",
    }),
    {}
  );
  const [, revertAction, isReverting] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(revertSessionStatusByAdmin, {
      successTitle: "Estado revertido",
      errorTitle: "No se pudo revertir el estado",
    }),
    {}
  );

  const hasTaughtBooking = slot.bookings.some((b) => b.status === "taught");

  const activeBookings = slot.bookings.filter(
    (b) => b.status === "booked" || b.status === "confirmed"
  );
  const completedBookings = slot.bookings.filter(
    (b) => b.status === "taught" || b.status === "not_taught"
  );
  const effectiveMode = slot.capacity_mode ?? settings.default_capacity_mode;
  const effectiveMax =
    effectiveMode === "strict"
      ? 1
      : (slot.max_mixed_capacity ?? settings.default_mixed_capacity);

  const durationOptions = useMemo(
    () => computeAdminDurationOptions(slot, daySlots),
    [slot, daySlots]
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-2 md:flex-wrap md:gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
            <span className="font-mono text-sm font-semibold text-slate-900">
              {formatTimeShort(slot.start_time)} – {formatTimeShort(slot.end_time)}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 md:px-2.5 md:text-xs">
              {slot.shift === "morning" ? "Mañana" : "Tarde"}
            </span>
            {slot.is_blocked ? (
              <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 md:px-2.5 md:text-xs">
                Bloqueado
              </span>
            ) : (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-[#1E3A8A] md:px-2.5 md:text-xs">
                <span className="md:hidden">
                  {effectiveMode === "strict"
                    ? "Estricta"
                    : `Mixta (${effectiveMax})`}
                </span>
                <span className="hidden md:inline">
                  {effectiveMode === "strict"
                    ? "Modalidad Estricta"
                    : `Modalidad Mixta (hasta ${effectiveMax})`}
                </span>
              </span>
            )}
          </div>
          {slot.is_blocked && slot.blocked_reason ? (
            <p className="text-xs text-red-700">Motivo: {slot.blocked_reason}</p>
          ) : null}
        </div>

        {/* Acciones compactas en móvil (< md) */}
        <div className="flex shrink-0 items-center gap-1.5 md:hidden">
          {!slot.is_blocked ? (
            <button
              type="button"
              onClick={() => {
                setShowAddForm((v) => !v);
                setShowBlockForm(false);
                setShowCapacityForm(false);
                setShowForceDelete(false);
              }}
              className="min-h-9 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#172554]"
            >
              + Inscribir
            </button>
          ) : (
            <form
              action={async (fd) => {
                await unblockSlotByAdmin(fd);
                toast.success("Turno desbloqueado", {
                  description: `${formatTimeShort(slot.start_time)} – ${formatTimeShort(slot.end_time)} volvió a estar disponible.`,
                });
              }}
            >
              <input type="hidden" name="slot_id" value={slot.id} />
              <button
                type="submit"
                className="min-h-9 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Desbloquear
              </button>
            </form>
          )}

          <MobileActionSheet
            title={`${formatTimeShort(slot.start_time)} – ${formatTimeShort(slot.end_time)}`}
            subtitle={
              slot.is_blocked
                ? "Turno bloqueado"
                : effectiveMode === "strict"
                  ? "Modalidad Estricta"
                  : `Modalidad Mixta (hasta ${effectiveMax})`
            }
            triggerLabel={`Acciones del turno ${formatTimeShort(slot.start_time)}`}
            items={[
              {
                id: "capacity",
                label: "Cambiar cupo de la franja",
                icon: <LuUsers className="h-4 w-4" />,
                hidden: slot.is_blocked,
                onSelect: () => {
                  setShowCapacityForm((v) => !v);
                  setShowAddForm(false);
                  setShowBlockForm(false);
                  setShowForceDelete(false);
                },
              },
              {
                id: "block",
                label: "Bloquear turno",
                description:
                  activeBookings.length > 0
                    ? `Cancela y avisa a ${activeBookings.length} alumno(s)`
                    : "Impide nuevas reservas en este horario",
                icon: <LuBan className="h-4 w-4" />,
                variant: "danger",
                hidden: slot.is_blocked,
                onSelect: () => {
                  setShowBlockForm((v) => !v);
                  setShowAddForm(false);
                  setShowCapacityForm(false);
                  setShowForceDelete(false);
                },
              },
              {
                id: "delete-empty",
                label: "Eliminar turno vacío",
                icon: <LuTrash2 className="h-4 w-4" />,
                variant: "danger",
                hidden: !(activeBookings.length === 0 && !hasTaughtBooking),
                onSelect: () => setConfirmDeleteEmptyOpen(true),
              },
              {
                id: "force-delete",
                label: "Eliminar turno (con alumnos)",
                description: "Borra sin enviar correo de suspensión",
                icon: <LuTrash2 className="h-4 w-4" />,
                variant: "danger",
                hidden: !(activeBookings.length > 0 && !hasTaughtBooking),
                onSelect: () => {
                  setShowForceDelete((v) => !v);
                  setShowAddForm(false);
                  setShowBlockForm(false);
                  setShowCapacityForm(false);
                },
              },
            ]}
          />
        </div>

        {/* Acciones en escritorio (>= md) intactas */}
        <div className="hidden flex-wrap items-center gap-2 md:flex">
          {!slot.is_blocked ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((v) => !v);
                  setShowBlockForm(false);
                  setShowCapacityForm(false);
                }}
                className="rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#172554]"
              >
                + Inscribir alumno
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCapacityForm((v) => !v);
                  setShowAddForm(false);
                  setShowBlockForm(false);
                }}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cupo
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowBlockForm((v) => !v);
                  setShowAddForm(false);
                  setShowCapacityForm(false);
                }}
                className="rounded-lg border border-amber-300/70 bg-amber-50/40 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-400/35 dark:text-amber-300"
              >
                Bloquear
              </button>
            </>
          ) : (
            <form
              action={async (fd) => {
                await unblockSlotByAdmin(fd);
                toast.success("Turno desbloqueado", {
                  description: `${formatTimeShort(slot.start_time)} – ${formatTimeShort(slot.end_time)} volvió a estar disponible.`,
                });
              }}
            >
              <input type="hidden" name="slot_id" value={slot.id} />
              <button
                type="submit"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Desbloquear turno
              </button>
            </form>
          )}
          {activeBookings.length === 0 && !hasTaughtBooking ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteEmptyOpen(true)}
              title="Eliminar turno vacío"
              className="rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              Eliminar
            </button>
          ) : !hasTaughtBooking ? (
            <button
              type="button"
              onClick={() => {
                setShowForceDelete((v) => !v);
                setShowAddForm(false);
                setShowBlockForm(false);
                setShowCapacityForm(false);
              }}
              className="rounded-lg border border-red-200 bg-red-50/60 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              Eliminar turno
            </button>
          ) : null}
        </div>
      </div>

      {activeBookings.length > 0 || completedBookings.length > 0 ? (
        <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          {activeBookings.map((b) => (
            <BookingRowItem
              key={b.id}
              booking={b}
              slot={slot}
              daySlots={daySlots}
              defaultBaseRate={defaultBaseRate}
              pricingItems={pricingItems}
              currency={settings.currency}
              notifyOnRemove={settings.notify_student_on_admin_remove}
            />
          ))}
          {completedBookings.map((b) => {
            const studentName = b.student
              ? `${b.student.first_name ?? ""} ${b.student.last_name ?? ""}`.trim() ||
                b.student.email ||
                "Alumno"
              : "Alumno";
            const isTaught = b.status === "taught";
            const sameStatusSlots = daySlots.filter((ds) =>
              ds.bookings.some(
                (item) =>
                  item.session_group_id === b.session_group_id &&
                  item.status === b.status
              )
            );
            const compStart = sameStatusSlots[0]?.start_time ?? slot.start_time;
            const compEnd =
              sameStatusSlots[sameStatusSlots.length - 1]?.end_time ??
              slot.end_time;
            const compMinutes =
              timeToMinutes(compEnd) - timeToMinutes(compStart);
            const chargedAmount = chargeBySession[b.session_group_id];
            const compAccent = getStudentPalette(b.student?.id);

            return (
              <li
                key={b.id}
                className={
                  isTaught
                    ? `flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs ${compAccent.rowBorder}`
                    : `flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs ${compAccent.rowBorder}`
                }
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {studentName}
                    </span>
                    <span className="text-slate-700">
                      {b.subject?.name ?? "Materia"}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${compAccent.pill}`}
                    >
                      {formatTimeShort(compStart)}–{formatTimeShort(compEnd)} ·{" "}
                      {formatDurationMinutes(compMinutes)}
                    </span>
                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-[#1E3A8A]">
                      {b.modality === "virtual" ? "Virtual" : "Presencial"}
                    </span>
                    {b.group_code ? (
                      <span className="rounded bg-white/80 px-1.5 py-0.5 text-[11px] text-slate-700">
                        Grupo: {b.group_code}
                      </span>
                    ) : null}
                  </div>
                  {b.topic ? (
                    <p className="text-slate-600">Tema: {b.topic}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={
                      isTaught
                        ? "rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono font-semibold text-emerald-900"
                        : "rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900"
                    }
                  >
                    {isTaught
                      ? chargedAmount !== undefined
                        ? `Dictada · ${formatCurrency(chargedAmount, settings.currency)}`
                        : "Dictada $"
                      : "No dictada"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setRevertTarget({
                        sessionGroupId: b.session_group_id,
                        studentName,
                        isTaught,
                      })
                    }
                    className="rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Revertir
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2.5 text-xs text-slate-500">Sin alumnos inscriptos.</p>
      )}

      <ConfirmModal
        open={confirmDeleteEmptyOpen}
        title="¿Eliminar este turno vacío?"
        description={`Se eliminará la franja de ${formatTimeShort(slot.start_time)} a ${formatTimeShort(slot.end_time)} del ${formatIsoDateLong(slot.slot_date)}.`}
        confirmLabel="Eliminar turno"
        variant="danger"
        isPending={isDeletingEmpty}
        onCancel={() => setConfirmDeleteEmptyOpen(false)}
        formAction={(fd) => {
          startDeleteEmpty(async () => {
            await deleteSingleEmptySlotByAdmin(fd);
            setConfirmDeleteEmptyOpen(false);
            toast.success("Turno vacío eliminado", {
              description: `Se quitó la franja ${formatTimeShort(slot.start_time)} – ${formatTimeShort(slot.end_time)}.`,
            });
          });
        }}
      >
        <input type="hidden" name="slot_id" value={slot.id} />
      </ConfirmModal>

      <ConfirmModal
        open={Boolean(revertTarget)}
        title={`¿Revertir estado de la clase de ${revertTarget?.studentName ?? ""}?`}
        description={
          revertTarget?.isTaught
            ? "Todos los bloques de esta sesión volverán a estado Confirmado y se eliminará automáticamente el cargo asociado en Cuenta Corriente para que puedas volver a marcarla con el monto correcto."
            : "Todos los bloques de esta sesión volverán a estado Confirmado para que puedas marcarla como Dictada si fue un error."
        }
        confirmLabel="Sí, revertir a Confirmado"
        variant="warning"
        isPending={isReverting}
        onCancel={() => setRevertTarget(null)}
        formAction={(fd) => {
          setRevertTarget(null);
          revertAction(fd);
        }}
      >
        <input
          type="hidden"
          name="session_group_id"
          value={revertTarget?.sessionGroupId ?? ""}
        />
      </ConfirmModal>

      {showAddForm ? (
        <form
          action={addAction}
          className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
        >
          <p className="text-xs font-semibold text-slate-800">
            Incorporar alumno desde {formatTimeShort(slot.start_time)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Duración de la clase
              </label>
              <select
                name="slot_ids"
                required
                defaultValue={durationOptions[0]?.slotIds.join(",") ?? slot.id}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                {durationOptions.map((opt) => (
                  <option key={opt.slotIds.join(",")} value={opt.slotIds.join(",")}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Alumno
              </label>
              <select
                name="student_id"
                required
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="">Seleccionar alumno...</option>
                {students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {`${st.first_name ?? ""} ${st.last_name ?? ""}`.trim() ||
                      st.email ||
                      "Sin nombre"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Materia
              </label>
              <select
                name="subject_id"
                required
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="">Seleccionar materia...</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Modalidad
              </label>
              <select
                name="modality"
                defaultValue="presencial"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="presencial">Presencial</option>
                <option value="virtual">Virtual</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Grupo / Curso (opcional)
              </label>
              <input
                name="group_code"
                type="text"
                placeholder="Ej. 4°A"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600">
                Tema (opcional)
              </label>
              <input
                name="topic"
                type="text"
                placeholder="Ej. Funciones cuadráticas"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>

          <ToggleChip
            variant="card"
            name="is_exception"
            defaultChecked={activeBookings.length > 0}
          >
            Agregar como excepción manual (alumno de imprevisto aunque la franja
            esté ocupada o completa)
          </ToggleChip>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isAdding}
              className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#172554] disabled:opacity-60"
            >
              {isAdding ? "Guardando..." : "Confirmar inscripción"}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600"
            >
              Cerrar
            </button>
          </div>
        </form>
      ) : null}

      {showCapacityForm ? (
        <form
          action={async (fd) => {
            await updateSlotCapacity(fd);
            setShowCapacityForm(false);
            toast.success("Cupo de la franja actualizado");
          }}
          className="mt-3 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
        >
          <input type="hidden" name="slot_id" value={slot.id} />
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Modalidad de esta franja
            </label>
            <select
              name="capacity_mode"
              defaultValue={slot.capacity_mode ?? ""}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              <option value="">Heredar configuración global</option>
              <option value="strict">Estricta (1 alumno o mismo grupo)</option>
              <option value="mixed">Cupo mixto configurable</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Cupo mixto máx.
            </label>
            <input
              name="max_mixed_capacity"
              type="number"
              min={1}
              max={20}
              defaultValue={
                slot.max_mixed_capacity ?? settings.default_mixed_capacity
              }
              className="mt-1 w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#172554]"
          >
            Guardar cupo
          </button>
        </form>
      ) : null}

      {showBlockForm ? (
        <form
          action={blockAction}
          className="mt-3 space-y-2.5 rounded-lg border border-red-200 bg-red-50/60 p-3.5"
        >
          <input type="hidden" name="slot_id" value={slot.id} />
          <p className="text-xs font-medium text-red-900">
            Bloquear esta franja impedirá nuevas reservas
            {activeBookings.length > 0
              ? ` y cancelará las ${activeBookings.length} reserva(s) activa(s).`
              : "."}
          </p>
          <input
            name="blocked_reason"
            type="text"
            placeholder="Motivo opcional (ej. Feriado, compromiso personal)"
            className="w-full rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs text-slate-900"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isBlocking}
              className="rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {isBlocking ? "Bloqueando..." : "Confirmar bloqueo"}
            </button>
            <button
              type="button"
              onClick={() => setShowBlockForm(false)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}

      {showForceDelete ? (
        <form
          action={forceDelAction}
          className="mt-3 space-y-2.5 rounded-lg border-2 border-red-300 bg-red-50 p-3.5"
        >
          <input type="hidden" name="slot_id" value={slot.id} />
          <p className="text-xs font-semibold text-red-900">
            Advertencia: este turno tiene {activeBookings.length} alumno(s)
            inscripto(s) activo(s).
          </p>
          <p className="text-xs leading-relaxed text-red-800">
            Eliminar este turno borrará permanentemente las reservas pendientes
            y <strong>NO enviará ningún correo de aviso</strong> a los alumnos
            inscriptos. Si querés avisarles automáticamente con horarios
            alternativos, usá el botón <strong>Bloquear</strong>.
          </p>
          <ToggleChip
            variant="card"
            tone="danger"
            name="confirm_skip_email"
            checked={forceDeleteConfirmed}
            onChange={(e) => setForceDeleteConfirmed(e.target.checked)}
          >
            Entiendo que se omitirá la notificación por correo y quiero eliminar
            este turno de todas formas.
          </ToggleChip>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isForceDeleting || !forceDeleteConfirmed}
              className="rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60"
            >
              {isForceDeleting
                ? "Eliminando..."
                : "Eliminar turno sin notificar"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForceDelete(false);
                setForceDeleteConfirmed(false);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600"
            >
              Cancelar
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}

export function ScheduleAdminClient({
  settings,
  templates,
  slots,
  subjects,
  students,
  notificationLogs,
  emailProvider,
  defaultBaseRate,
  pricingItems,
  chargeBySession,
  todayIso,
  nowTimeShort,
}: ScheduleAdminClientProps) {
  const [tab, setTab] = useState<
    "agenda" | "templates" | "notifications" | "settings"
  >("agenda");

  const [, settingsAction, isSavingSettings] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(updateAppSettings, {
      successTitle: "Configuración guardada",
      errorTitle: "No se pudo guardar la configuración",
    }),
    {}
  );
  const [, tplAction, isAddingTpl] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(createScheduleTemplatesByRange, {
      successTitle: "Plantilla actualizada",
      errorTitle: "No se pudo agregar la jornada",
    }),
    {}
  );
  const [, genAction, isGenerating] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(generateSlotsFromTemplates, {
      successTitle: "Franjas generadas",
      errorTitle: "No se pudieron generar las franjas",
    }),
    {}
  );
  const [, slotAction, isCreatingSlot] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(createSingleSlot, {
      successTitle: "Franja creada",
      errorTitle: "No se pudo crear la franja",
    }),
    {}
  );
  const [, rangeBlockAction, isBlockingRange] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(blockSlotsRangeByAdmin, {
      successTitle: "Rango bloqueado",
      errorTitle: "No se pudo bloquear el rango",
    }),
    {}
  );
  const [, rangeDelAction, isDeletingRange] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(deleteEmptySlotsRangeByAdmin, {
      successTitle: "Turnos eliminados",
      errorTitle: "No se pudieron eliminar los turnos",
    }),
    {}
  );
  const [, rangeCapAction, isUpdatingRangeCap] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(updateSlotsCapacityRangeByAdmin, {
      successTitle: "Cupo actualizado en el rango",
      errorTitle: "No se pudo cambiar el cupo",
    }),
    {}
  );
  const [rangeCapMode, setRangeCapMode] = useState<"" | "strict" | "mixed">(
    "mixed"
  );
  const [rangeCapMax, setRangeCapMax] = useState<number>(
    settings.default_mixed_capacity
  );
  const [, remindAction, isSendingReminders] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(triggerPendingConfirmationsByAdmin, {
      successTitle: "Recordatorios procesados",
      errorTitle: "No se pudieron enviar los recordatorios",
    }),
    {}
  );
  const [, remindCfgAction, isSavingRemindCfg] = useActionState<
    ScheduleActionState,
    FormData
  >(
    withActionToast(updateReminderSettingsByAdmin, {
      successTitle: "Configuración de avisos guardada",
      errorTitle: "No se pudo guardar la configuración",
    }),
    {}
  );
  const [reminderMode, setReminderMode] = useState<"automatic" | "manual">(
    settings.reminder_dispatch_mode === "manual" ? "manual" : "automatic"
  );
  const [reminderLeadMinutes, setReminderLeadMinutes] = useState<number>(
    settings.confirmation_lead_minutes
  );
  const [globalLeadMinutes, setGlobalLeadMinutes] = useState<number>(
    settings.confirmation_lead_minutes
  );
  const [customSendMinutes, setCustomSendMinutes] = useState<number>(240);
  const [confirmBulkReminder, setConfirmBulkReminder] = useState<
    | { mode: "configured" }
    | { mode: "custom"; minutes: number }
    | null
  >(null);
  const [agendaView, setAgendaView] = useState<"list" | "table">("list");
  const [openToolPanel, setOpenToolPanel] = useState<
    "none" | "single" | "range"
  >("none");
  const [rangeActionTab, setRangeActionTab] = useState<
    "block" | "capacity" | "delete"
  >("block");
  const [showTemplateCreator, setShowTemplateCreator] = useState(
    templates.length === 0
  );
  const [agendaShiftFilter, setAgendaShiftFilter] = useState<
    "all" | "morning" | "afternoon"
  >("all");
  const [agendaOccupancyFilter, setAgendaOccupancyFilter] = useState<
    "all" | "with_bookings" | "without_bookings"
  >("all");
  const [showPastSlots, setShowPastSlots] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [agendaWeekPage, setAgendaWeekPage] = useState(0);
  const [selectedTableSlotId, setSelectedTableSlotId] = useState<string | null>(
    null
  );
  const [confirmClearDay, setConfirmClearDay] = useState<number | null>(null);
  const [confirmClearAllTemplates, setConfirmClearAllTemplates] =
    useState(false);
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);
  const [singleStartTime, setSingleStartTime] = useState("09:00");
  const [tplStartTime, setTplStartTime] = useState("09:00");
  const [tplEndTime, setTplEndTime] = useState("12:00");
  const [genDays, setGenDays] = useState<number>(14);
  const [confirmGenerateOpen, setConfirmGenerateOpen] = useState(false);
  const tableColsRaw = useSyncExternalStore(
    subscribeTableCols,
    getTableColsSnapshot,
    getTableColsServerSnapshot
  );

  let tableCols: TableDisplayCols = DEFAULT_TABLE_COLS;
  try {
    tableCols = {
      ...DEFAULT_TABLE_COLS,
      ...(JSON.parse(tableColsRaw) as Partial<TableDisplayCols>),
    };
  } catch {
    tableCols = DEFAULT_TABLE_COLS;
  }

  function toggleTableCol(key: keyof TableDisplayCols) {
    const next: TableDisplayCols = { ...tableCols, [key]: !tableCols[key] };
    try {
      window.localStorage.setItem(TABLE_COLS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(TABLE_COLS_EVENT));
    } catch {
      // Ignorar
    }
  }
  const [rangeDate, setRangeDate] = useState(todayIso);
  const [rangeToDate, setRangeToDate] = useState(todayIso);
  const [rangeStart, setRangeStart] = useState("15:00");
  const [rangeEnd, setRangeEnd] = useState("18:00");
  const [rangeReason, setRangeReason] = useState("");

  const nonPastSlots = useMemo(() => {
    if (showPastSlots) return slots;
    return slots.filter(
      (s) =>
        s.slot_date > todayIso ||
        (s.slot_date === todayIso && s.end_time.slice(0, 5) > nowTimeShort)
    );
  }, [slots, showPastSlots, todayIso, nowTimeShort]);

  const hiddenPastCount = slots.length - nonPastSlots.length;

  const visibleSlots = useMemo(() => {
    return nonPastSlots.filter((s) => {
      if (agendaShiftFilter !== "all" && s.shift !== agendaShiftFilter) {
        return false;
      }
      if (agendaOccupancyFilter !== "all") {
        const hasRelevantBooking = s.bookings.some(
          (b) =>
            b.status === "booked" ||
            b.status === "confirmed" ||
            (showPastSlots &&
              (b.status === "taught" || b.status === "not_taught"))
        );
        if (agendaOccupancyFilter === "with_bookings" && !hasRelevantBooking) {
          return false;
        }
        if (
          agendaOccupancyFilter === "without_bookings" &&
          (hasRelevantBooking || s.is_blocked)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [nonPastSlots, agendaShiftFilter, agendaOccupancyFilter, showPastSlots]);

  const groupedSlots = useMemo(() => {
    return visibleSlots.reduce<Record<string, AdminSlotWithBookings[]>>(
      (acc, slot) => {
        if (!acc[slot.slot_date]) acc[slot.slot_date] = [];
        acc[slot.slot_date].push(slot);
        return acc;
      },
      {}
    );
  }, [visibleSlots]);

  const allSlotDates = useMemo(
    () => Object.keys(groupedSlots).sort(),
    [groupedSlots]
  );
  const totalWeekPages = Math.max(1, Math.ceil(allSlotDates.length / 7));
  const safeWeekPage = Math.min(agendaWeekPage, totalWeekPages - 1);
  const tableDates = allSlotDates.slice(safeWeekPage * 7, safeWeekPage * 7 + 7);

  const tableRows = useMemo(() => {
    const map = new Map<string, { start: string; end: string }>();
    for (const dateIso of tableDates) {
      for (const s of groupedSlots[dateIso] ?? []) {
        const key = `${s.start_time}-${s.end_time}`;
        if (!map.has(key)) map.set(key, { start: s.start_time, end: s.end_time });
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => a[1].start.localeCompare(b[1].start))
      .map(([key, val]) => ({ key, ...val }));
  }, [tableDates, groupedSlots]);

  let selectedTableSlotInfo: {
    dateIso: string;
    slot: AdminSlotWithBookings;
    daySlots: AdminSlotWithBookings[];
  } | null = null;
  if (selectedTableSlotId) {
    for (const [dateIso, daySlots] of Object.entries(groupedSlots)) {
      const found = daySlots.find((s) => s.id === selectedTableSlotId);
      if (found) {
        selectedTableSlotInfo = { dateIso, slot: found, daySlots };
        break;
      }
    }
  }

  const templatesByDay = useMemo(() => {
    const map: Record<number, TemplateRow[]> = {};
    for (const tpl of templates) {
      if (!map[tpl.day_of_week]) map[tpl.day_of_week] = [];
      map[tpl.day_of_week].push(tpl);
    }
    return map;
  }, [templates]);

  const activeMobileFilterCount =
    (agendaShiftFilter !== "all" ? 1 : 0) +
    (agendaOccupancyFilter !== "all" ? 1 : 0) +
    (showPastSlots ? 1 : 0);

  const tabButton = (
    id: "agenda" | "templates" | "notifications" | "settings",
    label: string,
    count: number
  ) => {
    const active = tab === id;
    return (
      <button
        type="button"
        onClick={() => setTab(id)}
        className={
          active
            ? "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white md:px-4 md:text-sm"
            : "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 md:px-4 md:text-sm"
        }
      >
        <span>{label}</span>
        <CountBadge count={count} active={active} />
      </button>
    );
  };

  return (
    <div className="space-y-5 md:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="no-scrollbar inline-flex flex-nowrap gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          {tabButton("agenda", "Agenda de turnos", visibleSlots.length)}
          {tabButton("templates", "Plantilla semanal", templates.length)}
        </div>
        <Link
          href="/admin/configuracion"
          title="Abrir Notificaciones y configuración"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
        >
          <LuSettings className="h-3.5 w-3.5" />
          <span>Configuración</span>
        </Link>
      </div>

      {/* TAB 1: AGENDA */}
      {tab === "agenda" ? (
        <div className="space-y-4 md:space-y-5">
          {/* Botones de herramientas centrados: 1 primario sólido + 1 secundario neutro */}
          <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center md:justify-center md:gap-2.5">
            <button
              type="button"
              onClick={() =>
                setOpenToolPanel((p) => (p === "single" ? "none" : "single"))
              }
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#172554] md:min-h-0 md:gap-2 md:px-4 md:py-2.5"
            >
              <LuPlus className="h-4 w-4 shrink-0" />
              <span className="truncate">Agregar franja</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setOpenToolPanel((p) => (p === "range" ? "none" : "range"))
              }
              className={
                openToolPanel === "range"
                  ? "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#1E3A8A] bg-blue-50 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] md:min-h-0 md:gap-2 md:px-4 md:py-2.5"
                  : "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 md:min-h-0 md:gap-2 md:px-4 md:py-2.5"
              }
            >
              <LuSlidersHorizontal className="h-4 w-4 shrink-0" />
              <span className="truncate">Acciones por rango</span>
            </button>
          </div>

          {openToolPanel === "single" ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Agregar franja puntual
              </h2>
            <form
              action={slotAction}
              className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Fecha
                </label>
                <input
                  name="slot_date"
                  type="date"
                  required
                  min={todayIso}
                  defaultValue={todayIso}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Inicio
                </label>
                <input
                  name="start_time"
                  type="time"
                  required
                  value={singleStartTime}
                  onChange={(e) => setSingleStartTime(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Fin
                </label>
                <input
                  name="end_time"
                  type="time"
                  required
                  defaultValue="09:30"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-slate-600">
                    Turno
                  </label>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                    Automático
                  </span>
                </div>
                <input
                  type="text"
                  disabled
                  value={
                    timeToMinutes(singleStartTime || "09:00") < 13 * 60
                      ? "Mañana"
                      : "Tarde"
                  }
                  className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isCreatingSlot}
                  className="w-full rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                >
                  {isCreatingSlot ? "Creando..." : "Crear franja"}
                </button>
              </div>
            </form>
            </section>
          ) : null}

          {openToolPanel === "range" ? (
            <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Acciones por rango
                </h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Definí primero el rango de fechas y horarios, y luego elegí la
                  acción a aplicar.
                </p>
              </div>

              {/* Paso 1: Fechas y horarios con encabezado externo y divisor entre bloques */}
              <div className="space-y-2.5">
                <span className="block text-xs font-semibold text-slate-700">
                  1. Definí el rango
                </span>
                <div className="grid divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                  <div className="space-y-2.5 pb-4 lg:pr-5 lg:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Fechas
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => setRangeToDate(rangeDate)}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          1 día
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRangeToDate(addDaysIso(rangeDate, 6))
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          7 días
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRangeToDate(addDaysIso(rangeDate, 13))
                          }
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          14 días
                        </button>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Desde fecha
                        </label>
                        <input
                          type="date"
                          value={rangeDate}
                          min={todayIso}
                          onChange={(e) => {
                            const next =
                              e.target.value && e.target.value < todayIso
                                ? todayIso
                                : e.target.value;
                            setRangeDate(next);
                            if (next > rangeToDate) {
                              setRangeToDate(next);
                            }
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Hasta fecha
                        </label>
                        <input
                          type="date"
                          value={rangeToDate}
                          min={rangeDate}
                          onChange={(e) => {
                            const next = e.target.value;
                            setRangeToDate(
                              next && next < rangeDate ? rangeDate : next
                            );
                          }}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-4 lg:pt-0 lg:pl-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Horarios
                      </span>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setRangeStart("07:00");
                            setRangeEnd("13:00");
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Mañana
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRangeStart("13:00");
                            setRangeEnd("22:00");
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Tarde
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRangeStart("00:00");
                            setRangeEnd("23:59");
                          }}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Todo el día
                        </button>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Desde hora
                        </label>
                        <input
                          type="time"
                          value={rangeStart}
                          onChange={(e) => setRangeStart(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          Hasta hora
                        </label>
                        <input
                          type="time"
                          value={rangeEnd}
                          onChange={(e) => setRangeEnd(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Paso 2: Acción con 3 pestañas claras */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    2. Elegí la acción
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setRangeActionTab("block")}
                      className={
                        rangeActionTab === "block"
                          ? "rounded-md bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white dark:bg-amber-500 dark:text-[#11161F]"
                          : "rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                      }
                    >
                      Bloquear
                    </button>
                    <button
                      type="button"
                      onClick={() => setRangeActionTab("capacity")}
                      className={
                        rangeActionTab === "capacity"
                          ? "rounded-md bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                          : "rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                      }
                    >
                      Cambiar cupo
                    </button>
                    <button
                      type="button"
                      onClick={() => setRangeActionTab("delete")}
                      className={
                        rangeActionTab === "delete"
                          ? "rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                          : "rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                      }
                    >
                      Eliminar vacíos
                    </button>
                  </div>
                </div>

                {rangeActionTab === "block" ? (
                  <form
                    action={rangeBlockAction}
                    className="flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 sm:flex-row sm:items-end"
                  >
                    <input type="hidden" name="slot_date" value={rangeDate} />
                    <input type="hidden" name="start_time" value={rangeStart} />
                    <input type="hidden" name="end_time" value={rangeEnd} />
                    <div className="min-w-0 flex-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Motivo del bloqueo · {formatIsoDateShort(rangeDate)} (
                        {rangeStart}–{rangeEnd})
                      </label>
                      <input
                        name="blocked_reason"
                        type="text"
                        value={rangeReason}
                        onChange={(e) => setRangeReason(e.target.value)}
                        placeholder="Motivo opcional"
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isBlockingRange}
                      className="shrink-0 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 dark:bg-amber-500 dark:text-[#11161F] dark:hover:bg-amber-400"
                    >
                      {isBlockingRange
                        ? "Bloqueando..."
                        : `Bloquear ${formatIsoDateShort(rangeDate)}`}
                    </button>
                  </form>
                ) : rangeActionTab === "capacity" ? (
                  <form
                    action={rangeCapAction}
                    className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                  >
                    <input type="hidden" name="from_date" value={rangeDate} />
                    <input type="hidden" name="to_date" value={rangeToDate} />
                    <input type="hidden" name="start_time" value={rangeStart} />
                    <input type="hidden" name="end_time" value={rangeEnd} />
                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        Modalidad del {formatIsoDateShort(rangeDate)} al{" "}
                        {formatIsoDateShort(rangeToDate)}
                      </label>
                      <select
                        name="capacity_mode"
                        value={rangeCapMode}
                        onChange={(e) =>
                          setRangeCapMode(
                            e.target.value === "strict"
                              ? "strict"
                              : e.target.value === "mixed"
                                ? "mixed"
                                : ""
                          )
                        }
                        className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                      >
                        <option value="">Heredar configuración global</option>
                        <option value="strict">Estricta</option>
                        <option value="mixed">Mixta</option>
                      </select>
                    </div>
                    {rangeCapMode === "mixed" ? (
                      <div>
                        <label className="block text-xs font-medium text-slate-600">
                          Cupo máximo
                        </label>
                        <input
                          name="max_mixed_capacity"
                          type="number"
                          min={2}
                          max={20}
                          value={rangeCapMax}
                          onChange={(e) =>
                            setRangeCapMax(Number(e.target.value))
                          }
                          className="mt-1 w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                        />
                      </div>
                    ) : null}
                    <button
                      type="submit"
                      disabled={isUpdatingRangeCap}
                      className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#172554] disabled:opacity-60"
                    >
                      {isUpdatingRangeCap
                        ? "Aplicando..."
                        : "Aplicar cupo al rango"}
                    </button>
                  </form>
                ) : (
                  <form
                    action={rangeDelAction}
                    className="flex flex-col gap-3 rounded-xl border border-red-200/80 bg-red-50/40 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <input type="hidden" name="from_date" value={rangeDate} />
                    <input type="hidden" name="to_date" value={rangeToDate} />
                    <input type="hidden" name="start_time" value={rangeStart} />
                    <input type="hidden" name="end_time" value={rangeEnd} />
                    <p className="text-xs text-red-900">
                      Se eliminarán únicamente las franjas{" "}
                      <strong>sin reservas activas ni clases dictadas</strong>{" "}
                      entre el <strong>{formatIsoDateShort(rangeDate)}</strong>{" "}
                      y el <strong>{formatIsoDateShort(rangeToDate)}</strong> de{" "}
                      <span className="font-mono">
                        {rangeStart}–{rangeEnd}
                      </span>
                      .
                    </p>
                    <button
                      type="submit"
                      disabled={isDeletingRange}
                      className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {isDeletingRange
                        ? "Eliminando..."
                        : "Eliminar turnos vacíos"}
                    </button>
                  </form>
                )}
              </div>
            </section>
          ) : null}

          {slots.length > 0 ? (
            <div className="space-y-2.5">
              {/* Barra compacta móvil (< md): botón Filtros + toggle Lista/Tabla */}
              <div className="flex items-center justify-between gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className={
                    mobileFiltersOpen || activeMobileFilterCount > 0
                      ? "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#1E3A8A] bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A]"
                      : "inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  }
                >
                  <LuFilter className="h-3.5 w-3.5" />
                  <span>
                    Filtros
                    {activeMobileFilterCount > 0
                      ? ` (${activeMobileFilterCount})`
                      : ""}
                  </span>
                  <LuChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      mobileFiltersOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setAgendaView("list")}
                    className={
                      agendaView === "list"
                        ? "rounded-md bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white"
                        : "rounded-md px-3 py-1.5 text-xs font-medium text-slate-600"
                    }
                  >
                    Lista
                  </button>
                  <button
                    type="button"
                    onClick={() => setAgendaView("table")}
                    className={
                      agendaView === "table"
                        ? "rounded-md bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white"
                        : "rounded-md px-3 py-1.5 text-xs font-medium text-slate-600"
                    }
                  >
                    Tabla
                  </button>
                </div>
              </div>

              {/* Panel desplegable de filtros en móvil (< md) */}
              {mobileFiltersOpen ? (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 md:hidden">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500">
                      Turno del día
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      {(
                        [
                          { id: "all", label: "Todos" },
                          { id: "morning", label: "Mañana" },
                          { id: "afternoon", label: "Tarde" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAgendaShiftFilter(opt.id)}
                          className={
                            agendaShiftFilter === opt.id
                              ? "rounded-md bg-[#1E3A8A] px-2 py-1.5 text-xs font-semibold text-white"
                              : "rounded-md px-2 py-1.5 text-xs font-medium text-slate-600"
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500">
                      Ocupación
                    </p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                      {(
                        [
                          { id: "all", label: "Todos" },
                          { id: "with_bookings", label: "Con reservas" },
                          { id: "without_bookings", label: "Libres" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAgendaOccupancyFilter(opt.id)}
                          className={
                            agendaOccupancyFilter === opt.id
                              ? "rounded-md bg-[#0F766E] px-2 py-1.5 text-xs font-semibold text-white"
                              : "rounded-md px-2 py-1.5 text-xs font-medium text-slate-600"
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    {hiddenPastCount > 0 || showPastSlots ? (
                      <ToggleChip
                        variant="pill"
                        checked={showPastSlots}
                        onChange={(e) => setShowPastSlots(e.target.checked)}
                      >
                        Mostrar pasados
                        {hiddenPastCount > 0 && !showPastSlots
                          ? ` (${hiddenPastCount})`
                          : ""}
                      </ToggleChip>
                    ) : (
                      <span />
                    )}

                    {activeMobileFilterCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAgendaShiftFilter("all");
                          setAgendaOccupancyFilter("all");
                          setShowPastSlots(false);
                        }}
                        className="text-xs font-semibold text-[#1E3A8A] hover:underline"
                      >
                        Limpiar
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* Barra completa de escritorio (>= md) con micro-labels claros */}
              <div className="hidden flex-wrap items-center justify-between gap-3 md:flex">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-500">
                      Turno:
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                      {(
                        [
                          { id: "all", label: "Todos" },
                          { id: "morning", label: "Mañana" },
                          { id: "afternoon", label: "Tarde" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAgendaShiftFilter(opt.id)}
                          className={
                            agendaShiftFilter === opt.id
                              ? "rounded-md bg-[#1E3A8A] px-2.5 py-1 text-xs font-medium text-white"
                              : "rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-500">
                      Estado:
                    </span>
                    <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                      {(
                        [
                          { id: "all", label: "Todos" },
                          { id: "with_bookings", label: "Con reservas" },
                          { id: "without_bookings", label: "Sin reservas" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAgendaOccupancyFilter(opt.id)}
                          className={
                            agendaOccupancyFilter === opt.id
                              ? "rounded-md bg-[#0F766E] px-2.5 py-1 text-xs font-medium text-white"
                              : "rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {hiddenPastCount > 0 || showPastSlots ? (
                    <ToggleChip
                      variant="pill"
                      checked={showPastSlots}
                      onChange={(e) => setShowPastSlots(e.target.checked)}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span>Turnos pasados</span>
                        {hiddenPastCount > 0 && !showPastSlots ? (
                          <CountBadge count={hiddenPastCount} />
                        ) : null}
                      </span>
                    </ToggleChip>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    Vista:
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                    <button
                      type="button"
                      onClick={() => setAgendaView("list")}
                      className={
                        agendaView === "list"
                          ? "rounded-md bg-[#1E3A8A] px-3 py-1 text-xs font-medium text-white"
                          : "rounded-md px-3 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                      }
                    >
                      Lista
                    </button>
                    <button
                      type="button"
                      onClick={() => setAgendaView("table")}
                      className={
                        agendaView === "table"
                          ? "rounded-md bg-[#1E3A8A] px-3 py-1 text-xs font-medium text-white"
                          : "rounded-md px-3 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                      }
                    >
                      Tabla
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {Object.keys(groupedSlots).length === 0 ? (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600">
              {agendaOccupancyFilter !== "all" || agendaShiftFilter !== "all" ? (
                <div className="space-y-2">
                  <p>
                    No hay turnos que coincidan con los filtros seleccionados.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAgendaShiftFilter("all");
                      setAgendaOccupancyFilter("all");
                    }}
                    className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Limpiar filtros
                  </button>
                </div>
              ) : (
                <>
                  <p>
                    No hay franjas futuras generadas para los próximos 21 días.
                    Configurá tu{" "}
                    <button
                      type="button"
                      onClick={() => setTab("templates")}
                      className="font-semibold text-[#1E3A8A] hover:underline"
                    >
                      Plantilla semanal
                    </button>{" "}
                    y generá tus turnos automáticamente, o creá una franja
                    puntual arriba.
                  </p>
                  {hiddenPastCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => setShowPastSlots(true)}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Mostrar {hiddenPastCount} turno(s) ya pasado(s)
                    </button>
                  ) : null}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-4">

              {agendaView === "table" ? (
                <div className="space-y-4">
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-xs sm:flex sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:px-4 sm:py-2.5">
                    <div className="space-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 sm:space-y-0">
                      <div className="flex items-center justify-between gap-2 sm:justify-start">
                        <span className="font-medium text-slate-600">
                          Mostrar en celdas
                        </span>
                        <span className="text-[11px] text-slate-400 sm:hidden">
                          Estado siempre visible
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
                        {(
                          [
                            { key: "name", label: "Nombre" },
                            { key: "subject", label: "Materia" },
                            { key: "modality", label: "Modalidad" },
                            { key: "groupTopic", label: "Grupo / Tema" },
                          ] as const
                        ).map((opt) => {
                          const active = tableCols[opt.key];
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              aria-pressed={active}
                              onClick={() => toggleTableCol(opt.key)}
                              className={
                                active
                                  ? "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-medium text-emerald-800 transition-colors sm:min-h-0 sm:py-1 dark:border-[#6EE7B7]/40 dark:bg-[#6EE7B7]/12 dark:text-[#6EE7B7]"
                                  : "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 sm:min-h-0 sm:py-1"
                              }
                            >
                              {active ? (
                                <LuCheck className="h-3.5 w-3.5 shrink-0" />
                              ) : null}
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <span className="hidden text-[11px] text-slate-400 sm:inline">
                        (Estado siempre visible)
                      </span>
                    </div>

                    {totalWeekPages > 1 ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={safeWeekPage === 0}
                          onClick={() =>
                            setAgendaWeekPage((p) => Math.max(0, p - 1))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <LuChevronLeft className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">
                            Semana anterior
                          </span>
                        </button>
                        <span className="px-1.5 font-mono text-[11px] font-medium text-slate-500 tabular-nums">
                          {safeWeekPage + 1} / {totalWeekPages}
                        </span>
                        <button
                          type="button"
                          disabled={safeWeekPage + 1 >= totalWeekPages}
                          onClick={() =>
                            setAgendaWeekPage((p) =>
                              p + 1 < totalWeekPages ? p + 1 : p
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <span className="hidden sm:inline">
                            Semana siguiente
                          </span>
                          <LuChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : null}
                  </div>

                  {selectedTableSlotInfo ? (
                    <div className="space-y-2 rounded-2xl border border-[#1E3A8A]/30 bg-slate-50 p-4">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold capitalize text-[#1E3A8A]">
                          {formatIsoDateLong(selectedTableSlotInfo.dateIso)}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedTableSlotId(null)}
                          className="text-xs font-medium text-slate-500 hover:text-slate-800"
                        >
                          Cerrar detalle ×
                        </button>
                      </div>
                      <AdminSlotCard
                        key={selectedTableSlotInfo.slot.id}
                        slot={selectedTableSlotInfo.slot}
                        daySlots={selectedTableSlotInfo.daySlots}
                        settings={settings}
                        subjects={subjects}
                        students={students}
                        defaultBaseRate={defaultBaseRate}
                        pricingItems={pricingItems}
                        chargeBySession={chargeBySession}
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
                            const { weekday, dayMonth } =
                              formatShortHeaderDate(dateIso);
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
                          const isAfternoon =
                            timeToMinutes(row.start) >= 13 * 60;
                          const prevIsMorning =
                            rowIdx > 0 &&
                            timeToMinutes(tableRows[rowIdx - 1].start) <
                              13 * 60;
                          const showShiftDivider =
                            agendaShiftFilter === "all" &&
                            isAfternoon &&
                            prevIsMorning;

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
                                  {formatTimeShort(row.start)}–
                                  {formatTimeShort(row.end)}
                                </td>
                            {tableDates.map((dateIso) => {
                              const cellSlot = (groupedSlots[dateIso] ?? []).find(
                                (s) =>
                                  s.start_time === row.start &&
                                  s.end_time === row.end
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

                              const activeList = cellSlot.bookings.filter(
                                (b) =>
                                  b.status === "booked" ||
                                  b.status === "confirmed"
                              );
                              const completedList = cellSlot.bookings.filter(
                                (b) =>
                                  b.status === "taught" ||
                                  b.status === "not_taught"
                              );
                              const visibleList =
                                activeList.length > 0
                                  ? activeList
                                  : completedList;
                              const isSelected =
                                selectedTableSlotId === cellSlot.id;

                              let cellClasses =
                                "bg-teal-50 text-[#0F766E] hover:bg-teal-100";
                              const lines: string[] = [];

                              if (cellSlot.is_blocked) {
                                cellClasses =
                                  "bg-red-50 text-red-700 hover:bg-red-100";
                                lines.push("Bloqueado");
                              } else if (visibleList.length > 0) {
                                const first = visibleList[0];
                                const cellAccent = getStudentPalette(
                                  first.student?.id
                                );
                                cellClasses =
                                  activeList.length > 0
                                    ? cellAccent.cell
                                    : first.status === "taught"
                                      ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                      : "bg-amber-50 text-amber-800 hover:bg-amber-100";

                                const extra =
                                  visibleList.length > 1
                                    ? ` +${visibleList.length - 1}`
                                    : "";

                                if (tableCols.name) {
                                  lines.push(
                                    `${shortStudentName(first.student)}${extra}`
                                  );
                                }
                                if (tableCols.subject && first.subject?.name) {
                                  lines.push(first.subject.name);
                                }
                                if (tableCols.modality) {
                                  lines.push(
                                    first.modality === "virtual"
                                      ? "Virtual"
                                      : "Presencial"
                                  );
                                }
                                if (
                                  tableCols.groupTopic &&
                                  (first.group_code || first.topic)
                                ) {
                                  lines.push(
                                    first.group_code || first.topic || ""
                                  );
                                }
                                // Estado siempre visible permanentemente
                                lines.push(
                                  first.status === "taught"
                                    ? "Dictada $"
                                    : first.status === "not_taught"
                                      ? "No dictada"
                                      : first.status === "confirmed"
                                        ? "Confirmado ✓"
                                        : "Reservado"
                                );
                              } else {
                                lines.push("Libre");
                              }

                              if (isSelected) {
                                cellClasses = "bg-[#1E3A8A] text-white";
                              }

                              return (
                                <td
                                  key={dateIso}
                                  className="border-b border-slate-100 px-1.5 py-1.5 text-center align-top"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedTableSlotId(
                                        isSelected ? null : cellSlot.id
                                      )
                                    }
                                    className={`w-full rounded-md px-2 py-1 text-[11px] font-medium leading-tight transition-colors ${cellClasses}`}
                                  >
                                    {lines.map((line, i) => (
                                      <div
                                        key={i}
                                        className={
                                          i === 0
                                            ? "truncate font-semibold"
                                            : "truncate text-[10px] opacity-85"
                                        }
                                      >
                                        {line}
                                      </div>
                                    ))}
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
                        <strong className="font-mono text-slate-400">—</strong>{" "}
                        Sin franja creada
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(groupedSlots).map(([dateIso, daySlots]) => (
                    <section key={dateIso} className="space-y-3">
                      <h3 className="text-sm font-semibold capitalize text-slate-800">
                        {formatIsoDateLong(dateIso)}
                      </h3>
                      <div className="grid gap-3">
                        {daySlots.map((slot) => (
                          <AdminSlotCard
                            key={slot.id}
                            slot={slot}
                            daySlots={daySlots}
                            settings={settings}
                            subjects={subjects}
                            students={students}
                            defaultBaseRate={defaultBaseRate}
                            pricingItems={pricingItems}
                            chargeBySession={chargeBySession}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}

      {/* TAB 2: PLANTILLA SEMANAL (CREADOR POR JORNADA) */}
      {tab === "templates" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowTemplateCreator((v) => !v)}
              className={
                showTemplateCreator
                  ? "inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs"
                  : "inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/20 dark:text-[#6EE7B7]"
              }
            >
              <LuPlus className="h-4 w-4" />
              <span>Agregar jornada a la plantilla</span>
              <LuChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showTemplateCreator ? "rotate-180" : ""
                }`}
              />
            </button>

            {templates.length > 0 ? (
              <button
                type="button"
                onClick={() => setConfirmClearAllTemplates(true)}
                className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
              >
                Vaciar plantilla completa
              </button>
            ) : null}
          </div>

          {showTemplateCreator ? (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Creador rápido por jornada
              </h2>
            <p className="mt-1 text-sm text-slate-600">
              Elegí los días, el rango horario (ej. 09:00 a 12:00) y la duración
              base de cada bloque (30 min recomendado para permitir clases de 30
              min, 1 h, 1 h 30 o 2 h).
            </p>

            <form action={tplAction} className="mt-5 space-y-5">
              <div>
                <span className="block text-xs font-medium text-slate-700">
                  Días de la semana
                </span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {WEEKDAY_ORDER.map((dayIdx) => (
                    <ToggleChip
                      key={dayIdx}
                      variant="pill"
                      name="days"
                      value={dayIdx}
                      defaultChecked={dayIdx >= 1 && dayIdx <= 5}
                      labelClassName="px-3 py-1.5 text-sm"
                    >
                      {DAY_OF_WEEK_LABELS[dayIdx]}
                    </ToggleChip>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Desde
                  </label>
                  <input
                    name="start_time"
                    type="time"
                    required
                    value={tplStartTime}
                    onChange={(e) => setTplStartTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Hasta
                  </label>
                  <input
                    name="end_time"
                    type="time"
                    required
                    value={tplEndTime}
                    onChange={(e) => setTplEndTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Bloques de
                  </label>
                  <select
                    name="block_minutes"
                    defaultValue="30"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="30">30 minutos</option>
                    <option value="45">45 minutos</option>
                    <option value="60">60 minutos</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Turno (automático 24h)
                  </label>
                  {(() => {
                    const sMin = timeToMinutes(tplStartTime || "09:00");
                    const eMin = timeToMinutes(tplEndTime || "12:00");
                    const label =
                      sMin < 13 * 60 && eMin > 13 * 60
                        ? "Mañana y Tarde"
                        : sMin < 13 * 60
                          ? "Mañana"
                          : "Tarde";
                    return (
                      <input
                        type="text"
                        disabled
                        value={label}
                        className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-600"
                      />
                    );
                  })()}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Modalidad cupo
                  </label>
                  <select
                    name="capacity_mode"
                    defaultValue=""
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="">Heredar global</option>
                    <option value="strict">Estricto</option>
                    <option value="mixed">Mixto</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isAddingTpl}
                className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
              >
                {isAddingTpl
                  ? "Creando bloques..."
                  : "Agregar jornada a la plantilla"}
              </button>
            </form>
            </section>
          ) : null}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  Generar turnos desde la plantilla
                </h2>
                <p className="text-xs text-slate-600">
                  Elegí la cantidad de días que querés publicar en tu agenda
                  (omitirá automáticamente los turnos ya existentes).
                </p>
                {genDays >= 1 && genDays <= 60 ? (
                  <p className="text-xs font-medium text-[#0F766E]">
                    Período: del {formatIsoDateLong(todayIso)} al{" "}
                    {formatIsoDateLong(addDaysIso(todayIso, genDays - 1))}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2.5 lg:items-end">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={genDays}
                      onChange={(e) =>
                        setGenDays(
                          Math.min(60, Math.max(0, Math.round(Number(e.target.value))))
                        )
                      }
                      aria-label="Cantidad de días a generar"
                      className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900"
                    />
                    <span className="text-xs font-medium text-slate-600">
                      día(s)
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isGenerating || genDays < 1 || genDays > 60}
                    onClick={() => setConfirmGenerateOpen(true)}
                    className="rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-medium text-white hover:bg-[#0D5F59] disabled:opacity-60"
                  >
                    {isGenerating ? "Generando..." : "Generar franjas"}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500">Atajos:</span>
                  {[3, 7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setGenDays(d)}
                      className={
                        genDays === d
                          ? "rounded-md bg-[#1E3A8A] px-2.5 py-1 text-[11px] font-semibold text-white"
                          : "rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                      }
                    >
                      {d} días
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {templates.length === 0 ? (
              <p className="pt-6 text-center text-sm text-slate-500">
                Aún no tenés bloques configurados en la plantilla semanal. Usá
                el creador rápido de arriba para cargar tus jornadas.
              </p>
            ) : (
              <div className="mt-5 space-y-5">
                {WEEKDAY_ORDER.filter(
                  (d) => (templatesByDay[d]?.length ?? 0) > 0
                ).map((dayIdx) => {
                  const dayTemplates = templatesByDay[dayIdx] ?? [];
                  return (
                    <div
                      key={dayIdx}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {DAY_OF_WEEK_LABELS[dayIdx]} ({dayTemplates.length}{" "}
                          bloques)
                        </h3>
                        <button
                          type="button"
                          onClick={() => setConfirmClearDay(dayIdx)}
                          className="text-xs font-medium text-red-700 hover:underline"
                        >
                          Limpiar día
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {dayTemplates.map((tpl) => (
                          <form
                            key={tpl.id}
                            action={async (fd) => {
                              await deleteScheduleTemplate(fd);
                              toast.success("Bloque quitado de la plantilla");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                          >
                            <input type="hidden" name="id" value={tpl.id} />
                            <span className="font-mono text-slate-800">
                              {formatTimeShort(tpl.start_time)}–
                              {formatTimeShort(tpl.end_time)}
                            </span>
                            <span className="text-slate-500">
                              ({tpl.shift === "morning" ? "M" : "T"})
                            </span>
                            <button
                              type="submit"
                              title="Quitar bloque"
                              className="ml-1 text-slate-400 hover:text-red-700"
                            >
                              ×
                            </button>
                          </form>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* TAB 3: NOTIFICACIONES POR CORREO */}
      {tab === "notifications" ? (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-slate-900">
                  Notificaciones por correo electrónico
                </h2>
                <p className="text-sm text-slate-600">
                  Se envía <strong>1 solo correo por sesión completa</strong>{" "}
                  (por ejemplo, si el alumno reservó 1 h 30 en 3 bloques, recibe
                  un único correo con el horario total y los dos botones).
                </p>
              </div>
              <span
                className={
                  emailProvider
                    ? "rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-[#0F766E]"
                    : "rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                }
              >
                {emailProvider === "resend"
                  ? "Proveedor activo: Resend"
                  : emailProvider === "smtp"
                    ? "Proveedor activo: SMTP (Nodemailer)"
                    : "Sin proveedor configurado en .env"}
              </span>
            </div>

            <form
              action={remindCfgAction}
              className="mt-5 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Modo de envío de recordatorios
                </label>
                <select
                  name="reminder_dispatch_mode"
                  value={reminderMode}
                  onChange={(e) =>
                    setReminderMode(
                      e.target.value === "manual" ? "manual" : "automatic"
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="automatic">Automático (por intervalo)</option>
                  <option value="manual">Manual (solo con botón)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Antelación antes de la clase (minutos)
                </label>
                <input
                  name="confirmation_lead_minutes"
                  type="number"
                  step={15}
                  min={15}
                  max={2880}
                  value={reminderLeadMinutes}
                  onChange={(e) =>
                    setReminderLeadMinutes(Math.max(0, Number(e.target.value)))
                  }
                  disabled={reminderMode === "manual"}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400"
                />
                <p className="mt-1 text-[11px] font-medium text-[#0F766E]">
                  Equivale a:{" "}
                  {reminderLeadMinutes >= 15
                    ? formatDurationMinutes(reminderLeadMinutes)
                    : "Ingresá al menos 15 min"}
                </p>
                {reminderMode !== "manual" ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {[30, 60, 120, 240, 1440].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setReminderLeadMinutes(preset)}
                        className={
                          reminderLeadMinutes === preset
                            ? "rounded bg-[#1E3A8A] px-2 py-0.5 text-[10px] font-semibold text-white"
                            : "rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-600 hover:bg-slate-100"
                        }
                      >
                        {formatDurationMinutes(preset)}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isSavingRemindCfg}
                  className="w-full rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                >
                  {isSavingRemindCfg ? "Guardando..." : "Guardar modo"}
                </button>
              </div>
            </form>

            {!emailProvider ? (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-900">
                Para enviar correos reales, agregá en tu archivo{" "}
                <code className="font-mono font-semibold">.env</code> las
                credenciales de <strong>Resend</strong> (
                <code className="font-mono">RESEND_API_KEY</code> y{" "}
                <code className="font-mono">EMAIL_FROM</code>) o de{" "}
                <strong>SMTP / Gmail</strong> (
                <code className="font-mono">
                  SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
                </code>
                ) y reiniciá el servidor.
              </div>
            ) : null}

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Envío según tu antelación configurada
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Avisa únicamente a reservas que comienzan en los próximos{" "}
                    <strong>
                      {settings.confirmation_lead_minutes} min (
                      {formatDurationMinutes(settings.confirmation_lead_minutes)})
                    </strong>{" "}
                    y aún no recibieron recordatorio.
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    disabled={isSendingReminders}
                    onClick={() => setConfirmBulkReminder({ mode: "configured" })}
                    className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white hover:bg-[#172554] disabled:opacity-60"
                  >
                    {isSendingReminders
                      ? "Procesando..."
                      : `Enviar en ventana (${formatDurationMinutes(settings.confirmation_lead_minutes)})`}
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-900">
                    Envío manual por rango personalizado
                  </p>
                  <p className="text-xs text-slate-600">
                    Elegí cuántos minutos hacia adelante querés notificar ahora
                    (por ejemplo, todas las clases de hoy o de las próximas 24
                    h).
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={15}
                      max={4320}
                      step={15}
                      value={customSendMinutes}
                      onChange={(e) =>
                        setCustomSendMinutes(
                          Math.max(0, Number(e.target.value))
                        )
                      }
                      className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <span className="text-xs font-medium text-[#0F766E]">
                      ={" "}
                      {customSendMinutes >= 15
                        ? formatDurationMinutes(customSendMinutes)
                        : "Mín. 15 min"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[120, 240, 720, 1440, 2880].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCustomSendMinutes(preset)}
                        className={
                          customSendMinutes === preset
                            ? "rounded bg-[#1E3A8A] px-2 py-0.5 text-[10px] font-semibold text-white"
                            : "rounded border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-600 hover:bg-slate-100"
                        }
                      >
                        {formatDurationMinutes(preset)}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <button
                    type="button"
                    disabled={isSendingReminders || customSendMinutes < 15}
                    onClick={() =>
                      setConfirmBulkReminder({
                        mode: "custom",
                        minutes: customSendMinutes,
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                  >
                    Enviar recordatorios de este rango
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <h3 className="text-base font-semibold text-slate-900">
                Historial reciente de correos ({notificationLogs.length})
              </h3>
              {notificationLogs.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearLogs(true)}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                >
                  Limpiar historial
                </button>
              ) : null}
            </div>
            {notificationLogs.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-slate-500">
                Todavía no se registraron envíos de correo electrónico.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {notificationLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-slate-900">
                        {log.subject}
                      </p>
                      <p className="text-slate-500">
                        Para: {log.recipient_email} ·{" "}
                        {log.notification_type === "slot_suspended"
                          ? "Suspensión de turno"
                          : "Recordatorio de confirmación"}
                      </p>
                      {log.error_message ? (
                        <p className="text-red-700">{log.error_message}</p>
                      ) : null}
                    </div>
                    <span
                      className={
                        log.status === "sent"
                          ? "rounded-full bg-teal-50 px-2.5 py-0.5 font-medium text-[#0F766E]"
                          : log.status === "skipped_no_provider"
                            ? "rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800"
                            : "rounded-full bg-red-50 px-2.5 py-0.5 font-medium text-red-700"
                      }
                    >
                      {log.status === "sent"
                        ? "Enviado"
                        : log.status === "skipped_no_provider"
                          ? "Sin proveedor"
                          : "Error"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {/* TAB 4: CONFIGURACIÓN GLOBAL */}
      {tab === "settings" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-semibold text-slate-900">
            Regla de cupos y parámetros generales
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Estas reglas aplican por defecto a todas las franjas que no tengan
            una modalidad personalizada.
          </p>

          <form action={settingsAction} className="mt-6 max-w-xl space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Modalidad de cupo por defecto
              </label>
              <select
                name="default_capacity_mode"
                defaultValue={settings.default_capacity_mode}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                <option value="strict">
                  Estricta (1 alumno o mismo grupo/materia/tema)
                </option>
                <option value="mixed">
                  Mixta (varios alumnos simultáneos de distintas materias)
                </option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Cupo mixto por defecto
                </label>
                <input
                  name="default_mixed_capacity"
                  type="number"
                  min={1}
                  max={20}
                  defaultValue={settings.default_mixed_capacity}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Antelación de confirmación (minutos)
                </label>
                <input
                  name="confirmation_lead_minutes"
                  type="number"
                  step={15}
                  min={15}
                  max={1440}
                  value={globalLeadMinutes}
                  onChange={(e) =>
                    setGlobalLeadMinutes(Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
                <p className="mt-1 text-xs font-medium text-[#0F766E]">
                  Equivale a:{" "}
                  {globalLeadMinutes >= 15
                    ? formatDurationMinutes(globalLeadMinutes)
                    : "Ingresá al menos 15 min"}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Zona horaria
                </label>
                <input
                  name="timezone"
                  type="text"
                  defaultValue={settings.timezone}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Moneda
                </label>
                <input
                  name="currency"
                  type="text"
                  defaultValue={settings.currency}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingSettings}
              className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554] disabled:opacity-60"
            >
              {isSavingSettings ? "Guardando..." : "Guardar configuración"}
            </button>
          </form>
        </section>
      ) : null}

      {/* Modales reutilizables de confirmación en Agenda / Plantilla / Notificaciones */}
      <ConfirmModal
        open={confirmGenerateOpen}
        title={`¿Generar franjas para los próximos ${genDays} día(s)?`}
        description={
          <>
            Se crearán los turnos desde tu plantilla semanal desde el{" "}
            <strong className="capitalize">
              {formatIsoDateLong(todayIso)}
            </strong>{" "}
            hasta el{" "}
            <strong className="capitalize">
              {formatIsoDateLong(addDaysIso(todayIso, Math.max(0, genDays - 1)))}
            </strong>
            . Los horarios que ya existan en la agenda no se duplicarán.
          </>
        }
        confirmLabel="Sí, generar franjas"
        variant="primary"
        isPending={isGenerating}
        onCancel={() => setConfirmGenerateOpen(false)}
        formAction={(fd) => {
          setConfirmGenerateOpen(false);
          genAction(fd);
        }}
      >
        <input type="hidden" name="days" value={genDays} />
      </ConfirmModal>

      <ConfirmModal
        open={confirmClearDay !== null}
        title={`¿Limpiar todos los bloques del ${
          confirmClearDay !== null ? DAY_OF_WEEK_LABELS[confirmClearDay] : ""
        }?`}
        description="Se quitarán todos los bloques de ese día en tu plantilla semanal. Los turnos que ya hayas generado en la agenda no se verán afectados."
        confirmLabel="Sí, limpiar día"
        variant="danger"
        onCancel={() => setConfirmClearDay(null)}
        formAction={async (fd) => {
          await deleteTemplatesByDay(fd);
          setConfirmClearDay(null);
          toast.success("Bloques del día eliminados", {
            description: "Tu plantilla semanal fue actualizada.",
          });
        }}
      >
        <input
          type="hidden"
          name="day_of_week"
          value={confirmClearDay ?? ""}
        />
      </ConfirmModal>

      <ConfirmModal
        open={confirmClearAllTemplates}
        title="¿Vaciar toda la plantilla semanal?"
        description={`Se eliminarán los ${templates.length} bloque(s) configurados de todos los días de tu plantilla semanal. Los turnos ya generados en la agenda no se verán afectados.`}
        confirmLabel="Sí, vaciar plantilla completa"
        variant="danger"
        onCancel={() => setConfirmClearAllTemplates(false)}
        formAction={async () => {
          await deleteAllTemplates();
          setConfirmClearAllTemplates(false);
          toast.success("Plantilla semanal vaciada");
        }}
      />

      <ConfirmModal
        open={confirmClearLogs}
        title="¿Limpiar el historial de correos?"
        description="Se eliminarán los registros visuales del historial de notificaciones enviadas. Esta acción no cancela reservas ni afecta los correos ya recibidos por los alumnos."
        confirmLabel="Sí, limpiar historial"
        variant="danger"
        onCancel={() => setConfirmClearLogs(false)}
        formAction={async () => {
          await clearNotificationLogsByAdmin();
          setConfirmClearLogs(false);
          toast.success("Historial de correos limpiado");
        }}
      />

      <ConfirmModal
        open={Boolean(confirmBulkReminder)}
        title="¿Enviar correos de recordatorio ahora?"
        description={
          confirmBulkReminder?.mode === "custom" ? (
            <>
              Se enviarán correos reales de confirmación a todos los alumnos con
              clases pendientes dentro de los próximos{" "}
              <strong>
                {confirmBulkReminder.minutes} min (
                {formatDurationMinutes(confirmBulkReminder.minutes)})
              </strong>{" "}
              que aún no hayan recibido recordatorio.
            </>
          ) : (
            <>
              Se enviarán correos reales de confirmación a todos los alumnos con
              clases pendientes dentro de tu ventana configurada de{" "}
              <strong>
                {settings.confirmation_lead_minutes} min (
                {formatDurationMinutes(settings.confirmation_lead_minutes)})
              </strong>{" "}
              que aún no hayan recibido recordatorio.
            </>
          )
        }
        confirmLabel="Sí, enviar recordatorios"
        variant="warning"
        isPending={isSendingReminders}
        onCancel={() => setConfirmBulkReminder(null)}
        formAction={(fd) => {
          setConfirmBulkReminder(null);
          remindAction(fd);
        }}
      >
        {confirmBulkReminder?.mode === "custom" ? (
          <input
            type="hidden"
            name="custom_lead_minutes"
            value={confirmBulkReminder.minutes}
          />
        ) : null}
      </ConfirmModal>
    </div>
  );
}
