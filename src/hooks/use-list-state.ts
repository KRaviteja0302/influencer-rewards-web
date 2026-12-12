"use client";

import * as React from "react";
import { useDebouncedValue } from "./use-api";

/** Pagination + search + filter state for list pages. Any filter/search change resets to page 1. */
export function useListState<F extends Record<string, string>>(initialFilters: F, opts: { q?: string; limit?: number } = {}) {
  const [page, setPage] = React.useState(1);
  const [limit, setLimitState] = React.useState(opts.limit ?? 20);
  const [q, setQState] = React.useState(opts.q ?? "");
  const [filters, setFilters] = React.useState<F>(initialFilters);
  const debouncedQ = useDebouncedValue(q.trim());

  const setQ = React.useCallback((v: string) => {
    setQState(v);
    setPage(1);
  }, []);
  const setFilter = React.useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }, []);
  const setLimit = React.useCallback((n: number) => {
    setLimitState(n);
    setPage(1);
  }, []);

  const query = React.useMemo(
    () => ({ page, limit, ...(debouncedQ ? { q: debouncedQ } : {}), ...filters }),
    [page, limit, debouncedQ, filters],
  );

  return { page, setPage, limit, setLimit, q, setQ, filters, setFilter, query };
}
