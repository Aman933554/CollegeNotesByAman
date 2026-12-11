"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Eye, Search, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PdfViewerModal } from "@/components/resources/pdf-viewer-modal";
import { useToast } from "@/components/providers/toast-provider";
import { formatBytes, formatRelativeTime } from "@/lib/utils";
import type { ResourceItem } from "@/types/database";

export default function DownloadsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [viewerResource, setViewerResource] = useState<ResourceItem | null>(null);

  const { data, isLoading, error } = useQuery<{
    downloads: Array<{
      id: string;
      downloaded_at: string;
      count?: number;
      resource: ResourceItem;
    }>;
  }>({
    queryKey: ["downloads-history"],
    queryFn: async () => {
      const res = await fetch("/api/downloads");
      if (!res.ok) throw new Error("Sign in required");
      return res.json();
    },
  });

  const handleRedownload = async (resource: ResourceItem) => {
    setDownloadingId(resource.id);
    try {
      const res = await fetch(`/api/resources/${resource.id}/download`, { method: "POST" });
      const json = await res.json();
      if (!res.ok || !json.downloadUrl) {
        toast({ title: "Download unavailable", description: json.error, variant: "error" });
        return;
      }
      const link = document.createElement("a");
      link.href = json.downloadUrl;
      link.download = json.fileName || resource.file_name;
      link.target = "_blank";
      link.rel = "noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast({ title: `Downloading ${resource.file_name}`, variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["downloads-history"] });
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRemoveEntry = async (resourceId: string) => {
    const res = await fetch(`/api/downloads?resourceId=${encodeURIComponent(resourceId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["downloads-history"] });
      toast({ title: "Removed from download history", variant: "info" });
    }
  };

  const handleClearAll = async () => {
    const res = await fetch("/api/downloads?all=true", { method: "DELETE" });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["downloads-history"] });
      toast({ title: "Download history cleared", variant: "info" });
    }
  };

  const downloads = useMemo(() => {
    const list = (data?.downloads ?? []).filter((d) => Boolean(d.resource));
    const q = searchText.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (d) =>
        (d.resource?.title || "").toLowerCase().includes(q) ||
        (d.resource?.subject?.code || "").toLowerCase().includes(q) ||
        (d.resource?.subject?.name || "").toLowerCase().includes(q)
    );
  }, [data?.downloads, searchText]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Download History</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every study resource you have downloaded across notes, PYQs, and Quantum PDFs.
          </p>
        </div>
        {(data?.downloads?.length ?? 0) > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Filter downloads..."
                className="h-9 w-48 pl-8 text-xs"
              />
            </div>
            <Button size="sm" variant="outline" onClick={handleClearAll}>
              <Trash2 className="h-3.5 w-3.5" /> Clear History
            </Button>
          </div>
        )}
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading history...</Card>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-medium">Please sign in to view your download history.</p>
          <Link href="/login?redirectTo=%2Fdownloads" className="mt-3 inline-block">
            <Button>Sign In</Button>
          </Link>
        </Card>
      ) : downloads.length === 0 ? (
        <EmptyState
          icon={Download}
          title={searchText ? "No matching downloads" : "No downloads recorded yet"}
          description="Downloaded notes and PYQs will be logged here for quick re-access."
          action={
            <Link href="/notes">
              <Button>Explore Notes</Button>
            </Link>
          }
        />
      ) : (
        <Card className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {downloads.map((d) => (
            <div
              key={d.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={() => d.resource && setViewerResource(d.resource)}
                  className="text-left font-semibold transition hover:text-blue-500"
                >
                  {d.resource?.title}
                </button>
                <p className="text-xs text-slate-500">
                  {d.resource?.subject?.code} · {formatBytes(d.resource?.file_size_bytes || 0)} ·{" "}
                  {formatRelativeTime(d.downloaded_at)}
                  {(d.count ?? 1) > 1 ? ` · Downloaded ${d.count}×` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{d.resource?.category?.name || d.resource?.resource_type}</Badge>
                {d.resource?.id && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setViewerResource(d.resource)}
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </Button>
                    <Button
                      size="sm"
                      disabled={downloadingId === d.resource.id}
                      onClick={() => handleRedownload(d.resource)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      {downloadingId === d.resource.id ? "Starting..." : "Download"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleRemoveEntry(d.resource.id)}
                      title="Remove from history"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      <PdfViewerModal
        resource={viewerResource}
        open={Boolean(viewerResource)}
        onClose={() => setViewerResource(null)}
        onDownload={handleRedownload}
        onSelectResource={(rel) => setViewerResource(rel)}
        onResourceUpdated={() =>
          queryClient.invalidateQueries({ queryKey: ["downloads-history"] })
        }
      />
    </div>
  );
}
