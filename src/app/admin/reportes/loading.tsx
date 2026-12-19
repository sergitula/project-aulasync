import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminReportesLoading() {
  return (
    <PageLoadingState
      icon="reports"
      title="Cargando reportes Excel..."
      subtitle="Preparando módulo de exportación"
    />
  );
}
