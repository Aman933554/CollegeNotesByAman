"use client";

import React from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck, Megaphone } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelativeTime } from "@/lib/utils";
import type { AnnouncementItem, NotificationItem } from "@/types/database";

export default function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{
    notifications: NotificationItem[];
    announcements: AnnouncementItem[];
    unreadCount: number;
  }>({
    queryKey: ["notifications-page"],
    queryFn: async () => {
      const res = await fetch("/api/notifications");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    queryClient.invalidateQueries({ queryKey: ["notifications-page"] });
    queryClient.invalidateQueries({ queryKey: ["notifications-header"] });
  };

  const notifications = data?.notifications ?? [];
  const announcements = data?.announcements ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Notifications & Updates
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Resource approvals, newly uploaded notes/PYQs, and platform announcements.
          </p>
        </div>
        {notifications.length > 0 && (
          <Button size="sm" variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        )}
      </div>

      {announcements.length > 0 && (
        <Card className="p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Megaphone className="h-4 w-4 text-amber-400" /> Active Announcements
          </h2>
          {announcements.map((a) => (
            <div
              key={a.id}
              className="rounded-xl border border-slate-200/70 p-3 dark:border-slate-800"
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold text-sm">{a.title}</p>
                <Badge variant={a.priority === "urgent" ? "danger" : "default"}>
                  {a.priority}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{a.content}</p>
            </div>
          ))}
        </Card>
      )}

      {isLoading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading notifications...</Card>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will be notified when new notes, PYQs, or upload approvals arrive."
        />
      ) : (
        <Card className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 p-4 ${
                !n.is_read ? "bg-blue-500/5" : ""
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold">{n.title}</p>
                  {!n.is_read && <Badge>New</Badge>}
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {formatRelativeTime(n.created_at)}
                </p>
              </div>
              {n.link_url && (
                <Link href={n.link_url}>
                  <Button size="sm" variant="outline">Open</Button>
                </Link>
              )}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
