import * as React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
  tone = "default",
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  href?: string;
  tone?: "default" | "warning" | "danger" | "success";
  loading?: boolean;
}) {
  const toneClass = {
    default: "bg-primary/10 text-primary",
    warning: "bg-warning/15 text-amber-700 dark:text-warning",
    danger: "bg-destructive/10 text-destructive",
    success: "bg-success/12 text-success",
  }[tone];
  const body = (
    <Card className={cn("h-full p-5 transition-colors", href && "hover:border-primary/40 hover:bg-accent/30")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm text-muted-foreground">{label}</p>
          {loading ? <Skeleton className="h-8 w-24" /> : <p className="truncate text-2xl font-semibold tracking-tight">{value}</p>}
          {hint && !loading && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        {Icon && (
          <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg", toneClass)}>
            <Icon className="size-5" />
          </span>
        )}
      </div>
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {body}
    </Link>
  ) : (
    body
  );
}
