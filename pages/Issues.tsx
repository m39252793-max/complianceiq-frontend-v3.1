import { useState, useEffect } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { KpiCard } from '../components/ui/KpiCard';
import { StatusBadge } from '../components/ui/StatusBadge';

/* ─── Types ──────────────────────────────────────────────────── */
interface Violation {
  title: string; law: string; severity: 'low' | 'medium' | 'high' | 'critical';
  description: string; paragraph?: string;
}
interface AuditEntry {
  id: string; file_name: string; risk_score: number; risk_level: string;
  created_at: string; violations: Violation[]; summary?: string;
}

interface Anomaly {
  anomalyId: string; auditId: string; docName: string; riskScore: number;
  violation: Violation; created_at: string; haftung: number;
  status: 'open' | 'in-progress' | 'resolved';
}

type FilterKey = 'all' | 'critical' | 'high' | 'medium' | 'resolved';

/* ─── Helpers ─────────────────────────────────────────────────── */
function fmtTs(iso: string) {
  const d = new Date(iso);
  return d.toISOString().slice(0, 10) + ' | ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}
function fmtEuro(n: number) {
  if (n >= 1_000_000) return `€ ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `€ ${(n / 1_000).toFixed(0)}K`;
  return `€ ${n}`;
}
function calcHaftung(sev: string) {
  return sev === 'critical' ? 500_000 : sev === 'high' ? 100_000 : sev === 'medium' ? 25_000 : 5_000;
}
function genRefId(auditId: string, vIdx: number) {
  const year = new Date().getFullYear();
  const hash = auditId.slice(0, 4).toUpperCase();
  return `DE-${year}-${hash}-${String(vIdx + 1).padStart(2, '0')}`;
}

function AnomalyStatusBadge({ status }: { status: string }) {
  if (status === 'resolved') {
    return (
      <span className="badge badge-ok inline-flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3" /> Gelöst
      </span>
    );
  }
  if (status === 'in-progress') {
    return <span className="badge badge-primary">In Bearbeitung</span>;
  }
  return <span className="badge badge-critical">Offen</span>;
}

/* ─── Main Page ───────────────────────────────────────────────── */
export function Issues() {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState<FilterKey>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/audits')
      .then(r => r.json())
      .then(data => {
        const audits: AuditEntry[] = data.audits ?? [];
        const list: Anomaly[] = [];
        audits.forEach(audit => {
          (audit.violations ?? []).forEach((v, vIdx) => {
            list.push({
              anomalyId:  genRefId(audit.id, vIdx),
              auditId:    audit.id,
              docName:    audit.file_name,
              riskScore:  audit.risk_score,
              violation:  v,
              created_at: audit.created_at,
              haftung:    calcHaftung(v.severity),
              status:     'open',
            });
          });
        });
        // Sort by severity desc
        const sevOrder: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
        list.sort((a, b) => (sevOrder[b.violation.severity] ?? 0) - (sevOrder[a.violation.severity] ?? 0));
        setAnomalies(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const total    = anomalies.length;
  const critical = anomalies.filter(a => a.violation.severity === 'critical').length;
  const high     = anomalies.filter(a => a.violation.severity === 'high').length;
  const resolved = anomalies.filter(a => a.status === 'resolved').length;

  const filtered = anomalies.filter(a => {
    if (filter === 'all')      return true;
    if (filter === 'resolved') return a.status === 'resolved';
    return a.violation.severity === filter;
  });

  return (
    <div className="space-y-4 max-w-6xl">

      <PageHeader
        breadcrumb="ComplianceIQ · Anomalien"
        title="Anomaly Detection Center"
        subtitle="Kritische Compliance-Abweichungen und Risikomuster"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Aktive Anomalien" value={loading ? '—' : total} valueClassName="text-[#EF4444]" hint="Sofortiger Handlungsbedarf" />
        <KpiCard label="Kritisch" value={loading ? '—' : critical} valueClassName="text-[#EF4444]" hint="Risk-Score ≥ 7.0" />
        <KpiCard label="Hoch" value={loading ? '—' : high} valueClassName="text-[#F59E0B]" hint="Risk-Score 4–6.9" />
        <KpiCard label="Gelöst" value={loading ? '—' : resolved} valueClassName="text-[#10B981]" hint="Durch KI behoben" />
      </div>

      {/* ── FILTER BUTTONS ──────────────────────────────────────── */}
      <div className="flex items-center">
        {([
          { key: 'all'      as FilterKey, label: 'ALLE' },
          { key: 'critical' as FilterKey, label: 'KRITISCH' },
          { key: 'high'     as FilterKey, label: 'HOCH' },
          { key: 'medium'   as FilterKey, label: 'MITTEL' },
          { key: 'resolved' as FilterKey, label: 'GELÖST' },
        ]).map(({ key, label }, i, arr) => (
          <button key={key} onClick={() => setFilter(key)}
            className={`px-4 py-2.5 text-[9px] font-mono font-bold tracking-wider border transition-colors ${
              i === 0 ? 'border-r-0' : i === arr.length - 1 ? 'border-l-0' : 'border-x-0'
            } ${filter === key
              ? 'bg-[#F9FAFB] text-[#0A0F1E] border-[#F9FAFB]'
              : 'bg-[#111827] text-[#6B7280] border-[#374151] hover:text-[#9CA3AF]'
            }`}>
            {label}
          </button>
        ))}
        <span className="ml-4 text-[9px] font-mono text-[#4B5563] tracking-wider">
          {filtered.length} ANOMALIEN
        </span>
      </div>

      {/* ── LOADING ─────────────────────────────────────────────── */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-2">
            <div className="w-4 h-4 border-2 border-[#3B82F6] border-t-transparent animate-spin" />
            <p className="text-[10px] font-mono text-[#6B7280] tracking-wider">LOADING_ANOMALY_DATA...</p>
          </div>
        </div>
      )}

      {/* ── EMPTY STATE ─────────────────────────────────────────── */}
      {!loading && filtered.length === 0 && (
        <div className="bg-[#111827] border border-[#1F2937] text-center py-12">
          <AlertTriangle className="w-8 h-8 text-[#374151] mx-auto mb-3" />
          <p className="text-[10px] font-mono text-[#4B5563] tracking-wider">KEINE_ANOMALIEN — Filter anpassen oder Dokument hochladen</p>
        </div>
      )}

      {/* ── ANOMALY LIST ────────────────────────────────────────── */}
      {!loading && filtered.length > 0 && (
        <div className="border border-[#1F2937]">

          {/* Table header */}
          <div className="grid bg-[#0A0F1E] border-b border-[#374151] px-4 py-2.5"
            style={{ gridTemplateColumns: '140px 1fr 85px 90px 150px 80px 110px 28px' }}>
            {['REF-ID','GESETZ','SCHWERE','DOKUMENT','ENTDECKT','HAFTUNG','STATUS',''].map(h => (
              <p key={h} className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.14em]">{h}</p>
            ))}
          </div>

          {filtered.map((anomaly, idx) => {
            const isOpen  = expandedId === anomaly.anomalyId;
            const rowBg   = idx % 2 === 0 ? 'bg-[#111827]' : 'bg-[#0F1729]';
            const haftung = anomaly.haftung;

            return (
              <div key={anomaly.anomalyId}>
                {/* Row */}
                <div
                  onClick={() => setExpandedId(isOpen ? null : anomaly.anomalyId)}
                  className={`grid items-center px-4 py-3 border-b border-[#1F2937] cursor-pointer hover:bg-[#1F2937] transition-colors last:border-0 ${rowBg}`}
                  style={{ gridTemplateColumns: '140px 1fr 85px 90px 150px 80px 110px 28px' }}>

                  {/* REF-ID */}
                  <span className="text-[9px] font-mono text-[#3B82F6] tracking-wider truncate">{anomaly.anomalyId}</span>

                  {/* GESETZ */}
                  <div className="min-w-0 pr-2">
                    <p className="text-[10px] font-mono font-bold text-[#F9FAFB] truncate">{anomaly.violation.law}</p>
                    <p className="text-[8px] font-mono text-[#4B5563] truncate mt-0.5">{anomaly.violation.title}</p>
                  </div>

                  {/* SCHWERE */}
                  <div><StatusBadge value={anomaly.violation.severity} variant="severity" /></div>

                  {/* DOKUMENT */}
                  <span className="text-[9px] font-mono text-[#9CA3AF] truncate pr-2" title={anomaly.docName}>{anomaly.docName}</span>

                  {/* ENTDECKT */}
                  <span className="text-[9px] font-mono text-[#6B7280] tabular-nums">{fmtTs(anomaly.created_at)}</span>

                  {/* HAFTUNG */}
                  <span className={`text-xs font-mono font-bold tabular-nums ${haftung >= 100_000 ? 'text-red-500' : 'text-amber-500'}`}>
                    {fmtEuro(haftung)}
                  </span>

                  {/* STATUS */}
                  <div><AnomalyStatusBadge status={anomaly.status} /></div>

                  {/* Expand */}
                  <div className="flex justify-end">
                    {isOpen
                      ? <ChevronUp className="w-3.5 h-3.5 text-[#6B7280]" />
                      : <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />}
                  </div>
                </div>

                {/* Detail panel */}
                {isOpen && (
                  <div className="border-b border-[#374151] bg-[#0A0F1E]">
                    <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#1F2937]">

                      {/* Left: BEFUND */}
                      <div className="p-5">
                        <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.2em] mb-2">BEFUND</p>
                        <p className="text-xs text-[#D1D5DB] leading-relaxed">{anomaly.violation.description}</p>
                        <div className="mt-3 pt-3 border-t border-[#1F2937] space-y-1.5">
                          {[
                            { label: 'REF-ID',   val: anomaly.anomalyId },
                            { label: 'DOKUMENT', val: anomaly.docName },
                            { label: 'SCHWERE',  val: anomaly.violation.severity.toUpperCase() },
                          ].map(r => (
                            <div key={r.label} className="flex items-center gap-3">
                              <span className="text-[8px] font-mono text-[#4B5563] w-16 flex-shrink-0 tracking-wider">{r.label}</span>
                              <span className="text-[9px] font-mono text-[#9CA3AF]">{r.val}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Middle: GESETZLICHE GRUNDLAGE */}
                      <div className="p-5 bg-[#111827]">
                        <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.2em] mb-2">GESETZLICHE GRUNDLAGE</p>
                        <p className="text-xs font-mono font-bold text-[#3B82F6] mb-1">{anomaly.violation.law}</p>
                        {anomaly.violation.paragraph && (
                          <p className="text-[10px] font-mono text-[#9CA3AF] leading-relaxed">{anomaly.violation.paragraph}</p>
                        )}
                        <div className="mt-3 pt-3 border-t border-[#1F2937]">
                          <div className="px-3 py-2 bg-[#0A0F1E] border border-red-900/40">
                            <p className="text-[8px] font-mono text-[#6B7280] tracking-wider mb-0.5">POT. HAFTUNGSRISIKO</p>
                            <p className={`text-sm font-mono font-bold tabular-nums ${haftung >= 100_000 ? 'text-red-500' : 'text-amber-500'}`}>
                              {fmtEuro(haftung)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Right: KORREKTURVORSCHLAG */}
                      <div className="p-5">
                        <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.2em] mb-2">KORREKTURSTATUS</p>
                        {anomaly.status === 'resolved' ? (
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                            <p className="text-xs font-mono text-emerald-500">DURCH KI BEHOBEN</p>
                          </div>
                        ) : (
                          <>
                            <p className="text-[10px] font-mono text-[#6B7280] leading-relaxed">
                              Verstoß noch offen. Dokument für KI-Korrektur hochladen oder manuell beheben.
                            </p>
                            <div className="mt-3 space-y-2">
                              <div className="flex items-center gap-2 text-[9px] font-mono text-[#4B5563]">
                                <span className="w-2 h-2 bg-red-500 flex-shrink-0" />
                                STATUS: HANDLUNGSBEDARF
                              </div>
                              <div className="flex items-center gap-2 text-[9px] font-mono text-[#4B5563]">
                                <span className="w-2 h-2 bg-[#374151] flex-shrink-0" />
                                KORREKTUR: AUSSTEHEND
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Footer */}
          <div className="px-4 py-2.5 bg-[#0A0F1E] border-t border-[#1F2937] flex items-center justify-between">
            <span className="text-[9px] font-mono text-[#4B5563] tracking-wider">
              {filtered.length} ANOMALIEN · {total} GESAMT
            </span>
            <span className="text-[9px] font-mono text-[#4B5563] tracking-wider">
              ANOMALY DETECTION ENGINE V.2.0.4
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
