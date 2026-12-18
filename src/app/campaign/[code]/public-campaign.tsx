"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CircleExclamationPoint, Gift, Smartphone, Sparkles } from "lucide-react";
import { CampaignThumb } from "@/components/campaign/campaign-parts";
import { PlatformLabel } from "@/components/campaign/platform-label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { API_BASE_URL, api, errorMessage, isApiError } from "@/lib/api";
import { APP_DOWNLOAD_URL, APP_NAME } from "@/lib/config";
import { formatDate, formatINR, humanize } from "@/lib/format";
import type { ClickResponse, PublicLinkResponse } from "@/lib/types";

function detectDevice(): { deviceType: string; platform: string } {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isTablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua);
  const isMobile = !isTablet && /Mobi|Android|iPhone|iPod|Windows Phone/i.test(ua);
  const platform = /Android/i.test(ua)
    ? "android"
    : /iPhone|iPad|iPod/i.test(ua)
      ? "ios"
      : /Windows/i.test(ua)
        ? "windows"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "macos"
          : /Linux/i.test(ua)
            ? "linux"
            : "other";
  return { deviceType: isTablet ? "tablet" : isMobile ? "mobile" : "desktop", platform };
}

function isSafeRedirect(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function PublicCampaign() {
  const { code } = useParams<{ code: string }>();
  const [opening, setOpening] = React.useState(false);
  const [clickError, setClickError] = React.useState<string | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["/links", code],
    queryFn: ({ signal }) => api.get<PublicLinkResponse>(`/links/${encodeURIComponent(code)}`, undefined, signal).then((r) => r.data),
    retry: (count, e) => !(isApiError(e) && e.status < 500) && count < 2,
  });

  const openReel = async () => {
    setOpening(true);
    setClickError(null);
    try {
      const { data: click } = await api.post<ClickResponse>(`/links/${encodeURIComponent(code)}/click`, detectDevice());
      if (!isSafeRedirect(click.redirectUrl)) throw new Error("Invalid redirect");
      window.location.assign(click.redirectUrl);
    } catch (e) {
      if (isApiError(e) && e.status > 0 && e.status < 500) {
        setClickError(errorMessage(e));
        setOpening(false);
        return;
      }
      // Network/server hiccup: fall back to the server-side tracking redirect (records the click, then 302s).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- absolute API URL, not an app route
      window.location.assign(`${API_BASE_URL}/c/${encodeURIComponent(code)}`);
    }
  };

  const campaign = data?.campaign;
  const activities = campaign?.activities?.filter((a) => a.isActive !== false) ?? [];
  const maxEarn = activities.reduce((s, a) => s + Number(a.rewardPaise ?? 0) * (a.maxPerUser || 1), 0);
  const ig = campaign?.influencer?.socialAccounts?.[0];
  const inactive = data && (data.link?.isActive === false || (campaign?.status && !["ACTIVE", "APPROVED"].includes(campaign.status)));

  return (
    <div className="min-h-dvh bg-gradient-to-b from-primary/10 via-background to-background">
      <header className="mx-auto flex max-w-lg items-center gap-2 px-4 py-5">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Sparkles className="size-4" />
        </span>
        <span className="font-semibold">{APP_NAME}</span>
      </header>
      <main className="mx-auto max-w-lg px-4 pb-12">
        {isLoading ? (
          <Card className="overflow-hidden">
            <Skeleton className="aspect-square w-full rounded-none" />
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        ) : error || !campaign ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <CircleExclamationPoint className="size-10 text-muted-foreground" />
              <p className="text-lg font-semibold">{isApiError(error) && error.status === 404 ? "This link doesn't exist" : "Couldn't load this campaign"}</p>
              <p className="text-sm text-muted-foreground">
                {isApiError(error) && error.status === 404 ? "It may have been removed or mistyped." : errorMessage(error)}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="aspect-square w-full bg-muted">
              <CampaignThumb src={campaign.imageUrl} className="size-full rounded-none border-0" />
            </div>
            <CardContent className="space-y-5 p-5">
              <div className="space-y-2">
                {campaign.influencer && (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{campaign.influencer.displayName}</span>
                    {ig && <> · @{ig.handle.replace(/^@/, "")}</>}
                  </p>
                )}
                <h1 className="text-2xl font-semibold leading-tight">{campaign.title}</h1>
                {campaign.description && <p className="whitespace-pre-line text-sm text-muted-foreground">{campaign.description}</p>}
                {campaign.endDate && <p className="text-xs text-muted-foreground">Ends {formatDate(campaign.endDate)}</p>}
              </div>

              {inactive ? (
                <div className="rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground">This campaign isn&apos;t accepting new participants right now.</div>
              ) : null}

              <Button size="lg" className="w-full" onClick={openReel} loading={opening}>
                <PlatformLabel platform={campaign.platform} name={campaign.platformName} open />
              </Button>
              {clickError && (
                <p role="alert" className="text-center text-sm text-destructive">
                  {clickError}
                </p>
              )}

              {activities.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-sm font-semibold">
                      <Gift className="size-4 text-primary" /> {maxEarn > 0 ? "Earn rewards" : "What to do"}
                    </p>
                    {maxEarn > 0 && <Badge variant="success">Up to {formatINR(maxEarn)}</Badge>}
                  </div>
                  <ul className="divide-y rounded-lg border">
                    {activities.map((a) => (
                      <li key={a.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                        <div className="min-w-0">
                          <p className="font-medium">{a.title}</p>
                          <p className="text-xs text-muted-foreground">{humanize(a.type)}</p>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums">{Number(a.rewardPaise) > 0 ? formatINR(a.rewardPaise) : "No reward"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {campaign.instructions && (
                <div className="rounded-lg bg-muted/60 p-3 text-sm">
                  <p className="mb-1 font-medium">How to take part</p>
                  <p className="whitespace-pre-line text-muted-foreground">{campaign.instructions}</p>
                </div>
              )}

              <div className="flex gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
                <Smartphone className="mt-0.5 size-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{maxEarn > 0 ? "Get the app to claim rewards" : "Get the app to send your screenshot"}</p>
                  <p className="text-muted-foreground">
                    {maxEarn > 0
                      ? `Rewards are claimed in the ${APP_NAME} mobile app: complete the activities, upload your proof, and withdraw to UPI once verified.`
                      : `Open this campaign in the ${APP_NAME} mobile app and upload a screenshot when you are done.`}
                  </p>
                  {APP_DOWNLOAD_URL && (
                    <Button asChild size="sm" variant="outline" className="mt-2">
                      <a href={APP_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
                        Download the app
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
        <p className="mt-6 text-center text-xs text-muted-foreground">Clicks are counted for analytics only and never count as likes, comments or shares.</p>
      </main>
    </div>
  );
}
