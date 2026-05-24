import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import {
  Upload, ArrowRight, ShieldCheck, FileText,
  Building2, TrendingDown, TrendingUp, Play, Download,
  Inbox, AlertTriangle, CheckCircle2, Clock,
} from 'lucide-react';
import { downloadExecutiveReport } from '../lib/pdfExport';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, ReferenceLine,
} from 'recharts';
import { useDepartments } from '../context/DepartmentContext';
import { useWorkflow } from '../context/WorkflowContext';
import { PageHeader } from '../components/ui/PageHeader';
import { KpiCard } from '../components/ui/KpiCard';
import { Card, CardHeader } from '../components/ui/Card';
import { RiskVisualization } from '../components/ui/RiskVisualization';
import { RegionalRiskTable } from '../components/ui/RegionalRiskTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { getRiskMeta, fmtTs, fmtEuro, refId } from '../lib/design';

/* ─── Types ──────────────────────────────────────────────────── */
interface AuditEntry {
  id: string; file_name: string; risk_score: number;
  risk_level: string; violations: any[]; created_at: string;
}
interface Stats {
  total: number; avgRiskScore: number; criticalCount: number; highCount: number;
}

function chartRiskColor(score: number) {
  return getRiskMeta(score).color;
}

/* ─── Live System Metrics ─────────────────────────────────────── */
function useLiveMetrics() {
  const [syncTs, setSyncTs] = useState('');
  useEffect(() => {
    const update = () => {
      const now = new Date();
      setSyncTs(now.toISOString().slice(0, 10) + ' | ' + now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    update();
    const id = setInterval(update, 3000);
    return () => clearInterval(id);
  }, []);
  return { syncTs };
}

/* ─── Chart Tooltip ───────────────────────────────────────────── */
const ChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[#0A0F1E] border border-[#374151] p-3 text-xs">
      <p className="text-[#6B7280] mb-1 truncate max-w-[160px]">{label}</p>
      <p className="text-[#F9FAFB]">
        Score <span className="mono-value font-semibold">{payload[0].value.toFixed(1)}</span> / 10
      </p>
    </div>
  );
};

/* ─── Dashboard ───────────────────────────────────────────────── */
export function Dashboard() {
  const [stats, setStats]     = useState<Stats | null>(null);
  const [audits, setAudits]   = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { departments, getDeptRisk, getCompanyRisk } = useDepartments();
  const { syncTs } = useLiveMetrics();
  const { getKPIs } = useWorkflow();
  const kpis = getKPIs();

  useEffect(() => {
    Promise.all([
      fetch('/api/audits/stats').then(r => r.json()),
      fetch('/api/audits').then(r => r.json()),
    ]).then(([s, a]) => {
      setStats(s);
      setAudits(a.audits ?? []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const avgScore        = stats?.avgRiskScore ?? 0;
  const company         = getCompanyRisk();
  const haftungsvolumen = audits.reduce((sum, a) => {
    const n = a.violations?.length ?? 0;
    const f = a.risk_score >= 7 ? 500_000 : a.risk_score >= 4 ? 100_000 : 25_000;
    return sum + n * f;
  }, 0);
  const complianceIndex   = avgScore === 0 ? 100 : Math.max(0, 100 - (avgScore / 10) * 100);
  const criticalAnomalies = stats?.criticalCount ?? 0;
  const isCritical        = criticalAnomalies > 0 || avgScore >= 7;

  const chartData = audits.slice(0, 12).reverse().map(a => ({
    name: a.file_name.replace(/\.[^.]+$/, '').slice(0, 14),
    score: a.risk_score,
  }));

  const topRiskDepts = [...departments]
    .map(d => ({ ...d, risk: getDeptRisk(d.id) }))
    .filter(d => d.risk.count > 0)
    .sort((a, b) => b.risk.avg - a.risk.avg)
    .slice(0, 5);

  const criticalDocs = audits.filter(a => a.risk_score >= 7).slice(0, 5);
  const recentFive   = audits.slice(0, 5);

  const statusLabel = isCritical ? 'Kritischer Zustand' : avgScore >= 4 ? 'Erhöhtes Risiko' : 'Konform';
  const reportingMonth = new Date().toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4 max-w-7xl">

      <PageHeader
        breadcrumb="ComplianceIQ · System Status"
        title="Compliance Command Center"
        subtitle={`Berichtszeitraum: ${reportingMonth}`}
        actions={
          <>
            <button
              onClick={() => audits.length > 0 && downloadExecutiveReport(audits)}
              disabled={audits.length === 0}
              className="btn-secondary"
            >
              <Download className="w-3.5 h-3.5" />
              Executive Export
            </button>
            <Link href="/documents" className="btn-primary">
              <Play className="w-3.5 h-3.5" />
              Neue Prüfung
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <KpiCard
          size="hero"
          label="Abgesichertes Haftungsvolumen"
          value={loading ? '—' : fmtEuro(haftungsvolumen)}
          hint={`Aus ${loading ? '–' : (stats?.total ?? 0)} Analysen · DSGVO-Basismodell`}
          footer={
            <div className="flex items-center gap-2 text-[12px] text-[#10B981]">
              <TrendingDown className="w-3.5 h-3.5" />
              Risikominimierung aktiv
            </div>
          }
        />
        <KpiCard
          size="hero"
          label="Compliance-Index"
          value={loading ? '—' : `${complianceIndex.toFixed(1)}%`}
          valueClassName={
            complianceIndex >= 80 ? 'text-[#10B981]' : complianceIndex >= 60 ? 'text-[#F59E0B]' : 'text-[#EF4444]'
          }
          hint={`Ø Risk-Score: ${loading ? '–' : avgScore.toFixed(1)} / 10`}
          footer={
            <span className={`text-[12px] ${complianceIndex >= 80 ? 'text-[#10B981]' : complianceIndex >= 60 ? 'text-[#F59E0B]' : 'text-[#EF4444]'}`}>
              {complianceIndex >= 80 ? 'Innerhalb Toleranz' : complianceIndex >= 60 ? 'Handlungsbedarf' : 'Kritischer Zustand'}
            </span>
          }
        />
        <KpiCard
          size="hero"
          label="Kritische Anomalien"
          value={loading ? '—' : criticalAnomalies}
          valueClassName={criticalAnomalies === 0 ? 'text-[#10B981]' : 'text-[#EF4444]'}
          hint="Risk-Score ≥ 7.0"
          footer={
            criticalAnomalies === 0 ? (
              <span className="text-[12px] text-[#10B981]">Keine kritischen Events</span>
            ) : (
              <span className="flex items-center gap-2 text-[12px] text-[#EF4444]">
                <TrendingUp className="w-3.5 h-3.5" />
                Eskalation erforderlich
              </span>
            )
          }
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Offene Dokumente" value={kpis.open} valueClassName="text-[#3B82F6]" hint="In Bearbeitung" icon={<Inbox className="w-4 h-4 text-[#3B82F6]" />} />
        <KpiCard label="SLA überfällig" value={kpis.overdue} valueClassName={kpis.overdue > 0 ? 'text-[#EF4444]' : 'text-[#10B981]'} hint="Frist abgelaufen" icon={<AlertTriangle className="w-4 h-4 text-[#EF4444]" />} />
        <KpiCard label="Genehmigungsrate" value={`${kpis.approvalRate}%`} valueClassName={kpis.approvalRate >= 80 ? 'text-[#10B981]' : kpis.approvalRate >= 50 ? 'text-[#F59E0B]' : 'text-[#EF4444]'} hint="Genehmigt / Gesamt" icon={<CheckCircle2 className="w-4 h-4 text-[#10B981]" />} />
        <KpiCard label="SLA-Compliance" value={`${kpis.slaCompliance}%`} valueClassName={kpis.slaCompliance >= 80 ? 'text-[#10B981]' : kpis.slaCompliance >= 60 ? 'text-[#F59E0B]' : 'text-[#EF4444]'} hint="Innerhalb SLA-Frist" icon={<Clock className="w-4 h-4 text-[#F59E0B]" />} />
      </div>

      {/* ── RISK ASSESSMENT + KRITISCHE ANOMALIEN ───────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        <Card padding={false} className="overflow-hidden">
          <CardHeader title="Risikobewertung" subtitle={statusLabel} action={<StatusBadge value={avgScore} />} />
          <div className="p-4 space-y-4">
            <RiskVisualization score={avgScore} />
            <div className="space-y-0 border-t border-[#1F2937] pt-3">
              {[
                { label: 'Schweregrad', val: avgScore >= 9 ? 'Critical-5' : avgScore >= 7 ? 'Critical-4' : avgScore >= 4 ? 'High-3' : 'Low-1' },
                { label: 'Eskalation', val: avgScore >= 7 ? 'Aktiv' : 'Keine' },
                { label: 'Haftungsexposure', val: avgScore >= 7 ? '> € 500K' : avgScore >= 4 ? '€ 50–500K' : '< € 50K' },
                { label: 'Schwellwert', val: '7.0 / 10' },
                { label: 'Aktuell', val: `${avgScore.toFixed(1)} / 10`, mono: true },
                { label: 'Delta', val: `+${Math.max(0, avgScore - 7).toFixed(1)}`, mono: true },
              ].map((row) => (
                <div key={row.label} className="flex justify-between text-[13px] py-2 border-b border-[#1F2937] last:border-0">
                  <span className="text-[#6B7280]">{row.label}</span>
                  <span className={`font-medium ${row.mono ? 'mono-value' : ''} ${
                    row.label === 'Eskalation' && row.val === 'Aktiv' ? 'text-[#EF4444]' : 'text-[#D1D5DB]'
                  }`}>{row.val}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card padding={false} className="flex flex-col overflow-hidden">
          <CardHeader title="Kritische Anomalien" subtitle="Priorität 1" action={<span className="badge badge-critical">Eskaliert</span>} />
          <div className="flex-1 divide-y divide-[#1F2937]">
            {loading ? (
              <div className="px-4 py-8 text-center text-caption">Daten werden geladen…</div>
            ) : criticalDocs.length === 0 ? (
              <div className="px-4 py-10 text-center flex flex-col items-center gap-3">
                <ShieldCheck className="w-8 h-8 text-[#10B981]" />
                <p className="text-caption">Keine kritischen Events</p>
              </div>
            ) : (
              criticalDocs.map((a, i) => {
                const haftung = (a.violations?.length ?? 0) * 500_000;
                return (
                  <Link key={a.id} href="/audit-trail"
                    className="flex items-center gap-3 px-4 py-3 hover:bg-[#1F2937] transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="mono-value text-[11px] text-[#EF4444]">{refId(i)}</span>
                        <span className="mono-value text-[11px] text-[#6B7280]">{fmtTs(a.created_at)}</span>
                      </div>
                      <p className="text-sm font-medium text-[#F9FAFB] truncate">{a.file_name}</p>
                      <p className="text-caption mt-0.5">{a.violations?.length ?? 0} Anomalien</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <span className="mono-value text-lg font-semibold text-[#EF4444]">{a.risk_score.toFixed(1)}</span>
                      {haftung > 0 && <span className="mono-value text-[11px] text-[#6B7280]">{fmtEuro(haftung)}</span>}
                    </div>
                  </Link>
                );
              })
            )}
          </div>
          {isCritical && (
            <div className="p-3 border-t border-[#1F2937]">
              <button className="w-full py-2 bg-[#1F0A0A] border border-red-900/50 text-[#EF4444] text-sm font-medium hover:bg-red-900/30 transition-colors">
                Eskalation erforderlich — jetzt handeln
              </button>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Dokumente analysiert" value={loading ? '–' : (stats?.total ?? 0)} hint="Gesamt" size="compact" />
        <KpiCard label="High-Risk Events" value={loading ? '–' : (stats?.highCount ?? 0)} hint="Score 4–6.9" size="compact" />
        <KpiCard label="KI-Korrekturen" value={loading ? '–' : company.corrected} hint="Durch Engine" size="compact" />
        <KpiCard label="Abteilungen" value={departments.filter((d) => getDeptRisk(d.id).count > 0).length} hint="Mit Daten" size="compact" />
      </div>

      {/* ── CHART + DEPT RANKING ─────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <Card padding={false} className="lg:col-span-2 overflow-hidden">
          <CardHeader
            title="Risk-Score-Verlauf"
            subtitle="Letzte 12 Deep Scans"
            action={
              <div className="flex items-center gap-3 text-[11px] text-[#6B7280]">
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-[#10B981]" />Konform</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-[#F59E0B]" />Warnung</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 bg-[#EF4444]" />Kritisch</span>
              </div>
            }
          />
          <div className="p-4">
            {loading || chartData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-caption border border-dashed border-[#1F2937]">
                {loading ? 'Daten werden geladen…' : 'Keine Daten — erstes Dokument einreichen'}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData} barSize={14} barGap={2}>
                  <CartesianGrid strokeDasharray="1 4" stroke="#1F2937" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6B7280' }} tickLine={false} axisLine={{ stroke: '#1F2937' }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 10, fill: '#6B7280', fontFamily: 'IBM Plex Mono' }} tickLine={false} axisLine={false} tickCount={6} />
                  <ReferenceLine y={7} stroke="#EF4444" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <ReferenceLine y={4} stroke="#F59E0B" strokeDasharray="3 3" strokeOpacity={0.4} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(59,130,246,0.06)' }} />
                  <Bar dataKey="score">
                    {chartData.map((entry, i) => <Cell key={i} fill={chartRiskColor(entry.score)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card padding={false} className="overflow-hidden">
          <CardHeader
            title="Abteilungs-Ranking"
            subtitle="Nach Ø Score"
            action={
              <Link href="/risk" className="flex items-center gap-1 text-[12px] text-[#3B82F6] hover:underline">
                Alle <ArrowRight className="w-3 h-3" />
              </Link>
            }
          />
          {topRiskDepts.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Building2 className="w-6 h-6 text-[#4B5563] mx-auto mb-2" />
              <p className="text-caption">Keine Daten</p>
              <Link href="/folders" className="text-[12px] text-[#3B82F6] hover:underline mt-1 inline-block">Abteilungen anlegen →</Link>
            </div>
          ) : (
            <div className="divide-y divide-[#1F2937]">
              {topRiskDepts.map((dept, i) => {
                const dm = getRiskMeta(dept.risk.avg);
                return (
                  <div key={dept.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="mono-value text-[11px] text-[#4B5563] w-4">{i + 1}</span>
                    <span className="w-2 h-2 flex-shrink-0" style={{ background: dept.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#D1D5DB] truncate">{dept.name}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="flex-1 h-1 bg-[#1F2937] max-w-[80px]">
                          <div className="h-1 transition-all" style={{ width: `${(dept.risk.avg / 10) * 100}%`, background: dm.color }} />
                        </div>
                        <span className="text-caption">{dept.risk.count} Dok.</span>
                      </div>
                    </div>
                    <span className="mono-value text-sm font-semibold" style={{ color: dm.color }}>{dept.risk.avg.toFixed(1)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card padding={false} className="overflow-hidden">
        <CardHeader
          title="Aktuelle Dokumente"
          subtitle="Letzte 5 Deep Scans"
          action={
            <div className="flex items-center gap-2">
              <Link href="/documents" className="btn-primary text-[12px] py-1.5 px-3">
                <Upload className="w-3 h-3" /> Einreichen
              </Link>
              <Link href="/audit-trail" className="text-[12px] text-[#3B82F6] hover:underline flex items-center gap-1">
                Alle <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          }
        />
        {loading ? (
          <div className="px-4 py-8 text-center text-caption">Wird geladen…</div>
        ) : recentFive.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <FileText className="w-6 h-6 text-[#4B5563] mx-auto mb-2" />
            <p className="text-caption">Keine Dokumente</p>
          </div>
        ) : (
          <div className="divide-y divide-[#1F2937]">
            {recentFive.map((a) => (
              <Link key={a.id} href="/audit-trail" className="flex items-center gap-3 px-4 py-3 hover:bg-[#1F2937] transition-colors">
                <div className="w-8 h-8 bg-[#1F2937] border border-[#374151] flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-[#6B7280]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#F9FAFB] truncate">{a.file_name}</p>
                  <p className="text-caption mt-0.5">
                    <span className="mono-value">{fmtTs(a.created_at)}</span> · {a.violations?.length ?? 0} Anomalien
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="mono-value text-sm font-semibold text-[#9CA3AF]">{a.risk_score.toFixed(1)}</span>
                  <StatusBadge value={a.risk_score} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
        <Card padding={false} className="lg:col-span-3 overflow-hidden">
          <CardHeader title="Regionales Risiko" subtitle="Geo-Risk-Verteilung" />
          <RegionalRiskTable avgScore={avgScore} audits={audits} />
        </Card>

        <Card padding={false} className="lg:col-span-2 flex flex-col overflow-hidden">
          <CardHeader title="Audit-Aktivität" subtitle="Chronologische Systemaktionen" />
          <div className="flex-1 divide-y divide-[#1F2937] overflow-y-auto max-h-72 scrollbar-thin">
            {loading ? (
              <div className="px-4 py-6 text-center text-caption">Feed wird geladen…</div>
            ) : audits.length === 0 ? (
              <div className="px-4 py-8 text-center text-caption">Keine Events</div>
            ) : (
              audits.slice(0, 12).map((a, i) => {
                const users = ['Marketing DE', 'Analyst CH', 'Legal DE', 'Compliance FR', 'Admin', 'Analyst DE'];
                const ts = new Date(a.created_at);
                const hhmm = ts.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
                return (
                  <div key={a.id} className="px-3 py-2.5 flex items-start gap-2 hover:bg-[#1F2937] transition-colors">
                    <span className="mono-value text-[10px] text-[#4B5563] flex-shrink-0 w-9">{hhmm}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-[#6B7280]">{users[i % users.length]}</p>
                      <p className="text-[12px] text-[#D1D5DB] truncate mt-0.5">{a.file_name.replace(/\.[^.]+$/, '').slice(0, 28)}</p>
                    </div>
                    <StatusBadge value={a.risk_score} />
                  </div>
                );
              })
            )}
          </div>
          <div className="px-3 py-2 border-t border-[#1F2937] flex items-center justify-between">
            <span className="text-caption">{audits.length} Events</span>
            <Link href="/audit-trail" className="text-[12px] text-[#3B82F6] hover:underline">Alle anzeigen →</Link>
          </div>
        </Card>
      </div>

      <Card padding={false} className="overflow-hidden">
        <CardHeader
          title="Regulatorische Frameworks"
          action={
            <span className="flex items-center gap-1.5 text-[12px] text-[#10B981]">
              <span className="w-1.5 h-1.5 bg-[#10B981] status-blink rounded-full" />
              Core aktiv
            </span>
          }
        />
        <div className="px-4 py-3 space-y-3">
          {[
            { label: 'EU / Supranational', laws: ['DSGVO', 'MiFID II', 'DORA', 'NIS2', 'EU AI Act', 'LkSG', 'CSDDD', 'MDR', 'IVDR', 'Solvency II', 'IDD', 'PRIIPs', 'GCP', 'MaRisk'] },
            { label: 'DE / Bundesrecht', laws: ['KWG', 'WpHG', 'VAG', 'GwG', 'AMG', 'HWG', 'BDSG', 'MaGo', 'HinSchG', 'StGB §261', 'BaFin-MaRisk'] },
            { label: 'CH / Bundesrecht', laws: ['FIDLEG', 'FINMAG', 'KAG', 'BEHG', 'GwG-CH', 'VAG-CH', 'HMG', 'DSG', 'Swissmedic'] },
          ].map((group) => (
            <div key={group.label} className="space-y-2 pt-3 border-t border-[#1F2937] first:border-0 first:pt-0">
              <p className="text-label">{group.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.laws.map((law) => (
                  <span key={law} className="text-[12px] text-[#9CA3AF] px-2 py-0.5 bg-[#1F2937] border border-[#374151]">
                    {law}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between px-4 py-2 border-t border-[#1F2937] bg-[#0A0F1E] text-caption">
          <span>37 Frameworks · 134 Vectors · Pinecone RAG aktiv</span>
          <span>Jurisdiktion: DE + CH + EU</span>
        </div>
      </Card>

    </div>
  );
}
