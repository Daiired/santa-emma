import { useEffect, useState, type ReactNode } from "react";

import { loginRequest, logoutRequest, meRequest } from "../api/autenticacion.api";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken
} from "../api/client";
import type { AuthSession, AuthUser, LoginPayload } from "../types/auth.types";
import { AuthContext } from "./auth-context";

const SESSION_KEY = "santa-emma-session";

type AuthProviderProps = {
  children: ReactNode;
};

function getStoredSession(): AuthSession | null {
  const rawSession = window.localStorage.getItem(SESSION_KEY);

  if (!rawSession) {
    return null;
  }

  try {
    return JSON.parse(rawSession) as AuthSession;
  } catch {
    window.localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function setStoredSession(session: AuthSession): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  setStoredToken(session.token);
}

function clearStoredSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
  clearStoredToken();
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const session = getStoredSession();

    if (!session || !getStoredToken()) {
      setIsLoading(false);
      return;
    }

    setUser(session.usuario);
    setToken(session.token);

    meRequest()
      .then((currentUser) => {
        const updatedSession = {
          token: session.token,
          usuario: currentUser
        };

        setStoredSession(updatedSession);
        setUser(currentUser);
      })
      .catch(() => {
        clearStoredSession();
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  async function login(payload: LoginPayload): Promise<void> {
    const response = await loginRequest(payload);
    const session = {
      token: response.token,
      usuario: response.usuario
    };

    setStoredSession(session);
    setUser(response.usuario);
    setToken(response.token);
  }

  async function logout(): Promise<void> {
    try {
      await logoutRequest();
    } finally {
      clearStoredSession();
      setUser(null);
      setToken(null);
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
