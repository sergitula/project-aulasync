"use client";

import { useEffect, type ReactNode } from "react";
import {
  LuCircleCheck,
  LuTrash2,
  LuTriangleAlert,
  LuX,
} from "react-icons/lu";

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "warning" | "danger";
  isPending?: boolean;
  confirmDisabled?: boolean;
  onConfirm?: () => void;
  onCancel: () => void;
  formAction?: (formData: FormData) => void;
  children?: ReactNode;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "primary",
  isPending = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  formAction,
  children,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        onCancel();
      }
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, isPending, onCancel]);

  if (!open) return null;

  const iconWrapperCls =
    variant === "danger"
      ? "bg-red-500/15 text-red-600 dark:text-red-400"
      : variant === "warning"
        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
        : "bg-emerald-500/15 text-emerald-600 dark:text-[#6EE7B7]";

  const confirmBtnCls =
    variant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:text-white dark:hover:bg-red-500"
      : variant === "warning"
        ? "bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-[#11161F] dark:hover:bg-amber-400"
        : "bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-[#6EE7B7] dark:text-[#052E22] dark:hover:bg-[#34D399]";

  const Icon =
    variant === "danger"
      ? LuTrash2
      : variant === "warning"
        ? LuTriangleAlert
        : LuCircleCheck;

  const content = (
    <>
      <div className="flex items-start gap-3.5">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconWrapperCls}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {title}
          </h3>
          {description ? (
            <div className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {description}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => {
            if (!isPending) onCancel();
          }}
          aria-label="Cerrar ventana"
          className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-[#1A2230] dark:hover:text-slate-200"
        >
          <LuX className="h-4.5 w-4.5" />
        </button>
      </div>

      {children ? <div className="mt-4">{children}</div> : null}

      <div className="mt-6 flex flex-wrap justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-[#2A3547] dark:bg-[#151C28] dark:text-slate-200 dark:hover:bg-[#1A2230]"
        >
          {cancelLabel}
        </button>
        <button
          type={formAction ? "submit" : "button"}
          onClick={formAction ? undefined : onConfirm}
          disabled={isPending || confirmDisabled}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 ${confirmBtnCls}`}
        >
          {isPending ? "Procesando..." : confirmLabel}
        </button>
      </div>
    </>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Fondo oscuro con blur */}
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
        onClick={() => {
          if (!isPending) onCancel();
        }}
      />

      {/* Caja del modal */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-[#222C3A] dark:bg-[#11161F]">
        {formAction ? <form action={formAction}>{content}</form> : content}
      </div>
    </div>
  );
}
