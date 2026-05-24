import { cn } from '../lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'risk' | 'status' | 'default';
  value?: string;
  className?: string;
}

function getRiskStyle(value: string) {
  const v = value?.toLowerCase();
  if (v === 'critical')  return 'bg-[#1F0A0A] text-red-400 border border-red-900/40';
  if (v === 'high')      return 'bg-[#1F0A0A] text-red-400 border border-red-900/40';
  if (v === 'medium')    return 'bg-[#1A1500] text-amber-400 border border-amber-900/40';
  if (v === 'low')       return 'bg-[#0A1A0F] text-emerald-400 border border-emerald-900/40';
  return 'bg-[#1F2937] text-[#9CA3AF] border border-[#374151]';
}

function getStatusStyle(value: string) {
  const v = value?.toLowerCase();
  if (v === 'compliant')       return 'bg-[#0A1A0F] text-emerald-400 border border-emerald-900/40';
  if (v === 'active')          return 'bg-[#0A1A0F] text-emerald-400 border border-emerald-900/40';
  if (v === 'in-review')       return 'badge-primary';
  if (v === 'under-review')    return 'badge-primary';
  if (v === 'non-compliant')   return 'bg-[#1F0A0A] text-red-400 border border-red-900/40';
  if (v === 'draft')           return 'bg-[#1F2937] text-[#9CA3AF] border border-[#374151]';
  if (v === 'archived')        return 'bg-[#1F2937] text-[#6B7280] border border-[#374151]';
  if (v === 'scheduled')       return 'bg-[#1A1500] text-amber-400 border border-amber-900/40';
  if (v === 'in-progress')     return 'badge-primary';
  if (v === 'completed')       return 'bg-[#0A1A0F] text-emerald-400 border border-emerald-900/40';
  if (v === 'overdue')         return 'bg-[#1F0A0A] text-red-400 border border-red-900/40';
  if (v === 'open')            return 'bg-[#1F0A0A] text-red-400 border border-red-900/40';
  if (v === 'investigating')   return 'bg-[#1A1500] text-amber-400 border border-amber-900/40';
  if (v === 'resolved')        return 'bg-[#0A1A0F] text-emerald-400 border border-emerald-900/40';
  return 'bg-[#1F2937] text-[#9CA3AF] border border-[#374151]';
}

export function Badge({ children, variant = 'default', value, className }: BadgeProps) {
  const colorClass = variant === 'risk' && value
    ? getRiskStyle(value)
    : variant === 'status' && value
    ? getStatusStyle(value)
    : 'bg-[#1F2937] text-[#9CA3AF] border border-[#374151]';

  return (
    <span className={cn(
      'badge text-xs font-medium capitalize',
      colorClass,
      className
    )}>
      {children}
    </span>
  );
}
