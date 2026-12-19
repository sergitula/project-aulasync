import { PageLoadingState } from "@/components/page-loading-state";

export default function PreciosLoading() {
  return (
    <PageLoadingState
      icon="pricing"
      title="Cargando materias y tarifas..."
      subtitle="Preparando la cartelera vigente"
    />
  );
}
