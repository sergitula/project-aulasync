import { PageLoadingState } from "@/components/page-loading-state";

export default function PerfilLoading() {
  return (
    <PageLoadingState
      icon="profile"
      title="Cargando tu perfil..."
      subtitle="Obteniendo tus datos personales"
    />
  );
}
