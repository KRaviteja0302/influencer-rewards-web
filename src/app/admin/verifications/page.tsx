"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck, CircleX, FileText, History, X } from "lucide-react";
import { CampaignThumb } from "@/components/campaign/campaign-parts";
import { RequirePermission } from "@/components/layout/guards";
import { Pagination } from "@/components/shared/data-table";
import { ReasonDialog } from "@/components/shared/dialogs";
import { EnumSelect, FilterBar } from "@/components/shared/filters";
import { EvidenceGallery } from "@/components/shared/image-lightbox";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { DuplicateEvidenceBadge, StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDateTime, formatINR, formatRelative, humanize } from "@/lib/format";
import { PlatformLabel } from "@/components/campaign/platform-label";
import { SUBMISSION_STATUSES, type Submission, type SubmissionStatus } from "@/lib/types";

interface VerificationLog {
  id: string;
  fromStatus: SubmissionStatus | null;
  toStatus: SubmissionStatus;
  note: string | null;
  actorId: string | null;
  createdAt: string;
}

function HistoryDialog({ id, onOpenChange }: { id: string | null; onOpenChange: (o: boolean) => void }) {
  const { data, isLoading, error, refetch } = useApiQuery<Submission & { logs?: VerificationLog[] }>(id ? `/submissions/${id}` : null);
  const logs = data?.data.logs ?? [];
  return (
    <Dialog open={!!id} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Verification history</DialogTitle>
          <DialogDescription>Every status change recorded for this submission.</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : error && !data ? (
          <ErrorState error={error} onRetry={() => refetch()} className="py-4" />
        ) : logs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No status changes recorded yet.</p>
        ) : (
          <ol className="space-y-3 border-l pl-4">
            {logs.map((l) => (
              <li key={l.id} className="relative text-sm">
                <span className="absolute -left-[21px] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" aria-hidden />
                <p>
                  {l.fromStatus ? `${humanize(l.fromStatus)} → ` : ""}
                  <span className="font-medium">{humanize(l.toStatus)}</span>
                </p>
                {l.note && <p className="text-muted-foreground">{l.note}</p>}
                <p className="text-xs text-muted-foreground">{formatDateTime(l.createdAt)}</p>
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SubmissionCard({
  s,
  onApprove,
  onReject,
  onHistory,
}: {
  s: Submission;
  onApprove: () => void;
  onReject: () => void;
  onHistory: () => void;
}) {
  return (
    <Card className="p-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={s.status} />
            {s.duplicateEvidence && <DuplicateEvidenceBadge />}
            <Badge variant="secondary">
              <PlatformLabel platform={s.campaign?.platform} name={s.campaign?.platformName} />
            </Badge>
            <Badge variant="secondary">{humanize(s.activity?.type)}</Badge>
            <span className="text-xs text-muted-foreground" title={formatDateTime(s.createdAt)}>
              Submitted {formatRelative(s.createdAt)}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <CampaignThumb src={s.campaign?.imageUrl} />
            <div className="min-w-0">
              <Link href={`/admin/campaigns/${s.campaignId}`} className="block truncate font-medium hover:underline">
                {s.campaign?.title}
              </Link>
              <p className="truncate text-sm text-muted-foreground">{s.activity?.title}</p>
            </div>
          </div>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <p className="mb-1 text-xs text-muted-foreground">User</p>
              <UserCell user={s.user} />
            </div>
            {(s.campaign?.platform ?? "INSTAGRAM") === "INSTAGRAM" && (
              <div>
                <p className="mb-1 text-xs text-muted-foreground">Instagram username (claimed)</p>
                {s.instagramUsername ? (
                  <a
                    href={`https://www.instagram.com/${s.instagramUsername.replace(/^@/, "")}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline"
                  >
                    @{s.instagramUsername.replace(/^@/, "")}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not provided</span>
                )}
              </div>
            )}
          </div>
          {s.note && (
            <div className="rounded-lg bg-muted/60 p-3 text-sm">
              <p className="mb-0.5 text-xs text-muted-foreground">User note</p>
              <p className="whitespace-pre-line">{s.note}</p>
            </div>
          )}
          {s.status === "REJECTED" && s.rejectionReason && (
            <p className="text-sm text-destructive">Rejected: {s.rejectionReason}</p>
          )}
          <div>
            <p className="mb-1.5 text-xs text-muted-foreground">Evidence</p>
            <EvidenceGallery files={s.evidenceFiles ?? []} />
          </div>
        </div>
        <div className="flex shrink-0 flex-row items-center justify-between gap-2 border-t pt-3 lg:w-48 lg:flex-col lg:items-stretch lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
          <div className="lg:mb-2">
            <p className="text-xs text-muted-foreground">Reward</p>
            <p className="text-xl font-semibold tabular-nums">{Number(s.rewardPaise) > 0 ? formatINR(s.rewardPaise) : "No reward"}</p>
          </div>
          <div className="flex gap-2 lg:flex-col">
            {s.status === "PENDING" && (
              <>
                <Button variant="success" size="sm" onClick={onApprove}>
                  <CircleCheck /> Approve
                </Button>
                <Button variant="outline" size="sm" onClick={onReject}>
                  <CircleX /> Reject
                </Button>
              </>
            )}
            <Button variant="ghost" size="sm" onClick={onHistory}>
              <History /> History
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ReviewQueue({ campaignId }: { campaignId: string }) {
  const list = useListState<{ status: SubmissionStatus | ""; campaignId: string }>({ status: "PENDING", campaignId }, { limit: 10 });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<Submission[]>("/admin/submissions", list.query);
  const [approving, setApproving] = React.useState<Submission | null>(null);
  const [rejecting, setRejecting] = React.useState<Submission | null>(null);
  const [historyId, setHistoryId] = React.useState<string | null>(null);

  const invalidate = ["/admin/submissions", "/admin/dashboard", "/admin/campaigns", "/admin/fraud-flags"];
  const approve = useApiAction((v: { id: string; note?: string }) => api.post(`/admin/submissions/${v.id}/approve`, { note: v.note || undefined }), {
    success: "Submission approved",
    invalidate,
  });
  const reject = useApiAction((v: { id: string; reason: string }) => api.post(`/admin/submissions/${v.id}/reject`, { reason: v.reason }), {
    success: "Submission rejected",
    invalidate,
  });

  const rows = data?.data;

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <FilterBar>
          <EnumSelect label="Status" allLabel="All statuses" value={list.filters.status} options={SUBMISSION_STATUSES} onChange={(v) => list.setFilter("status", v)} />
          {list.filters.campaignId && (
            <Badge variant="outline" className="h-8 gap-2 px-3 text-sm">
              Filtered to one campaign
              <button type="button" aria-label="Clear campaign filter" onClick={() => list.setFilter("campaignId", "")}>
                <X className="size-3.5" />
              </button>
            </Badge>
          )}
          {isFetching && !isLoading && <span className="text-xs text-muted-foreground sm:ml-auto">Refreshing…</span>}
        </FilterBar>
      </Card>

      {isLoading && !rows ? (
        Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-52 w-full rounded-xl" />)
      ) : error && !rows ? (
        <Card>
          <ErrorState error={error} onRetry={() => refetch()} />
        </Card>
      ) : !rows?.length ? (
        <Card>
          <EmptyState
            icon={FileText}
            title={list.filters.status === "PENDING" ? "Review queue is clear" : "No submissions found"}
            description={list.filters.status === "PENDING" ? "New activity submissions from users will appear here." : "Try a different status filter."}
          />
        </Card>
      ) : (
        <>
          {rows.map((s) => (
            <SubmissionCard key={s.id} s={s} onApprove={() => setApproving(s)} onReject={() => setRejecting(s)} onHistory={() => setHistoryId(s.id)} />
          ))}
          {data?.meta && (
            <Card>
              <Pagination meta={data.meta} onPageChange={list.setPage} onLimitChange={list.setLimit} />
            </Card>
          )}
        </>
      )}

      <ReasonDialog
        open={!!approving}
        onOpenChange={(o) => !o && setApproving(null)}
        title="Approve this submission?"
        description={
          approving ? (
            <>
              {Number(approving.rewardPaise) > 0
                ? `${formatINR(approving.rewardPaise)} will be credited to the user's wallet and deducted from the campaign budget.`
                : "This is a Google review screenshot. No reward is paid."}
              {approving.duplicateEvidence && <span className="mt-2 block font-medium text-destructive">Warning: this evidence was also used in another submission.</span>}
            </>
          ) : undefined
        }
        label="Note"
        placeholder="Optional internal note"
        required={false}
        destructive={false}
        confirmLabel={Number(approving?.rewardPaise) > 0 ? "Approve & credit" : "Approve"}
        onSubmit={async (note) => {
          if (!approving) return;
          await approve.mutateAsync({ id: approving.id, note });
        }}
      />
      <ReasonDialog
        open={!!rejecting}
        onOpenChange={(o) => !o && setRejecting(null)}
        title="Reject this submission?"
        description="The reserved reward is released back to the campaign budget. The user sees this reason."
        confirmLabel="Reject"
        onSubmit={async (reason) => {
          if (!rejecting) return;
          await reject.mutateAsync({ id: rejecting.id, reason });
        }}
      />
      <HistoryDialog id={historyId} onOpenChange={(o) => !o && setHistoryId(null)} />
    </div>
  );
}

export default function VerificationsPage() {
  const params = useSearchParams();
  const campaignId = params.get("campaignId") ?? "";
  return (
    <RequirePermission permission="VERIFICATIONS_MANAGE">
      <PageHeader title="Activity review" description="Verify user evidence before rewards are credited. Watch for duplicate-evidence warnings." />
      <ReviewQueue key={campaignId} campaignId={campaignId} />
    </RequirePermission>
  );
}
