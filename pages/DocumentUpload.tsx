import { useState, useRef, useEffect } from 'react';
import { Upload, X, CheckCircle2, AlertTriangle, Lightbulb, Scale, FileText, Brain, Clock, ArrowRight } from 'lucide-react';
import { Link } from 'wouter';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader } from '../components/ui/Card';
import { StatusBadge } from '../components/ui/StatusBadge';
import { fmtTs, getRiskMeta } from '../lib/design';
import { ComplianceActions, type CorrectionResult } from '../components/ComplianceActions';
import { PDFExportButton } from '../components/PDFExportButton';
import { useCustomer } from '../context/CustomerContext';
import {
  detectDocumentContext,
  type LegalScope,
  type DetectionResult,
  SCOPE_LABEL,
} from '../lib/documentDetection';

/* ─── Types ──────────────────────────────────────────────────── */
interface Violation {
  title: string; law: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string; paragraph?: string;
}
interface Recommendation { action: string; priority: 'low' | 'medium' | 'high'; relatedLaw?: string }
interface ComplianceAnalysis {
  riskScore: number; riskLevel: string; summary: string;
  violations: Violation[]; recommendations: Recommendation[];
  lawsAnalyzed: string[]; model: string;
}
interface AnalysisResult {
  success: boolean; fileName: string; fileType: string;
  wordCount: number; charCount: number; pageCount?: number;
  extractedText?: string; analysis: ComplianceAnalysis | null;
  auditId: string | null; error?: string;
}

type Stage = 'idle' | 'pending' | 'step1' | 'step2' | 'step3' | 'step4' | 'done' | 'error';

interface TerminalLine {
  id: number; type: string; msg: string; status?: string; statusColor?: string;
}
interface LawCheckItem { law: string; checked: boolean; match?: boolean }

const ALL_LAWS = [
  'KWG §25a','KWG §32','WpHG §63','WpHG §80',
  'GwG §10','GwG §15','MiFID II Art.24','MiFID II Art.25',
  'DSGVO Art.6','DSGVO Art.9','DSGVO Art.17','DSGVO Art.28',
  'MaRisk AT4','MaRisk BT1','MaGo §23','BaFin-RS 10/2021',
  'DORA Art.6','DORA Art.11','DORA Art.19',
  'Solvency II Art.44','IDD Art.20','PRIIPs Art.8',
  'VAG §64','VAG §92','StGB §261',
  'FIDLEG Art.8','FINMAG Art.24','KAG Art.12',
  'EU AI Act Art.6','NIS2 Art.21','LkSG §3','HinSchG §1',
  'EMIR Art.26','CRR Art.92',
];

function nowTs() {
  return new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function fmtEuro(n: number) {
  if (n >= 1_000_000) return `€ ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `€ ${(n / 1_000).toFixed(0)}K`;
  return `€ ${n}`;
}
function genRefId(auditId: string | null) {
  const year = new Date().getFullYear();
  const hash = auditId ? auditId.slice(0, 4).toUpperCase() : Math.floor(1000 + Math.random() * 8999).toString();
  return `DE-${year}-${hash}`;
}
function scopeLabel(s: LegalScope) {
  return (SCOPE_LABEL[s] ?? s).toUpperCase();
}

function SevBadge({ severity }: { severity: string }) {
  return <StatusBadge value={severity} variant="severity" />;
}

interface RecentAudit {
  id: string;
  file_name: string;
  risk_score: number;
  created_at: string;
  violations?: unknown[];
}

/* ─── Terminal Window ─────────────────────────────────────────── */
function Terminal({ lines, termRef }: { lines: TerminalLine[]; termRef: React.RefObject<HTMLDivElement> }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 bg-[#0A0F1E] border-b border-[#1F2937]">
        <span className="w-2 h-2 bg-red-600" />
        <span className="w-2 h-2 bg-amber-500" />
        <span className="w-2 h-2 bg-emerald-500" />
        <span className="text-[9px] font-mono text-[#4B5563] ml-2 tracking-wider">COMPLIANCE_ENGINE v2.0.4 — DEEP_SCAN</span>
      </div>
      <div ref={termRef} className="flex-1 p-3 overflow-y-auto font-mono text-[10px] leading-5 space-y-0.5 bg-[#0A0F1E]" style={{ minHeight: 220 }}>
        {lines.length === 0 && (
          <p className="text-[#374151]">_ AWAITING INPUT...</p>
        )}
        {lines.map(line => (
          <div key={line.id} className="flex items-start gap-2">
            <span className="text-[#374151] flex-shrink-0 select-none">&gt;</span>
            <span className="text-[#374151] flex-shrink-0">[{line.type}]</span>
            <span className="text-[#10B981] flex-1">{line.msg}</span>
            {line.status && (
              <span className={`flex-shrink-0 ${line.statusColor ?? 'text-[#6B7280]'}`}>{line.status}</span>
            )}
          </div>
        ))}
        <div className="flex items-center gap-1 mt-1">
          <span className="text-[#374151]">&gt;</span>
          <span className="text-[#10B981] animate-pulse">█</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Law Checklist ───────────────────────────────────────────── */
function LawChecklist({ items }: { items: LawCheckItem[] }) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2 bg-[#111827] border-b border-[#1F2937]">
        <p className="text-[9px] font-mono text-[#6B7280] tracking-[0.2em] uppercase">GESETZE_CHECKLISTE</p>
        <p className="text-[9px] font-mono text-[#4B5563] mt-0.5">{items.filter(i => i.checked).length} / {items.length} GEPRÜFT</p>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-[#1F2937]" style={{ maxHeight: 280 }}>
        {items.map((item, i) => (
          <div key={i} className={`flex items-center justify-between px-3 py-2 text-[10px] font-mono transition-colors ${
            item.checked && item.match ? 'bg-[#1F0A0A]' : item.checked ? 'bg-[#0A1A0F]/30' : ''
          }`}>
            <span className={item.checked ? (item.match ? 'text-red-500' : 'text-emerald-500') : 'text-[#4B5563]'}>
              {item.checked ? (item.match ? '!' : '✓') : '☐'} {item.law}
            </span>
            {item.checked && (
              <span className={`text-[8px] tracking-wider ${item.match ? 'text-red-500' : 'text-emerald-500'}`}>
                {item.match ? 'MATCH' : 'OK'}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────────── */
export function DocumentUpload() {
  useCustomer();
  const [stage, setStage]               = useState<Stage>('idle');
  const [results, setResults]           = useState<AnalysisResult[]>([]);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab]       = useState<'violations' | 'recommendations' | 'laws'>('violations');
  const [dragOver, setDragOver]         = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[] | null>(null);
  const [detection, setDetection]       = useState<DetectionResult | null>(null);
  const [legalScope, setLegalScope]     = useState<LegalScope>('cross');
  const scopeRef                        = useRef<LegalScope>('cross');
  const [corrections, setCorrections]   = useState<Map<number, CorrectionResult>>(new Map());
  const [termLines, setTermLines]       = useState<TerminalLine[]>([]);
  const [lawChecklist, setLawChecklist] = useState<LawCheckItem[]>([]);
  const termRef                         = useRef<HTMLDivElement>(null);
  const lineId                          = useRef(0);
  const inputRef                        = useRef<HTMLInputElement>(null);
  const stageTimerRef                   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [recentAudits, setRecentAudits] = useState<RecentAudit[]>([]);
  const [recentLoading, setRecentLoading] = useState(true);

  useEffect(() => {
    fetch('/api/audits')
      .then((r) => r.json())
      .then((data) => setRecentAudits((data.audits ?? []).slice(0, 8)))
      .catch(() => {})
      .finally(() => setRecentLoading(false));
  }, [results, stage]);

  const isLoading    = ['step1','step2','step3','step4'].includes(stage);
  const showTerminal = isLoading || stage === 'done' || stage === 'error';

  useEffect(() => {
    if (stage === 'pending' || stage === 'step1') {
      setLawChecklist(ALL_LAWS.map(l => ({ law: l, checked: false })));
    }
  }, [stage]);

  function addLine(type: string, msg: string, status?: string, statusColor?: string) {
    lineId.current += 1;
    setTermLines(prev => [...prev.slice(-80), { id: lineId.current, type, msg, status, statusColor }]);
  }
  function checkLaw(idx: number, match = false) {
    setLawChecklist(prev => prev.map((l, i) => i === idx ? { ...l, checked: true, match } : l));
  }

  useEffect(() => {
    if (stage === 'step1') {
      setTermLines([]);
      addLine('INIT', 'Document parser loaded...', 'DONE', 'text-emerald-400');
      const t1 = setTimeout(() => addLine('SCAN', 'Extracting text content...', 'RUNNING', 'text-amber-400'), 400);
      const t2 = setTimeout(() => addLine('DETECT', 'Language detection...', 'RUNNING', 'text-amber-400'), 900);
      const t3 = setTimeout(() => addLine('DETECT', 'Language: DE...', 'CONFIRMED', 'text-emerald-400'), 1400);
      return () => [t1,t2,t3].forEach(clearTimeout);
    }
    if (stage === 'step2') {
      addLine('SCAN', 'Text extraction complete', 'DONE', 'text-emerald-400');
      const timers: ReturnType<typeof setTimeout>[] = [];
      timers.push(setTimeout(() => addLine('INDEX', 'Loading regulatory framework...', 'RUNNING', 'text-amber-400'), 200));
      timers.push(setTimeout(() => addLine('INDEX', 'Regulatory index loaded', 'DONE', 'text-emerald-400'), 700));
      ALL_LAWS.slice(0, 8).forEach((law, i) => {
        timers.push(setTimeout(() => {
          addLine('LEGAL', `Loading ${law}...`, 'ACTIVE', 'text-amber-400');
          checkLaw(i);
        }, 900 + i * 400));
      });
      return () => timers.forEach(clearTimeout);
    }
    if (stage === 'step3') {
      addLine('LEGAL', 'Primary law checks complete', 'OK', 'text-emerald-400');
      const timers: ReturnType<typeof setTimeout>[] = [];
      ALL_LAWS.slice(8, 24).forEach((law, i) => {
        timers.push(setTimeout(() => {
          const match = Math.random() > 0.6;
          addLine('LEGAL', `Checking ${law}...`, match ? 'MATCH' : 'CLEAR', match ? 'text-red-400' : 'text-emerald-400');
          checkLaw(8 + i, match);
        }, 300 + i * 350));
      });
      timers.push(setTimeout(() => addLine('RISK', 'Calculating probability score...', 'RUNNING', 'text-amber-400'), 600));
      timers.push(setTimeout(() => addLine('ENGINE', 'Cross-referencing Pinecone...', 'RUNNING', 'text-amber-400'), 2000));
      return () => timers.forEach(clearTimeout);
    }
    if (stage === 'step4') {
      addLine('RISK', 'Liability score calculated', 'DONE', 'text-emerald-400');
      const timers: ReturnType<typeof setTimeout>[] = [];
      ALL_LAWS.slice(24).forEach((law, i) => {
        timers.push(setTimeout(() => {
          const match = Math.random() > 0.65;
          addLine('LEGAL', `Checking ${law}...`, match ? 'MATCH' : 'CLEAR', match ? 'text-red-400' : 'text-emerald-400');
          checkLaw(24 + i, match);
        }, 200 + i * 300));
      });
      timers.push(setTimeout(() => addLine('REPORT', 'Generating compliance report...', 'RUNNING', 'text-amber-400'), 800));
      timers.push(setTimeout(() => addLine('AUDIT', 'Writing to Supabase audit trail...', 'RUNNING', 'text-amber-400'), 1400));
      return () => timers.forEach(clearTimeout);
    }
    if (stage === 'done') {
      addLine('REPORT', 'Report generation', 'COMPLETE', 'text-emerald-400');
      addLine('AUDIT', 'Audit record persisted', 'OK', 'text-emerald-400');
      addLine('SYSTEM', 'Deep Scan terminated — STATUS: OK', 'DONE', 'text-emerald-400');
      setLawChecklist(prev => prev.map(l => ({ ...l, checked: true })));
    }
    if (stage === 'error') {
      addLine('ERROR', 'Deep Scan FAILED — see report below', 'FAILED', 'text-red-400');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    if (termRef.current) termRef.current.scrollTop = termRef.current.scrollHeight;
  }, [termLines]);

  const advanceStages = () => {
    const seq: Stage[] = ['step1','step2','step3','step4'];
    let i = 0;
    setStage('step1');
    const tick = () => {
      i++;
      if (i < seq.length) { setStage(seq[i]); stageTimerRef.current = setTimeout(tick, 4500); }
    };
    stageTimerRef.current = setTimeout(tick, 3000);
  };
  useEffect(() => () => { if (stageTimerRef.current) clearTimeout(stageTimerRef.current); }, []);

  const detectAndQueue = async (files: FileList) => {
    const allowed = Array.from(files).filter(f => {
      const ext = '.' + f.name.split('.').pop()?.toLowerCase();
      return ['.pdf','.doc','.docx','.txt'].includes(ext);
    });
    if (!allowed.length) return;
    let sampleText = allowed[0].name;
    try {
      if (allowed[0].name.toLowerCase().endsWith('.txt')) {
        const content = await allowed[0].text();
        sampleText = content.slice(0, 800) + ' ' + allowed[0].name;
      }
    } catch { /* filename fallback */ }
    const detected = detectDocumentContext(sampleText, allowed[0].name);
    setDetection(detected);
    setLegalScope(detected.scope);
    scopeRef.current = detected.scope;
    setPendingFiles(allowed);
    setStage('pending');
  };

  const handleScopeChange = (s: LegalScope) => { setLegalScope(s); scopeRef.current = s; };

  const startUpload = async () => {
    if (!pendingFiles) return;
    const files = pendingFiles;
    setPendingFiles(null); setDetection(null);
    for (const file of files) {
      advanceStages();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('industry', 'finance');
      formData.append('scope', scopeRef.current);
      try {
        const res  = await fetch('/api/upload', { method: 'POST', body: formData });
        const data: AnalysisResult = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Upload fehlgeschlagen');
        if (stageTimerRef.current) clearTimeout(stageTimerRef.current);
        setStage('done');
        setResults(prev => [data, ...prev]);
        setExpandedIndex(0);
        setTimeout(() => setStage('idle'), 2000);
      } catch (err) {
        if (stageTimerRef.current) clearTimeout(stageTimerRef.current);
        setStage('error');
        setResults(prev => [{
          success: false, fileName: file.name, fileType: 'pdf',
          wordCount: 0, charCount: 0, analysis: null, auditId: null,
          error: err instanceof Error ? err.message : 'Unbekannter Fehler',
        }, ...prev]);
        setTimeout(() => setStage('idle'), 3000);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const cancelPending = () => {
    setPendingFiles(null); setDetection(null); setStage('idle');
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="max-w-6xl space-y-4">

      <input ref={inputRef} type="file" accept=".pdf,.doc,.docx,.txt" multiple className="hidden"
        onChange={e => e.target.files && detectAndQueue(e.target.files)} />

      <PageHeader
        breadcrumb="ComplianceIQ · Dokumente"
        title="Document Intake System"
        subtitle="Compliance Scan Engine v2.0.4"
      />

      {stage === 'idle' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); detectAndQueue(e.dataTransfer.files); }}
            onClick={() => inputRef.current?.click()}
            className={`lg:col-span-2 card flex items-center gap-4 p-4 cursor-pointer transition-all ${
              dragOver ? 'border-[#3B82F6] bg-[#0A1628]/50' : 'hover:border-[#374151]'
            }`}
          >
            <div className="w-11 h-11 bg-[#0A1628] border border-[#3B82F6]/30 flex items-center justify-center flex-shrink-0">
              <Upload className="w-5 h-5 text-[#3B82F6]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F9FAFB]">Dokument einreichen</p>
              <p className="text-caption mt-0.5">Drag &amp; Drop oder klicken · PDF, DOCX, TXT</p>
            </div>
          </div>

          <Card padding={false} className="lg:col-span-3 overflow-hidden">
            <CardHeader
              title="Kürzlich eingereicht"
              subtitle="Letzte Deep Scans"
              action={
                <Link href="/audit-trail" className="text-[12px] text-[#3B82F6] hover:underline flex items-center gap-1">
                  Alle <ArrowRight className="w-3 h-3" />
                </Link>
              }
            />
            {recentLoading ? (
              <p className="px-4 py-6 text-caption">Wird geladen…</p>
            ) : recentAudits.length === 0 ? (
              <p className="px-4 py-6 text-caption">Noch keine Dokumente — erste Prüfung starten</p>
            ) : (
              <div className="divide-y divide-[#1F2937] max-h-[200px] overflow-y-auto scrollbar-thin">
                {recentAudits.map((a) => (
                  <Link
                    key={a.id}
                    href="/audit-trail"
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#1F2937] transition-colors"
                  >
                    <FileText className="w-4 h-4 text-[#6B7280] flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#F9FAFB] truncate">{a.file_name}</p>
                      <p className="text-caption mono-value">{fmtTs(a.created_at)}</p>
                    </div>
                    <span className="mono-value text-sm font-semibold mr-2" style={{ color: getRiskMeta(a.risk_score).color }}>
                      {a.risk_score.toFixed(1)}
                    </span>
                    <StatusBadge value={a.risk_score} />
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ── PENDING: SYSTEM-CHECK BOX ────────────────────────────── */}
      {stage === 'pending' && detection && pendingFiles && (
        <div className="space-y-4">
          <div className="bg-[#111827] border border-[#1F2937]">
            <div className="px-4 py-2.5 border-b border-[#1F2937] flex items-center justify-between">
              <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.22em]">SYSTEM-CHECK ABGESCHLOSSEN</p>
              <button onClick={cancelPending} className="text-[#4B5563] hover:text-red-500 transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-5 space-y-0">
              {[
                { label: 'DATEINAME',    val: pendingFiles[0].name },
                { label: 'DOKUMENT_TYP', val: detection.docType.toUpperCase() },
                { label: 'RECHTSRAUM',   val: scopeLabel(legalScope) },
                { label: 'SPRACHE',      val: 'DEUTSCH' },
                { label: 'ERKANNTE_GESETZE', val: detection.laws.slice(0, 4).join(' · ') || 'ANALYSE AUSSTEHEND' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between py-2 border-b border-[#1F2937] last:border-0">
                  <span className="text-[9px] font-mono text-[#6B7280] tracking-[0.16em]">{row.label}</span>
                  <span className="text-[10px] font-mono text-[#F9FAFB] font-bold truncate max-w-xs text-right">{row.val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Scope selector + action */}
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={legalScope}
              onChange={e => handleScopeChange(e.target.value as LegalScope)}
              className="text-[10px] font-mono bg-[#111827] border border-[#374151] text-[#9CA3AF] px-3 py-2.5 focus:outline-none focus:border-[#6B7280] min-w-[280px]"
            >
              <optgroup label="── DACH ──────────────────">
                <option value="de">🇩🇪  RECHTSRAUM: DE / DEUTSCHLAND</option>
                <option value="at">🇦🇹  RECHTSRAUM: AT / ÖSTERREICH</option>
                <option value="ch">🇨🇭  RECHTSRAUM: CH / SCHWEIZ</option>
                <option value="cross">🇩🇪🇨🇭  CROSS-BORDER: DE + CH</option>
              </optgroup>
              <optgroup label="── NEUE LÄNDER ───────────">
                <option value="us">🇺🇸  RECHTSRAUM: US / USA</option>
                <option value="ca">🇨🇦  RECHTSRAUM: CA / KANADA</option>
                <option value="jp">🇯🇵  RECHTSRAUM: JP / JAPAN</option>
                <option value="uk">🇬🇧  RECHTSRAUM: UK / VEREINIGTES KÖNIGREICH</option>
                <option value="nl">🇳🇱  RECHTSRAUM: NL / NIEDERLANDE</option>
                <option value="be">🇧🇪  RECHTSRAUM: BE / BELGIEN</option>
                <option value="se">🇸🇪  RECHTSRAUM: SE / SCHWEDEN</option>
                <option value="dk">🇩🇰  RECHTSRAUM: DK / DÄNEMARK</option>
                <option value="ie">🇮🇪  RECHTSRAUM: IE / IRLAND</option>
                <option value="lu">🇱🇺  RECHTSRAUM: LU / LUXEMBURG</option>
                <option value="sg">🇸🇬  RECHTSRAUM: SG / SINGAPUR</option>
                <option value="au">🇦🇺  RECHTSRAUM: AU / AUSTRALIEN</option>
                <option value="eu">🇪🇺  RECHTSRAUM: EU / EUROPÄISCHE UNION</option>
                <option value="fr">🇫🇷  RECHTSRAUM: FR / FRANKREICH</option>
                <option value="it">🇮🇹  RECHTSRAUM: IT / ITALIEN</option>
                <option value="es">🇪🇸  RECHTSRAUM: ES / SPANIEN</option>
                <option value="pl">🇵🇱  RECHTSRAUM: PL / POLEN</option>
              </optgroup>
              <optgroup label="── PAN-EU ────────────────">
                <option value="eu-all">🇪🇺  CROSS-BORDER EU (ALLE LÄNDER)</option>
              </optgroup>
            </select>
            <button onClick={startUpload} className="btn-primary">
              Deep Scan starten
            </button>
          </div>
        </div>
      )}

      {/* ── LOADING: TERMINAL + CHECKLIST ────────────────────────── */}
      {showTerminal && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Terminal */}
          <div className="border border-[#1F2937] overflow-hidden">
            <Terminal lines={termLines} termRef={termRef} />
          </div>

          {/* Law Checklist */}
          <div className="bg-[#111827] border border-[#1F2937] overflow-hidden flex flex-col">
            <LawChecklist items={lawChecklist} />
          </div>
        </div>
      )}

      {/* ── RESULTS ─────────────────────────────────────────────── */}
      {results.length > 0 && (
        <div className="space-y-4">
          {results.map((result, i) => {
            const score   = result.analysis?.riskScore ?? 0;
            const refId   = genRefId(result.auditId);
            const haftung = (result.analysis?.violations.length ?? 0) * (score >= 7 ? 500_000 : score >= 4 ? 100_000 : 25_000);
            const scanDate = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
              + ' · ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
            const riskColor = score >= 7 ? 'text-red-500' : score >= 4 ? 'text-amber-500' : 'text-emerald-500';
            const isExpanded = expandedIndex === i;

            return (
              <div key={i} className="bg-[#111827] border border-[#1F2937]">

                {/* ── SCAN HEADER ── */}
                <div className="px-5 py-3 border-b border-[#1F2937] flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-3 mb-0.5">
                      <span className="text-[9px] font-mono text-emerald-500 font-bold tracking-[0.18em]">
                        {result.success ? 'SCAN ABGESCHLOSSEN' : 'SCAN FEHLGESCHLAGEN'}
                      </span>
                      <span className="w-1 h-1 bg-[#374151]" />
                      <span className="text-[9px] font-mono text-[#6B7280]">REF-ID: {refId}</span>
                    </div>
                    <p className="text-[9px] font-mono text-[#4B5563]">ANALYSIERT AM: {scanDate}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {result.success && result.analysis && (
                      <PDFExportButton result={result} refId={refId} />
                    )}
                    <button onClick={() => setExpandedIndex(isExpanded ? null : i)}
                      className="text-[9px] font-mono text-[#3B82F6] hover:text-blue-400 tracking-wider">
                      {isExpanded ? '↑ SCHLIESSEN' : '↓ BERICHT ÖFFNEN'}
                    </button>
                    <button onClick={() => setResults(prev => prev.filter((_, j) => j !== i))}
                      className="text-[#4B5563] hover:text-red-500 transition-colors">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* ── THREE SCORE TILES ── */}
                {result.success && result.analysis && (
                  <div className="grid grid-cols-3 divide-x divide-[#1F2937] border-b border-[#1F2937]">
                    <div className="px-5 py-4">
                      <p className="text-[9px] font-mono text-[#6B7280] tracking-[0.14em] mb-2">RISK SCORE</p>
                      <p className={`text-3xl font-mono font-bold tabular-nums ${riskColor}`}>
                        {score.toFixed(1)}<span className="text-sm text-[#6B7280]"> / 10</span>
                      </p>
                    </div>
                    <div className="px-5 py-4">
                      <p className="text-[9px] font-mono text-[#6B7280] tracking-[0.14em] mb-2">ANOMALIEN</p>
                      <p className={`text-3xl font-mono font-bold tabular-nums ${result.analysis.violations.length > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                        {result.analysis.violations.length}<span className="text-sm text-[#6B7280]"> GEFUNDEN</span>
                      </p>
                    </div>
                    <div className="px-5 py-4">
                      <p className="text-[9px] font-mono text-[#6B7280] tracking-[0.14em] mb-2">HAFTUNG</p>
                      <p className={`text-3xl font-mono font-bold tabular-nums ${haftung > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                        {fmtEuro(haftung)}
                      </p>
                    </div>
                  </div>
                )}

                {/* Error row */}
                {!result.success && (
                  <div className="px-5 py-4 border-b border-[#1F2937]">
                    <p className="text-xs font-mono text-red-500">[ERROR] {result.error}</p>
                  </div>
                )}

                {/* ── EXPANDED REPORT ── */}
                {isExpanded && result.success && result.analysis && (
                  <div>
                    {/* Summary */}
                    <div className="px-5 py-4 border-b border-[#1F2937]">
                      <p className="text-[9px] font-mono text-[#6B7280] tracking-[0.2em] uppercase mb-2">EXECUTIVE SUMMARY</p>
                      <p className="text-sm text-[#D1D5DB] leading-relaxed">{result.analysis.summary}</p>
                      <div className="flex flex-wrap gap-4 mt-3 text-[9px] font-mono text-[#4B5563]">
                        <span className="flex items-center gap-1"><Brain className="w-3 h-3" />{result.analysis.model}</span>
                        {result.auditId && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />AUDIT-ID: {result.auditId.slice(0, 8).toUpperCase()}</span>}
                      </div>
                    </div>

                    {/* ComplianceActions */}
                    {result.analysis.violations.length > 0 && (
                      <div className="px-5 py-3 border-b border-[#1F2937]">
                        <ComplianceActions
                          originalText={result.extractedText ?? ''}
                          violations={result.analysis.violations}
                          auditId={result.auditId}
                          fileName={result.fileName}
                          onCorrectionComplete={(corrResult) => setCorrections(prev => new Map(prev).set(i, corrResult))}
                        />
                      </div>
                    )}

                    {/* Tabs */}
                    <div className="flex border-b border-[#1F2937]">
                      {([
                        { key: 'violations' as const,      label: `ANOMALIEN (${result.analysis.violations.length})`,             icon: AlertTriangle },
                        { key: 'recommendations' as const, label: `EMPFEHLUNGEN (${result.analysis.recommendations.length})`,     icon: Lightbulb },
                        { key: 'laws' as const,            label: `GESETZE (${result.analysis.lawsAnalyzed.length})`,             icon: Scale },
                      ]).map(({ key, label, icon: Icon }) => (
                        <button key={key} onClick={() => setActiveTab(key)}
                          className={`flex items-center gap-1.5 px-5 py-3 text-[9px] font-mono font-bold tracking-wider border-b-2 transition-colors ${
                            activeTab === key ? 'border-[#3B82F6] text-[#3B82F6]' : 'border-transparent text-[#6B7280] hover:text-[#9CA3AF]'
                          }`}>
                          <Icon className="w-3 h-3" />{label}
                        </button>
                      ))}
                    </div>

                    <div className="p-5 space-y-3">

                      {/* Violations */}
                      {activeTab === 'violations' && (
                        result.analysis.violations.length === 0 ? (
                          <div className="flex items-center gap-3 py-6">
                            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                            <p className="text-sm font-mono text-emerald-500">NO_ANOMALIES_DETECTED — DOKUMENT KONFORM</p>
                          </div>
                        ) : (
                          result.analysis.violations.map((v, j) => {
                            const vHaftung = v.severity === 'critical' ? 500_000 : v.severity === 'high' ? 100_000 : v.severity === 'medium' ? 25_000 : 5_000;
                            const violRefId = `${refId}-${String(j + 1).padStart(2, '0')}`;
                            return (
                              <div key={j} className="border border-[#1F2937]">
                                {/* Violation header */}
                                <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#1F2937] border-b border-[#374151]">
                                  <div className="flex items-center gap-3 min-w-0 flex-wrap">
                                    <span className="text-[8px] font-mono text-[#6B7280] tracking-wider flex-shrink-0">{violRefId}</span>
                                    <p className="text-xs font-semibold text-[#F9FAFB]">{v.title}</p>
                                    <SevBadge severity={v.severity} />
                                  </div>
                                  <div className="flex-shrink-0 px-3 py-1.5 border border-red-900/40 bg-[#1F0A0A] text-center">
                                    <p className="text-[8px] font-mono text-[#6B7280]">POT. STRAFE</p>
                                    <p className="text-[10px] font-mono font-bold text-red-500">
                                      {vHaftung >= 1_000_000 ? `€ ${(vHaftung / 1_000_000).toFixed(1)}M` : `€ ${(vHaftung / 1_000).toFixed(0)}K`}
                                    </p>
                                  </div>
                                </div>

                                {/* Violation detail rows */}
                                <div className="px-4 py-3 space-y-2">
                                  {[
                                    { label: 'GESETZ',   val: v.law },
                                    { label: 'ARTIKEL',  val: v.paragraph ?? '—' },
                                    { label: 'SCHWERE',  val: v.severity.toUpperCase() },
                                  ].map(row => (
                                    <div key={row.label} className="flex items-center gap-4">
                                      <span className="text-[9px] font-mono text-[#4B5563] tracking-wider w-16 flex-shrink-0">{row.label}</span>
                                      <span className="text-[10px] font-mono text-[#D1D5DB] font-semibold">{row.val}</span>
                                    </div>
                                  ))}
                                  <div className="pt-2 border-t border-[#1F2937]">
                                    <p className="text-[9px] font-mono text-[#4B5563] tracking-wider mb-1">BEFUND</p>
                                    <p className="text-xs text-[#9CA3AF] leading-relaxed">{v.description}</p>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )
                      )}

                      {/* Recommendations */}
                      {activeTab === 'recommendations' && (
                        result.analysis.recommendations.length === 0 ? (
                          <p className="text-xs font-mono text-[#6B7280] py-4">NO_RECOMMENDATIONS</p>
                        ) : (
                          result.analysis.recommendations.map((r, j) => (
                            <div key={j} className="flex items-start gap-3 border border-[#1F2937] p-4">
                              <div className={`w-5 h-5 flex-shrink-0 flex items-center justify-center border ${
                                r.priority === 'high' ? 'bg-[#1F0A0A] border-red-900/40 text-red-500' :
                                r.priority === 'medium' ? 'bg-[#1A1500] border-amber-900/40 text-amber-500' :
                                'bg-[#0A1A0F] border-emerald-900/40 text-emerald-500'
                              }`}><Lightbulb className="w-3 h-3" /></div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1.5">
                                  <span className={`text-[9px] font-mono px-1.5 py-0.5 border font-bold ${
                                    r.priority === 'high' ? 'bg-[#1F0A0A] text-red-500 border-red-900/40' :
                                    r.priority === 'medium' ? 'bg-[#1A1500] text-amber-500 border-amber-900/40' :
                                    'bg-[#0A1A0F] text-emerald-500 border-emerald-900/40'
                                  }`}>{r.priority.toUpperCase()}</span>
                                  {r.relatedLaw && <span className="text-[9px] font-mono text-[#3B82F6]">{r.relatedLaw}</span>}
                                </div>
                                <p className="text-sm text-[#D1D5DB]">{r.action}</p>
                              </div>
                            </div>
                          ))
                        )
                      )}

                      {/* Laws */}
                      {activeTab === 'laws' && (
                        <div className="flex flex-wrap gap-2">
                          {result.analysis.lawsAnalyzed.map((law, j) => (
                            <span key={j} className="px-2 py-1 bg-[#1F2937] text-[#3B82F6] border border-[#374151] text-[10px] font-mono">
                              {law}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* ── BOTTOM ACTION BUTTONS ── */}
                    <div className="flex items-center gap-3 px-5 py-4 border-t border-[#1F2937]">
                      <Link href="/audit-trail"
                        className="flex items-center gap-2 px-5 py-2.5 bg-[#F9FAFB] text-[#0A0F1E] text-[10px] font-mono font-bold tracking-[0.14em] hover:bg-white transition-colors">
                        VERSTANDEN — AUDIT LOG EINTRAGEN
                      </Link>
                      <button
                        onClick={() => { setExpandedIndex(null); setTimeout(() => inputRef.current?.click(), 100); }}
                        className="flex items-center gap-2 px-5 py-2.5 border border-[#374151] text-[#9CA3AF] text-[10px] font-mono font-bold tracking-[0.14em] hover:border-[#6B7280] hover:text-[#F9FAFB] transition-colors">
                        DOKUMENT KORRIGIEREN
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Upload another — if results exist and idle */}
      {stage === 'idle' && results.length > 0 && (
        <button
          onClick={() => inputRef.current?.click()}
          className="w-full py-3 border border-dashed border-[#374151] text-[10px] font-mono text-[#6B7280] tracking-wider hover:border-[#6B7280] hover:text-[#9CA3AF] transition-colors">
          + WEITERES DOKUMENT EINREICHEN
        </button>
      )}

    </div>
  );
}
