"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

export interface ToastableActionState {
  error?: string;
  success?: string;
}

export interface ActionToastOptions {
  successTitle?: string;
  errorTitle?: string;
}

function splitMessage(
  raw: string,
  fallbackTitle?: string
): {
  title: string;
  description?: string;
} {
  const clean = raw.trim();
  const dotIdx = clean.indexOf(". ");
  if (dotIdx > 0 && dotIdx < clean.length - 2) {
    return {
      title: clean.slice(0, dotIdx),
      description: clean.slice(dotIdx + 2),
    };
  }
  if (fallbackTitle && clean.length > 64) {
    return {
      title: fallbackTitle,
      description: clean,
    };
  }
  return { title: clean };
}

export function showActionResultToast(
  state: ToastableActionState | null | undefined,
  options?: ActionToastOptions
) {
  if (!state) return;

  if (state.error) {
    const { title, description } = splitMessage(
      state.error,
      options?.errorTitle
    );
    toast.error(title, description ? { description } : undefined);
  } else if (state.success) {
    const { title, description } = splitMessage(
      state.success,
      options?.successTitle
    );
    toast.success(title, description ? { description } : undefined);
  }
}

/**
 * Envuelve una Server Action usada con useActionState para emitir el toast
 * inmediatamente al resolverse en cliente, garantizando que aparezca incluso
 * si la fila o el modal se desmontan en la misma transición tras revalidatePath.
 */
export function withActionToast<TState extends ToastableActionState>(
  action: (prevState: TState, formData: FormData) => Promise<TState>,
  options?: ActionToastOptions
) {
  return async (prevState: TState, formData: FormData): Promise<TState> => {
    try {
      const result = await action(prevState, formData);
      showActionResultToast(result, options);
      return result;
    } catch {
      toast.error(options?.errorTitle ?? "Ocurrió un error inesperado", {
        description: "Intentá nuevamente en unos segundos.",
      });
      return prevState;
    }
  };
}

export function useActionToast(
  state: ToastableActionState | null | undefined,
  options?: ActionToastOptions
) {
  const lastStateRef = useRef<ToastableActionState | null | undefined>(state);
  const successTitle = options?.successTitle;
  const errorTitle = options?.errorTitle;

  useEffect(() => {
    if (!state || state === lastStateRef.current) return;
    lastStateRef.current = state;
    showActionResultToast(state, { successTitle, errorTitle });
  }, [state, successTitle, errorTitle]);
}
