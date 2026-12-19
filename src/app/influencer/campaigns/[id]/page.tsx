"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Ban, Copy, Link as LinkIcon, Pause, Pencil, Play, Plus, Share2 } from "lucide-react";
import { toast } from "sonner";
import {
  ActivitiesList,
  BudgetCard,
  CampaignOverview,
  CampaignStatsGrid,
  RejectionNotice,
} from "@/components/campaign/campaign-parts";
import { BatchesCard } from "@/components/campaign/batches-card";
import { LinksTable, shareLink } from "@/components/campaign/links-table";
import { SubmissionsTable } from "@/components/campaign/submissions-table";
import { ClicksChart, DevicesChart } from "@/components/shared/charts";
import { ConfirmDialog } from "@/components/shared/dialogs";
import { DateRange, EnumSelect, FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState, PageSkeleton } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatINR, istDayOffset, istDayToISO, toPaise } from "@/lib/format";
import { SUBMISSION_STATUSES, type Campaign, type CampaignLink, type CampaignStatsDetail, type Submission, type SubmissionStatus } from "@/lib/types";
import { copyToClipboard } from "@/lib/utils";

const EDITABLE: Campaign["status"][] = ["DRAFT", "PENDING_APPROVAL", "REJECTED"];

function NewLinkDialog({ campaignId, open, onOpenChange }: { campaignId: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [label, setLabel] = React.useState("");
  const create = useApiAction((l: string) => api.post<CampaignLink>(`/campaigns/${campaignId}/links`, { label: l || undefined }), {
    invalidate: [`/campaigns/${campaignId}/links`],
    onSuccess: async (r) => {
      const ok = await copyToClipboard(r.data.url);
      toast.success(ok ? "Tracking link created and copied" : "Tracking link created");
      setLabel("");
      onOpenChange(false);
    },
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate(label.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>Generate tracking link</DialogTitle>
            <DialogDescription>Create one link per place you share (bio, story, WhatsApp…) to compare where clicks come from.</DialogDescription>
          </DialogHeader>
          <Field label="Label (optional)" htmlFor="link-label" hint="Only you can see this.">
            <Input id="link-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} placeholder="e.g. Instagram bio" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              <LinkIcon /> Generate link
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CampaignDetail({ id }: { id: string }) {
  const [range, setRange] = React.useState({ from: istDayOffset(-29), to: istDayOffset(0) });
  const [subStatus, setSubStatus] = React.useState<SubmissionStatus | "">("");
  const [subPage, setSubPage] = React.useState(1);
  const [linkOpen, setLinkOpen] = React.useState(false);
  const [confirm, setConfirm] = React.useState<null | "pause" | "resume" | "cancel">(null);

  const campaignQ = useApiQuery<Campaign>(`/campaigns/${id}`);
  const statsQ = useApiQuery<CampaignStatsDetail>(`/campaigns/${id}/stats`, {
    from: range.from ? istDayToISO(range.from, "start") : undefined,
    to: range.to ? istDayToISO(range.to, "end") : undefined,
  });
  // All-time totals for the KPI cards (the chart above follows the date range).
  const totalsQ = useApiQuery<CampaignStatsDetail>(`/campaigns/${id}/stats`);
  const linksQ = useApiQuery<CampaignLink[]>(`/campaigns/${id}/links`);
  const subsQ = useApiQuery<Submission[]>(`/campaigns/${id}/submissions`, { status: subStatus || undefined, page: subPage, limit: 10 });

  const invalidate = [`/campaigns/${id}`, "/campaigns/mine", "/influencers/me/dashboard", "/campaigns/fees"];
  const action = useApiAction((a: "pause" | "resume" | "cancel") => api.post<Campaign>(`/campaigns/${id}/${a}`), {
    success: (r) => (r.data?.status === "PAUSED" ? "Campaign paused" : r.data?.status === "CANCELLED" ? "Campaign cancelled" : "Campaign resumed"),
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

  const editable = EDITABLE.includes(c.status);
  const canPause = c.status === "ACTIVE" || c.status === "APPROVED";
  const canResume = c.status === "PAUSED";
  const canCancel = !["CANCELLED", "COMPLETED", "REJECTED"].includes(c.status);
  const canShare = ["ACTIVE", "APPROVED", "PAUSED"].includes(c.status);
  const firstLink = linksQ.data?.data?.find((l) => l.isActive);
  const totals = totalsQ.data?.data;

  return (
    <div className="space-y-6">
      <PageHeader
        backHref="/influencer/campaigns"
        backLabel="Campaigns"
        title={
          <span className="flex flex-wrap items-center gap-3">
            {c.title} <StatusBadge status={c.status} />
          </span>
        }
        actions={
          <>
            {canShare && firstLink && (
              <>
                <Button variant="outline" onClick={async () => ((await copyToClipboard(firstLink.url)) ? toast.success("Link copied") : toast.error("Copy failed"))}>
                  <Copy /> Copy link
                </Button>
                <Button variant="outline" onClick={() => shareLink(firstLink.url, c.title)}>
                  <Share2 /> Share
                </Button>
              </>
            )}
            {editable && (
              <Button variant="outline" asChild>
                <Link href={`/influencer/campaigns/${c.id}/edit`}>
                  <Pencil /> Edit
                </Link>
              </Button>
            )}
            {canPause && (
              <Button variant="outline" onClick={() => setConfirm("pause")}>
                <Pause /> Pause
              </Button>
            )}
            {canResume && (
              <Button onClick={() => setConfirm("resume")}>
                <Play /> Resume
              </Button>
            )}
            {canCancel && (
              <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => setConfirm("cancel")}>
                <Ban /> Cancel campaign
              </Button>
            )}
          </>
        }
      />

      {c.status === "REJECTED" && (
        <RejectionNotice reason={c.rejectionReason ?? "No reason given."} title="This campaign was rejected — edit it to resubmit" />
      )}
      {c.status === "PENDING_APPROVAL" && (
        <div role="status" className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
          Your campaign is awaiting admin approval. You can still edit it until it&apos;s approved.
        </div>
      )}

      {c.status === "REJECTED" && (
        <p className="text-sm text-muted-foreground">The price went back to your wallet. Sending it again takes the price again.</p>
      )}
      {!!c.feePaise && toPaise(c.feePaise) > 0 && (
        <p className="text-sm text-muted-foreground">
          {formatINR(c.feePaise)} was taken from your wallet for this campaign
          {toPaise(c.platformFeePaise) > 0 ? ` (with ${formatINR(c.platformFeePaise)} platform fee)` : ""}.
          {toPaise(c.refundedPaise) > 0 ? ` ${formatINR(c.refundedPaise)} came back for ${c.target?.task === "INSTAGRAM_LIKE" ? "likes" : "people"} that did not come.` : ""}
        </p>
      )}

      <Tabs defaultValue="performance">
        <TabsList>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          {c.slots && <TabsTrigger value="batches">Batches</TabsTrigger>}
          <TabsTrigger value="links">Tracking links</TabsTrigger>
          <TabsTrigger value="submissions">Submissions</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>

        <TabsContent value="performance" className="space-y-6">
          <CampaignStatsGrid stats={totals} loading={totalsQ.isLoading && !totals} />
          <BudgetCard budget={c.budget} stats={totals} />
          <Card className="p-4">
            <FilterBar>
              <span className="text-sm font-medium">Chart period</span>
              <DateRange from={range.from} to={range.to} onChange={setRange} />
            </FilterBar>
          </Card>
          <div className="grid gap-4 lg:grid-cols-3">
            <ClicksChart className="lg:col-span-2" data={statsQ.data?.data.daily} loading={statsQ.isLoading} title="Daily clicks" description="Selected period (IST)" showRepeat />
            <DevicesChart devices={statsQ.data?.data.devices} loading={statsQ.isLoading} description="Selected period" />
          </div>
        </TabsContent>

        {c.slots && (
          <TabsContent value="batches">
            <BatchesCard path={`/campaigns/${c.id}/batches`} />
          </TabsContent>
        )}

        <TabsContent value="links">
          <LinksTable
            links={linksQ.data?.data}
            title={c.title}
            loading={linksQ.isLoading || linksQ.isFetching}
            error={linksQ.error}
            onRetry={() => linksQ.refetch()}
            toolbar={
              <>
                <p className="text-sm text-muted-foreground">Share these links instead of the original link so every click is counted.</p>
                <Button size="sm" onClick={() => setLinkOpen(true)} disabled={!canShare && c.status !== "PENDING_APPROVAL"}>
                  <Plus /> Generate link
                </Button>
              </>
            }
          />
        </TabsContent>

        <TabsContent value="submissions">
          <SubmissionsTable
            rows={subsQ.data?.data}
            loading={subsQ.isLoading || subsQ.isFetching}
            error={subsQ.error}
            onRetry={() => subsQ.refetch()}
            meta={subsQ.data?.meta}
            onPageChange={setSubPage}
            toolbar={
              <FilterBar>
                <EnumSelect
                  label="Status"
                  allLabel="All statuses"
                  value={subStatus}
                  options={SUBMISSION_STATUSES}
                  onChange={(v) => {
                    setSubStatus(v);
                    setSubPage(1);
                  }}
                />
                <p className="text-xs text-muted-foreground">Read-only — our team verifies each submission before paying the reward.</p>
              </FilterBar>
            }
          />
        </TabsContent>

        <TabsContent value="details" className="space-y-6">
          <CampaignOverview campaign={c} />
          <ActivitiesList activities={c.activities ?? []} />
        </TabsContent>
      </Tabs>

      <NewLinkDialog campaignId={c.id} open={linkOpen} onOpenChange={setLinkOpen} />
      <ConfirmDialog
        open={confirm === "pause"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Pause this campaign?"
        description="New users cannot start until you press Resume. Users who already started can finish. The end date does not change."
        confirmLabel="Pause"
        onConfirm={() => action.mutateAsync("pause")}
      />
      <ConfirmDialog
        open={confirm === "resume"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Resume this campaign?"
        confirmLabel="Resume"
        onConfirm={() => action.mutateAsync("resume")}
      />
      <ConfirmDialog
        open={confirm === "cancel"}
        onOpenChange={(o) => !o && setConfirm(null)}
        title="Cancel this campaign?"
        description="This is permanent. The campaign stops immediately; pending submissions are still reviewed and unspent budget is released."
        confirmLabel="Cancel campaign"
        destructive
        onConfirm={() => action.mutateAsync("cancel")}
      />
    </div>
  );
}

export default function InfluencerCampaignPage() {
  const params = useParams<{ id: string }>();
  return <CampaignDetail id={params.id} />;
}
