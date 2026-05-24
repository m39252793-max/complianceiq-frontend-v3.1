import { cn } from '../../lib/utils';

type KpiSize = 'hero' | 'default' | 'compact';

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  footer?: React.ReactNode;
  valueClassName?: string;
  size?: KpiSize;
  icon?: React.ReactNode;
  className?: string;
}

const valueSize: Record<KpiSize, string> = {
  hero: 'text-4xl font-semibold',
  default: 'text-3xl font-semibold',
  compact: 'text-2xl font-semibold',
};

export function KpiCard({
  label,
  value,
  hint,
  footer,
  valueClassName,
  size = 'default',
  icon,
  className,
}: KpiCardProps) {
  return (
    <div className={cn('card flex flex-col', size === 'hero' ? 'p-5' : 'p-4', className)}>
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <p className="text-label">{label}</p>
      </div>
      <p className={cn(valueSize[size], 'text-[#F9FAFB] mono-value leading-none', valueClassName)}>
        {value}
      </p>
      {hint && <p className="text-caption mt-2">{hint}</p>}
      {footer && (
        <div className="mt-3 pt-3 border-t border-[#1F2937]">{footer}</div>
      )}
    </div>
  );
}
