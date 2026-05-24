import { useState, useRef, useCallback, useEffect } from 'react';
import {
  BookOpen, Upload, Trash2, FileText, AlertCircle,
  CheckCircle2, Clock, Search, ChevronRight, X,
  Shield, Scale, Gavel, MessageSquare, FolderOpen, HelpCircle,
  RefreshCw,
} from 'lucide-react';

type PolicyType =
  | 'brand_guidelines'
  | 'compliance_rules'
  | 'legal_decisions'
  | 'forbidden_phrases'
  | 'department_rules'
  | 'other';

interface PolicyEntry {
  id: string;
  name: string;
  type: PolicyType;
  tenantId: string;
  chunkCount: number;
  uploadedAt: string;
  description?: string;
}

const POLICY_TYPES: { value: PolicyType; label: string; icon: React.FC<{ className?: string }>; color: string }[] = [
  { value: 'brand_guidelines',  label: 'Brand Guidelines',         icon: Shield,        color: 'text-blue-400' },
  { value: 'compliance_rules',  label: 'Interne Compliance-Regeln', icon: Scale,         color: 'text-emerald-400' },
  { value: 'legal_decisions',   label: 'Gerichtsurteile',           icon: Gavel,         color: 'text-amber-400' },
  { value: 'forbidden_phrases', label: 'Verbotene Formulierungen',  icon: MessageSquare, color: 'text-red-400' },
  { value: 'department_rules',  label: 'Abteilungsrichtlinien',     icon: FolderOpen,    color: 'text-violet-400' },
  { value: 'other',             label: 'Sonstige',                  icon: HelpCircle,    color: 'text-[#6B7280]' },
];

function policyTypeMeta(type: PolicyType) {
  return POLICY_TYPES.find(p => p.value === type) ?? POLICY_TYPES[POLICY_TYPES.length - 1];
}

const TENANT_ID = 'default';

function fmtDate(iso: string) {
  try { return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
  catch { return iso; }
}

export function KnowledgeBase() {
  const [policies, setPolicies]               = useState<PolicyEntry[]>([]);
  const [loading, setLoading]                 = useState(true);
  const [pineconeOk, setPineconeOk]           = useState(true);
  const [search, setSearch]                   = useState('');
  const [filterType, setFilterType]           = useState<PolicyType | 'all'>('all');
  const [uploading, setUploading]             = useState(false);
  const [isDragging, setIsDragging]           = useState(false);
  const [uploadError, setUploadError]         = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess]     = useState<string | null>(null);
  const [deletingId, setDeletingId]           = useState<string | null>(null);
  const [showUploadForm, setShowUploadForm]   = useState(false);
  const [pendingFile, setPendingFile]         = useState<File | null>(null);
  const [policyName, setPolicyName]           = useState('');
  const [policyType, setPolicyType]           = useState<PolicyType>('compliance_rules');
  const [description, setDescription]        = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadPolicies = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch(`/api/knowledge-base?tenantId=${TENANT_ID}`);
      const data = await res.json();
      setPolicies(data.policies ?? []);
      setPineconeOk(data.pineconeConfigured !== false);
    } catch {
      setPolicies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadPolicies(); }, [loadPolicies]);

  const openForm = (file: File) => {
    setPendingFile(file);
    setPolicyName(file.name.replace(/\.[^.]+$/, ''));
    setUploadError(null);
    setUploadSuccess(null);
    setShowUploadForm(true);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) openForm(file);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) openForm(file);
    e.target.value = '';
  };

  const submitUpload = async () => {
    if (!pendingFile || !policyName.trim()) return;
    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    const fd = new FormData();
    fd.append('file', pendingFile);
    fd.append('tenantId', TENANT_ID);
    fd.append('policyName', policyName.trim());
    fd.append('policyType', policyType);
    fd.append('description', description.trim());
    try {
      const res  = await fetch('/api/knowledge-base/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.message ?? data.error ?? 'Upload fehlgeschlagen');
      setUploadSuccess(`"${data.policy.name}" wurde erfolgreich in die Knowledge Base aufgenommen (${data.policy.chunkCount} Abschnitte indexiert).`);
      setShowUploadForm(false);
      setPendingFile(null);
      setPolicyName('');
      setDescription('');
      await loadPolicies();
    } catch (err) {
      setUploadError((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (policy: PolicyEntry) => {
    if (!confirm(`Richtlinie "${policy.name}" wirklich löschen? Alle indexierten Abschnitte werden aus der Knowledge Base entfernt.`)) return;
    setDeletingId(policy.id);
    try {
      const res = await fetch(`/api/knowledge-base/${policy.id}?tenantId=${TENANT_ID}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Löschen fehlgeschlagen');
      await loadPolicies();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = policies.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.description ?? '').toLowerCase().includes(search.toLowerCase());
    const matchType = filterType === 'all' || p.type === filterType;
    return matchSearch && matchType;
  });

  const totalChunks = policies.reduce((s, p) => s + p.chunkCount, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-label mb-1">ComplianceIQ · Knowledge Base</p>
          <h1 className="text-xl font-semibold text-[#F9FAFB] tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#3B82F6]" />
            Corporate Memory
          </h1>
          <p className="text-caption mt-1">
            Interne Richtlinien · mandantengetrennte Speicherung
          </p>
        </div>
        <button onClick={loadPolicies} className="btn-secondary text-[12px] py-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Aktualisieren
        </button>
      </div>

      {/* Pinecone not configured warning */}
      {!pineconeOk && (
        <div className="flex items-start gap-3 border border-amber-900/50 bg-amber-900/10 px-4 py-3">
          <AlertCircle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-[10px] font-mono font-bold text-amber-400">PINECONE NICHT KONFIGURIERT</p>
            <p className="text-[9px] font-mono text-[#6B7280] mt-1">
              Setze den <span className="text-amber-400 font-bold">PINECONE_API_KEY</span> in den Umgebungsvariablen um die Knowledge Base zu aktivieren.
              Ohne diesen Key ist kein Vektorspeicher verfügbar.
            </p>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Richtlinien',         value: policies.length,                              color: 'text-violet-400' },
          { label: 'Indexierte Abschnitte', value: totalChunks,                               color: 'text-blue-400'   },
          { label: 'Typen',               value: new Set(policies.map(p => p.type)).size,     color: 'text-emerald-400'},
          { label: 'Mandant',             value: 'DEFAULT',                                   color: 'text-[#9CA3AF]'  },
        ].map(s => (
          <div key={s.label} className="bg-[#111827] border border-[#1F2937] px-4 py-3">
            <p className="text-[8px] font-mono text-[#4B5563] tracking-[0.15em] mb-1">{s.label}</p>
            <p className={`text-xl font-bold font-mono ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Upload area */}
      {!showUploadForm ? (
        <div
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed transition-colors cursor-pointer px-6 py-8 flex flex-col items-center justify-center gap-3
            ${isDragging ? 'border-violet-500 bg-violet-900/10' : 'border-[#1F2937] hover:border-[#374151] bg-[#111827]'}`}>
          <input ref={fileInputRef} type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={handleFileChange} />
          <div className={`w-10 h-10 flex items-center justify-center border-2 ${isDragging ? 'border-violet-500 text-violet-400' : 'border-[#374151] text-[#4B5563]'}`}>
            <Upload className="w-5 h-5" />
          </div>
          <div className="text-center">
            <p className={`text-[10px] font-mono font-bold tracking-wider ${isDragging ? 'text-violet-400' : 'text-[#6B7280]'}`}>
              RICHTLINIE HOCHLADEN
            </p>
            <p className="text-[8px] font-mono text-[#4B5563] mt-1">PDF · DOCX · TXT · Drag & Drop</p>
          </div>
        </div>
      ) : (
        /* Upload Form */
        <div className="bg-[#111827] border border-violet-900/50">
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1F2937]">
            <p className="text-[9px] font-mono font-bold text-violet-400 tracking-wider">NEUE RICHTLINIE</p>
            <button onClick={() => { setShowUploadForm(false); setPendingFile(null); }}
              className="text-[#4B5563] hover:text-[#9CA3AF]"><X className="w-3.5 h-3.5" /></button>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-2 border border-[#1F2937] px-3 py-2 bg-[#0A0F1E]">
              <FileText className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
              <span className="text-[9px] font-mono text-[#9CA3AF] truncate">{pendingFile?.name}</span>
            </div>

            <div>
              <p className="text-[8px] font-mono text-[#4B5563] tracking-wider mb-1">NAME *</p>
              <input
                value={policyName}
                onChange={e => setPolicyName(e.target.value)}
                placeholder="z.B. Brand Guidelines Q4-2026"
                className="w-full bg-[#0A0F1E] border border-[#1F2937] px-3 py-2 text-[10px] font-mono text-[#F9FAFB] placeholder:text-[#374151] focus:outline-none focus:border-violet-900/50" />
            </div>

            <div>
              <p className="text-[8px] font-mono text-[#4B5563] tracking-wider mb-1">TYP *</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {POLICY_TYPES.map(pt => {
                  const Icon = pt.icon;
                  const active = policyType === pt.value;
                  return (
                    <button key={pt.value} onClick={() => setPolicyType(pt.value)}
                      className={`flex items-center gap-1.5 px-2.5 py-2 border text-[8px] font-mono text-left transition-colors
                        ${active ? `border-violet-900/50 bg-violet-900/20 ${pt.color}` : 'border-[#1F2937] text-[#4B5563] hover:text-[#6B7280] hover:border-[#374151]'}`}>
                      <Icon className={`w-2.5 h-2.5 flex-shrink-0 ${active ? pt.color : ''}`} />
                      <span className="truncate">{pt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-[8px] font-mono text-[#4B5563] tracking-wider mb-1">BESCHREIBUNG (optional)</p>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={2}
                placeholder="Kurze Beschreibung des Inhalts..."
                className="w-full bg-[#0A0F1E] border border-[#1F2937] px-3 py-2 text-[10px] font-mono text-[#F9FAFB] placeholder:text-[#374151] focus:outline-none focus:border-violet-900/50 resize-none" />
            </div>

            {uploadError && (
              <div className="flex items-start gap-2 border border-red-900/50 bg-red-900/10 px-3 py-2">
                <AlertCircle className="w-3 h-3 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-[8px] font-mono text-red-400">{uploadError}</p>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button onClick={submitUpload} disabled={uploading || !policyName.trim()}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-violet-900/20 border border-violet-900/50 text-violet-400 text-[9px] font-mono font-bold hover:bg-violet-900/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                {uploading
                  ? <><div className="w-3 h-3 border-2 border-violet-500 border-t-transparent animate-spin" /> INDEXIERT...</>
                  : <><Upload className="w-3 h-3" /> IN KNOWLEDGE BASE AUFNEHMEN</>}
              </button>
              <button onClick={() => { setShowUploadForm(false); setPendingFile(null); }}
                className="px-4 py-2.5 border border-[#1F2937] text-[#4B5563] hover:text-[#6B7280] text-[9px] font-mono transition-colors">
                ABBRECHEN
              </button>
            </div>
          </div>
        </div>
      )}

      {uploadSuccess && (
        <div className="flex items-start gap-3 border border-emerald-900/50 bg-emerald-900/10 px-4 py-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
          <p className="text-[9px] font-mono text-emerald-400">{uploadSuccess}</p>
          <button onClick={() => setUploadSuccess(null)} className="ml-auto text-[#4B5563] hover:text-emerald-400">
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Filter & Search */}
      {policies.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-48 bg-[#111827] border border-[#1F2937] px-3 py-2">
            <Search className="w-3 h-3 text-[#4B5563]" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Richtlinien durchsuchen..."
              className="flex-1 bg-transparent text-[10px] font-mono text-[#F9FAFB] placeholder:text-[#374151] focus:outline-none" />
            {search && <button onClick={() => setSearch('')}><X className="w-3 h-3 text-[#4B5563] hover:text-[#9CA3AF]" /></button>}
          </div>
          <div className="flex flex-wrap gap-1">
            <button onClick={() => setFilterType('all')}
              className={`px-2.5 py-1.5 text-[8px] font-mono border transition-colors ${filterType === 'all' ? 'border-[#374151] text-[#F9FAFB] bg-[#1F2937]' : 'border-[#1F2937] text-[#4B5563] hover:text-[#6B7280]'}`}>
              ALLE ({policies.length})
            </button>
            {POLICY_TYPES.filter(pt => policies.some(p => p.type === pt.value)).map(pt => (
              <button key={pt.value} onClick={() => setFilterType(pt.value)}
                className={`px-2.5 py-1.5 text-[8px] font-mono border transition-colors ${filterType === pt.value ? `border-violet-900/50 bg-violet-900/20 ${pt.color}` : 'border-[#1F2937] text-[#4B5563] hover:text-[#6B7280]'}`}>
                {pt.label.toUpperCase()} ({policies.filter(p => p.type === pt.value).length})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Policy List */}
      {loading ? (
        <div className="bg-[#111827] border border-[#1F2937] px-6 py-10 flex items-center justify-center gap-3">
          <div className="w-4 h-4 border-2 border-violet-500 border-t-transparent animate-spin" />
          <span className="text-[9px] font-mono text-[#6B7280] tracking-wider">KNOWLEDGE BASE WIRD GELADEN...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#111827] border border-[#1F2937] px-6 py-12 flex flex-col items-center gap-3">
          <BookOpen className="w-8 h-8 text-[#374151]" />
          <p className="text-[10px] font-mono text-[#4B5563] tracking-wider">
            {policies.length === 0 ? 'KNOWLEDGE BASE LEER' : 'KEINE TREFFER'}
          </p>
          <p className="text-[9px] font-mono text-[#374151] text-center max-w-xs">
            {policies.length === 0
              ? 'Lade interne PDFs hoch um Dokumente auch gegen firmeninterne Richtlinien zu prüfen.'
              : 'Suchbegriff anpassen oder Filter zurücksetzen.'}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {filtered.map(policy => {
            const meta  = policyTypeMeta(policy.type);
            const Icon  = meta.icon;
            const deleting = deletingId === policy.id;
            return (
              <div key={policy.id} className="bg-[#111827] border border-[#1F2937] hover:border-[#374151] transition-colors">
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className={`w-8 h-8 flex items-center justify-center border border-[#1F2937] flex-shrink-0 ${meta.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[10px] font-mono font-bold text-[#F9FAFB] truncate">{policy.name}</p>
                      <span className={`text-[7px] font-mono font-bold px-1.5 py-0.5 border ${meta.color} border-current/30 bg-current/5`}>
                        {meta.label.toUpperCase()}
                      </span>
                    </div>
                    {policy.description && (
                      <p className="text-[8px] font-mono text-[#6B7280] mt-0.5 truncate">{policy.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1 text-[8px] font-mono text-[#4B5563]">
                        <FileText className="w-2.5 h-2.5" /> {policy.chunkCount} Abschnitte indexiert
                      </span>
                      <span className="flex items-center gap-1 text-[8px] font-mono text-[#4B5563]">
                        <Clock className="w-2.5 h-2.5" /> {fmtDate(policy.uploadedAt)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete(policy)}
                    disabled={deleting}
                    className="flex-shrink-0 flex items-center justify-center w-7 h-7 border border-[#1F2937] text-[#4B5563] hover:text-red-500 hover:border-red-900/50 transition-colors disabled:opacity-30">
                    {deleting
                      ? <div className="w-3 h-3 border border-[#6B7280] border-t-transparent animate-spin" />
                      : <Trash2 className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Info Box */}
      <div className="bg-[#111827] border border-[#1F2937] px-4 py-4">
        <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.15em] mb-3">WIE FUNKTIONIERT DIE KNOWLEDGE BASE?</p>
        <div className="space-y-2">
          {[
            { step: '01', text: 'Lade interne PDFs, DOCX oder TXT-Dateien hoch (Brand Guidelines, Compliance-Regeln, Gerichtsurteile, verbotene Formulierungen).' },
            { step: '02', text: 'Das System zerlegt den Text in Abschnitte und speichert semantische Vektoren in Pinecone mit Mandanten-Tag "internal".' },
            { step: '03', text: 'Bei jedem Dokument-Scan im Auditor wird automatisch gegen beide Quellen geprüft: offizielle Gesetze + interne Richtlinien.' },
            { step: '04', text: 'Verstöße gegen interne Regeln werden separat mit Badge "INTERN" angezeigt — klar getrennt von offiziellen Gesetzesverstößen.' },
            { step: '05', text: 'Deine Richtlinien sind mandantengetrennt gespeichert — kein anderes Unternehmen sieht deine internen Daten.' },
          ].map(({ step, text }) => (
            <div key={step} className="flex items-start gap-3">
              <span className="text-[8px] font-mono font-bold text-violet-500/60 flex-shrink-0 mt-0.5 w-4">{step}</span>
              <p className="text-[8px] font-mono text-[#4B5563] leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
