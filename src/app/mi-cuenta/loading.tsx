import { PageLoadingState } from "@/components/page-loading-state";

export default function MiCuentaLoading() {
  return (
    <PageLoadingState
      icon="wallet"
      title="Cargando tu cuenta corriente..."
      subtitle="Calculando saldo, clases y pagos"
    />
  );
}
