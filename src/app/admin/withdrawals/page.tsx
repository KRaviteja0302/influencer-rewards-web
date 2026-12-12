"use client";

import * as React from "react";
import { BadgeCheck, Banknote, CircleX } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ConfirmDialog, ReasonDialog } from "@/components/shared/dialogs";
import { FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDateTime, formatINR } from "@/lib/format";
import type { Withdrawal, WithdrawalStatus } from "@/lib/types";

const UTR_REGEX = /^[A-Za-z0-9]{6,30}$/;

function PayoutDetails({ w }: { w: Withdrawal }) {
  if (w.method === "UPI") {
    return (
      <div className="text-sm">
        <p className="font-medium">UPI</p>
        <p className="font-mono text-xs text-muted-foreground">{w.upiId ?? "—"}</p>
      </div>
    );
  }
  return (
    <div className="text-sm">
      <p className="font-medium">Bank transfer</p>
      <p className="text-xs text-muted-foreground">
        {w.accountHolder ?? "—"} · <span className="font-mono">{w.accountNumberMasked ?? "—"}</span> · <span className="font-mono">{w.ifsc ?? "—"}</span>
      </p>
    </div>
  );
}

function MarkPaidDialog({ w, onOpenChange }: { w: Withdrawal | null; onOpenChange: (o: boolean) => void }) {
  const [utr, setUtr] = React.useState("");
  const [error, setError] = React.useState<string>();
  const markPaid = useApiAction((v: { id: string; providerRef: string }) => api.post(`/admin/withdrawals/${v.id}/mark-paid`, { providerRef: v.providerRef }), {
    success: "Marked as paid",
    invalidate: ["/admin/withdrawals", "/admin/payments", "/admin/dashboard"],
    onSuccess: () => close(false),
  });
  function close(o: boolean) {
    if (!o) {
      setUtr("");
      setError(undefined);
    }
    onOpenChange(o);
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = utr.trim().toUpperCase();
    if (!UTR_REGEX.test(v)) {
      setError("Enter the bank UTR / reference number (6–30 letters or digits)");
      return;
    }
    if (w) markPaid.mutate({ id: w.id, providerRef: v });
  };
  return (
    <Dialog open={!!w} onOpenChange={close}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>Mark withdrawal as paid</DialogTitle>
            <DialogDescription>
              Confirm you have transferred {w ? formatINR(w.amountPaise) : ""} to the user. The locked amount is released and the payment is recorded.
            </DialogDescription>
          </DialogHeader>
          {w && <PayoutDetails w={w} />}
          <Field label="UTR / transaction reference" htmlFor="utr" error={error}>
            <Input
              id="utr"
              value={utr}
              onChange={(e) => {
                setUtr(e.target.value);
                setError(undefined);
              }}
              placeholder="e.g. 412345678901"
              autoComplete="off"
              className="font-mono uppercase"
              aria-invalid={!!error}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" loading={markPaid.isPending}>
              Mark as paid
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function WithdrawalsTable() {
  const list = useListState<{ status: WithdrawalStatus | "" }>({ status: "REQUESTED" });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<Withdrawal[]>("/admin/withdrawals", list.query);
  const [approving, setApproving] = React.useState<Withdrawal | null>(null);
  const [paying, setPaying] = React.useState<Withdrawal | null>(null);
  const [rejecting, setRejecting] = React.useState<Withdrawal | null>(null);

  const invalidate = ["/admin/withdrawals", "/admin/dashboard"];
  const approve = useApiAction((id: string) => api.post(`/admin/withdrawals/${id}/approve`), { success: "Withdrawal approved — now processing", invalidate });
  const reject = useApiAction((v: { id: string; reason: string }) => api.post(`/admin/withdrawals/${v.id}/reject`, { reason: v.reason }), {
    success: "Withdrawal rejected — funds returned to wallet",
    invalidate,
  });

  const columns: Column<Withdrawal>[] = [
    { key: "user", header: "User", cell: (w) => <UserCell user={w.user} /> },
    { key: "amount", header: "Amount", className: "font-semibold tabular-nums whitespace-nowrap", cell: (w) => formatINR(w.amountPaise) },
    { key: "method", header: "Payout to", cell: (w) => <PayoutDetails w={w} /> },
    {
      key: "status",
      header: "Status",
      cell: (w) => (
        <div className="space-y-1">
          <StatusBadge status={w.status} />
          {w.payment?.providerRef && <p className="font-mono text-xs text-muted-foreground">UTR {w.payment.providerRef}</p>}
          {w.rejectionReason && <p className="max-w-48 truncate text-xs text-muted-foreground" title={w.rejectionReason}>{w.rejectionReason}</p>}
        </div>
      ),
    },
    { key: "requested", header: "Requested", cell: (w) => <span className="whitespace-nowrap">{formatDateTime(w.createdAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (w) => (
        <div className="flex justify-end gap-2">
          {w.status === "REQUESTED" && (
            <Button size="sm" onClick={() => setApproving(w)}>
              <BadgeCheck /> Approve
            </Button>
          )}
          {(w.status === "APPROVED" || w.status === "PROCESSING") && (
            <Button size="sm" variant="success" onClick={() => setPaying(w)}>
              <Banknote /> Mark paid
            </Button>
          )}
          {(w.status === "REQUESTED" || w.status === "APPROVED" || w.status === "PROCESSING") && (
            <Button size="sm" variant="outline" onClick={() => setRejecting(w)}>
              <CircleX /> Reject
            </Button>
          )}
        </div>
      ),
    },
  ];

  const tab = list.filters.status || "ALL";

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(w) => w.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        emptyTitle={tab === "REQUESTED" ? "No new withdrawal requests" : "No withdrawals found"}
        toolbar={
          <FilterBar>
            <Tabs value={tab} onValueChange={(v) => list.setFilter("status", v === "ALL" ? "" : (v as WithdrawalStatus))}>
              <TabsList>
                <TabsTrigger value="REQUESTED">Requested</TabsTrigger>
                <TabsTrigger value="PROCESSING">Processing</TabsTrigger>
                <TabsTrigger value="PAID">Paid</TabsTrigger>
                <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
                <TabsTrigger value="FAILED">Failed</TabsTrigger>
                <TabsTrigger value="ALL">All</TabsTrigger>
              </TabsList>
            </Tabs>
          </FilterBar>
        }
      />
      <ConfirmDialog
        open={!!approving}
        onOpenChange={(o) => !o && setApproving(null)}
        title={`Approve withdrawal of ${approving ? formatINR(approving.amountPaise) : ""}?`}
        description="The request moves to processing. Transfer the money, then mark it as paid with the UTR."
        confirmLabel="Approve"
        onConfirm={async () => {
          if (approving) await approve.mutateAsync(approving.id);
        }}
      >
        {approving && <PayoutDetails w={approving} />}
      </ConfirmDialog>
      <MarkPaidDialog w={paying} onOpenChange={(o) => !o && setPaying(null)} />
      <ReasonDialog
        open={!!rejecting}
        onOpenChange={(o) => !o && setRejecting(null)}
        title="Reject this withdrawal?"
        description="The locked amount is returned to the user's available balance and they are notified with this reason."
        confirmLabel="Reject withdrawal"
        onSubmit={async (reason) => {
          if (rejecting) await reject.mutateAsync({ id: rejecting.id, reason });
        }}
      />
    </>
  );
}

export default function WithdrawalsPage() {
  return (
    <RequirePermission permission="WITHDRAWALS_MANAGE">
      <PageHeader title="Withdrawals" description="Approve payout requests, record UTRs for completed transfers, or reject with a reason." />
      <WithdrawalsTable />
    </RequirePermission>
  );
}
