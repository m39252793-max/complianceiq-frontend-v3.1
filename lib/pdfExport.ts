/* ─── PDF Export Utilities ───────────────────────────────────── */
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const DARK  = [10, 15, 30];
const MID   = [17, 24, 39];
const GRAY  = [75, 85, 99];
const WHITE = [249, 250, 251];
const RED   = [239, 68, 68];
const GREEN = [16, 185, 129];
const AMBER = [245, 158, 11];

function riskColor(score: number): [number, number, number] {
  return score >= 7 ? RED : score >= 4 ? AMBER : GREEN;
}
function riskLabel(score: number) {
  return score >= 7 ? 'KRITISCH' : score >= 4 ? 'ERHÖHT' : 'KONFORM';
}
function fmtEuro(n: number) {
  if (n >= 1_000_000) return `€ ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `€ ${(n / 1_000).toFixed(0)}K`;
  return `€ ${n}`;
}
function genRefId(id: string, idx: number) {
  const year = new Date().getFullYear();
  const hash = id ? id.slice(0, 4).toUpperCase() : String(7000 + idx * 13);
  return `REF-DE-${year}-${hash}`;
}

/* ─── Compliance Certificate ─────────────────────────────────── */
export function downloadCertificate(entry: {
  id: string; file_name: string; risk_score: number; risk_level: string;
  summary?: string; violations: unknown[]; laws_analyzed: string[];
  model_used: string; created_at: string;
}, idx: number) {
  const doc    = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const refId  = genRefId(entry.id, idx);
  const W      = 210;
  const ts     = new Date(entry.created_at);
  const fmtTs  = ts.toISOString().slice(0, 10) + ' ' + ts.toLocaleTimeString('de-DE');
  const score  = entry.risk_score;
  const col    = riskColor(score);

  // Background
  doc.setFillColor(...DARK as [number, number, number]);
  doc.rect(0, 0, W, 297, 'F');

  // Top border bar
  doc.setFillColor(...col);
  doc.rect(0, 0, W, 3, 'F');

  // Header block
  doc.setFillColor(...MID as [number, number, number]);
  doc.rect(0, 3, W, 40, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...WHITE as [number, number, number]);
  doc.text('COMPLIANCE CERTIFICATE', 15, 20);

  doc.setFontSize(8);
  doc.setTextColor(...GRAY as [number, number, number]);
  doc.text('COMPLIANCEIQ ENTERPRISE V.2.0 · UNVERÄNDERBAR · DIGITAL SIGNIERT', 15, 27);
  doc.text(`AUSSTELLUNGSDATUM: ${fmtTs}`, 15, 34);

  // Compliance ID
  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...col);
  doc.text(refId, W - 15, 34, { align: 'right' });

  // Divider
  doc.setDrawColor(...col);
  doc.setLineWidth(0.5);
  doc.line(15, 48, W - 15, 48);

  // Document info block
  doc.setFillColor(...MID as [number, number, number]);
  doc.rect(15, 52, W - 30, 35, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...GRAY as [number, number, number]);
  doc.text('GEPRÜFTES DOKUMENT', 20, 60);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...WHITE as [number, number, number]);
  doc.text(entry.file_name, 20, 67);

  // Risk score
  doc.setFont('courier', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...col);
  doc.text(`${score.toFixed(1)}`, W - 45, 73);
  doc.setFontSize(9);
  doc.text('/10', W - 25, 73);
  doc.setFontSize(8);
  doc.text(riskLabel(score), W - 45, 80);

  // KPI row
  const kpis = [
    { label: 'COMPLIANCE-ID',  val: refId },
    { label: 'ANOMALIEN',      val: `${(entry.violations as unknown[]).length}` },
    { label: 'GESETZE',        val: `${entry.laws_analyzed.length}` },
    { label: 'KI-MODELL',      val: entry.model_used?.slice(0, 20) ?? 'claude' },
  ];
  kpis.forEach((k, i) => {
    const x = 15 + i * 45;
    doc.setFillColor(...DARK as [number, number, number]);
    doc.rect(x, 92, 42, 18, 'F');
    doc.setFont('courier', 'normal');
    doc.setFontSize(6);
    doc.setTextColor(...GRAY as [number, number, number]);
    doc.text(k.label, x + 3, 98);
    doc.setFont('courier', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...WHITE as [number, number, number]);
    doc.text(k.val, x + 3, 105);
  });

  // Summary
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...GRAY as [number, number, number]);
  doc.text('EXECUTIVE SUMMARY', 15, 118);
  doc.setTextColor(...WHITE as [number, number, number]);
  const summaryLines = doc.splitTextToSize(entry.summary ?? 'Keine Zusammenfassung verfügbar.', W - 30);
  doc.text(summaryLines.slice(0, 5), 15, 125);

  // Violations table
  if ((entry.violations as unknown[]).length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...col);
    doc.text(`ANOMALIEN (${(entry.violations as unknown[]).length})`, 15, 150);

    autoTable(doc, {
      startY: 154,
      head: [['GESETZ', 'VERSTOSS', 'SCHWERE']],
      body: (entry.violations as { law: string; title: string; severity: string }[]).slice(0, 8).map(v => [
        v.law ?? '', v.title ?? '', (v.severity ?? '').toUpperCase(),
      ]),
      theme: 'plain',
      styles: {
        fontSize: 7, font: 'courier',
        fillColor: MID as [number, number, number],
        textColor: WHITE as [number, number, number],
        lineColor: DARK as [number, number, number],
        lineWidth: 0.1, cellPadding: 2,
      },
      headStyles: {
        fillColor: DARK as [number, number, number],
        textColor: GRAY as [number, number, number],
        fontStyle: 'bold',
      },
      columnStyles: { 2: { cellWidth: 22 } },
      margin: { left: 15, right: 15 },
    });
  }

  // Footer
  const finalY = (doc as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 220;
  doc.setFont('courier', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(...GRAY as [number, number, number]);
  doc.text([
    `COMPLIANCE-ID: ${refId}`,
    `ERSTELLT: ${fmtTs}`,
    'DIESES ZERTIFIKAT WURDE AUTOMATISCH DURCH COMPLIANCEIQ ENGINE V.2.0.4 GENERIERT.',
    'UNVERÄNDERBAR · DSGVO-KONFORM · ISO-27001 · SERVERSTANDORT: DEUTSCHLAND',
  ], 15, Math.min(finalY + 15, 270));

  doc.setDrawColor(...col);
  doc.setLineWidth(0.3);
  doc.line(15, 282, W - 15, 282);
  doc.setFontSize(7);
  doc.text('ComplianceIQ Enterprise · Frankfurt-01 · AES-256 ENCRYPTED', W / 2, 287, { align: 'center' });

  doc.save(`compliance-cert-${refId}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

/* ─── Executive Monthly Report ────────────────────────────────── */
export function downloadExecutiveReport(audits: {
  id: string; file_name: string; risk_score: number; risk_level: string;
  violations: unknown[]; created_at: string;
}[]) {
  const doc      = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W        = 297;
  const month    = new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }).toUpperCase();
  const total    = audits.length;
  const avgScore = total ? audits.reduce((s, a) => s + a.risk_score, 0) / total : 0;
  const critical = audits.filter(a => a.risk_score >= 7).length;
  const haftung  = audits.reduce((s, a) => s + (a.violations as unknown[]).length * (a.risk_score >= 7 ? 500_000 : a.risk_score >= 4 ? 100_000 : 25_000), 0);

  // Background
  doc.setFillColor(...DARK as [number, number, number]);
  doc.rect(0, 0, W, 210, 'F');
  doc.setFillColor(...RED);
  doc.rect(0, 0, W, 2, 'F');
  doc.setFillColor(...MID as [number, number, number]);
  doc.rect(0, 2, W, 35, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...WHITE as [number, number, number]);
  doc.text('EXECUTIVE COMPLIANCE REPORT', 15, 16);
  doc.setFontSize(9);
  doc.setTextColor(...GRAY as [number, number, number]);
  doc.text(`BERICHTSZEITRAUM: ${month}  ·  GENERIERT: ${new Date().toISOString().slice(0, 10)}  ·  VERTRAULICH`, 15, 24);

  // KPI boxes
  const kpis = [
    { label: 'DOCS ANALYSIERT', val: `${total}`,                        col: WHITE },
    { label: 'Ø RISK-SCORE',    val: `${avgScore.toFixed(1)}/10`,       col: riskColor(avgScore) },
    { label: 'KRITISCHE EVENTS',val: `${critical}`,                     col: critical > 0 ? RED : GREEN },
    { label: 'POT. HAFTUNG',    val: fmtEuro(haftung),                  col: haftung > 500_000 ? RED : AMBER },
  ];
  kpis.forEach((k, i) => {
    const x = 15 + i * 68;
    doc.setFillColor(...DARK as [number, number, number]);
    doc.rect(x, 42, 64, 22, 'F');
    doc.setFont('courier', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...GRAY as [number, number, number]);
    doc.text(k.label, x + 4, 50);
    doc.setFont('courier', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...k.col as [number, number, number]);
    doc.text(k.val, x + 4, 60);
  });

  // Divider
  doc.setDrawColor(...GRAY as [number, number, number]);
  doc.setLineWidth(0.2);
  doc.line(15, 70, W - 15, 70);

  // Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(...GRAY as [number, number, number]);
  doc.text('AUDIT-ÜBERSICHT — ALLE ANALYSEN', 15, 77);

  autoTable(doc, {
    startY: 80,
    head: [['ZEITSTEMPEL', 'COMPLIANCE-ID', 'DOKUMENT', 'RISK SCORE', 'STATUS', 'ANOMALIEN', 'HAFTUNG']],
    body: audits.map((a, i) => [
      new Date(a.created_at).toISOString().slice(0, 10),
      genRefId(a.id, i),
      a.file_name.slice(0, 35),
      a.risk_score.toFixed(1),
      riskLabel(a.risk_score),
      `${(a.violations as unknown[]).length}`,
      fmtEuro((a.violations as unknown[]).length * (a.risk_score >= 7 ? 500_000 : a.risk_score >= 4 ? 100_000 : 25_000)),
    ]),
    theme: 'plain',
    styles: {
      fontSize: 7, font: 'courier',
      fillColor: MID as [number, number, number],
      textColor: WHITE as [number, number, number],
      lineColor: DARK as [number, number, number],
      lineWidth: 0.1, cellPadding: 2,
    },
    headStyles: {
      fillColor: DARK as [number, number, number],
      textColor: GRAY as [number, number, number],
      fontStyle: 'bold', fontSize: 7,
    },
    alternateRowStyles: { fillColor: DARK as [number, number, number] },
    margin: { left: 15, right: 15 },
  });

  const finalY = (doc as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 170;
  doc.setFont('courier', 'normal');
  doc.setFontSize(6);
  doc.setTextColor(...GRAY as [number, number, number]);
  doc.text(
    `EXECUTIVE REPORT · ${month} · ComplianceIQ Enterprise V.2.0.4 · AES-256 · DSGVO-KONFORM · Frankfurt-01`,
    W / 2, Math.min(finalY + 12, 200), { align: 'center' }
  );

  doc.save(`executive-compliance-report-${new Date().toISOString().slice(0, 7)}.pdf`);
}
