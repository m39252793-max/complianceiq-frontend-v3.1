import { useState } from 'react';
import {
  CheckCircle2, Wrench, X, Loader2, Download,
  AlertTriangle, ChevronDown, ChevronUp, ArrowLeftRight,
  Euro,
} from 'lucide-react';

interface Violation {
  title: string;
  law: string;
  severity: string;
  description: string;
  paragraph?: string;
}

export interface CorrectionResult {
  correctedText: string;
  changesCount: number;
  changesSummary: string[];
}

interface ComplianceActionsProps {
  originalText: string;
  violations: Violation[];
  auditId: string | null;
  fileName: string;
  onCorrectionComplete?: (result: CorrectionResult) => void;
}

const LAW_FINES: Record<string, { max: string; basis: string; sortKey: number }> = {
  'DSGVO':    { max: '20.000.000 €',  basis: 'oder 4 % des weltweiten Jahresumsatzes',  sortKey: 20000000 },
  'BDSG':     { max: '300.000 €',     basis: 'je Verstoß (§ 43 BDSG)',                   sortKey: 300000 },
  'GwG':      { max: '5.000.000 €',   basis: 'oder 10 % des Jahresumsatzes',             sortKey: 5000000 },
  'KWG':      { max: '5.000.000 €',   basis: 'oder 10 % des Jahresumsatzes',             sortKey: 5000000 },
  'WpHG':     { max: '5.000.000 €',   basis: 'oder 15 % des Jahresumsatzes',             sortKey: 5000000 },
  'MiFID II': { max: '5.000.000 €',   basis: 'oder 15 % des Jahresumsatzes',             sortKey: 5000000 },
  'VAG':      { max: '5.000.000 €',   basis: 'je Verstoß (§ 332 VAG)',                   sortKey: 5000000 },
  'AMLD5':    { max: '5.000.000 €',   basis: 'oder 10 % des Jahresumsatzes',             sortKey: 5000000 },
  'AML6':     { max: '5.000.000 €',   basis: 'oder 10 % des Jahresumsatzes',             sortKey: 5000000 },
  'AMG':      { max: '25.000 €',      basis: 'je Verstoß + mögliche Freiheitsstrafe',    sortKey: 25000 },
  'MDR':      { max: '30.000 €',      basis: 'je Verstoß (EU 2017/745)',                 sortKey: 30000 },
  'HeilMG':   { max: '25.000 €',      basis: 'je Verstoß (§ 19 HeilMG)',                 sortKey: 25000 },
  'DSG':      { max: '250.000 CHF',   basis: 'je natürliche Person (CH)',                sortKey: 250000 },
  'Swissmedic': { max: '200.000 CHF', basis: 'je Verstoß (Heilmittelgesetz CH)',         sortKey: 200000 },
};

function getFinesForViolations(violations: Violation[]) {
  const seen = new Set<string>();
  const results: Array<{ law: string; max: string; basis: string; sortKey: number }> = [];
  for (const v of violations) {
    for (const [key, fine] of Object.entries(LAW_FINES)) {
      if (!seen.has(key) && v.law.toUpperCase().includes(key.toUpperCase())) {
        seen.add(key);
        results.push({ law: key, ...fine });
      }
    }
  }
  return results.sort((a, b) => b.sortKey - a.sortKey);
}

export function ComplianceActions({
  originalText,
  violations,
  auditId,
  fileName,
  onCorrectionComplete,
}: ComplianceActionsProps) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const [correction, setCorrection] = useState<CorrectionResult | null>(null);
  const [correctionError, setCorrectionError] = useState<string | null>(null);
  const [showComparison, setShowComparison] = useState(false);
  const [showChanges, setShowChanges] = useState(true);
  const [showAllFines, setShowAllFines] = useState(false);

  const applicableFines = getFinesForViolations(violations);
  const topFine = applicableFines[0] ?? null;

  const handleAcknowledge = async () => {
    setAcknowledged(true);
    if (auditId) {
      try {
        await fetch('/api/acknowledge-audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ auditId }),
        });
      } catch { /* silent */ }
    }
  };

  const handleCorrect = async () => {
    setCorrecting(true);
    setCorrectionError(null);
    try {
      const res = await fetch('/api/correct-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: originalText, violations, fileName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Fehler beim Korrigieren');
      setCorrection(data);
      setShowModal(false);
      onCorrectionComplete?.(data);
    } catch (e) {
      setCorrectionError(e instanceof Error ? e.message : 'Unbekannter Fehler');
    } finally {
      setCorrecting(false);
    }
  };

  const handleDownload = () => {
    if (!correction) return;
    const blob = new Blob([correction.correctedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `korrigiert_${fileName.replace(/\.[^.]+$/, '')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {!correction && (
        <div className="bg-[#111827] rounded border border-[#1F2937] overflow-hidden">
          <div className="px-5 pt-4 pb-3">
            <p className="text-sm font-semibold text-[#D1D5DB] mb-3">Nächste Schritte</p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleAcknowledge}
                disabled={acknowledged}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold transition-all ${
                  acknowledged
                    ? 'bg-[#0A1A0F] text-emerald-700 border border-emerald-900/40 cursor-default'
                    : 'bg-[#111827] border border-[#1F2937] text-[#D1D5DB] hover:border-emerald-800/50 hover:bg-[#0A1A0F] hover:text-emerald-700'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {acknowledged ? 'Zur Kenntnis genommen' : 'Verstanden'}
              </button>

              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary-950 text-white rounded-md text-sm font-semibold hover:bg-primary-800 transition-colors"
              >
                <Wrench className="w-4 h-4" />
                KI-Korrektur starten
              </button>
            </div>

            {acknowledged && (
              <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Risiken wurden zur Kenntnis genommen{auditId ? ' und im Audit Trail vermerkt' : ''}.
              </p>
            )}
          </div>

          {applicableFines.length > 0 && (
            <div className="border-t border-red-100 bg-[#1F0A0A] px-5 py-3.5">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 bg-red-100 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Euro className="w-4 h-4 text-red-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-red-700 uppercase tracking-wide mb-0.5">
                    Potenzielle Bußgelder
                  </p>
                  {topFine && (
                    <p className="text-sm text-red-800 leading-snug">
                      Strafe bis zu{' '}
                      <span className="font-extrabold text-red-700 text-base">{topFine.max}</span>
                      {' '}<span className="text-xs text-red-600">({topFine.basis})</span>
                      {' '}nach <span className="font-semibold">{topFine.law}</span>
                    </p>
                  )}
                  {applicableFines.length > 1 && (
                    <>
                      <button
                        onClick={() => setShowAllFines(v => !v)}
                        className="flex items-center gap-1 text-xs text-red-600 font-semibold mt-1.5 hover:text-red-800"
                      >
                        {showAllFines ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        {showAllFines ? 'Weniger anzeigen' : `Alle ${applicableFines.length} betroffenen Gesetze anzeigen`}
                      </button>
                      {showAllFines && (
                        <div className="mt-2 space-y-1.5">
                          {applicableFines.map(f => (
                            <div key={f.law} className="flex items-baseline justify-between gap-4 text-xs">
                              <span className="text-red-700 font-semibold flex-shrink-0">{f.law}</span>
                              <span className="text-red-600 text-right">
                                bis zu <span className="font-bold">{f.max}</span>
                                <span className="text-red-400 ml-1">({f.basis})</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {correction && (
        <div className="bg-[#111827] rounded border border-emerald-900/40 overflow-hidden">
          <div className="bg-[#0A1A0F] px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-emerald-100 rounded-md flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800">Dokument korrigiert</p>
                <p className="text-xs text-emerald-600">
                  {correction.changesCount} Änderung{correction.changesCount !== 1 ? 'en' : ''} vorgenommen
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowComparison(v => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#9CA3AF] bg-[#111827] border border-[#1F2937] rounded-md hover:bg-[#1F2937] transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {showComparison ? 'Schließen' : 'Vergleich anzeigen'}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-primary-950 rounded-md hover:bg-primary-800 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          {correction.changesSummary.length > 0 && (
            <div className="border-t border-emerald-100">
              <button
                onClick={() => setShowChanges(v => !v)}
                className="w-full flex items-center justify-between px-5 py-3 text-xs font-semibold text-[#9CA3AF] hover:bg-[#1F2937] transition-colors"
              >
                <span>Vorgenommene Änderungen ({correction.changesSummary.length})</span>
                {showChanges ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {showChanges && (
                <ul className="px-5 pb-3 space-y-1.5">
                  {correction.changesSummary.map((change, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[#9CA3AF]">
                      <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 font-semibold mt-0.5">
                        {i + 1}
                      </span>
                      {change}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {showComparison && (
            <div className="border-t border-[#1F2937] grid grid-cols-2 divide-x divide-[#1F2937]">
              <div className="p-4">
                <p className="text-xs font-semibold text-red-600 mb-2 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" />Original
                </p>
                <pre className="text-xs text-[#9CA3AF] whitespace-pre-wrap leading-relaxed font-mono max-h-80 overflow-y-auto">
                  {originalText}
                </pre>
              </div>
              <div className="p-4">
                <p className="text-xs font-semibold text-emerald-600 mb-2 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />Korrigiert
                </p>
                <pre className="text-xs text-[#D1D5DB] whitespace-pre-wrap leading-relaxed font-mono max-h-80 overflow-y-auto">
                  {correction.correctedText}
                </pre>
              </div>
            </div>
          )}

          {!showComparison && (
            <div className="border-t border-[#1F2937] p-4">
              <p className="text-xs font-semibold text-[#9CA3AF] mb-2">Korrigiertes Dokument</p>
              <pre className="text-xs text-[#D1D5DB] whitespace-pre-wrap leading-relaxed font-mono max-h-64 overflow-y-auto bg-[#1F2937] rounded-md p-3">
                {correction.correctedText}
              </pre>
            </div>
          )}
        </div>
      )}

      {correctionError && (
        <div className="bg-[#1F0A0A] border border-red-900/40 rounded-md p-4 text-sm text-red-700">
          {correctionError}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !correcting && setShowModal(false)} />
          <div className="relative bg-[#111827] rounded shadow-xl w-full max-w-md mx-auto overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1F2937]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-[#1F2937] rounded-md flex items-center justify-center">
                  <Wrench className="w-4 h-4 text-[#0A0F1E]" />
                </div>
                <h2 className="text-base font-bold text-[#F9FAFB]">KI-Korrektur</h2>
              </div>
              {!correcting && (
                <button onClick={() => setShowModal(false)} className="p-1.5 text-[#6B7280] hover:text-[#9CA3AF] rounded-md hover:bg-[#1F2937]">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="px-6 py-5 space-y-4">
              {correcting ? (
                <div className="flex flex-col items-center gap-4 py-6">
                  <div className="w-14 h-14 bg-[#1F2937] rounded-full flex items-center justify-center">
                    <Loader2 className="w-7 h-7 text-[#0A0F1E] animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="font-semibold text-[#F9FAFB]">Dokument wird korrigiert…</p>
                    <p className="text-sm text-[#9CA3AF] mt-1">
                      Der KI-Agent behebt alle {violations.length} gefundenen Verstöße
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm text-[#D1D5DB] leading-relaxed">
                    Der KI-Compliance-Agent analysiert alle identifizierten Verstöße und erstellt eine überarbeitete, konforme Version Ihres Dokuments.
                  </p>
                  <div className="bg-[#0A1020] border border-blue-100 rounded-md p-3 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-700 leading-relaxed">
                      Ihre Daten werden sicher verarbeitet und nicht dauerhaft gespeichert.
                    </p>
                  </div>
                  {topFine && (
                    <div className="bg-[#1F0A0A] border border-red-900/40 rounded-md p-3 flex items-start gap-2.5">
                      <Euro className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-red-700 leading-relaxed">
                        Potenzielle Strafe: bis zu{' '}
                        <span className="font-extrabold">{topFine.max}</span>{' '}
                        nach {topFine.law} — Korrektur reduziert Ihr Haftungsrisiko erheblich.
                      </p>
                    </div>
                  )}
                  <div className="bg-[#1A1500] border border-amber-100 rounded-md p-3">
                    <p className="text-xs text-amber-700 font-medium mb-1">Zu behebende Verstöße:</p>
                    <p className="text-xs text-amber-600">{violations.length} Verstoß{violations.length !== 1 ? 'e' : ''} gefunden</p>
                  </div>
                </>
              )}
            </div>

            {!correcting && (
              <div className="flex gap-3 px-6 py-4 border-t border-[#1F2937] bg-[#1F2937]">
                <button onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2.5 border border-[#1F2937] text-[#9CA3AF] rounded-md text-sm font-medium hover:bg-[#1F2937] transition-colors">
                  Abbrechen
                </button>
                <button onClick={handleCorrect}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-950 text-white rounded-md text-sm font-semibold hover:bg-primary-800 transition-colors">
                  <Wrench className="w-4 h-4" />
                  Korrigieren
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
