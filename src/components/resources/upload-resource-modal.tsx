"use client";

import React, { useMemo, useState } from "react";
import { UploadCloud } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useAcademicCatalog } from "@/hooks/use-academic-catalog";
import { useToast } from "@/components/providers/toast-provider";

export function UploadResourceModal({
  open,
  onClose,
  defaultGroupType,
  onUploaded,
}: {
  open: boolean;
  onClose: () => void;
  defaultGroupType?: string;
  onUploaded?: () => void;
}) {
  const { toast } = useToast();
  const { data: catalog } = useAcademicCatalog();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [yearId, setYearId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [university, setUniversity] = useState("AKTU");
  const [examYear, setExamYear] = useState("");
  const [examSession, setExamSession] = useState("");
  const [examType, setExamType] = useState("");
  const [topics, setTopics] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const filteredCategories = useMemo(() => {
    const cats = catalog?.categories ?? [];
    if (!defaultGroupType) return cats;
    const matched = cats.filter((c) => c.group_type === defaultGroupType);
    return matched.length > 0 ? matched : cats;
  }, [catalog?.categories, defaultGroupType]);

  const filteredSemesters = useMemo(() => {
    const sems = catalog?.semesters ?? [];
    if (!yearId) return sems;
    return sems.filter((s) => s.academic_year_id === yearId);
  }, [catalog?.semesters, yearId]);

  const filteredSubjects = useMemo(() => {
    const subs = catalog?.subjects ?? [];
    return subs.filter((s) => {
      if (branchId && s.branch_id !== branchId) return false;
      if (semesterId && s.semester_id !== semesterId) return false;
      return true;
    });
  }, [catalog?.subjects, branchId, semesterId]);

  const selectedSubject = useMemo(
    () => filteredSubjects.find((s) => s.id === subjectId),
    [filteredSubjects, subjectId]
  );

  const selectedCategory = useMemo(
    () => (catalog?.categories ?? []).find((c) => c.id === categoryId),
    [catalog?.categories, categoryId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast({ title: "Please choose a PDF or document file", variant: "error" });
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title);
      fd.append("description", description);
      fd.append("category_id", categoryId);
      fd.append("resource_type", selectedCategory?.slug || "notes");
      fd.append("branch_id", branchId);
      fd.append("academic_year_id", yearId);
      fd.append("semester_id", semesterId);
      fd.append("subject_id", subjectId);
      if (unitId) fd.append("unit_id", unitId);
      fd.append("university", university);
      if (examYear) fd.append("exam_year", examYear);
      if (examSession) fd.append("exam_session", examSession);
      if (examType) fd.append("exam_type", examType);
      if (topics) fd.append("topics", topics);

      const res = await fetch("/api/resources/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast({ title: "Upload failed", description: json.error, variant: "error" });
        return;
      }

      toast({
        title: "Upload Successful",
        description: json.message,
        variant: "success",
      });
      setTitle("");
      setDescription("");
      setFile(null);
      onUploaded?.();
      onClose();
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload Study Resource"
      description="Supported: PDF, DOC, DOCX, PNG, JPG (max 25 MB). Contributors enter admin approval queue."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">Resource Title *</label>
            <Input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. DSA Unit 3 Trees Complete Notes"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Category *</label>
            <Select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="">Select category</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium">Branch *</label>
            <Select
              required
              value={branchId}
              onChange={(e) => {
                setBranchId(e.target.value);
                setSubjectId("");
              }}
            >
              <option value="">Select branch</option>
              {(catalog?.branches ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.short_name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Academic Year *</label>
            <Select
              required
              value={yearId}
              onChange={(e) => {
                setYearId(e.target.value);
                setSemesterId("");
                setSubjectId("");
              }}
            >
              <option value="">Select year</option>
              {(catalog?.academicYears ?? []).map((y) => (
                <option key={y.id} value={y.id}>
                  {y.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Semester *</label>
            <Select
              required
              value={semesterId}
              onChange={(e) => {
                setSemesterId(e.target.value);
                setSubjectId("");
              }}
            >
              <option value="">Select semester</option>
              {filteredSemesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium">Subject *</label>
            <Select
              required
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setUnitId("");
              }}
            >
              <option value="">Select subject</option>
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Unit (optional)</label>
            <Select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
              <option value="">All / General</option>
              {(selectedSubject?.units ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  Unit {u.unit_number}: {u.title}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium">University</label>
            <Input
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              placeholder="AKTU"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Exam Year</label>
            <Input
              type="number"
              min={2010}
              max={2030}
              value={examYear}
              onChange={(e) => setExamYear(e.target.value)}
              placeholder="2025"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Session</label>
            <Select value={examSession} onChange={(e) => setExamSession(e.target.value)}>
              <option value="">N/A</option>
              <option value="odd">Odd</option>
              <option value="even">Even</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">Exam Type</label>
            <Select value={examType} onChange={(e) => setExamType(e.target.value)}>
              <option value="">N/A</option>
              <option value="end-sem">End-Sem</option>
              <option value="mid-sem">Mid-Sem</option>
              <option value="practical">Practical</option>
            </Select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">
            Key Topics (comma-separated, powers PYQ & search relevance)
          </label>
          <Input
            value={topics}
            onChange={(e) => setTopics(e.target.value)}
            placeholder="e.g. AVL Trees, B-Trees, Dijkstra, Topological Sort"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium">Description</label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief summary of chapters covered, handwriting/typed quality, or exam coverage..."
          />
        </div>

        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 p-5 text-center transition hover:border-blue-500/60 dark:border-slate-700">
          <UploadCloud className="mb-2 h-8 w-8 text-blue-500" />
          <span className="text-sm font-medium">
            {file ? file.name : "Click to select PDF or Document (max 25 MB)"}
          </span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={uploading}>
            {uploading ? "Uploading..." : "Upload Resource"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
