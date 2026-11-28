"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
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
}: {
  resource: ResourceItem | null;
  open: boolean;
  onClose: () => void;
  onDownload: (res: ResourceItem) => Promise<void>;
}) {
  const { toast } = useToast();
  const { authenticated } = useAuthProfile();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [detail, setDetail] = useState<ResourceDetailResponse | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.15);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Rating & Report states
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("Broken or unreadable PDF");
  const [reportDetails, setReportDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const loading = Boolean(open && resource && loadedId !== resource.id);

  useEffect(() => {
    if (!open || !resource) return;
    let cancelled = false;

    fetch(`/api/resources/${resource.id}/view`, { method: "POST" }).catch(() => {});

    fetch(`/api/resources/${resource.id}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ResourceDetailResponse | null) => {
        if (cancelled) return;
        setPageNumber(1);
        setNumPages(0);
        setPdfError(null);
        setDetail(data);
        setLoadedId(resource.id);
      });

    return () => {
      cancelled = true;
    };
  }, [open, resource]);

  useEffect(() => {
    let cancelled = false;
    async function renderPdf() {
      if (!open || !detail?.previewUrl || !canvasRef.current) return;
      if (resource?.mime_type !== "application/pdf") return;
      if (detail.previewUrl.includes("drive.google.com") || detail.previewUrl.includes("drive.usercontent.google.com")) {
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
  }, [open, detail?.previewUrl, pageNumber, scale, resource?.mime_type]);

  const handleCacheOffline = () => {
    if (!authenticated) {
      onDownload(resource!);
      return;
    }
    if (!detail?.previewUrl) return;
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: "CACHE_RESOURCE_PDF",
        url: detail.previewUrl,
      });
      toast({
        title: "Saved for Offline Reading",
        description: "This resource has been queued in your PWA offline cache.",
        variant: "success",
      });
    } else {
      toast({
        title: "Offline Cache Ready on Installed PWA",
        description: "Install STUDYVERSE or reload once to activate the Service Worker cache.",
        variant: "info",
      });
    }
  };

  const handleRatingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resource) return;
    setSubmittingRating(true);
    try {
      const res = await fetch(`/api/resources/${resource.id}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: ratingValue, review: reviewText }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast({ title: "Could not submit rating", description: err.error, variant: "error" });
      } else {
        toast({ title: "Rating submitted!", variant: "success" });
        setReviewText("");
        const refreshed = await fetch(`/api/resources/${resource.id}`).then((r) => r.json());
        setDetail(refreshed);
      }
    } finally {
      setSubmittingRating(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resource) return;
    setSubmittingReport(true);
    try {
      const res = await fetch(`/api/resources/${resource.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reportReason, details: reportDetails }),
      });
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

  if (!resource) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={resource.title}
      description={`${resource.subject?.code || ""} · ${resource.subject?.name || ""} · ${formatBytes(
        resource.file_size_bytes
      )}`}
      maxWidthClass="max-w-5xl"
    >
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left: PDF Canvas / Preview */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-100/80 p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={pageNumber <= 1}
                onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-2 text-xs font-medium">
                Page {pageNumber} {numPages ? `/ ${numPages}` : ""}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={numPages > 0 && pageNumber >= numPages}
                onClick={() => setPageNumber((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))))}
                title="Zoom Out"
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="px-1 text-xs font-mono">{Math.round(scale * 100)}%</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
                title="Zoom In"
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="secondary" onClick={handleCacheOffline} title="Save offline">
                <HardDriveDownload className="h-4 w-4" />
              </Button>
              <Button size="sm" onClick={() => onDownload(resource)}>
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
            ) : detail?.previewUrl && (detail.previewUrl.includes("drive.google.com") || detail.previewUrl.includes("drive.usercontent.google.com")) ? (
              (() => {
                const driveId = detail.previewUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1];
                return driveId ? (
                  <iframe
                    src={`https://drive.google.com/file/d/${driveId}/preview`}
                    className="h-[52vh] w-full rounded-xl border-0"
                    allow="autoplay"
                    title={resource.title}
                  />
                ) : null;
              })()
            ) : detail?.previewUrl && resource.mime_type === "application/pdf" && !pdfError ? (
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
                  <Button size="sm" onClick={() => onDownload(resource)}>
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
              <Badge>{resource.category?.name || resource.resource_type}</Badge>
              {resource.semester && <Badge variant="violet">{resource.semester.name}</Badge>}
              {resource.exam_year && <Badge variant="neutral">{resource.exam_year}</Badge>}
            </div>
            {resource.description && (
              <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {resource.description}
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Uploaded: {formatDate(resource.created_at)}</span>
              <span>Downloads: {resource.download_count}</span>
              <span>By: {resource.uploader?.full_name || "Contributor"}</span>
              <span>
                Rating: {Number(resource.avg_rating || 0).toFixed(1)} ★ ({resource.rating_count})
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
          </form>

          {/* Related Notes */}
          {detail?.related && detail.related.length > 0 && (
            <div className="rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <p className="mb-2 text-xs font-semibold">Related in {resource.subject?.short_name || resource.subject?.code}</p>
              <div className="space-y-1.5">
                {detail.related.map((rel) => (
                  <div
                    key={rel.id}
                    className="flex items-center justify-between rounded-lg bg-slate-100/70 px-2.5 py-1.5 text-xs dark:bg-slate-900/70"
                  >
                    <span className="truncate font-medium">{rel.title}</span>
                    <span className="ml-2 shrink-0 text-[10px] text-slate-500">
                      {rel.download_count} dl
                    </span>
                  </div>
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
