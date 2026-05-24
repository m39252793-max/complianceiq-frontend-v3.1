import { useState, useRef } from 'react';
import {
  X, CheckCircle2, AlertTriangle, RefreshCw,
  Download, Save, ChevronDown, ChevronUp, Scale,
} from 'lucide-react';
import { LawRefBtn } from './LawTextModal';

/* ─── Types ──────────────────────────────────────────────────── */
interface Violation {
  title: string; law: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string; paragraph?: string;
}
interface Analysis {
  riskScore: number; riskLevel: string; summary: string;
  violations: Violation[]; recommendations: object[];
  lawsAnalyzed: string[]; model: string;
}
interface VerifyResult {
  allFixed: boolean; remainingCount: number; analysis: Analysis;
}
interface Props {
  originalText: string;
  correctedText: string;
  originalHtml: string;
  violations: Violation[];
  changesSummary: string[];
  changesCount: number;
  fileName: string;
  originalAnalysis: Analysis;
  onClose: () => void;
}

/* ─── Simple paragraph-level diff ───────────────────────────── */
function buildCorrectedHtml(original: string, corrected: string): string {
  const origLines = original.split(/\n/).map(l => l.trimEnd());
  const corrLines = corrected.split(/\n/).map(l => l.trimEnd());
  const origSet   = new Set(origLines.filter(l => l.trim().length > 0));

  return corrLines.map(line => {
    const safe = line
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    if (!safe.trim()) return '<br/>';
    const changed = !origSet.has(line.trim()) && line.trim().length > 0;
    if (changed) {
      return `<mark style="background:#052e16;color:#86efac;border-left:3px solid #22c55e;padding:2px 6px;display:block;margin:1px 0;">${safe}</mark>`;
    }
    return `<span style="display:block;padding:2px 0;">${safe}</span>`;
  }).join('');
}

/* ─── PDF download via print window ─────────────────────────── */
function downloadAsPdf(text: string, fileName: string) {
  const lines = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').split('\n');
  const body  = lines.map(l => `<p style="margin:4px 0;line-height:1.6;">${l || '&nbsp;'}</p>`).join('');

  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head>
    <meta charset="utf-8"/>
    <title>${fileName} — Korrigiert</title>
    <style>
      body { font-family: Arial, sans-serif; font-size: 11pt; margin: 2cm; color: #111; }
      .header { border-bottom: 2px solid #16a34a; padding-bottom: 12px; margin-bottom: 20px; }
      .badge { display: inline-block; background: #dcfce7; color: #166534; border: 1px solid #86efac;
               padding: 2px 8px; font-size: 9pt; font-weight: bold; letter-spacing: 0.1em; }
      .filename { font-weight: bold; font-size: 13pt; margin: 8px 0 0; }
      .meta { color: #6b7280; font-size: 9pt; margin-top: 4px; }
      @media print { body { margin: 1.5cm; } }
    </style>
  </head><body>
    <div class="header">
      <span class="badge">✓ GENEHMIGT — KI-KORRIGIERT</span>
      <div class="filename">${fileName}</div>
      <div class="meta">Korrigiert am ${new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })} · ComplianceIQ Enterprise V.2.0</div>
    </div>
    ${body}
  </body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => { win.print(); }, 400);
}

/* ─── Component ──────────────────────────────────────────────── */
export function SplitScreenViewer({
  originalText, correctedText, originalHtml, violations,
  changesSummary, changesCount, fileName, originalAnalysis, onClose,
}: Props) {
  const [verifying, setVerifying]     = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [saving, setSaving]           = useState(false);
  const [savedId, setSavedId]         = useState<string | null>(null);
  const [showSummary, setShowSummary]       = useState(true);
  const [showViolations, setShowViolations] = useState(false);
  const leftRef  = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  const correctedHtml = buildCorrectedHtml(originalText, correctedText);

  /* sync scroll between panels */
  function onLeftScroll() {
    if (rightRef.current && leftRef.current) {
      rightRef.current.scrollTop = leftRef.current.scrollTop;
    }
  }
  function onRightScroll() {
    if (leftRef.current && rightRef.current) {
      leftRef.current.scrollTop = rightRef.current.scrollTop;
    }
  }

  async function handleVerify() {
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res  = await fetch('/api/verify-correction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: correctedText, fileName: `[KORRIGIERT] ${fileName}` }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.message ?? 'Verifikation fehlgeschlagen');
      setVerifyResult({ allFixed: data.allFixed, remainingCount: data.remainingCount, analysis: data.analysis });
    } catch (err) {
      alert('Verifikation fehlgeschlagen: ' + (err as Error).message);
    } finally {
      setVerifying(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const analysisToUse = verifyResult?.analysis ?? originalAnalysis;
      const res  = await fetch('/api/save-corrected', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          correctedText,
          originalFileName: fileName,
          riskScore:        analysisToUse.riskScore,
          riskLevel:        analysisToUse.riskLevel,
          violations:       analysisToUse.violations,
          recommendations:  analysisToUse.recommendations,
          lawsAnalyzed:     analysisToUse.lawsAnalyzed,
          modelUsed:        analysisToUse.model,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.message ?? 'Speichern fehlgeschlagen');
      setSavedId(data.auditId ?? 'ok');
    } catch (err) {
      alert('Speichern fehlgeschlagen: ' + (err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0A0F1E]">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#1F2937] bg-[#111827] flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-[9px] font-mono font-bold text-emerald-400 tracking-[0.2em]">SPLIT-SCREEN KORREKTUR</span>
          <span className="text-[#374151] text-xs">|</span>
          <span className="text-[9px] font-mono text-[#6B7280] truncate max-w-xs">{fileName}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[8px] font-mono text-[#4B5563]">
            {violations.length} VERSTÖSSE ORIGINAL · {changesCount} KORREKTUREN
          </span>
          <button onClick={onClose}
            className="flex items-center justify-center w-7 h-7 border border-[#374151] text-[#6B7280] hover:text-[#F9FAFB] hover:border-[#4B5563] transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* ── Change summary (collapsible) ───────────────────────── */}
      {changesSummary.length > 0 && (
        <div className="flex-shrink-0 border-b border-[#1F2937] bg-[#0A0F1E]">
          <button
            onClick={() => setShowSummary(v => !v)}
            className="flex items-center justify-between w-full px-5 py-2 hover:bg-[#111827] transition-colors">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              <span className="text-[9px] font-mono font-bold text-emerald-400 tracking-wider">
                {changesCount} KORREKTUREN DURCHGEFÜHRT
              </span>
            </div>
            {showSummary ? <ChevronUp className="w-3 h-3 text-[#4B5563]" /> : <ChevronDown className="w-3 h-3 text-[#4B5563]" />}
          </button>
          {showSummary && (
            <div className="px-5 pb-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-0.5">
              {changesSummary.map((s, i) => (
                <div key={i} className="flex items-start gap-2 text-[8px] font-mono text-[#6B7280]">
                  <span className="text-emerald-500/60 flex-shrink-0 mt-0.5">→</span>
                  <span className="leading-relaxed">{s}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Violations with law refs (collapsible) ─────────────── */}
      {violations.length > 0 && (
        <div className="flex-shrink-0 border-b border-[#1F2937] bg-[#0A0F1E]">
          <button
            onClick={() => setShowViolations(v => !v)}
            className="flex items-center justify-between w-full px-5 py-2 hover:bg-[#111827] transition-colors">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-3 h-3 text-red-400" />
              <span className="text-[9px] font-mono font-bold text-red-400 tracking-wider">
                {violations.length} ORIGINAL-VERSTÖSSE · GESETZESTEXTE
              </span>
            </div>
            {showViolations ? <ChevronUp className="w-3 h-3 text-[#4B5563]" /> : <ChevronDown className="w-3 h-3 text-[#4B5563]" />}
          </button>
          {showViolations && (
            <div className="px-5 pb-3 space-y-1.5">
              {violations.map((v, i) => (
                <div key={i} className="flex items-start gap-2 py-1.5 border-b border-[#1F2937]/60 last:border-0">
                  <span className={`text-[7px] font-mono font-bold px-1.5 py-0.5 border flex-shrink-0 mt-0.5 ${
                    v.severity === 'critical' ? 'text-red-500 border-red-900/50 bg-[#1F0A0A]'
                    : v.severity === 'high'   ? 'text-orange-500 border-orange-900/50 bg-[#1A0A00]'
                    : v.severity === 'medium' ? 'text-amber-500 border-amber-900/50 bg-[#1A1500]'
                    : 'text-emerald-600 border-emerald-900/30 bg-[#0A1A0F]'}`}>
                    {v.severity.toUpperCase()}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] font-mono font-bold text-[#D1D5DB] leading-tight truncate">{v.title}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <Scale className="w-2.5 h-2.5 text-[#3B82F6] flex-shrink-0" />
                      <span className="text-[8px] font-mono text-[#3B82F6]">{v.law}</span>
                      <LawRefBtn reference={v.paragraph ? `${v.paragraph} ${v.law}` : v.law} />
                      {v.paragraph && (
                        <>
                          <span className="text-[8px] font-mono text-[#4B5563]">{v.paragraph}</span>
                          <LawRefBtn reference={`${v.paragraph} ${v.law}`} />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Split panels ───────────────────────────────────────── */}
      <div className="flex flex-1 min-h-0 divide-x divide-[#1F2937]">

        {/* Original */}
        <div className="flex flex-col w-1/2 min-w-0">
          <div className="flex items-center justify-between px-4 py-2 border-b border-[#1F2937] bg-[#111827] flex-shrink-0">
            <span className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.15em]">ORIGINAL</span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-red-500" />
              <span className="text-[8px] font-mono text-red-400">{violations.length} VERSTÖSSE</span>
            </div>
          </div>
          <div
            ref={leftRef}
            onScroll={onLeftScroll}
            className="flex-1 overflow-y-auto p-4 text-[11px] font-mono leading-relaxed text-[#D1D5DB]"
            style={{ background: '#08080E' }}
            dangerouslySetInnerHTML={{ __html: originalHtml }} />
        </div>

        {/* Corrected */}
        <div className="flex flex-col w-1/2 min-w-0">
          <div className="flex items-center justify-between px-4 py-2 border-b border-[#1F2937] bg-[#111827] flex-shrink-0">
            <span className="text-[9px] font-mono font-bold text-emerald-400 tracking-[0.15em]">KI-KORRIGIERT</span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-emerald-500" />
              <span className="text-[8px] font-mono text-emerald-400">{changesCount} ÄNDERUNGEN</span>
            </div>
          </div>
          <div
            ref={rightRef}
            onScroll={onRightScroll}
            className="flex-1 overflow-y-auto p-4 text-[11px] font-mono leading-relaxed text-[#D1D5DB]"
            style={{ background: '#08080E' }}
            dangerouslySetInnerHTML={{ __html: correctedHtml }} />
        </div>
      </div>

      {/* ── Footer: Actions ────────────────────────────────────── */}
      <div className="flex-shrink-0 border-t border-[#1F2937] bg-[#111827] px-5 py-3">
        <div className="flex flex-wrap items-center gap-3">

          {/* Verify */}
          <button
            onClick={handleVerify}
            disabled={verifying}
            className="flex items-center gap-2 px-4 py-2 border border-[#374151] text-[#9CA3AF] hover:text-[#F9FAFB] hover:border-[#4B5563] text-[9px] font-mono font-bold transition-colors disabled:opacity-30">
            {verifying
              ? <><div className="w-3 h-3 border-2 border-[#6B7280] border-t-transparent animate-spin" /> WIRD GEPRÜFT...</>
              : <><RefreshCw className="w-3 h-3" /> KORREKTUR TESTEN</>}
          </button>

          {/* Download PDF */}
          <button
            onClick={() => downloadAsPdf(correctedText, fileName)}
            className="flex items-center gap-2 px-4 py-2 border border-blue-900/50 text-blue-400 hover:bg-blue-900/20 text-[9px] font-mono font-bold transition-colors">
            <Download className="w-3 h-3" /> ALS PDF HERUNTERLADEN
          </button>

          {/* Save to system */}
          {!savedId ? (
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 border border-emerald-900/50 bg-emerald-900/20 text-emerald-400 hover:bg-emerald-900/30 text-[9px] font-mono font-bold transition-colors disabled:opacity-30">
              {saving
                ? <><div className="w-3 h-3 border-2 border-emerald-500 border-t-transparent animate-spin" /> WIRD GESPEICHERT...</>
                : <><Save className="w-3 h-3" /> IM SYSTEM SPEICHERN</>}
            </button>
          ) : (
            <div className="flex items-center gap-2 px-4 py-2 border border-emerald-900/50 bg-emerald-900/10 text-emerald-500 text-[9px] font-mono font-bold">
              <CheckCircle2 className="w-3 h-3" /> GESPEICHERT · STATUS: GENEHMIGT
            </div>
          )}

          {/* Verify result */}
          {verifyResult && (
            <div className={`flex items-center gap-2 px-3 py-2 border text-[9px] font-mono font-bold ml-auto ${
              verifyResult.allFixed
                ? 'border-emerald-900/50 bg-emerald-900/10 text-emerald-500'
                : 'border-amber-900/50 bg-amber-900/10 text-amber-400'}`}>
              {verifyResult.allFixed
                ? <><CheckCircle2 className="w-3 h-3" /> ALLE VERSTÖSSE BEHOBEN</>
                : <><AlertTriangle className="w-3 h-3" /> {verifyResult.remainingCount} VERSTOSS{verifyResult.remainingCount !== 1 ? 'E' : ''} NOCH OFFEN</>}
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-2">
          <span className="flex items-center gap-1.5 text-[7px] font-mono text-[#4B5563]">
            <span className="w-2.5 h-2.5 bg-red-900/60 border-l-2 border-red-500 flex-shrink-0" /> Original-Verstöße (rot)
          </span>
          <span className="flex items-center gap-1.5 text-[7px] font-mono text-[#4B5563]">
            <span className="w-2.5 h-2.5 bg-emerald-900/30 border-l-2 border-emerald-500 flex-shrink-0" /> Korrigierte Stellen (grün)
          </span>
          <span className="text-[7px] font-mono text-[#374151]">Scroll ist synchronisiert</span>
        </div>
      </div>
    </div>
  );
}
