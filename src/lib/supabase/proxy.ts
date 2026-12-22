import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database.types";

const PROTECTED_PREFIXES = [
  "/onboarding",
  "/perfil",
  "/mis-clases",
  "/mi-cuenta",
  "/admin",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  const redirectWithCookies = (targetPath: string) => {
    const url = request.nextUrl.clone();
    url.pathname = targetPath;
    url.search = "";
    const redirectResponse = NextResponse.redirect(url);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  };

  // Verificar modo mantenimiento en rutas de navegación (nunca bloquea /api/*, /auth/* ni /confirmacion/*)
  const skipMaintenanceCheck =
    pathname.startsWith("/api/") ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/confirmacion/");

  if (!skipMaintenanceCheck) {
    const { data: siteFlags } = await supabase
      .from("app_settings")
      .select("maintenance_enabled")
      .eq("id", 1)
      .maybeSingle();

    const maintenanceEnabled = Boolean(siteFlags?.maintenance_enabled);

    if (maintenanceEnabled) {
      if (pathname === "/mantenimiento") {
        if (user) {
          const { data: canAccess } = await supabase.rpc(
            "can_access_during_maintenance"
          );
          if (canAccess) {
            return redirectWithCookies("/");
          }
        }
        return supabaseResponse;
      }

      if (pathname !== "/login") {
        if (!user) {
          return redirectWithCookies("/mantenimiento");
        }
        const { data: canAccess } = await supabase.rpc(
          "can_access_during_maintenance"
        );
        if (!canAccess) {
          return redirectWithCookies("/mantenimiento");
        }
      }
    } else if (pathname === "/mantenimiento") {
      return redirectWithCookies("/");
    }
  }

  if (!user) {
    if (isProtectedPath(pathname)) {
      return redirectWithCookies("/login");
    }
    return supabaseResponse;
  }

  // Usuario autenticado: solo consultamos perfil en rutas privadas o /login
  if (isProtectedPath(pathname) || pathname === "/login") {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, profile_completed")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    const isCompleted = Boolean(profile?.profile_completed);
    const isAdmin = profile?.role === "admin";

    if (!isCompleted) {
      if (pathname !== "/onboarding") {
        return redirectWithCookies("/onboarding");
      }
      return supabaseResponse;
    }

    // Perfil ya completado
    if (pathname === "/onboarding" || pathname === "/login") {
      return redirectWithCookies(isAdmin ? "/admin" : "/perfil");
    }

    if (isAdminPath(pathname) && !isAdmin) {
      return redirectWithCookies("/perfil");
    }
  }

  return supabaseResponse;
}
