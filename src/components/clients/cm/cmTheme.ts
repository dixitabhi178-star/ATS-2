import {ClientAccount, ClientContact, RoleAccount} from '../../../types/ats';

export type ClientMgmtTabId =
  | 'all-clients'
  | 'add-client'
  | 'contacts'
  | 'job-orders'
  | 'submissions'
  | 'interviews'
  | 'offers'
  | 'placements'
  | 'activities'
  | 'documents'
  | 'notes'
  | 'reports';

export const CM_TOKENS = {
  page: 'min-h-full bg-[#F8F6F1] text-[#161922]',
  card: 'bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl',
  cardSubtle: 'bg-[#FDFBF7] border border-[#E6E0D4] rounded-xl',
  input:
    'w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8D0C0] rounded-lg text-[#161922] placeholder:text-[#8A8273] focus:outline-none focus:border-[#B58E3E] focus:ring-2 focus:ring-[#C4A052]/20 transition-colors',
  select:
    'w-full px-3 py-2 text-xs bg-[#FFFFFF] border border-[#D8D0C0] rounded-lg text-[#161922] focus:outline-none focus:border-[#B58E3E] focus:ring-2 focus:ring-[#C4A052]/20 transition-colors',
  label: 'block text-[11px] font-semibold text-[#4A453B] mb-1',
  btnPrimary:
    'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#161922] text-[#F8F6F1] border border-[#161922] hover:bg-[#232836] hover:border-[#C4A052] transition-colors whitespace-nowrap shrink-0 cursor-pointer',
  btnGold:
    'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#C4A052] text-[#161922] hover:bg-[#B58E3E] transition-colors whitespace-nowrap shrink-0 cursor-pointer',
  btnSecondary:
    'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#FFFFFF] text-[#161922] border border-[#D8D0C0] hover:border-[#B58E3E] hover:bg-[#FDFBF7] transition-colors whitespace-nowrap shrink-0 cursor-pointer',
  btnGhost:
    'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg text-[#4A453B] hover:bg-[#EFEAE0] hover:text-[#161922] transition-colors whitespace-nowrap shrink-0 cursor-pointer',
  th: 'py-3 px-4 text-left text-[11px] font-semibold text-[#686051] tracking-wide whitespace-nowrap border-b border-[#E6E0D4] bg-[#F4F0E7]',
  td: 'py-3 px-4 text-xs text-[#161922] border-b border-[#EFEAE0] align-middle',
  muted: 'text-[#686051]',
  divider: 'border-[#E6E0D4]',
  goldText: 'text-[#9A762B]',
};

export const CLIENT_TYPES = [
  'Direct Client',
  'Implementation Partner',
  'Vendor',
  'MSP',
  'Staffing Agency',
  'Other',
] as const;

export const CLIENT_STATUSES = [
  'Active',
  'Inactive',
  'On Hold',
  'Blacklisted',
] as const;

export const COMPANY_SIZES = [
  '1–50',
  '51–200',
  '201–500',
  '501–1000',
  '1000+',
] as const;

export const CLIENT_SOURCES = [
  'LinkedIn',
  'Website',
  'Referral',
  'Email',
  'Cold Calling',
  'Other',
] as const;

export const CLIENT_PRIORITIES = ['High', 'Medium', 'Low'] as const;

export const RELATIONSHIP_TYPES = ['New', 'Existing', 'Strategic'] as const;

export const AGREEMENT_STATUSES = ['Pending', 'Signed', 'Expired'] as const;

export const HIRING_TYPES = ['Contract', 'Permanent', 'Contract-to-Hire'] as const;

export const INDUSTRIES = [
  'IT & Software',
  'Financial Services',
  'Healthcare',
  'Manufacturing',
  'Telecom',
  'Retail & E-Commerce',
  'Consulting',
  'Energy & Utilities',
  'Logistics',
  'Education',
  'Government',
  'Other',
] as const;

export const CONTACT_TYPES = [
  'Hiring Manager',
  'HR Manager',
  'Talent Acquisition',
  'Recruiter',
  'Technical Manager',
  'Procurement',
  'Finance',
  'Other',
] as const;

export const CONTACT_ROLES = [
  'Primary POC',
  'Secondary POC',
  'Decision Maker',
  'Interview Coordinator',
  'Billing Contact',
] as const;

export const CLIENT_SUBMISSION_STATUSES = [
  'Draft',
  'Pending Internal Approval',
  'Approved',
  'Submitted to Client',
  'Client Review',
  'Shortlisted',
  'Rejected',
  'Interview Scheduled',
  'Selected',
  'Offered',
  'Placed',
] as const;

export const CLIENT_ACTIVITY_TYPES = [
  'Email',
  'Phone Call',
  'Meeting',
  'LinkedIn Message',
  'Client Visit',
  'Job Discussion',
  'Candidate Discussion',
  'Contract Discussion',
  'Follow-up',
] as const;

export const CLIENT_DOCUMENT_CATEGORIES = [
  'MSA',
  'NDA',
  'SOW',
  'Service Agreement',
  'Purchase Order',
  'Rate Card',
  'Client Requirements',
  'Other Documents',
] as const;

export const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'CAD', 'AUD'] as const;
export const PAYMENT_TERMS_LIST = ['Net 15', 'Net 30', 'Net 45', 'Net 60', 'Net 90', 'Due on Receipt'] as const;

export const SALES_MANAGERS = [
  'Sales Manager',
  'Elena Vance',
  'Sophia Martinez',
  'Marcus Chen',
] as const;

export const SALES_TEAM_LEADS = [
  'Sales Team Lead',
  'David Miller',
  'Ananya Verma',
  'Daniel Foster',
] as const;

export const SALES_EXECUTIVES = [
  'Sales Executive',
  'Rohan Sharma',
  'Alex Rivera',
  'Maya Patel',
] as const;

export const RECRUITMENT_MANAGERS = [
  'Recruitment Manager',
  'Vikram Rao',
  'Priya Menon',
] as const;

export const RECRUITMENT_TEAM_LEADS = [
  'Team Lead',
  'Rahul Sharma',
  'Neha Kapoor',
] as const;

export const RECRUITERS_LIST = [
  'Recruiter',
  'Priya Singh',
  'Rajesh Kumar',
  'Aarav Patel',
] as const;

export interface ClientPermissions {
  roleLabel: string;
  canViewAll: boolean;
  canCreateClient: boolean;
  canEditClient: boolean;
  canDeleteClient: boolean;
  canAssignSales: boolean;
  canManageContacts: boolean;
  canCreateJobs: boolean;
  canSeeBillRate: boolean;
  canExport: boolean;
  canBulkAction: boolean;
  isRecruiter: boolean;
}

export function getClientPermissions(user: RoleAccount | null): ClientPermissions {
  const id = (user?.id || '').toLowerCase();
  const role = (user?.role || '').toLowerCase();

  if (id === 'super-admin' || id === 'admin' || role.includes('admin')) {
    return {
      roleLabel: user?.role || 'Admin',
      canViewAll: true,
      canCreateClient: true,
      canEditClient: true,
      canDeleteClient: true,
      canAssignSales: true,
      canManageContacts: true,
      canCreateJobs: true,
      canSeeBillRate: true,
      canExport: true,
      canBulkAction: true,
      isRecruiter: false,
    };
  }
  if (id === 'sales-manager' || role.includes('sales manager')) {
    return {
      roleLabel: user?.role || 'Sales Manager',
      canViewAll: true,
      canCreateClient: true,
      canEditClient: true,
      canDeleteClient: false,
      canAssignSales: true,
      canManageContacts: true,
      canCreateJobs: true,
      canSeeBillRate: true,
      canExport: true,
      canBulkAction: true,
      isRecruiter: false,
    };
  }
  if (id === 'sales-team-lead' || role.includes('sales team lead')) {
    return {
      roleLabel: user?.role || 'Sales Team Lead',
      canViewAll: true,
      canCreateClient: true,
      canEditClient: true,
      canDeleteClient: false,
      canAssignSales: true,
      canManageContacts: true,
      canCreateJobs: true,
      canSeeBillRate: true,
      canExport: true,
      canBulkAction: true,
      isRecruiter: false,
    };
  }
  if (user?.department === 'Sales' || role.includes('sales')) {
    return {
      roleLabel: user?.role || 'Sales Executive',
      canViewAll: true,
      canCreateClient: true,
      canEditClient: true,
      canDeleteClient: false,
      canAssignSales: false,
      canManageContacts: true,
      canCreateJobs: true,
      canSeeBillRate: true,
      canExport: true,
      canBulkAction: false,
      isRecruiter: false,
    };
  }
  if (id === 'rec-manager' || role.includes('recruitment manager') || id === 'team-lead') {
    return {
      roleLabel: user?.role || 'Recruitment Manager',
      canViewAll: true,
      canCreateClient: false,
      canEditClient: false,
      canDeleteClient: false,
      canAssignSales: false,
      canManageContacts: false,
      canCreateJobs: true,
      canSeeBillRate: true,
      canExport: true,
      canBulkAction: false,
      isRecruiter: false,
    };
  }
  return {
    roleLabel: user?.role || 'Recruiter',
    canViewAll: false,
    canCreateClient: false,
    canEditClient: false,
    canDeleteClient: false,
    canAssignSales: false,
    canManageContacts: false,
    canCreateJobs: false,
    canSeeBillRate: false,
    canExport: false,
    canBulkAction: false,
    isRecruiter: true,
  };
}

export function statusColorClass(status?: string): string {
  const s = (status || '').toLowerCase();
  if (['active', 'signed', 'placed', 'approved', 'completed', 'offered', 'selected', 'shortlisted'].includes(s)) {
    return 'text-[#166534] font-semibold';
  }
  if (['pending', 'on hold', 'onboarding', 'in review', 'client review', 'scheduled', 'pending internal approval', 'submitted to client', 'interview scheduled', 'open'].includes(s)) {
    return 'text-[#9A6700] font-semibold';
  }
  if (['inactive', 'blacklisted', 'rejected', 'expired', 'closed', 'overdue', 'archived'].includes(s)) {
    return 'text-[#991B1B] font-semibold';
  }
  return 'text-[#4A453B] font-medium';
}

export function generateNextClientCode(clients: ClientAccount[]): string {
  let maxNum = 0;
  for (const c of clients) {
    const match = (c.clientCode || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum && n < 99999) maxNum = n;
    }
  }
  return `CL-${String(maxNum + 1).padStart(4, '0')}`;
}

export function generateNextContactCode(contacts: ClientContact[]): string {
  let maxNum = 0;
  for (const ct of contacts) {
    const match = (ct.contactCode || '').match(/(\d+)$/);
    if (match) {
      const n = Number(match[1]);
      if (n > maxNum && n < 99999) maxNum = n;
    }
  }
  return `CNT-${String(maxNum + 1).padStart(4, '0')}`;
}

export function generateNextCode(prefix: string, count: number): string {
  return `${prefix}-${String(count + 1).padStart(4, '0')}`;
}

export function isContractExpiringSoon(endDate?: string, days = 30): boolean {
  if (!endDate) return false;
  const target = new Date(endDate);
  if (Number.isNaN(target.getTime())) return false;
  const now = new Date();
  const diffDays = (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= days;
}

export function clientMatchesContact(client: ClientAccount, ct: ClientContact): boolean {
  if (ct.clientId && ct.clientId === client.id) return true;
  if (ct.clientCode && client.clientCode && ct.clientCode.toLowerCase() === client.clientCode.toLowerCase()) {
    return true;
  }
  const cName = client.companyName.trim().toLowerCase();
  const ctName = (ct.company || '').trim().toLowerCase();
  return Boolean(cName && ctName && (ctName === cName || ctName.includes(cName) || cName.includes(ctName)));
}

export function exportRowsToExcel(filename: string, rows: Record<string, string | number | undefined>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number | undefined) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const html = `<html><head><meta charset="utf-8" /></head><body><table border="1"><thead><tr>${headers
    .map((h) => `<th>${esc(h)}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${headers.map((h) => `<td>${esc(r[h])}</td>`).join('')}</tr>`)
    .join('')}</tbody></table></body></html>`;
  const blob = new Blob([html], {type: 'application/vnd.ms-excel;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xls') ? filename : `${filename}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function formatDateTimeNow(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}
