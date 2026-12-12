"use client";

import * as React from "react";
import { Save } from "lucide-react";
import { RequirePermission } from "@/components/layout/guards";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, RupeeInput } from "@/components/ui/input";
import { Skeleton, Switch } from "@/components/ui/misc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiAction, useApiQuery } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { humanize, paiseToRupeesInput, rupeesToPaise } from "@/lib/format";
import { ACTIVITY_TYPES, type ActivityType, type RewardRule } from "@/lib/types";

interface Draft {
  defaultRupees: string;
  minRupees: string;
  maxRupees: string;
  requiresEvidence: boolean;
  isEnabled: boolean;
}

function toDraft(rule?: RewardRule): Draft {
  return {
    defaultRupees: rule ? paiseToRupeesInput(rule.defaultRewardPaise) : "",
    minRupees: rule ? paiseToRupeesInput(rule.minRewardPaise) : "",
    maxRupees: rule ? paiseToRupeesInput(rule.maxRewardPaise) : "",
    requiresEvidence: rule?.requiresEvidence ?? true,
    isEnabled: rule?.isEnabled ?? true,
  };
}

function validate(d: Draft): { error?: string; body?: Record<string, unknown> } {
  const def = rupeesToPaise(d.defaultRupees);
  const min = rupeesToPaise(d.minRupees);
  const max = rupeesToPaise(d.maxRupees);
  if (def === null || min === null || max === null) return { error: "Enter valid rupee amounts (max 2 decimals)" };
  if (min < 0 || def < 0 || max <= 0) return { error: "Amounts must be positive" };
  if (min > max) return { error: "Minimum cannot exceed maximum" };
  if (def < min || def > max) return { error: "Default must be between minimum and maximum" };
  return {
    body: { defaultRewardPaise: def, minRewardPaise: min, maxRewardPaise: max, requiresEvidence: d.requiresEvidence, isEnabled: d.isEnabled },
  };
}

function RuleRow({ type, rule }: { type: ActivityType; rule?: RewardRule }) {
  const initial = React.useMemo(() => toDraft(rule), [rule]);
  const [draft, setDraft] = React.useState<Draft>(initial);
  const [error, setError] = React.useState<string>();
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const save = useApiAction((body: Record<string, unknown>) => api.put(`/admin/reward-rules/${type}`, body), {
    success: `${humanize(type)} rule saved`,
    invalidate: ["/admin/reward-rules"],
  });

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((d) => ({ ...d, [k]: v }));
    setError(undefined);
  };

  const onSave = () => {
    const r = validate(draft);
    if (r.error) return setError(r.error);
    if (r.body) save.mutate(r.body);
  };

  return (
    <TableRow className="align-top">
      <TableCell className="pt-4">
        <p className="font-medium">{humanize(type)}</p>
        {!rule && <Badge variant="outline" className="mt-1">Not configured</Badge>}
      </TableCell>
      {(["minRupees", "defaultRupees", "maxRupees"] as const).map((k) => (
        <TableCell key={k}>
          <RupeeInput
            aria-label={`${humanize(type)} ${k.replace("Rupees", "")} reward`}
            value={draft[k]}
            onChange={(e) => set(k, e.target.value)}
            className="w-28"
            aria-invalid={!!error}
          />
        </TableCell>
      ))}
      <TableCell className="pt-4">
        <Switch checked={draft.requiresEvidence} onCheckedChange={(v) => set("requiresEvidence", v)} aria-label={`${humanize(type)} requires evidence`} />
      </TableCell>
      <TableCell className="pt-4">
        <Switch checked={draft.isEnabled} onCheckedChange={(v) => set("isEnabled", v)} aria-label={`${humanize(type)} enabled`} />
      </TableCell>
      <TableCell className="min-w-40">
        <div className="flex flex-col items-end gap-1">
          <Button size="sm" onClick={onSave} disabled={!dirty} loading={save.isPending}>
            <Save /> Save
          </Button>
          <FieldError message={error} />
        </div>
      </TableCell>
    </TableRow>
  );
}

function RewardRules() {
  const { data, isLoading, error, refetch } = useApiQuery<RewardRule[]>("/admin/reward-rules");
  const byType = new Map((data?.data ?? []).map((r) => [r.activityType, r]));
  return (
    <>
      <PageHeader
        title="Reward rules"
        description="Default reward and allowed range per activity type. Influencers choose a reward within this range when creating campaigns."
      />
      <Card className="overflow-hidden">
        {error && !data ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : isLoading && !data ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Activity type</TableHead>
                <TableHead>Minimum</TableHead>
                <TableHead>Default</TableHead>
                <TableHead>Maximum</TableHead>
                <TableHead>Evidence</TableHead>
                <TableHead>Enabled</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ACTIVITY_TYPES.map((t) => {
                const rule = byType.get(t);
                // Re-mount the row when the server copy changes so the draft resets after save.
                return <RuleRow key={`${t}:${rule ? JSON.stringify(rule) : "new"}`} type={t} rule={rule} />;
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  );
}

export default function RewardsPage() {
  return (
    <RequirePermission permission="CONFIG_MANAGE">
      <RewardRules />
    </RequirePermission>
  );
}
