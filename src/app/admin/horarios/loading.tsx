import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminHorariosLoading() {
  return (
    <PageLoadingState
      icon="calendar"
      title="Cargando agenda docente..."
      subtitle="Obteniendo turnos y plantilla semanal"
    />
  );
}
