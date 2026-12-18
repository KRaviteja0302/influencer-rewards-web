"use client";

import * as React from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Table as TableIcon, ChartLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/misc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCompact, formatINR, formatNumber, formatShortDate, humanize } from "@/lib/format";
import type { DailyClicks, DeviceCount } from "@/lib/types";
import { EmptyState } from "./states";

const AXIS_TICK = { fill: "var(--chart-axis)", fontSize: 12 };

export interface SeriesDef {
  key: string;
  label: string;
  color: string;
}

interface TooltipRenderProps {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: unknown; value?: unknown }>;
  label?: unknown;
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
  formatValue,
  formatLabel,
}: TooltipRenderProps & {
  series: SeriesDef[];
  formatValue: (v: number) => string;
  formatLabel: (l: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-medium text-foreground">{formatLabel(String(label ?? ""))}</p>
      <ul className="space-y-0.5">
        {series.map((s) => {
          const item = payload.find((p) => p.dataKey === s.key);
          if (!item) return null;
          return (
            <li key={s.key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />
                {s.label}
              </span>
              <span className="font-medium text-foreground tabular-nums">{formatValue(Number(item.value ?? 0))}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Adapts Recharts' tooltip render props to our tooltip. */
function tooltipRenderer(series: SeriesDef[], formatValue: (v: number) => string, formatLabel: (l: string) => string) {
  function render(p: TooltipRenderProps) {
    return (
      <ChartTooltip
        active={p.active}
        payload={p.payload}
        label={p.label}
        series={series}
        formatValue={formatValue}
        formatLabel={formatLabel}
      />
    );
  }
  return render;
}

function Legend({ series }: { series: SeriesDef[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full" style={{ background: s.color }} aria-hidden />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

/** Card wrapper with title, legend, loading/empty states and an accessible table-view toggle. */
export function ChartCard({
  title,
  description,
  loading,
  empty,
  series = [],
  table,
  children,
  height = 260,
  className,
}: {
  title: string;
  description?: string;
  loading?: boolean;
  empty?: boolean;
  series?: SeriesDef[];
  table?: { headers: string[]; rows: React.ReactNode[][] };
  children: React.ReactNode;
  height?: number;
  className?: string;
}) {
  const [asTable, setAsTable] = React.useState(false);
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between gap-2">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {table && !empty && !loading && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={asTable ? "Show chart" : "Show data table"}
            title={asTable ? "Show chart" : "Show data table"}
            onClick={() => setAsTable((v) => !v)}
          >
            {asTable ? <ChartLine /> : <TableIcon />}
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {!loading && !empty && !asTable && <Legend series={series} />}
        {loading ? (
          <Skeleton className="w-full" style={{ height }} />
        ) : empty ? (
          <div style={{ minHeight: height }} className="flex items-center justify-center">
            <EmptyState title="No data for this period" className="py-6" />
          </div>
        ) : asTable && table ? (
          <div className="overflow-auto" style={{ maxHeight: height + 40 }}>
            <Table>
              <TableHeader>
                <TableRow>
                  {table.headers.map((h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.map((r, i) => (
                  <TableRow key={i}>
                    {r.map((c, j) => (
                      <TableCell key={j} className="tabular-nums">
                        {c}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div style={{ height }} className="w-full">
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const CLICK_SERIES: SeriesDef[] = [
  { key: "total", label: "Total clicks", color: "var(--chart-1)" },
  { key: "unique", label: "Unique clicks", color: "var(--chart-2)" },
];
const REPEAT_SERIES: SeriesDef = { key: "repeat", label: "Repeat clicks", color: "var(--chart-3)" };

export function ClicksChart({
  data,
  loading,
  title = "Clicks",
  description = "Last 30 days",
  showRepeat,
  className,
}: {
  data: DailyClicks[] | undefined;
  loading?: boolean;
  title?: string;
  description?: string;
  showRepeat?: boolean;
  className?: string;
}) {
  const series = showRepeat ? [...CLICK_SERIES, REPEAT_SERIES] : CLICK_SERIES;
  const rows = (data ?? []).map((d) => ({
    date: d.date,
    total: Number(d.total ?? 0),
    unique: Number(d.unique ?? 0),
    repeat: Number(d.repeat ?? Math.max(0, (d.total ?? 0) - (d.unique ?? 0))),
  }));
  const empty = !rows.length || rows.every((r) => !r.total);
  return (
    <ChartCard
      title={title}
      description={description}
      loading={loading}
      empty={empty}
      series={series}
      className={className}
      table={{
        headers: ["Date", ...series.map((s) => s.label)],
        rows: rows.map((r) => [
          formatShortDate(r.date),
          ...series.map((s) => formatNumber(r[s.key as "total" | "unique" | "repeat"])),
        ]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickFormatter={(v: number) => formatCompact(v)}
            width={44}
          />
          <Tooltip
            cursor={{ stroke: "var(--chart-axis)", strokeDasharray: "3 3" }}
            content={tooltipRenderer(series, formatNumber, formatShortDate)}
          />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/** Single-series column chart (e.g. signups/day, payouts/day). */
export function ColumnChart<T extends { date: string }>({
  data,
  valueKey,
  label,
  title,
  description,
  money,
  loading,
  className,
}: {
  data: T[] | undefined;
  valueKey: keyof T & string;
  label: string;
  title: string;
  description?: string;
  money?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const rows = (data ?? []).map((d) => ({ date: d.date, value: Number(d[valueKey] ?? 0) }));
  const empty = !rows.length || rows.every((r) => !r.value);
  const fmt = money ? (v: number) => formatINR(v) : (v: number) => formatNumber(v);
  const series: SeriesDef[] = [{ key: "value", label, color: "var(--chart-1)" }];
  return (
    <ChartCard
      title={title}
      description={description}
      loading={loading}
      empty={empty}
      series={series}
      className={className}
      table={{ headers: ["Date", label], rows: rows.map((r) => [formatShortDate(r.date), fmt(r.value)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={money ? 64 : 44}
            tickFormatter={(v: number) => (money ? `₹${formatCompact(v / 100)}` : formatCompact(v))}
          />
          <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} content={tooltipRenderer(series, fmt, formatShortDate)} />
          <Bar dataKey="value" name={label} fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/** Device breakdown as horizontal bars (magnitude comparison reads better than a pie). */
export function DevicesChart({
  devices,
  loading,
  title = "Devices",
  description = "Clicks by device type",
  className,
}: {
  devices: DeviceCount[] | undefined;
  loading?: boolean;
  title?: string;
  description?: string;
  className?: string;
}) {
  const rows = [...(devices ?? [])]
    .map((d) => ({ name: d.deviceType ? humanize(d.deviceType) : "Unknown", count: Number(d.count ?? 0) }))
    .sort((a, b) => b.count - a.count);
  const total = rows.reduce((s, r) => s + r.count, 0);
  const series: SeriesDef[] = [{ key: "count", label: "Clicks", color: "var(--chart-1)" }];
  return (
    <ChartCard
      title={title}
      description={description}
      loading={loading}
      empty={total === 0}
      series={series}
      className={className}
      height={Math.max(160, rows.length * 44)}
      table={{
        headers: ["Device", "Clicks", "Share"],
        rows: rows.map((r) => [r.name, formatNumber(r.count), total ? `${((r.count / total) * 100).toFixed(1)}%` : "0%"]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" horizontal={false} />
          <XAxis
            type="number"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickFormatter={(v: number) => formatCompact(v)}
          />
          <YAxis type="category" dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={false} width={84} />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.6 }}
            content={tooltipRenderer(series, (v) => formatNumber(v), (l) => l)}
          />
          <Bar dataKey="count" name="Clicks" fill="var(--chart-1)" radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

const moneyTick = (v: number) => `₹${formatCompact(v / 100)}`;
const moneyFmt = (v: number) => formatINR(v);

/** Grouped columns per day, money values (e.g. money in vs money out). */
export function MoneyBarsChart<T extends { date: string }>({
  data,
  series,
  title,
  description,
  loading,
  className,
}: {
  data: T[] | undefined;
  series: SeriesDef[];
  title: string;
  description?: string;
  loading?: boolean;
  className?: string;
}) {
  const rows = (data ?? []).map((d) => {
    const r: Record<string, string | number> = { date: d.date };
    for (const s of series) r[s.key] = Number((d as Record<string, unknown>)[s.key] ?? 0);
    return r;
  });
  const empty = !rows.length || rows.every((r) => series.every((s) => !r[s.key]));
  return (
    <ChartCard
      title={title}
      description={description}
      loading={loading}
      empty={empty}
      series={series}
      className={className}
      table={{
        headers: ["Date", ...series.map((s) => s.label)],
        rows: rows.map((r) => [formatShortDate(String(r.date)), ...series.map((s) => moneyFmt(Number(r[s.key])))]),
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} width={64} tickFormatter={moneyTick} />
          <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} content={tooltipRenderer(series, moneyFmt, formatShortDate)} />
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={18} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}

/** One money line over days (e.g. bank balance). Null values leave a gap. */
export function MoneyLineChart<T extends { date: string }>({
  data,
  valueKey,
  label,
  title,
  description,
  loading,
  className,
}: {
  data: T[] | undefined;
  valueKey: keyof T & string;
  label: string;
  title: string;
  description?: string;
  loading?: boolean;
  className?: string;
}) {
  const rows = (data ?? []).map((d) => {
    const v = d[valueKey];
    return { date: d.date, value: v === null || v === undefined ? null : Number(v) };
  });
  const empty = !rows.length || rows.every((r) => r.value === null);
  const series: SeriesDef[] = [{ key: "value", label, color: "var(--chart-1)" }];
  return (
    <ChartCard
      title={title}
      description={description}
      loading={loading}
      empty={empty}
      series={series}
      className={className}
      table={{ headers: ["Date", label], rows: rows.map((r) => [formatShortDate(r.date), r.value === null ? "—" : moneyFmt(r.value)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} width={64} tickFormatter={moneyTick} />
          <Tooltip cursor={{ stroke: "var(--chart-axis)", strokeDasharray: "3 3" }} content={tooltipRenderer(series, moneyFmt, formatShortDate)} />
          <Line
            type="stepAfter"
            dataKey="value"
            name={label}
            stroke="var(--chart-1)"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  );
}
