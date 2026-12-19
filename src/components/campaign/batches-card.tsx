"use client";

import * as React from "react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { useApiQuery } from "@/hooks/use-api";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { BatchPerson, CampaignBatches } from "@/lib/types";
import { cn } from "@/lib/utils";

/** What a slot means right now, in plain words. */
function slotStatus(p: BatchPerson): { status: string; label: string } {
  if (p.status === "COMPLETED") return { status: "APPROVED", label: "Completed" };
  return p.inReview ? { status: "PENDING", label: "Checking screenshot" } : { status: "ACTIVE", label: "Doing the task" };
}

const columns: Column<BatchPerson>[] = [
  { key: "slot", header: "Slot", className: "tabular-nums", cell: (p) => p.slotNo },
  {
    key: "user",
    header: "User",
    cell: (p) => (
      <div className="min-w-36">
        <p className="font-medium">{p.user.fullName || "No name"}</p>
        <p className="text-xs text-muted-foreground">{p.user.phone}</p>
      </div>
    ),
  },
  { key: "id", header: "User ID", cell: (p) => <span className="font-mono text-xs" title={p.user.id}>{p.user.id.slice(0, 8)}</span> },
  { key: "status", header: "Status", cell: (p) => <StatusBadge {...slotStatus(p)} /> },
  { key: "started", header: "Started", cell: (p) => <span className="whitespace-nowrap">{formatDateTime(p.reservedAt)}</span> },
  { key: "completed", header: "Completed", cell: (p) => <span className="whitespace-nowrap">{formatDateTime(p.completedAt)}</span> },
];

/** Count-based campaigns: slots in batches (e.g. 1–50, 51–100) and who is in each batch. */
export function BatchesCard({ path }: { path: string }) {
  const [batch, setBatch] = React.useState(1);
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<CampaignBatches>(path, { batch }, { refetchInterval: 30_000 });
  if (isLoading && !data) return <PageSkeleton />;
  if (error && !data)
    return (
      <Card>
        <ErrorState error={error} onRetry={() => refetch()} />
      </Card>
    );
  const d = data?.data;
  if (!d) return null;
  const totals = [
    ["Needed", d.totalSlots],
    ["Completed", d.completedSlots],
    ["Doing now or checking", d.reservedSlots],
    ["Free slots", d.availableSlots],
    ["Waiting in line", d.waiting],
  ] as const;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Batches</CardTitle>
          <CardDescription>Each user gets 15 minutes. If they do not finish, the slot goes to the next person in line. Click a batch to see its users.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {totals.map(([label, n]) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{formatNumber(n)}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {d.batches.map((b) => (
              <button
                key={b.batchNo}
                type="button"
                aria-pressed={b.batchNo === batch}
                onClick={() => setBatch(b.batchNo)}
                className={cn(
                  "grid gap-2 rounded-lg border p-3 text-left text-sm transition-colors hover:bg-muted/50",
                  b.batchNo === batch && "border-primary bg-primary/5",
                )}
              >
                <span className="flex items-center justify-between font-medium">
                  Batch {b.batchNo}
                  <span className="tabular-nums">
                    {b.completed}/{b.total}
                  </span>
                </span>
                <Progress value={(b.completed / b.total) * 100} aria-label={`Batch ${b.batchNo} completed`} />
                <span className="text-xs text-muted-foreground">{b.completed === b.total ? "All completed" : `${b.reserved} doing now · ${b.available} free`}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
      <DataTable
        columns={columns}
        rows={d.batchNo === batch ? d.people : undefined}
        rowKey={(p) => p.id}
        loading={isFetching && d.batchNo !== batch}
        emptyTitle={`Nobody in batch ${batch} yet`}
      />
    </div>
  );
}
