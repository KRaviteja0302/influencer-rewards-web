"use client";

import * as React from "react";
import { Check, Reply } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ReasonDialog } from "@/components/shared/dialogs";
import { FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { UserCell } from "@/components/shared/user-cell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { SupportTicket, SupportTicketStatus } from "@/lib/types";

function SupportTable() {
  const list = useListState<{ status: SupportTicketStatus | "" }>({ status: "OPEN" });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<SupportTicket[]>("/admin/support", list.query);
  const [replying, setReplying] = React.useState<SupportTicket | null>(null);

  const invalidate = ["/admin/support"];
  const reply = useApiAction((v: { id: string; message: string }) => api.post(`/admin/support/${v.id}/reply`, { message: v.message }), {
    success: "Reply sent to the user",
    invalidate,
  });
  const done = useApiAction((id: string) => api.post(`/admin/support/${id}/done`), { success: "Marked as done", invalidate });

  const columns: Column<SupportTicket>[] = [
    { key: "user", header: "From", cell: (t) => <UserCell user={t.user} /> },
    {
      key: "message",
      header: "Message",
      cell: (t) => (
        <div className="min-w-64 max-w-xl space-y-1">
          <p className="break-words font-medium">{t.subject}</p>
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">{t.message}</p>
          {t.reply && (
            <p className="whitespace-pre-wrap break-words rounded-md bg-muted px-2.5 py-1.5 text-sm">
              <span className="font-medium">Your reply: </span>
              {t.reply}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (t) => <Badge variant={t.status === "OPEN" ? "warning" : "success"}>{t.status === "OPEN" ? "New" : t.reply ? "Replied" : "Done"}</Badge>,
    },
    { key: "sent", header: "Sent", cell: (t) => <span className="whitespace-nowrap">{formatDateTime(t.createdAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (t) => (
        <div className="flex justify-end gap-2">
          {t.user.status !== "DELETED" && (
            <Button size="sm" variant={t.status === "OPEN" ? "default" : "outline"} onClick={() => setReplying(t)}>
              <Reply /> {t.reply ? "Reply again" : "Reply"}
            </Button>
          )}
          {t.status === "OPEN" && (
            <Button size="sm" variant="outline" disabled={done.isPending} onClick={() => done.mutate(t.id)}>
              <Check /> Done
            </Button>
          )}
        </div>
      ),
    },
  ];

  const tab = list.filters.status || "ALL";

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(t) => t.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        emptyTitle={tab === "OPEN" ? "No new messages" : "No messages found"}
        toolbar={
          <FilterBar>
            <Tabs value={tab} onValueChange={(v) => list.setFilter("status", v === "ALL" ? "" : (v as SupportTicketStatus))}>
              <TabsList>
                <TabsTrigger value="OPEN">New</TabsTrigger>
                <TabsTrigger value="DONE">Done</TabsTrigger>
                <TabsTrigger value="ALL">All</TabsTrigger>
              </TabsList>
            </Tabs>
          </FilterBar>
        }
      />
      <ReasonDialog
        open={!!replying}
        onOpenChange={(o) => !o && setReplying(null)}
        title={`Reply: ${replying?.subject ?? ""}`}
        description="The user gets this in the app, under Notifications."
        label="Your reply"
        placeholder="Write your answer"
        confirmLabel="Send reply"
        destructive={false}
        onSubmit={async (message) => {
          if (replying) await reply.mutateAsync({ id: replying.id, message });
        }}
      />
    </>
  );
}

export default function SupportPage() {
  return (
    <RequirePermission permission="USERS_MANAGE">
      <PageHeader title="Support messages" description="Messages users and influencers send from Profile → Help & support in the app." />
      <SupportTable />
    </RequirePermission>
  );
}
