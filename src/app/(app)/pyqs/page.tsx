import React, { Suspense } from "react";
import { ResourceExplorer } from "@/components/resources/resource-explorer";

export default async function PyqsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense>
      <ResourceExplorer
        groupType="pyq"
        title="Previous Year Question Papers (PYQs)"
        subtitle="Filter by university, exam year, odd/even session, and mid-sem or end-sem papers."
        showPyqFilters
        initialQuery={sp.q || ""}
      />
    </Suspense>
  );
}
