"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  HardDriveDownload,
  Star,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/providers/toast-provider";
import { useAuthProfile } from "@/hooks/use-auth-profile";
import { formatBytes, formatDate } from "@/lib/utils";
import type { ResourceItem } from "@/types/database";

interface ResourceDetailResponse {
  resource: ResourceItem;
  previewUrl: string | null;
  related: ResourceItem[];
  ratings: Array<{
    id: string;
    rating: number;
    review: string | null;
    created_at: string;
    user?: { id: string; full_name: string };
  }>;
}

export function PdfViewerModal({
  resource,
  open,
  onClose,
  onDownload,
  onSelectResource,
  onRequireAuth,
  onResourceUpdated,
}: {
  resource: ResourceItem | null;
  open: boolean;
  onClose: () => void;
  onDownload: (res: ResourceItem) => Promise<void>;
  onSelectResource?: (res: ResourceItem) => void;
  onRequireAuth?: (title: string) => void;
  onResourceUpdated?: () => void;
}) {
  const { toast } = useToast();
  const { authenticated } = useAuthProfile();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [overrideState, setOverrideState] = useState<{
    baseId: string;
    resource: ResourceItem;
  } | null>(null);
  const currentResource =
    open && overrideState && overrideState.baseId === (resource?.id ?? "")
      ? overrideState.resource
      : resource;

  const [detail, setDetail] = useState<ResourceDetailResponse | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [draftPageInput, setDraftPageInput] = useState<{
    forPage: number;
    value: string;
  } | null>(null);
  const pageInput =
    draftPageInput && draftPageInput.forPage === pageNumber
      ? draftPageInput.value
      : String(pageNumber);
  const [scale, setScale] = useState(1.15);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [cachingOffline, setCachingOffline] = useState(false);

  // Rating & Report states
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("Broken or unreadable PDF");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const loading = Boolean(open && currentResource && loadedId !== currentResource.id);

  const refreshDetail = useCallback(async (targetId: string) => {
    const res = await fetch(`/api/resources/${targetId}`);
    if (!res.ok) return null;
    const data: ResourceDetailResponse = await res.json();
    setDetail(data);
    return data;
  }, []);

  useEffect(() => {
    if (!open || !currentResource) return;
    let cancelled = false;

    fetch(`/api/resources/${currentResource.id}/view`, { method: "POST" }).catch(() => {});

    fetch(`/api/resources/${currentResource.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ResourceDetailResponse | null) => {
        if (cancelled) return;
        setPageNumber(1);
        setDraftPageInput(null);
        setNumPages(0);
        setPdfError(null);
        setDetail(data);
        setLoadedId(currentResource.id);
      });

    return () => {
      cancelled = true;
    };
  }, [open, currentResource]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        setPageNumber((p) => Math.max(1, p - 1));
      } else if (e.key === "ArrowRight") {
        setPageNumber((p) => (numPages > 0 ? Math.min(numPages, p + 1) : p + 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, numPages]);

  useEffect(() => {
    let cancelled = false;
    async function renderPdf() {
      if (!open || !detail?.previewUrl || !canvasRef.current) return;
      if (currentResource?.mime_type !== "application/pdf") return;
      if (
        detail.previewUrl.includes("drive.google.com") ||
        detail.previewUrl.includes("drive.usercontent.google.com")
      ) {
        return;
      }

      try {
        setPdfError(null);
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjs.getDocument({ url: detail.previewUrl });
        const pdf = await loadingTask.promise;
        if (cancelled) return;

        setNumPages(pdf.numPages);
        const safePage = Math.min(Math.max(1, pageNumber), pdf.numPages);
        const page = await pdf.getPage(safePage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport, canvas }).promise;
      } catch (err) {
        if (!cancelled) {
          setPdfError(
            err instanceof Error ? err.message : "Could not render PDF preview inline."
          );
        }
      }
    }

    renderPdf();
    return () => {
      cancelled = true;
    };
  }, [open, detail?.previewUrl, pageNumber, scale, currentResource?.mime_type]);

  const promptAuth = (target: ResourceItem) => {
    if (onRequireAuth) {
      onRequireAuth(target.title);
    } else {
      onDownload(target);
    }
  };

  const handleDownloadClick = async () => {
    if (!currentResource) return;
    await onDownload(currentResource);
    if (authenticated) {
      refreshDetail(currentResource.id).catch(() => {});
    }
  };

  const handleOpenNewTab = () => {
    if (!currentResource) return;
    if (!authenticated) {
      promptAuth(currentResource);
      return;
    }
    if (detail?.previewUrl) {
      window.open(detail.previewUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleCacheOffline = async () => {
    if (!currentResource) return;
    if (!authenticated) {
      promptAuth(currentResource);
      return;
    }
    if (!detail?.previewUrl) return;
    setCachingOffline(true);
    try {
      if ("caches" in window) {
        const cache = await caches.open("studyverse-offline-resources-v1");
        const res = await fetch(detail.previewUrl);
        if (res.ok) {
          await cache.put(detail.previewUrl, res.clone());
          if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              type: "CACHE_RESOURCE_PDF",
              url: detail.previewUrl,
            });
          }
          toast({
            title: "Saved for Offline Reading",
            description: `${currentResource.title} is cached in this browser for offline access.`,
            variant: "success",
          });
          return;
        }
      }
      toast({
        title: "Offline save unavailable",
        description: "Could not cache this file in browser storage.",
        variant: "error",
      });
    } catch {
      toast({
        title: "Offline save failed",
        description: "Network or cross-origin restriction blocked caching.",
        variant: "error",
      });
    } finally {
      setCachingOffline(false);
    }
  };

  const handlePageJump = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(pageInput);
    if (!Number.isFinite(target) || target < 1) {
      setDraftPageInput(null);
      return;
    }
    const clamped = numPages > 0 ? Math.min(numPages, Math.floor(target)) : Math.floor(target);
    setDraftPageInput(null);
    setPageNumber(clamped);
  };

  const handleSelectRelated = (rel: ResourceItem) => {
    setPageNumber(1);
    setDraftPageInput(null);
    setNumPages(0);
    setPdfError(null);
    if (onSelectResource) {
      onSelectResource(rel);
    } else {
      setOverrideState({ baseId: resource?.id ?? "", resource: rel });
    }
  };

  const handleRatingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentResource) return;
    if (!authenticated) {
      promptAuth(currentResource);
      return;
    }
    setSubmittingRating(true);
    try {
      const res = await fetch(`/api/resources/${currentResource.id}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: ratingValue, review: reviewText }),
      });
      if (res.status === 401) {
        promptAuth(currentResource);
        return;
      }
      if (!res.ok) {
        const err = await res.json();
        toast({ title: "Could not submit rating", description: err.error, variant: "error" });
      } else {
        toast({ title: "Rating submitted!", variant: "success" });
        setReviewText("");
        await refreshDetail(currentResource.id);
        onResourceUpdated?.();
      }
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentResource) return;
    if (!authenticated) {
      promptAuth(currentResource);
      return;
    }
    setSubmittingReport(true);
    try {
      const res = await fetch(`/api/resources/${currentResource.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
      if (res.status === 401) {
        promptAuth(currentResource);
        return;
      }
      if (!res.ok) {
        const err = await res.json();
        toast({ title: "Report failed", description: err.error, variant: "error" });
      } else {
        toast({
          title: "Report submitted",
          description: "Admins will review this resource shortly.",
          variant: "success",
        });
        setShowReport(false);
        setReportDetails("");
      }
    } finally {
      setSubmittingReport(false);
    }
  };

  if (!currentResource) return null;

  const displayResource = detail?.resource ?? currentResource;
  const isDriveUrl = Boolean(
    detail?.previewUrl &&
      (detail.previewUrl.includes("drive.google.com") ||
        detail.previewUrl.includes("drive.usercontent.google.com"))
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={displayResource.title}
      description={`${displayResource.subject?.code || ""} · ${
        displayResource.subject?.name || ""
      } · ${formatBytes(displayResource.file_size_bytes)}`}
      maxWidthClass="max-w-5xl"
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left: PDF Canvas / Preview */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-100/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
            <form onSubmit={handlePageJump} className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pageNumber <= 1 || isDriveUrl}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
                title="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="flex items-center gap-1 px-1 text-xs font-medium">
                Page
                <input
                  type="number"
                  min={1}
                  max={numPages || undefined}
                  value={pageInput}
                  disabled={isDriveUrl}
                  onChange={(e) => setDraftPageInput({ forPage: pageNumber, value: e.target.value })}
                  onBlur={() => {
                    const n = Number(pageInput);
                    setDraftPageInput(null);
                    if (Number.isFinite(n) && n >= 1) {
                      setPageNumber(numPages > 0 ? Math.min(numPages, Math.floor(n)) : Math.floor(n));
                    }
                  }}
                  aria-label="Jump to page"
                  className="h-7 w-12 rounded-md border border-slate-300 bg-white px-1.5 text-center text-xs font-mono text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {numPages ? `/ ${numPages}` : ""}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isDriveUrl || (numPages > 0 && pageNumber >= numPages)}
                onClick={() => setPageNumber((p) => p + 1)}
                title="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={isDriveUrl}
                onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="px-1 text-xs font-mono">{Math.round(scale * 100)}%</span>
              <Button
                size="sm"
                variant="outline"
                disabled={isDriveUrl}
                onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleOpenNewTab}
                title="Open PDF in new tab"
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={cachingOffline}
                onClick={handleCacheOffline}
                title="Save for offline reading"
              >
                <HardDriveDownload className="h-4 w-4" />
              </Button>
              <Button size="sm" onClick={handleDownloadClick}>
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>

          <div className="flex min-h-[420px] max-h-[60vh] items-start justify-center overflow-auto rounded-2xl border border-slate-200 bg-slate-950/90 p-4 dark:border-slate-800">
            {loading ? (
              <div className="flex h-64 items-center justify-center text-sm text-slate-400">
                Loading preview...
              </div>
            ) : isDriveUrl && detail?.previewUrl ? (
              (() => {
                const driveId = detail.previewUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1];
                return driveId ? (
                  <iframe
                    src={`https://drive.google.com/file/d/${driveId}/preview`}
                    className="h-[52vh] w-full rounded-xl border-0"
                    allow="autoplay"
                    title={displayResource.title}
                  />
                ) : null;
              })()
            ) : detail?.previewUrl && displayResource.mime_type === "application/pdf" && !pdfError ? (
              <canvas ref={canvasRef} className="max-w-full rounded-lg shadow-2xl" />
            ) : detail?.previewUrl ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-slate-300">
                <FileText className="h-12 w-12 text-blue-400" />
                <p className="text-sm font-medium">
                  {pdfError
                    ? "Inline canvas preview unavailable for this file."
                    : "Preview ready in new tab."}
                </p>
                {authenticated ? (
                  <a
                    href={detail.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open File in New Tab
                  </a>
                ) : (
                  <Button size="sm" onClick={() => promptAuth(displayResource)}>
                    <Download className="h-4 w-4" />
                    Login to Open &amp; Download PDF
                  </Button>
                )}
              </div>
            ) : (
              <div className="py-16 text-center text-sm text-slate-400">
                Signed file URL unavailable. Ensure Supabase Storage bucket{" "}
                <code>study-materials</code> is configured.
              </div>
            )}
          </div>
        </div>

        {/* Right: Metadata, Ratings, Related, Report */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div className="flex flex-wrap gap-1.5">
              <Badge>{displayResource.category?.name || displayResource.resource_type}</Badge>
              {displayResource.unit && (
                <Badge variant="success">Unit {displayResource.unit.unit_number}</Badge>
              )}
              {displayResource.semester && (
                <Badge variant="violet">{displayResource.semester.name}</Badge>
              )}
              {displayResource.exam_year && (
                <Badge variant="neutral">{displayResource.exam_year}</Badge>
              )}
            </div>
            {displayResource.description && (
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {displayResource.description}
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Uploaded: {formatDate(displayResource.created_at)}</span>
              <span>Downloads: {displayResource.download_count}</span>
              <span>By: {displayResource.uploader?.full_name || "Contributor"}</span>
              <span>
                Rating: {Number(displayResource.avg_rating || 0).toFixed(1)} ★ (
                {displayResource.rating_count})
              </span>
            </div>
          </div>

          {/* Rate Form */}
          <form
            onSubmit={handleRatingSubmit}
            className="space-y-2.5 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
          >
            <p className="text-xs font-semibold">Rate this Resource</p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRatingValue(star)}
                  className="p-0.5"
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= ratingValue
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-400"
                    }`}
                  />
                </button>
              ))}
            </div>
            <Textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Optional helpful review..."
              className="min-h-[64px] text-xs"
            />
            <Button size="sm" type="submit" disabled={submittingRating} className="w-full">
              {submittingRating ? "Submitting..." : "Submit Rating"}
            </Button>

            {detail?.ratings && detail.ratings.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
                <p className="text-[11px] font-semibold text-slate-500">Recent Reviews</p>
                {detail.ratings.slice(0, 3).map((rt) => (
                  <div
                    key={rt.id}
                    className="rounded-lg bg-slate-100/70 px-2.5 py-1.5 text-[11px] dark:bg-slate-900/70"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{rt.user?.full_name || "Student"}</span>
                      <span className="text-amber-400">{rt.rating} ★</span>
                    </div>
                    {rt.review && (
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">{rt.review}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </form>

          {/* Related Notes */}
          {detail?.related && detail.related.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="mb-2 text-xs font-semibold">
                Related in {displayResource.subject?.short_name || displayResource.subject?.code}
              </p>
              <div className="space-y-1.5">
                {detail.related.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => handleSelectRelated(rel)}
                    className="flex w-full items-center justify-between rounded-lg bg-slate-100/70 px-2.5 py-1.5 text-left text-xs transition hover:bg-blue-500/15 hover:text-blue-400 dark:bg-slate-900/70"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate font-medium">
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-blue-400" />
                      <span className="truncate">{rel.title}</span>
                    </span>
                    <span className="ml-2 shrink-0 text-[10px] text-slate-500">
                      {rel.download_count} dl
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Report Broken File */}
          <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setShowReport((s) => !s)}
              className="flex w-full items-center justify-between text-xs font-medium text-rose-500"
            >
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" /> Report incorrect or broken PDF
              </span>
              <span>{showReport ? "Hide" : "Open"}</span>
            </button>
            {showReport && (
              <form onSubmit={handleReportSubmit} className="mt-3 space-y-2">
                <Select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="h-9 text-xs"
                >
                  <option value="Broken or unreadable PDF">Broken or unreadable PDF</option>
                  <option value="Wrong subject or semester">Wrong subject or semester</option>
                  <option value="Outdated syllabus content">Outdated syllabus content</option>
                  <option value="Copyright / inappropriate content">
                    Copyright / inappropriate content
                  </option>
                  <option value="Other">Other</option>
                </Select>
                <Textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe the issue..."
                  className="min-h-[60px] text-xs"
                />
                <Button
                  type="submit"
                  size="sm"
                  variant="destructive"
                  disabled={submittingReport}
                  className="w-full"
                >
                  {submittingReport ? "Reporting..." : "Submit Report"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
