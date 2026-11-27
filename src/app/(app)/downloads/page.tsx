"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatBytes, formatRelativeTime } from "@/lib/utils";
import type { ResourceItem } from "@/types/database";

export default function DownloadsPage() {
  const { data, isLoading } = useQuery<{
    downloads: Array<{ id: string; downloaded_at: string; resource: ResourceItem }>;
  }>({
    queryKey: ["downloads-history"],
    queryFn: async () => {
      const res = await fetch("/api/downloads");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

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
                <Link href={`/notes?q=${encodeURIComponent(d.resource?.title || "")}`}>
                  <Button size="sm" variant="outline">View</Button>
                </Link>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
