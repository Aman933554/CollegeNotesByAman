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
        groupType="notes"
        title="AKTU Quantum & One-Shot PDFs"
        subtitle="Quick exam-revision Quantum Series & One-Shot unit PDFs across B.Tech CSE and CSE (AI & ML)."
        initialQuery={sp.q ?? "One-Shot"}
        initialSubjectId={sp.subjectId || ""}
        initialBranchId={sp.branchId || ""}
      />
    </Suspense>
  );
}
