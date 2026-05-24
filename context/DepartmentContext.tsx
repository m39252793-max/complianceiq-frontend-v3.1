import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const DEPT_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
];

let colorIdx = 0;
function nextColor() {
  const c = DEPT_COLORS[colorIdx % DEPT_COLORS.length];
  colorIdx++;
  return c;
}

export interface Department {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface Folder {
  id: string;
  name: string;
  departmentId: string | null;
  createdAt: string;
}

export interface DocAssignment {
  auditId: string;
  fileName: string;
  riskScore: number;
  riskLevel: string;
  folderId: string | null;
  departmentId: string | null;
  corrected: boolean;
  assignedAt: string;
}

interface DeptRisk { avg: number; count: number; corrected: number }

interface DeptContextValue {
  departments: Department[];
  folders: Folder[];
  assignments: DocAssignment[];
  addDepartment:    (name: string) => Department;
  renameDepartment: (id: string, name: string) => void;
  deleteDepartment: (id: string) => void;
  addFolder:        (name: string, departmentId?: string | null) => Folder;
  renameFolder:     (id: string, name: string) => void;
  deleteFolder:     (id: string) => void;
  assignDocument:   (auditId: string, fileName: string, riskScore: number, riskLevel: string, folderId: string | null, departmentId: string | null) => void;
  unassignDocument: (auditId: string) => void;
  markCorrected:    (auditId: string) => void;
  getDeptRisk:      (deptId: string) => DeptRisk;
  getCompanyRisk:   () => { avg: number; total: number; corrected: number };
}

const DeptContext = createContext<DeptContextValue>({} as DeptContextValue);

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

function save(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

export function DepartmentProvider({ children }: { children: React.ReactNode }) {
  const [departments, setDepartments] = useState<Department[]>(() => load('ciq_departments', []));
  const [folders,     setFolders]     = useState<Folder[]>(()      => load('ciq_folders', []));
  const [assignments, setAssignments] = useState<DocAssignment[]>(() => load('ciq_assignments', []));

  useEffect(() => save('ciq_departments', departments), [departments]);
  useEffect(() => save('ciq_folders', folders),         [folders]);
  useEffect(() => save('ciq_assignments', assignments), [assignments]);

  const addDepartment = useCallback((name: string): Department => {
    const dept: Department = {
      id: `d_${Date.now()}`, name: name.trim(),
      color: nextColor(), createdAt: new Date().toISOString(),
    };
    setDepartments(prev => [...prev, dept]);
    return dept;
  }, []);

  const renameDepartment = useCallback((id: string, name: string) => {
    setDepartments(prev => prev.map(d => d.id === id ? { ...d, name: name.trim() } : d));
  }, []);

  const deleteDepartment = useCallback((id: string) => {
    setDepartments(prev => prev.filter(d => d.id !== id));
    setFolders(prev => prev.filter(f => f.departmentId !== id));
    setAssignments(prev => prev.map(a => a.departmentId === id ? { ...a, departmentId: null, folderId: null } : a));
  }, []);

  const addFolder = useCallback((name: string, departmentId: string | null = null): Folder => {
    const folder: Folder = {
      id: `f_${Date.now()}`, name: name.trim(),
      departmentId, createdAt: new Date().toISOString(),
    };
    setFolders(prev => [...prev, folder]);
    return folder;
  }, []);

  const renameFolder = useCallback((id: string, name: string) => {
    setFolders(prev => prev.map(f => f.id === id ? { ...f, name: name.trim() } : f));
  }, []);

  const deleteFolder = useCallback((id: string) => {
    setFolders(prev => prev.filter(f => f.id !== id));
    setAssignments(prev => prev.map(a => a.folderId === id ? { ...a, folderId: null } : a));
  }, []);

  const assignDocument = useCallback((
    auditId: string, fileName: string, riskScore: number, riskLevel: string,
    folderId: string | null, departmentId: string | null,
  ) => {
    setAssignments(prev => {
      const filtered = prev.filter(a => a.auditId !== auditId);
      return [...filtered, {
        auditId, fileName, riskScore, riskLevel,
        folderId, departmentId, corrected: false,
        assignedAt: new Date().toISOString(),
      }];
    });
  }, []);

  const unassignDocument = useCallback((auditId: string) => {
    setAssignments(prev => prev.filter(a => a.auditId !== auditId));
  }, []);

  const markCorrected = useCallback((auditId: string) => {
    setAssignments(prev =>
      prev.map(a => a.auditId === auditId ? { ...a, corrected: true } : a)
    );
  }, []);

  const getDeptRisk = useCallback((deptId: string): DeptRisk => {
    const docs = assignments.filter(a => a.departmentId === deptId);
    if (docs.length === 0) return { avg: 0, count: 0, corrected: 0 };
    const avg = docs.reduce((s, d) => s + d.riskScore, 0) / docs.length;
    const corrected = docs.filter(d => d.corrected).length;
    return { avg: Math.round(avg * 10) / 10, count: docs.length, corrected };
  }, [assignments]);

  const getCompanyRisk = useCallback(() => {
    if (assignments.length === 0) return { avg: 0, total: 0, corrected: 0 };
    const avg = assignments.reduce((s, d) => s + d.riskScore, 0) / assignments.length;
    const corrected = assignments.filter(d => d.corrected).length;
    return { avg: Math.round(avg * 10) / 10, total: assignments.length, corrected };
  }, [assignments]);

  return (
    <DeptContext.Provider value={{
      departments, folders, assignments,
      addDepartment, renameDepartment, deleteDepartment,
      addFolder, renameFolder, deleteFolder,
      assignDocument, unassignDocument, markCorrected,
      getDeptRisk, getCompanyRisk,
    }}>
      {children}
    </DeptContext.Provider>
  );
}

export function useDepartments() { return useContext(DeptContext); }
