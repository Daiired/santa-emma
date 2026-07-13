import { apiRequest } from "./client";
import type { PaginatedResponse } from "../types/api.types";
import type {
  Product,
  ProductPayload,
  ProductUpdatePayload,
  ProductVariant,
  VariantPayload
} from "../types/producto.types";

export function listProducts(): Promise<PaginatedResponse<Product>> {
  return apiRequest<PaginatedResponse<Product>>("/products?limit=100");
}

export function createProduct(payload: ProductPayload): Promise<Product> {
  return apiRequest<Product>("/products", {
    body: payload,
    method: "POST"
  });
}

export function updateProduct(
  productId: number,
  payload: ProductUpdatePayload
): Promise<Product> {
  return apiRequest<Product>(`/products/${productId}`, {
    body: payload,
    method: "PATCH"
  });
}

export function toggleProductStatus(productId: number): Promise<Product> {
  return apiRequest<Product>(`/products/${productId}/toggle-status`, {
    method: "PATCH"
  });
}

export function createProductVariant(
  productId: number,
  payload: VariantPayload
): Promise<ProductVariant> {
  return apiRequest<ProductVariant>(`/products/${productId}/variants`, {
    body: payload,
    method: "POST"
  });
}

export function updateProductVariant(
  variantId: number,
  payload: VariantPayload
): Promise<ProductVariant> {
  return apiRequest<ProductVariant>(`/products/variants/${variantId}`, {
    body: payload,
    method: "PATCH"
  });
}

export function toggleProductVariantStatus(
  variantId: number
): Promise<ProductVariant> {
  return apiRequest<ProductVariant>(
    `/products/variants/${variantId}/toggle-status`,
    {
      method: "PATCH"
    }
  );
}
