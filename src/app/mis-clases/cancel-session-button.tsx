"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/confirm-modal";
import { cancelOwnBookingSessionAction } from "./actions";

export function CancelSessionButton({
  sessionGroupId,
  summary,
}: {
  sessionGroupId: string;
  summary: string;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-red-200 px-3.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
      >
        Cancelar clase
      </button>

      <ConfirmModal
        open={open}
        title="¿Cancelar esta reserva?"
        description={
          <>
            Vas a cancelar tu clase de <strong>{summary}</strong>. Tu lugar se
            liberará al instante en la grilla para otro alumno.
          </>
        }
        confirmLabel="Sí, cancelar reserva"
        cancelLabel="Mantener turno"
        variant="danger"
        isPending={isPending}
        onCancel={() => setOpen(false)}
        formAction={(fd) => {
          startTransition(async () => {
            await cancelOwnBookingSessionAction(fd);
            setOpen(false);
            toast.success("Reserva cancelada", {
              description: "Tu lugar se liberó al instante en la grilla.",
            });
          });
        }}
      >
        <input type="hidden" name="session_group_id" value={sessionGroupId} />
      </ConfirmModal>
    </>
  );
}
