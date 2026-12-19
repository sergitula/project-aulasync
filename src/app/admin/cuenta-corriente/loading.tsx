import { PageLoadingState } from "@/components/page-loading-state";

export default function AdminCuentaCorrienteLoading() {
  return (
    <PageLoadingState
      icon="wallet"
      title="Cargando cuenta corriente..."
      subtitle="Calculando saldos y movimientos"
    />
  );
}
