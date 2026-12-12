"use client";

import * as React from "react";
import { FileDown, Receipt } from "lucide-react";
import { toast } from "sonner";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateRange, EnumSelect, FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { Button } from "@/components/ui/button";
import { useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api, errorMessage } from "@/lib/api";
import { formatDateTime, formatINR, formatNumber, istDayOffset, istDayToISO, toPaise } from "@/lib/format";
import { PAYMENT_STATUSES, type PaymentStatus, type PaymentTransaction } from "@/lib/types";
import { downloadCsv } from "@/lib/utils";

const EXPORT_PAGE_SIZE = 100;
const EXPORT_MAX_PAGES = 50;

function PaymentsReport() {
  const [range, setRange] = React.useState({ from: istDayOffset(-29), to: istDayOffset(0) });
  const list = useListState<{ status: PaymentStatus | "" }>({ status: "" });
  const query = {
    ...list.query,
    from: range.from ? istDayToISO(range.from, "start") : undefined,
    to: range.to ? istDayToISO(range.to, "end") : undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<PaymentTransaction[]>("/admin/payments", query);
  const [exporting, setExporting] = React.useState(false);

  const columns: Column<PaymentTransaction>[] = [
    { key: "date", header: "Date", cell: (p) => <span className="whitespace-nowrap">{formatDateTime(p.createdAt)}</span> },
    { key: "user", header: "User", cell: (p) => <UserCell user={p.withdrawal?.user} /> },
    { key: "amount", header: "Amount", className: "font-semibold tabular-nums whitespace-nowrap", cell: (p) => formatINR(p.amountPaise) },
    { key: "method", header: "Method", cell: (p) => (p.withdrawal?.method === "BANK_TRANSFER" ? "Bank transfer" : p.withdrawal?.method === "UPI" ? "UPI" : "—") },
    { key: "provider", header: "Provider", cell: (p) => p.provider },
    { key: "ref", header: "UTR / Ref", cell: (p) => <span className="font-mono text-xs">{p.providerRef ?? "—"}</span> },
    { key: "status", header: "Status", cell: (p) => <StatusBadge status={p.status} /> },
  ];

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all: PaymentTransaction[] = [];
      for (let page = 1; page <= EXPORT_MAX_PAGES; page++) {
        const res = await api.get<PaymentTransaction[]>("/admin/payments", { ...query, page, limit: EXPORT_PAGE_SIZE });
        all.push(...res.data);
        const totalPages = res.meta?.totalPages ?? 1;
        if (page >= totalPages || res.data.length < EXPORT_PAGE_SIZE) break;
      }
      if (!all.length) {
        toast.info("No payments in this range to export");
        return;
      }
      downloadCsv(
        `payments_${range.from || "all"}_${range.to || "all"}.csv`,
        ["Date (IST)", "Payment ID", "Withdrawal ID", "User", "Phone", "Method", "Amount (INR)", "Provider", "UTR / Ref", "Status", "Failure reason"],
        all.map((p) => [
          formatDateTime(p.createdAt),
          p.id,
          p.withdrawalId,
          p.withdrawal?.user?.profile?.fullName ?? p.withdrawal?.user?.email ?? "",
          p.withdrawal?.user?.phone ?? "",
          p.withdrawal?.method ?? "",
          (toPaise(p.amountPaise) / 100).toFixed(2),
          p.provider,
          p.providerRef ?? "",
          p.status,
          p.failureReason ?? "",
        ]),
      );
      toast.success(`Exported ${formatNumber(all.length)} payments`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setExporting(false);
    }
  };

  const totalPaise = data?.meta?.totalPaise;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payment reports"
        description="Payout transactions for withdrawals. Dates are in IST."
        actions={
          <Button variant="outline" onClick={exportCsv} loading={exporting}>
            <FileDown /> Export CSV
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Total in range" value={formatINR(totalPaise)} icon={Receipt} tone="success" loading={isLoading && !data} />
        <StatCard label="Transactions" value={formatNumber(data?.meta?.total)} loading={isLoading && !data} />
      </div>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(p) => p.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        emptyTitle="No payments in this range"
        toolbar={
          <FilterBar>
            <DateRange
              from={range.from}
              to={range.to}
              onChange={(r) => {
                setRange(r);
                list.setPage(1);
              }}
            />
            <EnumSelect label="Status" allLabel="All statuses" value={list.filters.status} options={PAYMENT_STATUSES} onChange={(v) => list.setFilter("status", v)} />
          </FilterBar>
        }
      />
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <RequirePermission permission="REPORTS_VIEW">
      <PaymentsReport />
    </RequirePermission>
  );
}
