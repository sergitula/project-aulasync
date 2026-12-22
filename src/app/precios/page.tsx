import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { LuMessageCircle, LuPhone, LuUser } from "react-icons/lu";
import { getCurrentSessionProfile } from "@/lib/auth/session";
import { formatCurrency } from "@/lib/format-currency";
import { buildWhatsAppHref, formatArPhone } from "@/lib/format-utils";
import { AppNavbar } from "@/components/app-navbar";
import { PageLoadingState } from "@/components/page-loading-state";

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
  const whatsappHref = buildWhatsAppHref(
    teacherWhatsapp,
    `Hola ${teacherName}, te consulto por clases particulares en AulaSync.`
  );
  const formattedTeacherPhone = formatArPhone(teacherWhatsapp);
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
              <div className="mt-4 flex flex-wrap gap-2">
                {subjects.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#6EE7B7]" />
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
                  {formattedTeacherPhone ? (
                    <p className="mt-0.5 flex items-center gap-1 font-mono text-xs text-slate-600 tabular-nums">
                      <LuPhone className="h-3 w-3 shrink-0" />
                      <span>{formattedTeacherPhone}</span>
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
          ) : items.length === 1 ? (
            (() => {
              const item = items[0];
              const info = TYPE_LABELS[item.item_type] ?? {
                label: item.item_type,
                badge: "bg-slate-100 text-slate-700",
              };
              return (
                <article className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:grid-cols-12 md:items-stretch sm:p-7">
                  <div className="flex flex-col justify-center space-y-3 md:col-span-7">
                    <div>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${info.badge}`}
                      >
                        {info.label}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    {item.description ? (
                      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    ) : null}
                    {item.conditions ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-600">
                        <p className="font-semibold text-slate-700">
                          Condiciones
                        </p>
                        <p className="mt-1 whitespace-pre-line">
                          {item.conditions}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-6 text-center md:col-span-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Valor vigente
                    </p>
                    <div className="mt-2 flex items-baseline justify-center gap-1.5">
                      <p className="font-mono text-3xl font-bold text-[#1E3A8A] tabular-nums sm:text-4xl">
                        {formatCurrency(Number(item.price_amount), currency)}
                      </p>
                      {item.item_type === "single_class" ? (
                        <span className="text-xs font-medium text-slate-500">
                          / hora
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">
                      Sin cargo al reservar
                    </p>
                    <Link
                      href="/horarios"
                      className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#1E3A8A] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#172554]"
                    >
                      Reservar turno
                    </Link>
                  </div>
                </article>
              );
            })()
          ) : (
            <div className="flex flex-wrap justify-center gap-5">
              {items.map((item) => {
                const info = TYPE_LABELS[item.item_type] ?? {
                  label: item.item_type,
                  badge: "bg-slate-100 text-slate-700",
                };
                return (
                  <article
                    key={item.id}
                    className="flex w-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.834rem)]"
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
                      <div className="flex items-baseline gap-1.5">
                        <p className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums">
                          {formatCurrency(Number(item.price_amount), currency)}
                        </p>
                        {item.item_type === "single_class" ? (
                          <span className="text-xs font-medium text-slate-500">
                            / hora
                          </span>
                        ) : null}
                      </div>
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
        <PageLoadingState
          icon="pricing"
          title="Cargando materias y tarifas..."
          subtitle="Preparando la cartelera vigente"
        />
      }
    >
      <PublicPricingContent />
    </Suspense>
  );
}
