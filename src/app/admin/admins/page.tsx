"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Plus, UserCog } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserCell } from "@/components/shared/user-cell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Input, Label, NativeSelect } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Checkbox, Switch } from "@/components/ui/misc";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { humanize } from "@/lib/format";
import { ADMIN_PERMISSIONS, type AdminPermission, type User } from "@/lib/types";
import { useAuth } from "@/providers/auth-provider";

const PERMISSION_HELP: Record<AdminPermission, string> = {
  USERS_MANAGE: "Search, suspend and delete users",
  INFLUENCERS_MANAGE: "Verify or reject influencers",
  CAMPAIGNS_MANAGE: "Approve campaigns, change status and budgets",
  VERIFICATIONS_MANAGE: "Approve or reject activity evidence",
  WALLETS_MANAGE: "View ledgers and adjust balances",
  WITHDRAWALS_MANAGE: "Approve, pay and reject withdrawals",
  FRAUD_MANAGE: "Review fraud flags",
  NOTIFICATIONS_MANAGE: "Send broadcast notifications",
  CONFIG_MANAGE: "Edit reward rules and system config",
  ADMINS_MANAGE: "Create admins and edit permissions",
  AUDIT_VIEW: "Read audit logs",
  REPORTS_VIEW: "Dashboard, analytics and payment reports",
};

function PermissionPicker({
  value,
  onChange,
  disabled,
}: {
  value: AdminPermission[];
  onChange: (v: AdminPermission[]) => void;
  disabled?: boolean;
}) {
  const toggle = (p: AdminPermission, on: boolean) => onChange(on ? Array.from(new Set([...value, p])) : value.filter((x) => x !== p));
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2" disabled={disabled}>
      <legend className="sr-only">Permissions</legend>
      {ADMIN_PERMISSIONS.map((p) => {
        const id = `perm-${p}`;
        return (
          <div key={p} className="flex items-start gap-2.5 rounded-lg border p-2.5">
            <Checkbox id={id} checked={disabled || value.includes(p)} onCheckedChange={(c) => toggle(p, c === true)} disabled={disabled} className="mt-0.5" />
            <Label htmlFor={id} className="grid gap-0.5 font-normal">
              <span className="font-medium">{humanize(p)}</span>
              <span className="text-xs text-muted-foreground">{PERMISSION_HELP[p]}</span>
            </Label>
          </div>
        );
      })}
    </fieldset>
  );
}

const createSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the full name").max(120),
  email: z.string().trim().pipe(z.email("Enter a valid email")),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number (optionally +91)"),
  password: z
    .string()
    .min(10, "Use at least 10 characters")
    .regex(/[A-Za-z]/, "Include a letter")
    .regex(/\d/, "Include a number"),
});
type CreateValues = z.infer<typeof createSchema>;

function CreateAdminDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const form = useForm<CreateValues>({ resolver: zodResolver(createSchema), defaultValues: { fullName: "", email: "", phone: "", password: "" } });
  const [permissions, setPermissions] = React.useState<AdminPermission[]>([]);
  const [isSuperAdmin, setSuper] = React.useState(false);
  const { errors } = form.formState;
  const create = useApiAction((body: Record<string, unknown>) => api.post("/admin/admins", body), {
    success: "Admin created",
    invalidate: ["/admin/admins"],
    onSuccess: () => close(false),
  });
  function close(o: boolean) {
    if (!o) {
      form.reset();
      setPermissions([]);
      setSuper(false);
    }
    onOpenChange(o);
  }
  const submit = form.handleSubmit((v) => {
    const phone = v.phone.startsWith("+91") ? v.phone : `+91${v.phone}`;
    create.mutate({ ...v, phone, permissions: isSuperAdmin ? ADMIN_PERMISSIONS : permissions, isSuperAdmin });
  });
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>Create admin</DialogTitle>
            <DialogDescription>The new admin signs in on the web dashboard with this email and password.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="ad-name" error={errors.fullName?.message}>
              <Input id="ad-name" aria-invalid={!!errors.fullName} {...form.register("fullName")} />
            </Field>
            <Field label="Email" htmlFor="ad-email" error={errors.email?.message}>
              <Input id="ad-email" type="email" autoComplete="off" aria-invalid={!!errors.email} {...form.register("email")} />
            </Field>
            <Field label="Mobile number" htmlFor="ad-phone" error={errors.phone?.message}>
              <Input id="ad-phone" type="tel" inputMode="tel" placeholder="9876543210" aria-invalid={!!errors.phone} {...form.register("phone")} />
            </Field>
            <Field label="Temporary password" htmlFor="ad-pw" error={errors.password?.message} hint="Share securely; ask them to change it after first login.">
              <PasswordInput id="ad-pw" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
            </Field>
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Super admin</p>
              <p className="text-xs text-muted-foreground">Grants every permission, including future ones.</p>
            </div>
            <Switch checked={isSuperAdmin} onCheckedChange={setSuper} aria-label="Super admin" />
          </div>
          <PermissionPicker value={permissions} onChange={setPermissions} disabled={isSuperAdmin} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={create.isPending}>
              Create admin
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditAdminDialog({ admin, onOpenChange }: { admin: User; onOpenChange: (o: boolean) => void }) {
  const [permissions, setPermissions] = React.useState<AdminPermission[]>(admin.admin?.permissions ?? []);
  const [isSuperAdmin, setSuper] = React.useState(admin.admin?.isSuperAdmin ?? false);
  const [status, setStatus] = React.useState<"ACTIVE" | "SUSPENDED">(admin.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE");
  const update = useApiAction((body: Record<string, unknown>) => api.patch(`/admin/admins/${admin.id}`, body), {
    success: "Admin updated",
    invalidate: ["/admin/admins"],
    onSuccess: () => onOpenChange(false),
  });
  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            update.mutate({ permissions: isSuperAdmin ? ADMIN_PERMISSIONS : permissions, isSuperAdmin, status });
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit {admin.admin?.fullName ?? admin.email}</DialogTitle>
            <DialogDescription>Changes apply on their next request.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Super admin</p>
                <p className="text-xs text-muted-foreground">All permissions</p>
              </div>
              <Switch checked={isSuperAdmin} onCheckedChange={setSuper} aria-label="Super admin" />
            </div>
            <Field label="Account status" htmlFor="ea-status">
              <NativeSelect id="ea-status" value={status} onChange={(e) => setStatus(e.target.value as "ACTIVE" | "SUSPENDED")}>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </NativeSelect>
            </Field>
          </div>
          <PermissionPicker value={permissions} onChange={setPermissions} disabled={isSuperAdmin} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={update.isPending}>
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AdminsTable() {
  const { user: me } = useAuth();
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<User[]>("/admin/admins");
  const [creating, setCreating] = React.useState(false);
  const [editing, setEditing] = React.useState<User | null>(null);

  const columns: Column<User>[] = [
    {
      key: "admin",
      header: "Admin",
      cell: (u) => <UserCell user={{ ...u, profile: { fullName: u.admin?.fullName ?? u.profile?.fullName ?? null, avatarUrl: u.profile?.avatarUrl ?? null, instagramHandle: null, upiId: null } }} subtitle={u.email} />,
    },
    { key: "status", header: "Status", cell: (u) => <StatusBadge status={u.status} /> },
    {
      key: "perms",
      header: "Permissions",
      cell: (u) =>
        u.admin?.isSuperAdmin ? (
          <Badge>Super admin</Badge>
        ) : (
          <div className="flex max-w-md flex-wrap gap-1">
            {(u.admin?.permissions ?? []).length === 0 ? (
              <span className="text-xs text-muted-foreground">None</span>
            ) : (
              u.admin?.permissions.map((p) => (
                <Badge key={p} variant="secondary">
                  {humanize(p)}
                </Badge>
              ))
            )}
          </div>
        ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (u) => (
        <div className="flex justify-end">
          {u.id === me?.id ? (
            <span className="text-xs text-muted-foreground">You</span>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setEditing(u)}>
              <Pencil /> Edit
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Admins & permissions"
        description="Least-privilege access: grant each admin only the sections they need."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> New admin
          </Button>
        }
      />
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(u) => u.id}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        emptyTitle="No admins"
        emptyIcon={UserCog}
      />
      <CreateAdminDialog open={creating} onOpenChange={setCreating} />
      {editing && <EditAdminDialog key={editing.id} admin={editing} onOpenChange={(o) => !o && setEditing(null)} />}
    </>
  );
}

export default function AdminsPage() {
  return (
    <RequirePermission permission="ADMINS_MANAGE">
      <AdminsTable />
    </RequirePermission>
  );
}
