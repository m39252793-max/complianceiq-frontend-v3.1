import { useState } from 'react';
import {
  ScanSearch, RefreshCw, ChevronDown, ChevronUp,
  CheckCircle2, ArrowRight, Loader2,
} from 'lucide-react';
import type { LegalScope } from '../lib/documentDetection';
import { SCOPE_LABEL } from '../lib/documentDetection';

interface DetectionBoxProps {
  docType: string;
  laws: string[];
  scope: LegalScope;
  onScopeChange: (s: LegalScope) => void;
  onConfirm?: () => void;
  confirmLabel?: string;
  loading?: boolean;
}

const SCOPE_OPTIONS: { value: LegalScope; flag: string; label: string; sublabel: string }[] = [
  { value: 'de',    flag: 'DE',    label: 'Nur Deutschland',        sublabel: 'DSGVO, GwG, KWG, WpHG, MiFID II, BDSG, BaFin' },
  { value: 'ch',    flag: 'CH',    label: 'Nur Schweiz',            sublabel: 'DSG, HMG, FINMAG, Swissmedic, GwG (CH), FIDLEG' },
  { value: 'cross', flag: 'DE+CH', label: 'Cross-Border (DE + CH)', sublabel: 'Alle 15 Gesetze gleichzeitig' },
];

export function DetectionBox({
  docType,
  laws,
  scope,
  onScopeChange,
  onConfirm,
  confirmLabel = 'Analyse starten',
  loading = false,
}: DetectionBoxProps) {
  const [showSelector, setShowSelector] = useState(false);

  const visibleLaws = laws.slice(0, 4);
  const hiddenCount = laws.length - visibleLaws.length;

  return (
    <div className="rounded border border-blue-900/40 bg-[#0A1020] overflow-hidden shadow-sm">
      {/* Main row */}
      <div className="flex items-start gap-3 px-4 py-4">
        <div className="w-8 h-8 bg-blue-100 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
          <ScanSearch className="w-4 h-4 text-blue-600" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-0.5">
            System-Check abgeschlossen
          </p>
          <p className="text-sm font-bold text-blue-900 leading-snug">
            {docType} erkannt.
          </p>
          <p className="text-xs text-blue-700 mt-1 leading-snug">
            Prüf-Modus:{' '}
            <span className="font-semibold">{SCOPE_LABEL[scope]}</span>{' '}
            aktiviert.
          </p>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {visibleLaws.map(law => (
              <span key={law} className="px-2 py-0.5 bg-blue-100 text-blue-700 border border-blue-900/40 rounded text-[11px] font-semibold">
                {law}
              </span>
            ))}
            {hiddenCount > 0 && (
              <span className="px-2 py-0.5 bg-blue-100 text-blue-500 border border-blue-900/40 rounded text-[11px]">
                +{hiddenCount} weitere
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 flex-shrink-0">
          <button
            onClick={() => setShowSelector(v => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-[#111827] border border-blue-900/40 rounded-md hover:bg-[#0A1020] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3 h-3" />
            Rechtsraum ändern
            {showSelector ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {onConfirm && (
            <button
              onClick={onConfirm}
              disabled={loading}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {loading
                ? <><Loader2 className="w-3 h-3 animate-spin" />Lädt…</>
                : <><ArrowRight className="w-3 h-3" />{confirmLabel}</>
              }
            </button>
          )}
        </div>
      </div>

      {/* Scope selector */}
      {showSelector && (
        <div className="border-t border-blue-900/40 bg-[#111827] px-4 py-3">
          <p className="text-xs font-bold text-[#9CA3AF] mb-2 uppercase tracking-wide">Rechtsraum wählen:</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {SCOPE_OPTIONS.map(opt => {
              const active = scope === opt.value;
              return (
                <button
                  key={opt.value}
                  onClick={() => { onScopeChange(opt.value); setShowSelector(false); }}
                  className={`flex items-start gap-2.5 px-3 py-2.5 rounded-md border text-left transition-all ${
                    active
                      ? 'border-blue-400 bg-[#0A1020] shadow-sm'
                      : 'border-[#1F2937] hover:border-blue-900/40 hover:bg-[#0A1020]/40'
                  }`}
                >
                  <span className="text-[10px] font-mono font-bold text-[#9CA3AF] leading-none mt-0.5 tracking-wider">{opt.flag}</span>
                  <div className="min-w-0">
                    <p className={`text-xs font-bold flex items-center gap-1 ${active ? 'text-blue-800' : 'text-[#D1D5DB]'}`}>
                      {opt.label}
                      {active && <CheckCircle2 className="w-3 h-3 text-blue-500 flex-shrink-0" />}
                    </p>
                    <p className="text-[10px] text-[#6B7280] mt-0.5 leading-snug">{opt.sublabel}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
