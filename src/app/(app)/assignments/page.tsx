import React, { Suspense } from "react";
import { ResourceExplorer } from "@/components/resources/resource-explorer";

export default async function AssignmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense>
      <ResourceExplorer
        groupType="assignments"
        title="Assignments & Solutions"
        subtitle="Coursework assignments, problem sets, and unit-wise solved tutorial sheets."
        initialQuery={sp.q || ""}
      />
    </Suspense>
  );
}
