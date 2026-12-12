"use client";

import * as React from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Copy, Download, ExternalLink, Link as LinkIcon, QrCode, Share2 } from "lucide-react";
import { toast } from "sonner";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/format";
import type { CampaignLink } from "@/lib/types";
import { copyToClipboard } from "@/lib/utils";

export async function shareLink(url: string, title: string): Promise<void> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text: title, url });
      return;
    } catch (e) {
      // User dismissed the share sheet → do nothing; other failures fall back to copy.
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
  }
  const ok = await copyToClipboard(url);
  if (ok) toast.success("Link copied — share it anywhere");
  else toast.error("Couldn't copy the link. Please copy it manually.");
}

function QrDialog({ link, title, onOpenChange }: { link: CampaignLink | null; title: string; onOpenChange: (o: boolean) => void }) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const download = () => {
    const canvas = wrapRef.current?.querySelector("canvas");
    if (!canvas || !link) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `campaign-${link.code}-qr.png`;
    a.click();
  };
  return (
    <Dialog open={!!link} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>QR code</DialogTitle>
          <DialogDescription>Scanning opens the campaign tracking link{link?.label ? ` “${link.label}”` : ""}.</DialogDescription>
        </DialogHeader>
        {link && (
          <div ref={wrapRef} className="flex flex-col items-center gap-3">
            <div className="rounded-xl bg-white p-4">
              <QRCodeCanvas value={link.url} size={220} marginSize={1} level="M" title={title} />
            </div>
            <p className="break-all text-center text-xs text-muted-foreground">{link.url}</p>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => link && void copyToClipboard(link.url).then((ok) => (ok ? toast.success("Link copied") : toast.error("Copy failed")))}>
            <Copy /> Copy link
          </Button>
          <Button onClick={download}>
            <Download /> Download PNG
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function LinksTable({
  links,
  title = "Campaign",
  loading,
  error,
  onRetry,
  toolbar,
}: {
  links: CampaignLink[] | undefined;
  title?: string;
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  toolbar?: React.ReactNode;
}) {
  const [qrLink, setQrLink] = React.useState<CampaignLink | null>(null);

  const columns: Column<CampaignLink>[] = [
    {
      key: "label",
      header: "Link",
      cell: (l) => (
        <div className="min-w-0 space-y-0.5">
          <p className="flex items-center gap-2 font-medium">
            <LinkIcon className="size-3.5 text-muted-foreground" />
            {l.label || "Untitled link"}
            {!l.isActive && <Badge variant="outline">Inactive</Badge>}
          </p>
          <a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-72 items-center gap-1 truncate text-xs text-primary hover:underline">
            {l.url} <ExternalLink className="size-3 shrink-0" />
          </a>
        </div>
      ),
    },
    { key: "code", header: "Code", cell: (l) => <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{l.code}</code> },
    { key: "created", header: "Created", cell: (l) => <span className="whitespace-nowrap">{formatDateTime(l.createdAt)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      cell: (l) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Copy link"
            title="Copy link"
            onClick={async () => ((await copyToClipboard(l.url)) ? toast.success("Link copied") : toast.error("Copy failed"))}
          >
            <Copy />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Share link" title="Share" onClick={() => shareLink(l.url, title)}>
            <Share2 />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Show QR code" title="QR code" onClick={() => setQrLink(l)}>
            <QrCode />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={links}
        rowKey={(l) => l.id}
        loading={loading}
        error={error}
        onRetry={onRetry}
        emptyTitle="No tracking links yet"
        emptyDescription="Tracking links let you measure clicks from each place you share the campaign."
        emptyIcon={LinkIcon}
        toolbar={toolbar}
      />
      <QrDialog link={qrLink} title={title} onOpenChange={(o) => !o && setQrLink(null)} />
    </>
  );
}
