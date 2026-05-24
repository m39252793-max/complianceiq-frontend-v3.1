import {
  CheckCircle2, Brain, Shield, FileText, Clock,
  Landmark, HeartPulse, FolderOpen, Users, ScrollText,
  Infinity,
} from 'lucide-react';

const FEATURES = [
  { icon: FileText,   label: 'Dokumente/Monat',       value: 'Unbegrenzt' },
  { icon: Infinity,   label: 'Seiten/Dokument',        value: 'Unbegrenzt' },
  { icon: Clock,      label: 'Audit Trail',            value: 'Unbegrenzt' },
  { icon: Brain,      label: 'KI-Korrektur',           value: 'Inklusive' },
  { icon: Shield,     label: 'Eigene Richtlinien',     value: 'Inklusive' },
  { icon: Landmark,   label: 'Jurisdiktion',           value: 'DE + CH' },
  { icon: HeartPulse, label: 'Branchen',               value: 'Finanz & Gesundheit' },
  { icon: FolderOpen, label: 'Ordner & Abteilungen',  value: 'Inklusive' },
  { icon: Users,      label: 'Nutzerverwaltung',       value: 'Admin · Prüfer · Entscheider' },
  { icon: ScrollText, label: 'Audit-Log',              value: 'Lückenlos + CSV-Export' },
];

const LAWS = [
  'DSGVO', 'BDSG', 'GwG', 'KWG', 'WpHG', 'MiFID II',
  'VAG', 'AMLD5', 'AML6', 'HeilMG', 'AMG', 'MDR',
  'DSGVO-Gesundheit', 'Swissmedic', 'DSG (CH)',
];

export function Pakete() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#F9FAFB]">Leistungsumfang</h1>
        <p className="text-[#9CA3AF] text-sm mt-1">
          Vollständiger Enterprise-Zugang — alle Features ohne Einschränkungen.
        </p>
      </div>

      {/* Status banner */}
      <div className="bg-[#1F2937] rounded p-5 flex items-center gap-4">
        <div className="w-10 h-10 bg-[#C9A84C] rounded-md flex items-center justify-center flex-shrink-0">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">Ihr Zugang</p>
          <p className="text-lg font-bold text-white">Enterprise – Vollzugriff</p>
          <p className="text-xs text-[#6B7280] mt-0.5">Alle Features inklusive · Keine Beschränkungen</p>
        </div>
        <CheckCircle2 className="w-6 h-6 text-emerald-400 flex-shrink-0" />
      </div>

      {/* Feature grid */}
      <div className="bg-[#111827] border border-[#1F2937] rounded overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1F2937]">
          <p className="text-sm font-bold text-[#F9FAFB]">Enthaltene Features</p>
        </div>
        <div className="divide-y divide-slate-50">
          {FEATURES.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center justify-between px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 bg-[#1F2937] rounded-md flex items-center justify-center flex-shrink-0">
                  <Icon className="w-3.5 h-3.5 text-[#0A0F1E]" />
                </div>
                <span className="text-sm text-[#D1D5DB] font-medium">{label}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#F9FAFB]">{value}</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Checked laws */}
      <div className="bg-[#111827] border border-[#1F2937] rounded p-5">
        <p className="text-sm font-bold text-[#F9FAFB] mb-4 flex items-center gap-2">
          <Brain className="w-4 h-4 text-[#0A0F1E]" />
          Geprüfte Gesetze &amp; Richtlinien (15)
        </p>
        <div className="flex flex-wrap gap-2">
          {LAWS.map((law) => (
            <span key={law} className="px-3 py-1.5 bg-[#1F2937] text-[#0A0F1E] border border-primary-200 rounded text-xs font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              {law}
            </span>
          ))}
        </div>
      </div>

      {/* Trust */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { abbr: 'AES', label: 'AES-256 Verschlüsselung' },
          { abbr: 'EU',  label: 'DSGVO-konform' },
          { abbr: 'DE',  label: 'Serverstandort DE' },
          { abbr: 'MIG', label: 'Made in Germany' },
        ].map(({ abbr, label }) => (
          <div key={label} className="bg-[#111827] border border-[#1F2937] rounded p-3 flex items-center gap-2.5">
            <span className="text-[10px] font-mono font-bold text-[#6B7280] tracking-wider flex-shrink-0">{abbr}</span>
            <p className="text-xs font-semibold text-[#D1D5DB] leading-tight">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
