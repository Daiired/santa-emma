export function getPaymentStatus(subtotal: number, montoPagado: number) {
  if (montoPagado <= 0) {
    return "PENDIENTE";
  }

  if (montoPagado < subtotal) {
    return "PARCIAL";
  }

  return "PAGADO";
}
