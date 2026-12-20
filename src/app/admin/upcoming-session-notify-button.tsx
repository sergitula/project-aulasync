"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LuBell, LuCircleCheck, LuClock } from "react-icons/lu";
import { useActionToast } from "@/lib/use-action-toast";
import {
  sendSingleSessionReminderByAdmin,
  type ScheduleActionState,
} from "@/app/admin/horarios/actions";

export function UpcomingSessionNotifyButton({
  sessionGroupId,
  status,
  confirmationSentAt,
  hasEmail,
}: {
  sessionGroupId: string;
  status: "booked" | "confirmed";
  confirmationSentAt: string | null;
  hasEmail: boolean;
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState<
    ScheduleActionState,
    FormData
  >(sendSingleSessionReminderByAdmin, {});

  useActionToast(state, {
    successTitle: "Recordatorio enviado",
    errorTitle: "No se pudo notificar",
  });

  useEffect(() => {
    if (state.success) {
      router.refresh();
    }
  }, [state.success, router]);

  if (status === "confirmed") {
    return (
      <div className="flex shrink-0 items-center gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-[#6EE7B7]">
          <LuCircleCheck className="h-3.5 w-3.5" />
          Confirmado ✓
        </span>
        <button
          type="button"
          disabled
          className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-400 opacity-60"
        >
          Notificado
        </button>
      </div>
    );
  }

  const waitingConfirmation = Boolean(state.success) || Boolean(confirmationSentAt);

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        {waitingConfirmation ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
            <LuClock className="h-3 w-3" />
            Esperando confirmación
          </span>
        ) : (
          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
            Sin notificar
          </span>
        )}

        {hasEmail ? (
          <form action={formAction}>
            <input
              type="hidden"
              name="session_group_id"
              value={sessionGroupId}
            />
            <button
              type="submit"
              disabled={isPending}
              className={
                waitingConfirmation
                  ? "inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                  : "inline-flex items-center gap-1 rounded-lg bg-[#1E3A8A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#172554] disabled:opacity-60"
              }
            >
              <LuBell className="h-3 w-3" />
              <span>
                {isPending
                  ? "Enviando..."
                  : waitingConfirmation
                    ? "Reenviar"
                    : "Notificar alumno"}
              </span>
            </button>
          </form>
        ) : (
          <span className="text-[11px] text-slate-400">Sin correo</span>
        )}
      </div>
    </div>
  );
}
