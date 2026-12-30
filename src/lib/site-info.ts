/** Shared by the website server code and browser code. */
/** What the public website shows that the admin can change (GET /website). Empty = not shown. */
export interface SiteContent {
  businessName: string;
  address: string;
  email: string;
  hours: string;
  phone: string;
  whatsapp: string;
  instagramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  refundUrl: string;
  appUrl: string;
  heroImageUrl: string;
  aboutImageUrl: string;
}

export interface SiteFaq {
  question: string;
  answer: string;
}

export const SITE_NAME = "GoViral PVT LTD";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://go-viral.co.in"
).replace(/\/+$/, "");

export const EMPTY_SITE: SiteContent = {
  businessName: "",
  address: "",
  email: "",
  hours: "",
  phone: "",
  whatsapp: "",
  instagramUrl: "",
  youtubeUrl: "",
  facebookUrl: "",
  refundUrl: "",
  appUrl: "",
  heroImageUrl: "",
  aboutImageUrl: "",
};

/** The services a visitor can pick in the Contact form (same list as the server). */
export const SITE_SERVICES = [
  "Instagram Marketing",
  "YouTube Promotion",
  "Google Reviews",
  "Facebook Marketing",
  "Video Promotion",
  "Other",
] as const;

/** Links in the website menu and footer. */
export const SITE_NAV = [
  { href: "#home", label: "Home" },
  { href: "#services", label: "Services" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#about", label: "About Us" },
  { href: "#contact", label: "Contact" },
];
