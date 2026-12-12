"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { CircleCheck, CircleX, ExternalLink } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ConfirmDialog, ReasonDialog } from "@/components/shared/dialogs";
import { FilterBar, SearchInput } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Avatar, Tabs, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatCompact, formatDate } from "@/lib/format";
import type { AdminInfluencer, VerificationStatus } from "@/lib/types";
import { instagramProfileUrl } from "@/lib/utils";

function InstagramLinks({ inf }: { inf: AdminInfluencer }) {
  if (!inf.socialAccounts?.length) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="space-y-0.5">
      {inf.socialAccounts.map((s) => (
        <a
          key={s.id}
          href={s.profileUrl || instagramProfileUrl(s.handle)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-sm text-primary hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          @{s.handle.replace(/^@/, "")}
          <ExternalLink className="size-3" />
          {s.followersCount != null && <span className="ml-1 text-xs text-muted-foreground">{formatCompact(s.followersCount)} followers</span>}
        </a>
      ))}
    </div>
  );
}

function InfluencersTable({ initialQ }: { initialQ: string }) {
  const list = useListState<{ verificationStatus: VerificationStatus | "" }>({ verificationStatus: initialQ ? "" : "PENDING" }, { q: initialQ });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<AdminInfluencer[]>("/admin/influencers", list.query);
  const [approving, setApproving] = React.useState<AdminInfluencer | null>(null);
  const [rejecting, setRejecting] = React.useState<AdminInfluencer | null>(null);

  const verify = useApiAction(
    (v: { id: string; decision: "VERIFIED" | "REJECTED"; reason?: string }) =>
      api.post(`/admin/influencers/${v.id}/verify`, { decision: v.decision, reason: v.reason }),
    { invalidate: ["/admin/influencers", "/admin/dashboard"] },
  );

  const columns: Column<AdminInfluencer>[] = [
    {
      key: "name",
      header: "Influencer",
      cell: (i) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={i.displayName} src={i.user?.profile?.avatarUrl} />
          <div className="min-w-0">
            <p className="truncate font-medium">{i.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">{i.user?.email ?? i.user?.phone ?? ""}</p>
          </div>
        </div>
      ),
    },
    { key: "ig", header: "Instagram", cell: (i) => <InstagramLinks inf={i} /> },
    { key: "category", header: "Category", cell: (i) => i.category || <span className="text-muted-foreground">—</span> },
    {
      key: "status",
      header: "Verification",
      cell: (i) => (
        <div className="space-y-1">
          <StatusBadge status={i.verificationStatus} />
          {i.verificationStatus === "REJECTED" && i.rejectionReason && (
            <p className="max-w-56 truncate text-xs text-muted-foreground" title={i.rejectionReason}>
              {i.rejectionReason}
            </p>
          )}
        </div>
      ),
    },
    { key: "campaigns", header: "Campaigns", className: "tabular-nums", cell: (i) => i.campaignsCount ?? "—" },
    { key: "created", header: "Submitted", cell: (i) => formatDate(i.createdAt) },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (i) => (
        <div className="flex justify-end gap-2">
          {i.verificationStatus !== "VERIFIED" && (
            <Button size="sm" variant="success" onClick={() => setApproving(i)}>
              <CircleCheck /> Approve
            </Button>
          )}
          {i.verificationStatus !== "REJECTED" && (
            <Button size="sm" variant="outline" onClick={() => setRejecting(i)}>
              <CircleX /> {i.verificationStatus === "VERIFIED" ? "Revoke" : "Reject"}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const tab = list.filters.verificationStatus || "ALL";

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(i) => i.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        emptyTitle={tab === "PENDING" ? "Verification queue is empty" : "No influencers found"}
        emptyDescription={tab === "PENDING" ? "New influencer applications will appear here." : "Try a different search or tab."}
        toolbar={
          <FilterBar>
            <Tabs value={tab} onValueChange={(v) => list.setFilter("verificationStatus", v === "ALL" ? "" : (v as VerificationStatus))}>
              <TabsList>
                <TabsTrigger value="PENDING">Queue</TabsTrigger>
                <TabsTrigger value="VERIFIED">Verified</TabsTrigger>
                <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
                <TabsTrigger value="ALL">All</TabsTrigger>
              </TabsList>
            </Tabs>
            <SearchInput value={list.q} onChange={list.setQ} placeholder="Search name or handle" className="sm:ml-auto" />
          </FilterBar>
        }
      />
      <ConfirmDialog
        open={!!approving}
        onOpenChange={(o) => !o && setApproving(null)}
        title={`Verify ${approving?.displayName ?? "influencer"}?`}
        description="Check that the Instagram account exists and belongs to this person. Verified influencers can create campaigns."
        confirmLabel="Approve & verify"
        onConfirm={async () => {
          if (!approving) return;
          await verify.mutateAsync({ id: approving.id, decision: "VERIFIED" });
        }}
      >
        {approving && <InstagramLinks inf={approving} />}
      </ConfirmDialog>
      <ReasonDialog
        open={!!rejecting}
        onOpenChange={(o) => !o && setRejecting(null)}
        title={`Reject ${rejecting?.displayName ?? "influencer"}?`}
        description="The influencer will see this reason and can resubmit their Instagram account."
        confirmLabel="Reject"
        onSubmit={async (reason) => {
          if (!rejecting) return;
          await verify.mutateAsync({ id: rejecting.id, decision: "REJECTED", reason });
        }}
      />
    </>
  );
}

export default function InfluencersPage() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  return (
    <RequirePermission permission="INFLUENCERS_MANAGE">
      <PageHeader title="Influencers" description="Review Instagram profiles and verify creators before they can run campaigns." />
      <InfluencersTable key={q} initialQ={q} />
    </RequirePermission>
  );
}
