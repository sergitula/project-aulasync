"use client";

import { useState } from "react";
import { LuCalendar, LuChevronDown } from "react-icons/lu";
import { addDaysIso } from "@/lib/date-utils";
import { formatIsoDateShort } from "@/lib/format-utils";

export function ReportsClient({ todayIso }: { todayIso: string }) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showCustomDates, setShowCustomDates] = useState(false);

  const monthStart = `${todayIso.slice(0, 7)}-01`;
  const last30Start = addDaysIso(todayIso, -30);

  function buildQuery() {
    const params = new URLSearchParams();
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    const qs = params.toString();
    return qs ? `?${qs}` : "";
  }

  const query = buildQuery();

  const isAll = !fromDate && !toDate;
  const isThisMonth = fromDate === monthStart && toDate === todayIso;
  const isLast30 = fromDate === last30Start && toDate === todayIso;

  return (
    <div className="space-y-6">
      {/* Barra compacta de período */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Período:
            </span>
            <button
              type="button"
              onClick={() => {
                setFromDate("");
                setToDate("");
              }}
              className={
                isAll
                  ? "rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              }
            >
              Todo el historial
            </button>
            <button
              type="button"
              onClick={() => {
                setFromDate(monthStart);
                setToDate(todayIso);
              }}
              className={
                isThisMonth
                  ? "rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              }
            >
              Este mes
            </button>
            <button
              type="button"
              onClick={() => {
                setFromDate(last30Start);
                setToDate(todayIso);
              }}
              className={
                isLast30
                  ? "rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              }
            >
              Últimos 30 días
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomDates((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LuCalendar className="h-3.5 w-3.5" />
            <span className="tabular-nums">
              {fromDate || toDate
                ? `${fromDate ? formatIsoDateShort(fromDate) : "Inicio"} → ${toDate ? formatIsoDateShort(toDate) : "Hoy"}`
                : "Fechas personalizadas"}
            </span>
            <LuChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                showCustomDates ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {fromDate || toDate ? (
          <p className="mt-2.5 text-xs text-slate-500">
            Rango activo para las descargas:{" "}
            <strong className="font-mono font-semibold tabular-nums text-slate-700">
              {fromDate ? formatIsoDateShort(fromDate) : "Inicio"} →{" "}
              {toDate ? formatIsoDateShort(toDate) : "Hoy"}
            </strong>
          </p>
        ) : null}

        {showCustomDates ? (
          <div className="mt-4 grid max-w-md gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Desde fecha
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Hasta fecha
              </label>
              <input
                type="date"
                value={toDate}
                min={fromDate || undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Reportes descargables */}
      <section className="grid gap-6 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border-2 border-emerald-500/35 bg-white p-6 shadow-xs">
          <div className="space-y-2.5">
            <span className="inline-block rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:text-[#6EE7B7]">
              Recomendado · 3 hojas
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              Reporte Integral del Docente
            </h2>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
                <span>
                  <strong>Agenda Semanal</strong> con grilla Lunes–Sábado y suma
                  de horas.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
                <span>
                  <strong>Alumnos y Pagos</strong> con modalidad, estado de pago
                  y notas.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
                <span>
                  <strong>Panel Resumen</strong> con fórmulas vivas de Excel y
                  KPIs.
                </span>
              </li>
            </ul>
          </div>
          <div className="mt-auto pt-6">
            <a
              href={`/api/admin/reportes/integral${query}`}
              download
              className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0D5F59]"
            >
              Descargar integral
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="space-y-2.5">
            <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              1 hoja
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              Horarios y Clases
            </h2>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>
                  Fecha, horario, duración y turno de cada sesión registrada.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>
                  Datos del alumno, correo, WhatsApp, materias y grupo o tema.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>
                  Estado de cada reserva y marca de excepción si aplica.
                </span>
              </li>
            </ul>
          </div>
          <div className="mt-auto pt-6">
            <a
              href={`/api/admin/reportes/horarios${query}`}
              download
              className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
            >
              Descargar horarios
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="space-y-2.5">
            <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              2 hojas
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              Pagos y Cuenta Corriente
            </h2>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>
                  <strong>Resumen de Saldos</strong> con cargos, abonos y saldo
                  por alumno.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>
                  <strong>Libro Mayor</strong> con el detalle cronológico de
                  movimientos.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <span>
                  Ideal para auditoría contable o respaldo del período elegido.
                </span>
              </li>
            </ul>
          </div>
          <div className="mt-auto pt-6">
            <a
              href={`/api/admin/reportes/cuenta-corriente${query}`}
              download
              className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
            >
              Descargar cuenta corriente
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
