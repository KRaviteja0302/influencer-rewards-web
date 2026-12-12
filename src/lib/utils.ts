import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Instagram reel / post URL, e.g. https://www.instagram.com/reel/Cx12_ab/ */
export const REEL_URL_REGEX = /^https?:\/\/(www\.)?instagram\.com\/(reel|reels|p)\/[A-Za-z0-9_-]+\/?(\?.*)?$/i;

/** Instagram profile URL, e.g. https://instagram.com/some.handle */
export const INSTAGRAM_PROFILE_REGEX = /^https?:\/\/(www\.)?instagram\.com\/[A-Za-z0-9._]{1,30}\/?(\?.*)?$/i;

export const INSTAGRAM_HANDLE_REGEX = /^@?[A-Za-z0-9._]{1,30}$/;

export function isValidReelUrl(url: string): boolean {
  return REEL_URL_REGEX.test(url.trim());
}

export function instagramProfileUrl(handle: string): string {
  return `https://www.instagram.com/${handle.replace(/^@/, "")}/`;
}

export function initials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p.charAt(0).toUpperCase()).join("") || "?";
}

export type CsvValue = string | number | boolean | null | undefined;

function csvEscape(v: CsvValue): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers: string[], rows: CsvValue[][]): string {
  return [headers, ...rows].map((r) => r.map(csvEscape).join(",")).join("\r\n");
}

/** Triggers a client-side download of a CSV file (UTF-8 BOM so Excel renders ₹ correctly). */
export function downloadCsv(filename: string, headers: string[], rows: CsvValue[][]): void {
  const blob = new Blob(["﻿" + toCsv(headers, rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function displayName(u: {
  profile?: { fullName?: string | null } | null;
  admin?: { fullName?: string | null } | null;
  influencer?: { displayName?: string | null } | null;
  email?: string | null;
  phone?: string | null;
}): string {
  return (
    u.admin?.fullName ||
    u.influencer?.displayName ||
    u.profile?.fullName ||
    u.email ||
    u.phone ||
    "Unknown"
  );
}
