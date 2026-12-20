"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LuEllipsis, LuX } from "react-icons/lu";

export interface MobileActionItem {
  id: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  variant?: "default" | "danger";
  disabled?: boolean;
  hidden?: boolean;
  onSelect: () => void;
}

interface MobileActionSheetProps {
  title: string;
  subtitle?: string;
  triggerLabel?: string;
  items: MobileActionItem[];
}

export function MobileActionSheet({
  title,
  subtitle,
  triggerLabel = "Más acciones",
  items,
}: MobileActionSheetProps) {
  const [open, setOpen] = useState(false);

  const visibleItems = items.filter((item) => !item.hidden);
  const regularItems = visibleItems.filter((item) => item.variant !== "danger");
  const dangerItems = visibleItems.filter((item) => item.variant === "danger");

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 active:scale-95 md:hidden"
      >
        <LuEllipsis className="h-4.5 w-4.5" />
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[1px] md:hidden"
              role="dialog"
              aria-modal="true"
              aria-label={title}
              onClick={() => setOpen(false)}
            >
              <div
                className="w-full max-w-md rounded-t-2xl border-t border-slate-200 bg-white px-4 pt-3 pb-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300" />

                <div className="mb-3 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-slate-900">
                      {title}
                    </h3>
                    {subtitle ? (
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {subtitle}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Cerrar menú"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <LuX className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {regularItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.disabled}
                      onClick={() => {
                        setOpen(false);
                        item.onSelect();
                      }}
                      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-100 disabled:opacity-50"
                    >
                      {item.icon ? (
                        <span className="shrink-0 text-slate-500">
                          {item.icon}
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.label}</span>
                        {item.description ? (
                          <span className="block truncate text-[11px] font-normal text-slate-500">
                            {item.description}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}

                  {regularItems.length > 0 && dangerItems.length > 0 ? (
                    <div className="my-2 border-t border-slate-100" />
                  ) : null}

                  {dangerItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={item.disabled}
                      onClick={() => {
                        setOpen(false);
                        item.onSelect();
                      }}
                      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-red-700 transition-colors hover:bg-red-50 active:bg-red-50 disabled:opacity-50"
                    >
                      {item.icon ? (
                        <span className="shrink-0 text-red-700">
                          {item.icon}
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{item.label}</span>
                        {item.description ? (
                          <span className="block truncate text-[11px] font-normal text-red-700/80">
                            {item.description}
                          </span>
                        ) : null}
                      </span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-4 flex min-h-11 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancelar
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
