export type ComplianceStatus = 'compliant' | 'non-compliant' | 'in-review' | 'pending';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type AuditStatus = 'scheduled' | 'in-progress' | 'completed' | 'overdue';
export type PolicyStatus = 'active' | 'draft' | 'expired' | 'archived';

export interface Policy {
  id: string;
  title: string;
  description: string;
  category: string;
  status: PolicyStatus;
  owner: string;
  effectiveDate: string;
  expiryDate: string;
  version: string;
  riskLevel: RiskLevel;
}

export interface Audit {
  id: string;
  title: string;
  description: string;
  auditor: string;
  department: string;
  scheduledDate: string;
  completedDate?: string;
  status: AuditStatus;
  findings: number;
  score?: number;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  policyId?: string;
  auditId?: string;
  assignedTo: string;
  riskLevel: RiskLevel;
  status: ComplianceStatus;
  dueDate: string;
  createdDate: string;
  resolvedDate?: string;
}

export interface Regulation {
  id: string;
  name: string;
  description: string;
  authority: string;
  jurisdiction: string;
  effectiveDate: string;
  nextReviewDate: string;
  complianceRate: number;
  status: ComplianceStatus;
}

export interface DashboardStats {
  totalPolicies: number;
  activePolicies: number;
  totalAudits: number;
  completedAudits: number;
  openIssues: number;
  criticalIssues: number;
  overallComplianceRate: number;
  regulationsTracked: number;
}
