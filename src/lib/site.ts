import { cacheLife } from "next/cache";
import { API_BASE_URL, API_PREFIX } from "@/lib/api";
import { EMPTY_SITE, type SiteContent, type SiteFaq } from "@/lib/site-info";

export * from "@/lib/site-info";

async function load<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE_URL}${API_PREFIX}${path}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { data: T }).data;
  } catch {
    return null;
  }
}

/** Read on the server and kept for a few minutes, so the page stays fast. The page still works if the API is down. */
export async function getSiteContent(): Promise<SiteContent> {
  "use cache";
  cacheLife("minutes");
  const data = await load<Partial<SiteContent>>("/website");
  const merged = { ...EMPTY_SITE, ...(data ?? {}) };
  return Object.fromEntries(
    Object.entries(merged).map(([k, v]) => [k, typeof v === "string" ? v : ""]),
  ) as unknown as SiteContent;
}

export async function getSiteFaq(): Promise<SiteFaq[]> {
  "use cache";
  cacheLife("minutes");
  const data = await load<SiteFaq[]>("/support/faq");
  return Array.isArray(data) ? data.slice(0, 8) : [];
}

/** This year, for the © line (kept for a day). */
export async function getSiteYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
