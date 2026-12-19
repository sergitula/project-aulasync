import Link from "next/link";
import { LuUsers } from "react-icons/lu";
import type { LinkedStudentOption } from "@/lib/auth/linked-students";

export function LinkedStudentBanner({
  basePath,
  linkedStudents,
  activeStudentId,
  activeStudentName,
}: {
  basePath: string;
  linkedStudents: LinkedStudentOption[];
  activeStudentId: string;
  activeStudentName: string;
}) {
  if (linkedStudents.length === 0) return null;

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-300/60 bg-violet-500/10 px-4 py-3 text-xs text-violet-900 dark:border-violet-400/35 dark:text-violet-200">
      <div className="flex items-center gap-2">
        <LuUsers className="h-4 w-4 shrink-0" />
        <p>
          Cuenta vinculada como Padre / Tutor: estás viendo y gestionando la
          cuenta de <strong>{activeStudentName}</strong>.
        </p>
      </div>

      {linkedStudents.length > 1 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] opacity-80">Cambiar alumno:</span>
          {linkedStudents.map((st) => {
            const active = st.id === activeStudentId;
            return (
              <Link
                key={st.id}
                href={`${basePath}?hijo=${encodeURIComponent(st.id)}`}
                prefetch={false}
                className={
                  active
                    ? "rounded-lg bg-violet-700 px-2.5 py-1 text-[11px] font-semibold text-white"
                    : "rounded-lg border border-violet-300/70 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-violet-900 hover:bg-white dark:bg-[#11161F] dark:text-violet-200"
                }
              >
                {st.name}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
