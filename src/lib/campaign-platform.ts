import type { PlatformFee } from "@/lib/types";

export type BuiltinPlatform =
  "INSTAGRAM" | "YOUTUBE" | "FACEBOOK" | "GOOGLE_REVIEW" | "X";
/** A built-in app, or the key of an app the admin added (e.g. SNAPCHAT). */
export type CampaignPlatform = BuiltinPlatform | (string & {});

/** Built-in apps, in the order shown in the panel. */
export const ALL_PLATFORMS: BuiltinPlatform[] = [
  "INSTAGRAM",
  "YOUTUBE",
  "FACEBOOK",
  "X",
  "GOOGLE_REVIEW",
];

export const isBuiltin = (p: string | null | undefined): p is BuiltinPlatform =>
  !!p && (ALL_PLATFORMS as string[]).includes(p);

/** App added by the admin in the panel. */
export interface CustomApp {
  key: string;
  name: string;
  domains: string[];
}

let customApps: CustomApp[] = [];
/** Pages that check links load the added apps from /campaigns/fees and set them here. */
export function setCustomApps(list: CustomApp[] | undefined) {
  customApps = list ?? [];
}
export const getCustomApps = (): CustomApp[] => customApps;

/** Name and "Open …" text of any app. `name` is the server's platformName, used for added apps. */
/** Platform fee inside a price. Same rule as the server: never more than the price. */
export function platformFeeOn(pricePaise: number, fee?: PlatformFee): number {
  if (!fee || pricePaise <= 0) return 0;
  return Math.min(
    pricePaise,
    fee.type === "PERCENT"
      ? Math.floor((pricePaise * fee.value + 50) / 100)
      : fee.value,
  );
}

export function platformLabel(
  p: CampaignPlatform | null | undefined,
  name?: string | null,
): { label: string; open: string } {
  if (isBuiltin(p)) return PLATFORM_LABELS[p];
  const label = name || customApps.find((c) => c.key === p)?.name || "Link";
  return { label, open: `Open ${label}` };
}

/** Same rule as the server: only the saved websites, and never a link carrying another address. */
function detectCustom(url: URL, host: string): CampaignPlatform | null {
  let rest: string;
  try {
    rest = decodeURIComponent(`${url.pathname}${url.search}`).toLowerCase();
  } catch {
    return null;
  }
  if (rest.includes("http:") || rest.includes("https:") || rest.includes("//"))
    return null;
  if (
    /(^|\/)(redirect|redir|url|out|away|exit|go|link|l\.php|r)(\/|\.php|$)/i.test(
      url.pathname,
    )
  )
    return null;
  return (
    customApps.find((c) =>
      c.domains.some((d) => host === d || host.endsWith(`.${d}`)),
    )?.key ?? null
  );
}

export const PLATFORM_LABELS: Record<
  BuiltinPlatform,
  { label: string; open: string }
> = {
  INSTAGRAM: { label: "Instagram", open: "Open Instagram" },
  YOUTUBE: { label: "YouTube", open: "Open YouTube" },
  FACEBOOK: { label: "Facebook", open: "Open Facebook" },
  GOOGLE_REVIEW: { label: "Google review", open: "Open Google review" },
  X: { label: "X (Twitter)", open: "Open X" },
};

/** Same rules as the server (backend src/modules/campaigns/platform.ts), which checks the link again. */
export function detectPlatform(link: string): CampaignPlatform | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m|web)\./, "");
  const path = url.pathname;
  const hasPath = path.length > 1;

  switch (host) {
    case "instagram.com":
    case "instagr.am":
      return /^\/(reel|reels|p|tv|share)\/[A-Za-z0-9_-]+/i.test(path)
        ? "INSTAGRAM"
        : null;
    case "youtube.com":
      return /^\/(watch$|shorts\/|live\/|playlist$|channel\/|c\/|user\/|@)/i.test(
        path,
      )
        ? "YOUTUBE"
        : null;
    case "youtu.be":
      return hasPath ? "YOUTUBE" : null;
    case "facebook.com":
      return hasPath &&
        !/^\/(l\.php|flx|login|dialog|sharer|plugins|logout)/i.test(path)
        ? "FACEBOOK"
        : null;
    case "fb.watch":
      return hasPath ? "FACEBOOK" : null;
    case "x.com":
    case "twitter.com":
    case "mobile.twitter.com":
    case "mobile.x.com":
      return /^\/(?!(i|intent|share|login|logout|home|search|explore|settings|hashtag)(\/|$))[A-Za-z0-9_]{1,15}(\/status\/\d{1,25})?\/?$/i.test(
        path,
      )
        ? "X"
        : null;
    case "g.page":
    case "maps.app.goo.gl":
      return hasPath ? "GOOGLE_REVIEW" : null;
    case "maps.google.com":
      return path === "/" || /^\/maps(\/|$)/.test(path)
        ? "GOOGLE_REVIEW"
        : null;
    case "search.google.com":
      return path === "/local/writereview" ? "GOOGLE_REVIEW" : null;
    case "google.com":
    case "google.co.in":
      return /^\/maps(\/|$)/.test(path) ? "GOOGLE_REVIEW" : null;
    default:
      return detectCustom(url, host);
  }
}

/** Google does not allow paid reviews, so these campaigns have no reward and no budget. */
export const isRewardFree = (
  platform: CampaignPlatform | null | undefined,
): boolean => platform === "GOOGLE_REVIEW";
