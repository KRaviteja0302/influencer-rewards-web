"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CampaignThumb, BudgetMini } from "@/components/campaign/campaign-parts";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { EnumSelect, FilterBar, SearchInput } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { formatDate, formatNumber } from "@/lib/format";
import { CAMPAIGN_STATUSES, type Campaign, type CampaignStatus } from "@/lib/types";

function CampaignsTable({ initialQ }: { initialQ: string }) {
  const router = useRouter();
  const list = useListState<{ status: CampaignStatus | "" }>({ status: "" }, { q: initialQ });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<Campaign[]>("/admin/campaigns", list.query);

  const columns: Column<Campaign>[] = [
    {
      key: "campaign",
      header: "Campaign",
      cell: (c) => (
        <div className="flex min-w-56 items-center gap-3">
          <CampaignThumb src={c.imageUrl} />
          <div className="min-w-0">
            <p className="truncate font-medium">{c.title}</p>
            <p className="truncate text-xs text-muted-foreground">{c.influencer?.displayName}</p>
          </div>
        </div>
      ),
    },
    { key: "status", header: "Status", cell: (c) => <StatusBadge status={c.status} /> },
    { key: "budget", header: "Budget", cell: (c) => <BudgetMini budget={c.budget} /> },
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
    { key: "conversions", header: "Conversions", className: "tabular-nums", cell: (c) => (c.stats ? formatNumber(c.stats.verifiedConversions) : "—") },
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
      rows={data?.data}
      rowKey={(c) => c.id}
      loading={isLoading || isFetching}
      error={error}
      onRetry={() => refetch()}
      meta={data?.meta}
      onPageChange={list.setPage}
      onLimitChange={list.setLimit}
      onRowClick={(c) => router.push(`/admin/campaigns/${c.id}`)}
      emptyTitle="No campaigns found"
      emptyDescription="Campaigns created by influencers will show up here for approval."
      toolbar={
        <FilterBar>
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search title or influencer" />
          <EnumSelect label="Status" allLabel="All statuses" value={list.filters.status} options={CAMPAIGN_STATUSES} onChange={(v) => list.setFilter("status", v)} />
        </FilterBar>
      }
    />
  );
}

export default function AdminCampaignsPage() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  return (
    <RequirePermission permission="CAMPAIGNS_MANAGE">
      <PageHeader title="Campaigns" description="Approve new campaigns, monitor performance and manage budgets." />
      <CampaignsTable key={q} initialQ={q} />
    </RequirePermission>
  );
}
