import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminLoading() {
  return (
    <PageLoadingState
      icon="dashboard"
      title="Cargando resumen docente..."
      subtitle="Actualizando métricas y próximas clases"
    />
  );
}
