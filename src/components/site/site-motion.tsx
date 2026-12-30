"use client";

import * as React from "react";
import { ArrowUp } from "lucide-react";

/**
 * Light scroll effects with no animation library: reveals [data-reveal] blocks when they come into view,
 * moves the hero art a little with the mouse, and shows the back-to-top button.
 */
export function SiteMotion() {
  const [showTop, setShowTop] = React.useState(false);

  React.useEffect(() => {
    const root = document.querySelector<HTMLElement>(".gv");
    if (!root) return;
    root.classList.add("gv-js");
    const items = root.querySelectorAll<HTMLElement>("[data-reveal]");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    items.forEach((el) => io.observe(el));

    const hero = root.querySelector<HTMLElement>("[data-parallax]");
    const fine =
      window.matchMedia("(pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      if (!hero) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        root.style.setProperty(
          "--gv-mx",
          (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3),
        );
        root.style.setProperty(
          "--gv-my",
          (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3),
        );
      });
    };
    if (hero && fine) hero.addEventListener("pointermove", onMove);

    const onScroll = () => setShowTop(window.scrollY > 900);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      hero?.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        })
      }
      className="gv-btn gv-btn-primary fixed bottom-5 right-5 z-40 !size-12 !p-0 transition-all duration-300"
      style={{
        opacity: showTop ? 1 : 0,
        transform: showTop ? "none" : "translateY(16px)",
        pointerEvents: showTop ? "auto" : "none",
      }}
      tabIndex={showTop ? 0 : -1}
    >
      <ArrowUp className="size-5" />
    </button>
  );
}
