import { cn } from '../../lib/utils';
import { getRiskMeta } from '../../lib/design';

type Variant = 'risk' | 'severity' | 'status';

interface StatusBadgeProps {
  /** Risk score 0–10, or severity/status string */
  value: number | string;
  variant?: Variant;
  className?: string;
}

const severityLabels: Record<string, string> = {
  critical: 'Kritisch',
  high: 'Hoch',
  medium: 'Mittel',
  low: 'Niedrig',
};

const statusLabels: Record<string, string> = {
  open: 'Offen',
  'in-progress': 'In Bearbeitung',
  resolved: 'Gelöst',
  compliant: 'Konform',
  active: 'Aktiv',
};

export function StatusBadge({ value, variant = 'risk', className }: StatusBadgeProps) {
  if (variant === 'risk' && typeof value === 'number') {
    const meta = getRiskMeta(value);
    return (
      <span className={cn('badge', meta.badgeClass, className)}>
        {meta.label}
      </span>
    );
  }

  const key = String(value).toLowerCase();
  const label =
    variant === 'severity'
      ? severityLabels[key] ?? key
      : statusLabels[key] ?? key;

  const cls =
    key === 'critical' || key === 'high' || key === 'open'
      ? 'badge-critical'
      : key === 'medium' || key === 'elevated' || key === 'in-progress'
        ? 'badge-warning'
        : 'badge-ok';

  return <span className={cn('badge', cls, className)}>{label}</span>;
}
