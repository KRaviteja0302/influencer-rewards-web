import type { WebsiteContent } from "@/lib/types";

/** Same list as the server and the Contact form. */
const SERVICES = [
  "Instagram Marketing",
  "YouTube Promotion",
  "Google Reviews",
  "Facebook Marketing",
  "Video Promotion",
  "Other",
];

export type EnquiryValues = {
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  message: string;
  website: string;
};

/** Contact form on the public website. Same rules as the server. */
export function validateEnquiry(
  v: EnquiryValues,
): Partial<Record<keyof EnquiryValues, string>> {
  const e: Partial<Record<keyof EnquiryValues, string>> = {};
  if (v.name.trim().length < 2) e.name = "Enter your name";
  if (!/^\S+@\S+\.\S{2,}$/.test(v.email.trim()))
    e.email = "Enter a valid email";
  if (!/^\+?[0-9 -]{10,16}$/.test(v.phone.trim()))
    e.phone = "Enter a valid phone number";
  if (!SERVICES.includes(v.service)) e.service = "Choose a service";
  if (v.message.trim().length < 10) e.message = "Write at least 10 letters";
  return e;
}

const PHONE = /^\+?[0-9 ]{10,16}$/;
const LINK = /^https:\/\/[^\s]+\.[^\s]+$/;

/** Website settings in the admin panel. Empty boxes are fine (hidden on the site). */
export function checkWebsite(
  v: WebsiteContent,
): Partial<Record<keyof WebsiteContent, string>> {
  const e: Partial<Record<keyof WebsiteContent, string>> = {};
  for (const k of ["phone", "whatsapp"] as const)
    if (v[k].trim() && !PHONE.test(v[k].trim()))
      e[k] = "Enter a phone number like +91 98765 43210";
  for (const k of [
    "instagramUrl",
    "youtubeUrl",
    "facebookUrl",
    "refundUrl",
    "appUrl",
  ] as const) {
    if (v[k].trim() && !LINK.test(v[k].trim()))
      e[k] = "Enter a full link starting with https://";
  }
  return e;
}
