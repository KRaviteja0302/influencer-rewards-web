"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Banknote, FileDown, Gift, Hourglass, Landmark, PiggyBank, Undo2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateRange, FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { useApiQuery } from "@/hooks/use-api";
import { formatINR, formatNumber, istDayOffset, istDayToISO } from "@/lib/format";
import type { MoneyAudit, MoneyAuditInfluencer, MoneyAuditUser } from "@/lib/types";
import { downloadCsv } from "@/lib/utils";

const rupees = (paise: number) => (paise / 100).toFixed(2);
const who = (x: { name: string | null; phone: string }) => (
  <div className="min-w-0">
    <div className="truncate font-medium">{x.name || "—"}</div>
    <div className="text-xs text-muted-foreground">{x.phone}</div>
  </div>
);

function Section({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      {children}
    </section>
  );
}

function MoneyAuditReport() {
  const [range, setRange] = React.useState({ from: istDayOffset(-29), to: istDayOffset(0) });
  const query = {
    from: range.from ? istDayToISO(range.from, "start") : undefined,
    to: range.to ? istDayToISO(range.to, "end") : undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<MoneyAudit>("/admin/reports/money", query);
  const a = data?.data;
  const p = a?.period;
  const n = a?.now;
  const loading = isLoading && !a;

  const influencerColumns: Column<MoneyAuditInfluencer>[] = [
    { key: "who", header: "Influencer", cell: who },
    { key: "added", header: "Money added", className: "tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.addedPaise) },
    { key: "fees", header: "Campaign prices", className: "tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.campaignFeesPaise) },
    { key: "refunds", header: "Refunds", className: "tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.refundsPaise) },
    { key: "balance", header: "Wallet now", className: "font-semibold tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.balancePaise) },
  ];
  const userColumns: Column<MoneyAuditUser>[] = [
    { key: "who", header: "User", cell: who },
    { key: "earned", header: "Rewards given", className: "tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.earnedPaise) },
    { key: "waiting", header: "Rewards waiting", className: "tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.waitingPaise) },
    { key: "withdrawn", header: "Withdrawn", className: "tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.withdrawnPaise) },
    { key: "balance", header: "Wallet now", className: "font-semibold tabular-nums whitespace-nowrap", cell: (x) => formatINR(x.balancePaise) },
  ];

  const exportCsv = () => {
    if (!a || !p || !n) return;
    const rows: (string | number)[][] = [
      ["Summary", "From", query.from ?? "", "", "", "", ""],
      ["Summary", "To", query.to ?? "", "", "", "", ""],
      ["Summary", "Money added by influencers", "", rupees(p.topupsPaise), "", "", ""],
      ["Summary", "Campaign prices taken", "", rupees(p.campaignFeesPaise), "", "", ""],
      ["Summary", "Refunds to influencers", "", rupees(p.refundsPaise), "", "", ""],
      ["Summary", "Our income", "", rupees(p.incomePaise), "", "", ""],
      ["Summary", "Rewards given to users", "", rupees(p.rewardsPaidPaise), "", "", ""],
      ["Summary", "Rewards waiting", "", rupees(p.rewardsWaitingPaise), "", "", ""],
      ["Summary", "Withdrawals paid to users", "", rupees(p.withdrawalsPaidPaise), "", "", ""],
      ["Summary", "Our profit", "", rupees(p.profitPaise), "", "", ""],
      ["Now", "Influencer wallets", "", rupees(n.influencerBalance.totalPaise), "", "", ""],
      ["Now", "User wallets", "", rupees(n.userBalance.totalPaise), "", "", ""],
      ["Now", "Withdrawals waiting", "", rupees(n.withdrawalsOpenPaise), "", "", ""],
      ["Now", "Money that should be in bank", "", rupees(n.bankShouldHavePaise), "", "", ""],
      ...a.influencers.map((x) => ["Influencer", x.name ?? "", x.phone, rupees(x.addedPaise), rupees(x.campaignFeesPaise), rupees(x.refundsPaise), rupees(x.balancePaise)]),
      ...a.users.map((x) => ["User", x.name ?? "", x.phone, rupees(x.earnedPaise), rupees(x.waitingPaise), rupees(x.withdrawnPaise), rupees(x.balancePaise)]),
    ];
    downloadCsv(
      `money_audit_${range.from || "all"}_${range.to || "all"}.csv`,
      ["Type", "Name", "Phone / date", "Amount or added / earned (INR)", "Prices / waiting (INR)", "Refunds / withdrawn (INR)", "Wallet now (INR)"],
      rows,
    );
    toast.success("Downloaded");
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Money audit"
        description="All money in and out. Dates are in IST."
        actions={
          <Button variant="outline" onClick={exportCsv} disabled={!a}>
            <FileDown /> Export CSV
          </Button>
        }
      />

      <FilterBar>
        <DateRange from={range.from} to={range.to} onChange={setRange} />
      </FilterBar>

      {error ? (
        <div className="rounded-md border border-destructive/40 p-4 text-sm">
          Could not load the report.{" "}
          <Button variant="link" className="h-auto p-0" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : null}

      <Section title="In this period" hint="Money that moved between the dates above.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Added by influencers" value={formatINR(p?.topupsPaise)} hint={`${formatNumber(p?.topupsCount)} payments`} icon={ArrowDownLeft} tone="success" loading={loading} />
          <StatCard label="Campaign prices" value={formatINR(p?.campaignFeesPaise)} hint={`${formatNumber(p?.campaignFeesCount)} campaigns`} icon={Banknote} loading={loading} />
          <StatCard label="Refunds" value={formatINR(p?.refundsPaise)} hint={`${formatNumber(p?.refundsCount)} refunds`} icon={Undo2} tone="warning" loading={loading} />
          <StatCard label="Our income" value={formatINR(p?.incomePaise)} hint="Prices minus refunds" icon={PiggyBank} tone="success" loading={loading} />
          <StatCard label="Rewards to users" value={formatINR(p?.rewardsPaidPaise)} hint={`${formatNumber(p?.rewardsPaidCount)} approved tasks`} icon={Gift} loading={loading} />
          <StatCard label="Rewards waiting" value={formatINR(p?.rewardsWaitingPaise)} hint={`${formatNumber(p?.rewardsWaitingCount)} not checked yet`} icon={Hourglass} tone="warning" loading={loading} />
          <StatCard label="Paid to users" value={formatINR(p?.withdrawalsPaidPaise)} hint={`${formatNumber(p?.withdrawalsPaidCount)} payments`} icon={ArrowUpRight} loading={loading} />
          <StatCard
            label="Our profit"
            value={formatINR(p?.profitPaise)}
            hint="Income minus rewards given"
            icon={Landmark}
            tone={(p?.profitPaise ?? 0) < 0 ? "danger" : "success"}
            loading={loading}
          />
        </div>
        {p && (p.adjustmentsInPaise > 0 || p.adjustmentsOutPaise > 0) ? (
          <p className="text-sm text-muted-foreground">
            Manual wallet changes by admin: +{formatINR(p.adjustmentsInPaise)} / −{formatINR(p.adjustmentsOutPaise)}
          </p>
        ) : null}
      </Section>

      <Section title="Right now" hint="Current balances. Not changed by the dates.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Influencer wallets"
            value={formatINR(n?.influencerBalance.totalPaise)}
            hint={`${formatNumber(n?.influencerBalance.wallets)} wallets`}
            icon={Wallet}
            loading={loading}
          />
          <StatCard
            label="User wallets"
            value={formatINR(n?.userBalance.totalPaise)}
            hint={n ? `Ready ${formatINR(n.userBalance.availablePaise)} · Waiting ${formatINR(n.userBalance.pendingPaise)} · In withdrawal ${formatINR(n.userBalance.lockedPaise)}` : undefined}
            icon={Wallet}
            loading={loading}
          />
          <StatCard
            label="Withdrawals to pay"
            value={formatINR(n?.withdrawalsOpenPaise)}
            hint={`${formatNumber(n?.withdrawalsOpenCount)} requests`}
            icon={Hourglass}
            tone={(n?.withdrawalsOpenCount ?? 0) > 0 ? "warning" : "default"}
            href="/admin/withdrawals"
            loading={loading}
          />
          <StatCard
            label="Bank should have"
            value={formatINR(n?.bankShouldHavePaise)}
            hint={n ? `All time: received ${formatINR(n.topupsAllTimePaise)} − paid out ${formatINR(n.withdrawalsPaidAllTimePaise)}` : undefined}
            icon={Landmark}
            tone="success"
            loading={loading}
          />
        </div>
      </Section>

      <Section title="Each influencer" hint="Influencers with money moves in this period.">
        <DataTable
          columns={influencerColumns}
          rows={a?.influencers}
          rowKey={(x) => x.userId}
          loading={isLoading || isFetching}
          error={error}
          onRetry={() => refetch()}
          emptyTitle="No influencer money in this period"
        />
      </Section>

      <Section title="Each user" hint="Users with rewards or withdrawals in this period.">
        <DataTable
          columns={userColumns}
          rows={a?.users}
          rowKey={(x) => x.userId}
          loading={isLoading || isFetching}
          error={error}
          onRetry={() => refetch()}
          emptyTitle="No user money in this period"
        />
      </Section>
    </div>
  );
}

export default function MoneyAuditPage() {
  return (
    <RequirePermission permission="REPORTS_VIEW">
      <MoneyAuditReport />
    </RequirePermission>
  );
}
