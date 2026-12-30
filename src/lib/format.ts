import type { Paise } from "./types";

export const IST_TIMEZONE = "Asia/Kolkata";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN");

const compactFormatter = new Intl.NumberFormat("en-IN", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const shortDateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: IST_TIMEZONE,
  day: "2-digit",
  month: "short",
});

const isoDayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: IST_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Coerces a paise value (number, numeric string, null) into a safe integer. */
export function toPaise(value: Paise | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

/** `12345678` paise → `₹1,23,456.78` (Indian digit grouping). */
export function formatINR(
  paise: Paise | null | undefined,
  opts: { whole?: boolean } = {},
): string {
  const p = toPaise(paise);
  if (opts.whole) return inrWholeFormatter.format(Math.round(p / 100));
  return inrFormatter.format(p / 100);
}

/**
 * Parses a rupee amount typed by a human ("1,250.5", "₹ 99", "100") into integer paise
 * without floating-point drift. Returns `null` for invalid input or more than 2 decimals.
 */
export function rupeesToPaise(
  input: string | number | null | undefined,
): number | null {
  if (input === null || input === undefined) return null;
  const raw = String(input)
    .replace(/[₹,\s]/g, "")
    .trim();
  if (raw === "") return null;
  const match =
    /^(-)?(\d+)(?:\.(\d{1,2}))?$/.exec(raw) ?? /^(-)?()\.(\d{1,2})$/.exec(raw);
  if (!match) return null;
  const [, sign, whole, frac = ""] = match;
  const wholePaise = Number(whole || "0") * 100;
  const fracPaise = Number(frac.padEnd(2, "0") || "0");
  const total = wholePaise + fracPaise;
  if (!Number.isSafeInteger(total)) return null;
  return sign ? -total : total;
}

/** Integer paise → editable rupee string (`15050` → `"150.50"`, `15000` → `"150"`). */
export function paiseToRupeesInput(paise: Paise | null | undefined): string {
  const p = toPaise(paise);
  const sign = p < 0 ? "-" : "";
  const abs = Math.abs(p);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  return rem === 0
    ? `${sign}${rupees}`
    : `${sign}${rupees}.${String(rem).padStart(2, "0")}`;
}

export function formatNumber(n: number | null | undefined): string {
  return numberFormatter.format(n ?? 0);
}

export function formatCompact(n: number | null | undefined): string {
  return compactFormatter.format(n ?? 0);
}

export function formatPercent(
  n: number | null | undefined,
  digits = 1,
): string {
  const v = Number.isFinite(n ?? NaN) ? (n as number) : 0;
  return `${v.toFixed(digits)}%`;
}

function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** `11 Dec 2026` in IST. */
export function formatDate(
  value: string | Date | null | undefined,
  fallback = "—",
): string {
  const d = parseDate(value);
  return d ? dateFormatter.format(d) : fallback;
}

/** `11 Dec 2026, 3:45 pm` in IST. */
export function formatDateTime(
  value: string | Date | null | undefined,
  fallback = "—",
): string {
  const d = parseDate(value);
  return d ? dateTimeFormatter.format(d) : fallback;
}

/** Chart-axis label (`11 Dec`). Accepts `YYYY-MM-DD` day buckets or ISO timestamps. */
export function formatShortDate(value: string | null | undefined): string {
  if (!value) return "";
  // A bare day bucket is already an IST/calendar day — render it as-is (noon UTC avoids TZ edge).
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00Z`)
    : parseDate(value);
  if (!d) return value;
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Intl.DateTimeFormat("en-IN", {
        timeZone: "UTC",
        day: "2-digit",
        month: "short",
      }).format(d)
    : shortDateFormatter.format(d);
}

/** ISO timestamp → `YYYY-MM-DD` calendar day in IST (for `<input type="date">`). */
export function toISTDateInput(
  value: string | Date | null | undefined,
): string {
  const d = parseDate(value);
  return d ? isoDayFormatter.format(d) : "";
}

/** `YYYY-MM-DD` (IST calendar day) → ISO UTC instant at the start or end of that day. */
export function istDayToISO(
  day: string,
  edge: "start" | "end" = "start",
): string {
  const time = edge === "start" ? "00:00:00.000" : "23:59:59.999";
  return new Date(`${day}T${time}+05:30`).toISOString();
}

/** Today in IST shifted by `offsetDays`, as `YYYY-MM-DD`. */
export function istDayOffset(
  offsetDays: number,
  now: Date = new Date(),
): string {
  return toISTDateInput(new Date(now.getTime() + offsetDays * 86_400_000));
}

export function formatRelative(
  value: string | Date | null | undefined,
  now: Date = new Date(),
): string {
  const d = parseDate(value);
  if (!d) return "—";
  const diffSec = Math.round((d.getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86_400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86_400 * 30) return rtf.format(Math.round(diffSec / 86_400), "day");
  return formatDate(d);
}

/** `SOME_ENUM_VALUE` → `Some enum value`. */
export function humanize(value: string | null | undefined): string {
  if (!value) return "—";
  const s = value.replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatBytes(bytes: number | null | undefined): string {
  const b = bytes ?? 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}
