import { useState } from 'react';
import { Scale, Search, Calendar, TrendingUp } from 'lucide-react';
import { regulations } from '../data';
import { Badge } from '../components/Badge';
import { formatDate } from '../lib/utils';

function ComplianceBar({ rate }: { rate: number }) {
  const color = rate >= 90 ? 'bg-emerald-500' : rate >= 75 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-[#1F2937] h-1 min-w-[80px]">
        <div className={`h-1 transition-all ${color}`} style={{ width: `${rate}%` }} />
      </div>
      <span className={`text-xs font-mono font-semibold tabular-nums ${rate >= 90 ? 'text-emerald-400' : rate >= 75 ? 'text-amber-400' : 'text-red-400'}`}>
        {rate}%
      </span>
    </div>
  );
}

export function Regulations() {
  const [search, setSearch] = useState('');

  const filtered = regulations.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    r.description.toLowerCase().includes(search.toLowerCase()) ||
    r.jurisdiction.toLowerCase().includes(search.toLowerCase()) ||
    r.authority.toLowerCase().includes(search.toLowerCase())
  );

  const avgCompliance = Math.round(
    regulations.reduce((acc, r) => acc + r.complianceRate, 0) / regulations.length
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-[#1F2937]">
        <div>
          <p className="text-label mb-1">ComplianceIQ · Regulations</p>
          <h1 className="text-xl font-semibold text-[#F9FAFB] tracking-tight">Regulatorische Vorschriften</h1>
          <p className="text-caption mt-1">
            {regulations.length} Vorschriften · Ø {avgCompliance}% Compliance
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="card p-4 border-[#10B981]/30">
          <p className="text-label text-[#10B981] mb-1">Konform</p>
          <p className="text-2xl font-semibold text-[#10B981] mono-value">
            {regulations.filter(r => r.status === 'compliant').length}
          </p>
        </div>
        <div className="card p-4 border-[#3B82F6]/30">
          <p className="text-label text-[#3B82F6] mb-1">In Prüfung</p>
          <p className="text-2xl font-semibold text-[#3B82F6] mono-value">
            {regulations.filter(r => r.status === 'in-review').length}
          </p>
        </div>
        <div className="card p-4 border-[#EF4444]/30">
          <p className="text-label text-[#EF4444] mb-1">Nicht konform</p>
          <p className="text-2xl font-semibold text-[#EF4444] mono-value">
            {regulations.filter(r => r.status === 'non-compliant').length}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-[#111827] border border-[#1F2937] p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563]" />
          <input
            type="text"
            placeholder="Suche nach Regulation, Behörde, Jurisdiktion…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-[#0A0F1E] border border-[#374151] text-[#F9FAFB] placeholder:text-[#4B5563] focus:outline-none focus:border-[#6B7280] font-mono"
          />
        </div>
      </div>

      {/* Regulations table */}
      <div className="bg-[#111827] border border-[#1F2937] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#0A0F1E] border-b border-[#374151]">
                <th className="text-left px-5 py-3 text-[9px] font-mono font-semibold text-[#6B7280] tracking-[0.15em] uppercase">Regulation</th>
                <th className="text-left px-5 py-3 text-[9px] font-mono font-semibold text-[#6B7280] tracking-[0.15em] uppercase hidden md:table-cell">Behörde</th>
                <th className="text-left px-5 py-3 text-[9px] font-mono font-semibold text-[#6B7280] tracking-[0.15em] uppercase hidden lg:table-cell">Jurisdiktion</th>
                <th className="text-left px-5 py-3 text-[9px] font-mono font-semibold text-[#6B7280] tracking-[0.15em] uppercase">Compliance</th>
                <th className="text-left px-5 py-3 text-[9px] font-mono font-semibold text-[#6B7280] tracking-[0.15em] uppercase hidden sm:table-cell">Nächste Prüfung</th>
                <th className="text-left px-5 py-3 text-[9px] font-mono font-semibold text-[#6B7280] tracking-[0.15em] uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2937]">
              {filtered.map((reg, idx) => (
                <tr key={reg.id} className={`transition-colors cursor-pointer hover:bg-[#1F2937] ${idx % 2 === 0 ? 'bg-[#111827]' : 'bg-[#1A2235]'}`}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-[#1F2937] border border-[#374151] flex items-center justify-center flex-shrink-0">
                        <Scale className="w-4 h-4 text-[#6B7280]" />
                      </div>
                      <div>
                        <p className="font-semibold text-[#F9FAFB] text-sm">{reg.name}</p>
                        <p className="text-xs text-[#6B7280] hidden sm:block line-clamp-1 max-w-[200px] font-mono">{reg.description}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-[#9CA3AF] font-mono text-xs hidden md:table-cell">{reg.authority}</td>
                  <td className="px-5 py-4 text-[#9CA3AF] font-mono text-xs hidden lg:table-cell">{reg.jurisdiction}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-3.5 h-3.5 text-[#4B5563] flex-shrink-0" />
                      <ComplianceBar rate={reg.complianceRate} />
                    </div>
                  </td>
                  <td className="px-5 py-4 hidden sm:table-cell">
                    <div className="flex items-center gap-1 text-[#9CA3AF] font-mono text-xs">
                      <Calendar className="w-3.5 h-3.5 text-[#4B5563]" />
                      {formatDate(reg.nextReviewDate)}
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <Badge variant="status" value={reg.status}>
                      {reg.status.replace('-', ' ')}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 bg-[#111827] border border-[#1F2937]">
          <Scale className="w-12 h-12 text-[#4B5563] mx-auto mb-3" />
          <p className="text-[#9CA3AF] font-medium">Keine Regulations gefunden</p>
          <p className="text-[#4B5563] text-sm font-mono mt-1">Suchbegriff anpassen</p>
        </div>
      )}
    </div>
  );
}
