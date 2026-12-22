export function formatCurrency(amount: number, currency = "ARS"): string {
  try {
    const formatted = new Intl.NumberFormat("es-AR", {
      style: "currency",
      currency,
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);

    // Elimina espacio/NBSP innecesario tras el símbolo "$" en ARS (ej. "$ 8.000" -> "$8.000")
    if (currency.toUpperCase() === "ARS") {
      return formatted.replace(/\$\s+/g, "$");
    }

    return formatted;
  } catch {
    return `${currency} ${amount.toLocaleString("es-AR")}`;
  }
}
