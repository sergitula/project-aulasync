import { PageLoadingState } from "@/components/page-loading-state";

export default function MisClasesLoading() {
  return (
    <PageLoadingState
      icon="classes"
      title="Cargando tus clases..."
      subtitle="Buscando tus reservas y confirmaciones"
    />
  );
}
