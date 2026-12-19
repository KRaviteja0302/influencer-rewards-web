"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CircleCheck, CircleX, Pencil } from "lucide-react";
import {
  ActivitiesList,
  BudgetCard,
  CampaignOverview,
  CampaignStatsGrid,
  RejectionNotice,
} from "@/components/campaign/campaign-parts";
import { BatchesCard } from "@/components/campaign/batches-card";
import { LinksTable } from "@/components/campaign/links-table";
import { SubmissionsTable } from "@/components/campaign/submissions-table";
import { RequirePermission } from "@/components/layout/guards";
import { ClicksChart, DevicesChart } from "@/components/shared/charts";
import { ConfirmDialog, ReasonDialog } from "@/components/shared/dialogs";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, NativeSelect, RupeeInput, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { Card } from "@/components/ui/card";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatINR, humanize, paiseToRupeesInput, rupeesToPaise, toPaise } from "@/lib/format";
import type { Campaign, CampaignStats, CampaignStatsDetail, CampaignStatus, Submission } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";

const ADMIN_STATUS_TARGETS: CampaignStatus[] = ["ACTIVE", "PAUSED", "COMPLETED", "CANCELLED"];

function BudgetDialog({ campaign, open, onOpenChange }: { campaign: Campaign; open: boolean; onOpenChange: (o: boolean) => void }) {
  const committed = toPaise(campaign.budget?.spentPaise) + toPaise(campaign.budget?.reservedPaise);
  const [amount, setAmount] = React.useState(paiseToRupeesInput(campaign.budget?.totalPaise));
  const [reason, setReason] = React.useState("");
  const [errors, setErrors] = React.useState<{ amount?: string; reason?: string }>({});
  const update = useApiAction((v: { totalPaise: number; reason: string }) => api.patch(`/admin/campaigns/${campaign.id}/budget`, v), {
    success: "Budget updated",
    invalidate: ["/admin/campaigns", `/campaigns/${campaign.id}`],
    onSuccess: () => onOpenChange(false),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = rupeesToPaise(amount);
    const next: typeof errors = {};
    if (paise === null || paise <= 0) next.amount = "Enter a valid amount in rupees";
    else if (paise < committed) next.amount = `Must be at least ${formatINR(committed)} (spent + reserved)`;
    if (reason.trim().length < 3) next.reason = "Please give a reason";
    setErrors(next);
    if (Object.keys(next).length || paise === null) return;
    update.mutate({ totalPaise: paise, reason: reason.trim() });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>Edit budget</DialogTitle>
            <DialogDescription>
              Current total {formatINR(campaign.budget?.totalPaise)}. Already committed (spent + reserved): {formatINR(committed)}.
            </DialogDescription>
          </DialogHeader>
          <Field label="New total budget" htmlFor="budget-amount" error={errors.amount}>
            <RupeeInput id="budget-amount" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={!!errors.amount} />
          </Field>
          <Field label="Reason" htmlFor="budget-reason" error={errors.reason}>
            <Textarea id="budget-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={3} />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={update.isPending}>
              Save budget
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CampaignDetail({ id }: { id: string }) {
  const { hasPermission } = useAuth();
  const campaignQ = useApiQuery<Campaign & { stats?: CampaignStats }>(`/admin/campaigns/${id}`);
  const statsQ = useApiQuery<CampaignStatsDetail>(`/campaigns/${id}/stats`);
  const canReview = hasPermission("VERIFICATIONS_MANAGE");
  const [subPage, setSubPage] = React.useState(1);
  const subsQ = useApiQuery<Submission[]>(canReview ? "/admin/submissions" : null, { campaignId: id, page: subPage, limit: 10 });

  const [dialog, setDialog] = React.useState<null | "approve" | "reject" | "budget" | "status">(null);
  const [nextStatus, setNextStatus] = React.useState<CampaignStatus | "">("");

  const invalidate = ["/admin/campaigns", `/campaigns/${id}`, "/admin/dashboard"];
  const approve = useApiAction(() => api.post(`/admin/campaigns/${id}/approve`), { success: "Campaign approved", invalidate });
  const reject = useApiAction((reason: string) => api.post(`/admin/campaigns/${id}/reject`, { reason }), { success: "Campaign rejected", invalidate });
  const changeStatus = useApiAction((status: CampaignStatus) => api.patch(`/admin/campaigns/${id}/status`, { status }), {
    success: (r) => `Status changed to ${humanize((r as { data?: Campaign }).data?.status ?? nextStatus)}`,
    invalidate,
  });

  const c = campaignQ.data?.data;
  if (campaignQ.isLoading && !c) return <PageSkeleton />;
  if (campaignQ.error && !c)
    return (
      <Card>
        <ErrorState error={campaignQ.error} onRetry={() => campaignQ.refetch()} />
      </Card>
    );
  if (!c) return null;

  const stats = statsQ.data?.data ?? c.stats;
  const pending = c.status === "PENDING_APPROVAL";
  const statusOptions = ADMIN_STATUS_TARGETS.filter((s) => s !== c.status);
  const terminal = c.status === "CANCELLED" || c.status === "COMPLETED" || c.status === "REJECTED";

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/admin/campaigns"
        backLabel="All campaigns"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {c.title} <StatusBadge status={c.status} />
          </span>
        }
        actions={
          <>
            {pending && (
              <>
                <Button variant="success" onClick={() => setDialog("approve")}>
                  <CircleCheck /> Approve
                </Button>
                <Button variant="outline" onClick={() => setDialog("reject")}>
                  <CircleX /> Reject
                </Button>
              </>
            )}
            {!pending && !terminal && (
              <div className="flex items-center gap-2">
                <NativeSelect
                  aria-label="Change status"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as CampaignStatus | "")}
                  className="w-40"
                >
                  <option value="">Change status…</option>
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>
                      {humanize(s)}
                    </option>
                  ))}
                </NativeSelect>
                <Button variant="outline" disabled={!nextStatus} onClick={() => setDialog("status")}>
                  Apply
                </Button>
              </div>
            )}
          </>
        }
      />

      {c.status === "REJECTED" && <RejectionNotice reason={c.rejectionReason} title="Rejection reason" />}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          {c.slots && <TabsTrigger value="batches">Batches</TabsTrigger>}
          <TabsTrigger value="links">Links ({c.links?.length ?? 0})</TabsTrigger>
          {canReview && <TabsTrigger value="activities">Submissions</TabsTrigger>}
        </TabsList>
        <TabsContent value="overview" className="space-y-6">
          <CampaignOverview campaign={c} />
          <CampaignStatsGrid stats={stats} loading={statsQ.isLoading && !stats} />
          <div className="grid gap-4 lg:grid-cols-3">
            <ClicksChart className="lg:col-span-2" data={statsQ.data?.data.daily} loading={statsQ.isLoading} description="Daily clicks" showRepeat />
            <DevicesChart devices={statsQ.data?.data.devices} loading={statsQ.isLoading} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <BudgetCard
              budget={c.budget}
              stats={stats}
              action={
                !terminal && (
                  <Button variant="outline" size="sm" onClick={() => setDialog("budget")}>
                    <Pencil /> Edit
                  </Button>
                )
              }
            />
            <ActivitiesList activities={c.activities ?? []} />
          </div>
        </TabsContent>
        {c.slots && (
          <TabsContent value="batches">
            <BatchesCard path={`/admin/campaigns/${c.id}/batches`} />
          </TabsContent>
        )}
        <TabsContent value="links">
          <LinksTable links={c.links ?? []} />
        </TabsContent>
        {canReview && (
          <TabsContent value="activities" className="space-y-3">
            <div className="flex justify-end">
              <Button variant="outline" size="sm" asChild>
                <Link href={`/admin/verifications?campaignId=${c.id}`}>Open in review queue</Link>
              </Button>
            </div>
            <SubmissionsTable
              rows={subsQ.data?.data}
              loading={subsQ.isLoading || subsQ.isFetching}
              error={subsQ.error}
              onRetry={() => subsQ.refetch()}
              meta={subsQ.data?.meta}
              onPageChange={setSubPage}
              showUser
            />
          </TabsContent>
        )}
      </Tabs>

      <ConfirmDialog
        open={dialog === "approve"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Approve this campaign?"
        description="It becomes visible to users and starts accepting activity once its start date is reached."
        confirmLabel="Approve campaign"
        onConfirm={() => approve.mutateAsync(undefined)}
      />
      <ReasonDialog
        open={dialog === "reject"}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Reject this campaign?"
        description="The influencer sees this reason and can edit and resubmit the campaign."
        confirmLabel="Reject campaign"
        onSubmit={(reason) => reject.mutateAsync(reason)}
      />
      <ConfirmDialog
        open={dialog === "status"}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Change status to ${humanize(nextStatus || "")}?`}
        description={
          nextStatus === "CANCELLED" || nextStatus === "COMPLETED"
            ? "This ends the campaign. Pending submissions remain reviewable; unspent budget is released."
            : "Users are notified when campaign availability changes."
        }
        destructive={nextStatus === "CANCELLED"}
        confirmLabel="Change status"
        onConfirm={async () => {
          if (!nextStatus) return;
          await changeStatus.mutateAsync(nextStatus);
          setNextStatus("");
        }}
      />
      {dialog === "budget" && <BudgetDialog campaign={c} open onOpenChange={(o) => !o && setDialog(null)} />}
    </div>
  );
}

export default function AdminCampaignDetailPage() {
  const params = useParams<{ id: string }>();
  return (
    <RequirePermission permission="CAMPAIGNS_MANAGE">
      <CampaignDetail id={params.id} />
    </RequirePermission>
  );
}
