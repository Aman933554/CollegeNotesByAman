import React, { Suspense } from "react";
import { ResourceExplorer } from "@/components/resources/resource-explorer";

export default async function PracticalsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  return (
    <Suspense>
      <ResourceExplorer
        groupType="practicals"
        title="Practicals, Lab Manuals & Viva"
        subtitle="Lab manuals, practical files, viva questions, lab programs, project reports & previous lab papers."
        initialQuery={sp.q || ""}
      />
    </Suspense>
  );
}
