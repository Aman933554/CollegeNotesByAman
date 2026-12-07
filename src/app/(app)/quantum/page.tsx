import React, { Suspense } from "react";
import { ResourceExplorer } from "@/components/resources/resource-explorer";

export default async function QuantumPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; subjectId?: string; branchId?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense>
      <ResourceExplorer
        groupType="books"
        lockedCategorySlug="quantum"
        hideUnitFilter
        title="AKTU Quantum"
        subtitle="Quick exam-revision AKTU Quantum Series PDFs across B.Tech CSE and CSE (AI & ML)."
        initialQuery={sp.q ?? ""}
        initialSubjectId={sp.subjectId || ""}
        initialBranchId={sp.branchId || ""}
      />
    </Suspense>
  );
}
