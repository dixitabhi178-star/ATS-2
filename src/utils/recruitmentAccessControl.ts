import {
  Candidate,
  FollowUpRecord,
  InterviewRecord,
  JobRequirement,
  ManagedUser,
  OfferRecord,
  PlacementRecord,
  RoleAccount,
  SubmissionRecord,
  TaskRecord,
} from '../types/ats';

export type RecruitmentRoleTier =
  | 'admin'
  | 'recruitment-manager'
  | 'recruitment-team-lead'
  | 'recruiter'
  | 'sales-denied';

export interface RecruitmentAccessScope {
  userId: string;
  userName: string;
  userRole: string;
  departmentId: 'DEPT-ADM' | 'DEPT-REC' | 'DEPT-SAL';
  tier: RecruitmentRoleTier;
  reportingManager: string;
  assignedTeamLead: string;
  teamId: string;
  ownershipScope: 'global' | 'department' | 'team' | 'self' | 'none';
  authorizedUserIds: Set<string>;
  authorizedUserNames: Set<string>;
  canViewRecruitment: boolean;
  canViewSales: boolean;
  canAssignJobs: boolean;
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

export function resolveRecruitmentRoleTier(
  user: RoleAccount | null,
  managedUsers: ManagedUser[] = []
): RecruitmentRoleTier {
  if (!user) return 'sales-denied';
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

  if (effectiveDept === 'Sales' || (!effectiveDept && effectiveRole.includes('sales'))) {
    return 'sales-denied';
  }

  if (
    id === 'rec-manager' ||
    id === 'recruitment-manager' ||
    effectiveRole.includes('recruitment manager') ||
    (effectiveRole.includes('manager') && effectiveDept === 'Recruitment')
  ) {
    return 'recruitment-manager';
  }
  if (
    id === 'team-lead' ||
    effectiveRole.includes('team lead') ||
    effectiveRole.includes('lead – recruitment') ||
    effectiveRole.includes('lead - recruitment')
  ) {
    return 'recruitment-team-lead';
  }
  if (
    effectiveDept === 'Recruitment' ||
    effectiveRole.includes('recruiter') ||
    id === 'recruiter'
  ) {
    return 'recruiter';
  }
  return 'sales-denied';
}

export function resolveRecruitmentAccessScope(
  user: RoleAccount | null,
  managedUsers: ManagedUser[]
): RecruitmentAccessScope {
  const tier = resolveRecruitmentRoleTier(user, managedUsers);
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

  if (tier === 'sales-denied') {
    return {
      userId,
      userName: resolvedName,
      userRole: liveRecord?.designation || user?.role || 'Sales',
      departmentId: 'DEPT-SAL',
      tier,
      reportingManager,
      assignedTeamLead,
      teamId: `TEAM-SAL-${makeTeamSlug(assignedTeamLead || resolvedName)}`,
      ownershipScope: 'none',
      authorizedUserIds,
      authorizedUserNames,
      canViewRecruitment: false,
      canViewSales: true,
      canAssignJobs: false,
      canReassignJobs: false,
      canViewTeamPerformance: false,
      isGenericDemoLead: false,
      isGenericDemoManager: false,
    };
  }

  if (tier === 'admin') {
    managedUsers.forEach((u) => {
      if (u.department === 'Recruitment') {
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
      canViewRecruitment: true,
      canViewSales: true,
      canAssignJobs: true,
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
    norm(user?.id) === 'rec-manager' || norm(user?.email) === 'rec.manager@sages-demo.com';
  const isGenericDemoLead =
    norm(user?.id) === 'team-lead' || norm(user?.email) === 'team.lead@sages-demo.com';

  if (tier === 'recruitment-manager') {
    const recMembers = managedUsers.filter(
      (u) =>
        u.department === 'Recruitment' &&
        (isGenericDemoManager ||
          norm(u.reportingManager) === norm(resolvedName) ||
          norm(u.name) === norm(resolvedName) ||
          managedUsers.some(
            (tl) =>
              tl.department === 'Recruitment' &&
              norm(tl.reportingManager) === norm(resolvedName) &&
              norm(u.teamLead) === norm(tl.name)
          ))
    );
    recMembers.forEach((u) => {
      authorizedUserIds.add(u.id);
      if (u.employeeCode) authorizedUserIds.add(u.employeeCode);
      authorizedUserNames.add(norm(u.name));
    });
    return {
      userId,
      userName: resolvedName,
      userRole: liveRecord?.designation || user?.role || 'Recruitment Manager',
      departmentId: 'DEPT-REC',
      tier,
      reportingManager: reportingManager || 'Admin',
      assignedTeamLead: 'All Recruitment Teams',
      teamId: `TEAM-REC-MGR-${makeTeamSlug(resolvedName)}`,
      ownershipScope: 'department',
      authorizedUserIds,
      authorizedUserNames,
      canViewRecruitment: true,
      canViewSales: false,
      canAssignJobs: true,
      canReassignJobs: true,
      canViewTeamPerformance: true,
      isGenericDemoLead: false,
      isGenericDemoManager,
    };
  }

  if (tier === 'recruitment-team-lead') {
    const teamMembers = managedUsers.filter(
      (u) =>
        u.department === 'Recruitment' &&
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
      userRole: liveRecord?.designation || user?.role || 'Team Lead – Recruitment',
      departmentId: 'DEPT-REC',
      tier,
      reportingManager: reportingManager || 'Rahul Sharma',
      assignedTeamLead: resolvedName,
      teamId: `TEAM-REC-${makeTeamSlug(resolvedName)}`,
      ownershipScope: 'team',
      authorizedUserIds,
      authorizedUserNames,
      canViewRecruitment: true,
      canViewSales: false,
      canAssignJobs: true,
      canReassignJobs: true,
      canViewTeamPerformance: true,
      isGenericDemoLead,
      isGenericDemoManager: false,
    };
  }

  // Recruiter (IC): strictly own assigned records
  return {
    userId,
    userName: resolvedName,
    userRole: liveRecord?.designation || user?.role || 'Technical Recruiter',
    departmentId: 'DEPT-REC',
    tier: 'recruiter',
    reportingManager: reportingManager || 'Rahul Sharma',
    assignedTeamLead: assignedTeamLead || 'Amit Verma',
    teamId: `TEAM-REC-${makeTeamSlug(assignedTeamLead || 'UNASSIGNED')}`,
    ownershipScope: 'self',
    authorizedUserIds,
    authorizedUserNames,
    canViewRecruitment: true,
    canViewSales: false,
    canAssignJobs: false,
    canReassignJobs: false,
    canViewTeamPerformance: false,
    isGenericDemoLead: false,
    isGenericDemoManager: false,
  };
}

function matchesAnyAuthorizedUser(
  rawValue: string | undefined,
  scope: RecruitmentAccessScope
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

export function canAccessRecruitmentJob(
  job: JobRequirement,
  scope: RecruitmentAccessScope
): boolean {
  if (!scope.canViewRecruitment) return false;
  if (scope.tier === 'admin') return true;
  if (scope.tier === 'recruitment-manager') {
    if (scope.isGenericDemoManager) return true;
    return (
      matchesAnyAuthorizedUser(job.assignedTeamLead, scope) ||
      matchesAnyAuthorizedUser(job.assignedRecruiter, scope) ||
      (job.assignedRecruiters || []).some((r) => matchesAnyAuthorizedUser(r, scope)) ||
      (job.assignedRecruiterId ? scope.authorizedUserIds.has(job.assignedRecruiterId) : false) ||
      // Open/unassigned jobs synced to recruitment stay visible to manager for assignment
      (job.syncedToRecruitment && (!job.assignedRecruiter || norm(job.assignedRecruiter) === 'unassigned'))
    );
  }
  if (scope.tier === 'recruitment-team-lead') {
    if (scope.isGenericDemoLead) {
      return (
        Boolean(job.assignedTeamLead) ||
        Boolean(job.assignedRecruiter) ||
        (job.assignedRecruiters || []).length > 0 ||
        job.syncedToRecruitment
      );
    }
    return (
      matchesAnyAuthorizedUser(job.assignedTeamLead, scope) ||
      matchesAnyAuthorizedUser(job.assignedRecruiter, scope) ||
      (job.assignedRecruiters || []).some((r) => matchesAnyAuthorizedUser(r, scope)) ||
      (job.assignedRecruiterId ? scope.authorizedUserIds.has(job.assignedRecruiterId) : false)
    );
  }
  // Recruiter: strictly own assigned jobs
  const isGenericRecruiter = norm(scope.userRole) === 'recruiter' && norm(scope.userName) === 'recruiter';
  if (
    isGenericRecruiter &&
    norm(job.assignedRecruiter) === 'recruiter'
  ) {
    return true;
  }
  return (
    matchesAnyAuthorizedUser(job.assignedRecruiter, scope) ||
    (job.assignedRecruiters || []).some((r) => matchesAnyAuthorizedUser(r, scope)) ||
    (job.assignedRecruiterId ? scope.authorizedUserIds.has(job.assignedRecruiterId) : false)
  );
}

export function filterRecruitmentJobs(
  jobs: JobRequirement[],
  scope: RecruitmentAccessScope
): JobRequirement[] {
  if (!scope.canViewRecruitment) return [];
  if (scope.tier === 'admin') return jobs;
  return jobs.filter((j) => canAccessRecruitmentJob(j, scope));
}

export function filterRecruitmentCandidates(
  candidates: Candidate[],
  scope: RecruitmentAccessScope,
  authorizedJobs: JobRequirement[] = []
): Candidate[] {
  if (!scope.canViewRecruitment) return [];
  if (scope.tier === 'admin') return candidates;
  if (scope.tier === 'recruitment-manager' && scope.isGenericDemoManager) return candidates;
  if (scope.tier === 'recruitment-team-lead' && scope.isGenericDemoLead) return candidates;
  const jobIds = new Set(authorizedJobs.map((j) => j.id));
  return candidates.filter(
    (c) =>
      matchesAnyAuthorizedUser(c.ownerRecruiter, scope) ||
      (c.assignedReqId ? jobIds.has(c.assignedReqId) : false)
  );
}

export function filterRecruitmentSubmissions(
  submissions: SubmissionRecord[],
  scope: RecruitmentAccessScope,
  authorizedJobs: JobRequirement[] = []
): SubmissionRecord[] {
  if (!scope.canViewRecruitment) return [];
  if (scope.tier === 'admin') return submissions;
  if (scope.tier === 'recruitment-manager' && scope.isGenericDemoManager) return submissions;
  if (scope.tier === 'recruitment-team-lead' && scope.isGenericDemoLead) return submissions;
  const jobIds = new Set(authorizedJobs.map((j) => j.id));
  const jobCodes = new Set(authorizedJobs.map((j) => norm(j.code)));
  return submissions.filter(
    (s) =>
      matchesAnyAuthorizedUser(s.recruiter, scope) ||
      (scope.tier !== 'recruiter' && (jobIds.has(s.reqId) || jobCodes.has(norm(s.reqCode))))
  );
}

export function filterRecruitmentInterviews(
  interviews: InterviewRecord[],
  scope: RecruitmentAccessScope,
  authorizedSubmissions: SubmissionRecord[] = []
): InterviewRecord[] {
  if (!scope.canViewRecruitment) return [];
  if (scope.tier === 'admin') return interviews;
  if (scope.tier === 'recruitment-manager' && scope.isGenericDemoManager) return interviews;
  if (scope.tier === 'recruitment-team-lead' && scope.isGenericDemoLead) return interviews;
  const subCandIds = new Set(authorizedSubmissions.map((s) => s.candidateId));
  return interviews.filter(
    (i) =>
      matchesAnyAuthorizedUser(i.recruiterName, scope) ||
      matchesAnyAuthorizedUser(i.assignedEmployee, scope) ||
      subCandIds.has(i.candidateId)
  );
}

export function filterRecruitmentOffers(
  offers: OfferRecord[],
  scope: RecruitmentAccessScope,
  authorizedSubmissions: SubmissionRecord[] = []
): OfferRecord[] {
  if (!scope.canViewRecruitment) return [];
  if (scope.tier === 'admin') return offers;
  if (scope.tier === 'recruitment-manager' && scope.isGenericDemoManager) return offers;
  if (scope.tier === 'recruitment-team-lead' && scope.isGenericDemoLead) return offers;
  const subCandIds = new Set(authorizedSubmissions.map((s) => s.candidateId));
  return offers.filter((o) => subCandIds.has(o.candidateId));
}

export function filterRecruitmentPlacements(
  placements: PlacementRecord[],
  scope: RecruitmentAccessScope,
  authorizedSubmissions: SubmissionRecord[] = []
): PlacementRecord[] {
  if (!scope.canViewRecruitment) return [];
  if (scope.tier === 'admin') return placements;
  if (scope.tier === 'recruitment-manager' && scope.isGenericDemoManager) return placements;
  if (scope.tier === 'recruitment-team-lead' && scope.isGenericDemoLead) return placements;
  const subCandIds = new Set(authorizedSubmissions.map((s) => s.candidateId));
  return placements.filter(
    (p) => matchesAnyAuthorizedUser(p.recruiter, scope) || subCandIds.has(p.candidateId)
  );
}

export function filterRecruitmentTasks(
  tasks: TaskRecord[],
  scope: RecruitmentAccessScope
): TaskRecord[] {
  if (!scope.canViewRecruitment) return [];
  if (scope.tier === 'admin') return tasks;
  const nonClient = tasks.filter((t) => t.category !== 'Client');
  if (scope.tier === 'recruitment-manager' && scope.isGenericDemoManager) return nonClient;
  if (scope.tier === 'recruitment-team-lead' && scope.isGenericDemoLead) return nonClient;
  return nonClient.filter((t) => matchesAnyAuthorizedUser(t.owner, scope));
}

export function filterRecruitmentFollowUps(
  followUps: FollowUpRecord[],
  scope: RecruitmentAccessScope
): FollowUpRecord[] {
  if (!scope.canViewRecruitment) return [];
  const recOnly = followUps.filter((f) => f.scope === 'Recruitment');
  if (scope.tier === 'admin') return recOnly;
  if (scope.tier === 'recruitment-manager' && scope.isGenericDemoManager) return recOnly;
  if (scope.tier === 'recruitment-team-lead' && scope.isGenericDemoLead) return recOnly;
  return recOnly.filter(
    (f) => matchesAnyAuthorizedUser(f.assignedTo, scope) || matchesAnyAuthorizedUser(f.person, scope)
  );
}
