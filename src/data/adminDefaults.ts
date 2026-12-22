import {
  DepartmentRecord,
  DesignationPermissions,
  DesignationRecord,
} from '../types/ats';

const perms = (overrides: Partial<DesignationPermissions>): DesignationPermissions => ({
  view: true,
  create: false,
  edit: false,
  delete: false,
  approve: false,
  export: false,
  assign: false,
  manage: false,
  configure: false,
  ...overrides,
});

export const DEFAULT_DEPARTMENTS: DepartmentRecord[] = [
  {id: 'dept-top', name: 'Top Management', headName: 'Super Admin', description: 'Executive leadership & platform governance', status: 'Active', createdAt: '2026-01-01'},
  {id: 'dept-hr', name: 'HR Department', headName: '', description: 'People operations, onboarding & HR policies', status: 'Active', createdAt: '2026-01-01'},
  {id: 'dept-rec', name: 'Recruitment Department', headName: 'Recruitment Manager', description: 'Talent sourcing, screening, submissions & placements', status: 'Active', createdAt: '2026-01-01'},
  {id: 'dept-sls', name: 'Sales Department', headName: 'Sales Manager', description: 'Lead generation, client accounts, deals & revenue', status: 'Active', createdAt: '2026-01-01'},
  {id: 'dept-fin', name: 'Finance Department', headName: '', description: 'Invoicing, payroll, financial approvals & revenue', status: 'Active', createdAt: '2026-01-01'},
  {id: 'dept-it', name: 'IT Department', headName: '', description: 'Security, infrastructure, systems & user support', status: 'Active', createdAt: '2026-01-01'},
  {id: 'dept-ops', name: 'Other Employees', headName: '', description: 'Cross-functional executives, associates & interns', status: 'Active', createdAt: '2026-01-01'},
];

export const REMOVED_DESIGNATION_IDS: string[] = [
  'des-super-admin', 'des-director', 'des-ceo', 'des-coo', 'des-cto', 'des-dept-head',
  'des-hr-mgr', 'des-hr-tl', 'des-hr-exec', 'des-hr-rec',
  'des-sr-rec', 'des-jr-rec',
  'des-sr-sls', 'des-jr-sls',
  'des-fin-mgr', 'des-fin-tl', 'des-acct', 'des-fin-exec',
  'des-it-mgr', 'des-sys-admin', 'des-net-admin', 'des-sec-admin', 'des-it-sup',
  'des-dept-exec', 'des-sr-exec', 'des-exec', 'des-assoc', 'des-intern',
];

export const DEFAULT_DESIGNATIONS: DesignationRecord[] = [
  // Recruitment Department
  {id: 'des-rec-mgr', name: 'Recruitment Manager', department: 'Recruitment Department', level: 7, accessSummary: 'Recruitment department management', permissions: perms({view: true, create: true, edit: true, delete: true, approve: true, export: true, assign: true, manage: true})},
  {id: 'des-rec-tl', name: 'Recruitment Team Lead', department: 'Recruitment Department', level: 6, accessSummary: 'Recruitment team management', permissions: perms({view: true, create: true, edit: true, export: true, assign: true})},
  {id: 'des-rec', name: 'Recruiter', department: 'Recruitment Department', level: 4, accessSummary: 'Assigned jobs and candidates', permissions: perms({view: true, create: true, edit: true})},
  // Sales Department
  {id: 'des-sls-mgr', name: 'Sales Manager', department: 'Sales Department', level: 7, accessSummary: 'Sales team and client management', permissions: perms({view: true, create: true, edit: true, delete: true, approve: true, export: true, assign: true, manage: true})},
  {id: 'des-sls-tl', name: 'Sales Team Lead', department: 'Sales Department', level: 6, accessSummary: 'Sales team management', permissions: perms({view: true, create: true, edit: true, export: true, assign: true})},
  {id: 'des-sls-exec', name: 'Sales Executive', department: 'Sales Department', level: 4, accessSummary: 'Assigned leads and sales activities', permissions: perms({view: true, create: true, edit: true})},
];

export const APPROVAL_WORKFLOW_MATRIX: {activity: string; authority: string}[] = [
  {activity: 'New Employee Creation', authority: 'HR Manager'},
  {activity: 'Employee Designation Change', authority: 'HR Manager / Super Admin'},
  {activity: 'Employee Role Change', authority: 'Super Admin'},
  {activity: 'Salary Modification', authority: 'HR + Finance Authority'},
  {activity: 'Employee Termination', authority: 'HR Manager / Director'},
  {activity: 'Client Contract Approval', authority: 'Director / Authorized Manager'},
  {activity: 'Financial Approval', authority: 'Finance Manager / Director'},
  {activity: 'Job Closure', authority: 'Recruitment Manager'},
  {activity: 'Placement Approval', authority: 'Recruitment Manager'},
  {activity: 'User Permission Change', authority: 'Super Admin'},
  {activity: 'IP Restriction Change', authority: 'Security Administrator / Super Admin'},
  {activity: 'System Configuration Change', authority: 'Super Admin'},
];

export const ENTERPRISE_SECURITY_CONTROLS: {feature: string; requirement: string}[] = [
  {feature: 'API Security', requirement: 'API authentication and authorization'},
  {feature: 'Database Security', requirement: 'Database access restrictions'},
  {feature: 'HTTPS', requirement: 'TLS-secured communication'},
  {feature: 'Encryption', requirement: 'Sensitive data encryption'},
  {feature: 'Backup', requirement: 'Automated encrypted backups'},
  {feature: 'Monitoring', requirement: 'Real-time security monitoring'},
  {feature: 'Vulnerability Testing', requirement: 'Regular security assessments'},
  {feature: 'Rate Limiting', requirement: 'Prevent excessive API requests'},
  {feature: 'CSRF Protection', requirement: 'Protect web application requests'},
  {feature: 'XSS Protection', requirement: 'Prevent malicious scripts'},
  {feature: 'SQL Injection Protection', requirement: 'Secure database queries'},
  {feature: 'Disaster Recovery', requirement: 'Business continuity and recovery'},
  {feature: 'Data Retention', requirement: 'Configurable retention policies'},
];

export const SYSTEM_RULES: string[] = [
  'Every employee must have a unique account.',
  'Every employee must be assigned a department, designation, role and reporting manager where applicable.',
  'Permissions must be validated at the backend.',
  'Employees cannot increase their own permissions.',
  'Super Admin accounts must use MFA.',
  'Deactivated employees must immediately lose access.',
  'Sensitive operations must be recorded in audit logs.',
  'Unauthorized users must receive an access-denied response.',
  'Designation and department changes must update applicable permissions.',
  'Critical security changes must require authorization.',
  'No employee should access another department\'s confidential information without permission.',
  'All administrative activities must be traceable.',
];
