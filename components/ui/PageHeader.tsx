import { cn } from '../../lib/utils';

interface PageHeaderProps {
  breadcrumb: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({ breadcrumb, title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[#1F2937]', className)}>
      <div>
        <p className="text-label mb-1">{breadcrumb}</p>
        <h1 className="text-xl font-semibold text-[#F9FAFB] tracking-tight">{title}</h1>
        {subtitle && <p className="text-caption mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  );
}
