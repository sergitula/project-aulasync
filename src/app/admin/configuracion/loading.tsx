import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminConfigLoading() {
  return (
    <PageLoadingState
      icon="settings"
      title="Cargando configuración y notificaciones..."
      subtitle="Obteniendo preferencias del docente y correos"
    />
  );
}
