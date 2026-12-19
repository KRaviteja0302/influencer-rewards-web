"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Banknote, FileDown, Gift, Hourglass, Landmark, PiggyBank, Undo2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { RequirePermission } from "@/components/layout/guards";
import { MoneyBarsChart, MoneyLineChart, type SeriesDef } from "@/components/shared/charts";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateRange, FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, RupeeInput } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatDate, formatINR, formatNumber, istDayOffset, istDayToISO, paiseToRupeesInput, rupeesToPaise } from "@/lib/format";
import type { MoneyAudit, MoneyAuditInfluencer, MoneyAuditUser } from "@/lib/types";
import { downloadCsv } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

const IN_OUT: SeriesDef[] = [
  { key: "inPaise", label: "Money in (added by influencers)", color: "var(--chart-1)" },
  { key: "outPaise", label: "Money out (paid to users)", color: "var(--chart-2)" },
];
const INCOME_REWARDS: SeriesDef[] = [
  { key: "incomePaise", label: "Our income", color: "var(--chart-1)" },
  { key: "rewardsPaise", label: "Rewards to users", color: "var(--chart-2)" },
];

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

function SumLine({ label, value, sign, strong }: { label: string; value: number | undefined; sign?: "+" | "−" | "="; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-2 ${strong ? "border-t pt-3 text-base font-semibold" : "text-sm"}`}>
      <span className={strong ? "" : "text-muted-foreground"}>
        <span className="mr-2 inline-block w-3 text-center">{sign ?? ""}</span>
        {label}
      </span>
      <span className="tabular-nums">{formatINR(value)}</span>
    </div>
  );
}

/** Bank check: opening balance (typed by admin) + money in − money out = what the bank should show. */
function BankCard({ audit, loading }: { audit: MoneyAudit | undefined; loading: boolean }) {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission("CONFIG_MANAGE");
  const n = audit?.now;
  const [editing, setEditing] = React.useState(false);
  const [amount, setAmount] = React.useState("");
  const [asOf, setAsOf] = React.useState("");
  const [error, setError] = React.useState<string>();
  const save = useApiAction(
    (value: { amountPaise: number; asOf: string }) => api.put("/admin/config/audit.openingBalance", { value }),
    { success: "Starting balance saved", invalidate: ["/admin/reports/money", "/admin/config"], onSuccess: () => setEditing(false) },
  );

  const startEdit = () => {
    setAmount(paiseToRupeesInput(n?.openingBalancePaise ?? 0));
    setAsOf(n?.openingAsOf || istDayOffset(0));
    setError(undefined);
    setEditing(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = rupeesToPaise(amount || "0");
    if (paise === null) return setError("Enter the amount in rupees, e.g. 5000");
    if (!asOf) return setError("Pick the date of this balance");
    setError(undefined);
    save.mutate({ amountPaise: paise, asOf });
  };

  const day = n?.openingAsOf ? formatDate(istDayToISO(n.openingAsOf, "start")) : "";
  const from = day ? `from ${day}` : "from the start";

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div className="space-y-1">
          <CardTitle>Bank check</CardTitle>
          <CardDescription>Match &quot;Bank should have now&quot; with your real bank balance. The dates above do not change it.</CardDescription>
        </div>
        {canEdit && !editing ? (
          <Button variant="outline" size="sm" onClick={startEdit} disabled={loading}>
            Set starting balance
          </Button>
        ) : null}
      </CardHeader>
      <CardContent>
        {editing ? (
          <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label="Bank balance on that day" htmlFor="open-amt" error={error}>
              <RupeeInput id="open-amt" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" />
            </Field>
            <Field label="Date" htmlFor="open-date">
              <Input id="open-date" type="date" value={asOf} max={istDayOffset(0)} onChange={(e) => setAsOf(e.target.value)} />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" loading={save.isPending}>
                Save
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="max-w-xl">
            <SumLine label={day ? `Starting balance on ${day}` : "Starting balance"} value={n?.openingBalancePaise} />
            <SumLine sign="+" label={`Money in: added by influencers, ${from}`} value={n?.topupsAllTimePaise} />
            <SumLine sign="−" label={`Money out: paid to users, ${from}`} value={n?.withdrawalsPaidAllTimePaise} />
            <SumLine sign="=" label="Bank should have now" value={n?.bankShouldHavePaise} strong />
            <div className="mt-6">
              <SumLine sign="−" label="Belongs to influencers (their wallets)" value={n?.influencerBalance.totalPaise} />
              <SumLine sign="−" label="Belongs to users (their wallets)" value={n?.userBalance.totalPaise} />
              <SumLine sign="−" label="Still to pay: users of live campaigns, or refunds" value={n?.liveRewardsPaise} />
              <SumLine sign="=" label="Yours to keep" value={n?.yoursPaise} strong />
              {(n?.yoursPaise ?? 0) < 0 && (
                <p className="mt-2 text-sm font-medium text-destructive">You may have to pay more than you have. Check your prices and rewards in Prices &amp; payment.</p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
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
    const line = (type: string, label: string, paise: number) => [type, label, "", rupees(paise), "", "", ""];
    const rows: (string | number)[][] = [
      ["Summary", "From", query.from ?? "", "", "", "", ""],
      ["Summary", "To", query.to ?? "", "", "", "", ""],
      line("Summary", "Money added by influencers", p.topupsPaise),
      line("Summary", "Campaign prices taken", p.campaignFeesPaise),
      line("Summary", "Refunds to influencers", p.refundsPaise),
      line("Summary", "Our income", p.incomePaise),
      line("Summary", "Platform fee (inside our income)", p.platformFeesPaise),
      line("Summary", "Rewards given to users", p.rewardsPaidPaise),
      line("Summary", "Rewards waiting", p.rewardsWaitingPaise),
      line("Summary", "Withdrawals paid to users", p.withdrawalsPaidPaise),
      line("Summary", "Our profit", p.profitPaise),
      line("Bank", `Starting balance ${n.openingAsOf}`, n.openingBalancePaise),
      line("Bank", "Money in", n.topupsAllTimePaise),
      line("Bank", "Money out", n.withdrawalsPaidAllTimePaise),
      line("Bank", "Bank should have", n.bankShouldHavePaise),
      line("Bank", "Still to pay: users of live campaigns, or refunds", n.liveRewardsPaise),
      line("Bank", "Yours to keep", n.yoursPaise),
      line("Now", "Influencer wallets", n.influencerBalance.totalPaise),
      line("Now", "User wallets", n.userBalance.totalPaise),
      line("Now", "Withdrawals waiting", n.withdrawalsOpenPaise),
      ...a.daily.map((d) => ["Day", d.date, "", rupees(d.inPaise), rupees(d.outPaise), rupees(d.incomePaise), d.bankPaise === null ? "" : rupees(d.bankPaise)]),
      ...a.influencers.map((x) => ["Influencer", x.name ?? "", x.phone, rupees(x.addedPaise), rupees(x.campaignFeesPaise), rupees(x.refundsPaise), rupees(x.balancePaise)]),
      ...a.users.map((x) => ["User", x.name ?? "", x.phone, rupees(x.earnedPaise), rupees(x.waitingPaise), rupees(x.withdrawnPaise), rupees(x.balancePaise)]),
    ];
    downloadCsv(
      `money_audit_${range.from || "all"}_${range.to || "all"}.csv`,
      ["Type", "Name / date", "Phone", "Amount · in · added · earned (INR)", "Out · prices · waiting (INR)", "Income · refunds · withdrawn (INR)", "Bank · wallet now (INR)"],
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

      {error && !data ? (
        <div className="rounded-md border border-destructive/40 p-4 text-sm">
          Could not load the report.{" "}
          <Button variant="link" className="h-auto p-0" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Money in" value={formatINR(p?.topupsPaise)} hint={`Added by influencers · ${formatNumber(p?.topupsCount)} payments`} icon={ArrowDownLeft} tone="success" loading={loading} />
        <StatCard label="Money out" value={formatINR(p?.withdrawalsPaidPaise)} hint={`Paid to users · ${formatNumber(p?.withdrawalsPaidCount)} payments`} icon={ArrowUpRight} tone="warning" loading={loading} />
        <StatCard label="Our income" value={formatINR(p?.incomePaise)} hint={`Link prices ${formatINR((p?.incomePaise ?? 0) - (p?.platformFeesPaise ?? 0))} + platform fee ${formatINR(p?.platformFeesPaise ?? 0)}`} icon={PiggyBank} tone="success" loading={loading} />
        <StatCard
          label="Our profit"
          value={formatINR(p?.profitPaise)}
          hint="Income minus rewards to users"
          icon={Landmark}
          tone={(p?.profitPaise ?? 0) < 0 ? "danger" : "success"}
          loading={loading}
        />
      </div>

      <BankCard audit={a} loading={loading} />

      <div className="grid gap-4 lg:grid-cols-2">
        <MoneyBarsChart data={a?.daily} series={IN_OUT} title="Money in and out" description="Per day: added by influencers vs paid to users" loading={loading} />
        <MoneyLineChart data={a?.daily} valueKey="bankPaise" label="Bank balance" title="Bank balance" description="What your bank should show at the end of each day" loading={loading} />
      </div>
      <MoneyBarsChart data={a?.daily} series={INCOME_REWARDS} title="Income and rewards" description="Per day: campaign prices minus refunds vs rewards given to users" loading={loading} />

      <Section title="In this period" hint="Money that moved between the dates above.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard label="Platform fee" value={formatINR(p?.platformFeesPaise)} hint="Inside our income, after refunds" icon={PiggyBank} loading={loading} />
          <StatCard label="Taken for campaigns" value={formatINR(p?.campaignFeesPaise)} hint={`${formatNumber(p?.campaignFeesCount)} campaigns, with platform fee`} icon={Banknote} loading={loading} />
          <StatCard label="Refunds" value={formatINR(p?.refundsPaise)} hint={`${formatNumber(p?.refundsCount)} refunds`} icon={Undo2} loading={loading} />
          <StatCard label="Rewards to users" value={formatINR(p?.rewardsPaidPaise)} hint={`${formatNumber(p?.rewardsPaidCount)} approved tasks`} icon={Gift} loading={loading} />
          <StatCard label="Rewards waiting" value={formatINR(p?.rewardsWaitingPaise)} hint={`${formatNumber(p?.rewardsWaitingCount)} not checked yet`} icon={Hourglass} tone="warning" loading={loading} />
        </div>
        {p && (p.adjustmentsInPaise > 0 || p.adjustmentsOutPaise > 0) ? (
          <p className="text-sm text-muted-foreground">
            Manual wallet changes by admin: +{formatINR(p.adjustmentsInPaise)} / −{formatINR(p.adjustmentsOutPaise)}
          </p>
        ) : null}
      </Section>

      <Section title="Wallets right now" hint="Money held in app wallets. The dates above do not change it.">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Influencer wallets" value={formatINR(n?.influencerBalance.totalPaise)} hint={`${formatNumber(n?.influencerBalance.wallets)} wallets`} icon={Wallet} loading={loading} />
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
