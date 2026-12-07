"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AuthUser } from "@/types";

interface LoginResult {
  ok: boolean;
  error?: string;
  user?: AuthUser;
}

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isReady: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => void;
  updateCurrentUser: (patch: Partial<AuthUser>) => void;
}

const STORAGE_KEY = "studentos_auth_v1";

const DEMO_ACCOUNTS: Array<{
  email: string;
  password: string;
  user: AuthUser;
}> = [
  {
    email: "admin@studentos.edu",
    password: "Admin@123",
    user: {
      id: "usr-admin-1",
      name: "Dr. Kavinda Silva",
      email: "admin@studentos.edu",
      role: "ADMIN",
      title: "Academic Registrar",
    },
  },
  {
    email: "amara.perera@studentos.edu",
    password: "Student@123",
    user: {
      id: "usr-stu-1",
      name: "Amara Perera",
      email: "amara.perera@studentos.edu",
      role: "STUDENT",
      studentId: "stu-1",
      title: "Computer Science · Fall 2025",
    },
  },
];

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function createMockJwt(user: AuthUser): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 900,
    })
  );
  return `${header}.${payload}.studentos-session`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          user: AuthUser;
          accessToken: string;
        };
        if (parsed?.user && parsed?.accessToken) {
          setUser(parsed.user);
          setAccessToken(parsed.accessToken);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setIsReady(true);
    }
  }, []);

  const persistSession = useCallback(
    (nextUser: AuthUser | null, token: string | null) => {
      if (nextUser && token) {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ user: nextUser, accessToken: token })
        );
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      // Small realistic delay for form feedback
      await new Promise((r) => setTimeout(r, 250));
      const normalized = email.trim().toLowerCase();
      const match = DEMO_ACCOUNTS.find(
        (acc) => acc.email.toLowerCase() === normalized && acc.password === password
      );

      if (!match) {
        return {
          ok: false,
          error: "Invalid email or password. Use one of the demo accounts below.",
        };
      }

      const token = createMockJwt(match.user);
      setUser(match.user);
      setAccessToken(token);
      persistSession(match.user, token);
      return { ok: true, user: match.user };
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    setUser(null);
    setAccessToken(null);
    persistSession(null, null);
  }, [persistSession]);

  const updateCurrentUser = useCallback(
    (patch: Partial<AuthUser>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, ...patch };
        if (accessToken) {
          persistSession(updated, accessToken);
        }
        return updated;
      });
    },
    [accessToken, persistSession]
  );

  return (
    <AuthContext.Provider
      value={{ user, accessToken, isReady, login, logout, updateCurrentUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
