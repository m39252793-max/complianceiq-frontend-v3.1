import { useEffect, useRef } from 'react';
import { X, Terminal, Minus } from 'lucide-react';

export type TerminalLineType = 'info' | 'success' | 'error' | 'warning' | 'system' | 'dim';

export interface TerminalLine {
  id: string;
  ts: string;
  text: string;
  type: TerminalLineType;
}

interface Props {
  isOpen: boolean;
  lines: TerminalLine[];
  scanning: boolean;
  onClose: () => void;
}

function lineColor(type: TerminalLineType): string {
  switch (type) {
    case 'success': return 'text-emerald-400';
    case 'error':   return 'text-red-400';
    case 'warning': return 'text-amber-400';
    case 'system':  return 'text-violet-400';
    case 'dim':     return 'text-[#4B5563]';
    default:        return 'text-[#86EFAC]';
  }
}

export function ScanTerminal({ isOpen, lines, scanning, onClose }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [lines]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div
        className="w-full max-w-2xl mx-4 border border-[#1F2937] shadow-2xl"
        style={{ background: '#050A0F' }}>

        {/* Title bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1F2937] bg-[#0A0F1E]">
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-[10px] font-mono font-bold text-[#9CA3AF] tracking-[0.15em]">
              COMPLIANCEIQ — SCAN TERMINAL
            </span>
            {scanning && (
              <span className="flex items-center gap-1.5 ml-2">
                <span className="w-1.5 h-1.5 bg-emerald-500 status-blink" />
                <span className="text-[8px] font-mono text-emerald-500 tracking-wider">AKTIV</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onClose}
              disabled={scanning}
              className="flex items-center justify-center w-5 h-5 text-[#374151] hover:text-[#6B7280] disabled:opacity-20 transition-colors">
              <Minus className="w-3 h-3" />
            </button>
            <button
              onClick={onClose}
              disabled={scanning}
              className="flex items-center justify-center w-5 h-5 text-[#374151] hover:text-red-500 disabled:opacity-20 transition-colors">
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Terminal body */}
        <div
          className="h-80 overflow-y-auto px-4 py-3 font-mono text-[11px] leading-relaxed"
          style={{ background: '#050A0F' }}>

          {/* Separator line at start */}
          <div className="text-[#1F2937] mb-2 select-none">
            {'─'.repeat(60)}
          </div>

          {lines.map((line, idx) => (
            <div
              key={line.id}
              className={`flex items-start gap-2 mb-0.5 ${
                idx === lines.length - 1 ? 'animate-[fadeIn_0.15s_ease-in]' : ''
              }`}>
              <span className="text-[#374151] flex-shrink-0 select-none tabular-nums">
                [{line.ts}]
              </span>
              <span className={`${lineColor(line.type)} leading-relaxed`}>
                {line.text}
              </span>
            </div>
          ))}

          {/* Blinking cursor while scanning */}
          {scanning && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[#374151] select-none">[{lines[lines.length - 1]?.ts ?? '00:00'}]</span>
              <span className="text-emerald-400">
                <span className="inline-block w-2 h-3.5 bg-emerald-500 animate-pulse align-middle ml-0.5" />
              </span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-[#1F2937] bg-[#0A0F1E]">
          <div className="flex items-center gap-4">
            <span className="text-[8px] font-mono text-[#374151]">
              {lines.length} ZEILEN
            </span>
            <span className="text-[8px] font-mono text-[#374151]">
              CLAUDE SONNET 4.5
            </span>
          </div>
          {!scanning && (
            <button
              onClick={onClose}
              className="text-[8px] font-mono text-[#4B5563] hover:text-[#9CA3AF] border border-[#1F2937] hover:border-[#374151] px-3 py-1 transition-colors">
              SCHLIESSEN
            </button>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(2px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
