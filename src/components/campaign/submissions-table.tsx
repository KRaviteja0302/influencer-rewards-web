"use client";

import * as React from "react";
import { DataTable, type Column } from "@/components/shared/data-table";
import { EvidenceGallery } from "@/components/shared/image-lightbox";
import { DuplicateEvidenceBadge, StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { formatDateTime, formatINR } from "@/lib/format";
import type { PageMeta, Submission } from "@/lib/types";

/** Read-only verification report (influencer view and admin campaign tab). */
export function SubmissionsTable({
  rows,
  loading,
  error,
  onRetry,
  meta,
  onPageChange,
  showUser,
  toolbar,
}: {
  rows: Submission[] | undefined;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  meta?: PageMeta;
  onPageChange?: (p: number) => void;
  showUser?: boolean;
  toolbar?: React.ReactNode;
}) {
  const columns: Column<Submission>[] = [
    {
      key: "activity",
      header: "Activity",
      cell: (s) => (
        <div className="min-w-40">
          <p className="font-medium">{s.activity?.title}</p>
          {s.instagramUsername && <p className="text-xs text-muted-foreground">IG: @{s.instagramUsername.replace(/^@/, "")}</p>}
        </div>
      ),
    },
    ...(showUser ? [{ key: "user", header: "User", cell: (s: Submission) => <UserCell user={s.user} /> }] : []),
    {
      key: "status",
      header: "Status",
      cell: (s) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={s.status} />
          {s.duplicateEvidence && <DuplicateEvidenceBadge />}
          {s.status === "REJECTED" && s.rejectionReason && (
            <p className="max-w-52 text-xs text-muted-foreground" title={s.rejectionReason}>
              {s.rejectionReason}
            </p>
          )}
        </div>
      ),
    },
    { key: "reward", header: "Reward", className: "tabular-nums", cell: (s) => (Number(s.rewardPaise) > 0 ? formatINR(s.rewardPaise) : "No reward") },
    { key: "evidence", header: "Evidence", cell: (s) => <EvidenceGallery files={s.evidenceFiles ?? []} /> },
    { key: "submitted", header: "Submitted", cell: (s) => <span className="whitespace-nowrap">{formatDateTime(s.createdAt)}</span> },
    { key: "reviewed", header: "Reviewed", cell: (s) => <span className="whitespace-nowrap">{formatDateTime(s.reviewedAt)}</span> },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(s) => s.id}
      loading={loading}
      error={error}
      onRetry={onRetry}
      meta={meta}
      onPageChange={onPageChange}
      emptyTitle="No submissions yet"
      emptyDescription="User activity submissions for this campaign will appear here."
      toolbar={toolbar}
    />
  );
}
