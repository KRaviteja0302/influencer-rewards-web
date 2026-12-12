"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { clearRoleCookie, setRoleCookie } from "@/lib/token-store";
import type { AdminPermission, LoginResponse, User } from "@/lib/types";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login(email: string, password: string): Promise<User>;
  logout(): Promise<void>;
  refreshUser(): Promise<User | null>;
  setUser(user: User): void;
  hasPermission(permission: AdminPermission): boolean;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function homePathForRole(role: User["role"]): string | null {
  if (role === "ADMIN") return "/admin";
  if (role === "INFLUENCER") return "/influencer";
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUserState] = React.useState<User | null>(null);
  const [status, setStatus] = React.useState<AuthStatus>("loading");

  const applyUser = React.useCallback((u: User | null) => {
    setUserState(u);
    if (u) {
      setRoleCookie(u.role);
      setStatus("authenticated");
    } else {
      clearRoleCookie();
      setStatus("unauthenticated");
    }
  }, []);

  const refreshUser = React.useCallback(async () => {
    if (!api.tokenStore.getAccessToken() && !api.tokenStore.getRefreshToken()) {
      applyUser(null);
      return null;
    }
    try {
      const { data } = await api.get<User>("/auth/me");
      applyUser(data);
      return data;
    } catch {
      // Network errors keep tokens (user can retry); auth errors already cleared the store.
      if (!api.tokenStore.getAccessToken()) applyUser(null);
      else setStatus((s) => (s === "loading" ? "unauthenticated" : s));
      return null;
    }
  }, [applyUser]);

  // Bootstrap session from stored tokens.
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time session bootstrap from external storage
    void refreshUser();
  }, [refreshUser]);

  // Session expiry (refresh failed) and cross-tab logout.
  React.useEffect(() => {
    api.setSessionExpiredListener(() => {
      queryClient.clear();
      applyUser(null);
      toast.error("Your session has expired. Please sign in again.");
    });
    const unsubscribe = api.tokenStore.subscribe(() => {
      if (!api.tokenStore.getAccessToken() && !api.tokenStore.getRefreshToken()) {
        queryClient.clear();
        applyUser(null);
      }
    });
    return () => {
      api.setSessionExpiredListener(undefined);
      unsubscribe();
    };
  }, [applyUser, queryClient]);

  const login = React.useCallback(
    async (email: string, password: string) => {
      const { data } = await api.post<LoginResponse>("/auth/login", { email, password }, { auth: false });
      api.tokenStore.setTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
      queryClient.clear();
      applyUser(data.user);
      return data.user;
    },
    [applyUser, queryClient],
  );

  const logout = React.useCallback(async () => {
    const refreshToken = api.tokenStore.getRefreshToken();
    if (refreshToken) {
      try {
        await api.post("/auth/logout", { refreshToken });
      } catch {
        /* best effort — tokens are discarded locally regardless */
      }
    }
    api.tokenStore.clear();
    queryClient.clear();
    applyUser(null);
  }, [applyUser, queryClient]);

  const hasPermission = React.useCallback(
    (p: AdminPermission) => !!user?.admin && (user.admin.isSuperAdmin || user.admin.permissions.includes(p)),
    [user],
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({ user, status, login, logout, refreshUser, setUser: applyUser, hasPermission }),
    [user, status, login, logout, refreshUser, applyUser, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
