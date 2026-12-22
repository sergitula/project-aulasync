export function CountBadge({
  count,
  active = false,
  className = "",
}: {
  count: number | string;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
        active
          ? "bg-white/20 text-current dark:bg-[#052E22]/20"
          : "bg-slate-200/75 text-slate-700 dark:bg-slate-700/60 dark:text-slate-200"
      } ${className}`.trim()}
    >
      {count}
    </span>
  );
}
