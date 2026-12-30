import { getSiteContent, getSiteFaq, getSiteYear } from "@/lib/site";
import "@/app/site.css";
import { Footer } from "./sections";
import { SiteHeader } from "./site-header";
import { siteFontClass } from "./site-fonts";

/** The website header for other pages (Terms, Privacy, Delete account). Its menu links go back to the home page. */
export function SiteTopBar() {
  return (
    <div className={`gv ${siteFontClass} sticky top-0 z-50 print:hidden`}>
      <SiteHeader />
    </div>
  );
}

/** The website footer for other pages. */
export async function SiteBottomBar() {
  const [site, faq, year] = await Promise.all([
    getSiteContent(),
    getSiteFaq(),
    getSiteYear(),
  ]);
  return (
    <div className={`gv ${siteFontClass} print:hidden`}>
      <Footer site={site} hasFaq={faq.length > 0} year={year} base="/" />
    </div>
  );
}
