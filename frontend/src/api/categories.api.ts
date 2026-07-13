import { apiRequest } from "./client";
import type { Category, CategoryPayload } from "../types/producto.types";

export function listCategories(): Promise<Category[]> {
  return apiRequest<Category[]>("/categories");
}

export function createCategory(payload: CategoryPayload): Promise<Category> {
  return apiRequest<Category>("/categories", {
    body: payload,
    method: "POST"
  });
}

export function updateCategory(
  categoryId: number,
  payload: CategoryPayload
): Promise<Category> {
  return apiRequest<Category>(`/categories/${categoryId}`, {
    body: payload,
    method: "PATCH"
  });
}

export function toggleCategoryStatus(categoryId: number): Promise<Category> {
  return apiRequest<Category>(`/categories/${categoryId}/toggle-status`, {
    method: "PATCH"
  });
}
