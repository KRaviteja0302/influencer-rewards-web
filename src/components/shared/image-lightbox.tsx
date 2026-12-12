"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, ExternalLink, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatBytes } from "@/lib/format";
import type { EvidenceFile } from "@/lib/types";

/** Thumbnail strip + full-screen viewer with keyboard navigation. */
export function EvidenceGallery({ files, title = "Evidence" }: { files: EvidenceFile[]; title?: string }) {
  const [index, setIndex] = React.useState<number | null>(null);
  const open = index !== null;
  const current = index !== null ? files[index] : null;

  const go = React.useCallback(
    (delta: number) => setIndex((i) => (i === null ? i : (i + delta + files.length) % files.length)),
    [files.length],
  );

  if (!files.length) return <p className="text-sm text-muted-foreground">No evidence files were attached.</p>;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {files.map((f, i) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setIndex(i)}
            className="group relative size-20 overflow-hidden rounded-lg border bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Open evidence ${i + 1} of ${files.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- evidence served from API storage */}
            <img src={f.url} alt="" className="size-full object-cover transition-transform group-hover:scale-105" loading="lazy" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100">
              <ZoomIn className="size-5" />
            </span>
          </button>
        ))}
      </div>
      <Dialog open={open} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent
          className="max-w-4xl gap-3 bg-popover p-4"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
          }}
        >
          <DialogTitle className="text-base">
            {title} {index !== null && `(${index + 1}/${files.length})`}
          </DialogTitle>
          <DialogDescription className="sr-only">Use the arrow keys to move between images.</DialogDescription>
          {current && (
            <div className="relative flex min-h-[50vh] items-center justify-center overflow-hidden rounded-lg bg-black/90">
              {/* eslint-disable-next-line @next/next/no-img-element -- evidence served from API storage */}
              <img src={current.url} alt={`Evidence ${index! + 1}`} className="max-h-[70vh] w-auto object-contain" />
              {files.length > 1 && (
                <>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full opacity-90"
                    onClick={() => go(-1)}
                    aria-label="Previous image"
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full opacity-90"
                    onClick={() => go(1)}
                    aria-label="Next image"
                  >
                    <ChevronRight />
                  </Button>
                </>
              )}
            </div>
          )}
          {current && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {current.mimeType} · {formatBytes(current.sizeBytes)}
              </span>
              <a href={current.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                Open original <ExternalLink className="size-3" />
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
