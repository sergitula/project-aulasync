import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminAlumnosLoading() {
  return (
    <PageLoadingState
      icon="students"
      title="Cargando padrón de alumnos..."
      subtitle="Obteniendo perfiles y estados de alta"
    />
  );
}
