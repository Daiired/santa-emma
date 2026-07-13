import { apiRequest } from "./client";
import type {
  InternalUser,
  UserPayload,
  UsersResponse,
  UserUpdatePayload
} from "../types/usuario.types";

export function listUsers(): Promise<UsersResponse> {
  return apiRequest<UsersResponse>("/users?limit=100");
}

export function createUser(payload: UserPayload): Promise<InternalUser> {
  return apiRequest<InternalUser>("/users", {
    body: payload,
    method: "POST"
  });
}

export function updateUser(
  userId: number,
  payload: UserUpdatePayload
): Promise<InternalUser> {
  return apiRequest<InternalUser>(`/users/${userId}`, {
    body: payload,
    method: "PATCH"
  });
}

export function toggleUserStatus(userId: number): Promise<InternalUser> {
  return apiRequest<InternalUser>(`/users/${userId}/status`, {
    method: "PATCH"
  });
}

export function resetUserPassword(
  userId: number,
  temporaryPassword: string
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/users/${userId}/reset-password`, {
    body: {
      contrasenaTemporal: temporaryPassword
    },
    method: "PATCH"
  });
}
