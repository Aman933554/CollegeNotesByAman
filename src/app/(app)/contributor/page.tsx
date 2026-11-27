"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Trash2, UploadCloud } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { UploadResourceModal } from "@/components/resources/upload-resource-modal";
import { useToast } from "@/components/providers/toast-provider";
import { formatBytes, formatDate } from "@/lib/utils";
import type { ResourceItem } from "@/types/database";

export default function ContributorPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const { data, isLoading } = useQuery<{
    role: string;
    uploads: ResourceItem[];
  }>({
    queryKey: ["contributor-studio"],
    queryFn: async () => {
      const res = await fetch("/api/contributor");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const uploads = data?.uploads ?? [];
  const approvedCount = uploads.filter((u) => u.status === "approved").length;
  const pendingCount = uploads.filter((u) => u.status === "pending").length;
  const totalDownloads = uploads.reduce((acc, u) => acc + (u.download_count || 0), 0);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch(`/api/resources/${editing.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: editTitle, description: editDesc }),
    });
    if (res.ok) {
      toast({ title: "Pending upload updated!", variant: "success" });
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["contributor-studio"] });
    } else {
      const json = await res.json();
      toast({ title: "Update failed", description: json.error, variant: "error" });
    }
  };

  const handleDeletePending = async (id: string) => {
    const res = await fetch(`/api/resources/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Pending upload deleted", variant: "info" });
      queryClient.invalidateQueries({ queryKey: ["contributor-studio"] });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Contributor Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload Notes, PYQs, Assignments & Practicals and track admin approval status.
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <Plus className="h-4 w-4" /> Upload New Resource
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Published Uploads</p>
          <p className="mt-1 text-2xl font-bold text-emerald-500">{approvedCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Pending Review</p>
          <p className="mt-1 text-2xl font-bold text-amber-400">{pendingCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Total Student Downloads</p>
          <p className="mt-1 text-2xl font-bold text-blue-500">{totalDownloads}</p>
        </Card>
      </div>

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading your uploads...</Card>
      ) : uploads.length === 0 ? (
        <EmptyState
          icon={UploadCloud}
          title="No uploads yet"
          description="Submit your first subject notes, PYQ paper, or solved assignment to help thousands of B.Tech students."
          action={
            <Button onClick={() => setUploadOpen(true)}>Upload Resource</Button>
          }
        />
      ) : (
        <Card className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {uploads.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      item.status === "approved"
                        ? "success"
                        : item.status === "rejected"
                        ? "danger"
                        : "warning"
                    }
                  >
                    {item.status}
                  </Badge>
                  <Badge variant="neutral">{item.category?.name || item.resource_type}</Badge>
                  <span className="text-xs text-slate-500">
                    {item.subject?.code} · {formatBytes(item.file_size_bytes)} ·{" "}
                    {formatDate(item.created_at)}
                  </span>
                </div>
                <p className="mt-1.5 font-semibold">{item.title}</p>
                {item.rejection_reason && (
                  <p className="mt-1 text-xs text-rose-400">
                    Admin note: {item.rejection_reason}
                  </p>
                )}
              </div>

              {item.status === "pending" && (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(item);
                      setEditTitle(item.title);
                      setEditDesc(item.description || "");
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeletePending(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )}
            </div>
          ))}
        </Card>
      )}

      <UploadResourceModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => queryClient.invalidateQueries({ queryKey: ["contributor-studio"] })}
      />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Pending Upload"
      >
        <form onSubmit={handleSaveEdit} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Title</label>
            <Input
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Description</label>
            <Textarea
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
