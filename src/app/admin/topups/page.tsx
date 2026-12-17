"use client";

import * as React from "react";
import { BadgeCheck, CircleX } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ConfirmDialog, ReasonDialog } from "@/components/shared/dialogs";
import { FilterBar } from "@/components/shared/filters";
import { EvidenceGallery } from "@/components/shared/image-lightbox";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDateTime, formatINR } from "@/lib/format";
import type { Topup, TopupStatus } from "@/lib/types";

function Screenshot({ t }: { t: Topup }) {
  if (!t.screenshotUrl) return <span className="text-xs text-muted-foreground">No screenshot</span>;
  return <EvidenceGallery title="Payment screenshot" files={[{ id: t.id, url: t.screenshotUrl, mimeType: "image/*", sizeBytes: 0 }]} />;
}

function TopupsTable() {
  const list = useListState<{ status: TopupStatus | "" }>({ status: "PENDING" });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<Topup[]>("/admin/topups", list.query);
  const [approving, setApproving] = React.useState<Topup | null>(null);
  const [rejecting, setRejecting] = React.useState<Topup | null>(null);

  const invalidate = ["/admin/topups", "/admin/wallets", "/admin/dashboard"];
  const approve = useApiAction((id: string) => api.post(`/admin/topups/${id}/approve`), { success: "Money added to the wallet", invalidate });
  const reject = useApiAction((v: { id: string; reason: string }) => api.post(`/admin/topups/${v.id}/reject`, { reason: v.reason }), {
    success: "Request rejected",
    invalidate,
  });

  const columns: Column<Topup>[] = [
    { key: "user", header: "Influencer", cell: (t) => <UserCell user={t.user} /> },
    { key: "amount", header: "Amount", className: "font-semibold tabular-nums whitespace-nowrap", cell: (t) => formatINR(t.amountPaise) },
    { key: "utr", header: "UTR", cell: (t) => <span className="font-mono text-sm">{t.utr}</span> },
    { key: "shot", header: "Screenshot", cell: (t) => <Screenshot t={t} /> },
    {
      key: "status",
      header: "Status",
      cell: (t) => (
        <div className="space-y-1">
          <StatusBadge status={t.status} />
          {t.rejectionReason && (
            <p className="max-w-48 truncate text-xs text-muted-foreground" title={t.rejectionReason}>
              {t.rejectionReason}
            </p>
          )}
        </div>
      ),
    },
    { key: "sent", header: "Sent", cell: (t) => <span className="whitespace-nowrap">{formatDateTime(t.createdAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (t) =>
        t.status === "PENDING" ? (
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="success" onClick={() => setApproving(t)}>
              <BadgeCheck /> Money received
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRejecting(t)}>
              <CircleX /> Reject
            </Button>
          </div>
        ) : null,
    },
  ];

  const tab = list.filters.status || "ALL";

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(t) => t.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        emptyTitle={tab === "PENDING" ? "No new add-money requests" : "No requests found"}
        toolbar={
          <FilterBar>
            <Tabs value={tab} onValueChange={(v) => list.setFilter("status", v === "ALL" ? "" : (v as TopupStatus))}>
              <TabsList>
                <TabsTrigger value="PENDING">Waiting</TabsTrigger>
                <TabsTrigger value="APPROVED">Added</TabsTrigger>
                <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
                <TabsTrigger value="ALL">All</TabsTrigger>
              </TabsList>
            </Tabs>
          </FilterBar>
        }
      />
      <ConfirmDialog
        open={!!approving}
        onOpenChange={(o) => !o && setApproving(null)}
        title={`Add ${approving ? formatINR(approving.amountPaise) : ""} to the wallet?`}
        description="Only do this after you see this money with this UTR in your bank or UPI app."
        confirmLabel="Add money"
        onConfirm={async () => {
          if (approving) await approve.mutateAsync(approving.id);
        }}
      >
        {approving && (
          <p className="text-sm">
            UTR <span className="font-mono font-medium">{approving.utr}</span>
          </p>
        )}
      </ConfirmDialog>
      <ReasonDialog
        open={!!rejecting}
        onOpenChange={(o) => !o && setRejecting(null)}
        title="Reject this request?"
        description="Nothing is added to the wallet. The influencer sees this reason."
        confirmLabel="Reject"
        onSubmit={async (reason) => {
          if (rejecting) await reject.mutateAsync({ id: rejecting.id, reason });
        }}
      />
    </>
  );
}

export default function TopupsPage() {
  return (
    <RequirePermission permission="WALLETS_MANAGE">
      <PageHeader
        title="Add money requests"
        description="Influencers pay your UPI or bank account and send the UTR. Check your bank, then add the money or reject."
      />
      <TopupsTable />
    </RequirePermission>
  );
}
