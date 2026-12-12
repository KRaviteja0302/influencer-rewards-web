"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { EnumSelect, FilterBar, SearchInput } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { formatDate, formatINR } from "@/lib/format";
import { ACCOUNT_STATUSES, ROLES, type AccountStatus, type Role, type User, type Wallet } from "@/lib/types";
import { UserDrawer } from "./user-drawer";

type Row = User & { wallet?: Wallet | null };

function UsersTable({ initialQ }: { initialQ: string }) {
  const list = useListState<{ role: Role | ""; status: AccountStatus | "" }>({ role: "", status: "" }, { q: initialQ });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<Row[]>("/admin/users", list.query);
  const [selected, setSelected] = React.useState<string | null>(null);

  const columns: Column<Row>[] = [
    { key: "user", header: "User", cell: (u) => <UserCell user={u} /> },
    { key: "role", header: "Role", cell: (u) => <StatusBadge status={u.role} /> },
    { key: "status", header: "Status", cell: (u) => <StatusBadge status={u.status} /> },
    {
      key: "wallet",
      header: "Wallet balance",
      className: "tabular-nums",
      cell: (u) => (u.wallet ? formatINR(u.wallet.availablePaise) : <span className="text-muted-foreground">—</span>),
    },
    { key: "joined", header: "Joined", cell: (u) => formatDate(u.createdAt) },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(u) => u.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        meta={data?.meta}
        onPageChange={list.setPage}
        onLimitChange={list.setLimit}
        onRowClick={(u) => setSelected(u.id)}
        emptyTitle="No users found"
        emptyDescription="Try a different search or clear the filters."
        toolbar={
          <FilterBar>
            <SearchInput value={list.q} onChange={list.setQ} placeholder="Search name, phone or email" />
            <EnumSelect label="Role" allLabel="All roles" value={list.filters.role} options={ROLES} onChange={(v) => list.setFilter("role", v)} />
            <EnumSelect
              label="Status"
              allLabel="All statuses"
              value={list.filters.status}
              options={ACCOUNT_STATUSES}
              onChange={(v) => list.setFilter("status", v)}
            />
          </FilterBar>
        }
      />
      <UserDrawer userId={selected} onOpenChange={(o) => !o && setSelected(null)} />
    </>
  );
}

export default function UsersPage() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  return (
    <RequirePermission permission="USERS_MANAGE">
      <PageHeader title="Users" description="Search, review and moderate every account on the platform." />
      <UsersTable key={q} initialQ={q} />
    </RequirePermission>
  );
}
