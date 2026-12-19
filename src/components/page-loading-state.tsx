import {
  LuBookOpen,
  LuCalendarDays,
  LuFileSpreadsheet,
  LuGraduationCap,
  LuLayoutDashboard,
  LuSettings,
  LuTag,
  LuUser,
  LuUsers,
  LuWallet,
} from "react-icons/lu";

export type LoadingIconName =
  | "calendar"
  | "pricing"
  | "classes"
  | "wallet"
  | "profile"
  | "dashboard"
  | "students"
  | "subjects"
  | "reports"
  | "settings";

const ICONS = {
  calendar: LuCalendarDays,
  pricing: LuTag,
  classes: LuGraduationCap,
  wallet: LuWallet,
  profile: LuUser,
  dashboard: LuLayoutDashboard,
  students: LuUsers,
  subjects: LuBookOpen,
  reports: LuFileSpreadsheet,
  settings: LuSettings,
};

export function PageLoadingState({
  icon = "calendar",
  title = "Cargando...",
  subtitle = "Preparando la información actualizada",
}: {
  icon?: LoadingIconName;
  title?: string;
  subtitle?: string;
}) {
  const Icon = ICONS[icon];

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] w-full flex-col items-center justify-center px-4 py-16 text-center"
    >
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 animate-spin rounded-full border-2 border-slate-200 border-t-[#1E3A8A] dark:border-slate-800 dark:border-t-[#6EE7B7]"
        />
        <span className="flex h-15 w-15 items-center justify-center rounded-full bg-emerald-500/12 text-[#1E3A8A] dark:text-[#6EE7B7]">
          <Icon className="h-8 w-8" />
        </span>
      </div>
      <p className="mt-5 text-base font-semibold tracking-tight text-slate-900">
        {title}
      </p>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
    </div>
  );
}
