"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Download, Eye } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/providers/toast-provider";
import { formatBytes, formatRelativeTime } from "@/lib/utils";
import type { ResourceItem } from "@/types/database";

export default function DownloadsPage() {
  const { toast } = useToast();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<{
    downloads: Array<{ id: string; downloaded_at: string; resource: ResourceItem }>;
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
    } finally {
      setDownloadingId(null);
    }
  };

  const downloads = data?.downloads ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Download History</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Every study resource you have downloaded across notes, PYQs, and lab manuals.
        </p>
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
          title="No downloads recorded yet"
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
              <div>
                <p className="font-semibold">{d.resource?.title}</p>
                <p className="text-xs text-slate-500">
                  {d.resource?.subject?.code} · {formatBytes(d.resource?.file_size_bytes || 0)} ·{" "}
                  {formatRelativeTime(d.downloaded_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge>{d.resource?.category?.name || d.resource?.resource_type}</Badge>
                {d.resource?.id && (
                  <>
                    <Link href={`/resources/${d.resource.id}`}>
                      <Button size="sm" variant="outline">
                        <Eye className="h-3.5 w-3.5" /> View
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      disabled={downloadingId === d.resource.id}
                      onClick={() => handleRedownload(d.resource)}
                    >
                      <Download className="h-3.5 w-3.5" /> Download
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
