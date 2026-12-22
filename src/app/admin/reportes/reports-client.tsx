"use client";

import { useState } from "react";
import { LuCalendar, LuCheck, LuChevronDown, LuDownload } from "react-icons/lu";
import { addDaysIso } from "@/lib/date-utils";
import { formatIsoDateShort } from "@/lib/format-utils";

type ReportId = "integral" | "horarios" | "cuenta-corriente";

const REPORT_OPTIONS: Array<{
  id: ReportId;
  badge: string;
  recommended?: boolean;
  title: string;
  buttonLabel: string;
  endpoint: string;
  bullets: Array<{ bold?: string; text: string }>;
}> = [
  {
    id: "integral",
    badge: "Recomendado · 3 hojas",
    recommended: true,
    title: "Reporte Integral del Docente",
    buttonLabel: "Descargar Reporte Integral",
    endpoint: "/api/admin/reportes/integral",
    bullets: [
      {
        bold: "Agenda Semanal",
        text: "con grilla Lunes–Sábado y suma de horas.",
      },
      {
        bold: "Alumnos y Pagos",
        text: "con modalidad, estado de pago y notas.",
      },
      {
        bold: "Panel Resumen",
        text: "con fórmulas vivas de Excel y KPIs.",
      },
    ],
  },
  {
    id: "horarios",
    badge: "1 hoja",
    title: "Horarios y Clases",
    buttonLabel: "Descargar Horarios y Clases",
    endpoint: "/api/admin/reportes/horarios",
    bullets: [
      {
        text: "Fecha, horario, duración y turno de cada sesión registrada.",
      },
      {
        text: "Datos del alumno, correo, WhatsApp, materias y grupo o tema.",
      },
      {
        text: "Estado de cada reserva y marca de excepción si aplica.",
      },
    ],
  },
  {
    id: "cuenta-corriente",
    badge: "2 hojas",
    title: "Pagos y Cuenta Corriente",
    buttonLabel: "Descargar Pagos y Cuenta Corriente",
    endpoint: "/api/admin/reportes/cuenta-corriente",
    bullets: [
      {
        bold: "Resumen de Saldos",
        text: "con cargos, abonos y saldo por alumno.",
      },
      {
        bold: "Libro Mayor",
        text: "con el detalle cronológico de movimientos.",
      },
      {
        text: "Ideal para auditoría contable o respaldo del período elegido.",
      },
    ],
  },
];

export function ReportsClient({ todayIso }: { todayIso: string }) {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [showCustomDates, setShowCustomDates] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReportId>("integral");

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

  const activeReport =
    REPORT_OPTIONS.find((r) => r.id === selectedReport) ?? REPORT_OPTIONS[0];

  return (
    <div className="space-y-6">
      {/* Barra compacta de período con cápsula segmentada */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold text-slate-600">
              Período:
            </span>
            <div className="no-scrollbar inline-flex flex-nowrap gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => {
                  setFromDate("");
                  setToDate("");
                }}
                className={
                  isAll
                    ? "shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                    : "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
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
                    ? "shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                    : "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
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
                    ? "shrink-0 whitespace-nowrap rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white"
                    : "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                }
              >
                Últimos 30 días
              </button>
            </div>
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
            Rango activo para la descarga:{" "}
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

      {/* Tarjetas seleccionables (Opción B) */}
      <section
        role="radiogroup"
        aria-label="Seleccionar reporte Excel"
        className="grid gap-4 md:grid-cols-3"
      >
        {REPORT_OPTIONS.map((report) => {
          const isSelected = selectedReport === report.id;
          return (
            <button
              key={report.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => setSelectedReport(report.id)}
              className={`flex flex-col rounded-2xl border-2 bg-white p-5 text-left transition-all sm:p-6 ${
                isSelected
                  ? "border-emerald-500/70 shadow-sm ring-1 ring-emerald-500/20 dark:border-[#6EE7B7]/70 dark:ring-[#6EE7B7]/25"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={
                    report.recommended
                      ? "inline-block rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:text-[#6EE7B7]"
                      : "inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
                  }
                >
                  {report.badge}
                </span>

                <span
                  aria-hidden="true"
                  className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    isSelected
                      ? "border-emerald-600 bg-emerald-600 text-white dark:border-[#6EE7B7] dark:bg-[#6EE7B7] dark:text-[#052E22]"
                      : "border-slate-300 bg-transparent"
                  }`}
                >
                  {isSelected ? <LuCheck className="h-3 w-3 stroke-[3]" /> : null}
                </span>
              </div>

              <h2 className="mt-3 text-base font-semibold text-slate-900 sm:text-lg">
                {report.title}
              </h2>

              <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                {report.bullets.map((b, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                        isSelected
                          ? "bg-emerald-500 dark:bg-[#6EE7B7]"
                          : "bg-slate-400"
                      }`}
                    />
                    <span>
                      {b.bold ? <strong>{b.bold} </strong> : null}
                      {b.text}
                    </span>
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </section>

      {/* Botón único centrado de descarga */}
      <div className="flex flex-col items-center gap-2 pt-1">
        <a
          href={`${activeReport.endpoint}${query}`}
          download
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#0D5F59]"
        >
          <LuDownload className="h-4 w-4" />
          <span>{activeReport.buttonLabel}</span>
        </a>
        <p className="text-xs text-slate-500">
          Se descargará en formato Excel (.xlsx)
          {fromDate || toDate ? " con el período filtrado." : " con todo el historial."}
        </p>
      </div>
    </div>
  );
}
