"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Scale } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect, RupeeInput, Textarea } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api, newIdempotencyKey } from "@/lib/api";
import { formatDateTime, formatINR, humanize, rupeesToPaise, toPaise } from "@/lib/format";
import type { AdminUserDetail, WalletTxn } from "@/lib/types";
import { displayName } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

function AdjustDialog({
  userId,
  availablePaise,
  open,
  onOpenChange,
}: {
  userId: string;
  availablePaise: number | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [type, setType] = React.useState<"CREDIT" | "DEBIT">("CREDIT");
  const [amount, setAmount] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [errors, setErrors] = React.useState<{ amount?: string; reason?: string }>({});
  // One idempotency key per dialog session: retries of the same adjustment never double-apply.
  const [idemKey, setIdemKey] = React.useState(newIdempotencyKey);

  const adjust = useApiAction(
    (v: { type: "CREDIT" | "DEBIT"; amountPaise: number; reason: string }) =>
      api.post<WalletTxn>(`/admin/wallets/${userId}/adjust`, v, { idempotencyKey: idemKey }),
    {
      success: (r) => `Wallet ${r.data?.type === "DEBIT" ? "debited" : "credited"} ${formatINR(r.data?.amountPaise)}`,
      invalidate: [`/admin/wallets`, `/admin/users`],
      onSuccess: () => close(false),
    },
  );

  function close(o: boolean) {
    if (!o) {
      setAmount("");
      setReason("");
      setErrors({});
      setType("CREDIT");
      setIdemKey(newIdempotencyKey());
    }
    onOpenChange(o);
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = rupeesToPaise(amount);
    const next: typeof errors = {};
    if (paise === null || paise <= 0) next.amount = "Enter a positive amount";
    else if (type === "DEBIT" && availablePaise !== null && paise > availablePaise) next.amount = `Cannot debit more than the available ${formatINR(availablePaise)}`;
    if (reason.trim().length < 5) next.reason = "Please describe the reason (min 5 characters)";
    setErrors(next);
    if (Object.keys(next).length || paise === null) return;
    adjust.mutate({ type, amountPaise: paise, reason: reason.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>Manual adjustment</DialogTitle>
            <DialogDescription>Creates a ledger entry (source: Adjustment) and an audit log.{availablePaise !== null && ` Available balance: ${formatINR(availablePaise)}.`}</DialogDescription>
          </DialogHeader>
          <Field label="Type" htmlFor="adj-type">
            <NativeSelect id="adj-type" value={type} onChange={(e) => setType(e.target.value as "CREDIT" | "DEBIT")}>
              <option value="CREDIT">Credit (add money)</option>
              <option value="DEBIT">Debit (remove money)</option>
            </NativeSelect>
          </Field>
          <Field label="Amount" htmlFor="adj-amount" error={errors.amount}>
            <RupeeInput id="adj-amount" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" aria-invalid={!!errors.amount} />
          </Field>
          <Field label="Reason" htmlFor="adj-reason" error={errors.reason}>
            <Textarea id="adj-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={3} aria-invalid={!!errors.reason} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" variant={type === "DEBIT" ? "destructive" : "default"} loading={adjust.isPending}>
              {type === "DEBIT" ? "Debit wallet" : "Credit wallet"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Ledger({ userId }: { userId: string }) {
  const { hasPermission } = useAuth();
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [adjustOpen, setAdjustOpen] = React.useState(false);
  const userQ = useApiQuery<AdminUserDetail>(hasPermission("USERS_MANAGE") ? `/admin/users/${userId}` : null);
  const txQ = useApiQuery<WalletTxn[]>(`/admin/wallets/${userId}/transactions`, { page, limit });
  const u = userQ.data?.data;
  const w = u?.wallet;

  const columns: Column<WalletTxn>[] = [
    { key: "date", header: "Date", cell: (t) => <span className="whitespace-nowrap">{formatDateTime(t.createdAt)}</span> },
    {
      key: "desc",
      header: "Description",
      cell: (t) => (
        <div className="min-w-48">
          <p>{t.description || humanize(t.source)}</p>
          <p className="text-xs text-muted-foreground">
            {humanize(t.source)}
            {t.referenceType ? ` · ${humanize(t.referenceType)}` : ""}
          </p>
        </div>
      ),
    },
    { key: "status", header: "Status", cell: (t) => <StatusBadge status={t.status} /> },
    {
      key: "amount",
      header: "Amount",
      headClassName: "text-right",
      className: "text-right tabular-nums whitespace-nowrap",
      cell: (t) => (
        <span className={t.type === "CREDIT" ? "text-success" : "text-destructive"}>
          {t.type === "CREDIT" ? "+" : "−"}
          {formatINR(t.amountPaise)}
        </span>
      ),
    },
    {
      key: "balance",
      header: "Balance after",
      headClassName: "text-right",
      className: "text-right tabular-nums whitespace-nowrap",
      cell: (t) => formatINR(t.balanceAfterPaise),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/admin/wallets"
        backLabel="All wallets"
        title={u ? `${displayName(u)}'s wallet` : "Wallet ledger"}
        description={u ? `${u.phone}${u.email ? ` · ${u.email}` : ""}` : undefined}
        actions={
          <Button onClick={() => setAdjustOpen(true)}>
            <Scale /> Adjust balance
          </Button>
        }
      />
      {w && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Available" value={formatINR(w.availablePaise)} icon={ArrowDownLeft} tone="success" />
          <StatCard label="Pending" value={formatINR(w.pendingPaise)} tone="warning" />
          <StatCard label="Locked (withdrawals)" value={formatINR(w.lockedPaise)} icon={ArrowUpRight} />
          <StatCard label="Lifetime earned" value={formatINR(w.lifetimeEarnedPaise)} />
        </div>
      )}
      <DataTable
        columns={columns}
        rows={txQ.data?.data}
        rowKey={(t) => t.id}
        loading={txQ.isLoading || txQ.isFetching}
        error={txQ.error}
        onRetry={() => txQ.refetch()}
        meta={txQ.data?.meta}
        onPageChange={setPage}
        onLimitChange={(n) => {
          setLimit(n);
          setPage(1);
        }}
        emptyTitle="No transactions yet"
      />
      <AdjustDialog userId={userId} availablePaise={w ? toPaise(w.availablePaise) : null} open={adjustOpen} onOpenChange={setAdjustOpen} />
    </div>
  );
}

export default function WalletLedgerPage() {
  const params = useParams<{ userId: string }>();
  return (
    <RequirePermission permission="WALLETS_MANAGE">
      <Ledger userId={params.userId} />
    </RequirePermission>
  );
}
