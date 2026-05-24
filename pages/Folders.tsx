import { useState, useEffect } from 'react';
import {
  FolderOpen, FolderPlus, Building2, Plus,
  Pencil, Trash2, ChevronRight, ChevronDown,
  FileText, Check, X, AlertTriangle, MoveRight,
} from 'lucide-react';
import { useDepartments } from '../context/DepartmentContext';
import type { Department, Folder, DocAssignment } from '../context/DepartmentContext';

/* ─── Types ──────────────────────────────────────────────────── */
interface AuditEntry {
  id: string; file_name: string; risk_score: number;
  risk_level: string; created_at: string; violations?: unknown[];
}
type Selection = { type: 'dept'; id: string } | { type: 'folder'; id: string } | { type: 'unassigned' } | null;

/* ─── Helpers ─────────────────────────────────────────────────── */
function riskBadgeCls(score: number) {
  if (score >= 7) return 'bg-[#1F0A0A] text-red-500 border-red-900/50';
  if (score >= 4) return 'bg-[#1A1500] text-amber-500 border-amber-900/50';
  return 'bg-[#0A1A0F] text-emerald-500 border-emerald-900/50';
}
function riskLabelStr(score: number) {
  if (score >= 7) return 'KRITISCH';
  if (score >= 4) return 'ERHÖHT';
  return 'KONFORM';
}
function genRefId(id: string, idx: number) {
  const year = new Date().getFullYear();
  const hash = id ? id.slice(0, 4).toUpperCase() : String(7000 + idx * 13);
  return `REF-DE-${year}-${hash}`;
}
function fmtDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
    + ' · ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}

/* ─── Inline Edit ─────────────────────────────────────────────── */
function InlineEdit({ value, onSave, onCancel }: { value: string; onSave: (v: string) => void; onCancel: () => void }) {
  const [v, setV] = useState(value);
  return (
    <form className="flex items-center gap-1 flex-1" onSubmit={e => { e.preventDefault(); if (v.trim()) onSave(v); }}>
      <input autoFocus value={v} onChange={e => setV(e.target.value)}
        className="text-[10px] font-mono border border-[#374151] bg-[#0A0F1E] text-[#F9FAFB] px-2 py-0.5 focus:outline-none w-32 flex-1" />
      <button type="submit" className="p-0.5 text-emerald-500 hover:text-emerald-400"><Check className="w-3 h-3" /></button>
      <button type="button" onClick={onCancel} className="p-0.5 text-[#6B7280] hover:text-red-500"><X className="w-3 h-3" /></button>
    </form>
  );
}

/* ─── Assign Modal ────────────────────────────────────────────── */
function AssignModal({
  audit, departments, folders, onAssign, onClose,
}: {
  audit: AuditEntry; departments: Department[]; folders: Folder[];
  onAssign: (folderId: string | null, deptId: string | null) => void;
  onClose: () => void;
}) {
  const [selectedDept, setSelectedDept]     = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const deptFolders      = selectedDept ? folders.filter(f => f.departmentId === selectedDept) : [];
  const standaloneFolders = folders.filter(f => f.departmentId === null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative bg-[#111827] border border-[#374151] w-full max-w-sm">

        {/* Modal header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#1F2937]">
          <div>
            <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.2em]">DOKUMENT EINORDNEN</p>
            <p className="text-xs font-mono text-[#D1D5DB] truncate max-w-xs mt-0.5">{audit.file_name}</p>
          </div>
          <button onClick={onClose} className="text-[#4B5563] hover:text-red-500 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Department */}
          <div>
            <p className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.18em] mb-2">ABTEILUNG WÄHLEN</p>
            <div className="border border-[#1F2937] divide-y divide-[#1F2937] max-h-36 overflow-y-auto">
              <button onClick={() => { setSelectedDept(null); setSelectedFolder(null); }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-left text-[10px] font-mono transition-colors ${selectedDept === null ? 'bg-[#F9FAFB] text-[#0A0F1E] font-bold' : 'text-[#9CA3AF] hover:bg-[#1F2937]'}`}>
                <span className="w-2 h-2 bg-[#374151] flex-shrink-0" />
                KEINE ABTEILUNG
              </button>
              {departments.map(d => (
                <button key={d.id} onClick={() => { setSelectedDept(d.id); setSelectedFolder(null); }}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-left text-[10px] font-mono transition-colors ${selectedDept === d.id ? 'bg-[#F9FAFB] text-[#0A0F1E] font-bold' : 'text-[#9CA3AF] hover:bg-[#1F2937]'}`}>
                  <span className="w-2 h-2 flex-shrink-0" style={{ background: d.color }} />
                  {d.name.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Folder */}
          {(selectedDept || standaloneFolders.length > 0) && (
            <div>
              <p className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.18em] mb-2">
                ORDNER {selectedDept ? '(IN ABTEILUNG)' : '(EIGENSTÄNDIG)'}
              </p>
              <div className="border border-[#1F2937] divide-y divide-[#1F2937] max-h-36 overflow-y-auto">
                <button onClick={() => setSelectedFolder(null)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-left text-[10px] font-mono transition-colors ${selectedFolder === null ? 'bg-[#1F2937] text-[#F9FAFB]' : 'text-[#9CA3AF] hover:bg-[#1F2937]'}`}>
                  <FolderOpen className="w-3 h-3 text-[#6B7280] flex-shrink-0" />
                  KEIN ORDNER
                </button>
                {(selectedDept ? deptFolders : standaloneFolders).map(f => (
                  <button key={f.id} onClick={() => setSelectedFolder(f.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-left text-[10px] font-mono transition-colors ${selectedFolder === f.id ? 'bg-[#1F2937] text-[#F9FAFB]' : 'text-[#9CA3AF] hover:bg-[#1F2937]'}`}>
                    <FolderOpen className="w-3 h-3 text-amber-500 flex-shrink-0" />
                    {f.name.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 px-5 pb-5">
          <button onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-[#374151] text-[#9CA3AF] text-[10px] font-mono font-bold tracking-wider hover:bg-[#1F2937] transition-colors">
            ABBRECHEN
          </button>
          <button onClick={() => { onAssign(selectedFolder, selectedDept); onClose(); }}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-[#F9FAFB] text-[#0A0F1E] text-[10px] font-mono font-bold tracking-wider hover:bg-white transition-colors">
            <MoveRight className="w-3.5 h-3.5" /> EINORDNEN
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Page ───────────────────────────────────────────────── */
export function Folders() {
  const {
    departments, folders, assignments,
    addDepartment, renameDepartment, deleteDepartment,
    addFolder, renameFolder, deleteFolder,
    assignDocument, unassignDocument, getDeptRisk,
  } = useDepartments();

  const [audits, setAudits]             = useState<AuditEntry[]>([]);
  const [loadingAudits, setLoadingAudits] = useState(true);
  const [selection, setSelection]       = useState<Selection>(null);
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId]       = useState<string | null>(null);
  const [newDeptName, setNewDeptName]   = useState('');
  const [showNewDept, setShowNewDept]   = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState<string | 'standalone' | null>(null);
  const [assignTarget, setAssignTarget] = useState<AuditEntry | null>(null);

  useEffect(() => {
    fetch('/api/audits').then(r => r.json())
      .then(d => setAudits(d.audits ?? []))
      .catch(() => {})
      .finally(() => setLoadingAudits(false));
  }, []);

  const assignedIds      = new Set(assignments.map(a => a.auditId));
  const unassignedAudits = audits.filter(a => !assignedIds.has(a.id));

  function getDocsForSelection(): AuditEntry[] {
    if (!selection) return [];
    if (selection.type === 'unassigned') return unassignedAudits;
    if (selection.type === 'dept') {
      const ids = new Set(assignments.filter(a => a.departmentId === selection.id).map(a => a.auditId));
      return audits.filter(a => ids.has(a.id));
    }
    if (selection.type === 'folder') {
      const ids = new Set(assignments.filter(a => a.folderId === selection.id).map(a => a.auditId));
      return audits.filter(a => ids.has(a.id));
    }
    return [];
  }

  function getSelectionTitle(): string {
    if (!selection) return '';
    if (selection.type === 'unassigned') return `NICHT ZUGEORDNET (${unassignedAudits.length})`;
    if (selection.type === 'dept') return departments.find(d => d.id === selection.id)?.name.toUpperCase() ?? '';
    if (selection.type === 'folder') return folders.find(f => f.id === selection.id)?.name.toUpperCase() ?? '';
    return '';
  }

  const docsInView = getDocsForSelection();

  return (
    <div className="space-y-4">

      <div className="pb-4 border-b border-[#1F2937]">
        <p className="text-label mb-1">ComplianceIQ · Ordner</p>
        <h1 className="text-xl font-semibold text-[#F9FAFB] tracking-tight">Document Structure</h1>
        <p className="text-caption mt-1">Abteilungen und Ordner verwalten</p>
      </div>

      {/* ── TWO-COLUMN LAYOUT ────────────────────────────────────── */}
      <div className="flex border border-[#1F2937]" style={{ minHeight: 560 }}>

        {/* ── LEFT: STRUKTUR PANEL ────────────────────────────────── */}
        <div className="w-64 flex-shrink-0 border-r border-[#1F2937] flex flex-col bg-[#0A0F1E]">

          {/* Panel header */}
          <div className="px-4 py-3 border-b border-[#1F2937] flex items-center justify-between bg-[#111827]">
            <p className="text-[9px] font-mono font-bold text-[#9CA3AF] tracking-[0.2em]">STRUKTUR</p>
            <button onClick={() => { setShowNewDept(true); setShowNewFolder(null); }}
              className="flex items-center gap-1 px-2 py-1 text-[9px] font-mono font-bold text-[#0A0F1E] bg-[#F9FAFB] hover:bg-white transition-colors tracking-wider">
              <Plus className="w-3 h-3" />ANLEGEN
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* New dept form */}
            {showNewDept && (
              <form className="px-3 py-2.5 border-b border-[#1F2937] bg-[#111827]"
                onSubmit={e => {
                  e.preventDefault();
                  if (newDeptName.trim()) { addDepartment(newDeptName); setNewDeptName(''); setShowNewDept(false); }
                }}>
                <input autoFocus value={newDeptName} onChange={e => setNewDeptName(e.target.value)}
                  placeholder="ABTEILUNGSNAME..."
                  className="w-full text-[10px] font-mono border border-[#374151] bg-[#0A0F1E] text-[#F9FAFB] placeholder:text-[#4B5563] px-2 py-1.5 focus:outline-none mb-2" />
                <div className="flex gap-1.5">
                  <button type="submit"
                    className="flex-1 py-1.5 text-[9px] font-mono font-bold bg-[#F9FAFB] text-[#0A0F1E] hover:bg-white transition-colors tracking-wider">
                    ANLEGEN
                  </button>
                  <button type="button" onClick={() => { setShowNewDept(false); setNewDeptName(''); }}
                    className="px-2 py-1.5 text-[9px] font-mono border border-[#374151] text-[#6B7280] hover:text-red-500 tracking-wider">
                    ✕
                  </button>
                </div>
              </form>
            )}

            {/* Departments */}
            {departments.length === 0 && !showNewDept && (
              <div className="px-4 py-8 text-center">
                <Building2 className="w-6 h-6 text-[#374151] mx-auto mb-2" />
                <p className="text-[9px] font-mono text-[#4B5563] tracking-wider">KEINE ABTEILUNGEN</p>
              </div>
            )}

            {departments.map(dept => {
              const deptFolders = folders.filter(f => f.departmentId === dept.id);
              const expanded    = !!expandedDepts[dept.id];
              const risk        = getDeptRisk(dept.id);
              const isSelected  = selection?.type === 'dept' && selection.id === dept.id;

              return (
                <div key={dept.id} className="border-b border-[#1F2937] last:border-0">
                  <div
                    onClick={() => { setSelection({ type: 'dept', id: dept.id }); setExpandedDepts(p => ({ ...p, [dept.id]: true })); }}
                    className={`flex items-center gap-1.5 px-3 py-2.5 cursor-pointer group transition-colors ${
                      isSelected ? 'bg-[#1F2937]' : 'hover:bg-[#111827]'
                    }`}>
                    <button onClick={e => { e.stopPropagation(); setExpandedDepts(p => ({ ...p, [dept.id]: !p[dept.id] })); }}
                      className="text-[#4B5563] hover:text-[#9CA3AF] flex-shrink-0 p-0.5">
                      {expanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                    </button>
                    <span className="w-2 h-2 flex-shrink-0" style={{ background: dept.color }} />

                    {editingId === dept.id ? (
                      <div onClick={e => e.stopPropagation()} className="flex-1 min-w-0">
                        <InlineEdit value={dept.name}
                          onSave={v => { renameDepartment(dept.id, v); setEditingId(null); }}
                          onCancel={() => setEditingId(null)} />
                      </div>
                    ) : (
                      <span className={`text-[10px] font-mono font-bold flex-1 truncate ${isSelected ? 'text-[#F9FAFB]' : 'text-[#9CA3AF]'}`}>
                        {dept.name.toUpperCase()}
                      </span>
                    )}

                    {risk.count > 0 && (
                      <span className={`text-[8px] font-mono font-bold px-1 py-0.5 flex-shrink-0 ${
                        risk.avg >= 7 ? 'text-red-500' : risk.avg >= 4 ? 'text-amber-500' : 'text-emerald-500'
                      }`}>{risk.avg.toFixed(1)}</span>
                    )}

                    <div className="hidden group-hover:flex items-center gap-0.5 flex-shrink-0" onClick={e => e.stopPropagation()}>
                      <button onClick={() => setShowNewFolder(dept.id)} className="p-0.5 text-[#4B5563] hover:text-amber-500" title="Ordner anlegen">
                        <FolderPlus className="w-3 h-3" />
                      </button>
                      <button onClick={() => setEditingId(dept.id)} className="p-0.5 text-[#4B5563] hover:text-[#9CA3AF]">
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button onClick={() => { deleteDepartment(dept.id); if (isSelected) setSelection(null); }}
                        className="p-0.5 text-[#4B5563] hover:text-red-500">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="bg-[#0A0F1E]">
                      {showNewFolder === dept.id && (
                        <form className="px-5 py-2 border-b border-[#1F2937]"
                          onSubmit={e => { e.preventDefault(); if (newFolderName.trim()) { addFolder(newFolderName, dept.id); setNewFolderName(''); setShowNewFolder(null); } }}>
                          <input autoFocus value={newFolderName} onChange={e => setNewFolderName(e.target.value)}
                            placeholder="ORDNERNAME..."
                            className="w-full text-[9px] font-mono border border-[#374151] bg-[#111827] text-[#F9FAFB] placeholder:text-[#4B5563] px-2 py-1 focus:outline-none mb-1.5" />
                          <div className="flex gap-1">
                            <button type="submit" className="flex-1 py-1 text-[9px] font-mono font-bold bg-[#F9FAFB] text-[#0A0F1E]">OK</button>
                            <button type="button" onClick={() => { setShowNewFolder(null); setNewFolderName(''); }}
                              className="px-2 py-1 text-[9px] font-mono border border-[#374151] text-[#6B7280]">✕</button>
                          </div>
                        </form>
                      )}
                      {deptFolders.map(f => {
                        const isFolderSelected = selection?.type === 'folder' && selection.id === f.id;
                        return (
                          <div key={f.id}
                            onClick={() => setSelection({ type: 'folder', id: f.id })}
                            className={`flex items-center gap-2 pl-8 pr-3 py-2 cursor-pointer group transition-colors border-b border-[#1F2937] last:border-0 ${
                              isFolderSelected ? 'bg-[#1F2937]' : 'hover:bg-[#111827]'
                            }`}>
                            <FolderOpen className="w-3 h-3 text-amber-500 flex-shrink-0" />
                            {editingId === f.id ? (
                              <div onClick={e => e.stopPropagation()} className="flex-1 min-w-0">
                                <InlineEdit value={f.name}
                                  onSave={v => { renameFolder(f.id, v); setEditingId(null); }}
                                  onCancel={() => setEditingId(null)} />
                              </div>
                            ) : (
                              <span className={`text-[9px] font-mono flex-1 truncate ${isFolderSelected ? 'text-[#F9FAFB] font-bold' : 'text-[#6B7280]'}`}>
                                {f.name.toUpperCase()}
                              </span>
                            )}
                            <div className="hidden group-hover:flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
                              <button onClick={() => setEditingId(f.id)} className="p-0.5 text-[#4B5563] hover:text-[#9CA3AF]"><Pencil className="w-3 h-3" /></button>
                              <button onClick={() => { deleteFolder(f.id); if (isFolderSelected) setSelection(null); }}
                                className="p-0.5 text-[#4B5563] hover:text-red-500"><Trash2 className="w-3 h-3" /></button>
                            </div>
                          </div>
                        );
                      })}
                      {deptFolders.length === 0 && showNewFolder !== dept.id && (
                        <p className="text-[9px] font-mono text-[#374151] pl-8 py-2">KEINE ORDNER</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Standalone Folders */}
            <div className="border-t border-[#374151]">
              <div className="px-3 py-2 bg-[#111827] border-b border-[#1F2937] flex items-center justify-between">
                <p className="text-[9px] font-mono font-bold text-[#4B5563] tracking-[0.18em]">EIGENSTÄNDIGE ORDNER</p>
                <button onClick={() => setShowNewFolder('standalone')}
                  className="p-0.5 text-[#4B5563] hover:text-amber-500 transition-colors">
                  <FolderPlus className="w-3 h-3" />
                </button>
              </div>
              {showNewFolder === 'standalone' && (
                <form className="px-3 py-2 border-b border-[#1F2937]"
                  onSubmit={e => { e.preventDefault(); if (newFolderName.trim()) { addFolder(newFolderName, null); setNewFolderName(''); setShowNewFolder(null); } }}>
                  <input autoFocus value={newFolderName} onChange={e => setNewFolderName(e.target.value)}
                    placeholder="ORDNERNAME..."
                    className="w-full text-[9px] font-mono border border-[#374151] bg-[#0A0F1E] text-[#F9FAFB] placeholder:text-[#4B5563] px-2 py-1 focus:outline-none mb-1.5" />
                  <div className="flex gap-1">
                    <button type="submit" className="flex-1 py-1 text-[9px] font-mono font-bold bg-[#F9FAFB] text-[#0A0F1E]">OK</button>
                    <button type="button" onClick={() => { setShowNewFolder(null); setNewFolderName(''); }}
                      className="px-2 py-1 text-[9px] font-mono border border-[#374151] text-[#6B7280]">✕</button>
                  </div>
                </form>
              )}
              {folders.filter(f => f.departmentId === null).map(f => {
                const isFolderSelected = selection?.type === 'folder' && selection.id === f.id;
                return (
                  <div key={f.id}
                    onClick={() => setSelection({ type: 'folder', id: f.id })}
                    className={`flex items-center gap-2 px-3 py-2.5 cursor-pointer group transition-colors border-b border-[#1F2937] last:border-0 ${
                      isFolderSelected ? 'bg-[#1F2937]' : 'hover:bg-[#111827]'
                    }`}>
                    <FolderOpen className="w-3 h-3 text-amber-500 flex-shrink-0" />
                    {editingId === f.id ? (
                      <div onClick={e => e.stopPropagation()} className="flex-1 min-w-0">
                        <InlineEdit value={f.name}
                          onSave={v => { renameFolder(f.id, v); setEditingId(null); }}
                          onCancel={() => setEditingId(null)} />
                      </div>
                    ) : (
                      <span className={`text-[9px] font-mono flex-1 truncate ${isFolderSelected ? 'text-[#F9FAFB] font-bold' : 'text-[#6B7280]'}`}>
                        {f.name.toUpperCase()}
                      </span>
                    )}
                    <div className="hidden group-hover:flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
                      <button onClick={() => setEditingId(f.id)} className="p-0.5 text-[#4B5563] hover:text-[#9CA3AF]"><Pencil className="w-3 h-3" /></button>
                      <button onClick={() => { deleteFolder(f.id); if (isFolderSelected) setSelection(null); }}
                        className="p-0.5 text-[#4B5563] hover:text-red-500"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Unassigned */}
            <div className="border-t border-[#374151]">
              <button
                onClick={() => setSelection({ type: 'unassigned' })}
                className={`flex items-center gap-2 w-full px-3 py-2.5 text-left transition-colors ${
                  selection?.type === 'unassigned' ? 'bg-[#1A1500]' : 'hover:bg-[#111827]'
                }`}>
                <AlertTriangle className="w-3 h-3 text-amber-500 flex-shrink-0" />
                <span className={`text-[9px] font-mono font-bold flex-1 ${
                  selection?.type === 'unassigned' ? 'text-amber-500' : 'text-[#6B7280]'
                }`}>
                  NICHT ZUGEORDNET
                </span>
                {unassignedAudits.length > 0 && (
                  <span className="text-[8px] font-mono font-bold bg-amber-900/40 text-amber-500 border border-amber-900/50 px-1.5 py-0.5">
                    {unassignedAudits.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ── RIGHT: DOCUMENTS PANEL ──────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Panel header */}
          <div className="px-5 py-3 border-b border-[#1F2937] bg-[#111827] flex items-center justify-between flex-shrink-0">
            <div>
              {selection ? (
                <>
                  <p className="text-[10px] font-mono font-bold text-[#F9FAFB] tracking-wider">{getSelectionTitle()}</p>
                  <p className="text-[9px] font-mono text-[#6B7280] mt-0.5">{docsInView.length} DOKUMENT{docsInView.length !== 1 ? 'E' : ''}</p>
                </>
              ) : (
                <p className="text-[10px] font-mono text-[#4B5563] tracking-wider">BEREICH WÄHLEN</p>
              )}
            </div>
            {selection?.type === 'dept' && (() => {
              const risk = getDeptRisk(selection.id);
              if (risk.count === 0) return null;
              return (
                <span className={`text-[9px] font-mono font-bold px-2 py-1 border ${
                  risk.avg >= 7 ? 'text-red-500 bg-[#1F0A0A] border-red-900/50'
                  : risk.avg >= 4 ? 'text-amber-500 bg-[#1A1500] border-amber-900/50'
                  : 'text-emerald-500 bg-[#0A1A0F] border-emerald-900/50'
                }`}>
                  Ø {risk.avg.toFixed(1)} – {riskLabelStr(risk.avg)}
                </span>
              );
            })()}
          </div>

          {/* Documents list */}
          <div className="flex-1 overflow-y-auto">
            {!selection ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-8">
                <FolderOpen className="w-8 h-8 text-[#374151]" />
                <p className="text-[10px] font-mono text-[#4B5563] tracking-wider">ABTEILUNG ODER ORDNER WÄHLEN</p>
              </div>
            ) : loadingAudits ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-4 h-4 border-2 border-[#3B82F6] border-t-transparent animate-spin" />
              </div>
            ) : docsInView.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center px-8">
                <FileText className="w-7 h-7 text-[#374151]" />
                <p className="text-[10px] font-mono text-[#4B5563] tracking-wider">
                  {selection.type === 'unassigned' ? 'ALLE DOKUMENTE ZUGEORDNET' : 'KEINE DOKUMENTE IN DIESEM BEREICH'}
                </p>
              </div>
            ) : (
              <div>
                {/* Column headers */}
                <div className="grid bg-[#0A0F1E] border-b border-[#374151] px-5 py-2"
                  style={{ gridTemplateColumns: '110px 1fr 80px 150px 70px 120px' }}>
                  {['REF-ID','DATEINAME','SCORE','DATUM','STATUS','AKTION'].map(h => (
                    <p key={h} className="text-[9px] font-mono font-bold text-[#6B7280] tracking-[0.14em]">{h}</p>
                  ))}
                </div>

                {docsInView.map((audit, idx) => {
                  const refId    = genRefId(audit.id, idx);
                  const rowBg    = idx % 2 === 0 ? 'bg-[#111827]' : 'bg-[#0F1729]';
                  return (
                    <div key={audit.id}
                      className={`grid items-center px-5 py-3 border-b border-[#1F2937] hover:bg-[#1F2937] transition-colors last:border-0 ${rowBg}`}
                      style={{ gridTemplateColumns: '110px 1fr 80px 150px 70px 120px' }}>

                      {/* REF-ID */}
                      <span className="text-[9px] font-mono text-[#3B82F6] tracking-wider truncate">{refId}</span>

                      {/* Filename */}
                      <span className="text-[10px] font-mono text-[#D1D5DB] truncate pr-3" title={audit.file_name}>{audit.file_name}</span>

                      {/* Risk Score */}
                      <span className={`text-xs font-mono font-bold tabular-nums ${
                        audit.risk_score >= 7 ? 'text-red-500' : audit.risk_score >= 4 ? 'text-amber-500' : 'text-emerald-500'
                      }`}>
                        {audit.risk_score.toFixed(1)}<span className="text-[8px] text-[#4B5563]"> /10</span>
                      </span>

                      {/* Date */}
                      <span className="text-[9px] font-mono text-[#6B7280] tabular-nums">{fmtDate(audit.created_at)}</span>

                      {/* Status Badge */}
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 border ${riskBadgeCls(audit.risk_score)}`}>
                        {riskLabelStr(audit.risk_score)}
                      </span>

                      {/* Action */}
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => setAssignTarget(audit)}
                          className="flex items-center gap-1 px-2 py-1 text-[9px] font-mono font-bold text-[#0A0F1E] bg-[#F9FAFB] hover:bg-white transition-colors tracking-wider">
                          <MoveRight className="w-3 h-3" />
                          {selection.type === 'unassigned' ? 'EINORDNEN' : 'VERSCHIEBEN'}
                        </button>
                        {selection.type !== 'unassigned' && (
                          <button onClick={() => unassignDocument(audit.id)}
                            className="p-1 text-[#4B5563] hover:text-red-500 transition-colors">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Assign Modal */}
      {assignTarget && (
        <AssignModal
          audit={assignTarget}
          departments={departments}
          folders={folders}
          onAssign={(folderId, deptId) => {
            assignDocument(assignTarget.id, assignTarget.file_name, assignTarget.risk_score, assignTarget.risk_level, folderId, deptId);
          }}
          onClose={() => setAssignTarget(null)}
        />
      )}
    </div>
  );
}
