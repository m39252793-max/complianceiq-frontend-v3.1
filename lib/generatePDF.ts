import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// ── Types ────────────────────────────────────────────────────────────────────

export interface PDFViolation {
  title: string;
  law: string;
  severity: string;
  description: string;
  paragraph?: string;
}

export interface PDFCorrection {
  correctedText: string;
  changesCount: number;
  changesSummary: string[];
}

export interface PDFReportData {
  fileName: string;
  riskScore: number;
  riskLevel: string;
  summary: string;
  violations: PDFViolation[];
  lawsAnalyzed: string[];
  model: string;
  scope?: string;
  auditId?: string | null;
  correction?: PDFCorrection | null;
  originalText?: string;
}

// ── Constants ────────────────────────────────────────────────────────────────

const W = 210;
const H = 297;
const M = 18;          // margin
const CW = W - 2 * M;  // content width

const C = {
  black:      [10,  15,  30]  as [number,number,number],
  darkGray:   [55,  65,  81]  as [number,number,number],
  gray:       [107, 114, 128] as [number,number,number],
  lightGray:  [209, 213, 219] as [number,number,number],
  bg:         [248, 250, 252] as [number,number,number],
  accent:     [37,  99,  235] as [number,number,number],
  accentDark: [29,  78,  216] as [number,number,number],
  red:        [220, 38,  38]  as [number,number,number],
  amber:      [180, 83,  9]   as [number,number,number],
  green:      [5,   122, 85]  as [number,number,number],
  white:      [255, 255, 255] as [number,number,number],
};

const LAW_FINES: Record<string, string> = {
  'DSGVO':    'bis zu 20.000.000 € oder 4% Jahresumsatz',
  'BDSG':     'bis zu 300.000 € je Verstoß',
  'GwG':      'bis zu 5.000.000 € oder 10% Jahresumsatz',
  'KWG':      'bis zu 5.000.000 € oder 10% Jahresumsatz',
  'WpHG':     'bis zu 5.000.000 € oder 15% Jahresumsatz',
  'MiFID II': 'bis zu 5.000.000 € oder 15% Jahresumsatz',
  'VAG':      'bis zu 5.000.000 € je Verstoß',
  'AMLD5':    'bis zu 5.000.000 € oder 10% Jahresumsatz',
  'AMG':      'bis zu 25.000 € + mögliche Freiheitsstrafe',
  'MDR':      'bis zu 30.000 € je Verstoß',
  'HeilMG':   'bis zu 25.000 € je Verstoß',
  'DSG':      'bis zu 250.000 CHF je natürliche Person',
  'FINMAG':   'bis zu 500.000 CHF je Verstoß',
  'HMG':      'bis zu 200.000 CHF je Verstoß',
};

function getFine(law: string): string {
  for (const [key, val] of Object.entries(LAW_FINES)) {
    if (law.toUpperCase().includes(key.toUpperCase())) return val;
  }
  return '—';
}

function riskColor(score: number): [number, number, number] {
  if (score >= 7) return C.red;
  if (score >= 4) return C.amber;
  return C.green;
}

function riskLabel(score: number): string {
  if (score >= 7) return 'KRITISCH';
  if (score >= 4) return 'ERHÖHTES RISIKO';
  return 'KONFORM';
}

function severityColor(sev: string): [number, number, number] {
  switch (sev?.toLowerCase()) {
    case 'critical': return C.red;
    case 'high':     return [234, 88, 12];
    case 'medium':   return C.amber;
    default:         return C.green;
  }
}

function severityLabel(sev: string): string {
  switch (sev?.toLowerCase()) {
    case 'critical': return 'Kritisch';
    case 'high':     return 'Hoch';
    case 'medium':   return 'Mittel';
    default:         return 'Niedrig';
  }
}

function scopeLabel(scope?: string): string {
  switch (scope) {
    case 'de':    return '🇩🇪 Nur Deutschland';
    case 'ch':    return '🇨🇭 Nur Schweiz';
    case 'cross': return '🇩🇪🇨🇭 Cross-Border DE + CH';
    default:      return '🇩🇪🇨🇭 Cross-Border DE + CH';
  }
}

// ── Drawing helpers ───────────────────────────────────────────────────────────

function setFont(doc: jsPDF, weight: 'normal' | 'bold' | 'italic', size: number, color: [number,number,number] = C.black) {
  doc.setFont('helvetica', weight);
  doc.setFontSize(size);
  doc.setTextColor(...color);
}

function rect(doc: jsPDF, x: number, y: number, w: number, h: number, fill: [number,number,number], stroke?: [number,number,number]) {
  doc.setFillColor(...fill);
  if (stroke) {
    doc.setDrawColor(...stroke);
    doc.setLineWidth(0.3);
    doc.rect(x, y, w, h, 'FD');
  } else {
    doc.rect(x, y, w, h, 'F');
  }
}

function drawGauge(doc: jsPDF, cx: number, cy: number, r: number, score: number) {
  const steps = 120;
  const lw = 7;

  // Background track
  doc.setDrawColor(...C.lightGray);
  doc.setLineWidth(lw);
  for (let i = 0; i < steps; i++) {
    const a1 = Math.PI + (i / steps) * Math.PI;
    const a2 = Math.PI + ((i + 1) / steps) * Math.PI;
    doc.line(
      cx + r * Math.cos(a1), cy + r * Math.sin(a1),
      cx + r * Math.cos(a2), cy + r * Math.sin(a2)
    );
  }

  // Filled arc
  const fillSteps = Math.round((score / 10) * steps);
  const [rr, gg, bb] = riskColor(score);
  doc.setDrawColor(rr, gg, bb);
  for (let i = 0; i < fillSteps; i++) {
    const a1 = Math.PI + (i / steps) * Math.PI;
    const a2 = Math.PI + ((i + 1) / steps) * Math.PI;
    doc.line(
      cx + r * Math.cos(a1), cy + r * Math.sin(a1),
      cx + r * Math.cos(a2), cy + r * Math.sin(a2)
    );
  }

  // Center score
  setFont(doc, 'bold', 30, riskColor(score));
  doc.text(score.toFixed(1), cx, cy - 3, { align: 'center' });
  setFont(doc, 'normal', 8, C.gray);
  doc.text('von 10', cx, cy + 4, { align: 'center' });

  // Scale labels
  setFont(doc, 'normal', 6.5, C.gray);
  doc.text('0', cx - r - 2, cy + 1, { align: 'right' });
  doc.text('10', cx + r + 2, cy + 1, { align: 'left' });
}

function pageFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const y = H - 10;
  doc.setDrawColor(...C.lightGray);
  doc.setLineWidth(0.3);
  doc.line(M, y - 2, W - M, y - 2);
  setFont(doc, 'normal', 7, C.gray);
  doc.text('AutoFlow Compliance · Vertraulich', M, y + 1);
  doc.text(`Seite ${pageNum} von ${totalPages}`, W - M, y + 1, { align: 'right' });
  doc.text(new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }), W / 2, y + 1, { align: 'center' });
}

function sectionTitle(doc: jsPDF, y: number, text: string): number {
  // Accent bar
  rect(doc, M, y, 2.5, 7, C.accent);
  setFont(doc, 'bold', 13, C.black);
  doc.text(text, M + 5, y + 5.5);
  return y + 13;
}

function infoRow(doc: jsPDF, x: number, y: number, label: string, value: string, colW = 55) {
  setFont(doc, 'bold', 8, C.gray);
  doc.text(label, x, y);
  setFont(doc, 'normal', 8, C.black);
  doc.text(value, x + colW, y);
}

// ── Pages ─────────────────────────────────────────────────────────────────────

function drawCoverPage(doc: jsPDF, data: PDFReportData) {
  // Full-width dark header block
  rect(doc, 0, 0, W, 52, C.black);

  // Brand name
  setFont(doc, 'bold', 18, C.white);
  doc.text('AutoFlow Compliance', M, 22);
  setFont(doc, 'normal', 9, [150, 160, 180]);
  doc.text('KI-gestützte Rechtsprüfung', M, 29);

  // Co-branding placeholder (right)
  doc.setDrawColor(80, 90, 110);
  doc.setLineWidth(0.4);
  doc.setFillColor(30, 40, 60);
  doc.rect(W - M - 45, 12, 45, 22, 'FD');
  setFont(doc, 'normal', 7, [100, 120, 150]);
  doc.text('Kunden-Logo', W - M - 22.5, 24, { align: 'center' });
  doc.text('(Co-Branding)', W - M - 22.5, 29, { align: 'center' });

  // Divider line
  rect(doc, 0, 52, W, 1.5, C.accent);

  // Main title area
  const titleY = 80;
  setFont(doc, 'bold', 32, C.black);
  doc.text('Compliance', M, titleY);
  setFont(doc, 'bold', 32, C.accent);
  doc.text('Prüfbericht', M, titleY + 14);

  // Subtitle line
  doc.setDrawColor(...C.accent);
  doc.setLineWidth(0.6);
  doc.line(M, titleY + 20, M + 60, titleY + 20);

  // Risk badge
  const [rr, gg, bb] = riskColor(data.riskScore);
  rect(doc, M, titleY + 27, 55, 14, [rr, gg, bb] as [number,number,number]);
  setFont(doc, 'bold', 10, C.white);
  doc.text(`Risk-Score ${data.riskScore.toFixed(1)} · ${riskLabel(data.riskScore)}`, M + 27.5, titleY + 36, { align: 'center' });

  // Metadata card
  const cardY = 160;
  rect(doc, M, cardY, CW, 72, C.bg, C.lightGray);

  setFont(doc, 'bold', 9, C.gray);
  doc.text('DOKUMENTINFORMATIONEN', M + 6, cardY + 9);

  const rows: [string, string][] = [
    ['Dokument:', data.fileName],
    ['Prüfung am:', new Date().toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })],
    ['Uhrzeit:', new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' Uhr'],
    ['Rechtsraum:', scopeLabel(data.scope).replace(/🇩🇪🇨🇭|🇩🇪|🇨🇭/g, '').trim()],
    ['Gefundene Verstöße:', `${data.violations.length} Verstöße`],
    ['KI-Modell:', data.model || 'Claude Sonnet'],
  ];

  let ry = cardY + 16;
  for (const [label, value] of rows) {
    infoRow(doc, M + 6, ry, label, value, 42);
    ry += 8;
  }

  // Audit ID if available
  if (data.auditId) {
    setFont(doc, 'normal', 7, C.gray);
    doc.text(`Audit-ID: ${data.auditId}`, M + 6, ry);
  }

  // Bottom bar
  rect(doc, 0, H - 22, W, 22, C.bg);
  doc.setDrawColor(...C.lightGray);
  doc.setLineWidth(0.3);
  doc.line(0, H - 22, W, H - 22);
  setFont(doc, 'normal', 7.5, C.gray);
  doc.text('Vertraulich · Erstellt durch AutoFlow Compliance KI-System · Nur zur internen Verwendung', W / 2, H - 10, { align: 'center' });
}

function drawExecutiveSummary(doc: jsPDF, data: PDFReportData, pageNum: number, totalPages: number) {
  doc.addPage();
  let y = M;

  // Page header
  rect(doc, 0, 0, W, 10, C.black);
  setFont(doc, 'bold', 7, C.white);
  doc.text('AUTOFLOW COMPLIANCE · PRÜFBERICHT', M, 6.5);
  setFont(doc, 'normal', 7, [150, 160, 180]);
  doc.text(data.fileName, W - M, 6.5, { align: 'right' });
  y = 18;

  y = sectionTitle(doc, y, 'Executive Summary');

  // Gauge block (left)
  const gaugeX = M + 30;
  const gaugeY = y + 30;
  const gaugeR = 24;
  drawGauge(doc, gaugeX, gaugeY, gaugeR, data.riskScore);

  // Risk label below gauge
  const [rr, gg, bb] = riskColor(data.riskScore);
  rect(doc, gaugeX - 22, gaugeY + 9, 44, 9, [rr, gg, bb] as [number,number,number]);
  setFont(doc, 'bold', 8, C.white);
  doc.text(riskLabel(data.riskScore), gaugeX, gaugeY + 14.5, { align: 'center' });

  // Summary text (right)
  const summaryX = M + 72;
  const summaryW = CW - 72;

  setFont(doc, 'bold', 9, C.gray);
  doc.text('ZUSAMMENFASSUNG', summaryX, y + 5);

  setFont(doc, 'normal', 9, C.black);
  const lines = doc.splitTextToSize(data.summary, summaryW);
  doc.text(lines, summaryX, y + 13);

  // Stats boxes
  const statsY = y + 13 + lines.length * 5 + 6;
  const stats = [
    { label: 'Gefundene Verstöße',  value: String(data.violations.length), color: data.violations.length > 0 ? C.red : C.green },
    { label: 'Kritische Verstöße',  value: String(data.violations.filter(v => v.severity === 'critical').length), color: C.red },
    { label: 'Geprüfte Gesetze',    value: String(data.lawsAnalyzed.length), color: C.accent },
    { label: 'KI-Korrigiert',       value: data.correction ? String(data.correction.changesCount) : '—', color: C.green },
  ];

  const boxW = summaryW / 4 - 2;
  stats.forEach((s, i) => {
    const bx = summaryX + i * (boxW + 2.5);
    rect(doc, bx, statsY, boxW, 18, C.bg, C.lightGray);
    setFont(doc, 'bold', 14, s.color);
    doc.text(s.value, bx + boxW / 2, statsY + 9, { align: 'center' });
    setFont(doc, 'normal', 6.5, C.gray);
    const lbl = doc.splitTextToSize(s.label, boxW - 2);
    doc.text(lbl, bx + boxW / 2, statsY + 14, { align: 'center' });
  });

  pageFooter(doc, pageNum, totalPages);
}

function drawAuditTrail(doc: jsPDF, data: PDFReportData, pageNum: number, totalPages: number) {
  doc.addPage();
  let y = M;

  rect(doc, 0, 0, W, 10, C.black);
  setFont(doc, 'bold', 7, C.white);
  doc.text('AUTOFLOW COMPLIANCE · PRÜFBERICHT', M, 6.5);
  setFont(doc, 'normal', 7, [150, 160, 180]);
  doc.text(data.fileName, W - M, 6.5, { align: 'right' });
  y = 18;

  y = sectionTitle(doc, y, 'Audit Trail');

  const now = new Date();
  const rows: [string, string][] = [
    ['Prüfung durchgeführt am',   now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })],
    ['Uhrzeit',                   now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' Uhr'],
    ['Rechtsraum',                scopeLabel(data.scope).replace(/🇩🇪🇨🇭|🇩🇪|🇨🇭/g, '').trim()],
    ['Analysiertes Dokument',     data.fileName],
    ['Anzahl Verstöße',           `${data.violations.length}`],
    ['Kritische Verstöße',        `${data.violations.filter(v => v.severity === 'critical').length}`],
    ['Risk-Score',                `${data.riskScore.toFixed(1)} / 10 · ${riskLabel(data.riskScore)}`],
    ['KI-Modell',                 data.model || 'Claude Sonnet'],
    ['System Version',            'AutoFlow Compliance v1.0'],
    ['Audit-ID',                  data.auditId || 'Nicht gespeichert'],
  ];

  autoTable(doc, {
    startY: y,
    head: [['Parameter', 'Wert']],
    body: rows,
    margin: { left: M, right: M },
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: C.black, textColor: C.white, fontStyle: 'bold', fontSize: 8 },
    alternateRowStyles: { fillColor: C.bg },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 65, textColor: C.darkGray }, 1: { cellWidth: CW - 65 } },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Geprüfte Gesetze
  y = sectionTitle(doc, y, 'Geprüfte Gesetze');

  const lawsPerRow = 4;
  const lawW = CW / lawsPerRow - 2;
  let lx = M;
  let ly = y;
  data.lawsAnalyzed.forEach((law, i) => {
    rect(doc, lx, ly, lawW, 9, C.bg, C.lightGray);
    setFont(doc, 'bold', 7.5, C.accentDark);
    doc.text(law, lx + lawW / 2, ly + 5.5, { align: 'center' });
    lx += lawW + 2.5;
    if ((i + 1) % lawsPerRow === 0) { lx = M; ly += 11; }
  });

  pageFooter(doc, pageNum, totalPages);
}

function drawViolations(doc: jsPDF, data: PDFReportData, startPage: number, totalPages: number): number {
  doc.addPage();
  let currentPage = startPage;

  rect(doc, 0, 0, W, 10, C.black);
  setFont(doc, 'bold', 7, C.white);
  doc.text('AUTOFLOW COMPLIANCE · PRÜFBERICHT', M, 6.5);
  setFont(doc, 'normal', 7, [150, 160, 180]);
  doc.text(data.fileName, W - M, 6.5, { align: 'right' });
  let y = 18;

  y = sectionTitle(doc, y, `Gefundene Verstöße (${data.violations.length})`);

  if (data.violations.length === 0) {
    rect(doc, M, y, CW, 20, C.bg, C.lightGray);
    setFont(doc, 'bold', 10, C.green);
    doc.text('Keine Compliance-Verstöße identifiziert.', M + CW / 2, y + 12, { align: 'center' });
    pageFooter(doc, currentPage, totalPages);
    return currentPage;
  }

  const tableBody = data.violations.map((v) => [
    { content: severityLabel(v.severity), styles: { textColor: severityColor(v.severity), fontStyle: 'bold' } },
    v.law + (v.paragraph ? `\n${v.paragraph}` : ''),
    v.title + '\n' + v.description,
    getFine(v.law),
  ]);

  autoTable(doc, {
    startY: y,
    head: [['Schwere', 'Gesetz / Paragraph', 'Verstoß & Beschreibung', 'Potenzielle Strafe']],
    body: tableBody,
    margin: { left: M, right: M },
    styles: { fontSize: 8, cellPadding: 4, lineColor: C.lightGray, lineWidth: 0.2 },
    headStyles: { fillColor: C.black, textColor: C.white, fontStyle: 'bold', fontSize: 8 },
    alternateRowStyles: { fillColor: C.bg },
    columnStyles: {
      0: { cellWidth: 20 },
      1: { cellWidth: 36 },
      2: { cellWidth: CW - 20 - 36 - 46 },
      3: { cellWidth: 46, fontStyle: 'bold', textColor: C.red },
    },
    didDrawPage: () => {
      currentPage++;
      rect(doc, 0, 0, W, 10, C.black);
      setFont(doc, 'bold', 7, C.white);
      doc.text('AUTOFLOW COMPLIANCE · PRÜFBERICHT', M, 6.5);
      setFont(doc, 'normal', 7, [150, 160, 180]);
      doc.text(data.fileName, W - M, 6.5, { align: 'right' });
      pageFooter(doc, currentPage, totalPages);
    },
  });

  pageFooter(doc, currentPage, totalPages);
  return currentPage;
}

function drawBeforeAfter(doc: jsPDF, data: PDFReportData, pageNum: number, totalPages: number) {
  if (!data.correction || !data.originalText) return;

  doc.addPage();
  rect(doc, 0, 0, W, 10, C.black);
  setFont(doc, 'bold', 7, C.white);
  doc.text('AUTOFLOW COMPLIANCE · PRÜFBERICHT', M, 6.5);
  setFont(doc, 'normal', 7, [150, 160, 180]);
  doc.text(data.fileName, W - M, 6.5, { align: 'right' });
  let y = 18;

  y = sectionTitle(doc, y, `Vorher-Nachher Vergleich · ${data.correction.changesCount} Änderungen`);

  // Changes summary
  if (data.correction.changesSummary.length > 0) {
    setFont(doc, 'bold', 8.5, C.darkGray);
    doc.text('Vorgenommene Korrekturen:', M, y);
    y += 6;

    data.correction.changesSummary.slice(0, 8).forEach((change, i) => {
      rect(doc, M, y - 3.5, 5, 5, C.accent);
      setFont(doc, 'bold', 7.5, C.white);
      doc.text(String(i + 1), M + 2.5, y, { align: 'center' });
      setFont(doc, 'normal', 8, C.black);
      const lines = doc.splitTextToSize(change, CW - 10);
      doc.text(lines, M + 8, y);
      y += lines.length * 4.5 + 2;
    });
    y += 4;
  }

  // Before/after table
  const half = CW / 2 - 1;
  const maxChars = 1200;

  const originalSnip = (data.originalText || '').slice(0, maxChars) + (data.originalText && data.originalText.length > maxChars ? '\n[…Text gekürzt]' : '');
  const correctedSnip = data.correction.correctedText.slice(0, maxChars) + (data.correction.correctedText.length > maxChars ? '\n[…Text gekürzt]' : '');

  autoTable(doc, {
    startY: y,
    head: [['Originaldokument (Vorher)', 'Korrigiertes Dokument (Nachher)']],
    body: [[originalSnip, correctedSnip]],
    margin: { left: M, right: M },
    styles: { fontSize: 7.5, cellPadding: 5, overflow: 'linebreak', lineColor: C.lightGray, lineWidth: 0.2 },
    headStyles: {
      fillColor: C.black, textColor: C.white, fontStyle: 'bold', fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: half, textColor: [180, 30, 30], fillColor: [255, 248, 248] },
      1: { cellWidth: half, textColor: [20, 120, 70], fillColor: [245, 255, 250] },
    },
  });

  pageFooter(doc, pageNum, totalPages);
}

function drawDisclaimer(doc: jsPDF, pageNum: number, totalPages: number) {
  doc.addPage();
  rect(doc, 0, 0, W, 10, C.black);
  setFont(doc, 'bold', 7, C.white);
  doc.text('AUTOFLOW COMPLIANCE · PRÜFBERICHT', M, 6.5);
  let y = 24;

  y = sectionTitle(doc, y, 'Rechtlicher Haftungshinweis');

  rect(doc, M, y, CW, 70, [255, 252, 235], [217, 119, 6]);

  // Warning stripe
  rect(doc, M, y, 3, 70, C.amber);

  setFont(doc, 'bold', 9, C.amber);
  doc.text('Wichtiger Hinweis', M + 8, y + 9);

  setFont(doc, 'normal', 9, C.darkGray);
  const disclaimer = `Dieser Bericht wurde automatisch durch das AutoFlow Compliance KI-System erstellt.\n\nDie Ergebnisse dienen als Orientierungshilfe und ersetzen keine anwaltliche Beratung oder rechtliche Begutachtung durch qualifizierte Fachkräfte. Die finale rechtliche Verantwortung für Entscheidungen, die auf Basis dieses Berichts getroffen werden, verbleibt vollständig beim Nutzer.\n\nAutoFlow Agency GmbH übernimmt keine Haftung für Entscheidungen, die auf Grundlage der in diesem Bericht enthaltenen Informationen getroffen werden.`;
  const dLines = doc.splitTextToSize(disclaimer, CW - 16);
  doc.text(dLines, M + 8, y + 17);

  y += 82;

  // Document certification block
  rect(doc, M, y, CW, 48, C.bg, C.lightGray);
  setFont(doc, 'bold', 9, C.darkGray);
  doc.text('Berichtsdetails', M + 6, y + 9);

  const certRows: [string, string][] = [
    ['Erstellt von:', 'AutoFlow Compliance KI-System v1.0'],
    ['Erstellungsdatum:', new Date().toLocaleDateString('de-DE', { day: '2-digit', month: 'long', year: 'numeric' }) + ', ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr'],
    ['Powered by:', 'Claude Sonnet · Anthropic'],
    ['Copyright:', `© ${new Date().getFullYear()} AutoFlow Agency GmbH. Alle Rechte vorbehalten.`],
  ];

  let cr = y + 16;
  for (const [label, value] of certRows) {
    infoRow(doc, M + 6, cr, label, value, 45);
    cr += 7.5;
  }

  pageFooter(doc, pageNum, totalPages);
}

// ── Main export ───────────────────────────────────────────────────────────────

export function generateCompliancePDF(data: PDFReportData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Count total pages
  const hasBeforeAfter = !!(data.correction && data.originalText);
  const totalPages = 4 + (hasBeforeAfter ? 1 : 0) + 1; // cover + summary + audit + violations + (BA) + disclaimer

  // Page 1 – Cover
  drawCoverPage(doc, data);

  // Page 2 – Executive Summary
  drawExecutiveSummary(doc, data, 2, totalPages);

  // Page 3 – Audit Trail
  drawAuditTrail(doc, data, 3, totalPages);

  // Page 4 – Violations
  const lastViolPage = drawViolations(doc, data, 4, totalPages);

  // Page 5 (optional) – Before/After
  if (hasBeforeAfter) {
    drawBeforeAfter(doc, data, lastViolPage + 1, totalPages);
  }

  // Last page – Disclaimer
  drawDisclaimer(doc, totalPages, totalPages);

  // Save
  const safeName = data.fileName.replace(/[^a-zA-Z0-9äöüÄÖÜß_\-]/g, '_').replace(/_{2,}/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  doc.save(`ComplianceBericht_${safeName}_${dateStr}.pdf`);
}
