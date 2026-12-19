import { Suspense } from "react";
import { connection } from "next/server";
import { requireCompletedProfile } from "@/lib/auth/session";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { ProfileForm } from "./profile-form";

async function ProfileContent() {
  await connection();
  const { user, profile } = await requireCompletedProfile();

  return (
    <>
      <AppNavbar
        role={profile.role === "admin" ? "admin" : "student"}
        profileCompleted
        activePath="/perfil"
      />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Mi perfil
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rol activo:{" "}
            <span className="font-medium text-slate-900">
              {profile.role === "admin" ? "Administrador (Docente)" : "Alumno"}
            </span>
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <h2 className="mb-1 text-base font-semibold text-slate-900">
            Datos personales
          </h2>
          <p className="mb-6 text-sm text-slate-600">
            Mantené actualizados tu nombre real, apellido y número de WhatsApp.
          </p>

          <ProfileForm
            email={profile.email ?? user.email ?? ""}
            initialValues={{
              first_name: profile.first_name ?? "",
              last_name: profile.last_name ?? "",
              whatsapp: profile.whatsapp ?? "",
            }}
          />
        </section>
      </main>
    </>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="profile"
          title="Cargando tu perfil..."
          subtitle="Obteniendo tus datos personales"
        />
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
