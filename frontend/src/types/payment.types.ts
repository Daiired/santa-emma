import type { PaymentStatus } from "./pedido.types";

export type Payment = {
  idPago: number;
  idPedido: number;
  fechaPago: string;
  monto: string | number;
  metodoPago: string;
  observacion: string;
};

export type PaymentSummary = {
  subtotal: number;
  montoPagado: number;
  saldoPendiente: number;
  estadoPago: PaymentStatus;
};

export type OrderPaymentsResponse = {
  pagos: Payment[];
  resumen: PaymentSummary;
};

export type CreatePaymentPayload = {
  monto: number;
  metodoPago: string;
  observacion: string;
  fechaPago?: string;
};

export type CreatePaymentResponse = {
  pago: Payment;
  resumen: PaymentSummary;
};
