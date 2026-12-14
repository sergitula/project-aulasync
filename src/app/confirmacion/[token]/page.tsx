import { Suspense } from "react";
import Link from "next/link";
import { formatIsoDateLong } from "@/lib/date-utils";

async function ConfirmationResultContent({
  searchParams,
}: {
  searchParams: Promise<{
    result?: string;
    date?: string;
    start?: string;
    end?: string;
    subjects?: string;
  }>;
}) {
  const params = await searchParams;
  const result = params.result ?? "invalid";
  const dateLabel = params.date ? formatIsoDateLong(params.date) : null;
  const timeLabel =
    params.start && params.end ? `${params.start} a ${params.end}` : null;

  let badge = { text: "Aviso", cls: "bg-slate-100 text-slate-700" };
  let title = "Enlace no válido";
  let description =
    "No pudimos procesar esta solicitud. Verificá que el enlace del correo esté completo.";

  if (result === "confirmed") {
    badge = { text: "Asistencia confirmada", cls: "bg-teal-50 text-[#0F766E]" };
    title = "¡Gracias por confirmar tu asistencia!";
    description =
      "Tu lugar quedó confirmado en la agenda del docente. Te esperamos en el horario acordado.";
  } else if (result === "cancelled") {
    badge = { text: "Cupo liberado", cls: "bg-amber-50 text-amber-800" };
    title = "Tu turno fue cancelado";
    description =
      "Liberamos tu lugar al instante en la grilla pública para que otro alumno pueda aprovecharlo. Esta cancelación no genera ningún cargo.";
  } else if (result === "already_closed") {
    badge = { text: "Turno ya procesado", cls: "bg-slate-100 text-slate-700" };
    title = "Esta clase ya no se encuentra activa";
    description =
      "El turno ya había sido cancelado anteriormente o marcado como finalizado.";
  } else if (result === "not_found") {
    badge = { text: "No encontrado", cls: "bg-red-50 text-red-700" };
    title = "No encontramos esta reserva";
    description = "El enlace de confirmación no corresponde a una reserva vigente.";
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <span
          className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${badge.cls}`}
        >
          {badge.text}
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">{description}</p>
      </div>

      {dateLabel || timeLabel || params.subjects ? (
        <div className="space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          {dateLabel ? (
            <p className="capitalize">
              <span className="font-medium text-slate-900">Fecha:</span>{" "}
              {dateLabel}
            </p>
          ) : null}
          {timeLabel ? (
            <p>
              <span className="font-medium text-slate-900">Horario:</span>{" "}
              <span className="font-mono">{timeLabel}</span>
            </p>
          ) : null}
          {params.subjects ? (
            <p>
              <span className="font-medium text-slate-900">Materia(s):</span>{" "}
              {params.subjects}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3 pt-2">
        <Link
          href="/horarios"
          className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172554]"
        >
          Ver horarios disponibles
        </Link>
        <Link
          href="/mis-clases"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Ir a mis clases
        </Link>
      </div>
    </div>
  );
}

export default function ConfirmationResultPage({
  searchParams,
}: {
  searchParams: Promise<{
    result?: string;
    date?: string;
    start?: string;
    end?: string;
    subjects?: string;
  }>;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <p className="mb-6 text-sm font-semibold text-[#1E3A8A]">AulaSync</p>
        <Suspense
          fallback={<div className="h-32 rounded-xl bg-slate-100" />}
        >
          <ConfirmationResultContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
