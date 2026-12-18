"use client";

import * as React from "react";
import { CircleCheck, Clock, CircleX, ExternalLink, Image as ImageIcon, MousePointerClick, Repeat, Users } from "lucide-react";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { formatDate, formatINR, formatNumber, formatPercent, humanize, toPaise } from "@/lib/format";
import type { Activity, Campaign, CampaignBudget, CampaignStats } from "@/lib/types";
import { PlatformLabel } from "./platform-label";
import { cn } from "@/lib/utils";

export function CampaignThumb({ src, className }: { src: string | null | undefined; className?: string }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <span className={cn("flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted", className)}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- campaign image hosted by API storage
        <img src={src} alt="" className="size-full object-cover" onError={() => setFailed(true)} loading="lazy" />
      ) : (
        <ImageIcon className="size-4 text-muted-foreground" />
      )}
    </span>
  );
}

export function utilization(budget: CampaignBudget | null | undefined): number {
  const total = toPaise(budget?.totalPaise);
  if (!total) return 0;
  return ((toPaise(budget?.spentPaise) + toPaise(budget?.reservedPaise)) / total) * 100;
}

export function BudgetMini({ budget }: { budget: CampaignBudget | null | undefined }) {
  if (!budget) return <span className="text-muted-foreground">—</span>;
  const pct = utilization(budget);
  return (
    <div className="w-40 space-y-1">
      <div className="flex justify-between text-xs tabular-nums">
        <span>{formatINR(budget.spentPaise, { whole: true })}</span>
        <span className="text-muted-foreground">of {formatINR(budget.totalPaise, { whole: true })}</span>
      </div>
      <Progress value={pct} aria-label="Budget utilisation" indicatorClassName={pct >= 90 ? "bg-destructive" : undefined} />
    </div>
  );
}

export function CampaignStatsGrid({ stats, loading }: { stats: CampaignStats | undefined; loading?: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard label="Total clicks" value={formatNumber(stats?.totalClicks)} icon={MousePointerClick} loading={loading} />
      <StatCard label="Unique clicks" value={formatNumber(stats?.uniqueClicks)} icon={Users} loading={loading} />
      <StatCard label="Repeat clicks" value={formatNumber(stats?.repeatClicks)} icon={Repeat} loading={loading} />
      <StatCard label="Verified conversions" value={formatNumber(stats?.verifiedConversions)} icon={CircleCheck} tone="success" loading={loading} />
      <StatCard label="Pending activities" value={formatNumber(stats?.pendingActivities)} icon={Clock} tone="warning" loading={loading} />
      <StatCard label="Rejected activities" value={formatNumber(stats?.rejectedActivities)} icon={CircleX} tone="danger" loading={loading} />
    </div>
  );
}

export function BudgetCard({
  budget,
  stats,
  action,
}: {
  budget: CampaignBudget | null | undefined;
  stats?: CampaignStats;
  action?: React.ReactNode;
}) {
  const total = toPaise(stats?.budgetTotalPaise ?? budget?.totalPaise);
  const spent = toPaise(stats?.budgetSpentPaise ?? budget?.spentPaise);
  const reserved = toPaise(stats?.budgetReservedPaise ?? budget?.reservedPaise);
  const remaining = toPaise(stats?.budgetRemainingPaise ?? budget?.remainingPaise);
  const pct = stats?.utilizationPct ?? (total ? ((spent + reserved) / total) * 100 : 0);
  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between">
        <div className="space-y-1">
          <CardTitle>Budget</CardTitle>
          <CardDescription>Reserved = rewards awaiting review; spent = approved rewards.</CardDescription>
        </div>
        {action}
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-semibold tabular-nums">{formatINR(total)}</span>
            <span className="text-sm text-muted-foreground">{formatPercent(pct)} utilised</span>
          </div>
          <div className="flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Spent ${formatINR(spent)}, reserved ${formatINR(reserved)}, remaining ${formatINR(remaining)}`}>
            <div className="h-full bg-primary" style={{ width: `${total ? (spent / total) * 100 : 0}%` }} />
            <div className="h-full bg-warning" style={{ width: `${total ? (reserved / total) * 100 : 0}%` }} />
          </div>
        </div>
        <dl className="grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-primary" aria-hidden /> Spent
            </dt>
            <dd className="font-medium tabular-nums">{formatINR(spent)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-warning" aria-hidden /> Reserved
            </dt>
            <dd className="font-medium tabular-nums">{formatINR(reserved)}</dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <span className="size-2 rounded-full bg-muted-foreground/30" aria-hidden /> Remaining
            </dt>
            <dd className="font-medium tabular-nums">{formatINR(remaining)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}

export function ActivitiesList({ activities }: { activities: Activity[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Eligible activities</CardTitle>
        <CardDescription>Rewards users earn after their activity is verified.</CardDescription>
      </CardHeader>
      <CardContent>
        {activities.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activities configured.</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {activities.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 p-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{a.title}</p>
                    <Badge variant="secondary">{humanize(a.type)}</Badge>
                    {!a.isActive && <Badge variant="outline">Inactive</Badge>}
                  </div>
                  {a.instructions && <p className="text-sm text-muted-foreground">{a.instructions}</p>}
                  <p className="text-xs text-muted-foreground">
                    {a.requiresEvidence ? "Screenshot evidence required" : "No evidence required"} · max {a.maxPerUser} per user
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums">{formatINR(a.rewardPaise)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function CampaignOverview({ campaign }: { campaign: Campaign }) {
  const ig = campaign.influencer?.socialAccounts?.[0];
  return (
    <Card className="overflow-hidden">
      <div className="grid md:grid-cols-[220px_1fr]">
        <div className="aspect-square bg-muted md:aspect-auto">
          <CampaignThumb src={campaign.imageUrl} className="size-full rounded-none border-0" />
        </div>
        <div className="space-y-4 p-5">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              by <span className="font-medium text-foreground">{campaign.influencer?.displayName}</span>
              {ig && (
                <>
                  {" "}
                  ·{" "}
                  <a href={ig.profileUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    @{ig.handle.replace(/^@/, "")}
                  </a>
                </>
              )}
            </p>
            <p className="whitespace-pre-line text-sm">{campaign.description}</p>
          </div>
          {campaign.instructions && (
            <div className="rounded-lg bg-muted/60 p-3 text-sm">
              <p className="mb-1 font-medium">Instructions</p>
              <p className="whitespace-pre-line text-muted-foreground">{campaign.instructions}</p>
            </div>
          )}
          <dl className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Starts</dt>
              <dd className="font-medium">{formatDate(campaign.startDate)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Ends</dt>
              <dd className="font-medium">{formatDate(campaign.endDate)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Link</dt>
              <dd>
                <a href={campaign.reelUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  <PlatformLabel platform={campaign.platform} name={campaign.platformName} open /> <ExternalLink className="size-3" />
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </Card>
  );
}

export function RejectionNotice({ reason, title = "Rejected" }: { reason: string | null | undefined; title?: string }) {
  if (!reason) return null;
  return (
    <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
      <p className="font-medium text-destructive">{title}</p>
      <p className="mt-1 text-muted-foreground">{reason}</p>
    </div>
  );
}
