import { cn } from '../../lib/utils';

export function Card({
  children,
  className,
  padding = true,
}: {
  children: React.ReactNode;
  className?: string;
  padding?: boolean;
}) {
  return (
    <div className={cn('card', padding && 'p-4', className)}>{children}</div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'px-4 py-2.5 border-b border-[#1F2937] bg-[#111827] flex items-center justify-between gap-3',
        className
      )}
    >
      <div>
        <p className="text-sm font-medium text-[#F9FAFB]">{title}</p>
        {subtitle && <p className="text-caption mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
