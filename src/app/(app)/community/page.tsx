"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Flag,
  Heart,
  MessageSquare,
  Plus,
  Search,
  Send,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { EmptyState } from "@/components/ui/empty-state";
import { SupabaseSetupBanner } from "@/components/setup/supabase-setup-banner";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { useToast } from "@/components/providers/toast-provider";
import { formatRelativeTime } from "@/lib/utils";
import type { CommunityComment, CommunityGroup, CommunityPost } from "@/types/database";

export default function CommunityPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { authenticated } = useAuthProfile();
  const { data: catalog } = useAcademicCatalog();

  const [groupId, setGroupId] = useState("");
  const [postType, setPostType] = useState("");
  const [search, setSearch] = useState("");

  const [composeOpen, setComposeOpen] = useState(false);
  const [newPost, setNewPost] = useState({
    title: "",
    content: "",
    post_type: "question",
    group_id: "",
    subject_id: "",
  });
  const [posting, setPosting] = useState(false);

  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");

  const { data, isLoading } = useQuery<{
    configured: boolean;
    groups: CommunityGroup[];
    posts: CommunityPost[];
  }>({
    queryKey: ["community", groupId, postType, search],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (groupId) p.set("groupId", groupId);
      if (postType) p.set("postType", postType);
      if (search.trim()) p.set("q", search.trim());
      return fetch(`/api/community?${p.toString()}`).then((r) => r.json());
    },
  });

  const { data: postDetail, refetch: refetchDetail } = useQuery<{
    post: CommunityPost;
    comments: CommunityComment[];
    userLikes: Array<{ post_id: string | null; comment_id: string | null }>;
  }>({
    queryKey: ["community-post", activePostId],
    queryFn: () => fetch(`/api/community/${activePostId}`).then((r) => r.json()),
    enabled: Boolean(activePostId),
  });

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authenticated) {
      toast({ title: "Sign in to post in the community", variant: "info" });
      return;
    }
    setPosting(true);
    try {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPost),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Could not publish", description: json.error, variant: "error" });
        return;
      }
      toast({ title: "Published (+10 pts)!", variant: "success" });
      setComposeOpen(false);
      setNewPost({ title: "", content: "", post_type: "question", group_id: "", subject_id: "" });
      queryClient.invalidateQueries({ queryKey: ["community"] });
    } finally {
      setPosting(false);
    }
  };

  const toggleLike = async (postId: string, commentId?: string) => {
    if (!authenticated) {
      toast({ title: "Sign in to like discussions", variant: "info" });
      return;
    }
    await fetch(`/api/community/${postId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_like", commentId }),
    });
    queryClient.invalidateQueries({ queryKey: ["community"] });
    if (activePostId === postId) refetchDetail();
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePostId || !commentText.trim()) return;
    if (!authenticated) {
      toast({ title: "Sign in to answer questions", variant: "info" });
      return;
    }
    const res = await fetch(`/api/community/${activePostId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: commentText.trim() }),
    });
    if (res.ok) {
      setCommentText("");
      toast({ title: "Answer posted (+5 pts)!", variant: "success" });
      refetchDetail();
      queryClient.invalidateQueries({ queryKey: ["community"] });
    }
  };

  const reportPost = async (postId: string) => {
    if (!authenticated) {
      toast({ title: "Sign in to report content", variant: "info" });
      return;
    }
    const res = await fetch(`/api/community/${postId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "report", reason: "Inappropriate community content" }),
    });
    if (res.ok) {
      toast({ title: "Reported to Admins", variant: "success" });
    }
  };

  const groups = data?.groups ?? [];
  const posts = data?.posts ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Student Community & Q&A Forum
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ask doubts, answer peers, join CSE / AI & ML communities, and earn StudyVerse Points.
          </p>
        </div>
        <Button
          onClick={() => {
            if (!authenticated) {
              toast({ title: "Sign in to ask a question", variant: "info" });
              return;
            }
            setComposeOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Ask Question / Post
        </Button>
      </div>

      {data && !data.configured && <SupabaseSetupBanner />}

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Left Communities Sidebar */}
        <Card className="p-4 space-y-2 h-fit">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Communities & Groups
          </p>
          <button
            onClick={() => setGroupId("")}
            className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium ${
              !groupId ? "bg-blue-600 text-white" : "hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            All Discussions
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              onClick={() => setGroupId(g.id)}
              className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium ${
                groupId === g.id
                  ? "bg-blue-600 text-white"
                  : "hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <p className="font-semibold">{g.name}</p>
              {g.description && (
                <p className="mt-0.5 line-clamp-1 opacity-75 text-[11px]">{g.description}</p>
              )}
            </button>
          ))}
        </Card>

        {/* Right Feed */}
        <div className="space-y-4 lg:col-span-3">
          <Card className="p-3.5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search questions, subjects, or discussions..."
                className="pl-9"
              />
            </div>
            <Select
              value={postType}
              onChange={(e) => setPostType(e.target.value)}
              className="sm:w-48"
            >
              <option value="">All Post Types</option>
              <option value="question">Questions</option>
              <option value="discussion">Discussions</option>
              <option value="resource_share">Shared Resources</option>
            </Select>
          </Card>

          {isLoading ? (
            <Card className="p-8 text-center text-sm text-slate-500">Loading discussions...</Card>
          ) : posts.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No community posts yet"
              description="Start the first B.Tech discussion or ask a doubt from your semester subjects."
              action={
                authenticated ? (
                  <Button onClick={() => setComposeOpen(true)}>Ask First Question</Button>
                ) : (
                  <Link href="/login"><Button>Sign In to Post</Button></Link>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {posts.map((post) => (
                <Card key={post.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={post.post_type === "question" ? "default" : "violet"}>
                        {post.post_type.replace("_", " ")}
                      </Badge>
                      {post.group && <Badge variant="neutral">{post.group.name}</Badge>}
                      {post.subject && <Badge variant="success">{post.subject.code}</Badge>}
                    </div>
                    <span className="text-[11px] text-slate-500">
                      {post.author?.full_name || "Student"} · {formatRelativeTime(post.created_at)}
                    </span>
                  </div>

                  <button
                    onClick={() => setActivePostId(post.id)}
                    className="text-left block w-full"
                  >
                    <h3 className="text-base font-bold hover:text-blue-500">{post.title}</h3>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {post.content}
                    </p>
                  </button>

                  <div className="flex items-center justify-between border-t border-slate-200/70 pt-3 dark:border-slate-800">
                    <div className="flex items-center gap-4 text-xs">
                      <button
                        onClick={() => toggleLike(post.id)}
                        className="flex items-center gap-1.5 text-slate-500 hover:text-rose-500"
                      >
                        <Heart className="h-4 w-4" /> {post.likes_count}
                      </button>
                      <button
                        onClick={() => setActivePostId(post.id)}
                        className="flex items-center gap-1.5 text-slate-500 hover:text-blue-500"
                      >
                        <MessageSquare className="h-4 w-4" /> {post.comments_count} Answers
                      </button>
                    </div>
                    <button
                      onClick={() => reportPost(post.id)}
                      className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-500"
                    >
                      <Flag className="h-3.5 w-3.5" /> Report
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Post Modal */}
      <Modal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Start a Community Discussion"
      >
        <form onSubmit={handleCreatePost} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              value={newPost.post_type}
              onChange={(e) => setNewPost({ ...newPost, post_type: e.target.value })}
            >
              <option value="question">Ask a Question</option>
              <option value="discussion">Start a Discussion</option>
              <option value="resource_share">Share Study Resource</option>
            </Select>
            <Select
              value={newPost.group_id}
              onChange={(e) => setNewPost({ ...newPost, group_id: e.target.value })}
            >
              <option value="">Select Community Group</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </Select>
          </div>
          <Select
            value={newPost.subject_id}
            onChange={(e) => setNewPost({ ...newPost, subject_id: e.target.value })}
          >
            <option value="">Related Subject (Optional)</option>
            {(catalog?.subjects ?? []).map((s) => (
              <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
            ))}
          </Select>
          <Input
            required
            value={newPost.title}
            onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
            placeholder="Question or topic title..."
          />
          <Textarea
            required
            value={newPost.content}
            onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
            placeholder="Describe your doubt, solution, or exam tip in detail..."
          />
          <Button type="submit" disabled={posting} className="w-full">
            {posting ? "Posting..." : "Publish to Community"}
          </Button>
        </form>
      </Modal>

      {/* Post Thread Modal */}
      <Modal
        open={Boolean(activePostId)}
        onClose={() => setActivePostId(null)}
        title={postDetail?.post?.title || "Discussion Thread"}
        maxWidthClass="max-w-2xl"
      >
        {postDetail?.post && (
          <div className="space-y-4">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {postDetail.post.content}
            </p>
            <div className="border-t border-slate-200/70 pt-4 dark:border-slate-800 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Answers & Comments ({postDetail.comments.length})
              </p>
              {postDetail.comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {c.author?.full_name || "Student"}
                    </span>
                    <span>{formatRelativeTime(c.created_at)}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed">{c.content}</p>
                  <button
                    onClick={() => toggleLike(postDetail.post.id, c.id)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-500"
                  >
                    <Heart className="h-3.5 w-3.5" /> {c.likes_count} Helpful
                  </button>
                </div>
              ))}

              <form onSubmit={submitComment} className="flex gap-2 pt-2">
                <Input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a helpful answer or comment..."
                />
                <Button type="submit" size="sm">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
