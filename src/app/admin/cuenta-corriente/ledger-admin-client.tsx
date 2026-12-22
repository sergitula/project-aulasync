"use client";

import { startTransition, useActionState, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import {
  LuArrowDownLeft,
  LuArrowUpRight,
  LuPlus,
  LuRotateCcw,
} from "react-icons/lu";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { CountBadge } from "@/components/count-badge";
import { FieldError } from "@/components/field-error";
import { ToggleChip } from "@/components/toggle-chip";
import { formatCurrency } from "@/lib/format-currency";
import { formatDateTime24h, formatDateTimeFull24h } from "@/lib/format-utils";
import { withActionToast } from "@/lib/use-action-toast";
import {
  inputBorderClass,
  validatePositiveAmount,
  validateShortText,
} from "@/lib/validations/forms";
import {
  clearEarningsResetByAdmin,
  deleteLedgerEntryByAdmin,
  recordManualChargeByAdmin,
  recordPaymentByAdmin,
  resetEarningsPeriodByAdmin,
  type LedgerActionState,
} from "./actions";

export interface LedgerStudentItem {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  role: "student" | "admin";
}

export interface LedgerEntryItem {
  id: string;
  student_id: string;
  entry_type: "charge" | "payment";
  amount: number;
  occurred_at: string;
  note: string | null;
}

function formatDateTimeShort(isoTimestamp: string): string {
  return formatDateTime24h(isoTimestamp);
}

function formatLedgerNoteDisplay(note: string | null): string {
  if (!note) return "";
  let text = note.trim();
  text = text.replace(/^Clase dictada:\s*/i, "");
  text = text.replace(
    /\s*\(([^()]*\d{1,2}:\d{2}[^()]*)\)/g,
    (_, inner: string) => ` · ${inner.replace(/-/g, "–")}`
  );
  return text;
}

function studentDisplayName(s: LedgerStudentItem): string {
  return (
    `${s.first_name ?? ""} ${s.last_name ?? ""}`.trim() ||
    s.email ||
    "Alumno sin nombre"
  );
}

export function LedgerAdminClient({
  students,
  entries,
  currency,
  todayIso,
  earningsResetAt,
}: {
  students: LedgerStudentItem[];
  entries: LedgerEntryItem[];
  currency: string;
  todayIso: string;
  earningsResetAt: string | null;
}) {
  const [, formAction, isPending] = useActionState<
    LedgerActionState,
    FormData
  >(
    withActionToast(recordPaymentByAdmin, {
      successTitle: "Pago registrado",
      errorTitle: "No se pudo registrar el pago",
    }),
    {}
  );
  const [, chargeAction, isCharging] = useActionState<
    LedgerActionState,
    FormData
  >(
    withActionToast(recordManualChargeByAdmin, {
      successTitle: "Deuda previa registrada",
      errorTitle: "No se pudo registrar la deuda",
    }),
    {}
  );
  const [, voidAction, isVoiding] = useActionState<
    LedgerActionState,
    FormData
  >(
    withActionToast(deleteLedgerEntryByAdmin, {
      successTitle: "Movimiento anulado",
      errorTitle: "No se pudo anular",
    }),
    {}
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>("all");
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [voidingEntryId, setVoidingEntryId] = useState<string | null>(null);
  const [openLedgerPanel, setOpenLedgerPanel] = useState<
    "none" | "payment" | "charge"
  >("none");

  const paymentForm = useForm<{
    student_id: string;
    payment_kind: string;
    amount: string;
    occurred_date: string;
    payment_method: string;
    note: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      student_id: "",
      payment_kind: "normal",
      amount: "",
      occurred_date: todayIso,
      payment_method: "transferencia",
      note: "",
    },
  });

  const chargeForm = useForm<{
    student_id: string;
    amount: string;
    occurred_date: string;
    note: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      student_id: "",
      amount: "",
      occurred_date: todayIso,
      note: "",
    },
  });

  const studentMap = useMemo(() => {
    const map = new Map<string, LedgerStudentItem>();
    for (const s of students) map.set(s.id, s);
    return map;
  }, [students]);

  const balances = useMemo(() => {
    const map = new Map<
      string,
      { charges: number; payments: number; balance: number }
    >();
    for (const s of students) {
      map.set(s.id, { charges: 0, payments: 0, balance: 0 });
    }
    for (const e of entries) {
      const current = map.get(e.student_id) ?? {
        charges: 0,
        payments: 0,
        balance: 0,
      };
      if (e.entry_type === "charge") current.charges += Number(e.amount);
      else current.payments += Number(e.amount);
      current.balance = current.charges - current.payments;
      map.set(e.student_id, current);
    }
    return students.map((s) => ({
      student: s,
      ...(map.get(s.id) ?? { charges: 0, payments: 0, balance: 0 }),
    }));
  }, [students, entries]);

  const earnings = useMemo(() => {
    const cutoffMs = earningsResetAt ? new Date(earningsResetAt).getTime() : 0;
    let periodPayments = 0;
    let periodCharges = 0;
    for (const e of entries) {
      if (new Date(e.occurred_at).getTime() >= cutoffMs) {
        if (e.entry_type === "payment") periodPayments += Number(e.amount);
        else periodCharges += Number(e.amount);
      }
    }
    const totalPending = balances.reduce(
      (sum, row) => sum + (row.balance > 0 ? row.balance : 0),
      0
    );
    return { periodPayments, periodCharges, totalPending };
  }, [entries, balances, earningsResetAt]);

  const filteredEntries = useMemo(() => {
    if (selectedStudentId === "all") return entries;
    return entries.filter((e) => e.student_id === selectedStudentId);
  }, [entries, selectedStudentId]);

  return (
    <div className="space-y-6">
      {/* Encabezado con acciones primarias alineadas a la derecha */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Cuenta corriente
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Controlá tus ganancias por período, seguí los cargos por clases
            dictadas, cargá pagos flexibles y consultá los saldos actualizados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={() =>
              setOpenLedgerPanel((v) => (v === "payment" ? "none" : "payment"))
            }
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0D5F59] sm:flex-none"
          >
            <LuPlus className="h-4 w-4" />
            <span>
              {openLedgerPanel === "payment" ? "Cerrar pago" : "Registrar pago"}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenLedgerPanel((v) => (v === "charge" ? "none" : "charge"))
            }
            className={
              openLedgerPanel === "charge"
                ? "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-400/70 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-900 transition-colors sm:flex-none dark:border-amber-400/40 dark:text-amber-200"
                : "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-amber-300 hover:bg-amber-50/60 hover:text-amber-900 sm:flex-none dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10 dark:hover:text-amber-200"
            }
          >
            <LuPlus className="h-4 w-4" />
            <span>
              {openLedgerPanel === "charge" ? "Cerrar cargo" : "Registrar cargo"}
            </span>
          </button>
        </div>
      </div>

      {/* Formulario de pago flexible / adelantado (colapsable) */}
      {/* Panel de Ganancias con corte seguro */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">
                Resumen de ganancias
              </h2>
              <span
                className={
                  earningsResetAt
                    ? "rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:text-[#6EE7B7]"
                    : "rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                }
              >
                {earningsResetAt ? "Período actual" : "Histórico completo"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {earningsResetAt
                ? `Desde el ${formatDateTimeShort(earningsResetAt)}`
                : "Acumulado desde el inicio"}
              {" · Resetear el período nunca altera los saldos ni el historial de tus alumnos."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {earningsResetAt ? (
              <form
                action={async () => {
                  await clearEarningsResetByAdmin();
                  toast.success("Mostrando acumulado histórico completo");
                }}
              >
                <button
                  type="submit"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Ver desde el inicio
                </button>
              </form>
            ) : null}

            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-transparent px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800 dark:hover:border-amber-500/40 dark:hover:bg-amber-500/10 dark:hover:text-amber-300"
            >
              <LuRotateCcw className="h-3.5 w-3.5" />
              <span>Resetear ganancias</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-teal-200/80 bg-teal-50/50 p-4">
            <p className="text-xs font-medium text-[#0F766E]">
              Ganancias cobradas
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0F766E]">
              {formatCurrency(earnings.periodPayments, currency)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-medium text-slate-600">
              Facturado en clases
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
              {formatCurrency(earnings.periodCharges, currency)}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-4">
            <p className="text-xs font-medium text-amber-800">
              Pendiente a cobrar
            </p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-amber-900">
              {formatCurrency(earnings.totalPending, currency)}
            </p>
            <p className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-300/80">
              Saldo total global
            </p>
          </div>
        </div>
      </section>

      {/* Formulario de pago flexible / adelantado (colapsable) */}
      {openLedgerPanel === "payment" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Registrar pago o pago adelantado
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Admite señas, pagos parciales, totales o{" "}
            <strong>pagos adelantados</strong>: si el alumno entrega dinero por
            adelantado, queda como <strong>Saldo a favor</strong> y se descuenta
            automáticamente a medida que marcás sus clases como dictadas.
          </p>

          <form
            noValidate
            onSubmit={paymentForm.handleSubmit((vals) => {
              const fd = new FormData();
              fd.set("student_id", vals.student_id);
              fd.set("payment_kind", vals.payment_kind);
              fd.set("amount", vals.amount);
              fd.set("occurred_date", vals.occurred_date);
              fd.set("payment_method", vals.payment_method);
              fd.set("note", vals.note);
              startTransition(() => formAction(fd));
              paymentForm.reset({
                student_id: vals.student_id,
                payment_kind: "normal",
                amount: "",
                occurred_date: todayIso,
                payment_method: vals.payment_method,
                note: "",
              });
            })}
            className="mt-5 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Alumno
                </label>
                <select
                  {...paymentForm.register("student_id", {
                    required: "Seleccioná un alumno.",
                  })}
                  className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(paymentForm.formState.errors.student_id)
                  )}`}
                >
                  <option value="">Seleccionar alumno...</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {studentDisplayName(st)}
                      {st.role === "admin" ? " (Admin)" : ""}
                    </option>
                  ))}
                </select>
                <FieldError
                  message={paymentForm.formState.errors.student_id?.message}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Tipo de pago
                </label>
                <select
                  {...paymentForm.register("payment_kind")}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="normal">Pago normal / abono</option>
                  <option value="advance">
                    Pago adelantado / Seña (genera saldo a favor)
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Monto ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Ej. 100000"
                  {...paymentForm.register("amount", {
                    validate: (v) => validatePositiveAmount(v, "El monto"),
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(paymentForm.formState.errors.amount)
                  )}`}
                />
                <FieldError
                  message={paymentForm.formState.errors.amount?.message}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Fecha del pago
                </label>
                <input
                  type="date"
                  {...paymentForm.register("occurred_date", {
                    required: "Indicá la fecha del pago.",
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(paymentForm.formState.errors.occurred_date)
                  )}`}
                />
                <FieldError
                  message={paymentForm.formState.errors.occurred_date?.message}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Medio de pago
                </label>
                <select
                  {...paymentForm.register("payment_method")}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="transferencia">Transferencia</option>
                  <option value="efectivo">Efectivo</option>
                  <option value="ambos">Transferencia y Efectivo</option>
                  <option value="otro">Otro</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Nota aclaratoria (opcional)
                </label>
                <input
                  type="text"
                  placeholder="Ej. Pack 10 hs adelantado"
                  {...paymentForm.register("note")}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0D5F59] disabled:opacity-60"
            >
              {isPending ? "Registrando..." : "Registrar pago"}
            </button>
          </form>
        </section>
      ) : null}

      {/* Formulario de deuda previa / cargo manual (colapsable) */}
      {openLedgerPanel === "charge" ? (
        <section className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Registrar deuda previa o cargo manual
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Usalo para cargar saldos pendientes que el alumno ya debía antes de
            registrarse en AulaSync (ej. clases adeudadas de meses anteriores).
          </p>

          <form
            noValidate
            onSubmit={chargeForm.handleSubmit((vals) => {
              const fd = new FormData();
              fd.set("student_id", vals.student_id);
              fd.set("amount", vals.amount);
              fd.set("occurred_date", vals.occurred_date);
              fd.set("note", vals.note);
              startTransition(() => chargeAction(fd));
              chargeForm.reset({
                student_id: vals.student_id,
                amount: "",
                occurred_date: todayIso,
                note: "",
              });
            })}
            className="mt-5 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Alumno
                </label>
                <select
                  {...chargeForm.register("student_id", {
                    required: "Seleccioná un alumno.",
                  })}
                  className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(chargeForm.formState.errors.student_id)
                  )}`}
                >
                  <option value="">Seleccionar alumno...</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {studentDisplayName(st)}
                      {st.role === "admin" ? " (Admin)" : ""}
                    </option>
                  ))}
                </select>
                <FieldError
                  message={chargeForm.formState.errors.student_id?.message}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Monto adeudado ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Ej. 80000"
                  {...chargeForm.register("amount", {
                    validate: (v) =>
                      validatePositiveAmount(v, "El monto adeudado"),
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(chargeForm.formState.errors.amount)
                  )}`}
                />
                <FieldError
                  message={chargeForm.formState.errors.amount?.message}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Fecha de referencia
                </label>
                <input
                  type="date"
                  {...chargeForm.register("occurred_date", {
                    required: "Indicá una fecha.",
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(chargeForm.formState.errors.occurred_date)
                  )}`}
                />
                <FieldError
                  message={chargeForm.formState.errors.occurred_date?.message}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Motivo / detalle
                </label>
                <input
                  type="text"
                  placeholder="Ej. Clases pendientes previas a AulaSync"
                  {...chargeForm.register("note", {
                    validate: (v) =>
                      validateShortText(v, 3, 200, "El motivo"),
                  })}
                  className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm text-slate-900 ${inputBorderClass(
                    Boolean(chargeForm.formState.errors.note)
                  )}`}
                />
                <FieldError
                  message={chargeForm.formState.errors.note?.message}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isCharging}
              className="rounded-lg bg-amber-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {isCharging ? "Registrando..." : "Registrar deuda previa"}
            </button>
          </form>
        </section>
      ) : null}

      {/* Saldos por alumno */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <span>Saldos por cuenta</span>
            <CountBadge count={balances.length} />
          </h2>
          {selectedStudentId !== "all" ? (
            <button
              type="button"
              onClick={() => setSelectedStudentId("all")}
              className="text-xs font-medium text-[#1E3A8A] hover:underline"
            >
              Ver movimientos de todos
            </button>
          ) : null}
        </div>

        {balances.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            No hay alumnos registrados todavía.
          </p>
        ) : (
          <>
            {/* Vista móvil (< md): tarjetas tocables sin scroll horizontal */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {balances.map((row) => {
                const isSelected = selectedStudentId === row.student.id;
                let badge = {
                  text: "Al día",
                  cls: "bg-teal-50 text-[#0F766E]",
                };
                if (row.balance > 0) {
                  badge = {
                    text: `Debe ${formatCurrency(row.balance, currency)}`,
                    cls: "bg-amber-50 text-amber-800",
                  };
                } else if (row.balance < 0) {
                  badge = {
                    text: `A favor ${formatCurrency(Math.abs(row.balance), currency)}`,
                    cls: "bg-blue-50 text-[#1E3A8A]",
                  };
                }

                return (
                  <li key={row.student.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedStudentId(
                          isSelected ? "all" : row.student.id
                        )
                      }
                      className={
                        isSelected
                          ? "w-full bg-blue-50/50 px-4 py-3.5 text-left transition-colors"
                          : "w-full px-4 py-3.5 text-left transition-colors hover:bg-slate-50"
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-slate-900">
                          <span className="truncate text-sm">
                            {studentDisplayName(row.student)}
                          </span>
                          {row.student.role === "admin" ? (
                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                              Admin
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${badge.cls}`}
                        >
                          {badge.text}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-slate-500">
                        Cargos: {formatCurrency(row.charges, currency)} · Pagos:{" "}
                        <span className="text-[#0F766E]">
                          {formatCurrency(row.payments, currency)}
                        </span>
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Vista escritorio (>= md) intacta */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-6 py-3">Alumno</th>
                    <th className="px-4 py-3 text-right">Cargos</th>
                    <th className="px-4 py-3 text-right">Pagos</th>
                    <th className="px-6 py-3 text-right">Saldo actual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {balances.map((row) => {
                    const isSelected = selectedStudentId === row.student.id;
                    let badge = {
                      text: "Al día",
                      cls: "bg-teal-50 text-[#0F766E]",
                    };
                    if (row.balance > 0) {
                      badge = {
                        text: `Debe ${formatCurrency(row.balance, currency)}`,
                        cls: "bg-amber-50 text-amber-800",
                      };
                    } else if (row.balance < 0) {
                      badge = {
                        text: `A favor ${formatCurrency(Math.abs(row.balance), currency)}`,
                        cls: "bg-blue-50 text-[#1E3A8A]",
                      };
                    }

                    return (
                      <tr
                        key={row.student.id}
                        onClick={() =>
                          setSelectedStudentId(
                            isSelected ? "all" : row.student.id
                          )
                        }
                        className={
                          isSelected
                            ? "cursor-pointer bg-blue-50/50"
                            : "cursor-pointer hover:bg-slate-50"
                        }
                      >
                        <td className="px-6 py-3.5 font-medium text-slate-900">
                          <span className="inline-flex items-center gap-2">
                            <span>{studentDisplayName(row.student)}</span>
                            {row.student.role === "admin" ? (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                Admin
                              </span>
                            ) : null}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700">
                          {formatCurrency(row.charges, currency)}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#0F766E]">
                          {formatCurrency(row.payments, currency)}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-xs font-medium tabular-nums ${badge.cls}`}
                          >
                            {badge.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Movimientos cronológicos */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <span>Movimientos</span>
              <CountBadge count={filteredEntries.length} />
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Libro Mayor cronológico de cargos y pagos
            </p>
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <label
              htmlFor="ledger-student-filter"
              className="shrink-0 text-xs font-medium text-slate-600"
            >
              Filtrar alumno:
            </label>
            <select
              id="ledger-student-filter"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 sm:w-56"
            >
              <option value="all">Todos los alumnos</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {studentDisplayName(st)}
                  {st.role === "admin" ? " (Admin)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            No hay movimientos registrados para este filtro. Los cargos se
            generan al marcar una clase como &quot;Dictada&quot; desde la
            Agenda.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredEntries.map((entry) => {
              const st = studentMap.get(entry.student_id);
              const isCharge = entry.entry_type === "charge";
              return (
                <li key={entry.id} className="space-y-3 px-4 py-3.5 text-sm sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          title={formatDateTimeFull24h(entry.occurred_at)}
                          className="font-mono text-xs text-slate-500 tabular-nums"
                        >
                          {formatDateTimeShort(entry.occurred_at)}
                        </span>
                        <span className="font-medium text-slate-900">
                          {st ? studentDisplayName(st) : "Alumno"}
                        </span>
                        <span
                          className={
                            isCharge
                              ? "rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                              : "rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-[#0F766E]"
                          }
                        >
                          {isCharge ? "Clase dictada" : "Pago / Abono"}
                        </span>
                      </div>
                      {entry.note ? (
                        <p className="text-xs text-slate-500">
                          {formatLedgerNoteDisplay(entry.note)}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-sm font-semibold tabular-nums ${
                          isCharge ? "text-slate-900" : "text-[#0F766E]"
                        }`}
                      >
                        {isCharge ? (
                          <LuArrowUpRight
                            className="h-3.5 w-3.5 text-slate-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <LuArrowDownLeft
                            className="h-3.5 w-3.5 text-[#0F766E]"
                            aria-hidden="true"
                          />
                        )}
                        <span>
                          {isCharge ? "+" : "−"}
                          {formatCurrency(Number(entry.amount), currency)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setVoidingEntryId(entry.id)}
                        className="min-h-8 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 md:min-h-0 md:rounded md:px-2 md:py-1"
                      >
                        Anular
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmModal
        open={confirmingReset}
        title="¿Resetear el contador de ganancias a $0?"
        description="Esta acción inicia un nuevo período contable a partir de ahora. No borra ningún movimiento histórico, saldo de alumno ni reporte Excel, y podés volver a ver el total histórico en cualquier momento."
        confirmLabel="Confirmar reset a $0"
        variant="warning"
        onCancel={() => setConfirmingReset(false)}
        formAction={async () => {
          await resetEarningsPeriodByAdmin();
          setConfirmingReset(false);
          toast.success("Período de ganancias reiniciado a $0", {
            description: "Los saldos e historial de alumnos permanecen intactos.",
          });
        }}
      />

      {(() => {
        const voidEntry = voidingEntryId
          ? entries.find((e) => e.id === voidingEntryId) ?? null
          : null;
        const voidStudent = voidEntry
          ? studentMap.get(voidEntry.student_id)
          : undefined;
        const voidIsCharge = voidEntry?.entry_type === "charge";
        return (
          <ConfirmModal
            open={Boolean(voidEntry)}
            title={`¿Anular este movimiento de ${
              voidEntry
                ? formatCurrency(Number(voidEntry.amount), currency)
                : ""
            }?`}
            description={
              voidEntry ? (
                <>
                  Se eliminará{" "}
                  <strong>
                    {voidIsCharge ? "el cargo por clase" : "el pago registrado"}
                  </strong>{" "}
                  de{" "}
                  <strong>
                    {voidStudent ? studentDisplayName(voidStudent) : "Alumno"}
                  </strong>{" "}
                  y su saldo se recalculará automáticamente.
                </>
              ) : null
            }
            confirmLabel="Confirmar anulación"
            variant="danger"
            isPending={isVoiding}
            onCancel={() => setVoidingEntryId(null)}
            formAction={(fd) => {
              setVoidingEntryId(null);
              voidAction(fd);
            }}
          >
            <input type="hidden" name="id" value={voidEntry?.id ?? ""} />
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Motivo opcional
                </label>
                <input
                  name="reason"
                  type="text"
                  placeholder="Ej. Error de carga, pago duplicado"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-[#2A3547] dark:bg-[#0E131B] dark:text-white"
                />
              </div>
              {voidStudent?.email ? (
                <ToggleChip
                  variant="card"
                  name="notify_student"
                  defaultChecked={!voidIsCharge}
                >
                  Notificar por correo a {voidStudent.email} sobre esta
                  anulación
                </ToggleChip>
              ) : null}
            </div>
          </ConfirmModal>
        );
      })()}
    </div>
  );
}
