"use client";

import * as React from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { api, errorMessage, type ApiResult, type QueryValue } from "@/lib/api";

/** Open pages load their numbers again this often (not while the browser tab is hidden). */
const AUTO_REFRESH_MS = 30_000;

/**
 * GET a contract endpoint. The query key is `[path, query]`, so invalidation can target a path prefix.
 * Refreshes by itself; pass `refetchInterval: false` on pages where people type into a form made from the data.
 * `isFetching` is true only when other data is asked for (page, filter), so the refresh does not flicker.
 */
export function useApiQuery<T>(
  path: string | null,
  query?: Record<string, QueryValue>,
  options: { enabled?: boolean; refetchInterval?: number | false } = {},
) {
  const interval = options.refetchInterval ?? AUTO_REFRESH_MS;
  const result = useQuery<ApiResult<T>>({
    queryKey: [path, query ?? {}],
    queryFn: ({ signal }) => api.get<T>(path as string, query, signal),
    enabled: !!path && (options.enabled ?? true),
    placeholderData: keepPreviousData,
    refetchInterval: interval,
    refetchOnWindowFocus: interval !== false,
  });
  return { ...result, isFetching: result.isPlaceholderData };
}

export function invalidatePaths(qc: QueryClient, prefixes: string[]) {
  return qc.invalidateQueries({
    predicate: (q) => {
      const key = q.queryKey[0];
      return typeof key === "string" && prefixes.some((p) => key.startsWith(p));
    },
  });
}

interface ActionOptions<TRes> {
  success?: string | ((res: TRes) => string);
  /** Path prefixes to invalidate after success. */
  invalidate?: string[];
  onSuccess?: (res: TRes) => void;
}

/** Mutation with consistent toasts + cache invalidation. */
export function useApiAction<TVars, TRes = unknown>(fn: (vars: TVars) => Promise<TRes>, opts: ActionOptions<TRes> = {}) {
  const qc = useQueryClient();
  return useMutation<TRes, Error, TVars>({
    mutationFn: fn,
    onSuccess: async (res) => {
      if (opts.success) toast.success(typeof opts.success === "function" ? opts.success(res) : opts.success);
      if (opts.invalidate?.length) await invalidatePaths(qc, opts.invalidate);
      opts.onSuccess?.(res);
    },
    onError: (e) => {
      toast.error(errorMessage(e));
    },
  });
}

export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
