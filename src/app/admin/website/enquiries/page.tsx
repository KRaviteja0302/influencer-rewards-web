"use client";

import * as React from "react";
import { Check, Mail, Phone } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FilterBar } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { WebsiteEnquiry, WebsiteEnquiryStatus } from "@/lib/types";

function EnquiriesTable() {
  const list = useListState<{ status: WebsiteEnquiryStatus | "" }>({
    status: "NEW",
  });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<
    WebsiteEnquiry[]
  >("/admin/website/enquiries", list.query);
  const done = useApiAction(
    (id: string) => api.post(`/admin/website/enquiries/${id}/done`),
    {
      success: "Marked as done",
      invalidate: ["/admin/website/enquiries"],
    },
  );

  const columns: Column<WebsiteEnquiry>[] = [
    {
      key: "from",
      header: "From",
      cell: (q) => (
        <div className="min-w-48 space-y-1">
          <p className="font-medium">{q.name}</p>
          {q.company && (
            <p className="text-sm text-muted-foreground">{q.company}</p>
          )}
          <a
            href={`tel:${q.phone}`}
            className="flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            <Phone className="size-3.5" /> {q.phone}
          </a>
          <a
            href={`mailto:${q.email}`}
            className="flex items-center gap-1.5 break-all text-sm text-primary hover:underline"
          >
            <Mail className="size-3.5" /> {q.email}
          </a>
        </div>
      ),
    },
    {
      key: "message",
      header: "Message",
      cell: (q) => (
        <div className="min-w-64 max-w-xl space-y-1">
          <Badge variant="secondary">{q.service}</Badge>
          <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
            {q.message}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      cell: (q) => (
        <Badge variant={q.status === "NEW" ? "warning" : "success"}>
          {q.status === "NEW" ? "New" : "Done"}
        </Badge>
      ),
    },
    {
      key: "sent",
      header: "Sent",
      cell: (q) => (
        <span className="whitespace-nowrap">{formatDateTime(q.createdAt)}</span>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (q) =>
        q.status === "NEW" ? (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              disabled={done.isPending}
              onClick={() => done.mutate(q.id)}
            >
              <Check /> Done
            </Button>
          </div>
        ) : null,
    },
  ];

  const tab = list.filters.status || "ALL";
  return (
    <DataTable
      columns={columns}
      rows={data?.data}
      rowKey={(q) => q.id}
      loading={isLoading || isFetching}
      error={error}
      onRetry={() => refetch()}
      meta={data?.meta}
      onPageChange={list.setPage}
      onLimitChange={list.setLimit}
      emptyTitle={tab === "NEW" ? "No new enquiries" : "No enquiries found"}
      toolbar={
        <FilterBar>
          <Tabs
            value={tab}
            onValueChange={(v) =>
              list.setFilter(
                "status",
                v === "ALL" ? "" : (v as WebsiteEnquiryStatus),
              )
            }
          >
            <TabsList>
              <TabsTrigger value="NEW">New</TabsTrigger>
              <TabsTrigger value="DONE">Done</TabsTrigger>
              <TabsTrigger value="ALL">All</TabsTrigger>
            </TabsList>
          </Tabs>
        </FilterBar>
      }
    />
  );
}

export default function EnquiriesPage() {
  return (
    <RequirePermission permission="USERS_MANAGE">
      <PageHeader
        title="Website enquiries"
        description="People who filled the Contact form on go-viral.co.in. Call or email them, then press Done."
      />
      <EnquiriesTable />
    </RequirePermission>
  );
}
