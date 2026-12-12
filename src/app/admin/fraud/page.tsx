"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { EnumSelect, FilterBar } from "@/components/shared/filters";
import { JsonBlock } from "@/components/shared/json-diff";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect, Textarea } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDateTime, humanize } from "@/lib/format";
import { FRAUD_SEVERITIES, FRAUD_STATUSES, type FraudFlag, type FraudSeverity, type FraudStatus } from "@/lib/types";

function ReviewDialog({ flag, onOpenChange }: { flag: FraudFlag | null; onOpenChange: (o: boolean) => void }) {
  const [status, setStatus] = React.useState<FraudStatus>("REVIEWED");
  const [note, setNote] = React.useState("");
  const update = useApiAction((v: { id: string; status: FraudStatus; note?: string }) => api.patch(`/admin/fraud-flags/${v.id}`, { status: v.status, note: v.note }), {
    success: "Fraud flag updated",
    invalidate: ["/admin/fraud-flags", "/admin/dashboard"],
    onSuccess: () => close(false),
  });
  function close(o: boolean) {
    if (!o) {
      setNote("");
      setStatus("REVIEWED");
    }
    onOpenChange(o);
  }
  return (
    <Dialog open={!!flag} onOpenChange={close}>
      <DialogContent className="max-w-2xl">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (flag) update.mutate({ id: flag.id, status, note: note.trim() || undefined });
          }}
        >
          <DialogHeader>
            <DialogTitle>{humanize(flag?.reason)}</DialogTitle>
            <DialogDescription>
              {flag && (
                <>
                  {humanize(flag.entityType)} {flag.entityId ? <span className="font-mono text-xs">{flag.entityId}</span> : null} · raised {formatDateTime(flag.createdAt)}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          {flag && (
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={flag.severity} />
              <StatusBadge status={flag.status} />
            </div>
          )}
          {flag?.user && <UserCell user={flag.user} />}
          <div>
            <p className="mb-1.5 text-sm font-medium">Details</p>
            <JsonBlock value={flag?.details} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New status" htmlFor="ff-status">
              <NativeSelect id="ff-status" value={status} onChange={(e) => setStatus(e.target.value as FraudStatus)}>
                {FRAUD_STATUSES.filter((s) => s !== "OPEN").map((s) => (
                  <option key={s} value={s}>
                    {humanize(s)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          </div>
          <Field label="Note (optional)" htmlFor="ff-note">
            <Textarea id="ff-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={update.isPending}>
              Update flag
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FraudTable() {
  const list = useListState<{ status: FraudStatus | ""; severity: FraudSeverity | "" }>({ status: "OPEN", severity: "" });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<FraudFlag[]>("/admin/fraud-flags", list.query);
  const [selected, setSelected] = React.useState<FraudFlag | null>(null);

  const columns: Column<FraudFlag>[] = [
    { key: "severity", header: "Severity", cell: (f) => <StatusBadge status={f.severity} /> },
    {
      key: "reason",
      header: "Reason",
      cell: (f) => (
        <div>
          <p className="font-medium">{humanize(f.reason)}</p>
          <p className="text-xs text-muted-foreground">
            {humanize(f.entityType)}
            {f.entityId ? ` · ${f.entityId.slice(0, 8)}…` : ""}
          </p>
        </div>
      ),
    },
    { key: "user", header: "User", cell: (f) => (f.user ? <UserCell user={f.user} /> : <span className="text-muted-foreground">—</span>) },
    { key: "status", header: "Status", cell: (f) => <StatusBadge status={f.status} /> },
    { key: "created", header: "Raised", cell: (f) => <span className="whitespace-nowrap">{formatDateTime(f.createdAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (f) => (
        <div className="flex justify-end">
          <Button size="sm" variant="outline" onClick={() => setSelected(f)}>
            Review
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
        rowKey={(f) => f.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        emptyTitle="No fraud flags"
        emptyDescription="Suspicious click velocity, duplicate evidence and other signals will be listed here."
        emptyIcon={ShieldCheck}
        toolbar={
          <FilterBar>
            <EnumSelect label="Status" allLabel="All statuses" value={list.filters.status} options={FRAUD_STATUSES} onChange={(v) => list.setFilter("status", v)} />
            <EnumSelect label="Severity" allLabel="All severities" value={list.filters.severity} options={FRAUD_SEVERITIES} onChange={(v) => list.setFilter("severity", v)} />
          </FilterBar>
        }
      />
      <ReviewDialog flag={selected} onOpenChange={(o) => !o && setSelected(null)} />
    </>
  );
}

export default function FraudPage() {
  return (
    <RequirePermission permission="FRAUD_MANAGE">
      <PageHeader title="Fraud monitoring" description="Automated risk signals. Review each flag and record the outcome." />
      <FraudTable />
    </RequirePermission>
  );
}
