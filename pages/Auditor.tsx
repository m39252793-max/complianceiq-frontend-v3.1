import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload, FileText, CheckCircle2, AlertTriangle, Clock, X,
  ChevronRight, Scale, Brain, Zap, FileX, Star, StarOff,
  Tag, UserCheck, Calendar, Shield, MessageSquare, Download,
  Search, Filter, CheckSquare, Square, ChevronDown, Send,
  Trash2, History as HistoryIcon, Wand2, Diff, BookOpen,
} from 'lucide-react';
import { useWorkflow, type WorkflowStatus, type Priority } from '../context/WorkflowContext';
import { CommentThread } from '../components/CommentThread';
import { FourEyesModal } from '../components/FourEyesModal';
import { ScanTerminal, type TerminalLine, type TerminalLineType } from '../components/ScanTerminal';
import { SplitScreenViewer } from '../components/SplitScreenViewer';
import { LawRefBtn } from '../components/LawTextModal';

/* ─── Types ──────────────────────────────────────────────────── */
interface Violation {
  title: string; law: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string; paragraph?: string;
}
interface Recommendation { action: string; priority: string; relatedLaw?: string }
interface Analysis {
  riskScore: number; riskLevel: string; summary: string;
  violations: Violation[]; recommendations: Recommendation[];
  lawsAnalyzed: string[]; model: string;
}
interface AuditorDoc {
  uid: string; filename: string;
  status: 'queued' | 'analyzing' | 'done' | 'error';
  extractedText?: string; analysis?: Analysis;
  auditId?: string | null; errorMsg?: string;
}
type PolicyType = 'brand_guidelines' | 'compliance_rules' | 'legal_decisions' | 'forbidden_phrases' | 'department_rules' | 'other';
interface InternalViolation {
  title: string; policy: string; policyType: PolicyType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string; reference?: string; source: 'internal';
}
const POLICY_TYPE_LABELS: Record<PolicyType, string> = {
  brand_guidelines:  'Brand',
  compliance_rules:  'Compliance',
  legal_decisions:   'Urteil',
  forbidden_phrases: 'Verboten',
  department_rules:  'Abteilung',
  other:             'Sonstige',
};

let uidCounter = 0;
function uid() { return `doc-${++uidCounter}-${Date.now()}`; }

/* ─── Constants ───────────────────────────────────────────────── */
const WORKFLOW_STATES: WorkflowStatus[] = [
  'EINGEGANGEN', 'ZUGEWIESEN', 'IN_PRUEFUNG', 'ESKALIERT', 'GENEHMIGT', 'ABGELEHNT', 'ARCHIVIERT',
];

const STATUS_TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  EINGEGANGEN: ['ZUGEWIESEN', 'ESKALIERT', 'ARCHIVIERT'],
  ZUGEWIESEN:  ['IN_PRUEFUNG', 'ESKALIERT', 'ARCHIVIERT'],
  IN_PRUEFUNG: ['GENEHMIGT', 'ABGELEHNT', 'ESKALIERT'],
  ESKALIERT:   ['IN_PRUEFUNG', 'ABGELEHNT'],
  GENEHMIGT:   ['ARCHIVIERT'],
  ABGELEHNT:   ['IN_PRUEFUNG', 'ARCHIVIERT'],
  ARCHIVIERT:  [],
};

const STATUS_COLORS: Record<WorkflowStatus, string> = {
  EINGEGANGEN: 'text-blue-400 border-blue-900/50 bg-[#0A1628]',
  ZUGEWIESEN:  'text-cyan-400 border-cyan-900/50 bg-[#051A1A]',
  IN_PRUEFUNG: 'text-amber-400 border-amber-900/50 bg-[#1A1500]',
  ESKALIERT:   'text-red-500 border-red-900/60 bg-[#1F0A0A]',
  GENEHMIGT:   'text-emerald-500 border-emerald-900/50 bg-[#0A1A0F]',
  ABGELEHNT:   'text-red-400 border-red-900/40 bg-[#1A0A0A]',
  ARCHIVIERT:  'text-[#6B7280] border-[#374151] bg-[#111827]',
};

const PRIORITY_COLORS: Record<Priority, string> = {
  critical: 'text-red-500 bg-[#1F0A0A] border-red-900/50',
  high:     'text-orange-500 bg-[#1A0A00] border-orange-900/50',
  medium:   'text-amber-500 bg-[#1A1500] border-amber-900/50',
  low:      'text-emerald-500 bg-[#0A1A0F] border-emerald-900/50',
};

const ASSIGNEES = ['', 'M. Schmidt', 'K. Müller', 'L. Weber', 'T. Fischer', 'Dr. Bauer'];

/* ─── Helpers ─────────────────────────────────────────────────── */
function riskColor(score: number) {
  if (score >= 7) return 'text-red-500';
  if (score >= 4) return 'text-amber-500';
  return 'text-emerald-500';
}
function riskBadge(score: number) {
  if (score >= 7) return 'bg-[#1F0A0A] text-red-500 border-red-900/50';
  if (score >= 4) return 'bg-[#1A1500] text-amber-500 border-amber-900/50';
  return 'bg-[#0A1A0F] text-emerald-500 border-emerald-900/50';
}
function riskLabel(score: number) {
  if (score >= 7) return 'KRITISCH';
  if (score >= 4) return 'ERHÖHT';
  return 'KONFORM';
}
function sevBadgeCls(sev: string) {
  return {
    critical: 'bg-[#1F0A0A] text-red-500 border-red-900/50',
    high:     'bg-[#1A0A00] text-orange-500 border-orange-900/50',
    medium:   'bg-[#1A1500] text-amber-500 border-amber-900/50',
    low:      'bg-[#0A1A0F] text-emerald-500 border-emerald-900/50',
  }[sev] ?? 'bg-[#1F2937] text-[#9CA3AF] border-[#374151]';
}
function buildHighlightedHtml(text: string, violation: Violation | null): string {
  if (!violation || !text) return escapeHtml(text);
  const keywords = [...violation.title.split(/\s+/), ...violation.description.split(/\s+/)]
    .map(w => w.replace(/[^a-zA-ZäöüÄÖÜß]/g, '')).filter(w => w.length > 5).slice(0, 12);
  const paragraphs = text.split(/\n+/);
  return paragraphs.map(para => {
    const hit = keywords.some(kw => para.toLowerCase().includes(kw.toLowerCase()));
    const escaped = escapeHtml(para);
    if (hit && para.trim()) {
      return `<span style="background:#7f1d1d44;border-left:3px solid #ef4444;padding-left:6px;display:block;border-radius:0">${escaped}</span>`;
    }
    return `<span>${escaped}</span>`;
  }).join('<br/>');
}
function escapeHtml(s: string) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function fmtDeadline(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' })
    + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

/* ─── Status Icon ─────────────────────────────────────────────── */
function StatusIcon({ status, score }: { status: AuditorDoc['status']; score?: number }) {
  if (status === 'queued')    return <Clock className="w-3.5 h-3.5 text-[#6B7280]" />;
  if (status === 'analyzing') return <div className="w-3.5 h-3.5 border-2 border-[#3B82F6] border-t-transparent animate-spin" />;
  if (status === 'error')     return <FileX className="w-3.5 h-3.5 text-red-500" />;
  if (score && score >= 7)    return <AlertTriangle className="w-3.5 h-3.5 text-red-500" />;
  if (score && score >= 4)    return <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />;
  return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />;
}

/* ─── SLA Timer ───────────────────────────────────────────────── */
function SLATimer({ uid }: { uid: string }) {
  const { getSLAStatus } = useWorkflow();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  const { hoursLeft, isBreached } = getSLAStatus(uid);
  if (isBreached) return (
    <span className="text-[8px] font-mono font-bold text-red-500 flex items-center gap-0.5">
      <Clock className="w-2.5 h-2.5" /> ÜBERFÄLLIG
    </span>
  );
  return (
    <span className={`text-[8px] font-mono ${hoursLeft <= 4 ? 'text-amber-500' : 'text-[#4B5563]'}`}>
      <Clock className="w-2.5 h-2.5 inline mr-0.5" />
      {hoursLeft}h
    </span>
  );
}

/* ─── Search Bar ──────────────────────────────────────────────── */
function SearchBar({ docs, onFilter }: { docs: AuditorDoc[]; onFilter: (ids: Set<string>) => void }) {
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<WorkflowStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'ALL'>('ALL');
  const { docs: wfDocs } = useWorkflow();
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const query = q.toLowerCase().trim();
    const filtered = docs.filter(doc => {
      const meta = wfDocs[doc.uid];
      const matchText = !query
        || doc.filename.toLowerCase().includes(query)
        || doc.extractedText?.toLowerCase().includes(query)
        || doc.analysis?.violations?.some(v => v.title.toLowerCase().includes(query) || v.law.toLowerCase().includes(query))
        || meta?.eingangId?.toLowerCase().includes(query)
        || meta?.assignee?.toLowerCase().includes(query)
        || meta?.tags?.some(t => t.toLowerCase().includes(query));
      const matchStatus = statusFilter === 'ALL' || meta?.status === statusFilter;
      const matchPriority = priorityFilter === 'ALL' || meta?.priority === priorityFilter;
      return matchText && matchStatus && matchPriority;
    });
    onFilter(new Set(filtered.map(d => d.uid)));
  }, [q, statusFilter, priorityFilter, docs, wfDocs]);

  return (
    <div className="border-b border-[#1F2937] bg-[#0A0F1E]">
      <div className="flex items-center gap-2 px-3 py-2">
        <Search className="w-3 h-3 text-[#4B5563] flex-shrink-0" />
        <input
          value={q} onChange={e => setQ(e.target.value)}
          placeholder="Volltext, Eingangs-ID, Bearbeiter, Tag..."
          className="flex-1 bg-transparent text-[10px] font-mono text-[#D1D5DB] placeholder:text-[#374151] focus:outline-none min-w-0"
        />
        <button onClick={() => setShowFilters(v => !v)} title="Filter"
          className={`text-[#4B5563] hover:text-[#9CA3AF] transition-colors flex-shrink-0 ${showFilters ? 'text-[#9CA3AF]' : ''}`}>
          <Filter className="w-3 h-3" />
        </button>
      </div>
      {showFilters && (
        <div className="flex gap-2 px-3 pb-2">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as WorkflowStatus | 'ALL')}
            className="flex-1 bg-[#111827] border border-[#1F2937] text-[8px] font-mono text-[#6B7280] px-1.5 py-1 focus:outline-none">
            <option value="ALL">ALLE STATUS</option>
            {WORKFLOW_STATES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value as Priority | 'ALL')}
            className="flex-1 bg-[#111827] border border-[#1F2937] text-[8px] font-mono text-[#6B7280] px-1.5 py-1 focus:outline-none">
            <option value="ALL">ALLE PRIO</option>
            {(['critical','high','medium','low'] as Priority[]).map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}

/* ─── Bulk Action Bar ─────────────────────────────────────────── */
function BulkActionBar({ selectedUIDs, allUIDs, onClose }: { selectedUIDs: Set<string>; allUIDs: string[]; onClose: () => void }) {
  const { bulkSetStatus, bulkSetAssignee, selectAll, clearSelection } = useWorkflow();
  const [assignee, setAssignee] = useState('');
  const [status, setStatus] = useState<WorkflowStatus | ''>('');
  const count = selectedUIDs.size;

  function applyStatus() {
    if (!status) return;
    bulkSetStatus(Array.from(selectedUIDs), status as WorkflowStatus);
    setStatus('');
  }
  function applyAssignee() {
    if (!assignee) return;
    bulkSetAssignee(Array.from(selectedUIDs), assignee);
    setAssignee('');
  }

  return (
    <div className="px-3 py-2 border-b border-[#374151] bg-[#1F2937] flex items-center gap-2 flex-wrap">
      <span className="text-[9px] font-mono text-[#9CA3AF]">{count} AUSGEWÄHLT</span>
      <button onClick={() => selectAll(allUIDs)} className="text-[8px] font-mono text-[#6B7280] hover:text-[#9CA3AF]">ALLE</button>
      <button onClick={clearSelection} className="text-[8px] font-mono text-[#6B7280] hover:text-red-500"><X className="w-3 h-3" /></button>
      <div className="flex items-center gap-1 ml-auto">
        <select value={status} onChange={e => setStatus(e.target.value as WorkflowStatus | '')}
          className="bg-[#0A0F1E] border border-[#374151] text-[8px] font-mono text-[#6B7280] px-1.5 py-1 focus:outline-none">
          <option value="">Status...</option>
          {WORKFLOW_STATES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button onClick={applyStatus} disabled={!status}
          className="px-2 py-1 bg-[#374151] text-[8px] font-mono text-[#9CA3AF] hover:bg-[#4B5563] disabled:opacity-30 transition-colors">
          OK
        </button>
        <select value={assignee} onChange={e => setAssignee(e.target.value)}
          className="bg-[#0A0F1E] border border-[#374151] text-[8px] font-mono text-[#6B7280] px-1.5 py-1 focus:outline-none ml-1">
          <option value="">Bearbeiter...</option>
          {ASSIGNEES.filter(Boolean).map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <button onClick={applyAssignee} disabled={!assignee}
          className="px-2 py-1 bg-[#374151] text-[8px] font-mono text-[#9CA3AF] hover:bg-[#4B5563] disabled:opacity-30 transition-colors">
          OK
        </button>
      </div>
    </div>
  );
}

/* ─── Intelligence Panel Tabs ────────────────────────────────── */
type IntelTab = 'analysis' | 'workflow' | 'comments' | 'history';

/* ─── Export CSV ─────────────────────────────────────────────── */
function exportCsv(docs: AuditorDoc[], wfDocs: Record<string, import('../context/WorkflowContext').WorkflowMeta>) {
  const cols = ['EINGANGS-ID','DATEI','STATUS','PRIORITÄT','BEARBEITER','FRIST','RISK_SCORE','ANOMALIEN'];
  const rows = docs.filter(d => d.status === 'done').map(d => {
    const m = wfDocs[d.uid];
    return [
      m?.eingangId ?? '',
      d.filename,
      m?.status ?? '',
      m?.priority?.toUpperCase() ?? '',
      m?.assignee ?? '',
      m?.deadline ? new Date(m.deadline).toLocaleDateString('de-DE') : '',
      d.analysis?.riskScore?.toFixed(1) ?? '',
      String(d.analysis?.violations?.length ?? 0),
    ];
  });
  const csv = [cols, ...rows].map(r => r.map(c => `"${c}"`).join(';')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url;
  a.download = `compliance-queue-${new Date().toISOString().slice(0,10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
}

/* ─── Main Page ───────────────────────────────────────────────── */
export function Auditor() {
  const [docs, setDocs] = useState<AuditorDoc[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeViolation, setActiveViolation] = useState<Violation | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [intelTab, setIntelTab] = useState<IntelTab>('analysis');
  const [showFourEyes, setShowFourEyes] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);
  const [filteredUIDs, setFilteredUIDs] = useState<Set<string> | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const [correctedTexts, setCorrectedTexts] = useState<Record<string, { text: string; summary: string[]; count: number }>>({});
  const [showCorrected, setShowCorrected] = useState<Record<string, boolean>>({});
  const [internalViolations, setInternalViolations] = useState<Record<string, InternalViolation[]>>({});
  const [checkingInternal, setCheckingInternal] = useState<Record<string, boolean>>({});
  const [terminalOpen, setTerminalOpen]   = useState(false);
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([]);
  const [terminalScanning, setTerminalScanning] = useState(false);
  const terminalTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const scanStartRef   = useRef<number>(0);
  const fileInputRef   = useRef<HTMLInputElement>(null);

  /* ── Split-Screen / Auto-Correct ──────────────────────────────── */
  const [scanMode, setScanMode] = useState<'show_errors' | 'auto_correct'>('show_errors');
  const scanModeRef = useRef<'show_errors' | 'auto_correct'>('show_errors');
  interface SplitScreenData {
    correctedText: string; changesSummary: string[]; changesCount: number;
    originalText: string; originalHtml: string; violations: Violation[];
    fileName: string; originalAnalysis: Analysis;
  }
  const [splitScreenData, setSplitScreenData] = useState<SplitScreenData | null>(null);

  function changeScanMode(mode: 'show_errors' | 'auto_correct') {
    setScanMode(mode);
    scanModeRef.current = mode;
  }

  const workflow = useWorkflow();
  const { docs: wfDocs, selectedUIDs, toggleSelect, clearSelection, setStatus, setPriority, setAssignee, setDeadline, toggleFavorite, addTag, removeTag } = workflow;

  const selectedDoc = docs.find(d => d.uid === selectedId) ?? null;
  const selectedMeta = selectedId ? wfDocs[selectedId] : null;

  const visibleDocs = filteredUIDs
    ? docs.filter(d => filteredUIDs.has(d.uid))
    : docs;

  /* ── Register doc in workflow when done ──────────────────────── */
  useEffect(() => {
    docs.forEach(doc => {
      if (doc.status === 'done' && !wfDocs[doc.uid]) {
        const priority: Priority = doc.analysis && doc.analysis.riskScore >= 7 ? 'critical'
          : doc.analysis && doc.analysis.riskScore >= 4 ? 'high' : 'medium';
        workflow.registerDoc(doc.uid, doc.filename, priority);
      }
    });
  }, [docs, wfDocs, workflow]);

  /* ── Terminal helpers ────────────────────────────────────────── */
  function tNow(): string {
    const elapsed = Math.floor((Date.now() - scanStartRef.current) / 1000);
    const m = Math.floor(elapsed / 60);
    const s = elapsed % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function pushLine(text: string, type: TerminalLineType = 'info') {
    setTerminalLines(prev => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, ts: tNow(), text, type },
    ]);
  }

  function clearTerminalTimers() {
    terminalTimers.current.forEach(clearTimeout);
    terminalTimers.current = [];
  }

  function scheduleLines(steps: Array<{ delay: number; text: string; type?: TerminalLineType }>) {
    steps.forEach(({ delay, text, type = 'info' }) => {
      const id = setTimeout(() => pushLine(text, type), delay);
      terminalTimers.current.push(id);
    });
  }

  /* ── File upload ─────────────────────────────────────────────── */
  const addFiles = useCallback(async (files: FileList | File[]) => {
    const newDocs: AuditorDoc[] = Array.from(files).map(f => ({
      uid: uid(), filename: f.name, status: 'queued' as const,
    }));
    setDocs(prev => [...prev, ...newDocs]);

    for (let i = 0; i < newDocs.length; i++) {
      const doc  = newDocs[i];
      const file = Array.from(files)[i];
      setDocs(prev => prev.map(d => d.uid === doc.uid ? { ...d, status: 'analyzing' } : d));

      /* ── Open Terminal & schedule progress messages ─────────── */
      clearTerminalTimers();
      scanStartRef.current = Date.now();
      setTerminalLines([]);
      setTerminalOpen(true);
      setTerminalScanning(true);

      const fileExt = file.name.split('.').pop()?.toUpperCase() ?? 'DOC';
      scheduleLines([
        { delay: 0,     text: `Dokument "${file.name}" wird hochgeladen...`,           type: 'info'    },
        { delay: 1200,  text: `Dateiformat erkannt: ${fileExt}`,                       type: 'dim'     },
        { delay: 2400,  text: 'Text wird extrahiert...',                               type: 'info'    },
        { delay: 3800,  text: 'Seitenanzahl wird ermittelt...',                        type: 'dim'     },
        { delay: 5200,  text: 'Dokumenttyp wird erkannt...',                           type: 'info'    },
        { delay: 6400,  text: 'Rechtsraum wird analysiert...',                         type: 'info'    },
        { delay: 7600,  text: 'Jurisdiction-Mapping wird durchgeführt...',             type: 'dim'     },
        { delay: 8600,  text: 'Prüfe gegen DSGVO / GDPR...',                          type: 'dim'     },
        { delay: 9300,  text: 'Prüfe gegen MiFID II / MaRisk...',                     type: 'dim'     },
        { delay: 10000, text: 'Prüfe gegen HWG / AMG...',                             type: 'dim'     },
        { delay: 10700, text: 'Prüfe gegen GwG / AML...',                             type: 'dim'     },
        { delay: 11400, text: 'Prüfe gegen KWG / WpHG...',                            type: 'dim'     },
        { delay: 12100, text: 'Prüfe gegen 21 Länder-Jurisdiktionen...',              type: 'dim'     },
        { delay: 13000, text: 'Prüfe gegen Corporate Memory / interne Richtlinien...', type: 'system' },
        { delay: 14200, text: 'Risiko-Score wird berechnet...',                        type: 'info'    },
        { delay: 15000, text: 'Compliance-Bericht wird erstellt...',                   type: 'info'    },
        { delay: 16000, text: 'Finale Validierung...',                                 type: 'dim'     },
      ]);

      const fd = new FormData();
      fd.append('file', file);
      fd.append('industry', 'finance');
      fd.append('scope', 'cross');

      try {
        const res  = await fetch('/api/upload', { method: 'POST', body: fd });
        const data = await res.json();
        if (!res.ok || data.error) throw new Error(data.error ?? 'API-Fehler');

        /* ── Terminal: success summary ──────────────────────── */
        clearTerminalTimers();
        const vCount    = data.analysis?.violations?.length ?? 0;
        const riskScore = data.analysis?.riskScore?.toFixed(1) ?? '?';
        const pages     = data.pageCount ?? '?';
        const words     = data.wordCount ? `${data.wordCount.toLocaleString('de-DE')} Wörter` : '';
        const elapsed   = ((Date.now() - scanStartRef.current) / 1000).toFixed(1);
        const isAutoCorrect = scanModeRef.current === 'auto_correct';

        setTimeout(() => {
          pushLine(`Dokument verarbeitet: ${pages} Seiten${words ? ' · ' + words : ''}`, 'success');
          setTimeout(() => {
            if (vCount === 0) {
              pushLine(`✅ Scan abgeschlossen — KEINE Verstöße gefunden`, 'success');
            } else {
              pushLine(`⚠ Scan abgeschlossen — ${vCount} Verstoß${vCount !== 1 ? 'e' : ''} gefunden`, 'error');
            }
            setTimeout(() => {
              pushLine(`─── Risiko-Score: ${riskScore}/10  ·  Dauer: ${elapsed}s ───`, 'dim');
              if (!isAutoCorrect) setTerminalScanning(false);
            }, 300);
          }, 250);
        }, 100);

        setDocs(prev => prev.map(d => d.uid === doc.uid ? {
          ...d, status: 'done',
          extractedText: data.extractedText ?? '',
          analysis: data.analysis,
          auditId: data.auditId ?? null,
        } : d));
        setSelectedId(doc.uid);
        setActiveViolation(null);
        // Auto-check against internal KB (fire and forget — non-blocking)
        if (data.extractedText) {
          runInternalCheck(doc.uid, data.extractedText);
        }

        /* ── Auto-Korrektur-Modus ─────────────────────────── */
        if (isAutoCorrect && data.extractedText && data.analysis) {
          setTimeout(async () => {
            pushLine('━━━ KI-KORREKTUR WIRD GESTARTET ━━━', 'system');
            setTimeout(() => pushLine('Alle Compliance-Verstöße werden automatisch behoben...', 'info'), 400);
            setTimeout(() => pushLine('Gesetzeskonforme Formulierungen werden eingesetzt...', 'dim'), 1400);
            setTimeout(() => pushLine('Vertragsstruktur wird optimiert...', 'dim'), 2600);
            try {
              const corrRes  = await fetch('/api/correct-document', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  text: data.extractedText,
                  violations: data.analysis.violations,
                  fileName: file.name,
                }),
              });
              const corrData = await corrRes.json();
              if (!corrRes.ok || corrData.error) throw new Error(corrData.message ?? 'Korrektur-Fehler');
              pushLine(`✅ ${corrData.changesCount ?? 0} Korrekturen abgeschlossen`, 'success');
              setTimeout(() => {
                pushLine('Split-Screen wird geöffnet...', 'dim');
                setTimeout(() => {
                  setTerminalScanning(false);
                  setTimeout(() => setTerminalOpen(false), 600);
                  setSplitScreenData({
                    correctedText:    corrData.correctedText,
                    changesSummary:   corrData.changesSummary ?? [],
                    changesCount:     corrData.changesCount ?? 0,
                    originalText:     data.extractedText!,
                    originalHtml:     buildHighlightedHtml(data.extractedText!, null),
                    violations:       data.analysis.violations,
                    fileName:         file.name,
                    originalAnalysis: data.analysis,
                  });
                }, 600);
              }, 300);
            } catch (corrErr) {
              pushLine(`⚠ Auto-Korrektur fehlgeschlagen: ${(corrErr as Error).message}`, 'error');
              setTerminalScanning(false);
            }
          }, 1500);
        }
      } catch (err) {
        /* ── Terminal: error ────────────────────────────────── */
        clearTerminalTimers();
        setTimeout(() => {
          pushLine(`❌ FEHLER: ${(err as Error).message}`, 'error');
          setTimeout(() => setTerminalScanning(false), 200);
        }, 100);

        setDocs(prev => prev.map(d => d.uid === doc.uid ? {
          ...d, status: 'error',
          errorMsg: (err as Error).message,
        } : d));
      }
    }
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };
  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) { addFiles(e.target.files); e.target.value = ''; }
  };

  /* ── Internal KB Check ──────────────────────────────────────── */
  async function runInternalCheck(docUid: string, text: string) {
    setCheckingInternal(prev => ({ ...prev, [docUid]: true }));
    try {
      const res  = await fetch('/api/knowledge-base/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, tenantId: 'default' }),
      });
      const data = await res.json();
      if (!res.ok || data.error) return; // fail silently if KB not configured
      setInternalViolations(prev => ({ ...prev, [docUid]: data.violations ?? [] }));
    } catch {
      // KB not available — fail silently
    } finally {
      setCheckingInternal(prev => ({ ...prev, [docUid]: false }));
    }
  }

  /* ── KI-Korrektur ──────────────────────────────────────────── */
  async function runCorrection() {
    if (!selectedDoc || !selectedDoc.analysis || !selectedId) return;
    setCorrecting(true);
    try {
      const res = await fetch('/api/correct-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: selectedDoc.extractedText ?? '',
          violations: selectedDoc.analysis.violations,
          fileName: selectedDoc.filename,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.message ?? data.error ?? 'Korrektur-Fehler');
      setCorrectedTexts(prev => ({
        ...prev,
        [selectedId]: { text: data.correctedText, summary: data.changesSummary ?? [], count: data.changesCount ?? 0 },
      }));
      setShowCorrected(prev => ({ ...prev, [selectedId]: true }));
    } catch (err) {
      alert('KI-Korrektur fehlgeschlagen: ' + (err as Error).message);
    } finally {
      setCorrecting(false);
    }
  }

  const activeCorrected = selectedId ? correctedTexts[selectedId] : null;
  const isShowingCorrected = selectedId ? !!showCorrected[selectedId] : false;

  const viewerText = isShowingCorrected && activeCorrected
    ? activeCorrected.text
    : selectedDoc?.extractedText;

  const viewerHtml = viewerText
    ? buildHighlightedHtml(viewerText, isShowingCorrected ? null : activeViolation)
    : null;

  const allowedNextStatuses = selectedMeta
    ? STATUS_TRANSITIONS[selectedMeta.status] ?? []
    : [];

  function handleTagSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (selectedId && newTag.trim()) { addTag(selectedId, newTag.trim()); setNewTag(''); setShowTagInput(false); }
  }

  const hasBulk = selectedUIDs.size > 0;

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 128px)' }}>

      {/* ── HEADER ──────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#1F2937] mb-4 flex-shrink-0">
        <div>
          <p className="text-label mb-1">ComplianceIQ · Auditor</p>
          <h1 className="text-xl font-semibold text-[#F9FAFB] tracking-tight">3-Column Auditor</h1>
          <p className="text-[10px] font-mono text-[#6B7280] mt-1 tracking-[0.12em]">
            DOCUMENT QUEUE · WORKFLOW · INTELLIGENCE PANEL
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[9px] font-mono text-[#4B5563]">{docs.length} DOKUMENTE · {docs.filter(d => d.status === 'done').length} ANALYSIERT</span>
          <button onClick={() => exportCsv(docs, wfDocs)} disabled={docs.length === 0}
            className="flex items-center gap-2 px-3 py-2.5 bg-[#111827] border border-[#374151] text-[#9CA3AF] text-[10px] font-mono font-bold tracking-wider hover:bg-[#1F2937] disabled:opacity-30 transition-colors">
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#F9FAFB] text-[#0A0F1E] text-[10px] font-mono font-bold tracking-wider hover:bg-white transition-colors">
            <Upload className="w-3.5 h-3.5" /> DATEIEN HINZUFÜGEN
          </button>
        </div>
        <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt" multiple className="hidden" onChange={onFileChange} />
      </div>

      {/* ── 3-COLUMN LAYOUT ─────────────────────────────────────── */}
      <div className="flex-1 flex border border-[#1F2937] overflow-hidden min-h-0">

        {/* ── COL 1: DOCUMENT QUEUE ─────────────────────────────── */}
        <div className="w-60 flex-shrink-0 border-r border-[#1F2937] flex flex-col bg-[#0A0F1E]">
          <div className="px-4 py-3 border-b border-[#1F2937] bg-[#111827] flex-shrink-0">
            <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.2em]">DOCUMENT QUEUE</p>
            <p className="text-[8px] font-mono text-[#4B5563] mt-0.5">{docs.length} DATEIEN</p>
          </div>

          {/* ── Scan Mode Selector ───────────────────────────── */}
          <div className="px-3 py-2.5 border-b border-[#1F2937] flex-shrink-0 bg-[#0A0F1E]">
            <p className="text-[7px] font-mono text-[#374151] tracking-[0.2em] mb-1.5 uppercase">Scan-Modus</p>
            <div className="flex gap-1">
              <button
                onClick={() => changeScanMode('show_errors')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[8px] font-mono font-bold border transition-colors ${
                  scanMode === 'show_errors'
                    ? 'border-amber-900/60 bg-amber-900/20 text-amber-400'
                    : 'border-[#1F2937] text-[#4B5563] hover:text-[#6B7280] hover:border-[#374151]'
                }`}>
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${scanMode === 'show_errors' ? 'bg-amber-500' : 'bg-[#374151]'}`} />
                NUR FEHLER
              </button>
              <button
                onClick={() => changeScanMode('auto_correct')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[8px] font-mono font-bold border transition-colors ${
                  scanMode === 'auto_correct'
                    ? 'border-emerald-900/60 bg-emerald-900/20 text-emerald-400'
                    : 'border-[#1F2937] text-[#4B5563] hover:text-[#6B7280] hover:border-[#374151]'
                }`}>
                <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${scanMode === 'auto_correct' ? 'bg-emerald-500' : 'bg-[#374151]'}`} />
                AUTO-FIX
              </button>
            </div>
            {scanMode === 'auto_correct' && (
              <p className="text-[7px] font-mono text-emerald-600 mt-1.5 leading-tight">
                Split-Screen öffnet sich nach dem Scan automatisch
              </p>
            )}
          </div>

          {/* Search */}
          {docs.length > 0 && <SearchBar docs={docs} onFilter={setFilteredUIDs} />}

          {/* Bulk action bar */}
          {hasBulk && <BulkActionBar selectedUIDs={selectedUIDs} allUIDs={docs.map(d => d.uid)} onClose={clearSelection} />}

          {/* Drop zone when empty */}
          {docs.length === 0 && (
            <div
              onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`flex-1 flex flex-col items-center justify-center cursor-pointer gap-2 p-4 text-center border-2 border-dashed m-3 transition-colors ${isDragging ? 'border-[#3B82F6] bg-[#0A1628]' : 'border-[#1F2937] hover:border-[#374151]'}`}>
              <Upload className="w-6 h-6 text-[#374151]" />
              <p className="text-[9px] font-mono text-[#4B5563] tracking-wider">DROP FILES HERE</p>
              <p className="text-[8px] font-mono text-[#374151]">PDF · DOCX · TXT</p>
            </div>
          )}

          {/* File list */}
          {docs.length > 0 && (
            <div className="flex-1 overflow-y-auto">
              <div
                onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`mx-2 mt-2 mb-1 px-3 py-1.5 border border-dashed cursor-pointer flex items-center gap-1.5 transition-colors ${isDragging ? 'border-[#3B82F6] bg-[#0A1628]' : 'border-[#1F2937] hover:border-[#374151]'}`}>
                <Upload className="w-2.5 h-2.5 text-[#4B5563]" />
                <span className="text-[8px] font-mono text-[#4B5563]">+ HINZUFÜGEN</span>
              </div>

              {visibleDocs.map(doc => {
                const isSelected  = selectedId === doc.uid;
                const isChecked   = selectedUIDs.has(doc.uid);
                const meta        = wfDocs[doc.uid];
                const score       = doc.analysis?.riskScore;

                return (
                  <div key={doc.uid}
                    onClick={() => { setSelectedId(doc.uid); setActiveViolation(null); setIntelTab('analysis'); }}
                    className={`flex items-start gap-2 px-3 py-2.5 cursor-pointer border-b border-[#1F2937] transition-colors ${isSelected ? 'bg-[#1F2937]' : 'hover:bg-[#111827]'}`}>

                    {/* Checkbox */}
                    <button onClick={e => { e.stopPropagation(); toggleSelect(doc.uid); }}
                      className="flex-shrink-0 mt-0.5 text-[#4B5563] hover:text-[#9CA3AF]">
                      {isChecked ? <CheckSquare className="w-3 h-3 text-blue-400" /> : <Square className="w-3 h-3" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <StatusIcon status={doc.status} score={score} />
                        {meta?.isFavorite && <Star className="w-2.5 h-2.5 text-amber-500 flex-shrink-0" />}
                      </div>
                      <p className={`text-[9px] font-mono truncate ${isSelected ? 'text-[#F9FAFB] font-bold' : 'text-[#9CA3AF]'}`}>
                        {doc.filename}
                      </p>
                      {meta && (
                        <p className="text-[8px] font-mono text-[#4B5563] mt-0.5 truncate">{meta.eingangId}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {meta?.status && (
                          <span className={`text-[7px] font-mono font-bold px-1 py-0.5 border ${STATUS_COLORS[meta.status]}`}>
                            {meta.status.replace('_', ' ')}
                          </span>
                        )}
                        {meta?.priority && (
                          <span className={`text-[7px] font-mono font-bold px-1 py-0.5 border ${PRIORITY_COLORS[meta.priority]}`}>
                            {meta.priority.toUpperCase()}
                          </span>
                        )}
                      </div>
                      {meta && doc.status === 'done' && (
                        <div className="mt-1">
                          <SLATimer uid={doc.uid} />
                        </div>
                      )}
                      {doc.status === 'done' && score !== undefined && (
                        <p className={`text-[8px] font-mono tabular-nums mt-0.5 ${riskColor(score)}`}>
                          {score.toFixed(1)} · {riskLabel(score)}
                        </p>
                      )}
                      {doc.status === 'analyzing' && <p className="text-[8px] font-mono text-[#3B82F6] mt-0.5">SCANNING...</p>}
                      {doc.status === 'error' && <p className="text-[8px] font-mono text-red-500 mt-0.5">ERROR</p>}
                      {doc.status === 'queued' && <p className="text-[8px] font-mono text-[#4B5563] mt-0.5">QUEUED</p>}
                    </div>
                    {isSelected && <ChevronRight className="w-3 h-3 text-[#6B7280] flex-shrink-0 mt-1" />}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── COL 2: INLINE DOCUMENT VIEWER ────────────────────── */}
        <div className="flex-1 flex flex-col border-r border-[#1F2937] min-w-0">
          <div className="px-5 py-3 border-b border-[#1F2937] bg-[#111827] flex items-center justify-between flex-shrink-0">
            <div>
              <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.2em]">DOCUMENT VIEWER</p>
              {selectedDoc && (
                <p className="text-[8px] font-mono text-[#4B5563] mt-0.5 truncate max-w-xs">{selectedDoc.filename}</p>
              )}
            </div>
            {selectedMeta && (
              <div className="flex items-center gap-2">
                <span className={`text-[8px] font-mono font-bold px-2 py-0.5 border ${STATUS_COLORS[selectedMeta.status]}`}>
                  {selectedMeta.status.replace('_', ' ')}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              {activeCorrected && (
                <div className="flex border border-[#374151]">
                  <button
                    onClick={() => setShowCorrected(prev => ({ ...prev, [selectedId!]: false }))}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-[8px] font-mono font-bold transition-colors ${!isShowingCorrected ? 'bg-[#1F2937] text-[#F9FAFB]' : 'text-[#6B7280] hover:text-[#9CA3AF]'}`}>
                    ORIGINAL
                  </button>
                  <button
                    onClick={() => setShowCorrected(prev => ({ ...prev, [selectedId!]: true }))}
                    className={`flex items-center gap-1.5 px-2.5 py-1 text-[8px] font-mono font-bold transition-colors ${isShowingCorrected ? 'bg-emerald-900/60 text-emerald-400' : 'text-[#6B7280] hover:text-emerald-400'}`}>
                    <Wand2 className="w-2.5 h-2.5" /> KI-KORRIGIERT
                  </button>
                </div>
              )}
              {activeViolation && !isShowingCorrected && (
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500" />
                  <span className="text-[9px] font-mono text-red-500 tracking-wider">HIGHLIGHT AKTIV</span>
                  <button onClick={() => setActiveViolation(null)} className="text-[#4B5563] hover:text-red-500 ml-1">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {isShowingCorrected && (
                <span className="flex items-center gap-1.5 text-[9px] font-mono text-emerald-500">
                  <CheckCircle2 className="w-3 h-3" />
                  {activeCorrected?.count} KORREKTUREN
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto bg-[#0A0F1E] p-5">
            {!selectedDoc ? (
              <div className="h-full flex flex-col items-center justify-center gap-3 text-center">
                <FileText className="w-8 h-8 text-[#1F2937]" />
                <p className="text-[10px] font-mono text-[#4B5563] tracking-wider">DOKUMENT AUS QUEUE WÄHLEN</p>
                <p className="text-[9px] font-mono text-[#374151]">Datei hochladen und auswählen um Text anzuzeigen</p>
              </div>
            ) : selectedDoc.status === 'analyzing' ? (
              <div className="h-full flex flex-col items-center justify-center gap-3">
                <div className="w-5 h-5 border-2 border-[#3B82F6] border-t-transparent animate-spin" />
                <p className="text-[10px] font-mono text-[#6B7280] tracking-wider">SCANNING DOCUMENT...</p>
                <p className="text-[9px] font-mono text-[#4B5563]">{selectedDoc.filename}</p>
              </div>
            ) : selectedDoc.status === 'error' ? (
              <div className="h-full flex flex-col items-center justify-center gap-3">
                <FileX className="w-8 h-8 text-red-500" />
                <p className="text-[10px] font-mono text-red-500 tracking-wider">SCAN_ERROR</p>
                <p className="text-[9px] font-mono text-[#4B5563] max-w-xs text-center">{selectedDoc.errorMsg}</p>
              </div>
            ) : !viewerHtml ? (
              <div className="h-full flex items-center justify-center">
                <p className="text-[10px] font-mono text-[#4B5563]">KEIN TEXT EXTRAHIERT</p>
              </div>
            ) : (
              <div
                className="text-[11px] font-mono text-[#D1D5DB] leading-relaxed whitespace-pre-wrap break-words space-y-0.5"
                dangerouslySetInnerHTML={{ __html: viewerHtml }}
              />
            )}
          </div>
        </div>

        {/* ── COL 3: INTELLIGENCE PANEL ────────────────────────── */}
        <div className="w-80 flex-shrink-0 flex flex-col bg-[#0A0F1E]">
          {/* Tab bar */}
          <div className="flex border-b border-[#1F2937] bg-[#111827] flex-shrink-0">
            {([
              { id: 'analysis',  label: 'ANALYSE',  icon: Brain },
              { id: 'workflow',  label: 'WORKFLOW',  icon: Shield },
              { id: 'comments',  label: 'KOMMENTAR', icon: MessageSquare },
              { id: 'history',   label: 'VERLAUF',   icon: HistoryIcon },
            ] as { id: IntelTab; label: string; icon: React.FC<{ className?: string }> }[]).map(tab => (
              <button key={tab.id} onClick={() => setIntelTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1 py-2.5 text-[8px] font-mono font-bold tracking-wider transition-colors ${intelTab === tab.id ? 'text-[#F9FAFB] border-b-2 border-white' : 'text-[#4B5563] hover:text-[#9CA3AF]'}`}>
                <tab.icon className="w-3 h-3" />
                <span className="hidden lg:inline">{tab.label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto">
            {!selectedDoc ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 px-4 text-center">
                <Brain className="w-7 h-7 text-[#1F2937]" />
                <p className="text-[9px] font-mono text-[#4B5563] tracking-wider">KI-ANALYSE AUSSTEHEND</p>
              </div>
            ) : selectedDoc.status === 'analyzing' ? (
              <div className="flex flex-col items-center justify-center h-full gap-2">
                <div className="w-4 h-4 border-2 border-[#3B82F6] border-t-transparent animate-spin" />
                <p className="text-[9px] font-mono text-[#6B7280]">CLAUDE ANALYSIERT...</p>
              </div>
            ) : intelTab === 'analysis' && selectedDoc.analysis ? (
              <div>
                {/* Risk summary */}
                <div className="px-4 py-3 border-b border-[#1F2937] bg-[#111827]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-mono text-[#4B5563] tracking-wider">RISK SCORE</span>
                    <span className={`text-lg font-mono font-bold tabular-nums ${riskColor(selectedDoc.analysis.riskScore)}`}>
                      {selectedDoc.analysis.riskScore.toFixed(1)}<span className="text-[10px] text-[#4B5563]">/10</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[9px] font-mono font-bold px-2 py-0.5 border ${riskBadge(selectedDoc.analysis.riskScore)}`}>
                      {riskLabel(selectedDoc.analysis.riskScore)}
                    </span>
                    {selectedMeta?.eingangId && (
                      <span className="text-[8px] font-mono text-[#4B5563]">{selectedMeta.eingangId}</span>
                    )}
                  </div>
                  <p className="text-[9px] text-[#6B7280] leading-relaxed mt-2">{selectedDoc.analysis.summary?.slice(0, 160)}...</p>
                </div>

                {/* Violations */}
                <div className="px-4 py-2 border-b border-[#1F2937]">
                  <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em] mb-2">
                    ANOMALIEN ({selectedDoc.analysis.violations.length})
                  </p>
                </div>

                {selectedDoc.analysis.violations.length === 0 ? (
                  <div className="px-4 py-6 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <p className="text-[10px] font-mono text-emerald-500">KONFORM — KEINE VERSTÖSSE</p>
                  </div>
                ) : (
                  selectedDoc.analysis.violations.map((v, i) => {
                    const isActive = activeViolation === v;
                    return (
                      <div key={i}
                        onClick={() => setActiveViolation(isActive ? null : v)}
                        className={`px-4 py-3 border-b border-[#1F2937] cursor-pointer transition-colors ${isActive ? 'bg-[#1F0A0A]' : 'hover:bg-[#111827]'}`}>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 border ${sevBadgeCls(v.severity)}`}>
                            {v.severity.toUpperCase()}
                          </span>
                          {isActive && <Zap className="w-3 h-3 text-red-500 flex-shrink-0" />}
                        </div>
                        <p className="text-[10px] font-mono font-bold text-[#F9FAFB] leading-tight">{v.title}</p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <Scale className="w-2.5 h-2.5 text-[#3B82F6] flex-shrink-0" />
                          <p className="text-[9px] font-mono text-[#3B82F6] truncate">{v.law}</p>
                          <LawRefBtn reference={v.paragraph ? `${v.paragraph} ${v.law}` : v.law} />
                        </div>
                        {v.paragraph && (
                          <div className="flex items-center gap-1 mt-1">
                            <p className="text-[8px] font-mono text-[#4B5563] leading-relaxed">{v.paragraph}</p>
                            <LawRefBtn reference={`${v.paragraph} ${v.law}`} />
                          </div>
                        )}
                        <p className="text-[8px] text-[#6B7280] leading-relaxed mt-1 line-clamp-2">{v.description}</p>
                        {isActive && (
                          <div className="mt-2 pt-2 border-t border-[#374151]">
                            <p className="text-[8px] font-mono text-amber-500 tracking-wider">→ KLICKEN UM HIGHLIGHT ZU DEAKTIVIEREN</p>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {/* Internal Violations */}
                {(() => {
                  const intViolations = selectedId ? (internalViolations[selectedId] ?? null) : null;
                  const isChecking    = selectedId ? !!checkingInternal[selectedId] : false;
                  if (!isChecking && intViolations === null) return null;
                  return (
                    <div className="border-t border-[#1F2937] bg-[#0A0F1E]">
                      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1F2937]">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-3 h-3 text-violet-400" />
                          <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em]">
                            INTERNE VERSTÖSSE
                          </p>
                          {!isChecking && intViolations !== null && (
                            <span className={`text-[7px] font-mono font-bold px-1.5 py-0.5 border ${intViolations.length > 0 ? 'text-violet-400 border-violet-900/50 bg-violet-900/20' : 'text-emerald-500 border-emerald-900/50 bg-emerald-900/10'}`}>
                              {intViolations.length > 0 ? intViolations.length : '✓ OK'}
                            </span>
                          )}
                        </div>
                        <span className="text-[7px] font-mono text-violet-500/60 tracking-wider">KNOWLEDGE BASE</span>
                      </div>

                      {isChecking ? (
                        <div className="flex items-center gap-2 px-4 py-3">
                          <div className="w-3 h-3 border-2 border-violet-500 border-t-transparent animate-spin flex-shrink-0" />
                          <p className="text-[8px] font-mono text-[#6B7280]">GEGEN INTERNE RICHTLINIEN PRÜFEN...</p>
                        </div>
                      ) : intViolations && intViolations.length === 0 ? (
                        <div className="flex items-center gap-2 px-4 py-3">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                          <p className="text-[9px] font-mono text-emerald-500">KONFORM — KEINE INTERNEN VERSTÖSSE</p>
                        </div>
                      ) : intViolations && intViolations.length > 0 ? (
                        <div>
                          {intViolations.map((v, i) => (
                            <div key={i} className="px-4 py-3 border-b border-[#1F2937] hover:bg-[#111827] transition-colors">
                              <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                                <span className={`text-[7px] font-mono font-bold px-1.5 py-0.5 border ${
                                  v.severity === 'critical' ? 'text-red-500 border-red-900/50 bg-[#1F0A0A]'
                                  : v.severity === 'high'   ? 'text-orange-500 border-orange-900/50 bg-[#1A0A00]'
                                  : v.severity === 'medium' ? 'text-amber-500 border-amber-900/50 bg-[#1A1500]'
                                  : 'text-emerald-600 border-emerald-900/30 bg-[#0A1A0F]'}`}>
                                  {v.severity.toUpperCase()}
                                </span>
                                <span className="text-[7px] font-mono font-bold px-1.5 py-0.5 border text-violet-400 border-violet-900/50 bg-violet-900/15">
                                  INTERN
                                </span>
                                <span className="text-[7px] font-mono text-[#4B5563] px-1.5 py-0.5 border border-[#1F2937]">
                                  {POLICY_TYPE_LABELS[v.policyType] ?? v.policyType}
                                </span>
                              </div>
                              <p className="text-[10px] font-mono font-bold text-[#F9FAFB] leading-tight">{v.title}</p>
                              <div className="flex items-center gap-1.5 mt-1.5">
                                <BookOpen className="w-2.5 h-2.5 text-violet-400 flex-shrink-0" />
                                <p className="text-[9px] font-mono text-violet-400 truncate">{v.policy}</p>
                              </div>
                              {v.reference && (
                                <p className="text-[8px] font-mono text-[#4B5563] mt-0.5">{v.reference}</p>
                              )}
                              <p className="text-[8px] text-[#6B7280] leading-relaxed mt-1 line-clamp-2">{v.description}</p>
                            </div>
                          ))}
                          <div className="px-4 py-2 flex justify-end">
                            <button
                              onClick={() => selectedId && runInternalCheck(selectedId, selectedDoc.extractedText ?? '')}
                              disabled={isChecking}
                              className="text-[7px] font-mono text-[#4B5563] hover:text-violet-400 transition-colors disabled:opacity-30">
                              ↺ ERNEUT PRÜFEN
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })()}

                {/* KI-Korrektur */}
                {selectedDoc.analysis.violations.length > 0 && (
                  <div className="px-4 py-3 border-t border-[#1F2937] bg-[#0A0F1E]">
                    <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em] mb-2">KI-KORREKTUR</p>

                    {activeCorrected ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 border border-emerald-900/50 bg-[#0A1A0F] px-3 py-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                          <p className="text-[9px] font-mono text-emerald-500 font-bold">
                            {activeCorrected.count} KORREKTUREN ANGEWENDET
                          </p>
                        </div>
                        {activeCorrected.summary.slice(0, 4).map((s, i) => (
                          <div key={i} className="flex items-start gap-2 text-[8px] font-mono text-[#6B7280] leading-relaxed">
                            <span className="text-emerald-500/60 flex-shrink-0 mt-0.5">→</span>
                            <span>{s}</span>
                          </div>
                        ))}
                        {activeCorrected.summary.length > 4 && (
                          <p className="text-[8px] font-mono text-[#374151]">+{activeCorrected.summary.length - 4} weitere...</p>
                        )}
                        <div className="flex gap-1.5 pt-1">
                          <button
                            onClick={() => setShowCorrected(prev => ({ ...prev, [selectedId!]: !isShowingCorrected }))}
                            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 border text-[8px] font-mono font-bold transition-colors ${isShowingCorrected ? 'border-emerald-900/50 bg-emerald-900/20 text-emerald-500' : 'border-[#374151] text-[#6B7280] hover:text-emerald-500'}`}>
                            <Diff className="w-3 h-3" />
                            {isShowingCorrected ? 'KORRIGIERT' : 'ORIGINAL'}
                          </button>
                          <button
                            onClick={() => {
                              if (activeCorrected) {
                                navigator.clipboard.writeText(activeCorrected.text);
                              }
                            }}
                            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 border border-[#374151] text-[#6B7280] hover:text-[#F9FAFB] text-[8px] font-mono font-bold transition-colors">
                            KOPIEREN
                          </button>
                        </div>
                        <button onClick={runCorrection} disabled={correcting}
                          className="w-full flex items-center justify-center gap-1.5 py-1.5 border border-[#374151] text-[#4B5563] hover:text-[#6B7280] text-[8px] font-mono transition-colors disabled:opacity-30">
                          {correcting ? <><div className="w-2.5 h-2.5 border border-[#6B7280] border-t-transparent animate-spin" /> LÄUFT...</> : '↺ NEU GENERIEREN'}
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={runCorrection}
                        disabled={correcting || !selectedDoc.extractedText}
                        className="w-full flex items-center justify-center gap-2 py-2.5 bg-emerald-900/20 border border-emerald-900/50 text-emerald-500 text-[9px] font-mono font-bold hover:bg-emerald-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                        {correcting
                          ? <><div className="w-3 h-3 border-2 border-emerald-500 border-t-transparent animate-spin" /> CLAUDE KORRIGIERT...</>
                          : <><Wand2 className="w-3.5 h-3.5" /> KI-KORREKTUR STARTEN</>
                        }
                      </button>
                    )}
                  </div>
                )}

                {/* Laws */}
                {selectedDoc.analysis.lawsAnalyzed.length > 0 && (
                  <div className="px-4 py-3 border-t border-[#1F2937]">
                    <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em] mb-2">
                      GESETZE ({selectedDoc.analysis.lawsAnalyzed.length})
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {selectedDoc.analysis.lawsAnalyzed.slice(0, 10).map(law => (
                        <span key={law} className="text-[8px] font-mono text-[#3B82F6] bg-[#1F2937] border border-[#374151] px-1.5 py-0.5">
                          {law}
                        </span>
                      ))}
                      {selectedDoc.analysis.lawsAnalyzed.length > 10 && (
                        <span className="text-[8px] font-mono text-[#4B5563]">+{selectedDoc.analysis.lawsAnalyzed.length - 10}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

            ) : intelTab === 'workflow' && selectedDoc && selectedMeta ? (
              <div className="divide-y divide-[#1F2937]">
                {/* Header info */}
                <div className="px-4 py-3 bg-[#111827] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono text-[#4B5563]">EINGANGS-ID</span>
                    <span className="text-[9px] font-mono font-bold text-[#D1D5DB]">{selectedMeta.eingangId}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono text-[#4B5563]">STATUS</span>
                    <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 border ${STATUS_COLORS[selectedMeta.status]}`}>
                      {selectedMeta.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono text-[#4B5563]">PRIORITÄT</span>
                    <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 border ${PRIORITY_COLORS[selectedMeta.priority]}`}>
                      {selectedMeta.priority.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Status Workflow (State Machine) */}
                {allowedNextStatuses.length > 0 && (
                  <div className="px-4 py-3">
                    <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em] mb-2">STATUS WECHSELN</p>
                    <div className="flex flex-col gap-1.5">
                      {allowedNextStatuses.map(s => (
                        <button key={s} onClick={() => setStatus(selectedId!, s)}
                          className={`flex items-center gap-2 w-full px-3 py-2 text-left border text-[9px] font-mono font-bold transition-colors hover:opacity-90 ${STATUS_COLORS[s]}`}>
                          <ChevronRight className="w-3 h-3 flex-shrink-0" />
                          {s.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Assignee */}
                <div className="px-4 py-3">
                  <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em] mb-2">BEARBEITER</p>
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-3.5 h-3.5 text-[#4B5563] flex-shrink-0" />
                    <select value={selectedMeta.assignee} onChange={e => setAssignee(selectedId!, e.target.value)}
                      className="flex-1 bg-[#0A0F1E] border border-[#374151] text-[10px] font-mono text-[#D1D5DB] px-2 py-1.5 focus:outline-none">
                      <option value="">— Zuweisen —</option>
                      {ASSIGNEES.filter(Boolean).map(a => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                </div>

                {/* Priority */}
                <div className="px-4 py-3">
                  <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em] mb-2">PRIORITÄT</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {(['critical','high','medium','low'] as Priority[]).map(p => (
                      <button key={p} onClick={() => setPriority(selectedId!, p)}
                        className={`px-2 py-1 border text-[8px] font-mono font-bold transition-opacity ${PRIORITY_COLORS[p]} ${selectedMeta.priority === p ? 'opacity-100 ring-1 ring-white/20' : 'opacity-40 hover:opacity-70'}`}>
                        {p.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Deadline */}
                <div className="px-4 py-3">
                  <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em] mb-2">FRIST</p>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-[#4B5563] flex-shrink-0" />
                    <input type="datetime-local"
                      value={selectedMeta.deadline.slice(0, 16)}
                      onChange={e => setDeadline(selectedId!, new Date(e.target.value).toISOString())}
                      className="flex-1 bg-[#0A0F1E] border border-[#374151] text-[10px] font-mono text-[#D1D5DB] px-2 py-1.5 focus:outline-none" />
                  </div>
                  <div className="mt-1.5">
                    <SLATimer uid={selectedId!} />
                  </div>
                </div>

                {/* Tags */}
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em]">TAGS</p>
                    <button onClick={() => setShowTagInput(v => !v)} className="text-[#4B5563] hover:text-amber-500 transition-colors">
                      <Tag className="w-3 h-3" />
                    </button>
                  </div>
                  {showTagInput && (
                    <form onSubmit={handleTagSubmit} className="flex gap-1 mb-2">
                      <input value={newTag} onChange={e => setNewTag(e.target.value)} placeholder="Tag..."
                        className="flex-1 bg-[#0A0F1E] border border-[#374151] text-[9px] font-mono text-[#D1D5DB] placeholder:text-[#4B5563] px-2 py-1 focus:outline-none" />
                      <button type="submit" className="px-2 py-1 bg-amber-500/20 border border-amber-900/40 text-amber-500 text-[8px] font-mono">OK</button>
                    </form>
                  )}
                  <div className="flex flex-wrap gap-1">
                    {selectedMeta.tags.map(t => (
                      <span key={t} className="flex items-center gap-1 text-[8px] font-mono text-amber-500 bg-amber-900/20 border border-amber-900/40 px-1.5 py-0.5">
                        {t}
                        <button onClick={() => removeTag(selectedId!, t)} className="hover:text-red-500 transition-colors ml-0.5">
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))}
                    {selectedMeta.tags.length === 0 && !showTagInput && (
                      <p className="text-[9px] font-mono text-[#374151]">Keine Tags</p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="px-4 py-3 space-y-2">
                  <button onClick={() => toggleFavorite(selectedId!)}
                    className={`flex items-center gap-2 w-full px-3 py-2 border text-[9px] font-mono font-bold transition-colors ${selectedMeta.isFavorite ? 'border-amber-900/50 bg-amber-900/20 text-amber-500' : 'border-[#374151] text-[#6B7280] hover:text-amber-500 hover:border-amber-900/40'}`}>
                    {selectedMeta.isFavorite ? <Star className="w-3.5 h-3.5" /> : <StarOff className="w-3.5 h-3.5" />}
                    {selectedMeta.isFavorite ? 'AUS FAVORITEN ENTFERNEN' : 'ZU FAVORITEN HINZUFÜGEN'}
                  </button>
                  {selectedDoc.analysis?.riskScore >= 7 && (
                    <button onClick={() => setShowFourEyes(true)}
                      className="flex items-center gap-2 w-full px-3 py-2 border border-amber-900/50 bg-amber-900/10 text-amber-500 text-[9px] font-mono font-bold hover:bg-amber-900/20 transition-colors">
                      <Shield className="w-3.5 h-3.5" />
                      4-AUGEN-FREIGABE
                    </button>
                  )}
                </div>
              </div>

            ) : intelTab === 'comments' && selectedDoc && selectedMeta ? (
              <CommentThread uid={selectedId!} />

            ) : intelTab === 'history' && selectedMeta ? (
              <div>
                <div className="px-4 py-2.5 border-b border-[#1F2937] bg-[#111827]">
                  <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.18em]">
                    ÄNDERUNGSHISTORIE ({selectedMeta.history.length})
                  </p>
                </div>
                <div className="relative">
                  <div className="absolute left-8 top-0 bottom-0 w-px bg-[#1F2937]" />
                  {selectedMeta.history.map((h, i) => (
                    <div key={h.id} className="relative flex items-start gap-3 px-4 py-3 border-b border-[#1F2937] last:border-0">
                      <div className="w-3 h-3 rounded-full bg-[#1F2937] border border-[#374151] flex-shrink-0 mt-0.5 z-10" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[9px] font-mono text-[#D1D5DB] leading-tight">{h.action}</p>
                        {(h.oldValue || h.newValue) && (
                          <p className="text-[8px] font-mono text-[#4B5563] mt-0.5">
                            {h.oldValue && <span className="text-red-500/70">{h.oldValue}</span>}
                            {h.oldValue && h.newValue && <span className="text-[#374151]"> → </span>}
                            {h.newValue && <span className="text-emerald-500/70">{h.newValue}</span>}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[8px] font-mono text-[#374151]">{h.author}</span>
                          <span className="text-[8px] font-mono text-[#374151]">
                            {new Date(h.createdAt).toLocaleString('de-DE', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' })}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            ) : null}
          </div>
        </div>
      </div>

      {/* 4-Eyes Modal */}
      {showFourEyes && selectedDoc && selectedId && (
        <FourEyesModal uid={selectedId} docName={selectedDoc.filename} onClose={() => setShowFourEyes(false)} />
      )}

      {/* Scan Terminal */}
      <ScanTerminal
        isOpen={terminalOpen}
        lines={terminalLines}
        scanning={terminalScanning}
        onClose={() => { if (!terminalScanning) setTerminalOpen(false); }}
      />

      {/* Split-Screen Korrektur-Ansicht */}
      {splitScreenData && (
        <SplitScreenViewer
          originalText={splitScreenData.originalText}
          correctedText={splitScreenData.correctedText}
          originalHtml={splitScreenData.originalHtml}
          violations={splitScreenData.violations}
          changesSummary={splitScreenData.changesSummary}
          changesCount={splitScreenData.changesCount}
          fileName={splitScreenData.fileName}
          originalAnalysis={splitScreenData.originalAnalysis}
          onClose={() => setSplitScreenData(null)}
        />
      )}
    </div>
  );
}
