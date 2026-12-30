"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TocItem {
  id: string;
  number?: string;
  text: string;
}

/** Contents list. On wide screens it stays in view and marks the section being read. */
export function LegalToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = React.useState(items[0]?.id);

  React.useEffect(() => {
    const onScroll = () => {
      const atEnd =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      let current = items[0]?.id;
      for (const { id } of items) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 140) current = id;
      }
      setActive(atEnd ? items[items.length - 1]?.id : current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  const list = (marked: boolean) => (
    <ol className="grid gap-0.5">
      {items.map((s) => {
        const on = marked && s.id === active;
        return (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={on ? "location" : undefined}
              className={cn(
                "flex gap-2.5 rounded-md px-2.5 py-1.5 text-sm leading-5 transition-colors hover:bg-accent hover:text-foreground",
                on
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground",
              )}
            >
              {s.number && (
                <span
                  className={cn(
                    "w-4 shrink-0 text-right tabular-nums",
                    on && "text-primary",
                  )}
                >
                  {s.number}
                </span>
              )}
              {s.text}
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      <details className="rounded-xl border bg-card lg:hidden print:hidden">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
          On this page
        </summary>
        <nav aria-label="On this page" className="border-t p-2">
          {list(false)}
        </nav>
      </details>
      <nav
        aria-label="Contents"
        className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] self-start overflow-y-auto lg:block print:hidden"
      >
        <p className="mb-2 px-2.5 text-sm font-medium">On this page</p>
        {list(true)}
      </nav>
    </>
  );
}
