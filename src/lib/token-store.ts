import type { AuthTokens, Role } from "./types";

/**
 * Token storage strategy
 * ----------------------
 * Access + refresh tokens are kept in memory and mirrored to localStorage so a page reload keeps
 * the session. A separate, non-sensitive `ip_role` cookie stores only the user's role; the Next.js
 * proxy (src/proxy.ts) reads it to redirect obviously-unauthorised navigations before any HTML
 * renders. The cookie is a routing hint only — every API call is still authorised by the backend
 * using the Bearer token, and the client-side layout guard re-checks the real `/auth/me` user.
 */

export interface TokenStore {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  setTokens(tokens: AuthTokens): void;
  clear(): void;
  subscribe(listener: () => void): () => void;
}

const STORAGE_KEY = "ip.auth.v1";
export const ROLE_COOKIE = "ip_role";

export function createMemoryTokenStore(
  initial?: Partial<AuthTokens>,
): TokenStore {
  let access = initial?.accessToken ?? null;
  let refresh = initial?.refreshToken ?? null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  return {
    getAccessToken: () => access,
    getRefreshToken: () => refresh,
    setTokens(tokens) {
      access = tokens.accessToken;
      refresh = tokens.refreshToken;
      emit();
    },
    clear() {
      access = null;
      refresh = null;
      emit();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

function readStorage(): Partial<AuthTokens> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<AuthTokens>;
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export function createBrowserTokenStore(): TokenStore {
  const memory = createMemoryTokenStore(readStorage());
  if (typeof window !== "undefined") {
    // Keep multiple tabs in sync (logout / token rotation in another tab).
    window.addEventListener("storage", (e) => {
      if (e.key !== STORAGE_KEY) return;
      const next = readStorage();
      if (next.accessToken && next.refreshToken) {
        memory.setTokens({
          accessToken: next.accessToken,
          refreshToken: next.refreshToken,
        });
      } else {
        memory.clear();
      }
    });
  }
  return {
    ...memory,
    setTokens(tokens) {
      memory.setTokens(tokens);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
      } catch {
        /* storage may be unavailable (private mode); memory copy still works */
      }
    },
    clear() {
      memory.clear();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
    },
  };
}

export function setRoleCookie(role: Role): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${ROLE_COOKIE}=${role}; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
}

export function clearRoleCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${ROLE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}
