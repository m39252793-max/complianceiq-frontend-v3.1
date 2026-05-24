import { useEffect, useState } from 'react';
import { Shield, AlertTriangle, CheckCircle2, Download, X, Brain, FileText, ChevronDown, ChevronUp, Award, List, GitBranch } from 'lucide-react';
import { downloadCertificate } from '../lib/pdfExport';

/* ─── Types ──────────────────────────────────────────────────── */
interface AuditEntry {
  id: string; file_name: string; file_type: string;
  word_count: number; char_count: number; page_count?: number;
  risk_score: number; risk_level: string; summary: string;
  violations: Array<{ title: string; law: string; severity: string; description: string; paragraph?: string }>;
  recommendations: Array<{ action: string; priority: string; relatedLaw?: string }>;
  laws_analyzed: string[]; model_used: string; created_at: string;
}
interface Stats {
  total: number; avgRiskScore: number; criticalCount: number; highCount: number;
}

type FilterKey = 'all' | 'critical' | 'high' | 'low';
type DetailTab = 'violations' | 'recommendations' | 'laws';

/* ─── Helpers ─────────────────────────────────────────────────── */
function getRisk(score: number) {
  if (score >= 7) return { label: 'KRITISCH', textColor: 'text-red-500',   badgeCls: 'bg-[#1F0A0A] text-red-500 border-red-900/50' };
  if (score >= 4) return { label: 'ERHÖHT',   textColor: 'text-amber-500', badgeCls: 'bg-[#1A1500] text-amber-500 border-amber-900/50' };
  return              { label: 'KONFORM',  textColor: 'text-emerald-500', badgeCls: 'bg-[#0A1A0F] text-emerald-500 border-emerald-900/50' };
}
function fmtTs(iso: string) {
  const d = new Date(iso);
  return d.toISOString().slice(0, 10) + ' | ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function fmtEuro(n: number): string {
  if (n >= 1_000_000) return `€ ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `€ ${(n / 1_000).toFixed(0)}K`;
  return `€ ${n}`;
}
function genRefId(id: string, idx: number) {
  const year = new Date().getFullYear();
  const hash = id ? id.slice(0, 4).toUpperCase() : String(7000 + idx * 13);
  return `REF-DE-${year}-${hash}`;
}
function calcHaftung(entry: AuditEntry) {
  return (entry.violations?.length ?? 0) * (entry.risk_score >= 7 ? 500_000 : entry.risk_score >= 4 ? 100_000 : 25_000);
}
function SevBadge({ severity }: { severity: string }) {
  const m: Record<string, string> = {
    critical: 'text-red-500 bg-[#1F0A0A] border-red-900/50',
    high:     'text-orange-500 bg-[#1A0A00] border-orange-900/50',
    medium:   'text-amber-500 bg-[#1A1500] border-amber-900/50',
    low:      'text-emerald-500 bg-[#0A1A0F] border-emerald-900/50',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 border text-[9px] font-mono font-bold tracking-wider ${m[severity] ?? ''}`}>
      {severity.toUpperCase()}
    </span>
  );
}

/* ─── CSV Export ──────────────────────────────────────────────── */
function exportCsv(entries: AuditEntry[]) {
  const cols = ['ZEITSTEMPEL','REF-ID','DOKUMENT','RISK_SCORE','ANOMALIEN','HAFTUNG','STATUS'];
  const rows = entries.map((e, i) => [
    fmtTs(e.created_at),
    genRefId(e.id, i),
    e.file_name,
    e.risk_score.toFixed(1),
    (e.violations?.length ?? 0).toString(),
    fmtEuro(calcHaftung(e)),
    getRisk(e.risk_score).label,
  ]);
  const csv = [cols, ...rows].map(r => r.map(c => `"${c}"`).join(';')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `compliance-audit-${new Date().toISOString().slice(0,10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
}

/* ─── Detail Panel ────────────────────────────────────────────── */
function DetailPanel({ entry, refId, onClose }: { entry: AuditEntry; refId: string; onClose: () => void }) {
  const [tab, setTab] = useState<DetailTab>('violations');
  const haftung = calcHaftung(entry);

  return (
    <div className="bg-[#111827] border border-[#374151] mt-0">
      {/* Detail header */}
      <div className="px-5 py-3 border-b border-[#1F2937] bg-[#0A0F1E] flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-[9px] font-mono text-[#6B7280] tracking-[0.18em]">REF-ID</span>
            <span className="text-[10px] font-mono font-bold text-[#F9FAFB] tracking-wider">{refId}</span>
            <span className="w-1 h-1 bg-[#374151]" />
            <span className="text-[9px] font-mono text-[#6B7280]">{fmtTs(entry.created_at)}</span>
          </div>
          {haftung > 0 && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[9px] font-mono text-[#6B7280] tracking-wider">HAFTUNGSRISIKO</span>
              <span className={`text-sm font-mono font-bold ${entry.risk_score >= 7 ? 'text-red-500' : 'text-amber-500'}`}>
                {fmtEuro(haftung)}
              </span>
            </div>
          )}
        </div>
        <button onClick={onClose} className="text-[#4B5563] hover:text-red-500 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Summary */}
      <div className="px-5 py-4 border-b border-[#1F2937]">
        <p className="text-[9px] font-mono text-[#6B7280] tracking-[0.18em] mb-2">EXECUTIVE SUMMARY</p>
        <p className="text-xs text-[#D1D5DB] leading-relaxed">{entry.summary}</p>
        <div className="flex flex-wrap gap-4 mt-3 text-[9px] font-mono text-[#4B5563]">
          <span className="flex items-center gap-1"><Brain className="w-3 h-3" />{entry.model_used}</span>
          <span className="flex items-center gap-1"><FileText className="w-3 h-3" />{entry.word_count?.toLocaleString('de-DE')} WORDS{entry.page_count ? ` · ${entry.page_count} SEITEN` : ''}</span>
          <span>{entry.laws_analyzed?.length ?? 0} GESETZE GEPRÜFT</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[#1F2937]">
        {([
          { key: 'violations' as const,      label: `ANOMALIEN (${entry.violations?.length ?? 0})` },
          { key: 'recommendations' as const, label: `EMPFEHLUNGEN (${entry.recommendations?.length ?? 0})` },
          { key: 'laws' as const,            label: `GESETZE (${entry.laws_analyzed?.length ?? 0})` },
        ]).map(({ key, label }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-5 py-3 text-[9px] font-mono font-bold tracking-wider border-b-2 transition-colors ${
              tab === key ? 'border-[#3B82F6] text-[#3B82F6]' : 'border-transparent text-[#6B7280] hover:text-[#9CA3AF]'
            }`}>
            {label}
          </button>
        ))}
      </div>

      <div className="p-5 space-y-3">
        {/* Violations */}
        {tab === 'violations' && (
          entry.violations?.length === 0 ? (
            <div className="flex items-center gap-3 py-6">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <p className="text-xs font-mono text-emerald-500">NO_ANOMALIES_DETECTED — DOKUMENT KONFORM</p>
            </div>
          ) : (
            entry.violations?.map((v, j) => {
              const vH = v.severity === 'critical' ? 500_000 : v.severity === 'high' ? 100_000 : v.severity === 'medium' ? 25_000 : 5_000;
              return (
                <div key={j} className="border border-[#1F2937]">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#1F2937] border-b border-[#374151] flex-wrap">
                    <div className="flex items-center gap-3 flex-wrap min-w-0">
                      <span className="text-[8px] font-mono text-[#6B7280] flex-shrink-0">{refId}-{String(j + 1).padStart(2, '0')}</span>
                      <p className="text-xs font-semibold text-[#F9FAFB]">{v.title}</p>
                      <SevBadge severity={v.severity} />
                    </div>
                    <div className="flex-shrink-0 px-3 py-1.5 border border-red-900/40 bg-[#1F0A0A] text-center">
                      <p className="text-[8px] font-mono text-[#6B7280]">POT. STRAFE</p>
                      <p className={`text-[10px] font-mono font-bold ${v.severity === 'critical' || v.severity === 'high' ? 'text-red-500' : 'text-amber-500'}`}>
                        {vH >= 1_000_000 ? `€ ${(vH / 1_000_000).toFixed(1)}M` : `€ ${(vH / 1_000).toFixed(0)}K`}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1F2937]">
                    <div className="p-4">
                      <p className="text-[9px] font-mono text-[#4B5563] tracking-wider mb-1.5">BEFUND</p>
                      <p className="text-xs text-[#D1D5DB] leading-relaxed">{v.description}</p>
                    </div>
                    <div className="p-4 bg-[#1A1F2E]">
                      <p className="text-[9px] font-mono text-[#4B5563] tracking-wider mb-1.5">GESETZLICHE GRUNDLAGE</p>
                      <p className="text-xs font-mono font-semibold text-[#3B82F6] mb-1">{v.law}</p>
                      {v.paragraph && <p className="text-[10px] font-mono text-[#9CA3AF]">{v.paragraph}</p>}
                      <div className="mt-2 pt-2 border-t border-[#1F2937]">
                        <span className="text-[8px] font-mono text-[#4B5563] tracking-wider">REF-ID</span>
                        <p className="text-[10px] font-mono text-[#9CA3AF] mt-0.5">{refId}-{String(j + 1).padStart(2, '0')}</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )
        )}

        {/* Recommendations */}
        {tab === 'recommendations' && (
          entry.recommendations?.length === 0 ? (
            <p className="text-xs font-mono text-[#6B7280] py-4">NO_RECOMMENDATIONS</p>
          ) : (
            entry.recommendations?.map((r, j) => (
              <div key={j} className="border border-[#1F2937] p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-[9px] font-mono px-1.5 py-0.5 border font-bold ${
                    r.priority === 'high'   ? 'bg-[#1F0A0A] text-red-500 border-red-900/40' :
                    r.priority === 'medium' ? 'bg-[#1A1500] text-amber-500 border-amber-900/40' :
                    'bg-[#0A1A0F] text-emerald-500 border-emerald-900/40'
                  }`}>{r.priority.toUpperCase()}</span>
                  {r.relatedLaw && <span className="text-[9px] font-mono text-[#3B82F6] bg-[#1F2937] border border-[#374151] px-1.5 py-0.5">{r.relatedLaw}</span>}
                </div>
                <p className="text-xs text-[#D1D5DB] leading-relaxed">{r.action}</p>
              </div>
            ))
          )
        )}

        {/* Laws */}
        {tab === 'laws' && (
          <div>
            <p className="text-[9px] font-mono text-[#6B7280] tracking-wider mb-3">
              GEPRÜFTE REGULATORISCHE GRUNDLAGEN — {entry.laws_analyzed?.length ?? 0} GESETZE
            </p>
            <div className="flex flex-wrap gap-2">
              {entry.laws_analyzed?.map((law, j) => (
                <span key={j} className="px-2 py-1 bg-[#1F2937] text-[#3B82F6] border border-[#374151] text-[10px] font-mono">
                  {law}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Timeline View ───────────────────────────────────────────── */
function TimelineView({ entries }: { entries: AuditEntry[] }) {
  function fmtDay(iso: string) {
    return new Date(iso).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  }
  function fmtTime(iso: string) {
    return new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  }
  const groups: Record<string, AuditEntry[]> = {};
  entries.forEach(e => {
    const day = new Date(e.created_at).toISOString().slice(0, 10);
    if (!groups[day]) groups[day] = [];
    groups[day].push(e);
  });

  if (entries.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <GitBranch className="w-8 h-8 text-[#1F2937]" />
      <p className="text-[10px] font-mono text-[#4B5563]">KEINE EINTRÄGE</p>
    </div>
  );

  return (
    <div className="bg-[#111827] border border-[#1F2937] p-6">
      <div className="relative">
        <div className="absolute left-4 top-0 bottom-0 w-px bg-[#1F2937]" />
        <div className="space-y-6">
          {Object.entries(groups).sort(([a], [b]) => b.localeCompare(a)).map(([day, dayEntries]) => (
            <div key={day}>
              <div className="flex items-center gap-3 mb-3">
                <div className="relative z-10 w-8 h-8 bg-[#0A0F1E] border border-[#374151] flex items-center justify-center flex-shrink-0">
                  <div className="w-2 h-2 bg-[#374151]" />
                </div>
                <p className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.2em]">
                  {fmtDay(day + 'T00:00:00').toUpperCase()}
                </p>
                <span className="text-[8px] font-mono text-[#374151]">{dayEntries.length} SCANS</span>
              </div>
              <div className="ml-10 space-y-2">
                {dayEntries.map(entry => {
                  const risk = getRisk(entry.risk_score);
                  const refId = genRefId(entry.id, 0);
                  return (
                    <div key={entry.id} className="flex items-start gap-3 bg-[#0A0F1E] border border-[#1F2937] px-4 py-3 hover:border-[#374151] transition-colors">
                      <div className="flex-shrink-0 mt-0.5">
                        <span className="text-[8px] font-mono text-[#4B5563] tabular-nums">{fmtTime(entry.created_at)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-[8px] font-mono text-[#4B5563]">{refId}</span>
                          <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 border ${risk.badgeCls}`}>{risk.label}</span>
                        </div>
                        <p className="text-[11px] font-mono text-[#D1D5DB] truncate">{entry.file_name}</p>
                        <p className="text-[9px] font-mono text-[#4B5563] mt-0.5">
                          {entry.violations?.length ?? 0} ANOMALIEN · {entry.laws_analyzed?.length ?? 0} GESETZE GEPRÜFT
                        </p>
                      </div>
                      <span className={`text-base font-mono font-bold tabular-nums flex-shrink-0 ${risk.textColor}`}>
                        {entry.risk_score.toFixed(1)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────────── */
export function AuditHistory() {
  const [entries, setEntries]   = useState<AuditEntry[]>([]);
  const [stats, setStats]       = useState<Stats | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [search, setSearch]     = useState('');
  const [filter, setFilter]     = useState<FilterKey>('all');
  const [viewMode, setViewMode] = useState<'list' | 'timeline'>('list');

  useEffect(() => {
    Promise.all([
      fetch('/api/audits').then(r => r.json()),
      fetch('/api/audits/stats').then(r => r.json()),
    ])
      .then(([history, s]) => {
        if (Array.isArray(history.audits)) setEntries(history.audits);
        else if (Array.isArray(history)) setEntries(history);
        else setError(history.error ?? 'Ladefehler');
        if (s && !s.error) setStats(s);
      })
      .catch(() => setError('API nicht erreichbar'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = entries.filter(e => {
    const q = search.toLowerCase();
    const matchSearch = !q ||
      e.file_name.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q);
    const matchFilter =
      filter === 'all'      ? true :
      filter === 'critical' ? e.risk_score >= 7 :
      filter === 'high'     ? (e.risk_score >= 4 && e.risk_score < 7) :
      filter === 'low'      ? e.risk_score < 4 : true;
    return matchSearch && matchFilter;
  });

  if (loading) return (
    <div className="flex items-center justify-center h-48">
      <div className="flex flex-col items-center gap-3">
        <div className="w-5 h-5 border-2 border-[#3B82F6] border-t-transparent animate-spin" />
        <p className="text-[10px] font-mono text-[#6B7280] tracking-wider">LOADING_AUDIT_DATA...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 max-w-7xl">

      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#1F2937]">
        <div>
          <p className="text-label mb-1">ComplianceIQ · Audit Trail</p>
          <h1 className="text-xl font-semibold text-[#F9FAFB] tracking-tight">Compliance Audit Trail</h1>
          <p className="text-caption mt-1">Alle Deep Scans · persistente Speicherung · Export verfügbar</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex border border-[#374151]">
            <button onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium transition-colors ${viewMode === 'list' ? 'bg-[#1F2937] text-[#F9FAFB]' : 'text-[#6B7280] hover:text-[#9CA3AF]'}`}>
              <List className="w-3.5 h-3.5" /> Liste
            </button>
            <button onClick={() => setViewMode('timeline')}
              className={`flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium transition-colors ${viewMode === 'timeline' ? 'bg-[#1F2937] text-[#F9FAFB]' : 'text-[#6B7280] hover:text-[#9CA3AF]'}`}>
              <GitBranch className="w-3.5 h-3.5" /> Timeline
            </button>
          </div>
          <button onClick={() => exportCsv(filtered)} className="btn-primary flex-shrink-0">
            <Download className="w-3.5 h-3.5" />
            CSV exportieren
          </button>
        </div>
      </div>

      {/* ── FOUR STAT TILES ─────────────────────────────────────── */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'GESAMT_SCANS', value: stats.total,                    sub: 'ALLE ANALYSEN',  color: 'text-[#F9FAFB]' },
            { label: 'Ø RISK_SCORE', value: stats.avgRiskScore.toFixed(1),  sub: 'DURCHSCHNITT',   color: stats.avgRiskScore >= 7 ? 'text-red-500' : stats.avgRiskScore >= 4 ? 'text-amber-500' : 'text-emerald-500' },
            { label: 'KRITISCH',     value: stats.criticalCount,             sub: 'SCORE ≥ 7.0',    color: 'text-red-500' },
            { label: 'HOHES_RISIKO', value: stats.highCount,                 sub: 'SCORE 4–6.9',   color: 'text-amber-500' },
          ].map(({ label, value, sub, color }) => (
            <div key={label} className="bg-[#111827] border border-[#1F2937] px-5 py-4">
              <p className="text-[9px] font-mono text-[#6B7280] tracking-[0.15em]">{label}</p>
              <p className={`text-3xl font-mono font-bold mt-2 tabular-nums ${color}`}>{value}</p>
              <p className="text-[9px] font-mono text-[#6B7280] mt-1 tracking-wider">{sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── SEARCH + FILTER ─────────────────────────────────────── */}
      <div className="flex items-center gap-3 flex-wrap">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="DOKUMENT · REF-ID · NUTZER SUCHEN"
          className="flex-1 min-w-[220px] px-4 py-2.5 text-[10px] font-mono bg-[#111827] border border-[#374151] text-[#F9FAFB] placeholder:text-[#4B5563] focus:outline-none focus:border-[#6B7280]"
        />
        <div className="flex items-center">
          {([
            { key: 'all'      as FilterKey, label: 'ALLE' },
            { key: 'critical' as FilterKey, label: 'KRITISCH' },
            { key: 'high'     as FilterKey, label: 'HOHES RISIKO' },
            { key: 'low'      as FilterKey, label: 'KONFORM' },
          ]).map(({ key, label }, i) => (
            <button key={key} onClick={() => setFilter(key)}
              className={`px-4 py-2.5 text-[9px] font-mono font-bold tracking-wider border transition-colors ${
                i === 0 ? 'border-r-0' : i === 3 ? 'border-l-0' : 'border-x-0'
              } ${filter === key
                ? 'bg-[#F9FAFB] text-[#0A0F1E] border-[#F9FAFB]'
                : 'bg-[#111827] text-[#6B7280] border-[#374151] hover:text-[#9CA3AF]'
              }`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── ERROR ───────────────────────────────────────────────── */}
      {error && (
        <div className="bg-[#1F0A0A] border border-red-900/40 p-4 text-red-500 text-xs font-mono flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          ERROR: {error} — Supabase Verbindung prüfen.
        </div>
      )}

      {/* ── EMPTY STATE ─────────────────────────────────────────── */}
      {!error && entries.length === 0 && (
        <div className="text-center py-16 bg-[#111827] border border-[#1F2937]">
          <Shield className="w-8 h-8 text-[#4B5563] mx-auto mb-3" />
          <p className="font-mono text-[#6B7280] text-xs tracking-wider">NO_AUDIT_RECORDS_FOUND</p>
          <p className="font-mono text-[#4B5563] text-[9px] mt-1">Lade ein Dokument hoch, um die erste Analyse zu starten.</p>
        </div>
      )}

      {/* ── TIMELINE VIEW ───────────────────────────────────────── */}
      {viewMode === 'timeline' && <TimelineView entries={filtered} />}

      {/* ── TABLE ───────────────────────────────────────────────── */}
      {viewMode === 'list' && filtered.length > 0 && (
        <div className="border border-[#1F2937]">

          {/* Table header */}
          <div className="grid bg-[#0A0F1E] border-b border-[#374151] px-4 py-2.5"
            style={{ gridTemplateColumns: '160px 140px 1fr 100px 90px 100px 90px 100px' }}>
            {['ZEITSTEMPEL','REF-ID','DOKUMENT','RISK SCORE','ANOMALIEN','HAFTUNG','STATUS','ZERTIFIKAT'].map(h => (
              <p key={h} className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.16em] uppercase">{h}</p>
            ))}
          </div>

          {/* Rows */}
          <div>
            {filtered.map((entry, idx) => {
              const risk    = getRisk(entry.risk_score);
              const refId   = genRefId(entry.id, idx);
              const haftung = calcHaftung(entry);
              const isOpen  = expandedId === entry.id;
              const rowBg   = idx % 2 === 0 ? 'bg-[#111827]' : 'bg-[#0F1729]';

              return (
                <div key={entry.id}>
                  {/* Table row */}
                  <div
                    onClick={() => setExpandedId(isOpen ? null : entry.id)}
                    className={`grid items-center px-4 py-3 border-b border-[#1F2937] cursor-pointer hover:bg-[#1F2937] transition-colors ${rowBg}`}
                    style={{ gridTemplateColumns: '160px 140px 1fr 100px 90px 100px 90px 100px' }}
                  >
                    {/* ZEITSTEMPEL */}
                    <span className="text-[9px] font-mono text-[#6B7280] tabular-nums">{fmtTs(entry.created_at)}</span>

                    {/* REF-ID */}
                    <span className="text-[9px] font-mono text-[#3B82F6] tracking-wider hover:underline">{refId}</span>

                    {/* DOKUMENT */}
                    <div className="min-w-0 pr-4">
                      <p className="text-xs font-medium text-[#D1D5DB] truncate">{entry.file_name}</p>
                      <p className="text-[8px] font-mono text-[#4B5563] mt-0.5 tabular-nums">{entry.word_count?.toLocaleString('de-DE')} WORDS</p>
                    </div>

                    {/* RISK SCORE */}
                    <span className={`text-sm font-mono font-bold tabular-nums ${risk.textColor}`}>
                      {entry.risk_score.toFixed(1)}<span className="text-[9px] text-[#4B5563]"> /10</span>
                    </span>

                    {/* ANOMALIEN */}
                    <span className={`text-xs font-mono font-bold tabular-nums ${(entry.violations?.length ?? 0) > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                      {entry.violations?.length ?? 0}
                      <span className="text-[8px] text-[#4B5563] font-normal"> GEF.</span>
                    </span>

                    {/* HAFTUNG */}
                    <span className={`text-xs font-mono font-bold tabular-nums ${haftung > 500_000 ? 'text-red-500' : haftung > 0 ? 'text-amber-500' : 'text-[#6B7280]'}`}>
                      {haftung > 0 ? fmtEuro(haftung) : '—'}
                    </span>

                    {/* STATUS */}
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 border ${risk.badgeCls}`}>
                        {risk.label}
                      </span>
                      {isOpen
                        ? <ChevronUp className="w-3.5 h-3.5 text-[#6B7280] flex-shrink-0" />
                        : <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] flex-shrink-0" />
                      }
                    </div>

                    {/* ZERTIFIKAT */}
                    <div onClick={e => e.stopPropagation()}>
                      <button
                        onClick={() => downloadCertificate(entry, idx)}
                        className="flex items-center gap-1 px-2 py-1 border border-[#374151] bg-[#111827] text-[#6B7280] text-[8px] font-mono font-bold tracking-wider hover:border-[#6B7280] hover:text-[#F9FAFB] transition-colors">
                        <Award className="w-2.5 h-2.5" />
                        PDF
                      </button>
                    </div>
                  </div>

                  {/* Detail panel */}
                  {isOpen && (
                    <DetailPanel
                      entry={entry}
                      refId={refId}
                      onClose={() => setExpandedId(null)}
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Table footer */}
          <div className="px-4 py-2.5 bg-[#0A0F1E] border-t border-[#1F2937] flex items-center justify-between">
            <span className="text-[9px] font-mono text-[#4B5563] tracking-wider">
              {filtered.length} EINTRÄGE ANGEZEIGT · {entries.length} GESAMT
            </span>
            <span className="text-[9px] font-mono text-[#4B5563] tracking-wider">
              SUPABASE · PERSISTENT STORAGE
            </span>
          </div>
        </div>
      )}

      {/* No results from filter */}
      {!error && entries.length > 0 && filtered.length === 0 && (
        <div className="text-center py-10 bg-[#111827] border border-[#1F2937]">
          <p className="font-mono text-[#6B7280] text-xs tracking-wider">KEINE_ERGEBNISSE — Filter oder Suche anpassen</p>
        </div>
      )}

    </div>
  );
}
