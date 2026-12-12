"use client";

import Link from "next/link";
import {
  BadgeCheck,
  Banknote,
  FileText,
  IndianRupee,
  Megaphone,
  MousePointerClick,
  ShieldExclamationPoint,
  Users,
} from "lucide-react";
import { ClicksChart, ColumnChart } from "@/components/shared/charts";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ErrorState } from "@/components/shared/states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ADMIN_NAV } from "@/components/layout/nav-config";
import { useApiQuery } from "@/hooks/use-api";
import { formatINR, formatNumber } from "@/lib/format";
import type { AdminDashboard } from "@/lib/types";
import { displayName } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

function QuickLinks() {
  const { hasPermission } = useAuth();
  const items = ADMIN_NAV.flatMap((g) => g.items).filter((i) => i.permission && hasPermission(i.permission));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your workspace</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sections have been assigned to your account yet. Ask a super admin to grant permissions.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((i) => (
              <Link key={i.href} href={i.href} className="flex items-center gap-3 rounded-lg border p-3 text-sm font-medium transition-colors hover:bg-accent">
                <i.icon className="size-4 text-primary" /> {i.label}
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminDashboardPage() {
  const { user, hasPermission } = useAuth();
  const canView = hasPermission("REPORTS_VIEW");
  const { data, isLoading, error, refetch } = useApiQuery<AdminDashboard>(canView ? "/admin/dashboard" : null);
  const d = data?.data;
  const loading = isLoading && !d;

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome back, ${user ? displayName(user).split(" ")[0] : ""}`} description="Platform overview for the last 30 days." />
      {!canView ? (
        <QuickLinks />
      ) : error && !d ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Users" value={formatNumber(d?.users)} icon={Users} loading={loading} href={hasPermission("USERS_MANAGE") ? "/admin/users" : undefined} />
            <StatCard
              label="Influencers"
              value={formatNumber(d?.influencers)}
              hint={`${formatNumber(d?.pendingInfluencers)} awaiting verification`}
              icon={BadgeCheck}
              loading={loading}
              tone={d?.pendingInfluencers ? "warning" : "default"}
              href={hasPermission("INFLUENCERS_MANAGE") ? "/admin/influencers" : undefined}
            />
            <StatCard
              label="Active campaigns"
              value={formatNumber(d?.activeCampaigns)}
              hint={`${formatNumber(d?.pendingCampaigns)} pending approval`}
              icon={Megaphone}
              loading={loading}
              href={hasPermission("CAMPAIGNS_MANAGE") ? "/admin/campaigns" : undefined}
            />
            <StatCard
              label="Total clicks"
              value={formatNumber(d?.totalClicks)}
              hint={`${formatNumber(d?.uniqueClicks)} unique`}
              icon={MousePointerClick}
              loading={loading}
              href="/admin/analytics"
            />
            <StatCard
              label="Pending activity reviews"
              value={formatNumber(d?.pendingSubmissions)}
              icon={FileText}
              loading={loading}
              tone={d?.pendingSubmissions ? "warning" : "default"}
              href={hasPermission("VERIFICATIONS_MANAGE") ? "/admin/verifications" : undefined}
            />
            <StatCard
              label="Pending withdrawals"
              value={formatNumber(d?.pendingWithdrawals)}
              icon={Banknote}
              loading={loading}
              tone={d?.pendingWithdrawals ? "warning" : "default"}
              href={hasPermission("WITHDRAWALS_MANAGE") ? "/admin/withdrawals" : undefined}
            />
            <StatCard
              label="Open fraud flags"
              value={formatNumber(d?.openFraudFlags)}
              icon={ShieldExclamationPoint}
              loading={loading}
              tone={d?.openFraudFlags ? "danger" : "default"}
              href={hasPermission("FRAUD_MANAGE") ? "/admin/fraud" : undefined}
            />
            <StatCard
              label="Rewards earned / paid out"
              value={formatINR(d?.totalRewardsPaise)}
              hint={`${formatINR(d?.totalPaidOutPaise)} paid out`}
              icon={IndianRupee}
              loading={loading}
              tone="success"
              href="/admin/payments"
            />
          </div>
          <ClicksChart data={d?.clicksLast30Days} loading={loading} title="Clicks" description="Total vs unique tracking-link clicks, last 30 days" />
          <div className="grid gap-4 lg:grid-cols-2">
            <ColumnChart data={d?.signupsLast30Days} valueKey="count" label="Signups" title="Signups" description="New accounts per day, last 30 days" loading={loading} />
            <ColumnChart
              data={d?.payoutsLast30Days}
              valueKey="amountPaise"
              label="Paid out"
              money
              title="Payouts"
              description="Withdrawals paid per day, last 30 days"
              loading={loading}
            />
          </div>
        </>
      )}
    </div>
  );
}
