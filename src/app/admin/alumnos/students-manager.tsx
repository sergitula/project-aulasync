"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  LuArchive,
  LuChevronDown,
  LuCircleCheck,
  LuCirclePause,
  LuLink2,
  LuPencil,
  LuRotateCcw,
  LuTrash2,
  LuUserCheck,
  LuUserPlus,
} from "react-icons/lu";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { FieldError } from "@/components/field-error";
import { MobileActionSheet } from "@/components/mobile-action-sheet";
import { withActionToast } from "@/lib/use-action-toast";
import type { Database } from "@/types/database.types";
import {
  inputBorderClass,
  validateEmailOptional,
  validatePersonName,
  validateWhatsappField,
} from "@/lib/validations/forms";
import {
  createManualStudent,
  deleteStudentByAdmin,
  linkParentToStudentAction,
  toggleStudentActiveByAdmin,
  toggleStudentCanBookByAdmin,
  unlinkParentFromStudentAction,
  updateStudentByAdmin,
  type StudentActionState,
} from "./actions";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export interface LinkedChildSummary {
  linkId: string;
  studentId: string;
  studentName: string;
  label: string;
}

export interface StudentWithActivity {
  profile: ProfileRow;
  lastActivityIso: string;
  daysInactive: number;
  hasTaught: boolean;
  hasLedger: boolean;
  activeBookings: number;
  totalBookings: number;
  canHardDelete: boolean;
  linkedChildren: LinkedChildSummary[];
}

type StatusFilter =
  | "active"
  | "pending_approval"
  | "inactive_30"
  | "archived"
  | "all";

function formatInactivityText(item: StudentWithActivity): {
  label: string;
  tone: "ok" | "warn" | "archived";
} {
  if (!item.profile.is_active) {
    return { label: "Dado de baja", tone: "archived" };
  }
  const days = item.daysInactive;
  const durationText =
    days === 0
      ? "hoy"
      : days === 1
        ? "hace 1 día"
        : days < 60
          ? `hace ${days} días`
          : `hace ${Math.floor(days / 30)} meses`;

  if (!item.hasTaught && !item.hasLedger && item.totalBookings === 0) {
    return {
      label:
        days === 0
          ? "Sin clases aún (alta hoy)"
          : `Sin clases desde su alta (${durationText})`,
      tone: days >= 30 ? "warn" : "ok",
    };
  }

  if (days >= 30) {
    return {
      label: `Sin actividad ${durationText}`,
      tone: "warn",
    };
  }

  return {
    label:
      days === 0 ? "Activo hoy" : `Última actividad ${durationText}`,
    tone: "ok",
  };
}

function EditStudentRow({
  student,
  onDone,
}: {
  student: ProfileRow;
  onDone: () => void;
}) {
  const [, formAction, isPending] = useActionState<
    StudentActionState,
    FormData
  >(
    withActionToast(updateStudentByAdmin, {
      successTitle: "Alumno actualizado",
      errorTitle: "No se pudo actualizar el alumno",
    }),
    {}
  );

  const isGoogleLinked = Boolean(student.auth_user_id);

  return (
    <form
      action={formAction}
      className="w-full space-y-3 rounded-xl bg-slate-50 p-4"
    >
      <input type="hidden" name="id" value={student.id} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Nombre real
          </label>
          <input
            name="first_name"
            type="text"
            required
            defaultValue={student.first_name ?? ""}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            Apellido
          </label>
          <input
            name="last_name"
            type="text"
            required
            defaultValue={student.last_name ?? ""}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            WhatsApp
          </label>
          <input
            name="whatsapp"
            type="tel"
            required
            defaultValue={student.whatsapp ?? ""}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600">
            {isGoogleLinked
              ? "Correo (vinculado a Google)"
              : "Correo electrónico (opcional)"}
          </label>
          {isGoogleLinked ? (
            <input
              type="email"
              disabled
              value={student.email ?? ""}
              title="El correo de una cuenta vinculada a Google no se puede editar"
              className="mt-1 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-sm text-slate-500 opacity-75"
            />
          ) : (
            <input
              name="email"
              type="email"
              defaultValue={student.email ?? ""}
              placeholder="alumno@gmail.com"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
            />
          )}
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600">
          Nivel / Notas privadas (solo visible para vos y en el Excel)
        </label>
        <textarea
          name="teacher_notes"
          rows={2}
          defaultValue={student.teacher_notes ?? ""}
          placeholder="Ej. Secundaria 4° año · Química Universidad · Le cuesta estequiometría"
          className="mt-1 w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#172554] disabled:opacity-60"
        >
          {isPending ? "Guardando..." : "Guardar cambios"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          Cerrar
        </button>
      </div>
    </form>
  );
}

function StudentRow({
  item,
  allStudents,
}: {
  item: StudentWithActivity;
  allStudents: StudentWithActivity[];
}) {
  const { profile: student } = item;
  const [editing, setEditing] = useState(false);
  const [linkingParent, setLinkingParent] = useState(false);
  const [confirmMode, setConfirmMode] = useState<
    "delete" | "archive" | null
  >(null);

  const [, delAction, isDeleting] = useActionState<
    StudentActionState,
    FormData
  >(
    withActionToast(deleteStudentByAdmin, {
      successTitle: "Alumno eliminado",
      errorTitle: "No se pudo eliminar el alumno",
    }),
    {}
  );
  const [, toggleAction, isToggling] = useActionState<
    StudentActionState,
    FormData
  >(
    withActionToast(toggleStudentActiveByAdmin, {
      successTitle: "Estado del alumno actualizado",
      errorTitle: "No se pudo cambiar el estado",
    }),
    {}
  );
  const [, canBookAction, isTogglingCanBook] = useActionState<
    StudentActionState,
    FormData
  >(
    withActionToast(toggleStudentCanBookByAdmin, {
      successTitle: "Permiso de reserva actualizado",
      errorTitle: "No se pudo actualizar el permiso",
    }),
    {}
  );
  const [, linkAction, isLinking] = useActionState<
    StudentActionState,
    FormData
  >(
    withActionToast(linkParentToStudentAction, {
      successTitle: "Vínculo familiar guardado",
      errorTitle: "No se pudo crear el vínculo familiar",
    }),
    {}
  );

  const linkableStudents = useMemo(
    () =>
      allStudents.filter(
        (s) =>
          s.profile.id !== student.id &&
          s.profile.is_active &&
          !item.linkedChildren.some((c) => c.studentId === s.profile.id)
      ),
    [allStudents, student.id, item.linkedChildren]
  );

  const fullName =
    student.first_name || student.last_name
      ? `${student.first_name ?? ""} ${student.last_name ?? ""}`.trim()
      : "Sin nombre cargado";

  const inactivity = formatInactivityText(item);

  return (
    <li className="px-4 py-4 sm:px-6">
      <div className="flex items-start justify-between gap-2 md:flex-wrap md:gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
            <span className="text-sm font-semibold text-slate-900">
              {fullName}
            </span>
            <span
              className={
                student.auth_user_id
                  ? "rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-[#0F766E]"
                  : "rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800"
              }
            >
              {student.auth_user_id ? "Google" : "Manual"}
            </span>
            {student.is_active ? (
              <span
                className={
                  student.can_book
                    ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900"
                    : "rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900"
                }
              >
                {student.can_book ? "Habilitado para reservar" : "Pendiente de alta"}
              </span>
            ) : null}
            <span
              className={
                inactivity.tone === "archived"
                  ? "rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                  : inactivity.tone === "warn"
                    ? "rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900"
                    : "rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
              }
            >
              {inactivity.label}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            {student.email ?? "Sin correo registrado"}
            {student.whatsapp ? ` · WhatsApp: ${student.whatsapp}` : ""}
          </p>
          {student.teacher_notes ? (
            <p className="text-xs italic text-slate-500">
              Nota docente: {student.teacher_notes}
            </p>
          ) : null}
          {item.linkedChildren.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {item.linkedChildren.map((child) => (
                <form
                  key={child.linkId}
                  action={async (fd) => {
                    await unlinkParentFromStudentAction(fd);
                    toast.success("Vínculo familiar eliminado", {
                      description: `Se desvinculó de ${child.studentName}.`,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-violet-300/60 bg-violet-500/12 px-2.5 py-0.5 text-[11px] font-medium text-violet-800 dark:border-violet-400/35 dark:text-violet-300"
                >
                  <input type="hidden" name="link_id" value={child.linkId} />
                  <span>
                    {child.label} de <strong>{child.studentName}</strong>
                  </span>
                  <button
                    type="submit"
                    title="Quitar vínculo"
                    className="ml-0.5 text-xs font-bold hover:text-red-600"
                  >
                    ×
                  </button>
                </form>
              ))}
            </div>
          ) : null}
        </div>

        {/* Acciones compactas en móvil (< md) */}
        <div className="flex shrink-0 items-center gap-1.5 md:hidden">
          {student.is_active && !student.can_book ? (
            <form action={canBookAction}>
              <input type="hidden" name="id" value={student.id} />
              <input type="hidden" name="next_can_book" value="true" />
              <button
                type="submit"
                disabled={isTogglingCanBook}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D5F59] disabled:opacity-60"
              >
                <LuCircleCheck className="h-3.5 w-3.5" />
                <span>{isTogglingCanBook ? "..." : "Dar alta"}</span>
              </button>
            </form>
          ) : !student.is_active ? (
            <form action={toggleAction}>
              <input type="hidden" name="id" value={student.id} />
              <input type="hidden" name="next_active" value="true" />
              <button
                type="submit"
                disabled={isToggling}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 disabled:opacity-60"
              >
                <LuRotateCcw className="h-3.5 w-3.5" />
                <span>{isToggling ? "..." : "Reactivar"}</span>
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setEditing((v) => !v);
                setLinkingParent(false);
                setConfirmMode(null);
              }}
              className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {editing ? "Cerrar" : "Editar"}
            </button>
          )}

          <MobileActionSheet
            title={fullName}
            subtitle={student.email ?? student.whatsapp ?? "Alumno"}
            triggerLabel={`Más acciones para ${fullName}`}
            items={[
              {
                id: "edit",
                label: editing ? "Cerrar edición" : "Editar datos",
                icon: <LuPencil className="h-4 w-4" />,
                hidden: student.is_active && student.can_book,
                onSelect: () => {
                  setEditing((v) => !v);
                  setLinkingParent(false);
                  setConfirmMode(null);
                },
              },
              {
                id: "pause",
                label: "Pausar reservas",
                description: "El alumno no podrá reservar nuevos turnos",
                icon: <LuCirclePause className="h-4 w-4" />,
                disabled: isTogglingCanBook,
                hidden: !(student.is_active && student.can_book),
                onSelect: () => {
                  const fd = new FormData();
                  fd.set("id", student.id);
                  fd.set("next_can_book", "false");
                  startTransition(() => canBookAction(fd));
                },
              },
              {
                id: "link-parent",
                label: linkingParent
                  ? "Cerrar vínculo familiar"
                  : "Vincular como Padre/Tutor de...",
                icon: <LuLink2 className="h-4 w-4" />,
                hidden: !student.is_active,
                onSelect: () => {
                  setLinkingParent((v) => !v);
                  setEditing(false);
                  setConfirmMode(null);
                },
              },
              {
                id: "delete",
                label: "Eliminar alumno definitivamente",
                icon: <LuTrash2 className="h-4 w-4" />,
                variant: "danger",
                hidden: !(student.is_active && item.canHardDelete),
                onSelect: () => {
                  setConfirmMode("delete");
                  setEditing(false);
                },
              },
              {
                id: "archive",
                label: "Dar de baja (archivar)",
                description: "Conserva su historial y cuenta corriente",
                icon: <LuArchive className="h-4 w-4" />,
                variant: "danger",
                hidden: !(student.is_active && !item.canHardDelete),
                onSelect: () => {
                  setConfirmMode("archive");
                  setEditing(false);
                },
              },
            ]}
          />
        </div>

        {/* Acciones en escritorio (>= md) intactas */}
        <div className="hidden flex-wrap items-center gap-2 md:flex">
          {student.is_active ? (
            <form action={canBookAction}>
              <input type="hidden" name="id" value={student.id} />
              <input
                type="hidden"
                name="next_can_book"
                value={String(!student.can_book)}
              />
              <button
                type="submit"
                disabled={isTogglingCanBook}
                className={
                  student.can_book
                    ? "inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                    : "inline-flex items-center gap-1 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0D5F59] disabled:opacity-60"
                }
              >
                {student.can_book ? (
                  <>
                    <LuCirclePause className="h-3.5 w-3.5" />
                    <span>Pausar reservas</span>
                  </>
                ) : (
                  <>
                    <LuCircleCheck className="h-3.5 w-3.5" />
                    <span>
                      {isTogglingCanBook
                        ? "Habilitando..."
                        : "Dar alta (habilitar)"}
                    </span>
                  </>
                )}
              </button>
            </form>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setEditing((v) => !v);
              setLinkingParent(false);
              setConfirmMode(null);
            }}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {editing ? "Cerrar" : "Editar datos"}
          </button>

          {student.is_active ? (
            <button
              type="button"
              onClick={() => {
                setLinkingParent((v) => !v);
                setEditing(false);
                setConfirmMode(null);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-300/60 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-800 hover:bg-violet-500/20 dark:text-violet-300"
            >
              <LuLink2 className="h-3.5 w-3.5" />
              <span>{linkingParent ? "Cerrar vínculo" : "Padre/Tutor de..."}</span>
            </button>
          ) : null}

          {!student.is_active ? (
            <form action={toggleAction}>
              <input type="hidden" name="id" value={student.id} />
              <input type="hidden" name="next_active" value="true" />
              <button
                type="submit"
                disabled={isToggling}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
              >
                <LuRotateCcw className="h-3.5 w-3.5" />
                <span>{isToggling ? "Reactivando..." : "Reactivar"}</span>
              </button>
            </form>
          ) : item.canHardDelete ? (
            <button
              type="button"
              onClick={() => {
                setConfirmMode((m) => (m === "delete" ? null : "delete"));
                setEditing(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <LuTrash2 className="h-3.5 w-3.5" />
              <span>Eliminar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setConfirmMode((m) => (m === "archive" ? null : "archive"));
                setEditing(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-50"
            >
              <LuArchive className="h-3.5 w-3.5" />
              <span>Dar de baja</span>
            </button>
          )}
        </div>
      </div>

      {linkingParent ? (
        <form
          action={linkAction}
          className="mt-3 flex flex-wrap items-end gap-3 rounded-xl border border-violet-200/70 bg-slate-50 p-4"
        >
          <input type="hidden" name="parent_id" value={student.id} />
          <div className="min-w-[200px] flex-1">
            <label className="block text-xs font-medium text-slate-700">
              Vincular a {fullName} como Padre / Tutor de:
            </label>
            <select
              name="student_id"
              required
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
            >
              <option value="">Seleccionar alumno...</option>
              {linkableStudents.map((s) => (
                <option key={s.profile.id} value={s.profile.id}>
                  {`${s.profile.first_name ?? ""} ${s.profile.last_name ?? ""}`.trim() ||
                    s.profile.email ||
                    "Alumno"}
                </option>
              ))}
            </select>
          </div>
          <div className="w-48">
            <label className="block text-xs font-medium text-slate-700">
              Parentesco
            </label>
            <input
              name="relationship_label"
              type="text"
              defaultValue="Padre / Tutor"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={isLinking || linkableStudents.length === 0}
            className="rounded-lg bg-[#1E3A8A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#172554] disabled:opacity-60"
          >
            {isLinking ? "Vinculando..." : "Guardar vínculo"}
          </button>
        </form>
      ) : null}

      <ConfirmModal
        open={confirmMode === "delete"}
        title={`¿Eliminar definitivamente a ${fullName}?`}
        description={
          <>
            Este alumno no tiene clases dictadas ni movimientos en Cuenta
            Corriente. Se borrará su ficha permanentemente
            {item.activeBookings > 0
              ? ` junto con ${item.activeBookings} reserva(s) pendiente(s)`
              : ""}
            .
            {student.auth_user_id
              ? " Si vuelve a iniciar sesión con Google en el futuro, ingresará como alumno nuevo."
              : ""}
          </>
        }
        confirmLabel="Confirmar eliminación"
        variant="danger"
        isPending={isDeleting}
        onCancel={() => setConfirmMode(null)}
        formAction={(fd) => {
          setConfirmMode(null);
          delAction(fd);
        }}
      >
        <input type="hidden" name="id" value={student.id} />
      </ConfirmModal>

      <ConfirmModal
        open={confirmMode === "archive"}
        title={`¿Dar de baja a ${fullName}?`}
        description="Como tiene historial de clases dictadas o pagos en Cuenta Corriente, se archivará en lugar de borrarse para no alterar tus ganancias ni los reportes Excel. Dejará de figurar en el padrón activo y en los selectores de agenda, pero podrás reactivarlo cuando quieras."
        confirmLabel="Confirmar baja"
        variant="warning"
        isPending={isToggling}
        onCancel={() => setConfirmMode(null)}
        formAction={(fd) => {
          setConfirmMode(null);
          toggleAction(fd);
        }}
      >
        <input type="hidden" name="id" value={student.id} />
        <input type="hidden" name="next_active" value="false" />
      </ConfirmModal>

      {editing ? (
        <div className="mt-3">
          <EditStudentRow
            student={student}
            onDone={() => setEditing(false)}
          />
        </div>
      ) : null}
    </li>
  );
}

export function StudentsManager({
  students,
}: {
  students: StudentWithActivity[];
}) {
  const [, createAction, isCreating] = useActionState<
    StudentActionState,
    FormData
  >(
    withActionToast(createManualStudent, {
      successTitle: "Alumno registrado",
      errorTitle: "No se pudo registrar el alumno",
    }),
    {}
  );
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("active");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const createStudentForm = useForm<{
    first_name: string;
    last_name: string;
    whatsapp: string;
    email: string;
    teacher_notes: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      first_name: "",
      last_name: "",
      whatsapp: "",
      email: "",
      teacher_notes: "",
    },
  });

  const counts = useMemo(() => {
    let active = 0;
    let pendingApproval = 0;
    let inactive30 = 0;
    let archived = 0;
    for (const s of students) {
      if (!s.profile.is_active) {
        archived += 1;
      } else {
        active += 1;
        if (!s.profile.can_book) pendingApproval += 1;
        if (s.daysInactive >= 30) inactive30 += 1;
      }
    }
    return { active, pendingApproval, inactive30, archived, all: students.length };
  }, [students]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((item) => {
      if (statusFilter === "active" && !item.profile.is_active) return false;
      if (
        statusFilter === "pending_approval" &&
        (!item.profile.is_active || item.profile.can_book)
      ) {
        return false;
      }
      if (
        statusFilter === "inactive_30" &&
        (!item.profile.is_active || item.daysInactive < 30)
      ) {
        return false;
      }
      if (statusFilter === "archived" && item.profile.is_active) return false;

      if (!q) return true;
      const full =
        `${item.profile.first_name ?? ""} ${item.profile.last_name ?? ""}`.toLowerCase();
      return (
        full.includes(q) ||
        (item.profile.email ?? "").toLowerCase().includes(q) ||
        (item.profile.whatsapp ?? "").toLowerCase().includes(q)
      );
    });
  }, [students, query, statusFilter]);

  function pillCls(active: boolean) {
    return active
      ? "shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white"
      : "shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50";
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className={
            showCreateForm
              ? "inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] px-4 py-2.5 text-xs font-semibold text-white shadow-xs"
              : "inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-500/20 dark:text-[#6EE7B7]"
          }
        >
          <LuUserPlus className="h-4 w-4" />
          <span>Registrar alumno manual</span>
          <LuChevronDown
            className={`h-3.5 w-3.5 transition-transform ${
              showCreateForm ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {showCreateForm ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2">
            <LuUserPlus className="h-4.5 w-4.5 text-[#1E3A8A]" />
            <h2 className="text-base font-semibold text-slate-900">
              Alta manual de alumno (de imprevisto)
            </h2>
          </div>
        <p className="mt-1 text-sm text-slate-600">
          Cargá un alumno sin requerir inicio de sesión previo. Si luego ingresa
          con Google usando el mismo correo, su historial se vinculará
          automáticamente.
        </p>

        <form
          noValidate
          onSubmit={createStudentForm.handleSubmit((vals) => {
            const fd = new FormData();
            fd.set("first_name", vals.first_name);
            fd.set("last_name", vals.last_name);
            fd.set("whatsapp", vals.whatsapp);
            fd.set("email", vals.email);
            fd.set("teacher_notes", vals.teacher_notes);
            startTransition(() => createAction(fd));
            createStudentForm.reset();
          })}
          className="mt-5 space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="manual-first-name"
                className="block text-xs font-medium text-slate-700"
              >
                Nombre real
              </label>
              <input
                id="manual-first-name"
                type="text"
                placeholder="Ej. Lucas"
                {...createStudentForm.register("first_name", {
                  validate: (v) => validatePersonName(v, "el nombre real"),
                })}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                  Boolean(createStudentForm.formState.errors.first_name)
                )}`}
              />
              <FieldError
                message={createStudentForm.formState.errors.first_name?.message}
              />
            </div>
            <div>
              <label
                htmlFor="manual-last-name"
                className="block text-xs font-medium text-slate-700"
              >
                Apellido
              </label>
              <input
                id="manual-last-name"
                type="text"
                placeholder="Ej. Gómez"
                {...createStudentForm.register("last_name", {
                  validate: (v) => validatePersonName(v, "el apellido"),
                })}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                  Boolean(createStudentForm.formState.errors.last_name)
                )}`}
              />
              <FieldError
                message={createStudentForm.formState.errors.last_name?.message}
              />
            </div>
            <div>
              <label
                htmlFor="manual-whatsapp"
                className="block text-xs font-medium text-slate-700"
              >
                WhatsApp
              </label>
              <input
                id="manual-whatsapp"
                type="tel"
                placeholder="Ej. +54 9 383 4043809"
                {...createStudentForm.register("whatsapp", {
                  validate: (v) => validateWhatsappField(v, true),
                })}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                  Boolean(createStudentForm.formState.errors.whatsapp)
                )}`}
              />
              <FieldError
                message={createStudentForm.formState.errors.whatsapp?.message}
              />
            </div>
            <div>
              <label
                htmlFor="manual-email"
                className="block text-xs font-medium text-slate-700"
              >
                Correo (opcional)
              </label>
              <input
                id="manual-email"
                type="email"
                placeholder="alumno@gmail.com"
                {...createStudentForm.register("email", {
                  validate: (v) => validateEmailOptional(v),
                })}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                  Boolean(createStudentForm.formState.errors.email)
                )}`}
              />
              <FieldError
                message={createStudentForm.formState.errors.email?.message}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="manual-teacher-notes"
              className="block text-xs font-medium text-slate-700"
            >
              Nivel / Notas privadas (opcional, solo docente)
            </label>
            <textarea
              id="manual-teacher-notes"
              rows={2}
              placeholder="Ej. Secundaria 5° año · Prepara ingreso universitario"
              {...createStudentForm.register("teacher_notes")}
              className="mt-1 w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-60"
          >
            {isCreating ? "Guardando..." : "Registrar alumno"}
          </button>
        </form>
        </section>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="space-y-3 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <LuUserCheck className="h-4.5 w-4.5 text-[#1E3A8A]" />
              <h2 className="text-base font-semibold text-slate-900">
                Padrón de alumnos ({filtered.length})
              </h2>
            </div>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre, correo o WhatsApp..."
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 sm:w-72"
            />
          </div>

          <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0">
            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={pillCls(statusFilter === "active")}
            >
              Activos ({counts.active})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("pending_approval")}
              className={pillCls(statusFilter === "pending_approval")}
            >
              Pendientes de alta ({counts.pendingApproval})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("inactive_30")}
              className={pillCls(statusFilter === "inactive_30")}
            >
              Inactivos +30 días ({counts.inactive30})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("archived")}
              className={pillCls(statusFilter === "archived")}
            >
              Dados de baja ({counts.archived})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={pillCls(statusFilter === "all")}
            >
              Todos ({counts.all})
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No se encontraron alumnos con ese criterio.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <StudentRow
                key={item.profile.id}
                item={item}
                allStudents={students}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
