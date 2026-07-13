import type { OrderStatus, OrderType, PaymentStatus } from "../types/pedido.types";

const orderStatusLabels: Record<OrderStatus, string> = {
  cancelado: "Cancelado",
  entregado: "Entregado",
  "en preparacion": "En preparacion",
  listo: "Listo",
  pendiente: "Pendiente"
};

const orderTypeLabels: Record<OrderType, string> = {
  delivery: "Delivery",
  local: "Local",
  retiro: "Retiro"
};

const paymentStatusLabels: Record<PaymentStatus, string> = {
  PAGADO: "Pagado",
  PARCIAL: "Parcial",
  PENDIENTE: "Pendiente"
};

export function formatOrderStatus(status: OrderStatus): string {
  return orderStatusLabels[status] ?? status;
}

export function formatOrderType(type: OrderType): string {
  return orderTypeLabels[type] ?? type;
}

export function formatPaymentStatus(status: PaymentStatus): string {
  return paymentStatusLabels[status] ?? status;
}
