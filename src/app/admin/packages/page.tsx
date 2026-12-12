"use client";

import * as React from "react";
import { BadgeCheck, CircleX, Package as PackageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { PackageCard, liveCampaignsLabel } from "@/components/admin/package-card";
import { PackageFormDialog } from "@/components/admin/package-form-dialog";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ConfirmDialog, ReasonDialog } from "@/components/shared/dialogs";
import { FilterBar, SearchInput } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton, Switch, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDate, formatDateTime, formatINR } from "@/lib/format";
import type { Package, PackageInput, PackageRequest, PackageRequestStatus } from "@/lib/types";

function toInput(p: Package): PackageInput {
  const { name, tagline, pricePaise, durationDays, maxLiveCampaigns, features, badge, theme, sortOrder, isActive } = p;
  return { name, tagline, pricePaise, durationDays, maxLiveCampaigns, features, badge, theme, sortOrder, isActive };
}

function PackageGrid({ onEdit, onCreate }: { onEdit: (p: Package) => void; onCreate: () => void }) {
  const { data, isLoading, error, refetch } = useApiQuery<Package[]>("/admin/packages");
  const [deleting, setDeleting] = React.useState<Package | null>(null);
  const toggle = useApiAction((p: Package) => api.put(`/admin/packages/${p.id}`, { ...toInput(p), isActive: !p.isActive }), {
    success: "Package updated",
    invalidate: ["/admin/packages"],
  });
  const remove = useApiAction((id: string) => api.delete(`/admin/packages/${id}`), { success: "Package deleted", invalidate: ["/admin/packages"] });

  if (error && !data) return <Card><ErrorState error={error} onRetry={() => refetch()} /></Card>;
  if (isLoading && !data) {
    return (
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-80 rounded-2xl" />
        ))}
      </div>
    );
  }
  const packages = data?.data ?? [];
  if (!packages.length) {
    return (
      <Card>
        <EmptyState icon={PackageIcon} title="No packages yet" description="Create one and it shows as a swipe card in the app." action={<Button onClick={onCreate}><Plus /> New package</Button>} />
      </Card>
    );
  }
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {packages.map((p) => (
          <div key={p.id} className="flex flex-col gap-3">
            <PackageCard pkg={p} className={p.isActive ? "flex-1" : "flex-1 opacity-50"} />
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={p.isActive}
                  disabled={toggle.isPending}
                  onCheckedChange={() => toggle.mutate(p)}
                  aria-label={`Show ${p.name} in the app`}
                />
                {p.isActive ? "In the app" : "Hidden"}
              </label>
              <div className="flex gap-2">
                <Button size="icon-sm" variant="outline" onClick={() => onEdit(p)} aria-label={`Edit ${p.name}`}>
                  <Pencil />
                </Button>
                <Button size="icon-sm" variant="outline" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}>
                  <Trash2 />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? ""}?`}
        description="It disappears from the app. People who already chose it keep their package."
        confirmLabel="Delete package"
        destructive
        onConfirm={async () => {
          if (deleting) await remove.mutateAsync(deleting.id);
        }}
      />
    </>
  );
}

function RequestsTable() {
  const list = useListState<{ status: PackageRequestStatus | "" }>({ status: "PENDING" });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<PackageRequest[]>("/admin/package-requests", list.query);
  const [approving, setApproving] = React.useState<PackageRequest | null>(null);
  const [rejecting, setRejecting] = React.useState<PackageRequest | null>(null);
  const invalidate = ["/admin/package-requests"];
  const approve = useApiAction((id: string) => api.post(`/admin/package-requests/${id}/approve`), { success: "Package activated", invalidate });
  const reject = useApiAction((v: { id: string; reason: string }) => api.post(`/admin/package-requests/${v.id}/reject`, { reason: v.reason }), {
    success: "Request rejected",
    invalidate,
  });

  const columns: Column<PackageRequest>[] = [
    { key: "user", header: "User", cell: (r) => <UserCell user={r.user} /> },
    {
      key: "package",
      header: "Package",
      cell: (r) => (
        <div>
          <p className="font-medium">{r.packageName}</p>
          <p className="text-xs text-muted-foreground">
            {formatINR(r.pricePaise)} · {r.durationDays} days · {liveCampaignsLabel(r.maxLiveCampaigns).toLowerCase()}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <div className="space-y-1">
          <StatusBadge status={r.status} />
          {r.endsAt && <p className="text-xs text-muted-foreground">Until {formatDate(r.endsAt)}</p>}
          {r.rejectionReason && <p className="max-w-48 truncate text-xs text-muted-foreground" title={r.rejectionReason}>{r.rejectionReason}</p>}
        </div>
      ),
    },
    { key: "requested", header: "Requested", cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (r) =>
        r.status === "PENDING" && (
          <div className="flex justify-end gap-2">
            <Button size="sm" onClick={() => setApproving(r)}>
              <BadgeCheck /> Activate
            </Button>
            <Button size="sm" variant="outline" onClick={() => setRejecting(r)}>
              <CircleX /> Reject
            </Button>
          </div>
        ),
    },
  ];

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
        emptyTitle={list.filters.status === "PENDING" ? "No requests waiting" : "No requests found"}
        toolbar={
          <FilterBar>
            <SearchInput value={list.q} onChange={list.setQ} placeholder="Search name or phone" />
            <Tabs value={list.filters.status || "ALL"} onValueChange={(v) => list.setFilter("status", v === "ALL" ? "" : (v as PackageRequestStatus))}>
              <TabsList>
                <TabsTrigger value="PENDING">Waiting</TabsTrigger>
                <TabsTrigger value="ACTIVE">Activated</TabsTrigger>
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
        title={`Activate ${approving?.packageName ?? ""}?`}
        description={
          approving
            ? `Collect ${formatINR(approving.pricePaise)} first: the app does not take payments. The package then runs for ${approving.durationDays} days and replaces any package this user already has.`
            : undefined
        }
        confirmLabel="Activate package"
        onConfirm={async () => {
          if (approving) await approve.mutateAsync(approving.id);
        }}
      />
      <ReasonDialog
        open={!!rejecting}
        onOpenChange={(o) => !o && setRejecting(null)}
        title="Reject this request?"
        description="The user is notified with this reason."
        confirmLabel="Reject request"
        onSubmit={async (reason) => {
          if (rejecting) await reject.mutateAsync({ id: rejecting.id, reason });
        }}
      />
    </>
  );
}

function Packages() {
  const [form, setForm] = React.useState<{ pkg: Package | null } | null>(null);
  const openNew = () => setForm({ pkg: null });
  return (
    <>
      <PageHeader
        title="Packages"
        description="Cards that influencers swipe through in the app, and the requests they send."
        actions={
          <Button onClick={openNew}>
            <Plus /> New package
          </Button>
        }
      />
      <Tabs defaultValue="packages">
        <TabsList>
          <TabsTrigger value="packages">Packages</TabsTrigger>
          <TabsTrigger value="requests">Requests</TabsTrigger>
        </TabsList>
        <TabsContent value="packages">
          <PackageGrid onEdit={(pkg) => setForm({ pkg })} onCreate={openNew} />
        </TabsContent>
        <TabsContent value="requests">
          <RequestsTable />
        </TabsContent>
      </Tabs>
      {form && <PackageFormDialog key={form.pkg?.id ?? "new"} pkg={form.pkg} onClose={() => setForm(null)} />}
    </>
  );
}

export default function PackagesPage() {
  return (
    <RequirePermission permission="CONFIG_MANAGE">
      <Packages />
    </RequirePermission>
  );
}
