"use client";

import { useState } from "react";
import { LuCalendar, LuChevronDown } from "react-icons/lu";
import { addDaysIso } from "@/lib/date-utils";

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
            <span>
              {fromDate || toDate
                ? `${fromDate || "Inicio"} → ${toDate || "Hoy"}`
                : "Fechas personalizadas"}
            </span>
            <LuChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                showCustomDates ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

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
        <div className="flex flex-col justify-between rounded-2xl border-2 border-emerald-500/30 bg-white p-6 shadow-xs">
          <div className="space-y-2">
            <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
              Recomendado · Excel (.xlsx · 3 hojas)
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              Reporte Integral del Docente
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Planilla completa con fórmulas vivas de Excel en 3 hojas:{" "}
              <strong>Agenda Semanal</strong> (grilla Lunes–Sábado con resumen de
              horas), <strong>Alumnos y Pagos</strong> (horas dictadas,
              modalidad, estado de pago, último tema y notas) y{" "}
              <strong>Panel Resumen</strong> con KPIs.
            </p>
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
          <div className="space-y-2">
            <span className="inline-block rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-[#1E3A8A]">
              Reporte 1 · Excel (.xlsx)
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              Horarios y Clases
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Incluye cada sesión con fecha, horario, duración, turno, alumno,
              correo, WhatsApp, materia(s), grupo/tema, indicador de excepción y
              estado (Reservada, Confirmada, Cancelada, Dictada o No dictada).
            </p>
          </div>
          <div className="mt-auto pt-6">
            <a
              href={`/api/admin/reportes/horarios${query}`}
              download
              className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554]"
            >
              Descargar horarios
            </a>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="space-y-2">
            <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-[#0F766E]">
              Reporte 2 · Excel (.xlsx · 2 hojas)
            </span>
            <h2 className="text-lg font-semibold text-slate-900">
              Pagos y Cuenta Corriente
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Organizado en dos hojas: <strong>Resumen de Saldos</strong> por
              alumno (total dictadas, total pagos y saldo actual) y{" "}
              <strong>Libro Mayor</strong> con el detalle cronológico de todos
              los cargos y abonos.
            </p>
          </div>
          <div className="mt-auto pt-6">
            <a
              href={`/api/admin/reportes/cuenta-corriente${query}`}
              download
              className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg bg-[#0F766E] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0D5F59]"
            >
              Descargar cuenta corriente
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
