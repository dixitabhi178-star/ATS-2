import {ManagedUser} from '../types/ats';

export type TeamDirectoryFilter = 'all-active' | 'recruitment' | 'sales' | 'all';

const FILTER_STORAGE_KEY = 'ats_employee_directory_filter_v1';

export function getEmployeeDepartmentGroup(
  user: Pick<ManagedUser, 'department' | 'departmentName'>
): 'Recruitment' | 'Sales' {
  const deptName = (user.departmentName || '').toLowerCase();
  if (deptName.includes('sales')) return 'Sales';
  if (deptName.includes('recruit')) return 'Recruitment';
  return user.department === 'Sales' ? 'Sales' : 'Recruitment';
}

export function isActiveTeamMember(user: Pick<ManagedUser, 'status'>): boolean {
  return user.status === 'Active';
}

export interface TeamMemberStats {
  recruitmentMembers: ManagedUser[];
  salesMembers: ManagedUser[];
  allActiveMembers: ManagedUser[];
  inactiveMembers: ManagedUser[];
  recruitmentCount: number;
  salesCount: number;
  totalCount: number;
}

export function computeTeamMemberStats(users: ManagedUser[]): TeamMemberStats {
  const recruitmentMembers: ManagedUser[] = [];
  const salesMembers: ManagedUser[] = [];
  const inactiveMembers: ManagedUser[] = [];

  for (const user of users) {
    if (!isActiveTeamMember(user)) {
      inactiveMembers.push(user);
      continue;
    }
    if (getEmployeeDepartmentGroup(user) === 'Sales') {
      salesMembers.push(user);
    } else {
      recruitmentMembers.push(user);
    }
  }

  return {
    recruitmentMembers,
    salesMembers,
    allActiveMembers: [...recruitmentMembers, ...salesMembers],
    inactiveMembers,
    recruitmentCount: recruitmentMembers.length,
    salesCount: salesMembers.length,
    totalCount: recruitmentMembers.length + salesMembers.length,
  };
}

export function generateUniqueEmployeeCode(
  users: ManagedUser[],
  department: 'Recruitment' | 'Sales'
): string {
  const prefix = department === 'Sales' ? 'SLS' : 'REC';
  const existing = new Set(
    users.map((u) => (u.employeeCode || '').trim().toUpperCase())
  );
  let num = users.length + 1;
  let candidate = `${prefix}-${String(num).padStart(4, '0')}`;
  while (existing.has(candidate)) {
    num += 1;
    candidate = `${prefix}-${String(num).padStart(4, '0')}`;
  }
  return candidate;
}

export function setPendingTeamDirectoryFilter(filter: TeamDirectoryFilter): void {
  try {
    sessionStorage.setItem(FILTER_STORAGE_KEY, filter);
  } catch {
    // ignore storage errors
  }
}

export function consumePendingTeamDirectoryFilter(): TeamDirectoryFilter | null {
  try {
    const val = sessionStorage.getItem(FILTER_STORAGE_KEY) as TeamDirectoryFilter | null;
    if (val) {
      sessionStorage.removeItem(FILTER_STORAGE_KEY);
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}
