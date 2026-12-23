import {
  AnySectionId,
  ClientAccount,
  JobRequirement,
  ManagedUser,
  RoleAccount,
} from '../types/ats';
import {
  filterRecruitmentJobs,
  RecruitmentAccessScope,
  resolveRecruitmentAccessScope,
} from './recruitmentAccessControl';
import {
  filterSalesClients,
  resolveSalesAccessScope,
  SalesAccessScope,
} from './salesAccessControl';

export interface LoginAccessProfile {
  userId: string;
  departmentId: 'DEPT-ADM' | 'DEPT-REC' | 'DEPT-SAL';
  department: 'Admin' | 'Recruitment' | 'Sales';
  userRole: string;
  reportingManager: string;
  assignedTeamLead: string;
  teamId: string;
  ownershipScope: 'global' | 'department' | 'team' | 'self' | 'none';
  assignedJobIds: string[];
  assignedClientIds: string[];
  canAccessRecruitment: boolean;
  canAccessSales: boolean;
  isAdmin: boolean;
  recruitmentScope: RecruitmentAccessScope;
  salesScope: SalesAccessScope;
}

const SALES_ONLY_SECTION_PREFIXES = [
  'sales-',
  'cm-',
];

const SALES_ONLY_SECTIONS = new Set<string>([
  'clients',
  'client-management',
  'contact-management',
  'lead-management',
  'sales-pipeline',
  'revenue-payments',
  'proposals-agreements',
  'meetings-activities',
  'adm-clients',
  'adm-sales',
  'adm-leads',
]);

const RECRUITMENT_ONLY_SECTION_PREFIXES = [
  'rm-',
  'tl-',
  'recruiter-',
];

const RECRUITMENT_ONLY_SECTIONS = new Set<string>([
  'resume-search',
  'job-board-search',
  'shortlisted-candidates',
  'download-history',
  'search-history',
  'my-candidates',
  'resume-parser',
  'candidate-pipeline',
  'my-submissions',
  'rejected-candidates',
  'my-performance',
]);

export function resolveLoginAccessProfile(
  user: RoleAccount | null,
  managedUsers: ManagedUser[],
  requirements: JobRequirement[] = [],
  clients: ClientAccount[] = []
): LoginAccessProfile {
  const recruitmentScope = resolveRecruitmentAccessScope(user, managedUsers);
  const salesScope = resolveSalesAccessScope(user, managedUsers);

  const isAdmin = recruitmentScope.tier === 'admin' || salesScope.tier === 'admin';
  const department: LoginAccessProfile['department'] = isAdmin
    ? 'Admin'
    : salesScope.canViewSales
    ? 'Sales'
    : 'Recruitment';

  const activeScope = department === 'Sales' ? salesScope : recruitmentScope;
  const assignedJobIds = recruitmentScope.canViewRecruitment
    ? filterRecruitmentJobs(requirements, recruitmentScope).map((j) => j.id)
    : [];
  const assignedClientIds = salesScope.canViewSales
    ? filterSalesClients(clients, user, managedUsers).map((c) => c.id)
    : [];

  return {
    userId: activeScope.userId,
    departmentId: isAdmin ? 'DEPT-ADM' : department === 'Sales' ? 'DEPT-SAL' : 'DEPT-REC',
    department,
    userRole: activeScope.userRole,
    reportingManager: activeScope.reportingManager,
    assignedTeamLead: activeScope.assignedTeamLead,
    teamId: activeScope.teamId,
    ownershipScope: isAdmin ? 'global' : activeScope.ownershipScope,
    assignedJobIds,
    assignedClientIds,
    canAccessRecruitment: isAdmin || recruitmentScope.canViewRecruitment,
    canAccessSales: isAdmin || salesScope.canViewSales,
    isAdmin,
    recruitmentScope,
    salesScope,
  };
}

export function isSectionAllowedForDepartment(
  sectionId: AnySectionId | string,
  profile: LoginAccessProfile
): boolean {
  if (profile.isAdmin) return true;

  const isSalesOnly =
    SALES_ONLY_SECTIONS.has(sectionId) ||
    SALES_ONLY_SECTION_PREFIXES.some((p) => sectionId.startsWith(p));

  const isRecOnly =
    RECRUITMENT_ONLY_SECTIONS.has(sectionId) ||
    RECRUITMENT_ONLY_SECTION_PREFIXES.some((p) => sectionId.startsWith(p));

  // Recruitment users cannot access Sales-only sections
  if (profile.department === 'Recruitment' && isSalesOnly) {
    return false;
  }

  // Sales users cannot access Recruitment-only sections or Admin global pages
  if (
    profile.department === 'Sales' &&
    (isRecOnly || sectionId.startsWith('adm-') || sectionId.startsWith('sa-'))
  ) {
    return false;
  }

  // Recruitment users cannot access Admin/Super Admin global pages
  if (
    profile.department === 'Recruitment' &&
    (sectionId.startsWith('adm-') || sectionId.startsWith('sa-'))
  ) {
    return false;
  }

  return true;
}
