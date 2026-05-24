import { buildRegionalRows, countryFlag, getRiskMeta } from '../../lib/design';
import { StatusBadge } from './StatusBadge';

interface RegionalRiskTableProps {
  avgScore: number;
  audits: { risk_score: number }[];
}

export function RegionalRiskTable({ avgScore, audits }: RegionalRiskTableProps) {
  const rows = buildRegionalRows(avgScore, audits);

  return (
    <div className="overflow-x-auto">
      <table className="e-table w-full text-sm">
        <thead>
          <tr>
            <th className="text-left px-4 py-2.5 text-label font-medium">Region</th>
            <th className="text-left px-4 py-2.5 text-label font-medium">Land</th>
            <th className="text-right px-4 py-2.5 text-label font-medium">Score</th>
            <th className="text-left px-4 py-2.5 text-label font-medium">Status</th>
            <th className="text-left px-4 py-2.5 text-label font-medium w-32">Verteilung</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const meta = getRiskMeta(row.score);
            const barPct = Math.min(100, (row.score / 10) * 100);
            return (
              <tr key={row.code}>
                <td className="px-4 py-3">
                  <span className="text-lg leading-none" aria-hidden>
                    {countryFlag(row.code)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-[#F9FAFB]">{row.name}</span>
                  <span className="text-caption mono-value ml-2">{row.code}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className="mono-value font-semibold" style={{ color: meta.color }}>
                    {row.score.toFixed(1)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={row.score} variant="risk" />
                </td>
                <td className="px-4 py-3">
                  <div className="h-1.5 bg-[#1F2937] overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{ width: `${barPct}%`, backgroundColor: meta.color }}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
