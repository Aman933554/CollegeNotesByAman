"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  BookOpen,
  Download,
  Eye,
  FolderPlus,
  ListChecks,
  Trash2,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { PdfViewerModal } from "@/components/resources/pdf-viewer-modal";
import { useToast } from "@/components/providers/toast-provider";
import type {
  BookmarkCollection,
  BookmarkItem,
  ResourceItem,
  Subject,
} from "@/types/database";

export default function BookmarksPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newCollection, setNewCollection] = useState("");
  const [creatingCollection, setCreatingCollection] = useState(false);
  const [activeCollection, setActiveCollection] = useState("ALL");
  const [viewerResource, setViewerResource] = useState<ResourceItem | null>(null);

  const { data, isLoading, error } = useQuery<{
    bookmarks: BookmarkItem[];
    subjectBookmarks: Array<{ id: string; subject: Subject }>;
    collections: BookmarkCollection[];
  }>({
    queryKey: ["bookmarks-page"],
    queryFn: async () => {
      const res = await fetch("/api/bookmarks");
      if (!res.ok) throw new Error("Sign in required");
      return res.json();
    },
  });

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCollection.trim();
    if (!trimmed) return;
    setCreatingCollection(true);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setNewCollection("");
        queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
        toast({ title: `Collection "${trimmed}" created!`, variant: "success" });
      } else {
        toast({
          title: "Could not create collection",
          description: json.error || "Please try another name.",
          variant: "error",
        });
      }
    } finally {
      setCreatingCollection(false);
    }
  };

  const handleDeleteCollection = async (id: string, name: string) => {
    const res = await fetch(`/api/collections?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      if (activeCollection === name) setActiveCollection("ALL");
      queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
      toast({ title: `Deleted collection "${name}"`, variant: "info" });
    }
  };

  const handleMoveToCollection = async (
    resourceId: string,
    collectionName: string,
    collectionId?: string | null
  ) => {
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resourceId,
        collectionName,
        collectionId: collectionId || null,
      }),
    });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
      toast({ title: `Moved to "${collectionName}"`, variant: "success" });
    }
  };

  const handleRemoveBookmark = async (resourceId: string) => {
    const res = await fetch(`/api/bookmarks?resourceId=${encodeURIComponent(resourceId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
      toast({ title: "Bookmark removed", variant: "info" });
    }
  };

  const handleRemoveSubjectBookmark = async (subjectId: string) => {
    const res = await fetch(`/api/bookmarks?subjectId=${encodeURIComponent(subjectId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
      toast({ title: "Subject removed from bookmarks", variant: "info" });
    }
  };

  const handleDirectDownload = async (resource: ResourceItem) => {
    const res = await fetch(`/api/resources/${resource.id}/download`, {
      method: "POST",
    });
    const json = await res.json();
    if (res.ok && json.downloadUrl) {
      const a = document.createElement("a");
      a.href = json.downloadUrl;
      a.download = json.fileName || resource.file_name;
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast({ title: `Downloading ${resource.title}`, variant: "success" });
      queryClient.invalidateQueries({ queryKey: ["downloads-history"] });
    } else {
      toast({
        title: "Download unavailable",
        description: json.error || "Please try opening the preview.",
        variant: "error",
      });
    }
  };

  const bookmarks = (data?.bookmarks ?? []).filter(
    (b) =>
      Boolean(b.resource) &&
      (activeCollection === "ALL" ? true : b.collection_name === activeCollection)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Personal Library &amp; Bookmarks
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Organize saved notes, PYQs, and bookmarked subjects into custom collections.
          </p>
        </div>

        <form onSubmit={handleCreateCollection} className="flex gap-2">
          <Input
            value={newCollection}
            onChange={(e) => setNewCollection(e.target.value)}
            placeholder="New collection (e.g. Mid-Sem 5)"
            className="w-56"
          />
          <Button type="submit" size="sm" disabled={creatingCollection}>
            <FolderPlus className="h-4 w-4" />
            {creatingCollection ? "Saving..." : "Create"}
          </Button>
        </form>
      </div>

      {/* Collection Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCollection("ALL")}
          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
            activeCollection === "ALL"
              ? "bg-blue-600 text-white"
              : "bg-slate-200/70 hover:bg-slate-300/70 dark:bg-slate-800 dark:hover:bg-slate-700"
          }`}
        >
          All Saved ({data?.bookmarks.length ?? 0})
        </button>
        {(data?.collections ?? []).map((c) => {
          const count = (data?.bookmarks ?? []).filter(
            (b) => b.collection_name === c.name
          ).length;
          return (
            <div
              key={c.id}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeCollection === c.name
                  ? "bg-blue-600 text-white"
                  : "bg-slate-200/70 hover:bg-slate-300/70 dark:bg-slate-800 dark:hover:bg-slate-700"
              }`}
            >
              <button type="button" onClick={() => setActiveCollection(c.name)}>
                {c.name} ({count})
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCollection(c.id, c.name)}
                title={`Delete collection ${c.name}`}
                className="ml-1 rounded-full p-0.5 opacity-70 hover:bg-black/20 hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>

      {(data?.subjectBookmarks ?? []).length > 0 && (
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">
            Bookmarked Subjects ({data?.subjectBookmarks.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data?.subjectBookmarks.map((sb) => (
              <div
                key={sb.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-blue-500">{sb.subject?.code}</p>
                  <p className="truncate text-sm font-semibold">{sb.subject?.name}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Link href={`/notes?subjectId=${sb.subject?.id}`}>
                    <Button size="sm" variant="outline" title="Browse subject notes">
                      <BookOpen className="h-3.5 w-3.5" /> Notes
                    </Button>
                  </Link>
                  <Link href={`/syllabus?subjectId=${sb.subject?.id}`}>
                    <Button size="sm" variant="ghost" title="View syllabus">
                      <ListChecks className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <button
                    type="button"
                    onClick={() => sb.subject?.id && handleRemoveSubjectBookmark(sb.subject.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    title="Remove subject bookmark"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading library...</Card>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-medium">
            Please sign in to access your saved bookmarks &amp; collections.
          </p>
          <Link href="/login?redirectTo=%2Fbookmarks" className="mt-3 inline-block">
            <Button>Sign In</Button>
          </Link>
        </Card>
      ) : bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={
            activeCollection === "ALL"
              ? "No saved resources yet"
              : `No resources in "${activeCollection}"`
          }
          description={
            activeCollection === "ALL"
              ? "Bookmark notes, PYQs, or Quantum PDFs from the library to build your personal revision pack."
              : "Move any saved bookmark into this collection or bookmark new notes from the library."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/notes">
                <Button>Browse Notes Library</Button>
              </Link>
              <Link href="/pyqs">
                <Button variant="outline">Browse PYQs</Button>
              </Link>
              <Link href="/syllabus">
                <Button variant="ghost">Explore Syllabus</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {bookmarks.map((b) => (
            <Card key={b.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <Badge>{b.resource?.category?.name || "Resource"}</Badge>
                  <button
                    type="button"
                    onClick={() => handleRemoveBookmark(b.resource_id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    title="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => b.resource && setViewerResource(b.resource)}
                  className="mt-3 text-left font-semibold transition hover:text-blue-500"
                >
                  {b.resource?.title}
                </button>
                <p className="mt-1 text-xs text-slate-500">
                  {b.resource?.subject?.code} · {b.resource?.subject?.name}
                </p>
              </div>

              <div className="mt-4 space-y-3 border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-slate-500">Collection:</span>
                  <select
                    value={b.collection_name || "Saved"}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      const col = (data?.collections ?? []).find((c) => c.name === nextName);
                      handleMoveToCollection(b.resource_id, nextName, col?.id);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <option value="Saved">Saved</option>
                    {(data?.collections ?? []).map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => b.resource && setViewerResource(b.resource)}
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => b.resource && handleDirectDownload(b.resource)}
                    title="Download PDF"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PdfViewerModal
        resource={viewerResource}
        open={Boolean(viewerResource)}
        onClose={() => setViewerResource(null)}
        onDownload={handleDirectDownload}
        onSelectResource={(rel) => setViewerResource(rel)}
        onResourceUpdated={() =>
          queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] })
        }
      />
    </div>
  );
}
