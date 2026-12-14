import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { OnboardingForm } from "./onboarding-form";

async function OnboardingContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, first_name, last_name, whatsapp, role, profile_completed")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (profile?.profile_completed) {
    redirect(profile.role === "admin" ? "/admin" : "/perfil");
  }

  return (
    <>
      <OnboardingForm
        email={profile?.email ?? user.email ?? ""}
        initialValues={{
          first_name: profile?.first_name ?? "",
          last_name: profile?.last_name ?? "",
          whatsapp: profile?.whatsapp ?? "",
        }}
      />

      <form
        action={signOut}
        className="mt-6 border-t border-slate-100 pt-5 text-center"
      >
        <button
          type="submit"
          className="text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          Usar otra cuenta de Google
        </button>
      </form>
    </>
  );
}

export default function OnboardingPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="mb-8 space-y-1.5">
          <p className="text-sm font-semibold text-[#1E3A8A]">AulaSync</p>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Completá tus datos reales
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Necesitamos tu nombre, apellido y WhatsApp para identificarte en la
            grilla de clases y en tu cuenta corriente. Podrás editarlos cuando
            quieras.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="space-y-4">
              <div className="h-11 rounded-lg bg-slate-100" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="h-11 rounded-lg bg-slate-100" />
                <div className="h-11 rounded-lg bg-slate-100" />
              </div>
              <div className="h-11 rounded-lg bg-slate-100" />
            </div>
          }
        >
          <OnboardingContent />
        </Suspense>
      </div>
    </main>
  );
}
