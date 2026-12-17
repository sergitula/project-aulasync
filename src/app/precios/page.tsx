import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { LuMessageCircle, LuPhone, LuUser } from "react-icons/lu";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import { formatCurrency } from "@/lib/format-currency";
import { AppNavbar } from "@/components/app-navbar";

const TYPE_LABELS: Record<string, { label: string; badge: string }> = {
  single_class: {
    label: "Tarifa por clase",
    badge: "bg-blue-50 text-[#1E3A8A]",
  },
  pack: {
    label: "Pack de horas",
    badge: "bg-teal-50 text-[#0F766E]",
  },
  promotion: {
    label: "Promoción",
    badge: "bg-amber-50 text-amber-800",
  },
};

async function PublicPricingContent() {
  await connection();
  const { supabase, user, profile } = await getCurrentSessionProfile();

  const [settingsRes, itemsRes, subjectsRes] = await Promise.all([
    supabase
      .from("app_settings")
      .select("currency, teacher_display_name, teacher_whatsapp")
      .eq("id", 1)
      .single(),
    supabase
      .from("pricing_items")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("subjects")
      .select("id, name")
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  const currency = settingsRes.data?.currency ?? "ARS";
  const teacherName =
    settingsRes.data?.teacher_display_name?.trim() || "Franco Tula";
  const teacherWhatsapp = settingsRes.data?.teacher_whatsapp?.trim() || "";
  const whatsappDigits = teacherWhatsapp.replace(/\D/g, "");
  const whatsappHref = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Hola ${teacherName}, te consulto por clases particulares en AulaSync.`
      )}`
    : null;
  const items = itemsRes.data ?? [];
  const subjects = subjectsRes.data ?? [];
  const role = !user ? "guest" : profile?.role === "admin" ? "admin" : "student";

  return (
    <>
      <AppNavbar
        role={role}
        profileCompleted={Boolean(profile?.profile_completed)}
        activePath="/precios"
      />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              Clases particulares, materias y tarifas
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600">
              Acompañamiento personalizado con reserva online en tiempo real.
              Reservar un turno no genera deuda: solo se abonan las clases
              efectivamente dictadas.
            </p>
          </div>
          <Link
            href="/horarios"
            className="rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#172554]"
          >
            Ver horarios disponibles
          </Link>
        </div>

        {/* Materias dictadas + Contacto compacto del docente */}
        <section className="grid gap-4 lg:grid-cols-12">
          {subjects.length > 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-8">
              <h2 className="text-base font-semibold text-slate-900">
                Materias que dictamos
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Podés elegir una materia o combinar más de una dentro de la misma
                sesión de estudio.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                {subjects.map((sub) => (
                  <span
                    key={sub.id}
                    className="rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-2 text-sm font-medium text-[#1E3A8A]"
                  >
                    {sub.name}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <aside
            className={`flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs ${
              subjects.length > 0 ? "lg:col-span-4" : "lg:col-span-12"
            }`}
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Docente a cargo
              </p>
              <div className="mt-2 flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-[#6EE7B7]">
                  <LuUser className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {teacherName}
                  </p>
                  {teacherWhatsapp ? (
                    <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-slate-600">
                      <LuPhone className="h-3 w-3 shrink-0" />
                      <span>{teacherWhatsapp}</span>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-slate-500">
                      Clases particulares personalizadas
                    </p>
                  )}
                </div>
              </div>
            </div>

            {whatsappHref ? (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 dark:bg-emerald-500 dark:text-[#052e22] dark:hover:bg-emerald-400"
              >
                <LuMessageCircle className="h-4 w-4" />
                <span>Consultar por WhatsApp</span>
              </a>
            ) : null}
          </aside>
        </section>

        {/* Cartelera de tarifas y promociones */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold text-slate-900">
            Tarifas y promociones vigentes
          </h2>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-600">
              El docente aún no publicó tarifas en la cartelera.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const info = TYPE_LABELS[item.item_type] ?? {
                  label: item.item_type,
                  badge: "bg-slate-100 text-slate-700",
                };
                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                  >
                    <div className="space-y-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${info.badge}`}
                      >
                        {info.label}
                      </span>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="font-mono text-2xl font-semibold text-[#1E3A8A]">
                        {formatCurrency(Number(item.price_amount), currency)}
                      </p>
                      {item.description ? (
                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                          {item.description}
                        </p>
                      ) : null}
                    </div>

                    {item.conditions ? (
                      <div className="mt-5 whitespace-pre-line border-t border-slate-100 pt-3.5 text-xs leading-relaxed text-slate-500">
                        <span className="font-medium text-slate-700">
                          Condiciones:
                        </span>{" "}
                        {item.conditions}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Modalidad de trabajo */}
        <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:grid-cols-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Duración a tu medida
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Reservá bloques desde 30 minutos hasta varias horas seguidas según
              lo que necesites preparar.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Confirmación simple por correo
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Recibís un recordatorio previo con botones directos para confirmar
              asistencia o liberar tu turno al instante.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Pagos flexibles y saldo claro
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Consultá en cualquier momento tus clases dictadas, abonos
              realizados y saldo actualizado desde Mi cuenta.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}

export default function PublicPricingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-5xl px-4 py-10">
          <div className="h-10 w-56 rounded-lg bg-slate-100" />
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <div className="h-48 rounded-2xl bg-slate-100" />
            <div className="h-48 rounded-2xl bg-slate-100" />
            <div className="h-48 rounded-2xl bg-slate-100" />
          </div>
        </div>
      }
    >
      <PublicPricingContent />
    </Suspense>
  );
}
