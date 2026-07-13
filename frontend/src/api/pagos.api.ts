import { apiRequest } from "./client";
import type {
  CreatePaymentPayload,
  CreatePaymentResponse,
  OrderPaymentsResponse
} from "../types/payment.types";

export function listOrderPayments(orderId: number): Promise<OrderPaymentsResponse> {
  return apiRequest<OrderPaymentsResponse>(`/orders/${orderId}/payments`);
}

export function createOrderPayment(
  orderId: number,
  payload: CreatePaymentPayload
): Promise<CreatePaymentResponse> {
  return apiRequest<CreatePaymentResponse>(`/orders/${orderId}/payments`, {
    body: payload,
    method: "POST"
  });
}
