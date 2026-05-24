import { useState } from 'react';
import { X, BookOpen, Info, Loader2, ExternalLink } from 'lucide-react';

interface LawResult {
  law: string; article: string; jurisdiction: string;
  sector: string; text: string; score: number;
}

interface ModalProps {
  reference: string;
  loading: boolean;
  data: LawResult[] | null;
  onClose: () => void;
}

function LawModal({ reference, loading, data, onClose }: ModalProps) {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="relative bg-[#111827] border border-[#374151] w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-[#1F2937] bg-[#0A0F1E] flex-shrink-0">
          <div className="flex items-start gap-3">
            <BookOpen className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[8px] font-mono text-[#4B5563] tracking-[0.2em] uppercase mb-0.5">
                Gesetzestext · Pinecone RAG
              </p>
              <p className="text-[13px] font-mono font-bold text-[#F9FAFB]">{reference}</p>
            </div>
          </div>
          <button onClick={onClose}
            className="flex items-center justify-center w-7 h-7 border border-[#374151] text-[#6B7280] hover:text-[#F9FAFB] hover:border-[#4B5563] transition-colors flex-shrink-0 mt-0.5">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
              <p className="text-[9px] font-mono text-[#4B5563] tracking-wider">RAG-ABFRAGE LÄUFT...</p>
              <p className="text-[8px] font-mono text-[#374151]">compliance-laws · multilingual-e5-large</p>
            </div>
          ) : !data || data.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <BookOpen className="w-6 h-6 text-[#374151]" />
              <p className="text-[9px] font-mono text-[#4B5563]">KEIN GESETZESTEXT GEFUNDEN</p>
              <p className="text-[8px] font-mono text-[#374151] text-center max-w-xs leading-relaxed">
                Dieser Paragraph ist nicht im Pinecone-Index enthalten oder der Relevanz-Score war zu niedrig.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.map((r, i) => (
                <div key={i}
                  className={`border ${i === 0 ? 'border-blue-900/50 bg-blue-900/5' : 'border-[#1F2937] bg-[#0A0F1E]'}`}>
                  <div className="flex items-center gap-2 px-4 py-2 border-b border-[#1F2937] bg-[#0A0F1E] flex-wrap">
                    <span className={`text-[7px] font-mono font-bold px-1.5 py-0.5 border ${
                      i === 0
                        ? 'text-blue-400 border-blue-900/50 bg-blue-900/15'
                        : 'text-[#6B7280] border-[#374151]'
                    }`}>
                      {i === 0 ? 'BESTER TREFFER' : `TREFFER #${i + 1}`}
                    </span>
                    <span className="text-[9px] font-mono font-bold text-[#F9FAFB]">{r.law}</span>
                    {r.article && (
                      <span className="text-[8px] font-mono text-[#6B7280]">{r.article}</span>
                    )}
                    <span className="ml-auto text-[7px] font-mono text-[#4B5563]">{r.jurisdiction}</span>
                    <span className="text-[7px] font-mono text-[#374151] tabular-nums">
                      {(r.score * 100).toFixed(0)}% match
                    </span>
                  </div>
                  <div className="px-4 py-3">
                    <p className="text-[11px] font-mono text-[#D1D5DB] leading-relaxed whitespace-pre-wrap">
                      {r.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-[#1F2937] bg-[#0A0F1E] flex-shrink-0">
          <div className="flex items-center gap-2">
            <ExternalLink className="w-3 h-3 text-[#374151]" />
            <span className="text-[7px] font-mono text-[#374151]">
              Pinecone · compliance-laws · {data?.length ?? 0} Treffer
            </span>
          </div>
          <button onClick={onClose}
            className="px-3 py-1.5 border border-[#374151] text-[#6B7280] hover:text-[#F9FAFB] text-[8px] font-mono transition-colors">
            SCHLIESSEN
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Self-contained Law Reference Button ────────────────────── */

interface BtnProps {
  reference: string;
  className?: string;
}

export function LawRefBtn({ reference, className = '' }: BtnProps) {
  const [open, setOpen]       = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData]       = useState<LawResult[] | null>(null);

  async function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    setOpen(true);
    if (data !== null) return;
    setLoading(true);
    try {
      const res  = await fetch(`/api/law-text?reference=${encodeURIComponent(reference)}`);
      const json = await res.json();
      setData(json.results ?? []);
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={handleClick}
        title={`Gesetzestext abrufen: ${reference}`}
        className={`inline-flex items-center justify-center w-4 h-4 border border-blue-900/50 bg-blue-900/10 text-blue-400 hover:bg-blue-900/30 hover:text-blue-300 transition-colors flex-shrink-0 ${className}`}>
        <Info className="w-2.5 h-2.5" />
      </button>
      {open && (
        <LawModal
          reference={reference}
          loading={loading}
          data={data}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
