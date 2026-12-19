import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];

export interface LinkedStudentOption {
  id: string;
  name: string;
  canBook: boolean;
  relationshipLabel: string;
}

export interface EffectiveStudentContext {
  isParentMode: boolean;
  linkedStudents: LinkedStudentOption[];
  targetStudent: {
    id: string;
    name: string;
    canBook: boolean;
  };
}

interface RawLinkRow {
  relationship_label: string;
  student: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    can_book: boolean;
    is_active: boolean;
  } | null;
}

export async function resolveEffectiveStudentContext(
  supabase: SupabaseClient<Database>,
  profile: ProfileRow,
  requestedChildId?: string | null
): Promise<EffectiveStudentContext> {
  const selfName =
    `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() ||
    profile.email ||
    "Alumno";

  if (profile.role === "admin") {
    return {
      isParentMode: false,
      linkedStudents: [],
      targetStudent: {
        id: profile.id,
        name: selfName,
        canBook: true,
      },
    };
  }

  const { data } = await supabase
    .from("parent_student_links")
    .select(
      `
      relationship_label,
      student:profiles!parent_student_links_student_id_fkey (
        id,
        first_name,
        last_name,
        email,
        can_book,
        is_active
      )
    `
    )
    .eq("parent_id", profile.id);

  const rawRows = (data ?? []) as unknown as RawLinkRow[];
  const linkedStudents: LinkedStudentOption[] = rawRows
    .filter((r) => r.student && r.student.is_active)
    .map((r) => ({
      id: r.student!.id,
      name:
        `${r.student!.first_name ?? ""} ${r.student!.last_name ?? ""}`.trim() ||
        r.student!.email ||
        "Alumno",
      canBook: Boolean(r.student!.can_book),
      relationshipLabel: r.relationship_label || "Padre / Tutor",
    }));

  if (linkedStudents.length === 0) {
    return {
      isParentMode: false,
      linkedStudents: [],
      targetStudent: {
        id: profile.id,
        name: selfName,
        canBook: Boolean(profile.can_book),
      },
    };
  }

  const selected =
    linkedStudents.find((s) => s.id === requestedChildId) ?? linkedStudents[0];

  return {
    isParentMode: true,
    linkedStudents,
    targetStudent: {
      id: selected.id,
      name: selected.name,
      canBook: selected.canBook,
    },
  };
}
