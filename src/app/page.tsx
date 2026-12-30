import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Poppins } from "next/font/google";
import { SiteHeader } from "@/components/site/site-header";
import { SiteMotion } from "@/components/site/site-motion";
import {
  About,
  Campaigns,
  Contact,
  Faq,
  Footer,
  Hero,
  HowItWorks,
  Services,
  WhyUs,
} from "@/components/site/sections";
import {
  getSiteContent,
  getSiteFaq,
  getSiteYear,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";
import "./site.css";

const heading = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["normal", "italic"],
  variable: "--font-gv-head",
  display: "swap",
});
const body = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-gv-body",
  display: "swap",
});

const TITLE = `${SITE_NAME} | Digital Marketing & Social Media Solutions`;
const DESCRIPTION =
  "Grow your brand with GoViral PVT LTD. Discover creative Instagram marketing, YouTube promotion, Facebook marketing and online reputation management solutions.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

/** The public company website. The panels stay at /login, /admin and /influencer. */
export default async function HomePage() {
  const [site, faq, year] = await Promise.all([
    getSiteContent(),
    getSiteFaq(),
    getSiteYear(),
  ]);
  return (
    <div className={`gv ${heading.variable} ${body.variable} min-h-dvh`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Hero site={site} />
        <Services />
        <HowItWorks />
        <Campaigns />
        <WhyUs />
        <About site={site} />
        <Faq items={faq} />
        <Contact site={site} />
      </main>
      <Footer site={site} hasFaq={faq.length > 0} year={year} />
      <SiteMotion />
    </div>
  );
}
