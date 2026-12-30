"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_NAV } from "@/lib/site-info";
import { LogoMark } from "./site-icons";

export function SiteHeader() {
  // On other pages (Terms, Privacy) the menu goes back to the home page: /#services.
  const base = usePathname() === "/" ? "" : "/";
  const [scrolled, setScrolled] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-50 transition-shadow duration-300 ${scrolled || open ? "shadow-[0_8px_30px_-18px_rgb(60_20_120/0.45)]" : ""}`}
      style={{
        background: "rgb(255 255 255 / 0.78)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
        <a
          href={base ? "/" : "#home"}
          className="flex items-center gap-2.5"
          onClick={() => setOpen(false)}
        >
          <LogoMark className="size-10" />
          <span className="gv-display text-lg font-extrabold leading-none">
            Go<span className="gv-grad-text">Viral</span>
            <span className="block text-[10px] font-semibold tracking-[0.2em] text-[var(--gv-text-2)]">
              PVT LTD
            </span>
          </span>
        </a>

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {SITE_NAV.map((n) => (
            <a
              key={n.href}
              href={base + n.href}
              className="gv-link text-[15px] font-medium text-[var(--gv-text)] hover:text-[var(--gv-purple)]"
            >
              {n.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href="/login" className="gv-btn gv-btn-ghost !px-5 !py-2.5">
            Login
          </Link>
          <a
            href={`${base}#contact`}
            className="gv-btn gv-btn-primary !px-5 !py-2.5"
          >
            Get Started
          </a>
        </div>

        <button
          type="button"
          className="relative grid size-11 place-items-center rounded-full bg-[var(--gv-lavender)] lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="gv-mobile-nav"
          onClick={() => setOpen((o) => !o)}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="absolute h-0.5 w-5 rounded bg-[var(--gv-deep)] transition-all duration-300"
              style={{
                transform: open
                  ? i === 1
                    ? "scaleX(0)"
                    : `rotate(${i === 0 ? 45 : -45}deg)`
                  : `translateY(${(i - 1) * 6}px)`,
                opacity: open && i === 1 ? 0 : 1,
              }}
            />
          ))}
        </button>
      </div>

      <div
        id="gv-mobile-nav"
        className="grid overflow-hidden transition-[grid-template-rows] duration-300 ease-out lg:hidden"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
        inert={!open}
      >
        <nav aria-label="Mobile" className="min-h-0">
          <div className="flex flex-col gap-1 px-5 pb-5">
            {SITE_NAV.map((n, i) => (
              <a
                key={n.href}
                href={base + n.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium transition-all duration-300 hover:bg-[var(--gv-lavender)]"
                style={{
                  transitionDelay: open ? `${i * 40}ms` : "0ms",
                  opacity: open ? 1 : 0,
                  transform: open ? "none" : "translateY(-6px)",
                }}
              >
                {n.label}
              </a>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-3">
              <Link href="/login" className="gv-btn gv-btn-ghost">
                Login
              </Link>
              <a
                href={`${base}#contact`}
                className="gv-btn gv-btn-primary"
                onClick={() => setOpen(false)}
              >
                Get Started
              </a>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}
