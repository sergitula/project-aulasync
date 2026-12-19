import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminMateriasLoading() {
  return (
    <PageLoadingState
      icon="subjects"
      title="Cargando catálogo de materias..."
      subtitle="Obteniendo materias activas"
    />
  );
}
