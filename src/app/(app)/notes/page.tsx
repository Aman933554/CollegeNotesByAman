import React, { Suspense } from "react";
import { ResourceExplorer } from "@/components/resources/resource-explorer";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; subjectId?: string; branchId?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense>
      <ResourceExplorer
        groupType="notes"
        title="Notes Library"
        subtitle="Unit-wise handwritten & typed B.Tech CSE and CSE (AI & ML) lecture notes."
        initialQuery={sp.q || ""}
        initialSubjectId={sp.subjectId || ""}
        initialBranchId={sp.branchId || ""}
      />
    </Suspense>
  );
}
