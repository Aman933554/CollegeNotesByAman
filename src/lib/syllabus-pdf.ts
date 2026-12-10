import type { Subject, Unit } from "@/types/database";

interface PdfLine {
  text: string;
  size: number;
  bold?: boolean;
}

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

function renderLinesToPdfBlob(lines: PdfLine[], fallbackTitle: string): Blob {
  const pages: PdfLine[][] = [];
  let currentPage: PdfLine[] = [];
  let curY = 760;

  for (const line of lines) {
    const step = line.size + 5;
    if (curY - step < 52 && currentPage.length > 0) {
      pages.push(currentPage);
      currentPage = [];
      curY = 760;
    }
    currentPage.push(line);
    curY -= step;
  }
  if (currentPage.length > 0) pages.push(currentPage);
  if (pages.length === 0) pages.push([{ text: fallbackTitle, size: 12, bold: true }]);

  const objects: string[] = [];
  const pageObjectIds: number[] = [];
  let nextObjId = 5;
  const contentObjs: string[] = [];
  const pageObjs: string[] = [];

  for (const pageLines of pages) {
    const contentId = nextObjId++;
    const pageId = nextObjId++;
    pageObjectIds.push(pageId);

    let cleanStream = "";
    let y = 760;
    for (const line of pageLines) {
      const font = line.bold ? "/F2" : "/F1";
      cleanStream += `BT ${font} ${line.size} Tf 1 0 0 1 48 ${y} Tm (${escapePdfText(
        line.text
      )}) Tj ET\n`;
      y -= line.size + 5;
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
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`);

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

export function buildSyllabusPdfBlob(subject: Subject, singleUnit?: Unit): Blob {
  const lines: PdfLine[] = [];

  lines.push({ text: "AKTU NOTES - Syllabus & Study Guide", size: 15, bold: true });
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

  return renderLinesToPdfBlob(lines, subject.name);
}

export function buildYearSyllabusPdfBlob(
  yearName: string,
  branchLabel: string,
  subjects: Subject[]
): Blob {
  const lines: PdfLine[] = [];

  lines.push({
    text: `AKTU NOTES - B.Tech ${yearName} Complete Syllabus`,
    size: 15,
    bold: true,
  });
  lines.push({
    text: `Branch: ${branchLabel} | Total Subjects: ${subjects.length}`,
    size: 11,
    bold: true,
  });
  lines.push({ text: "--------------------------------------------------------------------------------", size: 9 });
  lines.push({ text: " ", size: 6 });

  let lastSem = "";
  for (const sub of subjects) {
    const semLabel = sub.semester?.name || "Semester";
    if (semLabel !== lastSem) {
      lastSem = semLabel;
      lines.push({ text: `=== ${semLabel.toUpperCase()} ===`, size: 13, bold: true });
      lines.push({ text: " ", size: 4 });
    }

    lines.push({
      text: `${sub.code} : ${sub.name} (${sub.credits} Credits${sub.branch?.short_name ? ` | ${sub.branch.short_name}` : ""})`,
      size: 11,
      bold: true,
    });

    if (sub.description) {
      for (const l of wrapLine(sub.description, 88)) {
        lines.push({ text: l, size: 9 });
      }
    }

    const units = [...(sub.units ?? [])].sort((a, b) => a.unit_number - b.unit_number);
    for (const unit of units) {
      lines.push({
        text: `  Unit ${unit.unit_number}: ${unit.title}`,
        size: 10,
        bold: true,
      });
      if (unit.topics?.length) {
        for (const l of wrapLine(`  Topics: ${unit.topics.join(", ")}`, 86)) {
          lines.push({ text: l, size: 9 });
        }
      }
    }

    lines.push({ text: " ", size: 8 });
  }

  return renderLinesToPdfBlob(lines, `${yearName} Syllabus`);
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
