import { useRef, useEffect } from 'react';
import { Bell, X, CheckCheck, AlertTriangle, UserCheck, MessageSquare, ShieldCheck } from 'lucide-react';
import { useWorkflow, type Notification } from '../context/WorkflowContext';

function NotifIcon({ type }: { type: Notification['type'] }) {
  if (type === 'escalation') return <AlertTriangle className="w-3.5 h-3.5 text-red-500" />;
  if (type === 'assignment')  return <UserCheck    className="w-3.5 h-3.5 text-blue-400" />;
  if (type === 'approval')    return <ShieldCheck  className="w-3.5 h-3.5 text-emerald-500" />;
  if (type === 'comment')     return <MessageSquare className="w-3.5 h-3.5 text-amber-500" />;
  return <Bell className="w-3.5 h-3.5 text-[#6B7280]" />;
}

function fmtAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000)   return 'gerade eben';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h`;
  return `${Math.floor(diff / 86_400_000)}d`;
}

export function NotificationCenter({ onClose }: { onClose: () => void }) {
  const { notifications, markNotifRead, markAllNotifsRead } = useWorkflow();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div ref={ref} className="absolute right-0 top-full mt-1 w-80 bg-[#111827] border border-[#374151] shadow-2xl z-50">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1F2937]">
        <div className="flex items-center gap-2">
          <Bell className="w-3.5 h-3.5 text-[#9CA3AF]" />
          <span className="text-[10px] font-mono font-bold text-[#9CA3AF] tracking-[0.18em]">BENACHRICHTIGUNGEN</span>
          {unread > 0 && (
            <span className="px-1.5 py-0.5 bg-red-500 text-white text-[9px] font-mono font-bold">{unread}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button onClick={markAllNotifsRead} title="Alle als gelesen markieren"
              className="text-[#4B5563] hover:text-[#9CA3AF] transition-colors">
              <CheckCheck className="w-3.5 h-3.5" />
            </button>
          )}
          <button onClick={onClose} className="text-[#4B5563] hover:text-red-500 transition-colors">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-y-auto divide-y divide-[#1F2937]">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Bell className="w-6 h-6 text-[#374151] mx-auto mb-2" />
            <p className="text-[10px] font-mono text-[#4B5563]">KEINE BENACHRICHTIGUNGEN</p>
          </div>
        ) : (
          notifications.slice(0, 20).map(n => (
            <div key={n.id}
              onClick={() => markNotifRead(n.id)}
              className={`flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors ${n.read ? 'opacity-50 hover:opacity-70' : 'hover:bg-[#1F2937]'}`}>
              <div className="flex-shrink-0 mt-0.5">
                <NotifIcon type={n.type} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-mono text-[#D1D5DB] leading-tight">{n.message}</p>
                <p className="text-[9px] font-mono text-[#4B5563] mt-1">{fmtAgo(n.createdAt)}</p>
              </div>
              {!n.read && <span className="w-1.5 h-1.5 bg-blue-500 flex-shrink-0 mt-1" />}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
