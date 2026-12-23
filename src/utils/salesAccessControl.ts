import {
  ClientAccount,
  ClientContact,
  FollowUpRecord,
  InterviewRecord,
  InvoiceRecord,
  JobRequirement,
  ManagedUser,
  OfferRecord,
  PlacementRecord,
  ProposalAgreement,
  RoleAccount,
  SalesDeal,
  SalesLead,
  SalesMeeting,
  SubmissionRecord,
  TaskRecord,
} from '../types/ats';
import {
  canViewClient,
  contactBelongsToAuthorizedClients,
  recordMatchesAuthorizedClients,
} from './clientAccessControl';

export type SalesRoleTier =
  | 'admin'
  | 'sales-manager'
  | 'sales-team-lead'
  | 'sales-exec'
  | 'recruitment-denied';

export interface SalesAccessScope {
  userId: string;
  userName: string;
  userRole: string;
  departmentId: 'DEPT-ADM' | 'DEPT-SAL' | 'DEPT-REC';
  tier: SalesRoleTier;
  reportingManager: string;
  assignedTeamLead: string;
  teamId: string;
  ownershipScope: 'global' | 'department' | 'team' | 'self' | 'none';
  authorizedUserIds: Set<string>;
  authorizedUserNames: Set<string>;
  canViewSales: boolean;
  canViewRecruitment: boolean;
  canReassignClients: boolean;
  canReassignJobs: boolean;
  canViewTeamPerformance: boolean;
  isGenericDemoLead: boolean;
  isGenericDemoManager: boolean;
}

const norm = (val?: string) => (val || '').trim().toLowerCase();

function makeTeamSlug(name?: string): string {
  const clean = (name || 'default')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-');
  return clean || 'DEFAULT';
}

export function resolveSalesRoleTier(
  user: RoleAccount | null,
  managedUsers: ManagedUser[] = []
): SalesRoleTier {
  if (!user) return 'recruitment-denied';
  const id = norm(user.id);
  const role = norm(user.role);
  const email = norm(user.email);

  if (id === 'super-admin' || id === 'admin' || role.includes('admin')) {
    return 'admin';
  }

  // Respect live department transfer from managedUsers if record exists
  const liveRecord = managedUsers.find(
    (u) => (email && norm(u.email) === email) || (user.name && norm(u.name) === norm(user.name))
  );
  const effectiveDept = liveRecord?.department || user.department;
  const effectiveRole = norm(liveRecord?.designation || liveRecord?.role || user.role);

  if (effectiveDept === 'Recruitment' || (!effectiveDept && effectiveRole.includes('recruiter'))) {
    return 'recruitment-denied';
  }

  if (
    id === 'sales-manager' ||
    effectiveRole.includes('sales manager') ||
    (effectiveRole.includes('manager') && effectiveDept === 'Sales')
  ) {
    return 'sales-manager';
  }
  if (
    id === 'sales-team-lead' ||
    effectiveRole.includes('sales team lead') ||
    (effectiveRole.includes('team lead') && effectiveDept === 'Sales')
  ) {
    return 'sales-team-lead';
  }
  if (effectiveDept === 'Sales' || effectiveRole.includes('sales')) {
    return 'sales-exec';
  }
  return 'recruitment-denied';
}

export function resolveSalesAccessScope(
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): SalesAccessScope {
  const tier = resolveSalesRoleTier(user, managedUsers);
  const email = norm(user?.email);
  const userName = user?.name || '';
  const liveRecord = user
    ? managedUsers.find(
        (u) => (email && norm(u.email) === email) || (userName && norm(u.name) === norm(userName))
      )
    : undefined;

  const userId = liveRecord?.id || user?.id || 'anonymous';
  const resolvedName = liveRecord?.name || userName || 'Guest';
  const reportingManager = liveRecord?.reportingManager || '';
  const assignedTeamLead = liveRecord?.teamLead || '';

  const authorizedUserIds = new Set<string>();
  const authorizedUserNames = new Set<string>();

  if (tier === 'recruitment-denied') {
    return {
      userId,
      userName: resolvedName,
      userRole: liveRecord?.designation || user?.role || 'Recruitment',
      departmentId: 'DEPT-REC',
      tier,
      reportingManager,
      assignedTeamLead,
      teamId: `TEAM-REC-${makeTeamSlug(assignedTeamLead || resolvedName)}`,
      ownershipScope: 'none',
      authorizedUserIds,
      authorizedUserNames,
      canViewSales: false,
      canViewRecruitment: true,
      canReassignClients: false,
      canReassignJobs: false,
      canViewTeamPerformance: false,
      isGenericDemoLead: false,
      isGenericDemoManager: false,
    };
  }

  if (tier === 'admin') {
    managedUsers.forEach((u) => {
      if (u.department === 'Sales') {
        authorizedUserIds.add(u.id);
        if (u.employeeCode) authorizedUserIds.add(u.employeeCode);
        authorizedUserNames.add(norm(u.name));
      }
    });
    return {
      userId,
      userName: resolvedName,
      userRole: user?.role || 'Admin',
      departmentId: 'DEPT-ADM',
      tier,
      reportingManager: 'Executive',
      assignedTeamLead: 'All Teams',
      teamId: 'TEAM-ALL',
      ownershipScope: 'global',
      authorizedUserIds,
      authorizedUserNames,
      canViewSales: true,
      canViewRecruitment: true,
      canReassignClients: true,
      canReassignJobs: true,
      canViewTeamPerformance: true,
      isGenericDemoLead: false,
      isGenericDemoManager: false,
    };
  }

  authorizedUserIds.add(userId);
  if (user?.id) authorizedUserIds.add(user.id);
  if (liveRecord?.employeeCode) authorizedUserIds.add(liveRecord.employeeCode);
  if (resolvedName) authorizedUserNames.add(norm(resolvedName));

  const isGenericDemoManager =
    norm(user?.id) === 'sales-manager' || norm(user?.email) === 'sales.manager@sages-demo.com';
  const isGenericDemoLead =
    norm(user?.id) === 'sales-team-lead' || norm(user?.email) === 'sales.lead@sages-demo.com';

  if (tier === 'sales-manager') {
    const salesMembers = managedUsers.filter(
      (u) =>
        u.department === 'Sales' &&
        (isGenericDemoManager ||
          norm(u.reportingManager) === norm(resolvedName) ||
          norm(u.name) === norm(resolvedName) ||
          managedUsers.some(
            (tl) =>
              tl.department === 'Sales' &&
              norm(tl.reportingManager) === norm(resolvedName) &&
              norm(u.teamLead) === norm(tl.name)
          ))
    );
    salesMembers.forEach((u) => {
      authorizedUserIds.add(u.id);
      if (u.employeeCode) authorizedUserIds.add(u.employeeCode);
      authorizedUserNames.add(norm(u.name));
    });
    return {
      userId,
      userName: resolvedName,
      userRole: liveRecord?.designation || user?.role || 'Sales Manager',
      departmentId: 'DEPT-SAL',
      tier,
      reportingManager: reportingManager || 'Admin',
      assignedTeamLead: 'All Sales Teams',
      teamId: `TEAM-SAL-MGR-${makeTeamSlug(resolvedName)}`,
      ownershipScope: 'department',
      authorizedUserIds,
      authorizedUserNames,
      canViewSales: true,
      canViewRecruitment: false,
      canReassignClients: true,
      canReassignJobs: true,
      canViewTeamPerformance: true,
      isGenericDemoLead: false,
      isGenericDemoManager,
    };
  }

  if (tier === 'sales-team-lead') {
    const teamMembers = managedUsers.filter(
      (u) =>
        u.department === 'Sales' &&
        (isGenericDemoLead ||
          norm(u.teamLead) === norm(resolvedName) ||
          norm(u.reportingManager) === norm(resolvedName) ||
          norm(u.name) === norm(resolvedName))
    );
    teamMembers.forEach((u) => {
      authorizedUserIds.add(u.id);
      if (u.employeeCode) authorizedUserIds.add(u.employeeCode);
      authorizedUserNames.add(norm(u.name));
    });
    return {
      userId,
      userName: resolvedName,
      userRole: liveRecord?.designation || user?.role || 'Sales Team Lead',
      departmentId: 'DEPT-SAL',
      tier,
      reportingManager: reportingManager || 'Aditya Kapoor',
      assignedTeamLead: resolvedName,
      teamId: `TEAM-SAL-${makeTeamSlug(resolvedName)}`,
      ownershipScope: 'team',
      authorizedUserIds,
      authorizedUserNames,
      canViewSales: true,
      canViewRecruitment: false,
      canReassignClients: true,
      canReassignJobs: true,
      canViewTeamPerformance: true,
      isGenericDemoLead,
      isGenericDemoManager: false,
    };
  }

  // Sales Executive (IC): strictly own records
  return {
    userId,
    userName: resolvedName,
    userRole: liveRecord?.designation || user?.role || 'Sales Executive',
    departmentId: 'DEPT-SAL',
    tier: 'sales-exec',
    reportingManager: reportingManager || 'Aditya Kapoor',
    assignedTeamLead: assignedTeamLead || 'Riya Malhotra',
    teamId: `TEAM-SAL-${makeTeamSlug(assignedTeamLead || 'UNASSIGNED')}`,
    ownershipScope: 'self',
    authorizedUserIds,
    authorizedUserNames,
    canViewSales: true,
    canViewRecruitment: false,
    canReassignClients: false,
    canReassignJobs: false,
    canViewTeamPerformance: false,
    isGenericDemoLead: false,
    isGenericDemoManager: false,
  };
}

function matchesAnyAuthorizedUser(
  rawValue: string | undefined,
  scope: SalesAccessScope
): boolean {
  const v = norm(rawValue);
  if (!v) return false;
  if (scope.authorizedUserNames.has(v) || scope.authorizedUserIds.has(rawValue || '')) {
    return true;
  }
  for (const name of scope.authorizedUserNames) {
    if (name && v.includes(name)) return true;
  }
  return false;
}

export function filterSalesClients(
  clients: ClientAccount[],
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): ClientAccount[] {
  return clients.filter((c) => canViewClient(c, user, managedUsers));
}

export function filterSalesContacts(
  contacts: ClientContact[],
  authorizedClients: ClientAccount[],
  scope: SalesAccessScope
): ClientContact[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return contacts;
  return contacts.filter(
    (ct) =>
      contactBelongsToAuthorizedClients(ct, authorizedClients) ||
      matchesAnyAuthorizedUser(ct.owner, scope) ||
      matchesAnyAuthorizedUser(ct.assignedSalesExecutive, scope)
  );
}

export function filterSalesJobs(
  jobs: JobRequirement[],
  authorizedClients: ClientAccount[],
  scope: SalesAccessScope
): JobRequirement[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return jobs;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return jobs;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return jobs;
  return jobs.filter(
    (j) =>
      recordMatchesAuthorizedClients(j.client, authorizedClients) ||
      matchesAnyAuthorizedUser(j.accountManager, scope)
  );
}

export function filterSalesSubmissions(
  submissions: SubmissionRecord[],
  authorizedClients: ClientAccount[],
  authorizedJobs: JobRequirement[],
  scope: SalesAccessScope
): SubmissionRecord[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return submissions;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return submissions;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return submissions;
  const jobIds = new Set(authorizedJobs.map((j) => j.id));
  const jobCodes = new Set(authorizedJobs.map((j) => norm(j.code)));
  return submissions.filter(
    (s) =>
      recordMatchesAuthorizedClients(s.client, authorizedClients) ||
      matchesAnyAuthorizedUser(s.submittedBySales, scope) ||
      jobIds.has(s.reqId) ||
      jobCodes.has(norm(s.reqCode))
  );
}

export function filterSalesInterviews(
  interviews: InterviewRecord[],
  authorizedClients: ClientAccount[],
  authorizedSubmissions: SubmissionRecord[],
  scope: SalesAccessScope
): InterviewRecord[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return interviews;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return interviews;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return interviews;
  const subCandIds = new Set(authorizedSubmissions.map((s) => s.candidateId));
  return interviews.filter(
    (i) =>
      recordMatchesAuthorizedClients(i.client, authorizedClients) ||
      subCandIds.has(i.candidateId)
  );
}

export function filterSalesOffers(
  offers: OfferRecord[],
  authorizedClients: ClientAccount[],
  authorizedSubmissions: SubmissionRecord[],
  scope: SalesAccessScope
): OfferRecord[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return offers;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return offers;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return offers;
  const subCandIds = new Set(authorizedSubmissions.map((s) => s.candidateId));
  return offers.filter(
    (o) =>
      recordMatchesAuthorizedClients(o.client, authorizedClients) ||
      subCandIds.has(o.candidateId)
  );
}

export function filterSalesPlacements(
  placements: PlacementRecord[],
  authorizedClients: ClientAccount[],
  authorizedSubmissions: SubmissionRecord[],
  scope: SalesAccessScope
): PlacementRecord[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return placements;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return placements;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return placements;
  const subCandIds = new Set(authorizedSubmissions.map((s) => s.candidateId));
  return placements.filter(
    (p) =>
      matchesAnyAuthorizedUser(p.salesRep, scope) ||
      recordMatchesAuthorizedClients(p.client, authorizedClients) ||
      subCandIds.has(p.candidateId)
  );
}

export function filterSalesFollowUps(
  followUps: FollowUpRecord[],
  authorizedClients: ClientAccount[],
  scope: SalesAccessScope
): FollowUpRecord[] {
  if (!scope.canViewSales) return [];
  const salesOnly = followUps.filter((f) => f.scope === 'Sales');
  if (scope.tier === 'admin') return salesOnly;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return salesOnly;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return salesOnly;
  return salesOnly.filter(
    (f) =>
      matchesAnyAuthorizedUser(f.assignedTo, scope) ||
      matchesAnyAuthorizedUser(f.person, scope) ||
      recordMatchesAuthorizedClients(f.companyOrReq, authorizedClients)
  );
}

export function filterSalesTasks(
  tasks: TaskRecord[],
  scope: SalesAccessScope
): TaskRecord[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return tasks;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return tasks;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return tasks;
  return tasks.filter((t) => matchesAnyAuthorizedUser(t.owner, scope));
}

export function filterSalesLeads(
  leads: SalesLead[],
  scope: SalesAccessScope
): SalesLead[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return leads;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return leads;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return leads;
  return leads.filter((l) => matchesAnyAuthorizedUser(l.owner, scope));
}

export function filterSalesDeals(
  deals: SalesDeal[],
  authorizedClients: ClientAccount[],
  scope: SalesAccessScope
): SalesDeal[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return deals;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return deals;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return deals;
  return deals.filter(
    (d) =>
      matchesAnyAuthorizedUser(d.owner, scope) ||
      recordMatchesAuthorizedClients(d.company, authorizedClients)
  );
}

export function filterSalesProposals(
  proposals: ProposalAgreement[],
  authorizedClients: ClientAccount[],
  scope: SalesAccessScope
): ProposalAgreement[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return proposals;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return proposals;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return proposals;
  return proposals.filter(
    (p) =>
      matchesAnyAuthorizedUser(p.owner, scope) ||
      recordMatchesAuthorizedClients(p.company, authorizedClients)
  );
}

export function filterSalesInvoices(
  invoices: InvoiceRecord[],
  authorizedClients: ClientAccount[],
  scope: SalesAccessScope
): InvoiceRecord[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return invoices;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return invoices;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return invoices;
  return invoices.filter((i) => recordMatchesAuthorizedClients(i.client, authorizedClients));
}

export function filterSalesMeetings(
  meetings: SalesMeeting[],
  authorizedClients: ClientAccount[],
  scope: SalesAccessScope
): SalesMeeting[] {
  if (!scope.canViewSales) return [];
  if (scope.tier === 'admin') return meetings;
  if (scope.tier === 'sales-manager' && scope.isGenericDemoManager) return meetings;
  if (scope.tier === 'sales-team-lead' && scope.isGenericDemoLead) return meetings;
  return meetings.filter(
    (m) =>
      matchesAnyAuthorizedUser(m.owner, scope) ||
      recordMatchesAuthorizedClients(m.company, authorizedClients)
  );
}
