import { getRiskMeta } from '../../lib/design';

/** Professional risk score display — segmented bar + score (replaces gauge/tacho) */
export function RiskVisualization({ score, compact = false }: { score: number; compact?: boolean }) {
  const meta = getRiskMeta(score);
  const pct = Math.min(100, (score / 10) * 100);

  const zones = [
    { end: 40, color: '#10B981', label: 'Konform' },
    { end: 70, color: '#F59E0B', label: 'Warnung' },
    { end: 100, color: '#EF4444', label: 'Kritisch' },
  ];

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4 w-full'}>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-label mb-1">Risiko-Score</p>
          <div className="flex items-baseline gap-1">
            <span
              className="mono-value font-semibold leading-none"
              style={{ fontSize: compact ? '2rem' : '2.75rem', color: meta.color }}
            >
              {score.toFixed(1)}
            </span>
            <span className="text-caption mono-value">/ 10</span>
          </div>
        </div>
        <span className={`badge ${meta.badgeClass}`}>{meta.label}</span>
      </div>

      {/* Track with threshold markers */}
      <div className="relative h-2 bg-[#1F2937] overflow-hidden">
        {zones.map((z, i) => {
          const start = i === 0 ? 0 : zones[i - 1].end;
          return (
            <div
              key={z.label}
              className="absolute top-0 bottom-0 opacity-30"
              style={{
                left: `${start}%`,
                width: `${z.end - start}%`,
                backgroundColor: z.color,
              }}
            />
          );
        })}
        <div
          className="absolute top-0 bottom-0 left-0 transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: meta.color }}
        />
        <div
          className="absolute top-0 bottom-0 w-px bg-[#6B7280]/60"
          style={{ left: '70%' }}
          title="Schwellwert 7.0"
        />
      </div>

      <div className="flex justify-between text-[11px] text-[#6B7280]">
        <span>0</span>
        <span className="mono-value">Schwelle 7.0</span>
        <span>10</span>
      </div>

      {!compact && (
        <div className="grid grid-cols-3 gap-2 pt-1">
          {zones.map((z) => (
            <div key={z.label} className="flex items-center gap-1.5">
              <span className="w-2 h-2 flex-shrink-0" style={{ backgroundColor: z.color }} />
              <span className="text-[11px] text-[#6B7280]">{z.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
