"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FileDown } from "lucide-react";
import { BudgetMini } from "@/components/campaign/campaign-parts";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { formatDate, formatINR, formatNumber, formatPercent, toPaise } from "@/lib/format";
import type { Campaign } from "@/lib/types";
import { downloadCsv } from "@/lib/utils";

const PAGE_SIZE = 100;
const MAX_PAGES = 20;

async function fetchAllCampaigns(signal?: AbortSignal): Promise<Campaign[]> {
  const all: Campaign[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await api.get<Campaign[]>("/campaigns/mine", { page, limit: PAGE_SIZE }, signal);
    all.push(...res.data);
    if (page >= (res.meta?.totalPages ?? 1) || res.data.length < PAGE_SIZE) break;
  }
  return all;
}

function n(v: number | undefined) {
  return v ?? 0;
}

export default function ReportsPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["/campaigns/mine", { all: true }],
    queryFn: ({ signal }) => fetchAllCampaigns(signal),
    refetchInterval: 60_000,
  });
  const campaigns = React.useMemo(() => data ?? [], [data]);

  const clickTotals = campaigns.reduce(
    (a, c) => ({
      total: a.total + n(c.stats?.totalClicks),
      unique: a.unique + n(c.stats?.uniqueClicks),
      repeat: a.repeat + n(c.stats?.repeatClicks),
      conv: a.conv + n(c.stats?.verifiedConversions),
      pending: a.pending + n(c.stats?.pendingActivities),
      rejected: a.rejected + n(c.stats?.rejectedActivities),
    }),
    { total: 0, unique: 0, repeat: 0, conv: 0, pending: 0, rejected: 0 },
  );
  const budgetTotals = campaigns.reduce(
    (a, c) => ({
      total: a.total + toPaise(c.budget?.totalPaise),
      spent: a.spent + toPaise(c.budget?.spentPaise),
      reserved: a.reserved + toPaise(c.budget?.reservedPaise),
      remaining: a.remaining + toPaise(c.budget?.remainingPaise),
    }),
    { total: 0, spent: 0, reserved: 0, remaining: 0 },
  );

  const exportClicks = () =>
    downloadCsv(
      "click-report.csv",
      ["Campaign", "Status", "Start", "End", "Total clicks", "Unique clicks", "Repeat clicks", "Verified conversions", "Pending activities", "Rejected activities", "Conversion rate %"],
      campaigns.map((c) => [
        c.title,
        c.status,
        formatDate(c.startDate),
        formatDate(c.endDate),
        n(c.stats?.totalClicks),
        n(c.stats?.uniqueClicks),
        n(c.stats?.repeatClicks),
        n(c.stats?.verifiedConversions),
        n(c.stats?.pendingActivities),
        n(c.stats?.rejectedActivities),
        c.stats?.uniqueClicks ? ((n(c.stats.verifiedConversions) / c.stats.uniqueClicks) * 100).toFixed(1) : "0.0",
      ]),
    );

  const exportBudget = () =>
    downloadCsv(
      "budget-report.csv",
      ["Campaign", "Status", "Total budget (INR)", "Spent (INR)", "Reserved (INR)", "Remaining (INR)", "Utilisation %"],
      campaigns.map((c) => {
        const total = toPaise(c.budget?.totalPaise);
        const used = toPaise(c.budget?.spentPaise) + toPaise(c.budget?.reservedPaise);
        return [
          c.title,
          c.status,
          (total / 100).toFixed(2),
          (toPaise(c.budget?.spentPaise) / 100).toFixed(2),
          (toPaise(c.budget?.reservedPaise) / 100).toFixed(2),
          (toPaise(c.budget?.remainingPaise) / 100).toFixed(2),
          total ? ((used / total) * 100).toFixed(1) : "0.0",
        ];
      }),
    );

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Click and budget performance across all your campaigns." />
      {isLoading ? (
        <Skeleton className="h-96 w-full rounded-xl" />
      ) : error && !data ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : campaigns.length === 0 ? (
        <Card>
          <EmptyState title="No campaigns yet" description="Reports appear once you have at least one campaign." />
        </Card>
      ) : (
        <Tabs defaultValue="clicks">
          <TabsList>
            <TabsTrigger value="clicks">Click report</TabsTrigger>
            <TabsTrigger value="budget">Budget report</TabsTrigger>
          </TabsList>

          <TabsContent value="clicks">
            <Card className="overflow-hidden">
              <CardHeader className="flex-row items-start justify-between gap-2 border-b">
                <div className="space-y-1">
                  <CardTitle>Clicks &amp; conversions</CardTitle>
                  <CardDescription>All-time totals per campaign.</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={exportClicks}>
                  <FileDown /> Export CSV
                </Button>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Campaign</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Unique</TableHead>
                    <TableHead className="text-right">Repeat</TableHead>
                    <TableHead className="text-right">Conversions</TableHead>
                    <TableHead className="text-right">Pending</TableHead>
                    <TableHead className="text-right">Rejected</TableHead>
                    <TableHead className="text-right">Conv. rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaigns.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <Link href={`/influencer/campaigns/${c.id}`} className="font-medium hover:underline">
                          {c.title}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={c.status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(c.stats?.totalClicks)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(c.stats?.uniqueClicks)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(c.stats?.repeatClicks)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(c.stats?.verifiedConversions)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(c.stats?.pendingActivities)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatNumber(c.stats?.rejectedActivities)}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatPercent(c.stats?.uniqueClicks ? (n(c.stats.verifiedConversions) / c.stats.uniqueClicks) * 100 : 0)}
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/40 font-semibold hover:bg-muted/40">
                    <TableCell>Total</TableCell>
                    <TableCell />
                    <TableCell className="text-right tabular-nums">{formatNumber(clickTotals.total)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(clickTotals.unique)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(clickTotals.repeat)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(clickTotals.conv)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(clickTotals.pending)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(clickTotals.rejected)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatPercent(clickTotals.unique ? (clickTotals.conv / clickTotals.unique) * 100 : 0)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="budget">
            <Card className="overflow-hidden">
              <CardHeader className="flex-row items-start justify-between gap-2 border-b">
                <div className="space-y-1">
                  <CardTitle>Budget utilisation</CardTitle>
                  <CardDescription>Spent = approved rewards; reserved = rewards awaiting verification.</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={exportBudget}>
                  <FileDown /> Export CSV
                </Button>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Campaign</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Spent</TableHead>
                    <TableHead className="text-right">Reserved</TableHead>
                    <TableHead className="text-right">Remaining</TableHead>
                    <TableHead>Utilisation</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {campaigns.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell>
                        <Link href={`/influencer/campaigns/${c.id}`} className="font-medium hover:underline">
                          {c.title}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={c.status} />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatINR(c.budget?.totalPaise)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatINR(c.budget?.spentPaise)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatINR(c.budget?.reservedPaise)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatINR(c.budget?.remainingPaise)}</TableCell>
                      <TableCell>
                        <BudgetMini budget={c.budget} />
                      </TableCell>
                    </TableRow>
                  ))}
                  <TableRow className="bg-muted/40 font-semibold hover:bg-muted/40">
                    <TableCell>Total</TableCell>
                    <TableCell />
                    <TableCell className="text-right tabular-nums">{formatINR(budgetTotals.total)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(budgetTotals.spent)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(budgetTotals.reserved)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatINR(budgetTotals.remaining)}</TableCell>
                    <TableCell className="tabular-nums">
                      {formatPercent(budgetTotals.total ? ((budgetTotals.spent + budgetTotals.reserved) / budgetTotals.total) * 100 : 0)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
