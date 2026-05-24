/** Shared design tokens and helpers — ComplianceIQ Enterprise */

export const colors = {
  bg: '#0A0F1E',
  surface: '#111827',
  border: '#1F2937',
  borderStrong: '#374151',
  primary: '#3B82F6',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  text: '#F9FAFB',
  muted: '#6B7280',
  subtle: '#9CA3AF',
} as const;

export type RiskLevel = 'critical' | 'elevated' | 'compliant';

export function getRiskLevel(score: number): RiskLevel {
  if (score >= 7) return 'critical';
  if (score >= 4) return 'elevated';
  return 'compliant';
}

export function getRiskMeta(score: number) {
  const level = getRiskLevel(score);
  const map = {
    critical: {
      label: 'Kritisch',
      color: colors.danger,
      badgeClass: 'badge-critical',
      textClass: 'text-[#EF4444]',
    },
    elevated: {
      label: 'Warnung',
      color: colors.warning,
      badgeClass: 'badge-warning',
      textClass: 'text-[#F59E0B]',
    },
    compliant: {
      label: 'Konform',
      color: colors.success,
      badgeClass: 'badge-ok',
      textClass: 'text-[#10B981]',
    },
  };
  return { level, ...map[level], score };
}

export function fmtTs(iso: string) {
  const d = new Date(iso);
  return (
    d.toISOString().slice(0, 10) +
    ' · ' +
    d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  );
}

export function fmtEuro(n: number) {
  if (n >= 1_000_000) return `€ ${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `€ ${(n / 1_000).toFixed(0)}K`;
  return `€ ${n}`;
}

export function refId(idx: number) {
  const prefixes = ['KWG', 'HWG', 'DSGVO', 'MIFID', 'DORA'];
  return `C-${prefixes[idx % prefixes.length]}-${String(idx + 1).padStart(3, '0')}`;
}

/** Country flag emoji from ISO code */
export function countryFlag(code: string): string {
  const flags: Record<string, string> = {
    US: '🇺🇸', UK: '🇬🇧', DE: '🇩🇪', FR: '🇫🇷', CH: '🇨🇭',
    IT: '🇮🇹', JP: '🇯🇵', AT: '🇦🇹', NL: '🇳🇱', EU: '🇪🇺',
  };
  return flags[code] ?? '🌐';
}

export interface RegionalRiskRow {
  code: string;
  name: string;
  score: number;
}

export const REGIONAL_DEFAULT: RegionalRiskRow[] = [
  { code: 'DE', name: 'Deutschland', score: 0 },
  { code: 'US', name: 'USA', score: 4.4 },
  { code: 'UK', name: 'Vereinigtes Königreich', score: 3.2 },
  { code: 'FR', name: 'Frankreich', score: 5.1 },
  { code: 'CH', name: 'Schweiz', score: 3.1 },
  { code: 'IT', name: 'Italien', score: 6.7 },
  { code: 'JP', name: 'Japan', score: 2.8 },
];

export function buildRegionalRows(
  avgScore: number,
  audits: { risk_score: number }[]
): RegionalRiskRow[] {
  const deScore =
    audits.length > 0
      ? audits.reduce((s, a) => s + a.risk_score, 0) / audits.length
      : avgScore;
  return REGIONAL_DEFAULT.map((r) => ({
    ...r,
    score: r.code === 'DE' ? deScore : r.score,
  })).sort((a, b) => b.score - a.score);
}
