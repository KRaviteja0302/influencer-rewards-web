"use client";

import * as React from "react";
import { ScrollText } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { DateRange, FilterBar } from "@/components/shared/filters";
import { JsonBlock, JsonDiff } from "@/components/shared/json-diff";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useDebouncedValue, useApiQuery } from "@/hooks/use-api";
import { formatDateTime, humanize, istDayToISO } from "@/lib/format";
import type { AuditLog } from "@/lib/types";

function actorLabel(l: AuditLog): string {
  return l.actor?.email || l.actor?.phone || (l.actorId ? `${l.actorId.slice(0, 8)}…` : "System");
}

function AuditDetail({ log, onOpenChange }: { log: AuditLog | null; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={!!log} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-mono text-base">{log?.action}</DialogTitle>
          <DialogDescription>
            {log && (
              <>
                {humanize(log.entityType)} {log.entityId && <span className="font-mono text-xs">{log.entityId}</span>} · {formatDateTime(log.createdAt)}
              </>
            )}
          </DialogDescription>
        </DialogHeader>
        {log && (
          <div className="space-y-4">
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Actor</dt>
                <dd className="flex items-center gap-2">
                  {actorLabel(log)} {log.actorRole && <StatusBadge status={log.actorRole} />}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">IP address</dt>
                <dd className="font-mono text-xs">{log.ip ?? "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted-foreground">User agent</dt>
                <dd className="break-all text-xs">{log.userAgent ?? "—"}</dd>
              </div>
            </dl>
            <Tabs defaultValue="diff">
              <TabsList>
                <TabsTrigger value="diff">Changes</TabsTrigger>
                <TabsTrigger value="before">Before</TabsTrigger>
                <TabsTrigger value="after">After</TabsTrigger>
              </TabsList>
              <TabsContent value="diff">
                <JsonDiff before={log.before} after={log.after} />
              </TabsContent>
              <TabsContent value="before">
                <JsonBlock value={log.before} />
              </TabsContent>
              <TabsContent value="after">
                <JsonBlock value={log.after} />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AuditTable() {
  const [page, setPage] = React.useState(1);
  const [limit, setLimit] = React.useState(20);
  const [action, setAction] = React.useState("");
  const [entityType, setEntityType] = React.useState("");
  const [actorId, setActorId] = React.useState("");
  const [range, setRange] = React.useState({ from: "", to: "" });
  const [selected, setSelected] = React.useState<AuditLog | null>(null);
  const filters = useDebouncedValue({ action: action.trim(), entityType: entityType.trim(), actorId: actorId.trim() });

  const { data, isLoading, isFetching, error, refetch } = useApiQuery<AuditLog[]>("/admin/audit-logs", {
    page,
    limit,
    action: filters.action || undefined,
    entityType: filters.entityType || undefined,
    actorId: filters.actorId || undefined,
    from: range.from ? istDayToISO(range.from, "start") : undefined,
    to: range.to ? istDayToISO(range.to, "end") : undefined,
  });

  const resetting =
    <T,>(fn: (v: T) => void) =>
    (v: T) => {
      fn(v);
      setPage(1);
    };

  const columns: Column<AuditLog>[] = [
    { key: "time", header: "Time", cell: (l) => <span className="whitespace-nowrap">{formatDateTime(l.createdAt)}</span> },
    { key: "action", header: "Action", cell: (l) => <Badge variant="secondary" className="font-mono">{l.action}</Badge> },
    {
      key: "entity",
      header: "Entity",
      cell: (l) => (
        <div>
          <p>{humanize(l.entityType)}</p>
          {l.entityId && <p className="font-mono text-xs text-muted-foreground">{l.entityId.slice(0, 13)}…</p>}
        </div>
      ),
    },
    {
      key: "actor",
      header: "Actor",
      cell: (l) => (
        <div className="flex items-center gap-2">
          <span className="max-w-48 truncate">{actorLabel(l)}</span>
          {l.actorRole && <StatusBadge status={l.actorRole} />}
        </div>
      ),
    },
    { key: "ip", header: "IP", cell: (l) => <span className="font-mono text-xs">{l.ip ?? "—"}</span> },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(l) => l.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={setPage}
        onLimitChange={resetting(setLimit)}
        onRowClick={setSelected}
        emptyTitle="No audit entries match these filters"
        emptyIcon={ScrollText}
        toolbar={
          <FilterBar>
            <Input
              value={action}
              onChange={(e) => resetting(setAction)(e.target.value)}
              placeholder="Action (e.g. WALLET_ADJUSTED)"
              aria-label="Filter by action"
              className="w-full font-mono text-xs sm:w-56"
            />
            <Input
              value={entityType}
              onChange={(e) => resetting(setEntityType)(e.target.value)}
              placeholder="Entity type"
              aria-label="Filter by entity type"
              className="w-full sm:w-36"
            />
            <Input
              value={actorId}
              onChange={(e) => resetting(setActorId)(e.target.value)}
              placeholder="Actor user ID"
              aria-label="Filter by actor ID"
              className="w-full font-mono text-xs sm:w-64"
            />
            <DateRange from={range.from} to={range.to} onChange={resetting(setRange)} />
          </FilterBar>
        }
      />
      <AuditDetail log={selected} onOpenChange={(o) => !o && setSelected(null)} />
    </>
  );
}

export default function AuditLogsPage() {
  return (
    <RequirePermission permission="AUDIT_VIEW">
      <PageHeader title="Audit logs" description="Immutable record of every sensitive action. Click a row to see the before/after diff." />
      <AuditTable />
    </RequirePermission>
  );
}
