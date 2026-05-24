import { createContext, useContext, useState, useEffect, useCallback } from 'react';

/* ─── Types ──────────────────────────────────────────────────── */
export type WorkflowStatus =
  | 'EINGEGANGEN'
  | 'ZUGEWIESEN'
  | 'IN_PRUEFUNG'
  | 'ESKALIERT'
  | 'GENEHMIGT'
  | 'ABGELEHNT'
  | 'ARCHIVIERT';

export type Priority = 'critical' | 'high' | 'medium' | 'low';

export interface Comment {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  mentions: string[];
}

export interface Annotation {
  id: string;
  text: string;
  passage: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  author: string;
  createdAt: string;
  lawRef?: string;
}

export interface Approval {
  id: string;
  approver: string;
  decision: 'approved' | 'rejected';
  note: string;
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  action: string;
  oldValue?: string;
  newValue?: string;
  author: string;
  createdAt: string;
}

export interface WorkflowMeta {
  uid: string;
  eingangId: string;
  status: WorkflowStatus;
  priority: Priority;
  deadline: string;
  assignee: string;
  slaHours: number;
  createdAt: string;
  comments: Comment[];
  annotations: Annotation[];
  approvals: Approval[];
  history: HistoryEntry[];
  isFavorite: boolean;
  tags: string[];
  department?: string;
  folder?: string;
  isAcknowledged?: boolean;
}

export interface Notification {
  id: string;
  type: 'sla_breach' | 'escalation' | 'assignment' | 'approval' | 'comment';
  message: string;
  docId: string;
  docName: string;
  createdAt: string;
  read: boolean;
}

const SLA_HOURS: Record<Priority, number> = {
  critical: 4,
  high: 24,
  medium: 72,
  low: 168,
};

function genEingangId() {
  const year = new Date().getFullYear();
  const rnd = Math.floor(Math.random() * 90000) + 10000;
  return `REF-${year}-${rnd}`;
}

function defaultDeadline(priority: Priority): string {
  const d = new Date();
  d.setHours(d.getHours() + SLA_HOURS[priority]);
  return d.toISOString();
}

/* ─── Context ────────────────────────────────────────────────── */
interface WorkflowContextValue {
  docs: Record<string, WorkflowMeta>;
  notifications: Notification[];
  selectedUIDs: Set<string>;
  searchQuery: string;
  searchFilter: { status: WorkflowStatus | 'ALL'; priority: Priority | 'ALL'; dateFrom: string; dateTo: string };

  registerDoc:     (uid: string, filename: string, priority?: Priority) => WorkflowMeta;
  setStatus:       (uid: string, status: WorkflowStatus, author?: string) => void;
  setPriority:     (uid: string, priority: Priority) => void;
  setDeadline:     (uid: string, deadline: string) => void;
  setAssignee:     (uid: string, assignee: string) => void;
  addComment:      (uid: string, text: string, author: string) => void;
  deleteComment:   (uid: string, commentId: string) => void;
  addAnnotation:   (uid: string, annotation: Omit<Annotation, 'id' | 'createdAt'>) => void;
  addApproval:     (uid: string, approval: Omit<Approval, 'id' | 'createdAt'>) => void;
  toggleFavorite:  (uid: string) => void;
  addTag:          (uid: string, tag: string) => void;
  removeTag:       (uid: string, tag: string) => void;
  bulkSetStatus:   (uids: string[], status: WorkflowStatus) => void;
  bulkSetAssignee: (uids: string[], assignee: string) => void;
  toggleSelect:    (uid: string) => void;
  selectAll:       (uids: string[]) => void;
  clearSelection:  () => void;
  markNotifRead:   (id: string) => void;
  markAllNotifsRead: () => void;
  setSearchQuery:  (q: string) => void;
  setSearchFilter: (f: Partial<WorkflowContextValue['searchFilter']>) => void;
  getSLAStatus:    (uid: string) => { hoursLeft: number; isBreached: boolean; pct: number };
  getKPIs:         () => { open: number; overdue: number; approvalRate: number; slaCompliance: number };
}

const WorkflowCtx = createContext<WorkflowContextValue>({} as WorkflowContextValue);

function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function save(key: string, val: unknown) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

export function WorkflowProvider({ children }: { children: React.ReactNode }) {
  const [docs, setDocs]     = useState<Record<string, WorkflowMeta>>(() => load('ciq_workflow_docs', {}));
  const [notifs, setNotifs] = useState<Notification[]>(() => load('ciq_workflow_notifs', []));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilterState] = useState<WorkflowContextValue['searchFilter']>({
    status: 'ALL', priority: 'ALL', dateFrom: '', dateTo: '',
  });

  useEffect(() => save('ciq_workflow_docs', docs), [docs]);
  useEffect(() => save('ciq_workflow_notifs', notifs), [notifs]);

  const addNotif = useCallback((n: Omit<Notification, 'id' | 'createdAt' | 'read'>) => {
    const notif: Notification = { ...n, id: `n_${Date.now()}`, createdAt: new Date().toISOString(), read: false };
    setNotifs(prev => [notif, ...prev].slice(0, 50));
  }, []);

  const registerDoc = useCallback((uid: string, filename: string, priority: Priority = 'medium'): WorkflowMeta => {
    let meta = docs[uid];
    if (meta) return meta;
    meta = {
      uid,
      eingangId: genEingangId(),
      status: 'EINGEGANGEN',
      priority,
      deadline: defaultDeadline(priority),
      assignee: '',
      slaHours: SLA_HOURS[priority],
      createdAt: new Date().toISOString(),
      comments: [],
      annotations: [],
      approvals: [],
      history: [{ id: `h_${Date.now()}`, action: 'Dokument eingegangen', author: 'System', createdAt: new Date().toISOString() }],
      isFavorite: false,
      tags: [],
    };
    setDocs(prev => ({ ...prev, [uid]: meta }));
    addNotif({ type: 'assignment', message: `Neues Dokument eingegangen: ${filename}`, docId: uid, docName: filename });
    return meta;
  }, [docs, addNotif]);

  const updateDoc = useCallback((uid: string, updater: (prev: WorkflowMeta) => WorkflowMeta) => {
    setDocs(prev => {
      const existing = prev[uid];
      if (!existing) return prev;
      return { ...prev, [uid]: updater(existing) };
    });
  }, []);

  const addHistory = (uid: string, action: string, oldVal?: string, newVal?: string, author = 'Admin') => {
    updateDoc(uid, d => ({
      ...d,
      history: [{ id: `h_${Date.now()}`, action, oldValue: oldVal, newValue: newVal, author, createdAt: new Date().toISOString() }, ...d.history],
    }));
  };

  const setStatus = useCallback((uid: string, status: WorkflowStatus, author = 'Admin') => {
    updateDoc(uid, d => {
      const old = d.status;
      return { ...d, status };
    });
    addHistory(uid, 'Status geändert', docs[uid]?.status, status, author);
    if (status === 'ESKALIERT') {
      addNotif({ type: 'escalation', message: `Eskalation: ${docs[uid]?.eingangId}`, docId: uid, docName: docs[uid]?.eingangId ?? uid });
    }
  }, [updateDoc, docs, addNotif]);

  const setPriority = useCallback((uid: string, priority: Priority) => {
    updateDoc(uid, d => ({ ...d, priority, slaHours: SLA_HOURS[priority] }));
    addHistory(uid, 'Priorität geändert', docs[uid]?.priority, priority);
  }, [updateDoc, docs]);

  const setDeadline = useCallback((uid: string, deadline: string) => {
    updateDoc(uid, d => ({ ...d, deadline }));
    addHistory(uid, 'Frist geändert', docs[uid]?.deadline?.slice(0, 10), deadline.slice(0, 10));
  }, [updateDoc, docs]);

  const setAssignee = useCallback((uid: string, assignee: string) => {
    updateDoc(uid, d => ({ ...d, assignee, status: assignee ? 'ZUGEWIESEN' : d.status }));
    addHistory(uid, 'Bearbeiter zugewiesen', docs[uid]?.assignee, assignee);
    if (assignee) {
      addNotif({ type: 'assignment', message: `${docs[uid]?.eingangId} wurde ${assignee} zugewiesen`, docId: uid, docName: docs[uid]?.eingangId ?? uid });
    }
  }, [updateDoc, docs, addNotif]);

  const addComment = useCallback((uid: string, text: string, author: string) => {
    const mentions = (text.match(/@(\w+)/g) ?? []).map(m => m.slice(1));
    const comment: Comment = { id: `c_${Date.now()}`, text, author, createdAt: new Date().toISOString(), mentions };
    updateDoc(uid, d => ({ ...d, comments: [...d.comments, comment] }));
    if (mentions.length > 0) {
      addNotif({ type: 'comment', message: `@${mentions[0]} wurde in einem Kommentar erwähnt`, docId: uid, docName: docs[uid]?.eingangId ?? uid });
    }
  }, [updateDoc, docs, addNotif]);

  const deleteComment = useCallback((uid: string, commentId: string) => {
    updateDoc(uid, d => ({ ...d, comments: d.comments.filter(c => c.id !== commentId) }));
  }, [updateDoc]);

  const addAnnotation = useCallback((uid: string, ann: Omit<Annotation, 'id' | 'createdAt'>) => {
    const annotation: Annotation = { ...ann, id: `a_${Date.now()}`, createdAt: new Date().toISOString() };
    updateDoc(uid, d => ({ ...d, annotations: [...d.annotations, annotation] }));
  }, [updateDoc]);

  const addApproval = useCallback((uid: string, appr: Omit<Approval, 'id' | 'createdAt'>) => {
    const approval: Approval = { ...appr, id: `ap_${Date.now()}`, createdAt: new Date().toISOString() };
    updateDoc(uid, d => {
      const newApprovals = [...d.approvals, approval];
      const approvedCount = newApprovals.filter(a => a.decision === 'approved').length;
      const rejectedCount = newApprovals.filter(a => a.decision === 'rejected').length;
      let status = d.status;
      if (rejectedCount > 0) status = 'ABGELEHNT';
      else if (approvedCount >= 2) status = 'GENEHMIGT';
      return { ...d, approvals: newApprovals, status };
    });
    addHistory(uid, `Freigabe: ${appr.decision}`, undefined, appr.approver);
    addNotif({ type: 'approval', message: `${appr.approver}: ${appr.decision === 'approved' ? 'Genehmigt' : 'Abgelehnt'}`, docId: uid, docName: docs[uid]?.eingangId ?? uid });
  }, [updateDoc, docs, addNotif]);

  const toggleFavorite = useCallback((uid: string) => {
    updateDoc(uid, d => ({ ...d, isFavorite: !d.isFavorite }));
  }, [updateDoc]);

  const addTag = useCallback((uid: string, tag: string) => {
    updateDoc(uid, d => ({ ...d, tags: [...new Set([...d.tags, tag.trim()])] }));
  }, [updateDoc]);

  const removeTag = useCallback((uid: string, tag: string) => {
    updateDoc(uid, d => ({ ...d, tags: d.tags.filter(t => t !== tag) }));
  }, [updateDoc]);

  const bulkSetStatus = useCallback((uids: string[], status: WorkflowStatus) => {
    uids.forEach(uid => setStatus(uid, status));
    setSelected(new Set());
  }, [setStatus]);

  const bulkSetAssignee = useCallback((uids: string[], assignee: string) => {
    uids.forEach(uid => setAssignee(uid, assignee));
    setSelected(new Set());
  }, [setAssignee]);

  const toggleSelect = useCallback((uid: string) => {
    setSelected(prev => {
      const n = new Set(prev);
      n.has(uid) ? n.delete(uid) : n.add(uid);
      return n;
    });
  }, []);

  const selectAll = useCallback((uids: string[]) => {
    setSelected(new Set(uids));
  }, []);

  const clearSelection = useCallback(() => setSelected(new Set()), []);

  const markNotifRead = useCallback((id: string) => {
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllNotifsRead = useCallback(() => {
    setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const setSearchFilter = useCallback((f: Partial<WorkflowContextValue['searchFilter']>) => {
    setSearchFilterState(prev => ({ ...prev, ...f }));
  }, []);

  const getSLAStatus = useCallback((uid: string) => {
    const meta = docs[uid];
    if (!meta) return { hoursLeft: 0, isBreached: false, pct: 0 };
    const now = Date.now();
    const deadline = new Date(meta.deadline).getTime();
    const created = new Date(meta.createdAt).getTime();
    const total = deadline - created;
    const elapsed = now - created;
    const hoursLeft = Math.round((deadline - now) / 3_600_000);
    const isBreached = now > deadline;
    const pct = Math.min(100, (elapsed / total) * 100);
    return { hoursLeft, isBreached, pct };
  }, [docs]);

  const getKPIs = useCallback(() => {
    const all = Object.values(docs);
    const open = all.filter(d => !['GENEHMIGT', 'ABGELEHNT', 'ARCHIVIERT'].includes(d.status)).length;
    const overdue = all.filter(d => {
      const { isBreached } = getSLAStatus(d.uid);
      return isBreached && !['GENEHMIGT', 'ABGELEHNT', 'ARCHIVIERT'].includes(d.status);
    }).length;
    const closed = all.filter(d => ['GENEHMIGT', 'ABGELEHNT'].includes(d.status));
    const approved = closed.filter(d => d.status === 'GENEHMIGT').length;
    const approvalRate = closed.length > 0 ? Math.round((approved / closed.length) * 100) : 100;
    const withDeadline = all.filter(d => !['ARCHIVIERT'].includes(d.status));
    const onTime = withDeadline.filter(d => !getSLAStatus(d.uid).isBreached).length;
    const slaCompliance = withDeadline.length > 0 ? Math.round((onTime / withDeadline.length) * 100) : 100;
    return { open, overdue, approvalRate, slaCompliance };
  }, [docs, getSLAStatus]);

  return (
    <WorkflowCtx.Provider value={{
      docs, notifications: notifs,
      selectedUIDs: selected,
      searchQuery, searchFilter,
      registerDoc, setStatus, setPriority, setDeadline, setAssignee,
      addComment, deleteComment, addAnnotation, addApproval,
      toggleFavorite, addTag, removeTag,
      bulkSetStatus, bulkSetAssignee,
      toggleSelect, selectAll, clearSelection,
      markNotifRead, markAllNotifsRead,
      setSearchQuery, setSearchFilter,
      getSLAStatus, getKPIs,
    }}>
      {children}
    </WorkflowCtx.Provider>
  );
}

export function useWorkflow() { return useContext(WorkflowCtx); }
