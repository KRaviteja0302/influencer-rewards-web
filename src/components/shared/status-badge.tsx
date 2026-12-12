import { CircleCheck, CircleX, Clock, TriangleExclamationPoint, Pause, Ban, ShieldExclamationPoint } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { humanize } from "@/lib/format";

const VARIANTS: Record<string, BadgeVariant> = {
  // generic
  ACTIVE: "success",
  SUSPENDED: "warning",
  DELETED: "destructive",
  // verification / submission
  PENDING: "warning",
  VERIFIED: "success",
  APPROVED: "success",
  REJECTED: "destructive",
  // campaign
  EXPIRED: "secondary",
  DRAFT: "secondary",
  PENDING_APPROVAL: "warning",
  PAUSED: "secondary",
  COMPLETED: "info",
  CANCELLED: "destructive",
  // withdrawal / payment
  REQUESTED: "warning",
  PROCESSING: "info",
  PAID: "success",
  FAILED: "destructive",
  INITIATED: "info",
  SUCCESS: "success",
  // wallet txn
  REVERSED: "secondary",
  // fraud
  OPEN: "destructive",
  REVIEWED: "info",
  DISMISSED: "secondary",
  ACTION_TAKEN: "success",
  // severity
  LOW: "secondary",
  MEDIUM: "info",
  HIGH: "warning",
  CRITICAL: "destructive",
  // roles
  ADMIN: "default",
  INFLUENCER: "info",
  USER: "secondary",
  // txn types
  CREDIT: "success",
  DEBIT: "destructive",
};

function iconFor(variant: BadgeVariant, status: string) {
  if (status === "PAUSED") return <Pause aria-hidden />;
  if (status === "CANCELLED" || status === "SUSPENDED") return <Ban aria-hidden />;
  if (status === "CRITICAL" || status === "HIGH") return <ShieldExclamationPoint aria-hidden />;
  switch (variant) {
    case "success":
      return <CircleCheck aria-hidden />;
    case "destructive":
      return <CircleX aria-hidden />;
    case "warning":
      return <Clock aria-hidden />;
    default:
      return null;
  }
}

/** Status pill: colour + icon + text label (never colour alone). */
export function StatusBadge({ status, label, className }: { status: string | null | undefined; label?: string; className?: string }) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  const variant = VARIANTS[status] ?? "outline";
  return (
    <Badge variant={variant} className={className}>
      {iconFor(variant, status)}
      {label ?? humanize(status)}
    </Badge>
  );
}

export function DuplicateEvidenceBadge() {
  return (
    <Badge variant="destructive" title="The same evidence file was used in another submission">
      <TriangleExclamationPoint aria-hidden /> Duplicate evidence
    </Badge>
  );
}
