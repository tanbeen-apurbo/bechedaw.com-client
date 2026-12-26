"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  api,
  clearToken,
  getErrorMessage,
  getToken,
  isApiError,
  setToken,
  TOKEN_KEY,
} from "@/lib/api";
import type { AuthResponse, User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  /** True while the initial session check is running. */
  loading: boolean;
  /** Set when the session could not be verified because of a network/server error (token is kept). */
  authError: string | null;
  login: (email: string, password: string) => Promise<User>;
  register: (formData: FormData) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function dashboardPathForUser(user: Pick<User, "role"> | null | undefined): string {
  if (!user) return "/";
  if (user.role === "admin") return "/dashboard/admin";
  if (user.role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const existing = getToken();
    setTokenState(existing);
    if (!existing) {
      setUserState(null);
      setAuthError(null);
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get<User>("/auth/me");
      setUserState(data);
      setAuthError(null);
      return data;
    } catch (error) {
      if (isApiError(error) && error.status === 401) {
        // Expired / invalid token from an explicit session check: clear and treat as logged out.
        setTokenState(null);
        setUserState(null);
        setAuthError(null);
        return null;
      }
      // Network or server failure: keep the token so the user can retry without being logged out.
      setAuthError(getErrorMessage(error, "We could not verify your session right now."));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // Keep tabs in sync when the token changes in another tab.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== TOKEN_KEY) return;
      if (event.newValue) {
        setTokenState(event.newValue);
        void refreshUser();
      } else {
        setTokenState(null);
        setUserState(null);
        setAuthError(null);
        setLoading(false);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const { data } = await api.post<AuthResponse>("/auth/login", { email, password });
    setToken(data.token);
    setTokenState(data.token);
    setUserState(data.user);
    setAuthError(null);
    setLoading(false);
    return data.user;
  }, []);

  const register = useCallback(async (formData: FormData): Promise<User> => {
    const { data } = await api.post<AuthResponse>("/auth/register", formData);
    setToken(data.token);
    setTokenState(data.token);
    setUserState(data.user);
    setAuthError(null);
    setLoading(false);
    return data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Tokens are stateless; local logout proceeds even if the server is unreachable.
    }
    clearToken();
    setTokenState(null);
    setUserState(null);
    setAuthError(null);
  }, []);

  const setUser = useCallback((next: User | null) => {
    setUserState(next);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      authError,
      login,
      register,
      logout,
      refreshUser,
      setUser,
    }),
    [user, token, loading, authError, login, register, logout, refreshUser, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
