export type UamTabId =
  | 'dashboard'
  | 'users'
  | 'add-user'
  | 'assign-role'
  | 'dept-access'
  | 'module-perms'
  | 'page-perms'
  | 'login-access'
  | 'ip'
  | 'devices'
  | 'sessions'
  | 'requests'
  | 'approvals'
  | 'suspended'
  | 'inactive'
  | 'history'
  | 'reports';

export type UamDepartmentKey =
  | 'Administration'
  | 'Recruitment'
  | 'Sales'
  | 'Finance'
  | 'IT'
  | 'HR'
  | 'Reports';

export type UamActionFlag =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'assign'
  | 'approve'
  | 'download'
  | 'export'
  | 'manage';

export type UamActionPermissions = Record<UamActionFlag, boolean>;

export interface UamUserPermissionProfile {
  userId: string;
  username: string;
  loginEnabled: boolean;
  loginExpiryDate?: string;
  restrictByIp: boolean;
  restrictUntrustedDevices: boolean;
  departmentAccess: Record<UamDepartmentKey, boolean>;
  moduleAccess: Record<string, boolean>;
  pagePermissions: Record<string, UamActionPermissions>;
}

export interface UserAccessRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  email: string;
  currentRole: string;
  requestedModule: string;
  requestedPermission: string;
  reason: string;
  requiredUntil: string;
  managerRemarks: string;
  status: 'Pending Manager' | 'Pending Admin' | 'Approved' | 'Rejected';
  requestedAt: string;
  reviewedBy?: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface UamAccessHistoryEntry {
  id: string;
  userId: string;
  employeeName: string;
  action: string;
  previousAccess: string;
  newAccess: string;
  changedBy: string;
  approvedBy: string;
  timestamp: string;
  ipAddress: string;
  remarks: string;
}
