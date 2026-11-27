import type { Subject, Unit } from "@/types/database";

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, "-")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxLen = 84): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxLen) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function buildSyllabusPdfBlob(subject: Subject, singleUnit?: Unit): Blob {
  const lines: Array<{ text: string; size: number; bold?: boolean }> = [];

  lines.push({ text: "STUDYVERSE - AKTU B.Tech Syllabus & Study Guide", size: 15, bold: true });
  lines.push({
    text: `${subject.code} : ${subject.name} (${subject.credits} Credits | ${subject.university})`,
    size: 12,
    bold: true,
  });
  if (subject.branch?.short_name || subject.semester?.name) {
    lines.push({
      text: `${subject.branch?.short_name || "B.Tech"} | ${subject.semester?.name || ""}`,
      size: 10,
    });
  }
  if (subject.description) {
    for (const l of wrapLine(subject.description, 86)) {
      lines.push({ text: l, size: 9 });
    }
  }
  lines.push({ text: " ", size: 8 });

  const units = singleUnit
    ? [singleUnit]
    : [...(subject.units ?? [])].sort((a, b) => a.unit_number - b.unit_number);

  for (const unit of units) {
    lines.push({
      text: `UNIT ${unit.unit_number}: ${unit.title}${unit.lecture_hours ? ` (${unit.lecture_hours} Lectures)` : ""}`,
      size: 11,
      bold: true,
    });
    const topicText = `Topics: ${(unit.topics ?? []).join(", ")}`;
    for (const l of wrapLine(topicText, 86)) {
      lines.push({ text: l, size: 9 });
    }
    lines.push({ text: " ", size: 6 });
  }

  // Split lines into pages (approx 44 lines per page)
  const pages: Array<typeof lines> = [];
  for (let i = 0; i < lines.length; i += 44) {
    pages.push(lines.slice(i, i + 44));
  }
  if (pages.length === 0) pages.push([{ text: subject.name, size: 12, bold: true }]);

  // Build minimal valid PDF 1.4
  const objects: string[] = [];
  // 1: Catalog, 2: Pages, 3: Font F1 (Helvetica), 4: Font F2 (Helvetica-Bold)
  const pageObjectIds: number[] = [];
  let nextObjId = 5;

  const contentObjs: string[] = [];
  const pageObjs: string[] = [];

  for (const pageLines of pages) {
    const contentId = nextObjId++;
    const pageId = nextObjId++;
    pageObjectIds.push(pageId);

    let cleanStream = "";
    let curY = 760;
    for (const line of pageLines) {
      const font = line.bold ? "/F2" : "/F1";
      cleanStream += `BT ${font} ${line.size} Tf 1 0 0 1 48 ${curY} Tm (${escapePdfText(
        line.text
      )}) Tj ET\n`;
      curY -= line.size + 5;
    }

    contentObjs.push(
      `${contentId} 0 obj\n<< /Length ${cleanStream.length} >>\nstream\n${cleanStream}endstream\nendobj\n`
    );
    pageObjs.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjectIds.length} >>\nendobj\n`
  );
  objects.push(
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`
  );
  objects.push(
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`
  );

  // Interleave in numerical order
  for (let i = 0; i < contentObjs.length; i++) {
    objects.push(contentObjs[i]);
    objects.push(pageObjs[i]);
  }

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
