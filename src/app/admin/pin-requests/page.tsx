"use client";

import * as React from "react";
import { Check, Phone, X } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ConfirmDialog } from "@/components/shared/dialogs";
import { FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { UserCell } from "@/components/shared/user-cell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { PinRequest, PinRequestStatus } from "@/lib/types";

const STATUS_BADGE: Record<
  PinRequestStatus,
  { label: string; variant: "warning" | "success" | "secondary" }
> = {
  PENDING: { label: "Waiting", variant: "warning" },
  ALLOWED: { label: "Allowed", variant: "success" },
  REJECTED: { label: "Rejected", variant: "secondary" },
};

function PinRequestsTable() {
  const list = useListState<{ status: PinRequestStatus | "" }>({
    status: "PENDING",
  });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<
    PinRequest[]
  >("/admin/pin-requests", list.query);
  const [confirm, setConfirm] = React.useState<{
    row: PinRequest;
    allow: boolean;
  } | null>(null);

  const invalidate = ["/admin/pin-requests"];
  const handle = useApiAction(
    (v: { id: string; allow: boolean }) =>
      api.post(`/admin/pin-requests/${v.id}/${v.allow ? "allow" : "reject"}`),
    {
      success: (res) =>
        (res.data as PinRequest).status === "ALLOWED"
          ? "Allowed. They can now set a new PIN with Forgot PIN on that phone."
          : "Request rejected",
      invalidate,
    },
  );

  const columns: Column<PinRequest>[] = [
    { key: "user", header: "Account", cell: (r) => <UserCell user={r.user} /> },
    {
      key: "phone",
      header: "Call to check",
      cell: (r) => (
        <a
          href={`tel:${r.user.phone}`}
          className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-primary hover:underline"
        >
          <Phone className="size-3.5" /> {r.user.phone}
        </a>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={STATUS_BADGE[r.status].variant}>
          {STATUS_BADGE[r.status].label}
        </Badge>
      ),
    },
    {
      key: "asked",
      header: "Asked",
      cell: (r) => (
        <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (r) =>
        r.status === "PENDING" ? (
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              onClick={() => setConfirm({ row: r, allow: true })}
            >
              <Check /> Allow
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setConfirm({ row: r, allow: false })}
            >
              <X /> Reject
            </Button>
          </div>
        ) : (
          <span className="block text-right text-sm text-muted-foreground">
            {formatDateTime(r.handledAt)}
          </span>
        ),
    },
  ];

  const tab = list.filters.status || "ALL";

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(r) => r.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        emptyTitle={
          tab === "PENDING" ? "No requests waiting" : "No requests found"
        }
        toolbar={
          <FilterBar>
            <Tabs
              value={tab}
              onValueChange={(v) =>
                list.setFilter(
                  "status",
                  v === "ALL" ? "" : (v as PinRequestStatus),
                )
              }
            >
              <TabsList>
                <TabsTrigger value="PENDING">Waiting</TabsTrigger>
                <TabsTrigger value="ALLOWED">Allowed</TabsTrigger>
                <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
                <TabsTrigger value="ALL">All</TabsTrigger>
              </TabsList>
            </Tabs>
          </FilterBar>
        }
      />
      <ConfirmDialog
        open={!!confirm}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={
          confirm?.allow
            ? `Allow a new PIN for ${confirm.row.user.phone}?`
            : `Reject the request for ${confirm?.row.user.phone ?? ""}?`
        }
        description={
          confirm?.allow
            ? "Allow only after you called this number and the owner said they asked. Then that phone can set a new PIN, and withdrawals wait 24 hours."
            : "Nothing changes. The owner can still sign in with the old PIN."
        }
        confirmLabel={confirm?.allow ? "Allow" : "Reject"}
        destructive={!confirm?.allow}
        onConfirm={async () => {
          if (confirm)
            await handle.mutateAsync({
              id: confirm.row.id,
              allow: confirm.allow,
            });
        }}
      />
    </>
  );
}

export default function PinRequestsPage() {
  return (
    <RequirePermission permission="USERS_MANAGE">
      <PageHeader
        title="Forgot PIN requests"
        description="People who forgot their app PIN on a new phone. Call the number to check it is really them, then allow."
      />
      <PinRequestsTable />
    </RequirePermission>
  );
}
