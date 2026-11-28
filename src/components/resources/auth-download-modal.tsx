"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, LogIn, UserPlus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";

export function AuthDownloadModal({
  open,
  onClose,
  resourceTitle,
}: {
  open: boolean;
  onClose: () => void;
  resourceTitle?: string | null;
}) {
  const pathname = usePathname() || "/notes";
  const redirectQuery = `?redirectTo=${encodeURIComponent(pathname)}`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Login Required to Download"
      description="Create a free STUDYVERSE student account or sign in to download notes, PYQs & PDFs."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/15 text-blue-500">
          <Lock className="h-7 w-7" />
        </div>

        <div className="space-y-1.5">
          {resourceTitle && (
            <p className="text-xs font-semibold text-blue-500 line-clamp-2">
              {resourceTitle}
            </p>
          )}
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Free account verification takes 30 seconds (via Email OTP or 1-click Google Sign-In) and unlocks unlimited PDF downloads, bookmarks, and download history.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <Link href={`/login${redirectQuery}`} onClick={onClose} className="block">
            <Button className="w-full">
              <LogIn className="h-4 w-4" />
              Login
            </Button>
          </Link>
          <Link href={`/register`} onClick={onClose} className="block">
            <Button variant="outline" className="w-full">
              <UserPlus className="h-4 w-4" />
              Create Account
            </Button>
          </Link>
        </div>
      </div>
    </Modal>
  );
}
