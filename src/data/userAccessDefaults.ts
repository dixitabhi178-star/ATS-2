import {
  UamAccessHistoryEntry,
  UamActionFlag,
  UamActionPermissions,
  UamDepartmentKey,
  UamUserPermissionProfile,
  UserAccessRequest,
} from '../types/userAccess';

export const UAM_DEPARTMENTS: UamDepartmentKey[] = [
  'Administration',
  'Recruitment',
  'Sales',
  'Finance',
  'IT',
  'HR',
  'Reports',
];

export const UAM_ROLE_BY_DEPT: Record<string, string[]> = {
  Administration: ['Super Admin', 'Admin'],
  Recruitment: ['Recruitment Manager', 'Recruitment Team Lead', 'Recruiter'],
  Sales: ['Sales Manager', 'Sales Team Lead', 'Sales Executive'],
  IT: ['IT Admin', 'IT Support'],
};

export const UAM_RECRUITMENT_MODULES: string[] = [
  'Dashboard',
  'My Jobs',
  'My Team',
  'Client Management – POC',
  'Candidates',
  'Resume Search',
  'Search by Dice',
  'Search by My Internal DB',
  'Resume Parser',
  'Candidate Pipeline',
  'Submissions',
  'Interview Management',
  'Offered Candidates',
  'Rejected Candidates',
  'Placements Management',
  'Reports',
];

export const UAM_SALES_MODULES: string[] = [
  'Dashboard',
  'My Sales Team',
  'Lead Management',
  'Lead Pipeline',
  'Prospect Management',
  'Client Management',
  'Client POC Management',
  'All Submissions',
  'Interviews',
  'Offer Management',
  'All Placements',
  'Proposal Management',
  'Quotation Management',
  'Deal Management',
  'Contract Management',
  'Sales Reports',
];

export const UAM_ACTION_FLAGS: {key: UamActionFlag; label: string; desc: string}[] = [
  {key: 'view', label: 'View', desc: 'View records'},
  {key: 'create', label: 'Create', desc: 'Create new records'},
  {key: 'edit', label: 'Edit', desc: 'Modify records'},
  {key: 'delete', label: 'Delete', desc: 'Delete records'},
  {key: 'assign', label: 'Assign', desc: 'Assign jobs, candidates or leads'},
  {key: 'approve', label: 'Approve', desc: 'Approve requests and submissions'},
  {key: 'download', label: 'Download', desc: 'Download resumes and documents'},
  {key: 'export', label: 'Export', desc: 'Export records and reports'},
  {key: 'manage', label: 'Manage', desc: 'Manage module settings'},
];

export const UAM_RBAC_OVERVIEW: {role: string; access: string}[] = [
  {role: 'Super Admin', access: 'Full authorized system access'},
  {role: 'Admin', access: 'Manage employee accounts and permissions within delegated scope'},
  {role: 'Recruitment Manager', access: 'Recruitment department users and team access'},
  {role: 'Recruitment Team Lead', access: 'Assigned recruitment team access'},
  {role: 'Recruiter', access: 'Own account and assigned records'},
  {role: 'Sales Manager', access: 'Sales department users and team access'},
  {role: 'Sales Team Lead', access: 'Assigned sales team access'},
  {role: 'Sales Executive', access: 'Own account and assigned records'},
];

export const UAM_SECURITY_RULES: string[] = [
  'Every employee must have a unique User ID.',
  'One employee account must not be shared by multiple employees.',
  'Users must only access authorized departments and records.',
  'Admin must be able to immediately disable employee login access.',
  'Employee termination must trigger account deactivation and session revocation.',
  'Role changes must be recorded in audit logs.',
  'Privileged access must require additional approval.',
  'Users must not be able to grant permissions to themselves.',
  'Permission changes must take effect immediately or within a defined short propagation window.',
  'All sensitive user access changes must be logged.',
];

export const makeActionSet = (overrides?: Partial<UamActionPermissions>): UamActionPermissions => ({
  view: true,
  create: false,
  edit: false,
  delete: false,
  assign: false,
  approve: false,
  download: false,
  export: false,
  manage: false,
  ...(overrides || {}),
});

export function buildDefaultUamProfile(
  userId: string,
  email: string,
  role: string,
  department: string
): UamUserPermissionProfile {
  const r = role.toLowerCase();
  const isPrivileged = r.includes('admin');
  const isManager = r.includes('manager');
  const isLead = r.includes('lead');
  const isSales = department.toLowerCase().includes('sales') || r.includes('sales');
  const isRec = !isSales && (department.toLowerCase().includes('recruit') || r.includes('recruit'));

  const departmentAccess: Record<UamDepartmentKey, boolean> = {
    Administration: isPrivileged,
    Recruitment: isPrivileged || isRec,
    Sales: isPrivileged || isSales,
    Finance: isPrivileged,
    IT: isPrivileged || r.includes('it '),
    HR: isPrivileged,
    Reports: isPrivileged || isManager || isLead,
  };

  const moduleAccess: Record<string, boolean> = {};
  UAM_RECRUITMENT_MODULES.forEach((m) => {
    moduleAccess[`rec:${m}`] = isPrivileged || isRec;
  });
  UAM_SALES_MODULES.forEach((m) => {
    moduleAccess[`sales:${m}`] = isPrivileged || isSales;
  });

  const baseActions = makeActionSet({
    view: true,
    create: isPrivileged || isManager || isLead || r.includes('recruiter') || r.includes('executive'),
    edit: isPrivileged || isManager || isLead || r.includes('recruiter') || r.includes('executive'),
    delete: isPrivileged,
    assign: isPrivileged || isManager || isLead,
    approve: isPrivileged || isManager || isLead,
    download: isPrivileged || isManager || isLead || r.includes('recruiter'),
    export: isPrivileged || isManager,
    manage: isPrivileged || isManager,
  });

  const pagePermissions: Record<string, UamActionPermissions> = {};
  UAM_RECRUITMENT_MODULES.forEach((m) => {
    pagePermissions[`rec:${m}`] =
      !isPrivileged && !isManager && m === 'My Jobs'
        ? makeActionSet({view: true, edit: true})
        : {...baseActions};
  });
  UAM_SALES_MODULES.forEach((m) => {
    pagePermissions[`sales:${m}`] = {...baseActions};
  });

  return {
    userId,
    username: email.split('@')[0] || userId,
    loginEnabled: true,
    restrictByIp: isPrivileged,
    restrictUntrustedDevices: isPrivileged || isManager,
    departmentAccess,
    moduleAccess,
    pagePermissions,
  };
}

export const SEED_ACCESS_REQUESTS: UserAccessRequest[] = [
  {
    id: 'uar-001',
    employeeId: 'REC001',
    employeeName: 'Rahul Sharma',
    email: 'rahul.sharma@sages-demo.com',
    currentRole: 'Recruiter',
    requestedModule: 'Reports',
    requestedPermission: 'Export',
    reason: 'Need weekly submission conversion report exports for client sync.',
    requiredUntil: '2027-03-31',
    managerRemarks: 'Recommended by Recruitment Team Lead.',
    status: 'Pending Admin',
    requestedAt: '2026-12-21 02:15 PM',
    reviewedBy: 'Team Lead',
  },
  {
    id: 'uar-002',
    employeeId: 'REC002',
    employeeName: 'Priya Singh',
    email: 'priya.singh@sages-demo.com',
    currentRole: 'Recruiter',
    requestedModule: 'Client Management – POC',
    requestedPermission: 'Edit',
    reason: 'Covering client scheduling updates during team lead PTO.',
    requiredUntil: '2027-01-15',
    managerRemarks: '',
    status: 'Pending Manager',
    requestedAt: '2026-12-22 09:10 AM',
  },
  {
    id: 'uar-003',
    employeeId: 'REC003',
    employeeName: 'Amit Patel',
    email: 'amit.patel@sages-demo.com',
    currentRole: 'Recruiter',
    requestedModule: 'Search by Dice',
    requestedPermission: 'Download',
    reason: 'Sourcing senior cloud architects for Q1 hiring push.',
    requiredUntil: '2027-06-30',
    managerRemarks: 'Approved for Q1 sourcing.',
    status: 'Approved',
    requestedAt: '2026-12-18 11:00 AM',
    reviewedBy: 'Recruitment Manager',
    decidedBy: 'Admin',
    decidedAt: '2026-12-18 04:20 PM',
  },
];

export const SEED_ACCESS_HISTORY: UamAccessHistoryEntry[] = [
  {
    id: 'uah-001',
    userId: 'REC001',
    employeeName: 'Rahul Sharma',
    action: 'Role Assignment',
    previousAccess: 'Junior Recruiter',
    newAccess: 'Recruiter',
    changedBy: 'Admin',
    approvedBy: 'Super Admin',
    timestamp: '2026-12-10 10:15 AM',
    ipAddress: '192.168.10.14',
    remarks: 'Completed onboarding probation period.',
  },
  {
    id: 'uah-002',
    userId: 'REC003',
    employeeName: 'Amit Patel',
    action: 'Module Permission',
    previousAccess: 'Search by Dice: View',
    newAccess: 'Search by Dice: View, Download',
    changedBy: 'Admin',
    approvedBy: 'Recruitment Manager',
    timestamp: '2026-12-18 04:20 PM',
    ipAddress: '192.168.10.14',
    remarks: 'Approved via Access Request UAR-003.',
  },
  {
    id: 'uah-003',
    userId: 'REC004',
    employeeName: 'Neha Verma',
    action: 'Login Control',
    previousAccess: 'MFA: Disabled',
    newAccess: 'MFA: Enabled',
    changedBy: 'Admin',
    approvedBy: 'Admin',
    timestamp: '2026-12-20 01:45 PM',
    ipAddress: '192.168.10.14',
    remarks: 'Routine MFA enforcement rollout.',
  },
];
