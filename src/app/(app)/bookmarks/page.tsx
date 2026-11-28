"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Download, FolderPlus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/providers/toast-provider";
import type { BookmarkCollection, BookmarkItem, Subject } from "@/types/database";

export default function BookmarksPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newCollection, setNewCollection] = useState("");
  const [activeCollection, setActiveCollection] = useState("ALL");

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
    if (!newCollection.trim()) return;
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCollection.trim() }),
    });
    if (res.ok) {
      setNewCollection("");
      queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
      toast({ title: "Collection created!", variant: "success" });
    }
  };

  const handleRemoveBookmark = async (resourceId: string) => {
    const res = await fetch(`/api/bookmarks?resourceId=${resourceId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ["bookmarks-page"] });
      toast({ title: "Bookmark removed", variant: "info" });
    }
  };

  const bookmarks = (data?.bookmarks ?? []).filter((b) =>
    activeCollection === "ALL" ? true : b.collection_name === activeCollection
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Personal Library & Bookmarks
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
          <Button type="submit" size="sm">
            <FolderPlus className="h-4 w-4" /> Create
          </Button>
        </form>
      </div>

      {/* Collection Filters */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCollection("ALL")}
          className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
            activeCollection === "ALL"
              ? "bg-blue-600 text-white"
              : "bg-slate-200/70 dark:bg-slate-800"
          }`}
        >
          All Saved ({data?.bookmarks.length ?? 0})
        </button>
        {(data?.collections ?? []).map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCollection(c.name)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              activeCollection === c.name
                ? "bg-blue-600 text-white"
                : "bg-slate-200/70 dark:bg-slate-800"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      {(data?.subjectBookmarks ?? []).length > 0 && (
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">Bookmarked Subjects ({data?.subjectBookmarks.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data?.subjectBookmarks.map((sb) => (
              <div
                key={sb.id}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-blue-500">{sb.subject?.code}</p>
                  <p className="truncate text-sm font-semibold">{sb.subject?.name}</p>
                </div>
                <Link href={`/notes?subjectId=${sb.subject?.id}`}>
                  <Button size="sm" variant="outline">Notes</Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      )}

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading library...</Card>
      ) : error ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-medium">Please sign in to access your saved bookmarks &amp; collections.</p>
          <Link href="/login?redirectTo=%2Fbookmarks" className="mt-3 inline-block">
            <Button>Sign In</Button>
          </Link>
        </Card>
      ) : bookmarks.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved resources yet"
          description="Bookmark notes and PYQs from the library to build your personal revision pack."
          action={
            <Link href="/notes">
              <Button>Browse Notes Library</Button>
            </Link>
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
                    onClick={() => handleRemoveBookmark(b.resource_id)}
                    className="rounded-lg p-1 text-slate-400 hover:text-rose-500"
                    title="Remove bookmark"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <h3 className="mt-3 font-semibold">{b.resource?.title}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {b.resource?.subject?.code} · {b.resource?.subject?.name}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-slate-800">
                <Badge variant="violet">{b.collection_name}</Badge>
                <Link href={`/resources/${b.resource_id}`}>
                  <Button size="sm" variant="outline">
                    <Download className="h-3.5 w-3.5" /> Open
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
