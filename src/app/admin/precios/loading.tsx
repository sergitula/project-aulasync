import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminPreciosLoading() {
  return (
    <PageLoadingState
      icon="pricing"
      title="Cargando tarifas y promociones..."
      subtitle="Obteniendo precios vigentes"
    />
  );
}
