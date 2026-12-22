"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LuArrowLeftRight,
  LuBookOpen,
  LuCalendarDays,
  LuChevronDown,
  LuFileSpreadsheet,
  LuGraduationCap,
  LuLayoutDashboard,
  LuLogOut,
  LuMenu,
  LuMoon,
  LuCalendarOff,
  LuSettings,
  LuShieldAlert,
  LuSun,
  LuTag,
  LuUser,
  LuUsers,
  LuWallet,
  LuX,
} from "react-icons/lu";
import { formatIsoDateShort } from "@/lib/format-utils";
import { signOut, toggleAdminViewModeAction } from "@/app/auth/actions";

const THEME_KEY = "aulasync.theme";
const THEME_EVENT = "aulasync:theme-change";

function subscribeTheme(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(THEME_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(THEME_EVENT, cb);
  };
}

function getThemeSnapshot(): "dark" | "light" {
  try {
    return window.localStorage.getItem(THEME_KEY) === "light"
      ? "light"
      : "dark";
  } catch {
    return "dark";
  }
}

function getThemeServerSnapshot(): "dark" | "light" {
  return "dark";
}

export interface AppNavbarClientProps {
  role: "guest" | "student" | "admin";
  profileCompleted: boolean;
  activePath: string;
  displayName: string | null;
  email: string | null;
  avatarUrl: string | null;
  canSwitchView?: boolean;
  viewingAsStudent?: boolean;
  maintenanceEnabled?: boolean;
  recessEnabled?: boolean;
  recessReturnDate?: string | null;
}

const ADMIN_ITEMS = [
  { href: "/admin", label: "Resumen", icon: LuLayoutDashboard },
  { href: "/admin/horarios", label: "Agenda", icon: LuCalendarDays },
  { href: "/admin/cuenta-corriente", label: "Cuenta corriente", icon: LuWallet },
  { href: "/admin/precios", label: "Precios", icon: LuTag },
  { href: "/admin/alumnos", label: "Alumnos", icon: LuUsers },
  { href: "/admin/materias", label: "Materias", icon: LuBookOpen },
  { href: "/admin/reportes", label: "Reportes Excel", icon: LuFileSpreadsheet },
  { href: "/admin/configuracion", label: "Configuración", icon: LuSettings },
];

function getInitials(name: string | null, email: string | null): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AppNavbarClient({
  role,
  profileCompleted,
  activePath,
  displayName,
  email,
  avatarUrl,
  canSwitchView = false,
  viewingAsStudent = false,
  maintenanceEnabled = false,
  recessEnabled = false,
  recessReturnDate = null,
}: AppNavbarClientProps) {
  const [isSwitchingView, startSwitchView] = useTransition();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  const pathname = usePathname();
  const currentPath = pathname || activePath;

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (profileMenuRef.current && !profileMenuRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setMobileOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const isAdminRoute = currentPath.startsWith("/admin");

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(THEME_KEY, next);
      if (next === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      window.dispatchEvent(new Event(THEME_EVENT));
    } catch {
      // Ignorar
    }
  }

  function linkCls(isActive: boolean) {
    return isActive
      ? "inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-sm font-medium text-emerald-700 dark:text-[#6EE7B7]"
      : "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#1A2230] dark:hover:text-white";
  }

  const initials = getInitials(displayName, email);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-[#222C3A] dark:bg-[#0B0F17]/95">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:px-6">
        {/* Marca + Navegación principal escritorio */}
        <div className="flex items-center gap-4 lg:gap-6">
          <Link
            href="/"
            prefetch={false}
            className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-slate-900 dark:text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white dark:bg-[#6EE7B7] dark:text-[#052E22]">
              <LuGraduationCap className="h-4.5 w-4.5" />
            </span>
            <span>
              AulaSync
              <span className="text-emerald-600 dark:text-[#6EE7B7]">.</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/horarios"
              prefetch={false}
              className={linkCls(currentPath === "/horarios")}
            >
              <LuCalendarDays className="h-4 w-4" />
              <span>Horarios</span>
            </Link>

            <Link
              href="/precios"
              prefetch={false}
              className={linkCls(currentPath === "/precios")}
            >
              <LuTag className="h-4 w-4" />
              <span>Precios</span>
            </Link>

            {role === "student" && profileCompleted ? (
              <>
                <Link
                  href="/mis-clases"
                  prefetch={false}
                  className={linkCls(currentPath === "/mis-clases")}
                >
                  <LuBookOpen className="h-4 w-4" />
                  <span>Mis clases</span>
                </Link>
                <Link
                  href="/mi-cuenta"
                  prefetch={false}
                  className={linkCls(currentPath === "/mi-cuenta")}
                >
                  <LuWallet className="h-4 w-4" />
                  <span>Mi cuenta</span>
                </Link>
              </>
            ) : null}

            {/* Acceso directo a Panel docente en escritorio (sub-barra visible al ingresar) */}
            {role === "admin" && profileCompleted ? (
              <Link
                href="/admin"
                prefetch={false}
                className={linkCls(isAdminRoute)}
              >
                <LuLayoutDashboard className="h-4 w-4" />
                <span>Panel docente</span>
              </Link>
            ) : null}
          </nav>
        </div>

        {/* Controles derechos: Tema + Avatar / Login + Menú móvil */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
            }
            title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-[#222C3A] dark:bg-[#11161F] dark:text-slate-300 dark:hover:bg-[#1A2230] dark:hover:text-[#6EE7B7]"
          >
            {theme === "dark" ? (
              <LuSun className="h-4 w-4" />
            ) : (
              <LuMoon className="h-4 w-4" />
            )}
          </button>

          {role === "guest" ? (
            <Link
              href="/login"
              prefetch={false}
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 sm:text-sm dark:bg-[#6EE7B7] dark:text-[#052E22] dark:hover:bg-[#34D399]"
            >
              Ingresar
            </Link>
          ) : (
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-label="Abrir menú de perfil"
                className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-0.5 pr-2 transition-colors hover:border-emerald-500/50 dark:border-[#222C3A] dark:bg-[#11161F]"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarUrl}
                    alt={displayName ?? "Perfil"}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white dark:bg-[#6EE7B7] dark:text-[#052E22]">
                    {initials}
                  </span>
                )}
                <LuChevronDown className="hidden h-3.5 w-3.5 text-slate-500 sm:block dark:text-slate-400" />
              </button>

              {profileMenuOpen ? (
                <div className="absolute right-0 z-40 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-[#222C3A] dark:bg-[#11161F]">
                  <div className="border-b border-slate-100 px-3 py-2.5 dark:border-[#1E2736]">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {displayName || "Mi cuenta"}
                    </p>
                    {email ? (
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {email}
                      </p>
                    ) : null}
                    <span className="mt-1.5 inline-block rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-[#6EE7B7]">
                      {viewingAsStudent
                        ? "Vista Alumno (Admin)"
                        : role === "admin"
                          ? "Administrador (Docente)"
                          : "Alumno"}
                    </span>
                  </div>

                  <div className="mt-1.5 space-y-1">
                    {canSwitchView && profileCompleted ? (
                      <button
                        type="button"
                        disabled={isSwitchingView}
                        onClick={() => {
                          const targetMode = viewingAsStudent
                            ? "admin"
                            : "student";
                          setProfileMenuOpen(false);
                          startSwitchView(async () => {
                            const res =
                              await toggleAdminViewModeAction(targetMode);
                            if (res.ok) {
                              window.location.assign(res.destination);
                            }
                          });
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 dark:text-[#6EE7B7] dark:hover:bg-emerald-500/10"
                      >
                        <LuArrowLeftRight className="h-4 w-4 shrink-0" />
                        <span>
                          {isSwitchingView
                            ? "Cambiando vista..."
                            : viewingAsStudent
                              ? "Volver a vista Docente"
                              : "Cambiar a vista Alumno"}
                        </span>
                      </button>
                    ) : null}

                    <Link
                      href={profileCompleted ? "/perfil" : "/onboarding"}
                      prefetch={false}
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1A2230]"
                    >
                      <LuUser className="h-4 w-4" />
                      <span>
                        {profileCompleted
                          ? "Mi perfil (editar datos)"
                          : "Completar perfil"}
                      </span>
                    </Link>

                    <form action={signOut}>
                      <button
                        type="submit"
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                      >
                        <LuLogOut className="h-4 w-4" />
                        <span>Cerrar sesión</span>
                      </button>
                    </form>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Botón hamburguesa móvil (hasta md) */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Abrir navegación"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden dark:border-[#222C3A] dark:bg-[#11161F] dark:text-slate-200"
          >
            {mobileOpen ? (
              <LuX className="h-4.5 w-4.5" />
            ) : (
              <LuMenu className="h-4.5 w-4.5" />
            )}
          </button>
        </div>
      </div>

      {/* Sub-barra compacta solo en escritorio (>= md) dentro de /admin/*; en móvil se navega desde el menú ☰ */}
      {role === "admin" && profileCompleted && isAdminRoute ? (
        <div className="hidden border-t border-slate-200 bg-slate-50/80 md:block dark:border-[#1D2533] dark:bg-[#0D121A]">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-1 overflow-x-auto px-3 py-2 sm:px-6">
            {ADMIN_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = currentPath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  className={
                    active
                      ? "inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white dark:bg-[#6EE7B7] dark:text-[#052E22]"
                      : "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-[#1A2230]"
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Cinta de aviso de Modo Mantenimiento (visible solo para admins y cuentas de prueba) */}
      {maintenanceEnabled ? (
        <div className="border-t border-amber-300/60 bg-amber-50 px-3 py-1.5 text-center text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <LuShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>
                Modo mantenimiento activo — solo visible para administradores y
                cuentas de prueba.
              </span>
            </span>
            {canSwitchView ? (
              <Link
                href="/admin/configuracion"
                prefetch={false}
                className="font-semibold underline hover:opacity-80"
              >
                Gestionar →
              </Link>
            ) : null}
          </div>
        </div>
      ) : recessEnabled && !isAdminRoute && currentPath !== "/" && currentPath !== "/horarios" ? (
        <div className="border-t border-amber-300/50 bg-amber-50/70 px-3 py-1.5 text-center text-xs font-medium text-amber-900 dark:border-amber-500/25 dark:bg-amber-950/30 dark:text-amber-200">
          <span className="inline-flex items-center gap-1.5">
            <LuCalendarOff className="h-3.5 w-3.5 shrink-0" />
            <span>
              Período de receso activo
              {recessReturnDate
                ? ` · Regreso estimado: ${formatIsoDateShort(recessReturnDate)}`
                : " · Reservas online pausadas temporalmente"}
            </span>
          </span>
        </div>
      ) : null}

      {/* Menú móvil desplegable (compatible desde 375px) */}
      {mobileOpen ? (
        <div className="border-t border-slate-200 bg-white px-3 py-3 md:hidden dark:border-[#222C3A] dark:bg-[#0E131B]">
          <nav className="space-y-1">
            <Link
              href="/horarios"
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className={`${linkCls(currentPath === "/horarios")} flex w-full py-2.5`}
            >
              <LuCalendarDays className="h-4 w-4" />
              <span>Horarios</span>
            </Link>
            <Link
              href="/precios"
              prefetch={false}
              onClick={() => setMobileOpen(false)}
              className={`${linkCls(currentPath === "/precios")} flex w-full py-2.5`}
            >
              <LuTag className="h-4 w-4" />
              <span>Precios</span>
            </Link>
            {role === "student" && profileCompleted ? (
              <>
                <Link
                  href="/mis-clases"
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className={`${linkCls(currentPath === "/mis-clases")} flex w-full py-2.5`}
                >
                  <LuBookOpen className="h-4 w-4" />
                  <span>Mis clases</span>
                </Link>
                <Link
                  href="/mi-cuenta"
                  prefetch={false}
                  onClick={() => setMobileOpen(false)}
                  className={`${linkCls(currentPath === "/mi-cuenta")} flex w-full py-2.5`}
                >
                  <LuWallet className="h-4 w-4" />
                  <span>Mi cuenta</span>
                </Link>
              </>
            ) : null}

            {role === "admin" && profileCompleted ? (
              <div className="mt-2 border-t border-slate-200 pt-2 dark:border-[#1E2736]">
                <p className="px-3 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Panel docente
                </p>
                {ADMIN_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      prefetch={false}
                      onClick={() => setMobileOpen(false)}
                      className={`${linkCls(currentPath === item.href)} flex w-full py-2.5`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
