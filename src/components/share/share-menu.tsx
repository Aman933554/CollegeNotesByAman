"use client";

import React, { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useToast } from "@/components/providers/toast-provider";

export function ShareMenu({
  title,
  path,
  compact = false,
}: {
  title: string;
  path: string;
  compact?: boolean;
}) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const getPublicUrl = () => {
    if (typeof window === "undefined") return path;
    return path.startsWith("http") ? path : `${window.location.origin}${path}`;
  };

  const handleCopy = async () => {
    const url = getPublicUrl();
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast({ title: "Public link copied!", variant: "success" });
    setTimeout(() => setCopied(false), 2000);
    setOpen(false);
  };

  const shareText = encodeURIComponent(`Check out "${title}" on STUDYVERSE: `);

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Share ${title}`}
        className="inline-flex items-center gap-1.5 rounded-lg p-1.5 text-xs font-medium text-slate-400 transition hover:bg-slate-200/60 hover:text-blue-500 dark:hover:bg-slate-800"
      >
        <Share2 className="h-4 w-4" />
        {!compact && <span>Share</span>}
      </button>

      {open && (
        <div className="glass-panel absolute right-0 z-40 mt-1.5 w-48 rounded-xl p-2 shadow-2xl">
          <button
            type="button"
            onClick={handleCopy}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-blue-500" />}
            Copy Link
          </button>
          <a
            href={`https://wa.me/?text=${shareText}${encodeURIComponent(getPublicUrl())}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-2.5 py-2 text-xs font-medium text-emerald-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Share on WhatsApp
          </a>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(getPublicUrl())}&text=${shareText}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-2.5 py-2 text-xs font-medium text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Share on Telegram
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(getPublicUrl())}`}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Share on X / Social
          </a>
        </div>
      )}
    </div>
  );
}
