"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { FilterBar, SearchInput } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { UserCell } from "@/components/shared/user-cell";
import { useApiQuery } from "@/hooks/use-api";
import { useListState } from "@/hooks/use-list-state";
import { formatINR } from "@/lib/format";
import type { AdminWallet } from "@/lib/types";

function WalletsTable({ initialQ }: { initialQ: string }) {
  const router = useRouter();
  const list = useListState({}, { q: initialQ });
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<AdminWallet[]>("/admin/wallets", list.query);

  const money = (key: keyof AdminWallet, label: string, strong = false): Column<AdminWallet> => ({
    key,
    header: label,
    className: `tabular-nums whitespace-nowrap ${strong ? "font-semibold" : ""}`,
    cell: (w) => formatINR(w[key] as number),
  });

  const columns: Column<AdminWallet>[] = [
    { key: "user", header: "User", cell: (w) => <UserCell user={w.user} /> },
    money("availablePaise", "Available", true),
    money("pendingPaise", "Pending"),
    money("lockedPaise", "Locked"),
    money("lifetimeEarnedPaise", "Lifetime earned"),
  ];

  return (
    <DataTable
      columns={columns}
      rows={data?.data}
      rowKey={(w) => w.id}
      loading={isLoading || isFetching}
      error={error}
      onRetry={() => refetch()}
      meta={data?.meta}
      onPageChange={list.setPage}
      onLimitChange={list.setLimit}
      onRowClick={(w) => {
        const uid = w.userId ?? w.user?.id;
        if (uid) router.push(`/admin/wallets/${uid}`);
      }}
      emptyTitle="No wallets found"
      toolbar={
        <FilterBar>
          <SearchInput value={list.q} onChange={list.setQ} placeholder="Search by name, phone or email" />
        </FilterBar>
      }
    />
  );
}

export default function WalletsPage() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  return (
    <RequirePermission permission="WALLETS_MANAGE">
      <PageHeader title="Wallets" description="User balances. Open a wallet to see its ledger or make a manual adjustment." />
      <WalletsTable key={q} initialQ={q} />
    </RequirePermission>
  );
}
