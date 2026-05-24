import { useState } from 'react';
import { Shield, X, Check, AlertTriangle } from 'lucide-react';
import { useWorkflow } from '../context/WorkflowContext';

const APPROVERS = ['M. Schmidt', 'K. Müller', 'L. Weber', 'T. Fischer', 'Dr. Bauer'];

interface Props {
  uid: string;
  docName: string;
  onClose: () => void;
}

export function FourEyesModal({ uid, docName, onClose }: Props) {
  const { docs, addApproval } = useWorkflow();
  const meta = docs[uid];
  const [approver, setApprover] = useState('');
  const [note, setNote] = useState('');
  const [decision, setDecision] = useState<'approved' | 'rejected' | null>(null);

  if (!meta) return null;

  const approvals = meta.approvals ?? [];
  const approvedCount = approvals.filter(a => a.decision === 'approved').length;
  const rejectedCount = approvals.filter(a => a.decision === 'rejected').length;
  const alreadyApproved = approvals.map(a => a.approver);
  const available = APPROVERS.filter(a => !alreadyApproved.includes(a));
  const isComplete = approvedCount >= 2 || rejectedCount > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!approver || !decision) return;
    addApproval(uid, { approver, decision, note });
    setApprover(''); setNote(''); setDecision(null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <div className="relative bg-[#111827] border border-[#374151] w-full max-w-md shadow-2xl">

        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1F2937]">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-500" />
            <div>
              <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.18em]">4-AUGEN-PRINZIP</p>
              <p className="text-[10px] font-mono text-[#D1D5DB] truncate max-w-xs mt-0.5">{meta.eingangId}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-[#4B5563] hover:text-red-500 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-[9px] font-mono text-[#6B7280] truncate">{docName}</p>

          <div className="flex items-center gap-3">
            <div className={`flex-1 border p-3 text-center ${approvedCount >= 1 ? 'border-emerald-700 bg-[#0A1A0F]' : 'border-[#1F2937]'}`}>
              <p className="text-[9px] font-mono text-[#6B7280] mb-1">GENEHMIGER 1</p>
              <p className={`text-[10px] font-mono font-bold ${approvedCount >= 1 ? 'text-emerald-500' : 'text-[#374151]'}`}>
                {approvals[0]?.approver ?? '—'}
              </p>
              {approvals[0] && (
                <p className={`text-[8px] font-mono mt-1 ${approvals[0].decision === 'approved' ? 'text-emerald-500' : 'text-red-500'}`}>
                  {approvals[0].decision === 'approved' ? '✓ GENEHMIGT' : '✗ ABGELEHNT'}
                </p>
              )}
            </div>
            <div className={`flex-1 border p-3 text-center ${approvedCount >= 2 ? 'border-emerald-700 bg-[#0A1A0F]' : 'border-[#1F2937]'}`}>
              <p className="text-[9px] font-mono text-[#6B7280] mb-1">GENEHMIGER 2</p>
              <p className={`text-[10px] font-mono font-bold ${approvedCount >= 2 ? 'text-emerald-500' : 'text-[#374151]'}`}>
                {approvals[1]?.approver ?? '—'}
              </p>
              {approvals[1] && (
                <p className={`text-[8px] font-mono mt-1 ${approvals[1].decision === 'approved' ? 'text-emerald-500' : 'text-red-500'}`}>
                  {approvals[1].decision === 'approved' ? '✓ GENEHMIGT' : '✗ ABGELEHNT'}
                </p>
              )}
            </div>
          </div>

          {isComplete ? (
            <div className={`border p-3 text-center ${approvedCount >= 2 ? 'border-emerald-700 bg-[#0A1A0F]' : 'border-red-900/60 bg-[#1F0A0A]'}`}>
              <p className={`text-[10px] font-mono font-bold ${approvedCount >= 2 ? 'text-emerald-500' : 'text-red-500'}`}>
                {approvedCount >= 2 ? '✓ FREIGABE ERTEILT — DOKUMENT GENEHMIGT' : '✗ ABGELEHNT'}
              </p>
            </div>
          ) : available.length > 0 ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <p className="text-[9px] font-mono text-[#6B7280] tracking-wider mb-1.5">GENEHMIGER AUSWÄHLEN</p>
                <select
                  value={approver} onChange={e => setApprover(e.target.value)} required
                  className="w-full bg-[#0A0F1E] border border-[#374151] text-[10px] font-mono text-[#D1D5DB] px-2 py-2 focus:outline-none">
                  <option value="">— Genehmiger wählen —</option>
                  {available.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>

              <div>
                <p className="text-[9px] font-mono text-[#6B7280] tracking-wider mb-1.5">ENTSCHEIDUNG</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setDecision('approved')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 border text-[10px] font-mono font-bold transition-colors ${decision === 'approved' ? 'bg-[#0A1A0F] border-emerald-700 text-emerald-500' : 'border-[#374151] text-[#6B7280] hover:border-emerald-900'}`}>
                    <Check className="w-3 h-3" /> GENEHMIGEN
                  </button>
                  <button type="button" onClick={() => setDecision('rejected')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 border text-[10px] font-mono font-bold transition-colors ${decision === 'rejected' ? 'bg-[#1F0A0A] border-red-900/60 text-red-500' : 'border-[#374151] text-[#6B7280] hover:border-red-900/40'}`}>
                    <X className="w-3 h-3" /> ABLEHNEN
                  </button>
                </div>
              </div>

              <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Begründung (optional)..." rows={2}
                className="w-full bg-[#0A0F1E] border border-[#374151] text-[10px] font-mono text-[#D1D5DB] placeholder:text-[#4B5563] px-2 py-1.5 focus:outline-none resize-none" />

              <button type="submit" disabled={!approver || !decision}
                className="w-full py-2.5 bg-[#F9FAFB] text-[#0A0F1E] text-[10px] font-mono font-bold tracking-wider hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                ENTSCHEIDUNG ABGEBEN
              </button>
            </form>
          ) : (
            <div className="border border-amber-900/40 bg-[#1A1500] p-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <p className="text-[10px] font-mono text-amber-500">Alle verfügbaren Genehmiger wurden bereits erfasst.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
