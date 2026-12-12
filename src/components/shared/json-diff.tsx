"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type Flat = Record<string, string>;

function flatten(value: unknown, prefix = "", out: Flat = {}): Flat {
  if (value === null || value === undefined || typeof value !== "object") {
    if (prefix) out[prefix] = value === undefined ? "undefined" : JSON.stringify(value);
    return out;
  }
  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(value as Record<string, unknown>);
  if (entries.length === 0 && prefix) out[prefix] = Array.isArray(value) ? "[]" : "{}";
  for (const [k, v] of entries) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  return out;
}

export interface DiffRow {
  path: string;
  before?: string;
  after?: string;
  kind: "added" | "removed" | "changed" | "same";
}

/** Field-level diff of two JSON values (flattened by dotted path). */
export function diffJson(before: unknown, after: unknown): DiffRow[] {
  const a = flatten(before);
  const b = flatten(after);
  const keys = Array.from(new Set([...Object.keys(a), ...Object.keys(b)])).sort();
  return keys.map((path) => {
    const inA = path in a;
    const inB = path in b;
    const kind: DiffRow["kind"] = inA && !inB ? "removed" : !inA && inB ? "added" : a[path] === b[path] ? "same" : "changed";
    return { path, before: a[path], after: b[path], kind };
  });
}

export function JsonBlock({ value, className }: { value: unknown; className?: string }) {
  return (
    <pre className={cn("max-h-80 overflow-auto rounded-lg border bg-muted/50 p-3 font-mono text-xs leading-relaxed", className)}>
      {value === null || value === undefined ? "—" : JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function JsonDiff({ before, after }: { before: unknown; after: unknown }) {
  const [showSame, setShowSame] = React.useState(false);
  const rows = React.useMemo(() => diffJson(before, after), [before, after]);
  const visible = showSame ? rows : rows.filter((r) => r.kind !== "same");
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">No before/after data recorded.</p>;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {rows.filter((r) => r.kind !== "same").length} changed field(s)
        </span>
        <button type="button" className="underline-offset-2 hover:underline" onClick={() => setShowSame((v) => !v)}>
          {showSame ? "Hide unchanged" : "Show unchanged"}
        </button>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full font-mono text-xs">
          <thead className="bg-muted/50 text-left text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Field</th>
              <th className="px-3 py-2 font-medium">Before</th>
              <th className="px-3 py-2 font-medium">After</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.path} className="border-t align-top">
                <td className="whitespace-nowrap px-3 py-1.5 text-muted-foreground">
                  <span className="sr-only">{r.kind}: </span>
                  {r.path}
                </td>
                <td className={cn("break-all px-3 py-1.5", (r.kind === "removed" || r.kind === "changed") && "bg-destructive/10 text-destructive line-through decoration-destructive/40")}>
                  {r.before ?? ""}
                </td>
                <td className={cn("break-all px-3 py-1.5", (r.kind === "added" || r.kind === "changed") && "bg-success/10 text-success")}>
                  {r.after ?? ""}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-3 text-center text-muted-foreground">
                  No differences.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
