"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, BookOpen, Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers/toast-provider";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { PdfViewerModal } from "./pdf-viewer-modal";
import { AuthDownloadModal } from "./auth-download-modal";
import type { ResourceItem } from "@/types/database";

export function SharedResourceActions({ resource }: { resource: ResourceItem }) {
  const { toast } = useToast();
  const { authenticated } = useAuthProfile();
  const [viewerOpen, setViewerOpen] = useState(false);
  const [authDownloadTitle, setAuthDownloadTitle] = useState<string | null>(null);
  const [activeResource, setActiveResource] = useState<ResourceItem>(resource);
  const [savingBookmark, setSavingBookmark] = useState(false);

  const handleDownload = async (target: ResourceItem) => {
    if (!authenticated) {
      setAuthDownloadTitle(target.title);
      return;
    }

    const res = await fetch(`/api/resources/${target.id}/download`, { method: "POST" });
    const json = await res.json();
    if (res.status === 401 || json.requiresAuth) {
      setAuthDownloadTitle(target.title);
      return;
    }
    if (!res.ok || !json.downloadUrl) {
      toast({
        title: "Download unavailable",
        description: json.error || "Could not generate download link.",
        variant: "error",
      });
      return;
    }

    const link = document.createElement("a");
    link.href = json.downloadUrl;
    link.download = json.fileName || target.file_name;
    link.target = "_blank";
    link.rel = "noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();

    toast({ title: `Downloading ${target.file_name}`, variant: "success" });
  };

  const handleBookmark = async () => {
    if (!authenticated) {
      setAuthDownloadTitle(activeResource.title);
      return;
    }
    setSavingBookmark(true);
    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId: activeResource.id }),
      });
      if (res.ok) {
        toast({ title: "Saved to Bookmarks!", variant: "success" });
      }
    } finally {
      setSavingBookmark(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button onClick={() => setViewerOpen(true)}>
          <Eye className="h-4 w-4" /> Preview PDF
        </Button>
        <Button variant="secondary" onClick={() => handleDownload(activeResource)}>
          <Download className="h-4 w-4" /> Download PDF
        </Button>
        <Button variant="outline" disabled={savingBookmark} onClick={handleBookmark}>
          <Bookmark className="h-4 w-4" /> Save Bookmark
        </Button>
        <Link href={`/ai-assistant?topic=${encodeURIComponent(activeResource.title)}`}>
          <Button variant="outline">
            <BookOpen className="h-4 w-4" /> Ask AI Tutor
          </Button>
        </Link>
      </div>

      <PdfViewerModal
        resource={activeResource}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
        onDownload={handleDownload}
        onSelectResource={(rel) => setActiveResource(rel)}
        onRequireAuth={(title) => setAuthDownloadTitle(title)}
      />

      <AuthDownloadModal
        open={Boolean(authDownloadTitle)}
        onClose={() => setAuthDownloadTitle(null)}
        resourceTitle={authDownloadTitle}
      />
    </>
  );
}
