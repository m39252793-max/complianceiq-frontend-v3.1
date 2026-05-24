import { useState, useEffect, useRef } from 'react';

interface AnalysisLoaderProps {
  fileName?: string;
  scope?: string;
}

const STEPS = [
  {
    label: 'Dokument wird eingelesen',
    sublabel: 'Dateistruktur · Metadaten · Zeichensatz',
    completeAt: 2800,
  },
  {
    label: 'Rechtsraum wird identifiziert',
    sublabel: 'DE · CH · Cross-Border · EU',
    completeAt: 6000,
  },
  {
    label: 'BaFin Vorschriften werden geprüft',
    sublabel: 'KWG · WpHG · VAG · GwG · AMLD5',
    completeAt: 11500,
  },
  {
    label: 'DSGVO Analyse läuft',
    sublabel: 'Art. 5 · Art. 13 · Art. 17 · Art. 28',
    completeAt: 17500,
  },
  {
    label: 'Risiko Score wird berechnet',
    sublabel: 'Gewichtung · Schweregrad · Haftungsrisiko',
    completeAt: 22500,
  },
  {
    label: 'Bericht wird erstellt',
    sublabel: 'Zusammenfassung · Empfehlungen · Audit Trail',
    completeAt: 27000,
  },
];

const TOTAL_DURATION = 30000;

export function AnalysisLoader({ fileName, scope }: AnalysisLoaderProps) {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [activeStep, setActiveStep] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);
  const startRef = useRef<number>(Date.now());
  const rafRef = useRef<number | null>(null);
  const stepTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    startRef.current = Date.now();

    // Tick for progress bar + scan animation
    const tick = () => {
      const now = Date.now() - startRef.current;
      setElapsed(now);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    // Schedule each step completion
    STEPS.forEach((step, idx) => {
      const t = setTimeout(() => {
        setCompletedSteps(prev => [...prev, idx]);
        if (idx + 1 < STEPS.length) setActiveStep(idx + 1);
      }, step.completeAt);
      stepTimersRef.current.push(t);
    });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stepTimersRef.current.forEach(clearTimeout);
      stepTimersRef.current = [];
    };
  }, []);

  // Scan animation (0→100 every 2.2s, resets)
  useEffect(() => {
    const interval = setInterval(() => {
      setScanProgress(0);
      const inner = setInterval(() => {
        setScanProgress(p => {
          if (p >= 100) { clearInterval(inner); return 100; }
          return p + 2;
        });
      }, 22);
      setTimeout(() => clearInterval(inner), 2200);
    }, 2400);
    return () => clearInterval(interval);
  }, []);

  const rawProgress = Math.min(elapsed / TOTAL_DURATION, 1);
  const progressPct = Math.round(rawProgress * 100);
  const remaining = Math.max(0, Math.ceil((TOTAL_DURATION - elapsed) / 1000));

  return (
    <div className="w-full max-w-2xl mx-auto select-none">

      {/* Top progress rail */}
      <div className="relative h-px bg-[#0A0F1E] w-full overflow-hidden mb-8">
        <div
          className="absolute top-0 left-0 h-full bg-[#F9FAFB] transition-none"
          style={{
            width: `${progressPct}%`,
            transition: 'width 0.8s cubic-bezier(0.4,0,0.2,1)',
          }}
        />
        <div
          className="absolute top-0 h-full w-24 bg-gradient-to-r from-transparent via-slate-500/40 to-transparent"
          style={{
            left: `calc(${progressPct}% - 48px)`,
            transition: 'left 0.8s cubic-bezier(0.4,0,0.2,1)',
          }}
        />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-7">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-[#6B7280] uppercase mb-1">
            Compliance Analysis
          </p>
          {fileName && (
            <p className="text-sm font-semibold text-[#F9FAFB] truncate max-w-xs">
              {fileName}
            </p>
          )}
          {scope && (
            <p className="text-[11px] text-[#6B7280] mt-0.5 font-mono">{scope}</p>
          )}
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-2xl font-light tabular-nums text-[#F9FAFB] tracking-tight">
            {progressPct}<span className="text-sm text-[#6B7280] ml-0.5">%</span>
          </div>
          <p className="text-[10px] text-[#6B7280] mt-0.5">
            {remaining > 0 ? `~${remaining}s verbleibend` : 'Wird abgeschlossen…'}
          </p>
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-0">
        {STEPS.map((step, idx) => {
          const isDone = completedSteps.includes(idx);
          const isActive = activeStep === idx && !isDone;
          const isPending = !isDone && !isActive;

          return (
            <div
              key={idx}
              className="group relative"
              style={{
                opacity: isPending && idx > activeStep + 1 ? 0.3 : 1,
                transform: isPending && idx > activeStep + 1 ? 'translateY(4px)' : 'translateY(0)',
                transition: 'opacity 0.6s ease, transform 0.6s ease',
                transitionDelay: `${idx * 0.05}s`,
              }}
            >
              <div className="flex items-start gap-4 py-3.5 border-b border-[#1F2937] last:border-b-0">

                {/* Step number / status */}
                <div className="flex-shrink-0 w-8 flex items-center justify-center pt-0.5">
                  {isDone ? (
                    <div
                      className="flex items-center justify-center"
                      style={{
                        animation: 'fadeCheckIn 0.4s ease forwards',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M3 8L6.5 11.5L13 4.5"
                          stroke="#0f172a"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{
                            strokeDasharray: 14,
                            strokeDashoffset: 0,
                            animation: 'drawCheck 0.35s ease forwards',
                          }}
                        />
                      </svg>
                    </div>
                  ) : isActive ? (
                    <div className="w-1.5 h-1.5 rounded-full bg-[#F9FAFB]"
                      style={{ animation: 'activePulse 1.4s ease-in-out infinite' }}
                    />
                  ) : (
                    <span className="text-[10px] font-mono text-[#4B5563] font-semibold">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className={`text-sm font-medium leading-snug transition-colors duration-300 ${
                      isDone ? 'text-[#6B7280] line-through decoration-slate-300'
                      : isActive ? 'text-[#F9FAFB]'
                      : 'text-[#4B5563]'
                    }`}>
                      {step.label}
                    </p>
                    {isDone && (
                      <span
                        className="text-[10px] font-mono text-[#4B5563] flex-shrink-0 tracking-wide"
                        style={{ animation: 'fadeIn 0.4s ease forwards' }}
                      >
                        DONE
                      </span>
                    )}
                    {isActive && (
                      <span className="text-[10px] font-mono text-[#F9FAFB] flex-shrink-0 tracking-wide"
                        style={{ animation: 'blink 1s step-end infinite' }}>
                        RUNNING
                      </span>
                    )}
                  </div>

                  <p className={`text-[11px] font-mono mt-0.5 transition-colors duration-300 ${
                    isDone ? 'text-[#4B5563]'
                    : isActive ? 'text-[#9CA3AF]'
                    : 'text-slate-200'
                  }`}>
                    {step.sublabel}
                  </p>

                  {/* Scan beam for active step */}
                  {isActive && (
                    <div className="mt-2 h-px bg-[#1F2937] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#F9FAFB] rounded-full"
                        style={{
                          width: `${scanProgress}%`,
                          transition: 'width 0.022s linear',
                          boxShadow: '2px 0 8px rgba(15,23,42,0.3)',
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="mt-6 pt-5 border-t border-[#1F2937] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"
            style={{ animation: 'activePulse 2s ease-in-out infinite' }} />
          <span className="text-[11px] text-[#6B7280] font-mono tracking-wide">
            Ihr Dokument wird sicher verarbeitet und nicht gespeichert
          </span>
        </div>
        <span className="text-[10px] text-[#4B5563] font-mono">AES-256 · DSGVO</span>
      </div>

      <style>{`
        @keyframes drawCheck {
          from { stroke-dashoffset: 14; }
          to   { stroke-dashoffset: 0; }
        }
        @keyframes fadeCheckIn {
          from { opacity: 0; transform: scale(0.7); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes activePulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(0.7); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
