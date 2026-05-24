import { Link, useRoute } from 'wouter';
import {
  LayoutDashboard, AlertTriangle,
  Scale, Shield, Menu, X, Upload, History,
  Users, ScrollText, FolderOpen, PieChart, ScanSearch,
  Bell, ChevronRight, ChevronDown, Building2, Star, BookOpen,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '../lib/utils';
import { useWorkflow } from '../context/WorkflowContext';
import { useDepartments } from '../context/DepartmentContext';
import { NotificationCenter } from './NotificationCenter';

const navGroups = [
  {
    label: 'Monitoring',
    items: [
      { name: 'System Status', href: '/', icon: LayoutDashboard },
      { name: 'Risiko', href: '/risk', icon: PieChart },
      { name: 'Anomalien', href: '/issues', icon: AlertTriangle },
    ],
  },
  {
    label: 'Dokumente & Prüfung',
    items: [
      { name: 'Dokumente', href: '/documents', icon: Upload },
      { name: 'Auditor', href: '/auditor', icon: ScanSearch },
      { name: 'Ordner', href: '/folders', icon: FolderOpen },
    ],
  },
  {
    label: 'Audit',
    items: [
      { name: 'Audit Trail', href: '/audit-trail', icon: History },
      { name: 'Audit-Log', href: '/audit-log', icon: ScrollText },
    ],
  },
  {
    label: 'Verwaltung',
    items: [
      { name: 'Regulations', href: '/regulations', icon: Scale },
      { name: 'Nutzer', href: '/users', icon: Users },
      { name: 'Knowledge Base', href: '/knowledge-base', icon: BookOpen },
    ],
  },
];

function NavItem({ href, icon: Icon, name }: { href: string; icon: React.FC<{ className?: string }>; name: string }) {
  const [isActive] = useRoute(href === '/' ? '/' : `${href}*`);
  return (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-2.5 px-3 py-1.5 text-[13px] font-medium transition-colors border-l-2 rounded-r-sm',
        isActive
          ? 'border-[#3B82F6] text-[#F9FAFB] bg-[#0A1628]/80'
          : 'border-transparent text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-[#111827]'
      )}
    >
      <Icon className={cn('w-4 h-4 flex-shrink-0', isActive ? 'text-[#3B82F6]' : 'text-[#6B7280]')} />
      {name}
    </Link>
  );
}

function SidebarFolderTree() {
  const { departments, folders, assignments } = useDepartments();
  const { docs } = useWorkflow();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showTree, setShowTree] = useState(false);

  const favorites = Object.values(docs).filter((d) => d.isFavorite);

  if (departments.length === 0 && favorites.length === 0) return null;

  return (
    <div className="border-t border-[#1F2937] mt-2 pt-2">
      <button
        onClick={() => setShowTree((v) => !v)}
        className="flex items-center justify-between w-full px-3 py-2 text-left hover:bg-[#111827] transition-colors rounded-sm"
      >
        <p className="text-label">Ordnerstruktur</p>
        {showTree ? <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" /> : <ChevronRight className="w-3.5 h-3.5 text-[#6B7280]" />}
      </button>

      {showTree && (
        <div className="pb-2 space-y-0.5">
          {favorites.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 px-3 py-1">
                <Star className="w-3 h-3 text-amber-500" />
                <p className="text-[11px] text-[#6B7280]">Favoriten</p>
              </div>
              {favorites.map((f) => (
                <Link
                  key={f.uid}
                  href="/auditor"
                  className="flex items-center gap-2 pl-7 pr-3 py-1.5 text-[12px] text-[#9CA3AF] hover:text-[#F9FAFB] hover:bg-[#111827] transition-colors truncate"
                >
                  <Star className="w-3 h-3 text-amber-500 flex-shrink-0" />
                  <span className="truncate mono-value text-[11px]">{f.eingangId}</span>
                </Link>
              ))}
            </div>
          )}

          {departments.map((dept) => {
            const deptFolders = folders.filter((f) => f.departmentId === dept.id);
            const docCount = assignments.filter((a) => a.departmentId === dept.id).length;
            const isExp = !!expanded[dept.id];
            return (
              <div key={dept.id}>
                <button
                  onClick={() => setExpanded((p) => ({ ...p, [dept.id]: !p[dept.id] }))}
                  className="flex items-center gap-1.5 w-full px-3 py-1.5 text-left hover:bg-[#111827] transition-colors"
                >
                  {isExp ? (
                    <ChevronDown className="w-3 h-3 text-[#6B7280] flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-[#6B7280] flex-shrink-0" />
                  )}
                  <Building2 className="w-3 h-3 flex-shrink-0" style={{ color: dept.color }} />
                  <span className="text-[12px] text-[#9CA3AF] truncate flex-1">{dept.name}</span>
                  {docCount > 0 && (
                    <span className="mono-value text-[10px] text-[#6B7280] flex-shrink-0">{docCount}</span>
                  )}
                </button>
                {isExp &&
                  deptFolders.map((f) => (
                    <Link
                      key={f.id}
                      href="/folders"
                      className="flex items-center gap-2 pl-8 pr-3 py-1 text-[11px] text-[#6B7280] hover:text-[#9CA3AF] hover:bg-[#111827] transition-colors"
                    >
                      <FolderOpen className="w-3 h-3 text-[#3B82F6]/60 flex-shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </Link>
                  ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [clock, setClock] = useState('');
  const [syncAgo, setSyncAgo] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);
  const { notifications } = useWorkflow();

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const d = now.toISOString().slice(0, 10);
      const t = now.toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setClock(`${d} · ${t}`);
      setSyncAgo((prev) => prev + 1);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const syncLabel = syncAgo < 60 ? `vor ${syncAgo}s` : `vor ${Math.floor(syncAgo / 60)} Min.`;

  return (
    <div className="min-h-screen bg-[#0A0F1E] flex">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-56 bg-[#0A0F1E] border-r border-[#1F2937] flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-11 flex items-center justify-between px-4 border-b border-[#1F2937]">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-[#3B82F6] flex items-center justify-center flex-shrink-0">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-semibold text-[#F9FAFB] text-sm tracking-tight">ComplianceIQ</span>
              <p className="text-[10px] text-[#6B7280] leading-none mt-0.5">Enterprise v2.0</p>
            </div>
          </div>
          <button className="lg:hidden text-[#6B7280] hover:text-[#F9FAFB]" onClick={() => setSidebarOpen(false)}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 py-3 overflow-y-auto scrollbar-thin px-1">
          {navGroups.map((group) => (
            <div key={group.label} className="mb-3">
              <p className="text-[10px] font-medium text-[#4B5563] px-3 mb-1">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavItem key={item.href} {...item} />
                ))}
              </div>
            </div>
          ))}
          <SidebarFolderTree />
        </nav>

        <div className="border-t border-[#1F2937] px-4 py-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#6B7280]">API</span>
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-[#10B981] status-blink rounded-full" />
              <span className="text-[11px] font-medium text-[#10B981]">Online</span>
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#6B7280]">Server</span>
            <span className="mono-value text-[10px] text-[#9CA3AF]">Frankfurt-01</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-[#6B7280]">Sync</span>
            <span className="text-[11px] text-[#9CA3AF]">{syncLabel}</span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-10 bg-[#111827] border-b border-[#1F2937] flex items-center px-4 lg:px-5 sticky top-0 z-30 gap-3">
          <button
            className="lg:hidden text-[#6B7280] hover:text-[#F9FAFB]"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4 flex-1 overflow-hidden text-[12px]">
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="w-1.5 h-1.5 bg-[#10B981] status-blink rounded-full" />
              <span className="text-[#6B7280]">Status</span>
              <span className="font-medium text-[#10B981]">Optimal</span>
            </div>
            <span className="text-[#374151] hidden sm:inline">|</span>
            <div className="hidden sm:flex items-center gap-2 flex-shrink-0 text-[#6B7280]">
              <span>Engine</span>
              <span className="mono-value text-[#9CA3AF]">v2.0.4</span>
            </div>
            <span className="text-[#374151] hidden md:inline">|</span>
            <div className="hidden md:flex items-center gap-2 flex-shrink-0">
              <span className="w-1.5 h-1.5 bg-[#3B82F6] rounded-full" />
              <span className="text-[#6B7280]">AES-256</span>
            </div>
            <span className="text-[#374151] hidden lg:inline">|</span>
            <span className="hidden lg:inline mono-value text-[11px] text-[#6B7280]">{clock}</span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative">
              <button
                onClick={() => setShowNotifs((v) => !v)}
                className="relative flex items-center justify-center w-7 h-7 border border-[#1F2937] hover:border-[#374151] transition-colors"
              >
                <Bell className="w-3.5 h-3.5 text-[#6B7280]" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] bg-[#EF4444] text-white text-[9px] font-medium flex items-center justify-center px-0.5">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {showNotifs && <NotificationCenter onClose={() => setShowNotifs(false)} />}
            </div>

            <div className="border-l border-[#1F2937] pl-2.5 flex items-center gap-2">
              <div className="w-6 h-6 bg-[#1F2937] border border-[#374151] flex items-center justify-center text-[#F9FAFB] text-xs font-semibold">
                A
              </div>
              <div className="hidden sm:block">
                <p className="text-[12px] font-medium text-[#D1D5DB] leading-none">Admin</p>
                <p className="text-[10px] text-[#6B7280] leading-none mt-0.5">Compliance Officer</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-auto">{children}</main>

        <footer className="bg-[#111827] border-t border-[#1F2937] px-5 py-2 flex items-center gap-5 flex-wrap">
          {['AES-256', 'DSGVO-konform', 'Server: Deutschland', 'ISO 27001'].map((text) => (
            <span key={text} className="flex items-center gap-1.5 text-[10px] text-[#4B5563]">
              <span className="w-1 h-1 bg-[#374151]" />
              {text}
            </span>
          ))}
        </footer>
      </div>
    </div>
  );
}
