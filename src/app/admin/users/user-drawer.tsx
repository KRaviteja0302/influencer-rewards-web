"use client";

import * as React from "react";
import Link from "next/link";
import { Ban, CircleCheck, ExternalLink, Trash, Wallet as WalletIcon } from "lucide-react";
import { ReasonDialog } from "@/components/shared/dialogs";
import { ErrorState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { Avatar, Separator, Skeleton } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { platformLabel } from "@/lib/campaign-platform";
import { formatDate, formatDateTime, formatINR, humanize } from "@/lib/format";
import type { AdminUserDetail } from "@/lib/types";
import { displayName } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="col-span-2 break-words">{children ?? "—"}</dd>
    </div>
  );
}

export function UserDrawer({ userId, onOpenChange }: { userId: string | null; onOpenChange: (open: boolean) => void }) {
  const { user: me, hasPermission } = useAuth();
  const { data, isLoading, error, refetch } = useApiQuery<AdminUserDetail>(userId ? `/admin/users/${userId}` : null);
  const [dialog, setDialog] = React.useState<null | "suspend" | "activate" | "delete">(null);
  const u = data?.data;

  const setStatus = useApiAction(
    (v: { status: "ACTIVE" | "SUSPENDED"; reason: string }) => api.patch(`/admin/users/${userId}/status`, v),
    {
      success: (r) => ((r as { data?: { status?: string } }).data?.status === "ACTIVE" ? "User activated" : "User suspended"),
      invalidate: ["/admin/users"],
    },
  );
  const remove = useApiAction((reason: string) => api.post(`/admin/users/${userId}/delete`, { reason }), {
    success: "Account and personal data deleted",
    invalidate: ["/admin/users"],
    onSuccess: () => onOpenChange(false),
  });

  const isSelf = me?.id === u?.id;

  return (
    <Dialog open={!!userId} onOpenChange={onOpenChange}>
      <SheetContent>
        <DialogTitle className="sr-only">User details</DialogTitle>
        <DialogDescription className="sr-only">Profile, wallet and moderation actions</DialogDescription>
        {isLoading && !u ? (
          <div className="space-y-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : error && !u ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : u ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3 pr-8">
              <Avatar src={u.profile?.avatarUrl} name={displayName(u)} className="size-12 text-base" />
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{displayName(u)}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <StatusBadge status={u.role} />
                  <StatusBadge status={u.status} />
                </div>
              </div>
            </div>

            {u.status !== "DELETED" && !isSelf && (
              <div className="flex flex-wrap gap-2">
                {u.status === "ACTIVE" ? (
                  <Button variant="outline" size="sm" onClick={() => setDialog("suspend")}>
                    <Ban /> Suspend
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setDialog("activate")}>
                    <CircleCheck /> Activate
                  </Button>
                )}
                <Button variant="destructive" size="sm" onClick={() => setDialog("delete")}>
                  <Trash /> Delete &amp; anonymise
                </Button>
                {hasPermission("WALLETS_MANAGE") && (
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/admin/wallets/${u.id}`}>
                      <WalletIcon /> Wallet ledger
                    </Link>
                  </Button>
                )}
              </div>
            )}

            <section>
              <h3 className="mb-1 text-sm font-semibold">Account</h3>
              <dl className="divide-y">
                <Row label="Phone">{u.phone}</Row>
                <Row label="Email">{u.email}</Row>
                <Row label="Joined">{formatDateTime(u.createdAt)}</Row>
                {u.lastLoginAt !== undefined && <Row label="Last login">{formatDateTime(u.lastLoginAt)}</Row>}
                {u.deletionRequestedAt && <Row label="Deletion requested">{formatDateTime(u.deletionRequestedAt)}</Row>}
                {u.submissionsCount !== undefined && <Row label="Submissions">{u.submissionsCount}</Row>}
              </dl>
            </section>

            {u.profile && (
              <section>
                <h3 className="mb-1 text-sm font-semibold">Profile</h3>
                <dl className="divide-y">
                  <Row label="Full name">{u.profile.fullName}</Row>
                  <Row label="City / State">{[u.profile.city, u.profile.state].filter(Boolean).join(", ") || "—"}</Row>
                  <Row label="Gender">{u.profile.gender}</Row>
                  <Row label="Date of birth">{u.profile.dateOfBirth ? formatDate(u.profile.dateOfBirth) : "—"}</Row>
                  <Row label="Instagram">
                    {u.profile.instagramHandle ? (
                      <a
                        href={`https://www.instagram.com/${u.profile.instagramHandle.replace(/^@/, "")}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        @{u.profile.instagramHandle.replace(/^@/, "")} <ExternalLink className="size-3" />
                      </a>
                    ) : (
                      "—"
                    )}
                  </Row>
                  <Row label="UPI ID">{u.profile.upiId}</Row>
                </dl>
              </section>
            )}

            {u.influencer && (
              <section>
                <h3 className="mb-1 text-sm font-semibold">Influencer</h3>
                <dl className="divide-y">
                  <Row label="Display name">{u.influencer.displayName}</Row>
                  <Row label="Influencer account">
                    <StatusBadge status={u.influencer.verificationStatus} label={u.influencer.verificationStatus === "REJECTED" ? "Blocked" : "Active"} />
                  </Row>
                  <Row label="Category">{u.influencer.category}</Row>
                </dl>
              </section>
            )}

            {u.admin && (
              <section>
                <h3 className="mb-1 text-sm font-semibold">Admin</h3>
                <p className="text-sm text-muted-foreground">
                  {u.admin.isSuperAdmin ? "Super admin (all permissions)" : u.admin.permissions.map(humanize).join(", ") || "No permissions"}
                </p>
              </section>
            )}

            {u.wallet && (
              <section>
                <h3 className="mb-2 text-sm font-semibold">Wallet</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {[
                    ["Available", u.wallet.availablePaise],
                    ["Pending", u.wallet.pendingPaise],
                    ["Locked", u.wallet.lockedPaise],
                    ["Lifetime earned", u.wallet.lifetimeEarnedPaise],
                  ].map(([label, v]) => (
                    <div key={String(label)} className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="font-semibold tabular-nums">{formatINR(v as number)}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {!!u.earningsByApp?.length && (
              <section>
                <h3 className="mb-2 text-sm font-semibold">Earned by app</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {u.earningsByApp.map((e) => (
                    <div key={e.platform} className="rounded-lg border p-3">
                      <p className="text-xs text-muted-foreground">{platformLabel(e.platform, e.name).label}</p>
                      <p className="font-semibold tabular-nums">{formatINR(e.earnedPaise)}</p>
                      <p className="text-xs text-muted-foreground">
                        {e.approvedCount} approved{e.pendingPaise > 0 ? ` · ${formatINR(e.pendingPaise)} waiting` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {!!u.recentTransactions?.length && (
              <section>
                <h3 className="mb-2 text-sm font-semibold">Recent transactions</h3>
                <ul className="divide-y rounded-lg border text-sm">
                  {u.recentTransactions.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate">{t.description || humanize(t.source)}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(t.createdAt)} · {humanize(t.status)}
                        </p>
                      </div>
                      <span className={`shrink-0 font-medium tabular-nums ${t.type === "CREDIT" ? "text-success" : "text-destructive"}`}>
                        {t.type === "CREDIT" ? "+" : "−"}
                        {formatINR(t.amountPaise)}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <Separator />
            <p className="text-xs text-muted-foreground">User ID: {u.id}</p>
          </div>
        ) : null}

        <ReasonDialog
          open={dialog === "suspend"}
          onOpenChange={(o) => !o && setDialog(null)}
          title="Suspend this user?"
          description="They will be signed out and unable to use the platform until reactivated."
          confirmLabel="Suspend user"
          onSubmit={(reason) => setStatus.mutateAsync({ status: "SUSPENDED", reason })}
        />
        <ReasonDialog
          open={dialog === "activate"}
          onOpenChange={(o) => !o && setDialog(null)}
          title="Reactivate this user?"
          confirmLabel="Activate user"
          destructive={false}
          onSubmit={(reason) => setStatus.mutateAsync({ status: "ACTIVE", reason })}
        />
        <ReasonDialog
          open={dialog === "delete"}
          onOpenChange={(o) => !o && setDialog(null)}
          title="Delete and anonymise this user?"
          description="Name, phone, email, profile, photo and screenshots are removed forever. Money records are kept for accounts and tax. Check pending screenshots and withdrawals first."
          confirmLabel="Delete permanently"
          minLength={5}
          onSubmit={(reason) => remove.mutateAsync(reason)}
        />
      </SheetContent>
    </Dialog>
  );
}
