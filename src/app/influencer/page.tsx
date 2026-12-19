"use client";

import Link from "next/link";
import { CircleCheck, Clock, IndianRupee, Megaphone, MousePointerClick, Plus, Users } from "lucide-react";
import { BudgetMini, CampaignThumb } from "@/components/campaign/campaign-parts";
import { VerificationBanner } from "@/components/campaign/verification-banner";
import { ClicksChart } from "@/components/shared/charts";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { useApiQuery } from "@/hooks/use-api";
import { useInfluencerProfile } from "@/hooks/use-influencer";
import { formatINR, formatNumber, formatPercent, humanize } from "@/lib/format";
import { CAMPAIGN_STATUSES, type InfluencerDashboard } from "@/lib/types";

export default function InfluencerDashboardPage() {
  const profile = useInfluencerProfile();
  const influencer = profile.data;
  const hasProfile = !!influencer;
  const { data, isLoading, error, refetch } = useApiQuery<InfluencerDashboard>(hasProfile ? "/influencers/me/dashboard" : null);
  const d = data?.data;
  const t = d?.totals;
  const loading = (isLoading || profile.isLoading) && !d;
  const verified = influencer?.verificationStatus === "VERIFIED";

  return (
    <div className="space-y-6">
      <PageHeader
        title={influencer ? `Hi, ${influencer.displayName}` : "Dashboard"}
        description="How your campaigns are performing."
        actions={
          verified && (
            <Button asChild>
              <Link href="/influencer/campaigns/new">
                <Plus /> New campaign
              </Link>
            </Button>
          )
        }
      />
      {profile.error ? (
        <Card>
          <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
        </Card>
      ) : (
        <VerificationBanner influencer={influencer} />
      )}

      {hasProfile &&
        (error && !d ? (
          <Card>
            <ErrorState error={error} onRetry={() => refetch()} />
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total clicks" value={formatNumber(t?.totalClicks)} hint={`${formatNumber(t?.repeatClicks)} repeat`} icon={MousePointerClick} loading={loading} />
              <StatCard label="Unique clicks" value={formatNumber(t?.uniqueClicks)} icon={Users} loading={loading} />
              <StatCard label="Verified conversions" value={formatNumber(t?.verifiedConversions)} hint={`${formatNumber(t?.pendingActivities)} pending review`} icon={CircleCheck} tone="success" loading={loading} />
              <StatCard
                label="Budget spent"
                value={formatINR(t?.budgetSpentPaise)}
                hint={`of ${formatINR(t?.budgetTotalPaise)} · ${formatPercent(t?.utilizationPct)} used`}
                icon={IndianRupee}
                loading={loading}
              />
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              <ClicksChart className="lg:col-span-2" data={d?.clicksLast30Days} loading={loading} description="All campaigns, last 30 days" />
              <Card>
                <CardHeader>
                  <CardTitle>Campaigns by status</CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <Skeleton className="h-48 w-full" />
                  ) : (
                    <ul className="divide-y text-sm">
                      {CAMPAIGN_STATUSES.filter((s) => (d?.campaignsByStatus?.[s] ?? 0) > 0).map((s) => (
                        <li key={s} className="flex items-center justify-between py-2">
                          <StatusBadge status={s} />
                          <Link href={`/influencer/campaigns?status=${s}`} className="font-medium tabular-nums hover:underline">
                            {formatNumber(d?.campaignsByStatus?.[s])}
                          </Link>
                        </li>
                      ))}
                      {!CAMPAIGN_STATUSES.some((s) => (d?.campaignsByStatus?.[s] ?? 0) > 0) && (
                        <li className="py-6 text-center text-muted-foreground">No campaigns yet</li>
                      )}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Recent campaigns</CardTitle>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/influencer/campaigns">View all</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-32 w-full" />
                ) : !d?.recentCampaigns?.length ? (
                  <EmptyState
                    icon={Megaphone}
                    title="No campaigns yet"
                    description={verified ? "Create your first campaign to start tracking clicks and rewarding engagement." : "Your account is blocked, so you cannot create campaigns."}
                    action={
                      verified && (
                        <Button asChild size="sm">
                          <Link href="/influencer/campaigns/new">
                            <Plus /> New campaign
                          </Link>
                        </Button>
                      )
                    }
                  />
                ) : (
                  <ul className="divide-y">
                    {d.recentCampaigns.map((c) => (
                      <li key={c.id}>
                        <Link href={`/influencer/campaigns/${c.id}`} className="flex flex-col gap-3 py-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <CampaignThumb src={c.imageUrl} />
                            <div className="min-w-0">
                              <p className="truncate font-medium">{c.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {c.activities?.length ?? 0} activities · {humanize(c.status)}
                              </p>
                            </div>
                          </div>
                          <StatusBadge status={c.status} />
                          <BudgetMini budget={c.budget} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </>
        ))}
      {!hasProfile && !profile.isLoading && !profile.error && (
        <Card>
          <EmptyState icon={Clock} title="Your stats will appear here" description="Set up your influencer profile to get started." />
        </Card>
      )}
    </div>
  );
}
