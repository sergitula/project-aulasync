import { describe, expect, it } from "vitest";

interface SimpleLedgerEntry {
  entry_type: "charge" | "payment";
  amount: number;
}

function computeBalance(entries: SimpleLedgerEntry[]) {
  let charges = 0;
  let payments = 0;
  for (const e of entries) {
    if (e.entry_type === "charge") charges += e.amount;
    else payments += e.amount;
  }
  return {
    charges,
    payments,
    balance: charges - payments,
  };
}

describe("cálculo de cuenta corriente (pagos adelantados y deudas previas)", () => {
  it("descuenta automáticamente clases dictadas de un pago adelantado de $100.000", () => {
    const step1 = computeBalance([{ entry_type: "payment", amount: 100000 }]);
    expect(step1.balance).toBe(-100000); // $100.000 a favor

    const step2 = computeBalance([
      { entry_type: "payment", amount: 100000 },
      { entry_type: "charge", amount: 15000 },
      { entry_type: "charge", amount: 15000 },
    ]);
    expect(step2.balance).toBe(-70000); // $70.000 a favor restantes
  });

  it("suma correctamente una deuda previa de $80.000 y reduce al registrar abonos parciales", () => {
    const result = computeBalance([
      { entry_type: "charge", amount: 80000 }, // deuda previa manual
      { entry_type: "charge", amount: 12000 }, // clase dictada
      { entry_type: "payment", amount: 50000 }, // abono parcial
    ]);

    expect(result.charges).toBe(92000);
    expect(result.payments).toBe(50000);
    expect(result.balance).toBe(42000); // $42.000 pendiente a pagar
  });

  it("contra-prueba: cuenta sin movimientos queda exactamente en $0 (al día)", () => {
    const empty = computeBalance([]);
    expect(empty.balance).toBe(0);
  });
});
