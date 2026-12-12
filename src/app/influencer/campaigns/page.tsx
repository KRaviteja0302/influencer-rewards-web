"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Megaphone, Plus } from "lucide-react";
import { BudgetMini, CampaignThumb } from "@/components/campaign/campaign-parts";
import { VerificationBanner } from "@/components/campaign/verification-banner";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FilterBar, SearchInput } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiQuery } from "@/hooks/use-api";
import { useInfluencerProfile } from "@/hooks/use-influencer";
import { useListState } from "@/hooks/use-list-state";
import { formatDate, formatNumber } from "@/lib/format";
import type { Campaign, CampaignStatus } from "@/lib/types";

const TABS: { value: CampaignStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "PENDING_APPROVAL", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "PAUSED", label: "Paused" },
  { value: "REJECTED", label: "Rejected" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

function CampaignList({ initialQ, initialStatus }: { initialQ: string; initialStatus: CampaignStatus | "" }) {
  const router = useRouter();
  const list = useListState<{ status: CampaignStatus | "" }>({ status: initialStatus }, { q: initialQ });
  // `/campaigns/mine` filters by status server-side; the search box narrows the current page client-side.
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<Campaign[]>("/campaigns/mine", {
    page: list.page,
    limit: list.limit,
    status: list.filters.status || undefined,
  });
  const term = list.q.trim().toLowerCase();
  const rows = term ? data?.data.filter((c) => c.title.toLowerCase().includes(term) || c.description.toLowerCase().includes(term)) : data?.data;

  const columns: Column<Campaign>[] = [
    {
      key: "campaign",
      header: "Campaign",
      cell: (c) => (
        <div className="flex min-w-56 items-center gap-3">
          <CampaignThumb src={c.imageUrl} />
          <div className="min-w-0">
            <p className="truncate font-medium">{c.title}</p>
            <p className="text-xs text-muted-foreground">{c.activities?.length ?? 0} activities</p>
          </div>
        </div>
      ),
    },
    { key: "status", header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
    {
      key: "clicks",
      header: "Clicks",
      className: "tabular-nums",
      cell: (c) =>
        c.stats ? (
          <span>
            {formatNumber(c.stats.totalClicks)} <span className="text-xs text-muted-foreground">({formatNumber(c.stats.uniqueClicks)} unique)</span>
          </span>
        ) : (
          "—"
        ),
    },
    { key: "conv", header: "Conversions", className: "tabular-nums", cell: (c) => (c.stats ? formatNumber(c.stats.verifiedConversions) : "—") },
    { key: "budget", header: "Budget", cell: (c) => <BudgetMini budget={c.budget} /> },
    {
      key: "dates",
      header: "Schedule",
      cell: (c) => (
        <span className="whitespace-nowrap text-sm">
          {formatDate(c.startDate)} – {formatDate(c.endDate)}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(c) => c.id}
      loading={isLoading || isFetching}
      error={error}
      onRetry={() => refetch()}
      meta={data?.meta}
      onPageChange={list.setPage}
      onLimitChange={list.setLimit}
      onRowClick={(c) => router.push(`/influencer/campaigns/${c.id}`)}
      emptyTitle={term ? "No campaigns match your search" : "No campaigns here"}
      emptyDescription={term ? "Try another term or clear the search." : "Campaigns you create will be listed here."}
      emptyIcon={Megaphone}
      toolbar={
        <FilterBar>
          <Tabs value={list.filters.status || "ALL"} onValueChange={(v) => list.setFilter("status", v === "ALL" ? "" : (v as CampaignStatus))}>
            <TabsList>
              {TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search campaigns" className="lg:ml-auto" />
        </FilterBar>
      }
    />
  );
}

export default function InfluencerCampaignsPage() {
  const params = useSearchParams();
  const profile = useInfluencerProfile();
  const verified = profile.data?.verificationStatus === "VERIFIED";
  const q = params.get("q") ?? "";
  const status = (params.get("status") ?? "") as CampaignStatus | "";
  return (
    <div className="space-y-6">
      <PageHeader
        title="Campaigns"
        description="Create campaigns, share tracking links and follow their performance."
        actions={
          verified ? (
            <Button asChild>
              <Link href="/influencer/campaigns/new">
                <Plus /> New campaign
              </Link>
            </Button>
          ) : undefined
        }
      />
      {!profile.isLoading && <VerificationBanner influencer={profile.data} />}
      <CampaignList key={`${q}|${status}`} initialQ={q} initialStatus={status} />
    </div>
  );
}
