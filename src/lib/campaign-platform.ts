export type CampaignPlatform = "INSTAGRAM" | "YOUTUBE" | "FACEBOOK" | "GOOGLE_REVIEW";

export const PLATFORM_LABELS: Record<CampaignPlatform, { label: string; open: string }> = {
  INSTAGRAM: { label: "Instagram", open: "Open Instagram" },
  YOUTUBE: { label: "YouTube", open: "Open YouTube" },
  FACEBOOK: { label: "Facebook", open: "Open Facebook" },
  GOOGLE_REVIEW: { label: "Google review", open: "Open Google review" },
};

/** Same rules as the server (backend src/modules/campaigns/platform.ts), which checks the link again. */
export function detectPlatform(link: string): CampaignPlatform | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m|web)\./, "");
  const path = url.pathname;
  const hasPath = path.length > 1;

  switch (host) {
    case "instagram.com":
    case "instagr.am":
      return /^\/(reel|reels|p|tv|share)\/[A-Za-z0-9_-]+/i.test(path) ? "INSTAGRAM" : null;
    case "youtube.com":
      return /^\/(watch$|shorts\/|live\/|playlist$|channel\/|c\/|user\/|@)/i.test(path) ? "YOUTUBE" : null;
    case "youtu.be":
      return hasPath ? "YOUTUBE" : null;
    case "facebook.com":
      return hasPath && !/^\/(l\.php|flx|login|dialog|sharer|plugins|logout)/i.test(path) ? "FACEBOOK" : null;
    case "fb.watch":
      return hasPath ? "FACEBOOK" : null;
    case "g.page":
    case "maps.app.goo.gl":
      return hasPath ? "GOOGLE_REVIEW" : null;
    case "maps.google.com":
      return path === "/" || /^\/maps(\/|$)/.test(path) ? "GOOGLE_REVIEW" : null;
    case "search.google.com":
      return path === "/local/writereview" ? "GOOGLE_REVIEW" : null;
    case "google.com":
    case "google.co.in":
      return /^\/maps(\/|$)/.test(path) ? "GOOGLE_REVIEW" : null;
    default:
      return null;
  }
}

/** Google does not allow paid reviews, so these campaigns have no reward and no budget. */
export const isRewardFree = (platform: CampaignPlatform | null | undefined): boolean => platform === "GOOGLE_REVIEW";
