import type { ApiErrorResponse } from "../types/api.types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
const TOKEN_KEY = "santa-emma-token";

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  token?: string | null;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredToken(): void {
  window.localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const token = options.token ?? getStoredToken();

  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorData = data as ApiErrorResponse | null;
    const baseMessage =
      errorData?.message ??
      errorData?.error ??
      "No se pudo completar la solicitud";
    const validationDetails = errorData?.issues
      ? [
          ...(errorData.issues.formErrors ?? []),
          ...Object.entries(errorData.issues.fieldErrors ?? {}).flatMap(
            ([field, messages]) => (messages ?? []).map((detail) => `${field}: ${detail}`)
          )
        ].join("; ")
      : "";
    const message = validationDetails ? `${baseMessage}: ${validationDetails}` : baseMessage;

    if (response.status === 401) {
      clearStoredToken();
    }

    throw new ApiError(message, response.status);
  }

  return data as T;
}
