const currencyFormatter = new Intl.NumberFormat("es-CL", {
  currency: "CLP",
  maximumFractionDigits: 0,
  style: "currency"
});

export function formatCurrency(value: number | string): string {
  return currencyFormatter.format(Number(value));
}
