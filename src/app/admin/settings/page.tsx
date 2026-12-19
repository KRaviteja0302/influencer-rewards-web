"use client";

import * as React from "react";
import { Braces, Pencil } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { DataTable, type Column } from "@/components/shared/data-table";
import { ContactCard } from "./contact-card";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/input";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { SystemConfigEntry } from "@/lib/types";

function preview(value: unknown): string {
  const s = JSON.stringify(value);
  return s.length > 80 ? `${s.slice(0, 80)}…` : s;
}

function EditDialog({ entry, onOpenChange }: { entry: SystemConfigEntry; onOpenChange: (o: boolean) => void }) {
  const [text, setText] = React.useState(() => JSON.stringify(entry.value, null, 2));
  const [error, setError] = React.useState<string>();
  const save = useApiAction((value: unknown) => api.put(`/admin/config/${encodeURIComponent(entry.key)}`, { value }), {
    success: `Saved ${entry.key}`,
    invalidate: ["/admin/config"],
    onSuccess: () => onOpenChange(false),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (err) {
      setError(`Invalid JSON: ${(err as Error).message}`);
      return;
    }
    save.mutate(parsed);
  };

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle className="font-mono text-base">{entry.key}</DialogTitle>
            <DialogDescription>{entry.description || "Edit the JSON value. Changes take effect immediately."}</DialogDescription>
          </DialogHeader>
          <Field label="Value (JSON)" htmlFor="cfg-value" error={error}>
            <Textarea
              id="cfg-value"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setError(undefined);
              }}
              rows={14}
              spellCheck={false}
              className="font-mono text-xs"
              aria-invalid={!!error}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                try {
                  setText(JSON.stringify(JSON.parse(text), null, 2));
                  setError(undefined);
                } catch (err) {
                  setError(`Invalid JSON: ${(err as Error).message}`);
                }
              }}
            >
              <Braces /> Format
            </Button>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ConfigTable() {
  const { data, isLoading, isFetching, error, refetch } = useApiQuery<SystemConfigEntry[]>("/admin/config", undefined, { refetchInterval: false });
  const [editing, setEditing] = React.useState<SystemConfigEntry | null>(null);

  const columns: Column<SystemConfigEntry>[] = [
    {
      key: "key",
      header: "Key",
      cell: (c) => (
        <div>
          <p className="font-mono text-sm font-medium">{c.key}</p>
          {c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}
        </div>
      ),
    },
    { key: "value", header: "Value", cell: (c) => <code className="break-all rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{preview(c.value)}</code> },
    { key: "updated", header: "Updated", cell: (c) => <span className="whitespace-nowrap">{formatDateTime(c.updatedAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (c) => (
        <div className="flex justify-end">
          <Button size="sm" variant="outline" onClick={() => setEditing(c)}>
            <Pencil /> Edit
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={data?.data}
        rowKey={(c) => c.key}
        loading={isLoading || isFetching}
        error={error}
        onRetry={() => refetch()}
        emptyTitle="No configuration entries"
        emptyDescription="Configuration keys are seeded by the backend."
        emptyIcon={Braces}
      />
      {editing && <EditDialog key={editing.key} entry={editing} onOpenChange={(o) => !o && setEditing(null)} />}
    </>
  );
}

export default function SettingsPage() {
  return (
    <RequirePermission permission="CONFIG_MANAGE">
      <PageHeader title="System configuration" description="Business details and platform-wide settings." />
      <div className="grid gap-6">
        <ContactCard />
        <ConfigTable />
      </div>
    </RequirePermission>
  );
}
