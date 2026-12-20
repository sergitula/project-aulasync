"use client";

import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { LuCheck } from "react-icons/lu";

export interface ToggleChipProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> {
  ref?: Ref<HTMLInputElement>;
  children: ReactNode;
  variant?: "pill" | "card";
  tone?: "default" | "danger";
  labelClassName?: string;
}

export function ToggleChip({
  ref,
  children,
  variant = "pill",
  tone = "default",
  labelClassName = "",
  className: _unusedClassName,
  ...inputProps
}: ToggleChipProps) {
  void _unusedClassName;

  const isDanger = tone === "danger";

  const containerCls =
    variant === "card"
      ? isDanger
        ? "group flex cursor-pointer items-start gap-2.5 rounded-xl border border-red-300/70 bg-red-500/5 px-3.5 py-2.5 text-xs font-medium text-red-900 transition-colors hover:bg-red-500/10 has-[:checked]:border-red-500/70 has-[:checked]:bg-red-500/15 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-500/40 dark:border-red-500/35 dark:bg-red-950/20 dark:text-red-200 dark:has-[:checked]:border-red-400/70 dark:has-[:checked]:bg-red-500/20"
        : "group flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DDD8CE] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#1F2937] transition-colors hover:bg-[#F3F0EA] has-[:checked]:border-emerald-500/50 has-[:checked]:bg-emerald-500/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-500/40 dark:border-[#222C3A] dark:bg-[#11161F] dark:text-slate-200 dark:hover:bg-[#161E29] dark:has-[:checked]:border-[#6EE7B7]/45 dark:has-[:checked]:bg-[#6EE7B7]/10"
      : isDanger
        ? "group inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border border-red-300/70 bg-red-500/5 px-3 py-1.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-500/10 has-[:checked]:border-red-500/70 has-[:checked]:bg-red-500/15 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-red-500/40 dark:border-red-500/35 dark:text-red-200"
        : "group inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border border-[#DDD8CE] bg-[#F3F0EA] px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-[#ECE8DF] has-[:checked]:border-emerald-500/50 has-[:checked]:bg-emerald-500/14 has-[:checked]:text-emerald-900 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-500/40 dark:border-[#222C3A] dark:bg-[#161E29] dark:text-slate-300 dark:hover:bg-[#1D2736] dark:has-[:checked]:border-[#6EE7B7]/45 dark:has-[:checked]:bg-[#6EE7B7]/14 dark:has-[:checked]:text-[#6EE7B7]";

  const boxCls = isDanger
    ? "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-red-400/70 bg-[#FAF8F5] text-transparent transition-colors peer-checked:border-red-600 peer-checked:bg-red-600 peer-checked:text-white dark:border-red-400/50 dark:bg-[#0D121A] dark:peer-checked:border-red-500 dark:peer-checked:bg-red-500"
    : variant === "card"
      ? "mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border border-[#CCC5B9] bg-[#FAF8F5] text-transparent transition-colors peer-checked:border-[#0F766E] peer-checked:bg-[#0F766E] peer-checked:text-white dark:border-slate-600 dark:bg-[#0D121A] dark:peer-checked:border-[#6EE7B7] dark:peer-checked:bg-[#6EE7B7] dark:peer-checked:text-[#052E22]"
      : "flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#CCC5B9] bg-[#FAF8F5] text-transparent transition-colors peer-checked:border-[#0F766E] peer-checked:bg-[#0F766E] peer-checked:text-white dark:border-slate-600 dark:bg-[#0D121A] dark:peer-checked:border-[#6EE7B7] dark:peer-checked:bg-[#6EE7B7] dark:peer-checked:text-[#052E22]";

  return (
    <label className={`${containerCls} ${labelClassName}`.trim()}>
      <input
        ref={ref}
        type="checkbox"
        className="peer sr-only"
        {...inputProps}
      />
      <span aria-hidden="true" className={boxCls}>
        <LuCheck className="h-3 w-3 stroke-[3]" />
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}
