import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface PdfLetterheadConfig {
  companyName: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  confidential: boolean;
  includeSignOff: boolean;
  notes?: string;
}

export interface PdfKpiItem {
  label: string;
  value: string;
}

export interface PdfSectionTable {
  title: string;
  columns: string[];
  rows: (string | number)[][];
  emptyMessage?: string;
}

export interface AdminPdfReportPayload {
  reportTitle: string;
  reportSubtitle: string;
  reportRef: string;
  preparedBy: string;
  preparedByRole: string;
  letterhead: PdfLetterheadConfig;
  kpis: PdfKpiItem[];
  sections: PdfSectionTable[];
  fileName: string;
}

const SLATE_900: [number, number, number] = [15, 23, 42];
const SLATE_600: [number, number, number] = [71, 85, 105];
const SLATE_400: [number, number, number] = [148, 163, 184];
const SLATE_200: [number, number, number] = [226, 232, 240];
const SLATE_50: [number, number, number] = [248, 250, 252];
const INDIGO_700: [number, number, number] = [67, 56, 202];
const INDIGO_950: [number, number, number] = [30, 27, 75];
const WHITE: [number, number, number] = [255, 255, 255];

function drawLetterhead(doc: jsPDF, payload: AdminPdfReportPayload, pageWidth: number, margin: number): number {
  const {letterhead} = payload;

  // Top corporate accent strip
  doc.setFillColor(...INDIGO_950);
  doc.rect(0, 0, pageWidth, 8, 'F');
  doc.setFillColor(...INDIGO_700);
  doc.rect(0, 8, pageWidth * 0.35, 2, 'F');

  const topY = 20;
  const companyInitial = (letterhead.companyName.trim().charAt(0) || 'S').toUpperCase();

  // Monogram emblem
  doc.setFillColor(...SLATE_900);
  doc.roundedRect(margin, topY, 13, 13, 2.5, 2.5, 'F');
  doc.setTextColor(...WHITE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(companyInitial, margin + 6.5, topY + 9, {align: 'center'});

  // Left: Company name & tagline
  doc.setTextColor(...SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(letterhead.companyName || 'SAGES ATS', margin + 17, topY + 6.5);

  doc.setTextColor(...INDIGO_700);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    letterhead.tagline || 'Administrative Operations & Talent Intelligence',
    margin + 17,
    topY + 11.5
  );

  // Right: Contact details block
  const rightX = pageWidth - margin;
  doc.setTextColor(...SLATE_600);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const contactLines = [
    letterhead.address.trim(),
    [letterhead.email.trim(), letterhead.phone.trim()].filter(Boolean).join('  |  '),
    letterhead.website.trim(),
  ].filter(Boolean);

  contactLines.forEach((line, idx) => {
    doc.text(line, rightX, topY + 3.5 + idx * 4, {align: 'right'});
  });

  // Letterhead divider
  const dividerY = topY + 18;
  doc.setDrawColor(...INDIGO_700);
  doc.setLineWidth(0.6);
  doc.line(margin, dividerY, pageWidth - margin, dividerY);
  doc.setDrawColor(...SLATE_200);
  doc.setLineWidth(0.25);
  doc.line(margin, dividerY + 1.2, pageWidth - margin, dividerY + 1.2);

  return dividerY + 9;
}

function drawFooters(doc: jsPDF, payload: AdminPdfReportPayload, margin: number) {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const footY = pageHeight - 12;

    doc.setDrawColor(...SLATE_200);
    doc.setLineWidth(0.3);
    doc.line(margin, footY - 4, pageWidth - margin, footY - 4);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...SLATE_400);

    const leftText = payload.letterhead.confidential
      ? `CONFIDENTIAL  •  ${payload.letterhead.companyName}  •  Ref: ${payload.reportRef}`
      : `${payload.letterhead.companyName}  •  Ref: ${payload.reportRef}`;
    doc.text(leftText, margin, footY);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, footY, {align: 'right'});
  }
}

export function generateAdminLetterheadPdf(payload: AdminPdfReportPayload): void {
  const doc = new jsPDF({orientation: 'portrait', unit: 'mm', format: 'a4'});
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  let y = drawLetterhead(doc, payload, pageWidth, margin);

  // Report Header Metadata Block
  doc.setFillColor(...SLATE_50);
  doc.setDrawColor(...SLATE_200);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, 24, 2, 2, 'FD');

  doc.setTextColor(...SLATE_900);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(payload.reportTitle, margin + 5, y + 8);

  doc.setTextColor(...SLATE_600);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(payload.reportSubtitle, margin + 5, y + 13.5);

  const generatedAt = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  doc.setFontSize(7.5);
  doc.setTextColor(...SLATE_600);
  doc.text(
    `Prepared By: ${payload.preparedBy} (${payload.preparedByRole})   •   Generated: ${generatedAt}`,
    margin + 5,
    y + 19.5
  );

  // Confidential badge (right side of header box)
  if (payload.letterhead.confidential) {
    doc.setFillColor(...INDIGO_700);
    doc.roundedRect(pageWidth - margin - 30, y + 4.5, 25, 5.5, 1, 1, 'F');
    doc.setTextColor(...WHITE);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.text('CONFIDENTIAL', pageWidth - margin - 17.5, y + 8.3, {align: 'center'});
  }

  doc.setTextColor(...SLATE_600);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(`Ref: ${payload.reportRef}`, pageWidth - margin - 5, y + 19.5, {align: 'right'});

  y += 31;

  // Executive KPI Grid (up to 4 cards per row)
  if (payload.kpis.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...SLATE_900);
    doc.text('Executive Summary Metrics', margin, y);
    y += 4;

    const perRow = Math.min(4, Math.max(1, payload.kpis.length));
    const gap = 3;
    const cardW = (contentWidth - gap * (perRow - 1)) / perRow;
    const cardH = 16;

    payload.kpis.forEach((kpi, idx) => {
      const col = idx % perRow;
      const row = Math.floor(idx / perRow);
      const cx = margin + col * (cardW + gap);
      const cy = y + row * (cardH + gap);

      if (cy + cardH > pageHeight - 25) {
        doc.addPage();
        y = 18;
      }

      doc.setFillColor(...WHITE);
      doc.setDrawColor(...SLATE_200);
      doc.setLineWidth(0.3);
      doc.roundedRect(cx, cy, cardW, cardH, 1.5, 1.5, 'FD');

      doc.setFillColor(...INDIGO_700);
      doc.rect(cx, cy + 2, 1.2, cardH - 4, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...SLATE_900);
      doc.text(kpi.value, cx + 4.5, cy + 7.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...SLATE_600);
      doc.text(kpi.label, cx + 4.5, cy + 12.8);
    });

    const totalRows = Math.ceil(payload.kpis.length / perRow);
    y += totalRows * (cardH + gap) + 5;
  }

  // Optional Executive Notes
  if (payload.letterhead.notes && payload.letterhead.notes.trim()) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...SLATE_900);
    doc.text('Summary Notes', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(...SLATE_600);
    const wrapped = doc.splitTextToSize(payload.letterhead.notes.trim(), contentWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 4 + 5;
  }

  // Data Tables
  payload.sections.forEach((sec) => {
    if (y > pageHeight - 40) {
      doc.addPage();
      y = 18;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...SLATE_900);
    doc.text(sec.title, margin, y);
    y += 3;

    const tableRows =
      sec.rows.length > 0
        ? sec.rows.map((r) => r.map((cell) => String(cell ?? '')))
        : [[sec.emptyMessage || 'No records recorded for this section yet.']];

    autoTable(doc, {
      startY: y,
      head: [sec.columns],
      body:
        sec.rows.length > 0
          ? tableRows
          : [[{content: sec.emptyMessage || 'No records recorded for this section yet.', colSpan: sec.columns.length, styles: {halign: 'center', textColor: SLATE_400, fontStyle: 'italic'}}]],
      theme: 'grid',
      margin: {left: margin, right: margin},
      styles: {
        font: 'helvetica',
        fontSize: 7.5,
        cellPadding: 2.6,
        textColor: SLATE_900,
        lineColor: SLATE_200,
        lineWidth: 0.2,
      },
      headStyles: {
        fillColor: SLATE_900,
        textColor: WHITE,
        fontStyle: 'bold',
        fontSize: 7.5,
      },
      alternateRowStyles: {
        fillColor: SLATE_50,
      },
    });

    const lastAutoTable = (doc as unknown as {lastAutoTable?: {finalY?: number}}).lastAutoTable;
    y = (lastAutoTable?.finalY ?? y + 18) + 8;
  });

  // Authorization Sign-off Block
  if (payload.letterhead.includeSignOff) {
    if (y > pageHeight - 42) {
      doc.addPage();
      y = 22;
    }
    const lineY = y + 14;
    const colW = (contentWidth - 18) / 2;

    doc.setDrawColor(...SLATE_400);
    doc.setLineWidth(0.3);
    doc.line(margin, lineY, margin + colW, lineY);
    doc.line(margin + colW + 18, lineY, margin + colW * 2 + 18, lineY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...SLATE_900);
    doc.text(payload.preparedBy, margin, lineY + 4.5);
    doc.text('Authorized Signatory', margin + colW + 18, lineY + 4.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...SLATE_600);
    doc.text(`Prepared By  •  ${payload.preparedByRole}`, margin, lineY + 8.5);
    doc.text('Executive Review / Approval  •  Date: ____________', margin + colW + 18, lineY + 8.5);
  }

  drawFooters(doc, payload, margin);
  doc.save(payload.fileName.endsWith('.pdf') ? payload.fileName : `${payload.fileName}.pdf`);
}
