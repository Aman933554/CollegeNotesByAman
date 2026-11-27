export interface PdfTextLine {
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

export function wrapPdfLine(text: string, maxLen = 84): string[] {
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

export function generatePdfBuffer(lines: PdfTextLine[]): Uint8Array {
  const pages: PdfTextLine[][] = [];
  for (let i = 0; i < lines.length; i += 44) {
    pages.push(lines.slice(i, i + 44));
  }
  if (pages.length === 0) {
    pages.push([{ text: "STUDYVERSE Study Material", size: 12, bold: true }]);
  }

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

  return new TextEncoder().encode(pdf);
}
