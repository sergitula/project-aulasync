import { PageLoadingState } from "@/components/page-loading-state";

export default function HorariosLoading() {
  return (
    <PageLoadingState
      icon="calendar"
      title="Cargando horarios..."
      subtitle="Consultando disponibilidad en tiempo real"
    />
  );
}
