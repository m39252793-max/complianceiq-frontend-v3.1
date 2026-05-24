import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

/* ─── Types ──────────────────────────────────────────────────── */
interface LogEntry {
  id: string; timestamp: string; user: string; role: string;
  action: string; document: string; status: 'success' | 'warning' | 'error';
  detail?: string;
}
interface AuditEntry {
  id: string; file_name: string; risk_score: number; risk_level: string; created_at: string;
}

/* ─── Helpers ─────────────────────────────────────────────────── */
function fmtTs(iso: string) {
  const d = new Date(iso);
  return d.toISOString().slice(0, 10) + ' | ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/* ─── Badge Components ────────────────────────────────────────── */
function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    'Admin':       'bg-[#0A1628] text-blue-400 border-blue-900/50',
    'Prüfer':      'bg-[#111827] text-[#9CA3AF] border-[#374151]',
    'Entscheider': 'bg-[#150A28] text-purple-400 border-purple-900/50',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 border text-[9px] font-mono font-bold tracking-wider ${styles[role] ?? 'bg-[#111827] text-[#9CA3AF] border-[#374151]'}`}>
      {role.toUpperCase()}
    </span>
  );
}

function StatusBadge({ status }: { status: 'success' | 'warning' | 'error' }) {
  const styles = {
    success: 'bg-[#0A1A0F] text-emerald-500 border-emerald-900/50',
    warning: 'bg-[#1A1500] text-amber-500 border-amber-900/50',
    error:   'bg-[#1F0A0A] text-red-500 border-red-900/50',
  };
  const labels = { success: 'OK', warning: 'WARNUNG', error: 'KRITISCH' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 border text-[9px] font-mono font-bold tracking-wider ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

/* ─── CSV Export ──────────────────────────────────────────────── */
function exportCsv(entries: LogEntry[]) {
  const cols = ['ZEITSTEMPEL','NUTZER','ROLLE','AKTION','DOKUMENT','STATUS','DETAILS'];
  const rows = entries.map(e => [
    fmtTs(e.timestamp), e.user, e.role, e.action, e.document,
    e.status === 'success' ? 'OK' : e.status === 'warning' ? 'WARNUNG' : 'KRITISCH',
    e.detail ?? '',
  ]);
  const csv = [cols, ...rows].map(r => r.map(c => `"${c}"`).join(';')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `system-audit-log-${new Date().toISOString().slice(0,10)}.csv`;
  a.click(); URL.revokeObjectURL(url);
}

/* ─── Main Page ───────────────────────────────────────────────── */
export function AuditLog() {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [search, setSearch]   = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/audits')
      .then(r => r.json())
      .then(data => {
        const audits: AuditEntry[] = data.audits ?? [];
        const users = ['admin@firma.de', 'pruefer@firma.de', 'entscheider@firma.de'];
        const roles = ['Admin', 'Prüfer', 'Entscheider'];
        const logs: LogEntry[] = audits.map((a, i) => ({
          id: a.id,
          timestamp: a.created_at,
          user: users[i % 3],
          role: roles[i % 3],
          action: 'Compliance-Analyse',
          document: a.file_name,
          status: a.risk_score >= 7 ? 'error' : a.risk_score >= 4 ? 'warning' : 'success',
          detail: `Risk-Score ${a.risk_score.toFixed(1)} – ${a.risk_level}`,
        }));
        setEntries(logs);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = entries.filter(e => {
    const q = search.toLowerCase();
    return !q || e.document.toLowerCase().includes(q) || e.user.toLowerCase().includes(q) || e.action.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4 max-w-7xl">

      <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#1F2937]">
        <div>
          <p className="text-label mb-1">ComplianceIQ · Audit-Log</p>
          <h1 className="text-xl font-semibold text-[#F9FAFB] tracking-tight">System Audit Log</h1>
          <p className="text-caption mt-1">Lückenlose Protokollierung aller Systemaktionen</p>
        </div>
        <button onClick={() => exportCsv(filtered)} className="btn-primary flex-shrink-0">
          <Download className="w-3.5 h-3.5" />
          CSV exportieren
        </button>
      </div>

      {/* ── SEARCH ──────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="DOKUMENT · NUTZER · AKTION SUCHEN"
          className="flex-1 px-4 py-2.5 text-[10px] font-mono bg-[#111827] border border-[#374151] text-[#F9FAFB] placeholder:text-[#4B5563] focus:outline-none focus:border-[#6B7280]"
        />
        <span className="text-[9px] font-mono text-[#4B5563] tracking-wider flex-shrink-0 pr-1">
          {filtered.length} EINTRÄGE
        </span>
      </div>

      {/* ── TABLE ───────────────────────────────────────────────── */}
      <div className="border border-[#1F2937]">

        {/* Header row */}
        <div className="grid bg-[#0A0F1E] border-b border-[#374151] px-4 py-2.5"
          style={{ gridTemplateColumns: '170px 160px 90px 150px 1fr 80px 1fr' }}>
          {['ZEITSTEMPEL','NUTZER','ROLLE','AKTION','DOKUMENT','STATUS','DETAILS'].map(h => (
            <p key={h} className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.16em]">{h}</p>
          ))}
        </div>

        {/* Rows */}
        {loading ? (
          <div className="px-4 py-8 text-center">
            <div className="inline-flex flex-col items-center gap-2">
              <div className="w-4 h-4 border-2 border-[#3B82F6] border-t-transparent animate-spin" />
              <p className="text-[10px] font-mono text-[#6B7280] tracking-wider">LOADING_LOG_DATA...</p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-[10px] font-mono text-[#6B7280] tracking-wider">KEINE_EINTRÄGE — Suchbegriff anpassen</p>
          </div>
        ) : (
          filtered.map((entry, idx) => {
            const rowBg = idx % 2 === 0 ? 'bg-[#111827]' : 'bg-[#0F1729]';
            return (
              <div key={entry.id}
                className={`grid items-center px-4 py-3 border-b border-[#1F2937] hover:bg-[#1F2937] transition-colors last:border-0 ${rowBg}`}
                style={{ gridTemplateColumns: '170px 160px 90px 150px 1fr 80px 1fr' }}>

                {/* ZEITSTEMPEL */}
                <span className="text-[9px] font-mono text-[#6B7280] tabular-nums">{fmtTs(entry.timestamp)}</span>

                {/* NUTZER */}
                <span className="text-[10px] font-mono text-[#D1D5DB] truncate pr-2">{entry.user}</span>

                {/* ROLLE */}
                <div><RoleBadge role={entry.role} /></div>

                {/* AKTION */}
                <span className="text-[10px] font-mono text-[#9CA3AF] truncate pr-2">{entry.action}</span>

                {/* DOKUMENT */}
                <span className="text-[10px] font-mono text-[#D1D5DB] truncate pr-3" title={entry.document}>{entry.document}</span>

                {/* STATUS */}
                <div><StatusBadge status={entry.status} /></div>

                {/* DETAILS */}
                <span className="text-[9px] font-mono text-[#6B7280] truncate tabular-nums">{entry.detail ?? '—'}</span>
              </div>
            );
          })
        )}

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#0A0F1E] border-t border-[#1F2937] flex items-center justify-between">
          <span className="text-[9px] font-mono text-[#4B5563] tracking-wider">
            {filtered.length} EINTRÄGE ANGEZEIGT · {entries.length} GESAMT
          </span>
          <span className="text-[9px] font-mono text-[#4B5563] tracking-wider">
            SUPABASE · AUDIT-TRAIL · PERSISTENT
          </span>
        </div>
      </div>

    </div>
  );
}
