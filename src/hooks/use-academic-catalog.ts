"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  AcademicYear,
  Branch,
  ResourceCategory,
  Semester,
  Subject,
} from "@/types/database";

export interface AcademicCatalogData {
  configured: boolean;
  branches: Branch[];
  academicYears: AcademicYear[];
  semesters: Semester[];
  categories: ResourceCategory[];
  subjects: Subject[];
}

export function useAcademicCatalog(branchId?: string, semesterId?: string) {
  return useQuery<AcademicCatalogData>({
    queryKey: ["academic-catalog", branchId || "all", semesterId || "all"],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (branchId) params.set("branchId", branchId);
      if (semesterId) params.set("semesterId", semesterId);
      const res = await fetch(`/api/academic?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load academic catalog");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });
}
