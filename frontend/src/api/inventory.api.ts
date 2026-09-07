import { apiRequest } from "./client";
import type { PaginatedResponse } from "../types/api.types";
import type {
  InventoryMovement,
  InventoryMovementPayload
} from "../types/inventory.types";
import type { ProductVariant } from "../types/producto.types";

export function listInventoryMovements(): Promise<
  PaginatedResponse<InventoryMovement>
> {
  return apiRequest<PaginatedResponse<InventoryMovement>>(
    "/inventory/movements?limit=20"
  );
}

export function listLowStockVariants(): Promise<
  PaginatedResponse<ProductVariant>
> {
  return apiRequest<PaginatedResponse<ProductVariant>>(
    "/inventory/low-stock?limit=100"
  );
}

export function createInventoryMovement(
  payload: InventoryMovementPayload
): Promise<InventoryMovement> {
  return apiRequest<InventoryMovement>("/inventory/movements", {
    body: payload,
    method: "POST"
  });
}

export function resetVariantStock(
  variantId: number
): Promise<{ variante: ProductVariant; movimiento: InventoryMovement | null }> {
  return apiRequest<{ variante: ProductVariant; movimiento: InventoryMovement | null }>(
    `/inventory/variants/${variantId}/reset-stock`,
    { method: "POST" }
  );
}
