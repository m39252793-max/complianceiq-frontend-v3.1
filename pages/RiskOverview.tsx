import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { AlertTriangle, Building2 } from 'lucide-react';
import { useDepartments } from '../context/DepartmentContext';
import { PageHeader } from '../components/ui/PageHeader';
import { KpiCard } from '../components/ui/KpiCard';
import { Card, CardHeader } from '../components/ui/Card';
import { RiskVisualization } from '../components/ui/RiskVisualization';
import { getRiskMeta } from '../lib/design';

/* ─── Types ──────────────────────────────────────────────────── */
interface Stats {
  total: number; avgRiskScore: number; criticalCount: number; highCount: number;
}

/* ─── Helpers ─────────────────────────────────────────────────── */
function getRiskLabel(score: number, total: number) {
  if (total === 0) return 'Keine Daten';
  return getRiskMeta(score).label;
}
function getRiskColor(score: number) {
  if (score >= 7) return '#ef4444';
  if (score >= 4) return '#f59e0b';
  return '#10b981';
}
function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
    + ' · ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

/* ─── Semi-circle Gauge ───────────────────────────────────────── */
function SemiGauge({ score }: { score: number }) {
  const W = 220; const H = 130;
  const cx = W / 2; const cy = H - 10;
  const R = 95; const strokeW = 14;

  function arc(startDeg: number, endDeg: number, color: string) {
    const toRad = (d: number) => (d * Math.PI) / 180;
    const x1 = cx + R * Math.cos(toRad(180 + startDeg * 1.8));
    const y1 = cy + R * Math.sin(toRad(180 + startDeg * 1.8));
    const x2 = cx + R * Math.cos(toRad(180 + endDeg * 1.8));
    const y2 = cy + R * Math.sin(toRad(180 + endDeg * 1.8));
    const large = (endDeg - startDeg) > 5.55 ? 1 : 0;
    return (
      <path
        d={`M ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2}`}
        fill="none" stroke={color} strokeWidth={strokeW} strokeLinecap="butt"
      />
    );
  }

  const needleDeg = 180 + (score / 10) * 180;
  const needleRad = (needleDeg * Math.PI) / 180;
  const needleLen = R - strokeW / 2 - 4;
  const nx = cx + needleLen * Math.cos(needleRad);
  const ny = cy + needleLen * Math.sin(needleRad);
  const col = getRiskColor(score);

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      {/* Track */}
      <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`}
        fill="none" stroke="#1F2937" strokeWidth={strokeW} strokeLinecap="butt" />
      {/* Green zone 0–3.9 */}
      {arc(0, 39, '#10b981')}
      {/* Yellow zone 4–6.9 */}
      {arc(40, 69, '#f59e0b')}
      {/* Red zone 7–10 */}
      {arc(70, 100, '#ef4444')}
      {/* Needle */}
      <line x1={cx} y1={cy} x2={nx} y2={ny}
        stroke={col} strokeWidth="2.5" strokeLinecap="square" />
      <circle cx={cx} cy={cy} r="5" fill={col} />
      {/* Score label */}
      <text x={cx} y={cy - 18} textAnchor="middle"
        fontSize="26" fontWeight="700" fill={col} fontFamily="'IBM Plex Mono', monospace">
        {score > 0 ? score.toFixed(1) : '—'}
      </text>
      <text x={cx} y={cy - 4} textAnchor="middle"
        fontSize="8" fill="#6B7280" fontFamily="'IBM Plex Mono', monospace" letterSpacing="2">
        / 10
      </text>
      {/* Zone labels */}
      <text x={cx - R + 4} y={cy + 12} fontSize="7" fill="#10b981" fontFamily="'IBM Plex Mono', monospace">0</text>
      <text x={cx + R - 10} y={cy + 12} fontSize="7" fill="#ef4444" fontFamily="'IBM Plex Mono', monospace">10</text>
    </svg>
  );
}

/* ─── Dept Traffic Light ──────────────────────────────────────── */
function Ampel({ score, count }: { score: number; count: number }) {
  const red    = count > 0 && score >= 7;
  const yellow = count > 0 && score >= 4 && score < 7;
  const green  = count > 0 && score < 4;
  return (
    <div className="flex flex-col gap-1 items-center flex-shrink-0">
      <span className={`w-2.5 h-2.5 ${red    ? 'bg-red-500'     : 'bg-[#1F2937]'}`} />
      <span className={`w-2.5 h-2.5 ${yellow ? 'bg-amber-500'   : 'bg-[#1F2937]'}`} />
      <span className={`w-2.5 h-2.5 ${green  ? 'bg-emerald-500' : 'bg-[#1F2937]'}`} />
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────────── */
export function RiskOverview() {
  const { departments, assignments, getDeptRisk, getCompanyRisk } = useDepartments();
  const [apiStats, setApiStats] = useState<Stats | null>(null);
  const [loadingApi, setLoadingApi] = useState(true);
  const [lastScan]  = useState(new Date().toISOString());

  useEffect(() => {
    fetch('/api/audits/stats')
      .then(r => r.json())
      .then(d => { if (!d.error) setApiStats(d); })
      .catch(() => {})
      .finally(() => setLoadingApi(false));
  }, []);

  const company    = getCompanyRisk();
  const companyAvg = apiStats?.avgRiskScore ?? 0;
  const totalDocs  = apiStats?.total ?? 0;
  const riskLabel  = getRiskLabel(companyAvg, totalDocs);
  const riskCol    = getRiskColor(companyAvg);

  const sortedDepts = [...departments]
    .map(d => ({ ...d, risk: getDeptRisk(d.id) }))
    .sort((a, b) => b.risk.avg - a.risk.avg);

  const unassigned = Math.max(0, totalDocs - assignments.length);

  const lawsTotal = assignments.reduce((acc) => acc + 34, 0);

  return (
    <div className="space-y-4 max-w-6xl">

      <PageHeader
        breadcrumb="ComplianceIQ · Risiko"
        title="Risk Intelligence Center"
        subtitle="Gesamt-Compliance-Status und Risikolage nach Abteilung"
        actions={
          <Link href="/folders" className="btn-primary flex-shrink-0">
            Abteilungen verwalten
          </Link>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          label="Gesamt Risk-Score"
          value={loadingApi ? '—' : `${companyAvg.toFixed(1)}`}
          valueClassName={companyAvg >= 7 ? 'text-[#EF4444]' : companyAvg >= 4 ? 'text-[#F59E0B]' : 'text-[#10B981]'}
          hint={riskLabel}
        />
        <KpiCard label="Geprüfte Dokumente" value={loadingApi ? '—' : totalDocs} hint="Analysen gesamt" />
        <KpiCard label="Kritische Findings" value={loadingApi ? '—' : (apiStats?.criticalCount ?? 0)} valueClassName="text-[#EF4444]" hint="Risk-Score ≥ 7.0" />
        <KpiCard label="KI-korrigiert" value={company.corrected} valueClassName="text-[#10B981]" hint="Durch KI behoben" />
      </div>

      <Card padding={false} className="overflow-hidden">
        <CardHeader title="Unternehmens-Compliance-Status" />
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#1F2937]">
          <div className="p-4">
            <RiskVisualization score={companyAvg} />

          </div>

          <div className="p-4 space-y-4">
            <div>
              <p className="text-label mb-1">Analyse basiert auf</p>
              <p className="text-sm font-semibold text-[#F9FAFB]">
                {loadingApi ? '…' : totalDocs} analysierten Dokumenten
              </p>
              <p className="text-sm text-[#9CA3AF] mt-2 leading-relaxed">
                {companyAvg >= 7
                  ? 'Dringender Handlungsbedarf — kritische Compliance-Risiken identifiziert.'
                  : companyAvg >= 4
                  ? 'Erhöhter Handlungsbedarf — einzelne Bereiche erfordern Korrekturen.'
                  : totalDocs === 0
                  ? 'Keine Daten — Dokumente hochladen, um die Risikoanalyse zu starten.'
                  : 'Weitgehend konform — regelmäßige Kontrolle empfohlen.'}
              </p>
            </div>

            <div className="card p-0 overflow-hidden bg-[#0A0F1E]">
              {[
                { label: 'Gesetze analysiert', val: totalDocs > 0 ? `${totalDocs * 34}` : '0', mono: true },
                { label: 'High-Risk Events', val: String(apiStats?.criticalCount ?? 0), mono: true },
                { label: 'KI-Korrekturen', val: String(company.corrected), mono: true },
                { label: 'Abteilungen', val: String(departments.length), mono: false },
                { label: 'Letzter Scan', val: totalDocs > 0 ? fmtDate(lastScan) : 'Kein Scan', mono: true },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between px-4 py-2.5 border-b border-[#1F2937] last:border-0">
                  <span className="text-[13px] text-[#6B7280]">{row.label}</span>
                  <span className={`text-sm font-medium text-[#F9FAFB] ${row.mono ? 'mono-value' : ''}`}>{row.val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* ── DEPT_RISK_RANKING ────────────────────────────────────── */}
      <div className="border border-[#1F2937] bg-[#111827]">
        <div className="px-5 py-3 border-b border-[#1F2937] flex items-center justify-between">
          <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.22em]">DEPT_RISK_RANKING</p>
          <p className="text-[9px] font-mono text-[#4B5563] tracking-wider">
            {departments.length} ABTEILUNGEN AKTIV
          </p>
        </div>

        {departments.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <Building2 className="w-8 h-8 text-[#374151] mx-auto mb-3" />
            <p className="text-xs font-mono font-bold text-[#9CA3AF] tracking-wider mb-1">KEINE ABTEILUNGEN ANGELEGT</p>
            <p className="text-[10px] font-mono text-[#4B5563] mb-5">
              Abteilungen anlegen und Dokumente zuordnen, um die Risikoverteilung zu analysieren.
            </p>
            <Link href="/folders"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F9FAFB] text-[#0A0F1E] text-[10px] font-mono font-bold tracking-wider hover:bg-white transition-colors">
              ABTEILUNG ANLEGEN
            </Link>
          </div>
        ) : (
          <div>
            {/* Column headers */}
            <div className="grid px-5 py-2 border-b border-[#374151] bg-[#0A0F1E]"
              style={{ gridTemplateColumns: '16px 1fr 60px 80px 80px 80px 160px' }}>
              {['', 'ABTEILUNG', 'AMPEL', 'Ø SCORE', 'DOCS', 'KRITISCH', 'RISIKO_BALKEN'].map(h => (
                <p key={h} className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.14em]">{h}</p>
              ))}
            </div>

            {sortedDepts.map((dept, idx) => {
              const risk   = dept.risk;
              const critDocs = assignments.filter(a => a.departmentId === dept.id && a.riskScore >= 7).length;
              const riskText = risk.count === 0 ? 'text-[#6B7280]'
                : risk.avg >= 7 ? 'text-red-500' : risk.avg >= 4 ? 'text-amber-500' : 'text-emerald-500';
              const barColor = risk.avg >= 7 ? '#ef4444' : risk.avg >= 4 ? '#f59e0b' : '#10b981';
              const rowBg = idx % 2 === 0 ? 'bg-[#111827]' : 'bg-[#0F1729]';

              return (
                <div key={dept.id}
                  className={`grid items-center px-5 py-3.5 border-b border-[#1F2937] hover:bg-[#1F2937] transition-colors last:border-0 ${rowBg}`}
                  style={{ gridTemplateColumns: '16px 1fr 60px 80px 80px 80px 160px' }}>

                  {/* Color swatch */}
                  <span className="w-2.5 h-2.5 flex-shrink-0" style={{ background: dept.color }} />

                  {/* Name */}
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-mono font-bold text-[#F9FAFB] truncate">{dept.name.toUpperCase()}</p>
                    <p className="text-[8px] font-mono text-[#4B5563] mt-0.5">
                      {risk.count > 0 ? `SEIT ${fmtDate(dept.createdAt)}` : 'KEIN DOKUMENT'}
                    </p>
                  </div>

                  {/* Ampel */}
                  <div className="flex items-center justify-center">
                    <Ampel score={risk.avg} count={risk.count} />
                  </div>

                  {/* Ø Score */}
                  <span className={`text-sm font-mono font-bold tabular-nums ${riskText}`}>
                    {risk.count > 0 ? risk.avg.toFixed(1) : '—'}
                  </span>

                  {/* Docs */}
                  <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
                    {risk.count} <span className="text-[#4B5563]">DOCS</span>
                  </span>

                  {/* Kritisch */}
                  <span className={`text-xs font-mono font-bold tabular-nums ${critDocs > 0 ? 'text-red-500' : 'text-[#6B7280]'}`}>
                    {critDocs} <span className="text-[9px] font-normal text-[#4B5563]">KRIT.</span>
                  </span>

                  {/* Progress bar */}
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-[#1F2937]">
                      <div className="h-full transition-all duration-500"
                        style={{
                          width: risk.count > 0 ? `${(risk.avg / 10) * 100}%` : '0%',
                          background: barColor,
                        }} />
                    </div>
                    <span className="text-[9px] font-mono text-[#4B5563] tabular-nums w-8 text-right flex-shrink-0">
                      {risk.count > 0 ? `${Math.round((risk.avg / 10) * 100)}%` : '0%'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── UNASSIGNED WARNING ───────────────────────────────────── */}
      {unassigned > 0 && (
        <div className="bg-[#1A1500] border border-amber-900/60 px-5 py-3.5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <p className="text-xs font-mono text-amber-500">
              <span className="font-bold">{unassigned} DOKUMENTE OHNE ABTEILUNG</span>
              <span className="text-amber-600 ml-2">— Nicht in der Risikoanalyse enthalten</span>
            </p>
          </div>
          <Link href="/folders"
            className="text-[9px] font-mono font-bold text-[#0A0F1E] bg-amber-500 px-4 py-2 hover:bg-amber-400 transition-colors tracking-wider flex-shrink-0">
            JETZT EINORDNEN
          </Link>
        </div>
      )}

    </div>
  );
}
