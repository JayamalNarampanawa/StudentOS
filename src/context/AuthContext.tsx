"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AuthUser } from "@/types";
import { apiFetch, ApiClientError } from "@/lib/api-client";
import { clearAllCache } from "@/lib/query-cache";

interface LoginResult {
  ok: boolean;
  error?: string;
  user?: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  isReady: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateCurrentUser: (patch: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AuthUser }>("/api/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      try {
        const data = await apiFetch<{ user: AuthUser }>(
          "/api/auth/login",
          {
            method: "POST",
            body: JSON.stringify({ email: email.trim(), password }),
          },
          false
        );
        clearAllCache();
        setUser(data.user);
        setIsReady(true);
        return { ok: true, user: data.user };
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Unable to sign in. Please try again.";
        return { ok: false, error: message };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" }, false);
    } catch {
      // Clear local session regardless of network outcome
    } finally {
      clearAllCache();
      setUser(null);
    }
  }, []);

  const updateCurrentUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const value = useMemo(
    () => ({ user, isReady, login, logout, refreshUser, updateCurrentUser }),
    [user, isReady, login, logout, refreshUser, updateCurrentUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
