"use client";

import * as React from "react";
import Link from "next/link";
import { MousePointerClick, Repeat, Users, X } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { ClicksChart, DevicesChart } from "@/components/shared/charts";
import { DateRange, FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { useApiQuery } from "@/hooks/use-api";
import { formatNumber, istDayOffset, istDayToISO } from "@/lib/format";
import type { ClickAnalytics } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";

const PRESETS = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
];

function Analytics() {
  const { hasPermission } = useAuth();
  const [range, setRange] = React.useState({ from: istDayOffset(-29), to: istDayOffset(0) });
  const [campaign, setCampaign] = React.useState<{ id: string; title: string } | null>(null);
  const { data, isLoading, error, refetch } = useApiQuery<ClickAnalytics>("/admin/analytics/clicks", {
    from: range.from ? istDayToISO(range.from, "start") : undefined,
    to: range.to ? istDayToISO(range.to, "end") : undefined,
    campaignId: campaign?.id,
  });
  const d = data?.data;
  const totals = (d?.daily ?? []).reduce(
    (acc, r) => ({ total: acc.total + (r.total ?? 0), unique: acc.unique + (r.unique ?? 0) }),
    { total: 0, unique: 0 },
  );
  const maxTop = Math.max(1, ...(d?.topCampaigns ?? []).map((t) => t.total));
  const loading = isLoading && !d;

  return (
    <div className="space-y-6">
      <PageHeader title="Click analytics" description="Tracking-link clicks across all campaigns. Clicks are never counted as likes, comments or shares." />
      <Card className="p-4">
        <FilterBar>
          <div className="flex gap-1">
            {PRESETS.map((p) => (
              <Button
                key={p.days}
                size="sm"
                variant={range.from === istDayOffset(-(p.days - 1)) && range.to === istDayOffset(0) ? "secondary" : "ghost"}
                onClick={() => setRange({ from: istDayOffset(-(p.days - 1)), to: istDayOffset(0) })}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <DateRange from={range.from} to={range.to} onChange={setRange} />
          {campaign && (
            <Badge variant="outline" className="h-8 gap-2 px-3 text-sm">
              {campaign.title}
              <button type="button" aria-label="Clear campaign filter" onClick={() => setCampaign(null)}>
                <X className="size-3.5" />
              </button>
            </Badge>
          )}
        </FilterBar>
      </Card>

      {error && !d ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total clicks" value={formatNumber(totals.total)} icon={MousePointerClick} loading={loading} />
            <StatCard label="Unique clicks" value={formatNumber(totals.unique)} icon={Users} loading={loading} />
            <StatCard label="Repeat clicks" value={formatNumber(Math.max(0, totals.total - totals.unique))} icon={Repeat} loading={loading} />
          </div>
          <ClicksChart data={d?.daily} loading={loading} title="Daily clicks" description="Selected period" showRepeat />
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Top campaigns</CardTitle>
                <CardDescription>By total clicks in the selected period. Click a row to filter.</CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-48 w-full" />
                ) : !d?.topCampaigns?.length ? (
                  <EmptyState title="No campaign clicks in this period" className="py-6" />
                ) : (
                  <ul className="space-y-1">
                    {d.topCampaigns.map((t) => (
                      <li key={t.campaignId}>
                        <button
                          type="button"
                          className="w-full rounded-lg p-2 text-left transition-colors hover:bg-muted/60"
                          onClick={() => setCampaign({ id: t.campaignId, title: t.title })}
                        >
                          <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                            <span className="truncate font-medium">{t.title}</span>
                            <span className="shrink-0 tabular-nums">
                              {formatNumber(t.total)} <span className="text-xs text-muted-foreground">/ {formatNumber(t.unique)} unique</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-muted">
                            <div className="h-full rounded-full bg-chart-1" style={{ width: `${(t.total / maxTop) * 100}%` }} />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {campaign && hasPermission("CAMPAIGNS_MANAGE") && (
                  <Button variant="link" className="mt-2 px-0" asChild>
                    <Link href={`/admin/campaigns/${campaign.id}`}>Open campaign details</Link>
                  </Button>
                )}
              </CardContent>
            </Card>
            <DevicesChart devices={d?.devices} loading={loading} />
          </div>
        </>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <RequirePermission permission="REPORTS_VIEW">
      <Analytics />
    </RequirePermission>
  );
}
