import { apiRequest } from "./client";
import type { PaginatedResponse } from "../types/api.types";
import type {
  CreateCustomerPayload,
  Customer
} from "../types/customer.types";

export function listCustomers(
  search: string
): Promise<PaginatedResponse<Customer>> {
  const params = new URLSearchParams({
    limit: "10"
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  return apiRequest<PaginatedResponse<Customer>>(`/customers?${params}`);
}

export function createCustomer(
  payload: CreateCustomerPayload
): Promise<Customer> {
  return apiRequest<Customer>("/customers", {
    body: payload,
    method: "POST"
  });
}
