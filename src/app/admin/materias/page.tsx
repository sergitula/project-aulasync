import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";
import { SubjectsManager } from "./subjects-manager";

async function AdminSubjectsContent() {
  await connection();
  const { supabase } = await requireAdmin();

  const { data: subjects } = await supabase
    .from("subjects")
    .select("*")
    .order("name", { ascending: true });

  return (
    <>
      <AppNavbar role="admin" profileCompleted activePath="/admin/materias" />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Materias
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administrá las materias disponibles para tus clases particulares.
          </p>
        </div>

        <SubjectsManager subjects={subjects ?? []} />
      </main>
    </>
  );
}

export default function AdminSubjectsPage() {
  return (
    <Suspense
      fallback={
        <PageLoadingState
          icon="subjects"
          title="Cargando catálogo de materias..."
          subtitle="Obteniendo materias activas"
        />
      }
    >
      <AdminSubjectsContent />
    </Suspense>
  );
}
