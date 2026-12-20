"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

export interface ToastableActionState {
  error?: string;
  success?: string;
}

function splitMessage(raw: string, fallbackTitle?: string): {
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

export function useActionToast(
  state: ToastableActionState | null | undefined,
  options?: {
    successTitle?: string;
    errorTitle?: string;
  }
) {
  const lastStateRef = useRef<ToastableActionState | null | undefined>(state);

  useEffect(() => {
    if (!state || state === lastStateRef.current) return;
    lastStateRef.current = state;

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
  }, [state, options?.successTitle, options?.errorTitle]);
}
