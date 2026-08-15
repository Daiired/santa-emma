import { apiRequest } from "./client";
import type { PaginatedResponse } from "../types/api.types";
import type {
  CreateOrderPayload,
  OrderDetail,
  OrderListItem,
  OrdersQuery,
  UpdateOrderPayload,
  UpdateOrderStatusPayload
} from "../types/pedido.types";

function buildOrdersQuery(query: OrdersQuery): string {
  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();

  return queryString ? `?${queryString}` : "";
}

export function listOrders(
  query: OrdersQuery
): Promise<PaginatedResponse<OrderListItem>> {
  return apiRequest<PaginatedResponse<OrderListItem>>(
    `/orders${buildOrdersQuery(query)}`
  );
}

export function createOrder(payload: CreateOrderPayload): Promise<OrderListItem> {
  return apiRequest<OrderListItem>("/orders", {
    body: payload,
    method: "POST"
  });
}

export function getOrderById(orderId: number): Promise<OrderDetail> {
  return apiRequest<OrderDetail>(`/orders/${orderId}`);
}


export function updateOrder(
  orderId: number,
  payload: UpdateOrderPayload
): Promise<OrderDetail> {
  return apiRequest<OrderDetail>(`/orders/${orderId}`, {
    body: payload,
    method: "PATCH"
  });
}
export function updateOrderStatus(
  orderId: number,
  payload: UpdateOrderStatusPayload
): Promise<OrderDetail> {
  return apiRequest<OrderDetail>(`/orders/${orderId}/status`, {
    body: payload,
    method: "PATCH"
  });
}
