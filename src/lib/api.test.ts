import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, buildQuery, createApiClient } from "./api";
import { createMemoryTokenStore } from "./token-store";

const BASE = "http://api.test";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const expired = () =>
  json(401, {
    success: false,
    error: { code: "TOKEN_EXPIRED", message: "Access token expired" },
  });

function authHeader(init?: RequestInit): string | undefined {
  return (init?.headers as Record<string, string> | undefined)?.Authorization;
}

describe("api client", () => {
  let store: ReturnType<typeof createMemoryTokenStore>;

  beforeEach(() => {
    store = createMemoryTokenStore({
      accessToken: "old-access",
      refreshToken: "old-refresh",
    });
  });

  it("unwraps the success envelope and returns meta", async () => {
    const fetchImpl = vi.fn(async () =>
      json(200, {
        success: true,
        data: [{ id: "1" }],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      }),
    );
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: store,
      fetchImpl,
    });
    const res = await client.get<{ id: string }[]>("/admin/users", {
      page: 1,
      q: "",
      role: undefined,
    });
    expect(res.data).toEqual([{ id: "1" }]);
    expect(res.meta?.total).toBe(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${BASE}/api/v1/admin/users?page=1`);
    expect(authHeader(init)).toBe("Bearer old-access");
  });

  it("maps the error envelope to a typed ApiError", async () => {
    const fetchImpl = vi.fn(async () =>
      json(422, {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          details: [{ path: ["title"], message: "Required" }],
        },
      }),
    );
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: store,
      fetchImpl,
    });
    const err = await client.post("/campaigns", {}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(422);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.message).toBe("Invalid input");
    expect(err.fieldErrors).toEqual({ title: "Required" });
  });

  it("refreshes once on TOKEN_EXPIRED and retries with the new token", async () => {
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/auth/refresh")) {
        expect(JSON.parse(String(init?.body))).toEqual({
          refreshToken: "old-refresh",
        });
        return json(200, {
          success: true,
          data: { accessToken: "new-access", refreshToken: "new-refresh" },
        });
      }
      return authHeader(init) === "Bearer new-access"
        ? json(200, { success: true, data: { ok: true } })
        : expired();
    });
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: store,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    const res = await client.get<{ ok: boolean }>("/auth/me");
    expect(res.data).toEqual({ ok: true });
    expect(store.getAccessToken()).toBe("new-access");
    expect(store.getRefreshToken()).toBe("new-refresh");
    expect(
      fetchImpl.mock.calls.filter(([u]) => String(u).endsWith("/auth/refresh")),
    ).toHaveLength(1);
  });

  it("shares a single refresh between concurrent 401s (single-flight)", async () => {
    let releaseRefresh!: () => void;
    const refreshGate = new Promise<void>((r) => (releaseRefresh = r));
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/auth/refresh")) {
        await refreshGate;
        return json(200, {
          success: true,
          data: { accessToken: "new-access", refreshToken: "new-refresh" },
        });
      }
      return authHeader(init) === "Bearer new-access"
        ? json(200, { success: true, data: url })
        : expired();
    });
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: store,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    const pending = Promise.all([
      client.get("/a"),
      client.get("/b"),
      client.get("/c"),
    ]);
    await vi.waitFor(() =>
      expect(
        fetchImpl.mock.calls.filter(([u]) =>
          String(u).endsWith("/auth/refresh"),
        ),
      ).toHaveLength(1),
    );
    releaseRefresh();
    const results = await pending;

    expect(results.map((r) => r.data)).toEqual([
      `${BASE}/api/v1/a`,
      `${BASE}/api/v1/b`,
      `${BASE}/api/v1/c`,
    ]);
    expect(
      fetchImpl.mock.calls.filter(([u]) => String(u).endsWith("/auth/refresh")),
    ).toHaveLength(1);
  });

  it("clears the session and notifies when refresh fails", async () => {
    const onSessionExpired = vi.fn();
    const fetchImpl = vi.fn(async (url: string) =>
      url.endsWith("/auth/refresh")
        ? json(401, {
            success: false,
            error: { code: "UNAUTHORIZED", message: "Invalid refresh token" },
          })
        : expired(),
    );
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: store,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      onSessionExpired,
    });
    const err = await client.get("/auth/me").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe("TOKEN_EXPIRED");
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(store.getAccessToken()).toBeNull();
    expect(store.getRefreshToken()).toBeNull();
  });

  it("does not refresh for non-expiry 401s or unauthenticated calls", async () => {
    const fetchImpl = vi.fn(async () =>
      json(401, {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Invalid credentials" },
      }),
    );
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: createMemoryTokenStore(),
      fetchImpl,
    });
    const err = await client
      .post("/auth/login", { email: "a@b.c", password: "x" }, { auth: false })
      .catch((e) => e);
    expect(err.code).toBe("UNAUTHORIZED");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("sends the Idempotency-Key header and multipart bodies untouched", async () => {
    const fetchImpl = vi.fn(async () =>
      json(201, { success: true, data: { id: "t1" } }),
    );
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: store,
      fetchImpl,
    });
    await client.post(
      "/admin/wallets/u1/adjust",
      { type: "CREDIT", amountPaise: 100, reason: "test" },
      { idempotencyKey: "key-123" },
    );
    const init = (
      fetchImpl.mock.calls[0] as unknown as [string, RequestInit]
    )[1];
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBe(
      "key-123",
    );

    const fd = new FormData();
    fd.append("file", new Blob(["x"], { type: "image/png" }), "a.png");
    await client.upload("/campaigns/upload-image", fd);
    const uploadInit = (
      fetchImpl.mock.calls[1] as unknown as [string, RequestInit]
    )[1];
    expect(uploadInit.body).toBe(fd);
    expect(
      (uploadInit.headers as Record<string, string>)["Content-Type"],
    ).toBeUndefined();
  });

  it("wraps network failures as NETWORK_ERROR", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const client = createApiClient({
      baseUrl: BASE,
      tokenStore: store,
      fetchImpl,
    });
    const err = await client.get("/x").catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.code).toBe("NETWORK_ERROR");
    expect(err.status).toBe(0);
  });
});

describe("buildQuery", () => {
  it("drops empty values and encodes the rest", () => {
    expect(
      buildQuery({
        q: "a b",
        page: 2,
        empty: "",
        nil: null,
        undef: undefined,
        flag: false,
      }),
    ).toBe("?q=a+b&page=2&flag=false");
    expect(buildQuery({})).toBe("");
  });
});
