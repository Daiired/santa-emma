import { apiRequest } from "./client";
import type { AuthUser, LoginPayload, LoginResponse } from "../types/auth.types";

export function loginRequest(payload: LoginPayload): Promise<LoginResponse> {
  return apiRequest<LoginResponse>("/auth/login", {
    method: "POST",
    body: payload,
    token: null
  });
}

export function meRequest(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/auth/me");
}

export function logoutRequest(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/auth/logout", {
    method: "POST"
  });
}
