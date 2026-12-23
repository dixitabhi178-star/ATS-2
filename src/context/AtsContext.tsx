import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {
  ActiveSession,
  AnySectionId,
  ApprovalRequest,
  AuditLogEntry,
  BackupRecord,
  CalendarEvent,
  Candidate,
  CandidateStage,
  ClientAccount,
  ClientCommunicationRecord,
  ClientContact,
  ClientOwnershipHistoryEntry,
  ClientPocSettings,
  CustomRole,
  Department,
  DepartmentRecord,
  DesignationRecord,
  DiceAllocationType,
  DiceCreditAllocation,
  DiceCreditSettings,
  DiceCreditTransaction,
  DiceCreditUsageEntry,
  DiceUsageAction,
  DownloadHistoryEntry,
  EmailMessage,
  FollowUpRecord,
  InterviewRecord,
  InvoiceRecord,
  JobBoardKey,
  JobRequirement,
  LoginHistoryEntry,
  ManagedUser,
  ModulePermission,
  NotificationItem,
  OfferRecord,
  PlacementRecord,
  PlatformCompany,
  PlatformSettings,
  ProposalAgreement,
  RecruitmentSecurityPolicy,
  ReportExportLog,
  RoleAccount,
  SalesDeal,
  SalesLead,
  SalesMeeting,
  SearchHistoryEntry,
  SubmissionRecord,
  SubscriptionPlan,
  TaskRecord,
  TeamAttendanceRecord,
  TeamMessageRecord,
  TrainingModule,
} from '../types/ats';
import {ALL_ROLES, DEMO_MANAGED_USERS} from '../data/roles';
import {DEFAULT_DEPARTMENTS, DEFAULT_DESIGNATIONS, REMOVED_DESIGNATION_IDS} from '../data/adminDefaults';
import {
  SEED_CALENDAR,
  SEED_CANDIDATES,
  SEED_CLIENTS,
  SEED_CONTACTS,
  SEED_DEALS,
  SEED_DOWNLOAD_HISTORY,
  SEED_EMAILS,
  SEED_FOLLOWUPS,
  SEED_INTERVIEWS,
  SEED_INVOICES,
  SEED_MEETINGS,
  SEED_NOTIFICATIONS,
  SEED_OFFERS,
  SEED_PLACEMENTS,
  SEED_PROPOSALS,
  SEED_REQUIREMENTS,
  SEED_SALES_LEADS,
  SEED_SEARCH_HISTORY,
  SEED_SUBMISSIONS,
  SEED_TASKS,
  SEED_TRAINING,
} from '../data/seedData';
import {DICE_SEED_MAP, SEED_DICE_CANDIDATES} from '../data/diceCandidates';
import {
  DEFAULT_DICE_CREDIT_SETTINGS,
  SEED_DICE_ALLOCATIONS,
  SEED_DICE_TRANSACTIONS,
  SEED_DICE_USAGE_HISTORY,
} from '../data/diceCreditsDefaults';
import {
  canModifyDiceCredits,
  endOfMonthIso,
  findAllocationForCurrentUser,
  formatDisplayDate,
  getAvailableCredits,
  isAllocationExpired,
  makeCreditIdempotencyKey,
  startOfMonthIso,
} from '../utils/diceCredits';
import {
  canCreateClient,
  canDeleteClient,
  canEditClient,
  canReassignClient,
  resolveAutoOwnership,
  resolveClientRoleTier,
} from '../utils/clientAccessControl';
import {
  isSectionAllowedForDepartment,
  LoginAccessProfile,
  resolveLoginAccessProfile,
} from '../utils/accessScope';
import {
  ApiAccessLogEntry,
  SecurityAlertRecord,
  SecurityApiKeyRecord,
  SecurityDeviceRecord,
  SecurityRoleMatrixRow,
  SecuritySuiteConfig,
} from '../types/securitySuite';
import {
  DEFAULT_SECURITY_ROLE_MATRIX,
  DEFAULT_SECURITY_SUITE_CONFIG,
  SEED_API_ACCESS_LOGS,
  SEED_SECURITY_ALERTS,
  SEED_SECURITY_API_KEYS,
  SEED_SECURITY_DEVICES,
} from '../data/securitySuiteDefaults';
import {
  UamAccessHistoryEntry,
  UamActionFlag,
  UamDepartmentKey,
  UamUserPermissionProfile,
  UserAccessRequest,
} from '../types/userAccess';
import {
  buildDefaultUamProfile,
  SEED_ACCESS_HISTORY,
  SEED_ACCESS_REQUESTS,
} from '../data/userAccessDefaults';
import {
  JobAssignmentHistoryEntry,
  JobAssignmentRecord,
  JobAssignmentStatus,
} from '../types/jobAssignmentWorkflow';
import {
  ROSTER_RECRUITERS,
  ROSTER_TEAM_LEADS,
  SEED_JOB_ASSIGNMENT_HISTORY,
  SEED_JOB_ASSIGNMENTS,
} from '../data/jobAssignmentDefaults';

interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning';
}

interface PersistedState {
  currentRoleId: string | null;
  activeSection: AnySectionId;
  boardCredits: Record<JobBoardKey, number>;
  candidates: Candidate[];
  requirements: JobRequirement[];
  submissions: SubmissionRecord[];
  interviews: InterviewRecord[];
  offers: OfferRecord[];
  placements: PlacementRecord[];
  followUps: FollowUpRecord[];
  tasks: TaskRecord[];
  emails: EmailMessage[];
  calendarEvents: CalendarEvent[];
  notifications: NotificationItem[];
  trainingModules: TrainingModule[];
  searchHistory: SearchHistoryEntry[];
  downloadHistory: DownloadHistoryEntry[];
  leads: SalesLead[];
  clients: ClientAccount[];
  contacts: ClientContact[];
  clientCommunications: ClientCommunicationRecord[];
  clientPocSettings: ClientPocSettings;
  deals: SalesDeal[];
  proposals: ProposalAgreement[];
  invoices: InvoiceRecord[];
  meetings: SalesMeeting[];
  automationLogs: {id: string; time: string; rule: string}[];
  auditLogs: AuditLogEntry[];
  companies: PlatformCompany[];
  managedUsers: ManagedUser[];
  customRoles: CustomRole[];
  subscriptionPlans: SubscriptionPlan[];
  platformSettings: PlatformSettings;
  departments: DepartmentRecord[];
  designations: DesignationRecord[];
  approvals: ApprovalRequest[];
  loginHistory: LoginHistoryEntry[];
  activeSessions: ActiveSession[];
  backups: BackupRecord[];
  reportExportLogs: ReportExportLog[];
  teamAttendance: TeamAttendanceRecord[];
  teamMessages: TeamMessageRecord[];
  recruitmentSecurityPolicy: RecruitmentSecurityPolicy;
  activeManagedEmail: string | null;
  diceCreditAllocations: DiceCreditAllocation[];
  diceCreditUsageHistory: DiceCreditUsageEntry[];
  diceCreditTransactions: DiceCreditTransaction[];
  diceCreditSettings: DiceCreditSettings;
  diceProcessedDeductionKeys: string[];
  securitySuiteConfig: SecuritySuiteConfig;
  securityRoleMatrix: SecurityRoleMatrixRow[];
  securityDevices: SecurityDeviceRecord[];
  securityApiKeys: SecurityApiKeyRecord[];
  securityAlerts: SecurityAlertRecord[];
  apiAccessLogs: ApiAccessLogEntry[];
  uamProfiles: Record<string, UamUserPermissionProfile>;
  userAccessRequests: UserAccessRequest[];
  uamAccessHistory: UamAccessHistoryEntry[];
  jobAssignments: JobAssignmentRecord[];
  jobAssignmentHistory: JobAssignmentHistoryEntry[];
}

const STORAGE_KEY = 'sages_ats_workspace_v6';
const LEGACY_STORAGE_KEY = 'sages_ats_workspace_v5';

export const PLATFORM_MODULES: {key: string; label: string}[] = [
  {key: 'dashboard', label: 'Dashboard'},
  {key: 'companies', label: 'Company Management'},
  {key: 'users', label: 'User Management'},
  {key: 'roles', label: 'Roles & Permissions'},
  {key: 'jobs', label: 'Job Requirements'},
  {key: 'candidates', label: 'Candidates'},
  {key: 'submissions', label: 'Submissions'},
  {key: 'interviews', label: 'Interviews'},
  {key: 'placements', label: 'Placements'},
  {key: 'clients', label: 'Clients & Leads'},
  {key: 'revenue', label: 'Revenue & Payments'},
  {key: 'reports', label: 'Reports & Analytics'},
  {key: 'settings', label: 'System Settings'},
];

const buildPerms = (
  allowedKeys: string[] | 'ALL',
  fullCrudKeys: string[] | 'ALL' = []
): ModulePermission[] =>
  PLATFORM_MODULES.map((m) => {
    const enabled = allowedKeys === 'ALL' || allowedKeys.includes(m.key);
    const full = fullCrudKeys === 'ALL' || fullCrudKeys.includes(m.key);
    return {
      moduleKey: m.key,
      moduleLabel: m.label,
      enabled,
      canView: enabled,
      canAdd: enabled && full,
      canEdit: enabled && full,
      canDelete: enabled && full,
    };
  });

const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'plan-starter',
    name: 'Starter',
    monthlyPrice: 99,
    annualPrice: 990,
    maxUsers: 10,
    maxJobs: 25,
    features: ['Core ATS', 'Candidate Pipeline', 'Email Support'],
    active: true,
  },
  {
    id: 'plan-growth',
    name: 'Growth',
    monthlyPrice: 249,
    annualPrice: 2490,
    maxUsers: 50,
    maxJobs: 150,
    features: ['Multi-board Search', 'Sales CRM Sync', 'Custom Reports'],
    active: true,
  },
  {
    id: 'plan-enterprise',
    name: 'Enterprise',
    monthlyPrice: 599,
    annualPrice: 5990,
    maxUsers: 500,
    maxJobs: 2000,
    features: ['Unlimited Teams', 'Role Permissions', 'Audit Logs & SSO'],
    active: true,
  },
];

const DEFAULT_CUSTOM_ROLES: CustomRole[] = [
  {
    id: 'super-admin',
    name: 'Super Admin',
    description: 'Full platform control over companies, users, roles, reports, and settings.',
    department: 'Recruitment',
    dashboardAccess: 'Super Admin Dashboard',
    isSystem: true,
    permissions: buildPerms('ALL', 'ALL'),
    createdAt: '2026-01-01',
  },
  {
    id: 'admin',
    name: 'Admin',
    description: 'Operational administrator for jobs, users, submissions, and reporting.',
    department: 'Recruitment',
    dashboardAccess: 'Admin Dashboard',
    isSystem: true,
    permissions: buildPerms(
      ['dashboard', 'users', 'jobs', 'candidates', 'submissions', 'interviews', 'placements', 'reports'],
      ['users', 'jobs', 'candidates', 'submissions', 'interviews', 'placements']
    ),
    createdAt: '2026-01-01',
  },
  {
    id: 'rec-manager',
    name: 'Recruitment Manager',
    description: 'Oversees job requirements, recruiter pipeline, interviews, and placements.',
    department: 'Recruitment',
    dashboardAccess: 'Recruitment Manager Dashboard',
    isSystem: true,
    permissions: buildPerms(
      ['dashboard', 'jobs', 'candidates', 'submissions', 'interviews', 'placements', 'reports'],
      ['jobs', 'candidates', 'submissions', 'placements']
    ),
    createdAt: '2026-01-01',
  },
  {
    id: 'team-lead',
    name: 'Team Lead',
    description: 'Leads recruiter delivery, screens candidates, and reviews submissions.',
    department: 'Recruitment',
    dashboardAccess: 'Team Lead Dashboard',
    isSystem: true,
    permissions: buildPerms(
      ['dashboard', 'jobs', 'candidates', 'submissions', 'interviews', 'placements'],
      ['candidates', 'submissions']
    ),
    createdAt: '2026-01-01',
  },
  {
    id: 'recruiter',
    name: 'Recruiter',
    description: 'Sources candidates, parses resumes, and submits qualified profiles.',
    department: 'Recruitment',
    dashboardAccess: 'Recruiter Dashboard',
    isSystem: true,
    permissions: buildPerms(
      ['dashboard', 'jobs', 'candidates', 'submissions', 'interviews'],
      ['candidates', 'submissions']
    ),
    createdAt: '2026-01-01',
  },
  {
    id: 'sales-manager',
    name: 'Sales Manager',
    description: 'Manages clients, leads, deals, interviews, offers, and revenue.',
    department: 'Sales',
    dashboardAccess: 'Sales Manager Dashboard',
    isSystem: true,
    permissions: buildPerms(
      ['dashboard', 'jobs', 'submissions', 'interviews', 'placements', 'clients', 'revenue', 'reports'],
      ['jobs', 'submissions', 'interviews', 'placements', 'clients', 'revenue']
    ),
    createdAt: '2026-01-01',
  },
  {
    id: 'sales',
    name: 'Sales',
    description: 'Handles client accounts, leads, submissions, and interview coordination.',
    department: 'Sales',
    dashboardAccess: 'Sales Dashboard',
    isSystem: true,
    permissions: buildPerms(
      ['dashboard', 'jobs', 'submissions', 'interviews', 'placements', 'clients'],
      ['jobs', 'submissions', 'interviews', 'clients']
    ),
    createdAt: '2026-01-01',
  },
];

const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  general: {
    platformName: 'SAGES ATS',
    supportEmail: 'support@sages-ats.com',
    defaultTimeZone: 'Eastern Time (ET)',
    defaultCurrency: 'USD',
    maintenanceMode: false,
  },
  email: {
    smtpHost: 'smtp.company.com',
    smtpPort: '587',
    senderName: 'SAGES ATS Notifications',
    senderEmail: 'noreply@sages-ats.com',
    useTls: true,
  },
  notifications: {
    newCompanyAlert: true,
    userCreatedAlert: true,
    jobApprovalAlert: true,
    submissionAlert: true,
    interviewReminder: true,
    paymentAlert: true,
  },
  payment: {
    gateway: 'Stripe',
    currency: 'USD',
    taxRate: 0,
    invoicePrefix: 'INV-',
    paymentTermsDays: 30,
  },
  security: {
    minPasswordLength: 8,
    passwordExpiryDays: 90,
    sessionTimeoutMinutes: 60,
    requireTwoFactor: false,
    maxLoginAttempts: 5,
    ipAllowlist: '',
    enforceRbac: true,
    enforceDesignationAccess: true,
    enforceDepartmentIsolation: true,
    enforceReportingHierarchy: true,
    restrictDataExports: true,
    suspiciousLoginDetection: true,
    unauthorizedAccessAlerts: true,
    apiAccessControl: true,
    encryptedBackups: true,
    encryptionAtRest: true,
    csrfProtection: true,
    xssProtection: true,
    sqlInjectionProtection: true,
    rateLimiting: true,
    dataRetentionDays: 365,
  },
};

const initialState = (): PersistedState => ({
  currentRoleId: null,
  activeSection: 'home',
  boardCredits: {
    dice: 78,
    indeed: 84,
    linkedin: 64,
    ziprecruiter: 91,
    monster: 72,
    careerbuilder: 88,
  },
  candidates: SEED_CANDIDATES,
  requirements: SEED_REQUIREMENTS,
  submissions: SEED_SUBMISSIONS,
  interviews: SEED_INTERVIEWS,
  offers: SEED_OFFERS,
  placements: SEED_PLACEMENTS,
  followUps: SEED_FOLLOWUPS,
  tasks: SEED_TASKS,
  emails: SEED_EMAILS,
  calendarEvents: SEED_CALENDAR,
  notifications: SEED_NOTIFICATIONS,
  trainingModules: SEED_TRAINING,
  searchHistory: SEED_SEARCH_HISTORY,
  downloadHistory: SEED_DOWNLOAD_HISTORY,
  leads: SEED_SALES_LEADS,
  clients: SEED_CLIENTS,
  contacts: SEED_CONTACTS,
  clientCommunications: [],
  clientPocSettings: {
    restrictPocByDesignation: true,
    requireManagerForTransfer: true,
    authorizedDeleteRoles: ['Super Admin', 'Admin', 'Recruitment Manager'],
    trackPocExports: true,
    defaultFollowUpDays: 3,
    maskContactForUnauthorized: false,
  },
  deals: SEED_DEALS,
  proposals: SEED_PROPOSALS,
  invoices: SEED_INVOICES,
  meetings: SEED_MEETINGS,
  automationLogs: [],
  auditLogs: [],
  companies: [],
  managedUsers: DEMO_MANAGED_USERS,
  customRoles: DEFAULT_CUSTOM_ROLES,
  subscriptionPlans: DEFAULT_SUBSCRIPTION_PLANS,
  platformSettings: DEFAULT_PLATFORM_SETTINGS,
  departments: DEFAULT_DEPARTMENTS,
  designations: DEFAULT_DESIGNATIONS,
  approvals: [],
  loginHistory: [],
  activeSessions: [],
  backups: [],
  reportExportLogs: [],
  teamAttendance: [],
  teamMessages: [],
  recruitmentSecurityPolicy: {
    rbacEnabled: true,
    designationPermissions: true,
    departmentIsolation: true,
    teamRestrictions: true,
    candidateDataProtection: true,
    clientPocProtection: true,
    resumeDownloadRestriction: true,
    mfaRequired: true,
    ipRestrictionEnabled: false,
    allowedIps: '',
    autoRevokeOnExit: true,
  },
  activeManagedEmail: null,
  diceCreditAllocations: SEED_DICE_ALLOCATIONS,
  diceCreditUsageHistory: SEED_DICE_USAGE_HISTORY,
  diceCreditTransactions: SEED_DICE_TRANSACTIONS,
  diceCreditSettings: DEFAULT_DICE_CREDIT_SETTINGS,
  diceProcessedDeductionKeys: [
    ...SEED_DICE_USAGE_HISTORY.map((u) => u.idempotencyKey),
  ],
  securitySuiteConfig: DEFAULT_SECURITY_SUITE_CONFIG,
  securityRoleMatrix: DEFAULT_SECURITY_ROLE_MATRIX,
  securityDevices: SEED_SECURITY_DEVICES,
  securityApiKeys: SEED_SECURITY_API_KEYS,
  securityAlerts: SEED_SECURITY_ALERTS,
  apiAccessLogs: SEED_API_ACCESS_LOGS,
  uamProfiles: {},
  userAccessRequests: SEED_ACCESS_REQUESTS,
  uamAccessHistory: SEED_ACCESS_HISTORY,
  jobAssignments: SEED_JOB_ASSIGNMENTS,
  jobAssignmentHistory: SEED_JOB_ASSIGNMENT_HISTORY,
});

interface AtsContextValue extends PersistedState {
  currentUser: RoleAccount | null;
  accessProfile: LoginAccessProfile;
  selectedCandidateId: string | null;
  activeSearchJobId: string | null;
  toasts: ToastItem[];
  loginAsRole: (roleId: string) => void;
  loginWithCredentials: (
    email: string,
    password: string,
    mfaCode?: string
  ) => {ok: boolean; error?: string; requireMfa?: boolean};
  logout: () => void;
  setActiveSection: (section: AnySectionId) => void;
  setActiveSearchJobId: (jobIdOrCode: string | null) => void;
  launchSearchForJob: (jobIdOrCode: string) => void;
  openCandidateModal: (candidateId: string, deductCreditBoard?: JobBoardKey) => void;
  closeCandidateModal: () => void;
  notify: (message: string, tone?: 'info' | 'success' | 'warning') => void;
  pushNotification: (
    title: string,
    message: string,
    type: NotificationItem['type'],
    targetSection?: AnySectionId
  ) => void;
  dismissToast: (id: string) => void;
  addAuditLog: (
    module: string,
    action: AuditLogEntry['action'],
    recordLabel: string
  ) => void;
  toggleShortlist: (candidateId: string) => void;
  updateCandidateStage: (candidateId: string, stage: CandidateStage, reason?: string) => void;
  addCandidateNote: (candidateId: string, text: string) => void;
  addCandidateComm: (
    candidateId: string,
    channel: 'Phone' | 'Email' | 'SMS' | 'LinkedIn' | 'Zoom',
    summary: string
  ) => void;
  updateCandidateProfile: (candidateId: string, patch: Partial<Candidate>) => void;
  addCandidate: (candidate: Candidate) => void;
  recordDownload: (candidate: Candidate, fileName: string, format: string) => void;
  recordSearch: (board: JobBoardKey, query: string, location: string, count: number) => void;
  addRequirement: (req: JobRequirement) => void;
  updateRequirement: (id: string, patch: Partial<JobRequirement>) => void;
  deleteRequirement: (id: string) => void;
  approveAndSyncRequirement: (reqId: string) => void;
  addSubmission: (sub: SubmissionRecord) => void;
  updateSubmission: (id: string, patch: Partial<SubmissionRecord>) => void;
  deleteSubmission: (id: string) => void;
  updateSubmissionStatus: (
    subId: string,
    status: SubmissionRecord['status'],
    feedback?: string
  ) => void;
  addInterview: (item: InterviewRecord) => void;
  updateInterview: (id: string, patch: Partial<InterviewRecord>) => void;
  deleteInterview: (id: string) => void;
  addOffer: (item: OfferRecord) => void;
  updateOffer: (id: string, patch: Partial<OfferRecord>) => void;
  deleteOffer: (id: string) => void;
  updateOfferStatus: (id: string, status: OfferRecord['status']) => void;
  convertOfferToPlacement: (offerId: string) => void;
  addPlacement: (item: PlacementRecord) => void;
  updatePlacement: (id: string, patch: Partial<PlacementRecord>) => void;
  deletePlacement: (id: string) => void;
  addFollowUp: (item: FollowUpRecord) => void;
  updateFollowUp: (id: string, patch: Partial<FollowUpRecord>) => void;
  deleteFollowUp: (id: string) => void;
  addTask: (item: TaskRecord) => void;
  toggleTask: (id: string) => void;
  sendEmail: (msg: Omit<EmailMessage, 'id' | 'time' | 'folder' | 'read'>) => void;
  markEmailRead: (id: string) => void;
  addCalendarEvent: (ev: CalendarEvent) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  completeTrainingModule: (id: string, passed: boolean) => void;
  // Full Sales CRM CRUD
  addLead: (lead: SalesLead) => void;
  updateLead: (id: string, patch: Partial<SalesLead>) => void;
  deleteLead: (id: string) => void;
  bulkDeleteLeads: (ids: string[]) => void;
  importLeadsBatch: (leads: SalesLead[]) => void;
  updateLeadStage: (id: string, stage: SalesLead['stage']) => void;
  convertLeadToClient: (leadId: string) => void;
  addClient: (client: ClientAccount) => void;
  updateClient: (id: string, patch: Partial<ClientAccount>) => void;
  deleteClient: (id: string) => void;
  reassignClient: (clientId: string, newOwnerName: string, reason?: string) => boolean;
  logClientSecurityEvent: (action: string, detail: string) => void;
  addContact: (contact: ClientContact) => void;
  updateContact: (id: string, patch: Partial<ClientContact>) => void;
  deleteContact: (id: string) => void;
  addClientCommunication: (comm: ClientCommunicationRecord) => void;
  deleteClientCommunication: (id: string) => void;
  updateClientPocSettings: (patch: Partial<ClientPocSettings>) => void;
  addTeamMessage: (msg: TeamMessageRecord) => void;
  updateAttendanceStatus: (memberId: string, memberName: string, designation: string, status: TeamAttendanceRecord['status'], leaveNote?: string) => void;
  updateRecruitmentSecurityPolicy: (patch: Partial<RecruitmentSecurityPolicy>) => void;
  deleteTask: (id: string) => void;
  addDeal: (deal: SalesDeal) => void;
  updateDeal: (id: string, patch: Partial<SalesDeal>) => void;
  deleteDeal: (id: string) => void;
  updateDealStage: (id: string, stage: SalesDeal['stage'], lostReason?: string) => void;
  addProposal: (proposal: ProposalAgreement) => void;
  updateProposal: (id: string, patch: Partial<ProposalAgreement>) => void;
  deleteProposal: (id: string) => void;
  updateProposalStatus: (id: string, status: ProposalAgreement['status']) => void;
  markInvoicePaid: (id: string, mode?: InvoiceRecord['paymentMode'], txnId?: string) => void;
  addInvoice: (inv: InvoiceRecord) => void;
  updateInvoice: (id: string, patch: Partial<InvoiceRecord>) => void;
  deleteInvoice: (id: string) => void;
  addMeeting: (meeting: SalesMeeting) => void;
  updateMeeting: (id: string, patch: Partial<SalesMeeting>) => void;
  deleteMeeting: (id: string) => void;
  // Super Admin CRUD
  addCompany: (company: PlatformCompany) => void;
  updateCompany: (id: string, patch: Partial<PlatformCompany>) => void;
  toggleCompanyStatus: (id: string) => void;
  deleteCompany: (id: string) => void;
  addManagedUser: (user: ManagedUser) => void;
  bulkAddManagedUsers: (users: ManagedUser[]) => void;
  updateManagedUser: (id: string, patch: Partial<ManagedUser>) => void;
  toggleManagedUserStatus: (id: string) => void;
  resetManagedUserPassword: (id: string, newPassword: string) => void;
  deleteManagedUser: (id: string) => void;
  addCustomRole: (role: CustomRole) => void;
  updateCustomRole: (id: string, patch: Partial<CustomRole>) => void;
  deleteCustomRole: (id: string) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;
  addSubscriptionPlan: (plan: SubscriptionPlan) => void;
  updateSubscriptionPlan: (id: string, patch: Partial<SubscriptionPlan>) => void;
  deleteSubscriptionPlan: (id: string) => void;
  // Admin Enterprise Governance CRUD
  addDepartment: (dept: DepartmentRecord) => void;
  updateDepartment: (id: string, patch: Partial<DepartmentRecord>) => void;
  deleteDepartment: (id: string) => void;
  addDesignation: (des: DesignationRecord) => void;
  updateDesignation: (id: string, patch: Partial<DesignationRecord>) => void;
  deleteDesignation: (id: string) => void;
  addApprovalRequest: (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => void;
  decideApprovalRequest: (id: string, decision: 'Approved' | 'Rejected') => void;
  recordReportExport: (reportName: string, format: ReportExportLog['format']) => void;
  terminateSession: (sessionId: string) => void;
  unlockManagedUser: (userId: string) => void;
  createBackupSnapshot: (label?: string) => string;
  restoreBackupSnapshot: (jsonPayload: string) => {ok: boolean; error?: string};
  clearLoginHistory: () => void;
  resetDemoData: () => void;
  // Dice Credit Management
  getCurrentRecruiterCreditAccount: () => DiceCreditAllocation | null;
  assignDiceCredits: (payload: {
    recruiterId?: string;
    recruiterName: string;
    employeeId: string;
    email?: string;
    department: string;
    teamLead: string;
    allocatedCredits: number;
    allocationType: DiceAllocationType;
    validFrom: string;
    validUntil: string;
    remarks: string;
    status: 'Active' | 'Inactive';
  }) => boolean;
  adjustDiceCredits: (
    allocationId: string,
    mode: 'increase' | 'reduce',
    amount: number,
    reason: string
  ) => boolean;
  resetMonthlyDiceCredits: (allocationId?: string) => boolean;
  transferDiceCredits: (
    fromId: string,
    toId: string,
    amount: number,
    reason: string
  ) => boolean;
  extendDiceCreditValidity: (
    allocationId: string,
    newValidUntil: string,
    reason: string
  ) => boolean;
  setDiceCreditStatus: (
    allocationId: string,
    status: 'Active' | 'Suspended' | 'Inactive',
    reason?: string
  ) => boolean;
  refundDiceTransaction: (transactionId: string, reason?: string) => boolean;
  updateDiceCreditSettings: (patch: Partial<DiceCreditSettings>) => boolean;
  consumeDiceCredits: (
    action: DiceUsageAction,
    queryOrCandidate: string,
    idempotencyKey: string,
    overrideCost?: number
  ) => {
    ok: boolean;
    blocked?: boolean;
    duplicate?: boolean;
    creditsDeducted: number;
    balanceAfter?: number;
    error?: string;
  };
  updateSecuritySuiteConfig: (patch: Partial<SecuritySuiteConfig>) => boolean;
  toggleSecurityRolePermission: (
    role: string,
    flag: keyof Omit<SecurityRoleMatrixRow, 'role' | 'accessScope'>
  ) => boolean;
  updateDeviceTrustStatus: (
    deviceId: string,
    status: SecurityDeviceRecord['trustStatus']
  ) => boolean;
  revokeDeviceSessions: (deviceId: string) => boolean;
  createSecurityApiKey: (
    name: string,
    scope: SecurityApiKeyRecord['scope'],
    expiresInDays: number
  ) => string | null;
  revokeSecurityApiKey: (keyId: string) => boolean;
  rotateSecurityApiKey: (keyId: string) => string | null;
  updateSecurityAlertStatus: (
    alertId: string,
    status: SecurityAlertRecord['status']
  ) => boolean;
  addSecurityAlert: (
    alert: Omit<SecurityAlertRecord, 'id' | 'timestamp' | 'status'>
  ) => void;
  revokeAllSessionsForUser: (email: string) => boolean;
  terminateAllActiveSessions: () => boolean;
  forcePasswordChangeForUser: (userId: string) => boolean;
  suspendManagedUser: (userId: string) => boolean;
  toggleUserLoginRestriction: (userId: string) => boolean;
  getUamProfile: (user: ManagedUser) => UamUserPermissionProfile;
  updateUamLoginAccess: (
    userId: string,
    patch: Partial<
      Pick<
        UamUserPermissionProfile,
        'loginEnabled' | 'loginExpiryDate' | 'restrictByIp' | 'restrictUntrustedDevices'
      >
    >,
    remarks?: string
  ) => boolean;
  assignUamUserRole: (
    userId: string,
    department: string,
    designation: string,
    newRole: string,
    remarks?: string
  ) => boolean;
  setUamDepartmentAccess: (
    userId: string,
    dept: UamDepartmentKey,
    allowed: boolean
  ) => boolean;
  setUamModulePermission: (
    userId: string,
    moduleKey: string,
    allowed: boolean
  ) => boolean;
  setUamPageActionPermission: (
    userId: string,
    moduleKey: string,
    flag: UamActionFlag,
    allowed: boolean
  ) => boolean;
  submitUserAccessRequest: (
    req: Omit<UserAccessRequest, 'id' | 'status' | 'requestedAt' | 'managerRemarks'>
  ) => void;
  reviewUserAccessRequest: (
    requestId: string,
    decision: 'ForwardToAdmin' | 'Approve' | 'Reject',
    managerRemarks: string
  ) => boolean;
  terminateAndRevokeUser: (userId: string, remarks?: string) => boolean;
  assignJobToTeamLead: (
    jobId: string,
    teamLeadId: string,
    priority: 'High' | 'Medium' | 'Low',
    targetDate: string,
    instructions: string
  ) => boolean;
  assignJobToRecruiters: (payload: {
    jobId: string;
    teamLeadId: string;
    recruiterIds: string[];
    priority: 'High' | 'Medium' | 'Low';
    targetSubmissions: number;
    targetDate: string;
    instructions: string;
    clientName?: string;
  }) => boolean;
  reassignJobAssignment: (
    assignmentId: string,
    newTeamLeadId: string,
    newRecruiterId: string,
    reason: string
  ) => boolean;
  removeJobAssignment: (assignmentId: string, reason?: string) => boolean;
  updateJobAssignmentProgress: (
    assignmentId: string,
    patch: {
      status?: JobAssignmentStatus;
      actualSubmissions?: number;
      remarks?: string;
      clarificationNote?: string;
    }
  ) => boolean;
}

const AtsContext = createContext<AtsContextValue | null>(null);

const nowTime = () =>
  new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'});

export function AtsProvider({children}: {children: React.ReactNode}) {
  const [state, setState] = useState<PersistedState>(() => {
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged: PersistedState = {...initialState(), ...parsed};
        if (Array.isArray(parsed.candidates)) {
          const savedById = new Map<string, Candidate>(
            parsed.candidates.map((c: Candidate) => [c.id, c])
          );
          const customCandidates = parsed.candidates.filter(
            (c: Candidate) => !DICE_SEED_MAP.has(c.id)
          );
          const diceCandidates = SEED_DICE_CANDIDATES.map(
            (seed) => savedById.get(seed.id) ?? seed
          );
          merged.candidates = [...customCandidates, ...diceCandidates];
        } else {
          merged.candidates = SEED_DICE_CANDIDATES;
        }
        if (Array.isArray(merged.designations)) {
          merged.designations = merged.designations.filter(
            (d: DesignationRecord) => !REMOVED_DESIGNATION_IDS.includes(d.id)
          );
        }
        if (Array.isArray(merged.managedUsers)) {
          const existingEmails = new Set(
            merged.managedUsers.map((u: ManagedUser) => u.email.toLowerCase())
          );
          const missingDemoUsers = DEMO_MANAGED_USERS.filter(
            (u) => !existingEmails.has(u.email.toLowerCase())
          );
          if (missingDemoUsers.length > 0) {
            merged.managedUsers = [...merged.managedUsers, ...missingDemoUsers];
          }
        } else {
          merged.managedUsers = DEMO_MANAGED_USERS;
        }
        if (!Array.isArray(merged.diceCreditAllocations) || merged.diceCreditAllocations.length === 0) {
          merged.diceCreditAllocations = SEED_DICE_ALLOCATIONS;
        }
        if (!Array.isArray(merged.diceCreditUsageHistory)) {
          merged.diceCreditUsageHistory = SEED_DICE_USAGE_HISTORY;
        }
        if (!Array.isArray(merged.diceCreditTransactions)) {
          merged.diceCreditTransactions = SEED_DICE_TRANSACTIONS;
        }
        merged.diceCreditSettings = {
          ...DEFAULT_DICE_CREDIT_SETTINGS,
          ...(parsed.diceCreditSettings || {}),
        };
        if (!Array.isArray(merged.diceProcessedDeductionKeys)) {
          merged.diceProcessedDeductionKeys = SEED_DICE_USAGE_HISTORY.map((u) => u.idempotencyKey);
        }
        merged.securitySuiteConfig = {
          ...DEFAULT_SECURITY_SUITE_CONFIG,
          ...(parsed.securitySuiteConfig || {}),
          maxConcurrentSessionsPerRole: {
            ...DEFAULT_SECURITY_SUITE_CONFIG.maxConcurrentSessionsPerRole,
            ...(parsed.securitySuiteConfig?.maxConcurrentSessionsPerRole || {}),
          },
        };
        if (!Array.isArray(merged.securityRoleMatrix) || merged.securityRoleMatrix.length === 0) {
          merged.securityRoleMatrix = DEFAULT_SECURITY_ROLE_MATRIX;
        }
        if (!Array.isArray(merged.securityDevices)) {
          merged.securityDevices = SEED_SECURITY_DEVICES;
        }
        if (!Array.isArray(merged.securityApiKeys)) {
          merged.securityApiKeys = SEED_SECURITY_API_KEYS;
        }
        if (!Array.isArray(merged.securityAlerts)) {
          merged.securityAlerts = SEED_SECURITY_ALERTS;
        }
        if (!Array.isArray(merged.apiAccessLogs)) {
          merged.apiAccessLogs = SEED_API_ACCESS_LOGS;
        }
        if (!merged.uamProfiles || typeof merged.uamProfiles !== 'object') {
          merged.uamProfiles = {};
        }
        if (!Array.isArray(merged.userAccessRequests)) {
          merged.userAccessRequests = SEED_ACCESS_REQUESTS;
        }
        if (!Array.isArray(merged.uamAccessHistory)) {
          merged.uamAccessHistory = SEED_ACCESS_HISTORY;
        }
        if (!Array.isArray(merged.jobAssignments)) {
          merged.jobAssignments = SEED_JOB_ASSIGNMENTS;
        }
        if (!Array.isArray(merged.jobAssignmentHistory)) {
          merged.jobAssignmentHistory = SEED_JOB_ASSIGNMENT_HISTORY;
        }
        return merged;
      }
    } catch {
      // ignore corrupted storage
    }
    return initialState();
  });

  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [activeSearchJobId, setActiveSearchJobId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      const compactState: PersistedState = {
        ...state,
        candidates: state.candidates.filter((c) => {
          const seed = DICE_SEED_MAP.get(c.id);
          return !seed || c !== seed;
        }),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compactState));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const currentUser = useMemo(() => {
    const baseRole = ALL_ROLES.find((r) => r.id === state.currentRoleId) || null;
    if (!baseRole) return null;
    if (state.activeManagedEmail) {
      const managed = state.managedUsers.find(
        (u) => u.email.toLowerCase() === state.activeManagedEmail?.toLowerCase()
      );
      if (managed) {
        const parts = managed.name.trim().split(/\s+/).filter(Boolean);
        const initials =
          parts.length >= 2
            ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
            : managed.name.slice(0, 2).toUpperCase();
        return {
          ...baseRole,
          name: managed.name,
          initials,
          email: managed.email,
          department: managed.department || baseRole.department,
          role: managed.role || baseRole.role,
          location: managed.location || baseRole.location,
        };
      }
    }
    return baseRole;
  }, [state.currentRoleId, state.activeManagedEmail, state.managedUsers]);

  const accessProfile = useMemo(
    () =>
      resolveLoginAccessProfile(
        currentUser,
        state.managedUsers,
        state.requirements,
        state.clients
      ),
    [currentUser, state.managedUsers, state.requirements, state.clients]
  );

  const notify = (message: string, tone: 'info' | 'success' | 'warning' = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), {id, message, tone}]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const dismissToast = (id: string) =>
    setToasts((prev) => prev.filter((t) => t.id !== id));

  const appendAutomation = (prev: PersistedState, rule: string) => [
    {id: `al-${Date.now()}`, time: `Today ${nowTime()}`, rule},
    ...prev.automationLogs.slice(0, 19),
  ];

  const appendNotification = (
    prev: PersistedState,
    title: string,
    message: string,
    type: NotificationItem['type'],
    targetSection?: AnySectionId
  ): NotificationItem[] => [
    {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      message,
      time: `Today ${nowTime()}`,
      read: false,
      type,
      targetSection,
    },
    ...prev.notifications.slice(0, 29),
  ];

  const pushNotification = (
    title: string,
    message: string,
    type: NotificationItem['type'],
    targetSection?: AnySectionId
  ) => {
    setState((prev) => ({
      ...prev,
      notifications: appendNotification(prev, title, message, type, targetSection),
    }));
  };

  const mapSubmissionToStage = (status: SubmissionRecord['status']): CandidateStage | null => {
    if (status === 'Rejected') return 'Rejected';
    if (status === 'Placed' || status === 'Joining Pending') return 'Placed';
    if (
      status === 'Selected' ||
      status === 'Offer in Progress' ||
      status === 'Offered' ||
      status === 'Offer Accepted'
    ) {
      return 'Offer';
    }
    if (
      status === 'Interview Requested' ||
      status === 'Interview Scheduled' ||
      status === 'Interview Completed' ||
      status === 'Feedback Pending'
    ) {
      return 'Interview';
    }
    if (status === 'Shortlisted' || status === 'Client Shortlisted') return 'Shortlisted';
    if (
      status === 'Submitted to Sales' ||
      status === 'Pending Sales Review' ||
      status === 'Pending Approval' ||
      status === 'Pending TL Approval' ||
      status === 'Submitted to Client' ||
      status === 'Submitted to End Client' ||
      status === 'Client Review' ||
      status === 'Under Client Review' ||
      status === 'Information Requested' ||
      status === 'Information Provided' ||
      status === 'On Hold'
    ) {
      return 'Submitted';
    }
    return null;
  };

  const appendAudit = (
    prev: PersistedState,
    module: string,
    action: AuditLogEntry['action'],
    recordLabel: string,
    meta?: {
      previousValue?: string;
      newValue?: string;
      result?: 'Success' | 'Failed';
      ipAddress?: string;
    }
  ): AuditLogEntry[] => [
    {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      userId: currentUser?.id || 'system',
      module,
      action,
      recordLabel,
      actor: currentUser?.name || 'System',
      role: currentUser?.role || 'System',
      previousValue: meta?.previousValue,
      newValue: meta?.newValue,
      ipAddress: meta?.ipAddress || '192.168.10.14',
      device: clientDeviceLabel(),
      result: meta?.result || 'Success',
      timestamp: `Today ${nowTime()}`,
    },
    ...prev.auditLogs.slice(0, 149),
  ];

  const addAuditLog = (
    module: string,
    action: AuditLogEntry['action'],
    recordLabel: string
  ) => {
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev, module, action, recordLabel),
    }));
  };

  const clientDeviceLabel = () => {
    if (typeof navigator === 'undefined') return 'Web Browser';
    const ua = navigator.userAgent;
    const os = /Mac/i.test(ua)
      ? 'macOS'
      : /Win/i.test(ua)
      ? 'Windows'
      : /Linux/i.test(ua)
      ? 'Linux'
      : 'Device';
    const browser = /Edg/i.test(ua)
      ? 'Edge'
      : /Chrome/i.test(ua)
      ? 'Chrome'
      : /Firefox/i.test(ua)
      ? 'Firefox'
      : /Safari/i.test(ua)
      ? 'Safari'
      : 'Browser';
    return `${browser} · ${os}`;
  };

  const makeLoginEntry = (
    email: string,
    userName: string,
    role: string,
    status: LoginHistoryEntry['status'],
    reason?: string
  ): LoginHistoryEntry => ({
    id: `lh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    email,
    userName,
    role,
    status,
    ipAddress: 'Local Session',
    device: clientDeviceLabel(),
    reason,
    timestamp: `Today ${nowTime()}`,
  });

  const makeSessionEntry = (
    userEmail: string,
    userName: string,
    role: string
  ): ActiveSession => ({
    id: `ses-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    userEmail,
    userName,
    role,
    ipAddress: 'Local Session',
    device: clientDeviceLabel(),
    startedAt: `Today ${nowTime()}`,
    lastActiveAt: `Today ${nowTime()}`,
    active: true,
  });

  const loginAsRole = (roleId: string) => {
    const target = ALL_ROLES.find((r) => r.id === roleId);
    if (!target) return;
    setState((prev) => ({
      ...prev,
      currentRoleId: target.id,
      activeManagedEmail: null,
      activeSection:
        target.id === 'super-admin'
          ? 'sa-overview'
          : target.id === 'admin'
          ? 'adm-overview'
          : target.department === 'Sales'
          ? 'sales-overview'
          : 'home',
      loginHistory: [
        makeLoginEntry(target.email, target.name, target.role, 'Success', 'Demo role sign-in'),
        ...prev.loginHistory.slice(0, 99),
      ],
      activeSessions: [
        makeSessionEntry(target.email, target.name, target.role),
        ...prev.activeSessions.slice(0, 49),
      ],
      auditLogs: appendAudit(
        prev,
        'Authentication',
        'Updated',
        `${target.role} signed in`
      ),
    }));
    notify(`Signed in as ${target.name} (${target.role})`, 'success');
  };

  const loginWithCredentials = (
    email: string,
    password: string,
    mfaCode?: string
  ): {ok: boolean; error?: string; requireMfa?: boolean} => {
    const normalizedEmail = email.trim().toLowerCase();
    const enteredPw = password.trim();
    if (!normalizedEmail || !enteredPw) {
      return {ok: false, error: 'Please enter both email and password.'};
    }

    const maxAttempts = state.platformSettings.security.maxLoginAttempts || 5;
    const globalMfa = state.platformSettings.security.requireTwoFactor;

    // Check managed users first
    const managed = state.managedUsers.find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (managed) {
      if (managed.status === 'Locked') {
        setState((prev) => ({
          ...prev,
          loginHistory: [
            makeLoginEntry(managed.email, managed.name, managed.role, 'Locked', 'Account locked'),
            ...prev.loginHistory.slice(0, 99),
          ],
        }));
        return {
          ok: false,
          error: 'Account is locked due to multiple failed attempts. Ask an Admin to unlock it.',
        };
      }
      if (managed.status === 'Terminated') {
        setState((prev) => ({
          ...prev,
          loginHistory: [
            makeLoginEntry(managed.email, managed.name, managed.role, 'Failed', 'Access revoked (terminated)'),
            ...prev.loginHistory.slice(0, 99),
          ],
        }));
        return {
          ok: false,
          error: 'Access has been revoked following termination.',
        };
      }
      if (managed.status === 'Suspended') {
        setState((prev) => ({
          ...prev,
          loginHistory: [
            makeLoginEntry(managed.email, managed.name, managed.role, 'Failed', 'Account suspended by admin'),
            ...prev.loginHistory.slice(0, 99),
          ],
        }));
        return {
          ok: false,
          error: 'This account is suspended. Contact your administrator.',
        };
      }
      if (managed.loginRestricted) {
        setState((prev) => ({
          ...prev,
          loginHistory: [
            makeLoginEntry(managed.email, managed.name, managed.role, 'Suspicious', 'Login access restricted'),
            ...prev.loginHistory.slice(0, 99),
          ],
        }));
        return {
          ok: false,
          error: 'Login access is restricted for this account. Contact your administrator.',
        };
      }
      if (managed.status !== 'Active') {
        setState((prev) => ({
          ...prev,
          loginHistory: [
            makeLoginEntry(managed.email, managed.name, managed.role, 'Failed', 'Account deactivated'),
            ...prev.loginHistory.slice(0, 99),
          ],
        }));
        return {
          ok: false,
          error: 'This user account is deactivated. Contact Admin.',
        };
      }
      if (managed.password !== enteredPw) {
        const nextAttempts = (managed.failedAttempts || 0) + 1;
        const shouldLock = nextAttempts >= maxAttempts;
        setState((prev) => ({
          ...prev,
          managedUsers: prev.managedUsers.map((u) =>
            u.id === managed.id
              ? {
                  ...u,
                  failedAttempts: nextAttempts,
                  status: shouldLock ? 'Locked' : u.status,
                  lockedUntil: shouldLock ? `Locked after ${nextAttempts} attempts` : u.lockedUntil,
                }
              : u
          ),
          loginHistory: [
            makeLoginEntry(
              managed.email,
              managed.name,
              managed.role,
              shouldLock ? 'Locked' : 'Failed',
              shouldLock
                ? `Auto-locked after ${nextAttempts} failed attempts`
                : `Invalid password (${nextAttempts}/${maxAttempts})`
            ),
            ...prev.loginHistory.slice(0, 99),
          ],
          notifications:
            shouldLock && prev.platformSettings.security.suspiciousLoginDetection
              ? appendNotification(
                  prev,
                  `Security Alert: ${managed.name} locked`,
                  `Account locked after ${nextAttempts} failed login attempts.`,
                  'system',
                  'adm-sessions'
                )
              : prev.notifications,
        }));
        return {
          ok: false,
          error: shouldLock
            ? `Account locked after ${nextAttempts} failed attempts.`
            : `Invalid email or password (${nextAttempts}/${maxAttempts} attempts).`,
        };
      }

      if (globalMfa || managed.mfaEnabled) {
        if (!mfaCode) {
          return {ok: false, requireMfa: true};
        }
        if (mfaCode.trim() !== '123456') {
          setState((prev) => ({
            ...prev,
            loginHistory: [
              makeLoginEntry(managed.email, managed.name, managed.role, 'Suspicious', 'Invalid MFA verification code'),
              ...prev.loginHistory.slice(0, 99),
            ],
          }));
          return {ok: false, requireMfa: true, error: 'Invalid MFA code. Use demo code 123456.'};
        }
      }

      const mappedRoleId =
        managed.roleId && ALL_ROLES.some((r) => r.id === managed.roleId)
          ? managed.roleId
          : managed.role === 'Super Admin'
          ? 'super-admin'
          : managed.role === 'Admin'
          ? 'admin'
          : managed.role === 'Recruitment Manager'
          ? 'rec-manager'
          : managed.role === 'Team Lead'
          ? 'team-lead'
          : managed.role === 'Sales Manager'
          ? 'sales-manager'
          : managed.department === 'Sales'
          ? 'sales'
          : 'recruiter';
      setState((prev) => ({
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === managed.id
            ? {...u, lastLogin: `Today ${nowTime()}`, failedAttempts: 0, lockedUntil: undefined}
            : u
        ),
        currentRoleId: mappedRoleId,
        activeManagedEmail: managed.email,
        activeSection:
          mappedRoleId === 'super-admin'
            ? 'sa-overview'
            : mappedRoleId === 'admin'
            ? 'adm-overview'
            : managed.department === 'Sales'
            ? 'sales-overview'
            : 'home',
        loginHistory: [
          makeLoginEntry(managed.email, managed.name, managed.role, 'Success', globalMfa || managed.mfaEnabled ? 'Password + MFA verified' : 'Password verified'),
          ...prev.loginHistory.slice(0, 99),
        ],
        activeSessions: [
          makeSessionEntry(managed.email, managed.name, managed.role),
          ...prev.activeSessions.slice(0, 49),
        ],
        auditLogs: appendAudit(
          prev,
          'Authentication',
          'Updated',
          `${managed.name} (${managed.role}) signed in`
        ),
      }));
      notify(`Signed in as ${managed.name} (${managed.role})`, 'success');
      return {ok: true};
    }

    // Fallback to built-in demo accounts
    const builtin = ALL_ROLES.find(
      (r) => r.email.toLowerCase() === normalizedEmail
    );
    if (!builtin) {
      setState((prev) => ({
        ...prev,
        loginHistory: [
          makeLoginEntry(normalizedEmail, 'Unknown User', 'Unknown', 'Failed', 'Account not found'),
          ...prev.loginHistory.slice(0, 99),
        ],
      }));
      return {ok: false, error: 'No account found with that email address.'};
    }
    if (enteredPw !== 'demo-access') {
      setState((prev) => ({
        ...prev,
        loginHistory: [
          makeLoginEntry(builtin.email, builtin.name, builtin.role, 'Failed', 'Invalid password'),
          ...prev.loginHistory.slice(0, 99),
        ],
      }));
      return {
        ok: false,
        error: 'Invalid password. Demo password is "demo-access".',
      };
    }
    if (globalMfa) {
      if (!mfaCode) {
        return {ok: false, requireMfa: true};
      }
      if (mfaCode.trim() !== '123456') {
        setState((prev) => ({
          ...prev,
          loginHistory: [
            makeLoginEntry(builtin.email, builtin.name, builtin.role, 'Suspicious', 'Invalid MFA verification code'),
            ...prev.loginHistory.slice(0, 99),
          ],
        }));
        return {ok: false, requireMfa: true, error: 'Invalid MFA code. Use demo code 123456.'};
      }
    }
    loginAsRole(builtin.id);
    return {ok: true};
  };

  const logout = () => {
    setSelectedCandidateId(null);
    setState((prev) => {
      const activeRole = ALL_ROLES.find((r) => r.id === prev.currentRoleId);
      return {
        ...prev,
        currentRoleId: null,
        activeManagedEmail: null,
        activeSessions: prev.activeSessions.map((s) =>
          activeRole && s.userEmail.toLowerCase() === activeRole.email.toLowerCase()
            ? {...s, active: false}
            : s
        ),
        loginHistory: activeRole
          ? [
              makeLoginEntry(activeRole.email, activeRole.name, activeRole.role, 'Logout', 'User signed out'),
              ...prev.loginHistory.slice(0, 99),
            ]
          : prev.loginHistory,
      };
    });
  };

  const setActiveSection = (section: AnySectionId) => {
    if (currentUser && !isSectionAllowedForDepartment(section, accessProfile)) {
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          prev,
          'Access Control',
          'Updated',
          `Blocked cross-department route "${section}" for ${currentUser.name} (${accessProfile.department})`,
          {result: 'Failed'}
        ),
      }));
      notify('Access denied: cross-department view is restricted for your role.', 'warning');
      return;
    }
    setState((prev) => ({...prev, activeSection: section}));
  };

  const launchSearchForJob = (jobIdOrCode: string) => {
    setActiveSearchJobId(jobIdOrCode);
    setState((prev) => ({...prev, activeSection: 'dice-search'}));
  };

  const openCandidateModal = (candidateId: string, deductCreditBoard?: JobBoardKey) => {
    setSelectedCandidateId(candidateId);
    setState((prev) => {
      const target = prev.candidates.find((c) => c.id === candidateId);
      const shouldDeduct = deductCreditBoard && target && !target.viewed;
      return {
        ...prev,
        candidates: prev.candidates.map((c) =>
          c.id === candidateId ? {...c, viewed: true} : c
        ),
        boardCredits: shouldDeduct
          ? {
              ...prev.boardCredits,
              [deductCreditBoard]: Math.max(0, prev.boardCredits[deductCreditBoard] - 1),
            }
          : prev.boardCredits,
      };
    });
  };

  const closeCandidateModal = () => setSelectedCandidateId(null);

  const toggleShortlist = (candidateId: string) => {
    setState((prev) => {
      const cand = prev.candidates.find((c) => c.id === candidateId);
      const nextVal = !cand?.shortlisted;
      notify(
        nextVal
          ? `${cand?.name || 'Candidate'} added to Shortlisted`
          : `${cand?.name || 'Candidate'} removed from Shortlisted`,
        nextVal ? 'success' : 'info'
      );
      return {
        ...prev,
        candidates: prev.candidates.map((c) =>
          c.id === candidateId ? {...c, shortlisted: nextVal} : c
        ),
      };
    });
  };

  const updateCandidateStage = (
    candidateId: string,
    stage: CandidateStage,
    reason?: string
  ) => {
    setState((prev) => {
      const cand = prev.candidates.find((c) => c.id === candidateId);
      if (!cand) return prev;
      return {
        ...prev,
        candidates: prev.candidates.map((c) =>
          c.id === candidateId
            ? {
                ...c,
                stage,
                rejectionReason: reason ?? c.rejectionReason,
                profileChanges: [
                  {
                    id: `pc-${Date.now()}`,
                    field: 'Pipeline Stage',
                    previousValue: c.stage,
                    newValue: stage,
                    changedBy: currentUser?.name || 'Recruiter',
                    changedAt: `Today ${nowTime()}`,
                  },
                  ...c.profileChanges,
                ],
              }
            : c
        ),
      };
    });
    notify(`Moved candidate to ${stage}`, 'success');
  };

  const addCandidateNote = (candidateId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      candidates: prev.candidates.map((c) =>
        c.id === candidateId
          ? {
              ...c,
              notes: [
                {
                  id: `n-${Date.now()}`,
                  author: currentUser?.name || 'Recruiter',
                  text: trimmed,
                  createdAt: `Today ${nowTime()}`,
                },
                ...c.notes,
              ],
            }
          : c
      ),
    }));
    notify('Note saved to candidate profile', 'success');
  };

  const addCandidateComm = (
    candidateId: string,
    channel: 'Phone' | 'Email' | 'SMS' | 'LinkedIn' | 'Zoom',
    summary: string
  ) => {
    if (!summary.trim()) return;
    setState((prev) => ({
      ...prev,
      candidates: prev.candidates.map((c) =>
        c.id === candidateId
          ? {
              ...c,
              communications: [
                {
                  id: `cm-${Date.now()}`,
                  channel,
                  direction: 'Outbound',
                  summary: summary.trim(),
                  by: currentUser?.name || 'Recruiter',
                  at: `Today ${nowTime()}`,
                },
                ...c.communications,
              ],
            }
          : c
      ),
    }));
    notify(`${channel} communication logged`, 'success');
  };

  const updateCandidateProfile = (candidateId: string, patch: Partial<Candidate>) => {
    setState((prev) => ({
      ...prev,
      candidates: prev.candidates.map((c) => {
        if (c.id !== candidateId) return c;
        const changes = Object.entries(patch)
          .filter(([k, v]) => typeof v === 'string' && v !== c[k as keyof Candidate])
          .map(([k, v], i) => ({
            id: `pc-${Date.now()}-${i}`,
            field: k,
            previousValue: String(c[k as keyof Candidate] ?? ''),
            newValue: String(v ?? ''),
            changedBy: currentUser?.name || 'Recruiter',
            changedAt: `Today ${nowTime()}`,
          }));
        return {
          ...c,
          ...patch,
          profileUpdated: new Date().toISOString().slice(0, 10),
          profileChanges: [...changes, ...c.profileChanges],
        };
      }),
      // Sync edited candidate profile fields across linked Sales & Recruitment submissions
      submissions: prev.submissions.map((s) => {
        if (s.candidateId !== candidateId) return s;
        return {
          ...s,
          ...(patch.name ? {candidateName: patch.name} : {}),
          ...(patch.location ? {location: patch.location} : {}),
          ...(patch.workAuthorization ? {visa: patch.workAuthorization} : {}),
          ...(patch.educationLevel ? {education: patch.educationLevel} : {}),
          ...(patch.expectedRate ? {expectedSalary: patch.expectedRate} : {}),
          ...(patch.ssnLast4 !== undefined ? {ssnLast4: patch.ssnLast4} : {}),
          ...(patch.dobMmDd !== undefined ? {dobMmDd: patch.dobMmDd} : {}),
          ...(patch.supportingDocuments ? {supportingDocuments: patch.supportingDocuments} : {}),
        };
      }),
      interviews: patch.name
        ? prev.interviews.map((it) =>
            it.candidateId === candidateId ? {...it, candidateName: patch.name!} : it
          )
        : prev.interviews,
    }));
    notify('Candidate profile updated & synced', 'success');
  };

  const addCandidate = (candidate: Candidate) => {
    setState((prev) => ({...prev, candidates: [candidate, ...prev.candidates]}));
    notify(`${candidate.name} added to Candidate Database`, 'success');
  };

  const recordDownload = (candidate: Candidate, fileName: string, format: string) => {
    setState((prev) => ({
      ...prev,
      downloadHistory: [
        {
          id: `dh-${Date.now()}`,
          candidateId: candidate.id,
          candidateName: candidate.name,
          fileName,
          format,
          board: candidate.boardSource,
          downloadedAt: `Today ${nowTime()}`,
        },
        ...prev.downloadHistory,
      ],
    }));
    notify(`Downloaded ${fileName}`, 'success');
  };

  const recordSearch = (
    board: JobBoardKey,
    query: string,
    location: string,
    count: number
  ) => {
    if (!query.trim() && !location.trim()) return;
    setState((prev) => ({
      ...prev,
      searchHistory: [
        {
          id: `sh-${Date.now()}`,
          board,
          query: query.trim() || 'All candidates',
          location: location.trim() || 'Any location',
          resultsCount: count,
          runAt: `Today ${nowTime()}`,
        },
        ...prev.searchHistory.slice(0, 29),
      ],
    }));
  };

  // Requirements CRUD
  const addRequirement = (req: JobRequirement) => {
    setState((prev) => ({
      ...prev,
      requirements: [req, ...prev.requirements],
      auditLogs: appendAudit(prev, 'Job Requirements', 'Created', `${req.code} — ${req.title}`),
      automationLogs: appendAutomation(
        prev,
        `Requirement ${req.code} (${req.title}) created for ${req.client}`
      ),
      notifications: appendNotification(
        prev,
        `New Job Requirement: ${req.code}`,
        `${req.title} at ${req.sendClientToRecruiter === false ? 'Confidential Client' : req.client} (${req.location}) is ${req.status === 'Open' ? 'open for sourcing' : 'pending approval'}.`,
        'sales',
        'my-requirements'
      ),
    }));
    notify(`Created ${req.code}`, 'success');
  };

  const updateRequirement = (id: string, patch: Partial<JobRequirement>) => {
    setState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) => (r.id === id ? {...r, ...patch} : r)),
      auditLogs: appendAudit(prev, 'Job Requirements', 'Updated', patch.title || id),
    }));
    notify('Job requirement updated', 'success');
  };

  const deleteRequirement = (id: string) => {
    setState((prev) => {
      const target = prev.requirements.find((r) => r.id === id);
      return {
        ...prev,
        requirements: prev.requirements.filter((r) => r.id !== id),
        auditLogs: appendAudit(
          prev,
          'Job Requirements',
          'Deleted',
          target ? `${target.code} — ${target.title}` : id
        ),
      };
    });
    notify('Requirement deleted', 'warning');
  };

  const approveAndSyncRequirement = (reqId: string) => {
    setState((prev) => {
      const target = prev.requirements.find((r) => r.id === reqId);
      if (!target) return prev;
      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === reqId ? {...r, status: 'Open', syncedToRecruitment: true} : r
        ),
        auditLogs: appendAudit(prev, 'Job Requirements', 'Approved', target.code),
        automationLogs: appendAutomation(
          prev,
          `Requirement ${target.code} approved & synced to Recruitment Assigned Jobs`
        ),
        notifications: appendNotification(
          prev,
          `Approved & Synced: ${target.code}`,
          `${target.title} (${target.sendClientToRecruiter === false ? 'Confidential Client' : target.client}) is now Open in Recruitment My Jobs.`,
          'sales',
          'my-requirements'
        ),
      };
    });
    notify('Approved & synced to Recruitment My Jobs', 'success');
  };

  // Submissions CRUD
  const addSubmission = (sub: SubmissionRecord) => {
    const isSalesQueue =
      sub.status === 'Submitted to Sales' || sub.status === 'Pending Sales Review';
    const stamp = `Today ${nowTime()}`;
    const initialSub: SubmissionRecord = {
      ...sub,
      forwardedToSalesAt: sub.forwardedToSalesAt || (isSalesQueue ? stamp : undefined),
      activityHistory: sub.activityHistory?.length
        ? sub.activityHistory
        : [
            {
              id: `act-${Date.now()}`,
              text: isSalesQueue
                ? `Confirmed & submitted by ${sub.recruiter} — forwarded to Sales Dashboard for ${sub.reqCode} (${sub.client})`
                : `Submitted by ${sub.recruiter} for ${sub.reqCode} (${sub.client})`,
              by: sub.recruiter,
              designation: 'Recruiter',
              category: 'Candidate Submission',
              currentStatus: sub.status,
              at: stamp,
            },
          ],
    };
    setState((prev) => ({
      ...prev,
      submissions: [initialSub, ...prev.submissions],
      candidates: prev.candidates.map((c) =>
        c.id === sub.candidateId ? {...c, stage: 'Submitted'} : c
      ),
      requirements: prev.requirements.map((r) =>
        r.id === sub.reqId ? {...r, submissionsCount: r.submissionsCount + 1} : r
      ),
      auditLogs: appendAudit(
        prev,
        'All Submissions',
        'Created',
        `${sub.candidateName} → ${sub.reqCode} (${sub.status})`
      ),
      automationLogs: appendAutomation(
        prev,
        isSalesQueue
          ? `Forwarded to Sales Dashboard: ${sub.candidateName} → ${sub.reqCode}`
          : `Submission synced: ${sub.candidateName} → ${sub.reqCode}`
      ),
      notifications: appendNotification(
        prev,
        isSalesQueue
          ? `Submitted to Sales: ${sub.candidateName}`
          : `New Submission: ${sub.candidateName}`,
        isSalesQueue
          ? `${sub.recruiter} completed verification and submitted ${sub.candidateName} for ${sub.reqTitle} (${sub.client}). Ready for Sales review & client submission.`
          : `${sub.recruiter} submitted ${sub.candidateName} for ${sub.reqTitle} (${sub.client}).`,
        'submission',
        'all-submissions'
      ),
    }));
    notify(
      isSalesQueue
        ? `Submitted to Sales — forwarded ${sub.candidateName} to Sales Dashboard`
        : `Submitted ${sub.candidateName} for ${sub.reqCode}`,
      'success'
    );
  };

  const updateSubmission = (id: string, patch: Partial<SubmissionRecord>) => {
    setState((prev) => {
      const existing = prev.submissions.find((s) => s.id === id);
      const nextStatus = patch.status ?? existing?.status;
      const mappedStage = nextStatus ? mapSubmissionToStage(nextStatus) : null;
      return {
        ...prev,
        submissions: prev.submissions.map((s) => {
          if (s.id !== id) return s;
          const nextHistory =
            patch.activityHistory ??
            (patch.status && patch.status !== s.status
              ? [
                  {
                    id: `act-${Date.now()}`,
                    text: `Status changed: ${s.status} → ${patch.status}`,
                    by: currentUser?.name || 'System',
                    designation: currentUser?.role || 'System',
                    previousStatus: s.status,
                    currentStatus: patch.status,
                    at: `Today ${nowTime()}`,
                  },
                  ...(s.activityHistory || []),
                ]
              : s.activityHistory);
          return {...s, ...patch, activityHistory: nextHistory};
        }),
        candidates:
          existing && mappedStage
            ? prev.candidates.map((c) =>
                c.id === existing.candidateId
                  ? {
                      ...c,
                      stage: mappedStage,
                      ...(patch.rejectionReason ? {rejectionReason: patch.rejectionReason} : {}),
                    }
                  : c
              )
            : prev.candidates,
        auditLogs: appendAudit(prev, 'All Submissions', 'Updated', patch.candidateName || existing?.candidateName || id),
        notifications:
          existing && (patch.status || patch.feedback)
            ? appendNotification(
                prev,
                `Submission Updated: ${existing.candidateName}`,
                patch.status
                  ? `${existing.reqCode} moved to ${patch.status}${patch.feedback ? ` — ${patch.feedback}` : ''}.`
                  : `Feedback updated on ${existing.reqCode}.`,
                'submission',
                'my-submissions'
              )
            : prev.notifications,
      };
    });
    notify('Submission updated & synced', 'success');
  };

  const deleteSubmission = (id: string) => {
    setState((prev) => ({
      ...prev,
      submissions: prev.submissions.filter((s) => s.id !== id),
      auditLogs: appendAudit(prev, 'All Submissions', 'Deleted', id),
    }));
    notify('Submission deleted', 'warning');
  };

  const parseHourlyRate = (raw?: string): number => {
    if (!raw) return 0;
    const match = raw.replace(/,/g, '').match(/\d+(\.\d+)?/);
    return match ? Number(match[0]) : 0;
  };

  const buildAutoOfferIfMissing = (
    prev: PersistedState,
    params: {
      candidateId: string;
      candidateName: string;
      reqCode: string;
      reqTitle: string;
      client: string;
      notes?: string;
      sourceLabel: string;
    }
  ): OfferRecord | null => {
    const alreadyExists = prev.offers.some(
      (o) =>
        o.candidateId === params.candidateId &&
        ((params.reqCode && o.reqCode === params.reqCode) ||
          (params.client && o.client === params.client))
    );
    if (alreadyExists) return null;

    const linkedSub = prev.submissions.find(
      (s) =>
        s.candidateId === params.candidateId &&
        ((params.reqCode && s.reqCode === params.reqCode) ||
          (params.client && s.client === params.client))
    );
    const linkedReq = prev.requirements.find(
      (r) => params.reqCode && r.code === params.reqCode
    );
    const linkedCand = prev.candidates.find((c) => c.id === params.candidateId);

    const offeredPayRate =
      linkedSub?.offeredSalary ||
      linkedSub?.payRate ||
      linkedSub?.expectedSalary ||
      linkedCand?.expectedRate ||
      linkedReq?.payRate ||
      '';
    const billRate = linkedSub?.billRate || linkedReq?.billRate || '';
    const payNum = parseHourlyRate(offeredPayRate);
    const billNum = parseHourlyRate(billRate);
    const marginPerHour = billNum > 0 && payNum > 0 ? Math.max(0, billNum - payNum) : 0;
    const today = new Date().toISOString().slice(0, 10);
    const offerCode = `OFF-${new Date().getFullYear()}-${String(prev.offers.length + 101).padStart(3, '0')}`;

    return {
      id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      offerCode,
      candidateId: params.candidateId,
      candidateName: params.candidateName,
      reqCode: params.reqCode,
      reqTitle: params.reqTitle,
      offeredDesignation: params.reqTitle,
      client: params.client,
      offeredPayRate,
      billRate,
      expectedCtc: linkedSub?.expectedSalary || linkedCand?.currentSalary || '',
      marginPerHour,
      startDate: '',
      noticePeriod: linkedCand?.availability || '',
      approvalStatus: 'Pending Approval',
      candidateResponse: 'Awaiting',
      status: 'Draft',
      sentAt: today,
      notes: params.notes || `Auto-moved from ${params.sourceLabel} (Selected)`,
      activityHistory: [
        {
          id: `act-auto-off-${Date.now()}`,
          text: `Auto-moved to Offer Management after Selected status (${params.sourceLabel})`,
          by: currentUser?.name || 'System',
          designation: currentUser?.role || 'System',
          category: 'Offer Management',
          previousStatus: 'Selected',
          currentStatus: 'Draft',
          remarks: params.notes,
          source: 'System',
          verification: 'Pending',
          at: `Today ${nowTime()}`,
        },
      ],
    };
  };

  const updateSubmissionStatus = (
    subId: string,
    status: SubmissionRecord['status'],
    feedback?: string
  ) => {
    setState((prev) => {
      const existing = prev.submissions.find((s) => s.id === subId);
      const mappedStage = mapSubmissionToStage(status);
      const autoOffer =
        existing && status === 'Selected'
          ? buildAutoOfferIfMissing(prev, {
              candidateId: existing.candidateId,
              candidateName: existing.candidateName,
              reqCode: existing.reqCode,
              reqTitle: existing.reqTitle,
              client: existing.client,
              notes: feedback,
              sourceLabel: 'Submission',
            })
          : null;
      return {
        ...prev,
        submissions: prev.submissions.map((s) =>
          s.id === subId
            ? {
                ...s,
                status,
                feedback: feedback ?? s.feedback,
                rejectionReason: status === 'Rejected' ? feedback ?? s.rejectionReason : s.rejectionReason,
                activityHistory: [
                  {
                    id: `act-${Date.now()}`,
                    text: `Status changed: ${s.status} → ${status}${feedback ? ` (${feedback})` : ''}`,
                    by: currentUser?.name || 'System',
                    designation: currentUser?.role || 'System',
                    previousStatus: s.status,
                    currentStatus: status,
                    remarks: feedback,
                    at: `Today ${nowTime()}`,
                  },
                  ...(s.activityHistory || []),
                ],
              }
            : s
        ),
        offers: autoOffer ? [autoOffer, ...prev.offers] : prev.offers,
        candidates:
          existing && mappedStage
            ? prev.candidates.map((c) =>
                c.id === existing.candidateId
                  ? {
                      ...c,
                      stage: mappedStage,
                      rejectionReason:
                        status === 'Rejected' ? feedback ?? c.rejectionReason : c.rejectionReason,
                    }
                  : c
              )
            : prev.candidates,
        auditLogs: appendAudit(
          prev,
          'All Submissions',
          'Status Changed',
          `${existing?.candidateName || subId} → ${status}`
        ),
        automationLogs: autoOffer
          ? appendAutomation(
              prev,
              `Auto-moved Selected candidate to Offer Management: ${autoOffer.candidateName} (${autoOffer.offerCode})`
            )
          : prev.automationLogs,
        notifications: existing
          ? appendNotification(
              prev,
              autoOffer
                ? `Moved to Offer Management: ${existing.candidateName}`
                : `Submission ${status}: ${existing.candidateName}`,
              autoOffer
                ? `${existing.candidateName} was marked Selected and auto-added to Offer Management (${autoOffer.offerCode}).`
                : `${existing.reqCode} (${existing.client}) updated to ${status}.`,
              autoOffer ? 'offer' : 'submission',
              autoOffer ? 'offer-management' : 'my-submissions'
            )
          : prev.notifications,
      };
    });
    notify(
      status === 'Selected'
        ? 'Submission marked Selected & moved to Offer Management'
        : `Submission updated to ${status}`,
      'success'
    );
  };

  // Interviews CRUD
  const addInterview = (item: InterviewRecord) => {
    setState((prev) => ({
      ...prev,
      interviews: [item, ...prev.interviews],
      candidates: prev.candidates.map((c) =>
        c.id === item.candidateId ? {...c, stage: 'Interview'} : c
      ),
      submissions: prev.submissions.map((s) =>
        s.candidateId === item.candidateId && (s.reqCode === item.reqCode || s.client === item.client)
          ? {
              ...s,
              status: 'Interview Scheduled',
              activityHistory: [
                {
                  id: `act-${Date.now()}`,
                  text: `Interview scheduled (${item.interviewCode || item.id}): ${item.round} on ${item.date} at ${item.time}${item.timezone ? ` ${item.timezone}` : ''} (${item.interviewMode || item.format})`,
                  by: currentUser?.name || 'Sales Executive',
                  designation: currentUser?.role || 'Sales Executive',
                  category: 'Interview Scheduling',
                  previousStatus: s.status,
                  currentStatus: 'Interview Scheduled',
                  remarks: item.remarks || item.instructions,
                  at: `Today ${nowTime()}`,
                },
                ...(s.activityHistory || []),
              ],
            }
          : s
      ),
      auditLogs: appendAudit(
        prev,
        'Interviews',
        'Created',
        `${item.candidateName} — ${item.round}`
      ),
      automationLogs: appendAutomation(
        prev,
        `Interview synced: ${item.candidateName} — ${item.round} (${item.date})`
      ),
      notifications: appendNotification(
        prev,
        `Interview Scheduled: ${item.candidateName}`,
        `${item.round} (${item.interviewCode || item.id}) for ${item.reqTitle} (${item.client}) on ${item.date} at ${item.time}${item.timezone ? ` ${item.timezone}` : ''}. Notified candidate, ${item.recruiterName || 'Recruiter'}, and ${item.assignedEmployee || currentUser?.name || 'Sales Executive'}.`,
        'interview',
        'interview-management'
      ),
      calendarEvents: [
        {
          id: `cal-${Date.now()}`,
          title: `${item.candidateName} — ${item.round} (${item.interviewCode || 'INT'})`,
          date: item.date,
          time: item.timezone ? `${item.time} ${item.timezone}` : item.time,
          duration: '60m',
          type: 'Interview',
          attendees: `${item.candidateName}, ${item.interviewer}${item.clientPocName ? `, ${item.clientPocName}` : ''}`,
          location: item.meetingLink || item.interviewMode || item.format,
        },
        ...prev.calendarEvents,
      ],
    }));
    notify(`Interview scheduled & synced for ${item.candidateName}`, 'success');
  };

  const updateInterview = (id: string, patch: Partial<InterviewRecord>) => {
    const preExisting = state.interviews.find((it) => it.id === id);
    const willBeRejected =
      (patch.status ?? preExisting?.status) === 'Rejected' ||
      (patch.selectionStatus ?? preExisting?.selectionStatus) === 'Rejected' ||
      (patch.outcome ?? preExisting?.outcome) === 'Rejected' ||
      (patch.clientFeedbackResult ?? preExisting?.clientFeedbackResult) === 'Rejected';
    const willBeSelected =
      !willBeRejected &&
      ((patch.status ?? preExisting?.status) === 'Selected' ||
        (patch.selectionStatus ?? preExisting?.selectionStatus) === 'Selected' ||
        (patch.outcome ?? preExisting?.outcome) === 'Passed' ||
        (patch.clientFeedbackResult ?? preExisting?.clientFeedbackResult) === 'Selected');
    const offerAlreadyExists =
      !!preExisting &&
      state.offers.some(
        (o) =>
          o.candidateId === preExisting.candidateId &&
          ((preExisting.reqCode && o.reqCode === preExisting.reqCode) ||
            (preExisting.client && o.client === preExisting.client))
      );

    setState((prev) => {
      const existing = prev.interviews.find((it) => it.id === id);
      const nextStatus = patch.status ?? existing?.status;
      const nextOutcome = patch.outcome ?? existing?.outcome;
      const nextSelection = patch.selectionStatus ?? existing?.selectionStatus;
      const nextClientFeedback = patch.clientFeedbackResult ?? existing?.clientFeedbackResult;
      const isRejected =
        nextStatus === 'Rejected' ||
        nextSelection === 'Rejected' ||
        nextOutcome === 'Rejected' ||
        nextClientFeedback === 'Rejected';
      const isSelected =
        !isRejected &&
        (nextStatus === 'Selected' ||
          nextSelection === 'Selected' ||
          nextOutcome === 'Passed' ||
          nextClientFeedback === 'Selected');
      const label = existing?.candidateName || patch.candidateName || id;
      const nextRound =
        patch.round?.trim() ||
        patch.additionalInterviewRequest?.round?.trim() ||
        existing?.round ||
        '';
      const roundChanged = Boolean(existing?.round && nextRound && nextRound !== existing.round);
      const rejectionReasonText = isRejected
        ? patch.clientFeedbackComments ||
          patch.remarks ||
          patch.feedback ||
          existing?.clientFeedbackComments ||
          existing?.remarks ||
          existing?.feedback ||
          'Rejected after interview'
        : undefined;

      const autoOffer =
        existing && isSelected
          ? buildAutoOfferIfMissing(prev, {
              candidateId: existing.candidateId,
              candidateName: existing.candidateName,
              reqCode: existing.reqCode,
              reqTitle: existing.reqTitle,
              client: existing.client,
              notes:
                patch.clientFeedbackComments ||
                patch.remarks ||
                patch.feedback ||
                existing.clientFeedbackComments ||
                existing.feedback,
              sourceLabel: `Interview (${nextRound})`,
            })
          : null;

      return {
        ...prev,
        interviews: prev.interviews.map((it) =>
          it.id === id
            ? {
                ...it,
                ...patch,
                round: nextRound || it.round,
                activityHistory:
                  patch.activityHistory ?? [
                    {
                      id: `act-${Date.now()}`,
                      text: `Updated by ${currentUser?.name || 'Sales Team'}: ${roundChanged ? `${it.round} → ${nextRound}` : nextRound}${nextOutcome ? ` · Result: ${nextSelection && nextSelection !== 'Pending' ? nextSelection : nextOutcome}` : ''}`,
                      by: currentUser?.name || 'Sales Team',
                      designation: currentUser?.role || 'Sales Team',
                      previousStatus: it.status,
                      currentStatus: patch.status ?? it.status,
                      source: 'Manual',
                      verification: patch.verificationStatus ?? 'Verified',
                      at: `Today ${nowTime()}`,
                    },
                    ...(it.activityHistory || []),
                  ],
              }
            : it
        ),
        offers: autoOffer ? [autoOffer, ...prev.offers] : prev.offers,
        // Sync Sales interview result back to linked Submission & Candidate pipeline stage
        submissions: existing
          ? prev.submissions.map((s) =>
              s.candidateId === existing.candidateId &&
              (s.reqCode === existing.reqCode || s.client === existing.client)
                ? {
                    ...s,
                    status: isRejected
                      ? 'Rejected'
                      : isSelected
                      ? 'Selected'
                      : patch.status === 'Completed'
                      ? 'Interview Completed'
                      : patch.status === 'Feedback Pending'
                      ? 'Feedback Pending'
                      : patch.status === 'On Hold'
                      ? 'On Hold'
                      : patch.status === 'Rescheduled'
                      ? 'Interview Scheduled'
                      : s.status,
                    rejectionReason: isRejected
                      ? rejectionReasonText
                      : s.rejectionReason,
                    activityHistory: [
                      {
                        id: `act-iv-${Date.now()}`,
                        text: roundChanged
                          ? `Current Round updated: ${existing.round} → ${nextRound}${patch.date ? ` (${patch.date}${patch.time ? ` ${patch.time}` : ''})` : ''}`
                          : `Interview ${patch.status === 'Rescheduled' ? 'rescheduled' : patch.status === 'Completed' ? 'completed' : 'updated'} (${nextRound}) — ${isRejected ? `Rejected — moved to Rejected Candidates (${rejectionReasonText})` : isSelected ? 'Selected — moved to Offer Management' : patch.status || existing.status}`,
                        by: currentUser?.name || 'Sales Team',
                        designation: currentUser?.role || 'Sales Team',
                        category: patch.status === 'Rescheduled' ? 'Interview Rescheduling' : 'Interview Update',
                        previousStatus: s.status,
                        currentStatus: isRejected
                          ? 'Rejected'
                          : isSelected
                          ? 'Selected'
                          : patch.status === 'Completed'
                          ? 'Interview Completed'
                          : patch.status === 'Feedback Pending'
                          ? 'Feedback Pending'
                          : patch.status === 'On Hold'
                          ? 'On Hold'
                          : s.status,
                        at: `Today ${nowTime()}`,
                      },
                      ...(s.activityHistory || []),
                    ],
                  }
                : s
            )
          : prev.submissions,
        candidates: existing
          ? prev.candidates.map((c) => {
              if (c.id !== existing.candidateId) return c;
              if (isRejected) {
                return {
                  ...c,
                  stage: 'Rejected',
                  rejectionReason: rejectionReasonText,
                };
              }
              if (isSelected) return {...c, stage: 'Offer'};
              return c;
            })
          : prev.candidates,
        auditLogs: appendAudit(prev, 'Interviews', 'Updated', `${label} (${nextRound})`),
        automationLogs: appendAutomation(
          prev,
          autoOffer
            ? `Auto-moved Selected candidate to Offer Management: ${label} (${autoOffer.offerCode})`
            : isRejected
            ? `Auto-moved Rejected candidate to Rejected Candidates: ${label} (${rejectionReasonText})`
            : `Interview result synced to Recruitment: ${label} — ${isSelected ? 'Selected / Passed' : patch.status || existing?.status}`
        ),
        notifications: appendNotification(
          prev,
          autoOffer
            ? `Moved to Offer Management: ${label}`
            : isRejected
            ? `Moved to Rejected Candidates: ${label}`
            : patch.status === 'Rescheduled'
            ? `Interview Rescheduled: ${label}`
            : `Interview Updated: ${label}`,
          autoOffer
            ? `${label} was marked Selected (${nextRound}) and automatically added to Offer Management (${autoOffer.offerCode}).`
            : isRejected
            ? `${label} was marked Rejected (${nextRound}) and automatically moved to Rejected Candidates.`
            : `${nextRound} (${isSelected ? 'Passed / Selected' : patch.status || existing?.status}) updated by ${currentUser?.name || 'Sales Team'}.`,
          autoOffer ? 'offer' : 'interview',
          autoOffer
            ? 'offer-management'
            : isRejected
            ? 'rejected-candidates'
            : 'interview-management'
        ),
      };
    });
    notify(
      willBeSelected && !offerAlreadyExists
        ? 'Candidate marked Selected & auto-moved to Offer Management'
        : willBeRejected
        ? 'Candidate marked Rejected & auto-moved to Rejected Candidates'
        : 'Interview updated & synced to Recruitment',
      'success'
    );
  };

  const deleteInterview = (id: string) => {
    setState((prev) => ({
      ...prev,
      interviews: prev.interviews.filter((it) => it.id !== id),
      auditLogs: appendAudit(prev, 'Interviews', 'Deleted', id),
    }));
    notify('Interview removed', 'warning');
  };

  // Offers CRUD
  const addOffer = (item: OfferRecord) => {
    setState((prev) => ({
      ...prev,
      offers: [item, ...prev.offers],
      candidates: prev.candidates.map((c) =>
        c.id === item.candidateId ? {...c, stage: 'Offer'} : c
      ),
      submissions: prev.submissions.map((s) =>
        s.candidateId === item.candidateId && (s.reqCode === item.reqCode || s.client === item.client)
          ? {
              ...s,
              status: item.status === 'Draft' ? 'Offer in Progress' : 'Offered',
              offeredSalary: item.offeredPayRate,
              activityHistory: [
                {
                  id: `act-off-${Date.now()}`,
                  text: `Offer ${item.status === 'Draft' ? 'preparation started' : 'released'}: ${item.offeredPayRate} (${item.client})`,
                  by: currentUser?.name || 'Sales Team',
                  designation: currentUser?.role || 'Sales Team',
                  category: 'Offer Release',
                  previousStatus: s.status,
                  currentStatus: item.status === 'Draft' ? 'Offer in Progress' : 'Offered',
                  at: `Today ${nowTime()}`,
                },
                ...(s.activityHistory || []),
              ],
            }
          : s
      ),
      auditLogs: appendAudit(prev, 'Offer Management', 'Created', item.candidateName),
      notifications: appendNotification(
        prev,
        `Offer Released: ${item.candidateName}`,
        `${item.offeredPayRate} offer created for ${item.reqTitle} (${item.client}).`,
        'offer',
        'offered-candidates'
      ),
    }));
    notify(`Offer created & synced for ${item.candidateName}`, 'success');
  };

  const updateOffer = (id: string, patch: Partial<OfferRecord>) => {
    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) => (o.id === id ? {...o, ...patch} : o)),
      auditLogs: appendAudit(prev, 'Offer Management', 'Updated', patch.candidateName || id),
    }));
    notify('Offer updated', 'success');
  };

  const deleteOffer = (id: string) => {
    setState((prev) => ({
      ...prev,
      offers: prev.offers.filter((o) => o.id !== id),
      auditLogs: appendAudit(prev, 'Offer Management', 'Deleted', id),
    }));
    notify('Offer deleted', 'warning');
  };

  const updateOfferStatus = (id: string, status: OfferRecord['status']) => {
    setState((prev) => {
      const target = prev.offers.find((o) => o.id === id);
      return {
        ...prev,
        offers: prev.offers.map((o) => (o.id === id ? {...o, status} : o)),
        submissions: target
          ? prev.submissions.map((s) =>
              s.candidateId === target.candidateId &&
              (s.reqCode === target.reqCode || s.client === target.client)
                ? {
                    ...s,
                    status:
                      status === 'Accepted'
                        ? 'Offer Accepted'
                        : status === 'Declined'
                        ? 'Rejected'
                        : status === 'Extended'
                        ? 'Offered'
                        : s.status,
                    activityHistory: [
                      {
                        id: `act-ofs-${Date.now()}`,
                        text: `Offer status updated to ${status}`,
                        by: currentUser?.name || 'System',
                        designation: currentUser?.role || 'System',
                        category: status === 'Accepted' ? 'Offer Accepted' : 'Offer Update',
                        previousStatus: s.status,
                        currentStatus:
                          status === 'Accepted'
                            ? 'Offer Accepted'
                            : status === 'Declined'
                            ? 'Rejected'
                            : status === 'Extended'
                            ? 'Offered'
                            : s.status,
                        at: `Today ${nowTime()}`,
                      },
                      ...(s.activityHistory || []),
                    ],
                  }
                : s
            )
          : prev.submissions,
        candidates: target
          ? prev.candidates.map((c) => {
              if (c.id !== target.candidateId) return c;
              if (status === 'Accepted') return {...c, stage: 'Placed'};
              if (status === 'Declined') return {...c, stage: 'Rejected'};
              return c;
            })
          : prev.candidates,
        auditLogs: appendAudit(prev, 'Offer Management', 'Status Changed', `${target?.candidateName || id} → ${status}`),
        notifications: target
          ? appendNotification(
              prev,
              `Offer ${status}: ${target.candidateName}`,
              `${target.reqCode} (${target.client}) offer marked as ${status}.`,
              'offer',
              'offered-candidates'
            )
          : prev.notifications,
      };
    });
    notify(`Offer status updated to ${status}`, 'success');
  };

  const convertOfferToPlacement = (offerId: string) => {
    setState((prev) => {
      const offer = prev.offers.find((o) => o.id === offerId);
      if (!offer) return prev;
      const billNum = Number(offer.billRate.replace(/[^0-9.]/g, '')) || 115;
      const payNum = Number(offer.offeredPayRate.replace(/[^0-9.]/g, '')) || 85;
      const spread = Math.max(0, billNum - payNum);
      const plc: PlacementRecord = {
        id: `plc-${Date.now()}`,
        placementCode: `PLC-2026-0${Math.floor(45 + Math.random() * 50)}`,
        candidateId: offer.candidateId,
        candidateName: offer.candidateName,
        reqCode: offer.reqCode,
        reqTitle: offer.reqTitle,
        designation: offer.offeredDesignation || offer.reqTitle,
        client: offer.client,
        recruiter: currentUser?.name || 'Nick',
        salesRep: 'Sophia Martinez',
        startDate: offer.startDate,
        billRate: billNum,
        payRate: payNum,
        annualCtc: payNum * 2080,
        placementFee: Math.round(spread * 2000 * 0.2),
        spreadPerHour: spread,
        contractMonths: 12,
        replacementPeriod: '90 days',
        guaranteePeriod: '90 days',
        invoiceStatus: 'Not Invoiced',
        paymentStatus: 'Pending',
        placementStatus: 'Active',
        onboardingStatus: 'Background Check',
        totalProjectedMargin: spread * 2000,
      };
      return {
        ...prev,
        offers: prev.offers.map((o) =>
          o.id === offerId ? {...o, status: 'Accepted', candidateResponse: 'Accepted'} : o
        ),
        placements: [plc, ...prev.placements],
        submissions: prev.submissions.map((s) =>
          s.candidateId === offer.candidateId &&
          (s.reqCode === offer.reqCode || s.client === offer.client)
            ? {
                ...s,
                status: 'Placed',
                activityHistory: [
                  {
                    id: `act-plc-${Date.now()}`,
                    text: `Joining & placement confirmed at ${offer.client} (Start: ${offer.startDate})`,
                    by: currentUser?.name || 'System',
                    designation: currentUser?.role || 'System',
                    category: 'Placement Confirmation',
                    previousStatus: s.status,
                    currentStatus: 'Placed',
                    at: `Today ${nowTime()}`,
                  },
                  ...(s.activityHistory || []),
                ],
              }
            : s
        ),
        candidates: prev.candidates.map((c) =>
          c.id === offer.candidateId ? {...c, stage: 'Placed'} : c
        ),
        auditLogs: appendAudit(prev, 'All Placements', 'Converted', offer.candidateName),
        automationLogs: appendAutomation(
          prev,
          `Placement finalized: ${offer.candidateName} started at ${offer.client}`
        ),
        notifications: appendNotification(
          prev,
          `Placement Confirmed: ${offer.candidateName}`,
          `Candidate joining verified & placement completed at ${offer.client} for ${offer.reqTitle} (Start: ${offer.startDate}).`,
          'offer',
          'my-placements'
        ),
      };
    });
    notify('Offer converted to active Placement & synced!', 'success');
  };

  // Placements CRUD
  const addPlacement = (item: PlacementRecord) => {
    setState((prev) => ({
      ...prev,
      placements: [item, ...prev.placements],
      auditLogs: appendAudit(prev, 'All Placements', 'Created', item.candidateName),
    }));
    notify(`Placement added: ${item.candidateName}`, 'success');
  };

  const updatePlacement = (id: string, patch: Partial<PlacementRecord>) => {
    setState((prev) => ({
      ...prev,
      placements: prev.placements.map((p) => (p.id === id ? {...p, ...patch} : p)),
      auditLogs: appendAudit(prev, 'All Placements', 'Updated', patch.candidateName || id),
    }));
    notify('Placement updated', 'success');
  };

  const deletePlacement = (id: string) => {
    setState((prev) => ({
      ...prev,
      placements: prev.placements.filter((p) => p.id !== id),
      auditLogs: appendAudit(prev, 'All Placements', 'Deleted', id),
    }));
    notify('Placement deleted', 'warning');
  };

  // Follow-ups CRUD
  const addFollowUp = (item: FollowUpRecord) => {
    setState((prev) => ({
      ...prev,
      followUps: [item, ...prev.followUps],
      auditLogs: appendAudit(prev, 'Follow-ups', 'Created', item.title),
    }));
    notify('Follow-up scheduled', 'success');
  };

  const updateFollowUp = (id: string, patch: Partial<FollowUpRecord>) => {
    setState((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) => (f.id === id ? {...f, ...patch} : f)),
      auditLogs: appendAudit(prev, 'Follow-ups', 'Updated', patch.title || id),
    }));
    notify('Follow-up updated', 'success');
  };

  const deleteFollowUp = (id: string) => {
    setState((prev) => ({
      ...prev,
      followUps: prev.followUps.filter((f) => f.id !== id),
      auditLogs: appendAudit(prev, 'Follow-ups', 'Deleted', id),
    }));
    notify('Follow-up deleted', 'warning');
  };

  const addTask = (item: TaskRecord) => {
    setState((prev) => ({...prev, tasks: [item, ...prev.tasks]}));
    notify('Task added', 'success');
  };

  const toggleTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? {...t, done: !t.done} : t)),
    }));
  };

  const sendEmail = (msg: Omit<EmailMessage, 'id' | 'time' | 'folder' | 'read'>) => {
    setState((prev) => ({
      ...prev,
      emails: [
        {...msg, id: `em-${Date.now()}`, time: nowTime(), folder: 'sent', read: true},
        ...prev.emails,
      ],
    }));
    notify(`Email sent to ${msg.to}`, 'success');
  };

  const markEmailRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      emails: prev.emails.map((e) => (e.id === id ? {...e, read: true} : e)),
    }));
  };

  const addCalendarEvent = (ev: CalendarEvent) => {
    setState((prev) => ({...prev, calendarEvents: [ev, ...prev.calendarEvents]}));
    notify(`Added "${ev.title}" to calendar`, 'success');
  };

  const markNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === id ? {...n, read: true} : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({...n, read: true})),
    }));
    notify('All notifications marked read', 'info');
  };

  const completeTrainingModule = (id: string, passed: boolean) => {
    setState((prev) => ({
      ...prev,
      trainingModules: prev.trainingModules.map((m) =>
        m.id === id
          ? {...m, progress: passed ? 100 : Math.max(m.progress, 60), quizPassed: passed}
          : m
      ),
    }));
    notify(
      passed ? 'Module quiz passed — 100% complete!' : 'Keep reviewing and try again',
      passed ? 'success' : 'warning'
    );
  };

  // Leads CRUD
  const addLead = (lead: SalesLead) => {
    setState((prev) => ({
      ...prev,
      leads: [lead, ...prev.leads],
      auditLogs: appendAudit(prev, 'Lead Management', 'Created', lead.companyName),
      automationLogs: appendAutomation(prev, `New lead "${lead.companyName}" added`),
    }));
    notify(`Lead added: ${lead.companyName}`, 'success');
  };

  const updateLead = (id: string, patch: Partial<SalesLead>) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === id ? {...l, ...patch} : l)),
      auditLogs: appendAudit(prev, 'Lead Management', 'Updated', patch.companyName || id),
    }));
    notify('Lead updated', 'success');
  };

  const deleteLead = (id: string) => {
    setState((prev) => {
      const target = prev.leads.find((l) => l.id === id);
      return {
        ...prev,
        leads: prev.leads.filter((l) => l.id !== id),
        auditLogs: appendAudit(prev, 'Lead Management', 'Deleted', target?.companyName || id),
      };
    });
    notify('Lead deleted', 'warning');
  };

  const bulkDeleteLeads = (ids: string[]) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.filter((l) => !ids.includes(l.id)),
      auditLogs: appendAudit(prev, 'Lead Management', 'Bulk Action', `Deleted ${ids.length} leads`),
    }));
    notify(`Deleted ${ids.length} selected leads`, 'warning');
  };

  const importLeadsBatch = (incoming: SalesLead[]) => {
    setState((prev) => ({
      ...prev,
      leads: [...incoming, ...prev.leads],
      auditLogs: appendAudit(
        prev,
        'Lead Management',
        'Imported',
        `Imported ${incoming.length} leads via CSV`
      ),
    }));
    notify(`Imported ${incoming.length} leads`, 'success');
  };

  const updateLeadStage = (id: string, stage: SalesLead['stage']) => {
    setState((prev) => {
      const target = prev.leads.find((l) => l.id === id);
      return {
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? {...l, stage} : l)),
        auditLogs: appendAudit(
          prev,
          'Lead Management',
          'Status Changed',
          `${target?.companyName || id} → ${stage}`
        ),
        automationLogs: appendAutomation(
          prev,
          `Lead "${target?.companyName || id}" moved to ${stage}`
        ),
      };
    });
    notify(`Lead marked ${stage}`, 'success');
  };

  const convertLeadToClient = (leadId: string) => {
    setState((prev) => {
      const lead = prev.leads.find((l) => l.id === leadId);
      if (!lead) return prev;
      const client: ClientAccount = {
        id: `cl-${Date.now()}`,
        clientCode: `CL-2026-0${Math.floor(10 + Math.random() * 80)}`,
        companyName: lead.companyName,
        industry: lead.industry,
        tier: lead.estimatedValue >= 200000 ? 'Enterprise' : 'Mid-Market',
        status: 'Onboarding',
        primaryContact: lead.contactName,
        email: lead.email,
        msaStatus: 'Draft',
        msaFile: `${lead.companyName.replace(/\s+/g, '_')}_MSA_Draft.pdf`,
        activeReqs: 0,
        totalBusinessValue: lead.estimatedValue,
        totalRevenueYtd: 0,
        outstandingAmount: 0,
        paymentTerms: 'Net 30',
        owner: lead.owner,
        notes: lead.notes,
        documents: [],
        activityHistory: [
          {
            id: `ca-${Date.now()}`,
            text: `Converted from Lead ${lead.leadCode || lead.id}`,
            by: currentUser?.name || 'Sales',
            at: `Today ${nowTime()}`,
          },
        ],
      };
      const contact: ClientContact = {
        id: `ct-${Date.now()}`,
        contactCode: `CT-2026-0${Math.floor(20 + Math.random() * 75)}`,
        name: lead.contactName,
        title: lead.contactTitle,
        department: 'Engineering',
        company: lead.companyName,
        email: lead.email,
        phone: lead.phone,
        roleType: 'Hiring Manager',
        decisionMaker: true,
        primaryContact: true,
        status: 'Active',
        lastContacted: new Date().toISOString().slice(0, 10),
        owner: lead.owner,
      };
      return {
        ...prev,
        leads: prev.leads.map((l) =>
          l.id === leadId ? {...l, stage: 'Converted'} : l
        ),
        clients: [client, ...prev.clients],
        contacts: [contact, ...prev.contacts],
        auditLogs: appendAudit(prev, 'Lead Management', 'Converted', lead.companyName),
        automationLogs: appendAutomation(
          prev,
          `Lead "${lead.companyName}" converted to Client & Contact record`
        ),
      };
    });
    notify('Converted lead into Client Account & Contact', 'success');
  };

  // Helpers for automatic Client Account <-> Contact Management sync
  const FREE_EMAIL_DOMAINS = new Set([
    'gmail.com',
    'yahoo.com',
    'outlook.com',
    'hotmail.com',
    'icloud.com',
    'protonmail.com',
    'live.com',
  ]);

  const extractNormalizedDomain = (raw?: string): string => {
    if (!raw) return '';
    const value = raw.trim().toLowerCase();
    if (!value) return '';
    try {
      if (value.includes('@')) {
        const domain = value.split('@')[1]?.trim() || '';
        return FREE_EMAIL_DOMAINS.has(domain) ? '' : domain.replace(/^www\./, '');
      }
      const withProto = value.startsWith('http') ? value : `https://${value}`;
      const hostname = new URL(withProto).hostname.toLowerCase().replace(/^www\./, '');
      return FREE_EMAIL_DOMAINS.has(hostname) ? '' : hostname;
    } catch {
      return '';
    }
  };

  const clientBelongsToContact = (
    contact: ClientContact,
    clientId: string,
    clientCode?: string,
    companyName?: string
  ): boolean => {
    if (contact.clientId && contact.clientId === clientId) return true;
    if (clientCode && contact.clientCode && contact.clientCode === clientCode) return true;
    if (companyName && contact.company.toLowerCase() === companyName.toLowerCase()) return true;
    return false;
  };

  // Clients CRUD with Automatic Contact Management Synchronization
  const addClient = (client: ClientAccount) => {
    if (!canCreateClient(currentUser)) {
      notify('Access denied: Recruitment Team does not have permission to create clients.', 'warning');
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          prev,
          'Client Management',
          'Updated',
          `Blocked unauthorized client creation attempt by ${currentUser?.name || 'Unknown'}`
        ),
      }));
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const stamp = `${today} ${nowTime()}`;
    const autoOwn = resolveAutoOwnership(currentUser, state.managedUsers);
    const tier = resolveClientRoleTier(currentUser);
    const isAdminOrMgr = tier === 'admin' || tier === 'sales-manager';

    // Generate unique CL-xxxx ID if not provided
    let clientCode = client.clientCode;
    if (!clientCode) {
      const maxNum = state.clients.reduce((max, c) => {
        const m = (c.clientCode || '').match(/(\d+)$/);
        const n = m ? Number(m[1]) : 0;
        return n > max && n < 99999 ? n : max;
      }, 0);
      clientCode = `CL-${String(maxNum + 1).padStart(4, '0')}`;
    }

    // Automatic ownership enforcement: Sales Persons cannot override owner/manager/TL
    const ownerName = isAdminOrMgr && client.owner ? client.owner : autoOwn.ownerName;
    const ownerEmp = state.managedUsers.find(
      (u) => u.name.trim().toLowerCase() === ownerName.trim().toLowerCase()
    );
    const ownerId = ownerEmp?.id || autoOwn.ownerId;
    const assignedSalesManager =
      isAdminOrMgr && client.assignedSalesManager
        ? client.assignedSalesManager
        : autoOwn.salesManager;
    const assignedSalesTeamLead =
      isAdminOrMgr && client.assignedSalesTeamLead
        ? client.assignedSalesTeamLead
        : autoOwn.salesTeamLead;

    const initialOwnershipEntry: ClientOwnershipHistoryEntry = {
      id: `coh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      activity: client.status === 'Draft' ? 'Draft Saved' : 'Client Created',
      details: `${client.companyName} created by ${currentUser?.name || ownerName}`,
      newOwner: ownerName,
      assignedManager: assignedSalesManager,
      assignedTeamLead: assignedSalesTeamLead,
      actor: currentUser?.name || ownerName,
      timestamp: stamp,
    };

    const normalizedClient: ClientAccount = {
      ...client,
      clientCode,
      owner: ownerName,
      ownerId,
      assignedSalesExecutive: ownerName,
      assignedSalesManager,
      assignedSalesTeamLead,
      createdBy: currentUser?.name || ownerName,
      createdById: autoOwn.ownerId,
      createdAt: client.createdAt || stamp,
      ownershipHistory: [initialOwnershipEntry, ...(client.ownershipHistory || [])],
    };
    const websiteDomain = extractNormalizedDomain(normalizedClient.website);
    const emailDomain = extractNormalizedDomain(normalizedClient.email);

    setState((prev) => {
      // Prevent duplicate company records using Client ID and company domain checks
      const existingCompanyContactIndex = prev.contacts.findIndex((ct) => {
        if (!ct.isCompanyRecord) return false;
        if (ct.clientId === normalizedClient.id) return true;
        if (ct.clientCode && ct.clientCode === clientCode) return true;
        if (ct.company.toLowerCase() === normalizedClient.companyName.toLowerCase()) return true;
        const ctWebDomain = extractNormalizedDomain(ct.website);
        const ctEmailDomain = extractNormalizedDomain(ct.companyEmail || ct.email);
        if (websiteDomain && (ctWebDomain === websiteDomain || ctEmailDomain === websiteDomain)) {
          return true;
        }
        if (emailDomain && (ctWebDomain === emailDomain || ctEmailDomain === emailDomain)) {
          return true;
        }
        return false;
      });

      const companySyncFields: Partial<ClientContact> = {
        clientId: normalizedClient.id,
        clientCode,
        isCompanyRecord: true,
        name: normalizedClient.companyName,
        title: 'Company Account',
        company: normalizedClient.companyName,
        industry: normalizedClient.industry,
        clientType: normalizedClient.clientType || normalizedClient.tier,
        email: normalizedClient.email,
        companyEmail: normalizedClient.email,
        phone: normalizedClient.companyPhone || '',
        companyPhone: normalizedClient.companyPhone || '',
        website: normalizedClient.website || '',
        linkedInUrl: normalizedClient.companyLinkedIn || '',
        companyLinkedIn: normalizedClient.companyLinkedIn || '',
        location: [normalizedClient.city, normalizedClient.state, normalizedClient.country]
          .filter(Boolean)
          .join(', '),
        status: normalizedClient.status || 'Active',
        archived: false,
        archivedAt: undefined,
        owner: normalizedClient.assignedSalesManager || normalizedClient.owner,
        lastContacted: today,
      };

      let nextContacts: ClientContact[];
      let syncNote = '';
      if (existingCompanyContactIndex >= 0) {
        nextContacts = prev.contacts.map((ct, idx) =>
          idx === existingCompanyContactIndex
            ? {
                ...ct,
                ...companySyncFields,
                history: [
                  {
                    id: `ch-${Date.now()}`,
                    text: `Auto-synced from Client Account (${clientCode}) — duplicate prevented`,
                    by: currentUser?.name || 'System Sync',
                    at: new Date().toLocaleString(),
                  },
                  ...(ct.history || []),
                ],
              }
            : ct
        );
        syncNote = `Updated existing contact record for ${normalizedClient.companyName} (${clientCode})`;
      } else {
        const syncedCompanyContact: ClientContact = {
          id: `ct-co-${normalizedClient.id}`,
          contactCode: clientCode,
          roleType: 'Hiring Manager',
          pocPriority: 'Primary',
          primaryContact: true,
          decisionMaker: false,
          notes:
            normalizedClient.notes ||
            `Automatically synchronized from Client Account ${clientCode}.`,
          history: [
            {
              id: `ch-${Date.now()}`,
              text: `Auto-created from Client Account (${clientCode})`,
              by: currentUser?.name || 'System Sync',
              at: new Date().toLocaleString(),
            },
          ],
          communicationHistory: [],
          meetingHistory: [],
          ...(companySyncFields as Omit<
            ClientContact,
            | 'id'
            | 'contactCode'
            | 'roleType'
            | 'pocPriority'
            | 'primaryContact'
            | 'decisionMaker'
            | 'notes'
            | 'history'
            | 'communicationHistory'
            | 'meetingHistory'
          >),
        };
        nextContacts = [syncedCompanyContact, ...prev.contacts];
        syncNote = `Auto-synced company contact for ${normalizedClient.companyName} (${clientCode})`;
      }

      return {
        ...prev,
        clients: [normalizedClient, ...prev.clients],
        contacts: nextContacts,
        auditLogs: [
          {
            id: `aud-${Date.now()}-sync`,
            module: 'Contact Management',
            action: existingCompanyContactIndex >= 0 ? 'Updated' : 'Created',
            recordLabel: syncNote,
            actor: currentUser?.name || 'System Sync',
            timestamp: `${today} ${nowTime()}`,
          },
          ...appendAudit(prev, 'Client Management', 'Created', `${normalizedClient.companyName} (${clientCode})`),
        ],
      };
    });
    notify(`Client account created & synced to Contact Management: ${normalizedClient.companyName}`, 'success');
  };

  const updateClient = (id: string, patch: Partial<ClientAccount>) => {
    const targetClient = state.clients.find((c) => c.id === id);
    if (!targetClient) return;
    if (!canEditClient(targetClient, currentUser, state.managedUsers)) {
      notify('Access denied: You do not have permission to edit this client.', 'warning');
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          prev,
          'Client Management',
          'Updated',
          `Blocked unauthorized edit attempt on ${targetClient.companyName} by ${currentUser?.name || 'Unknown'}`
        ),
      }));
      return;
    }

    const tier = resolveClientRoleTier(currentUser);
    const safePatch: Partial<ClientAccount> =
      tier === 'sales-exec'
        ? {
            ...patch,
            owner: targetClient.owner,
            ownerId: targetClient.ownerId,
            assignedSalesExecutive: targetClient.assignedSalesExecutive,
            assignedSalesManager: targetClient.assignedSalesManager,
            assignedSalesTeamLead: targetClient.assignedSalesTeamLead,
          }
        : patch;

    setState((prev) => {
      const existing = prev.clients.find((c) => c.id === id);
      if (!existing) return prev;
      const updated: ClientAccount = {...existing, ...safePatch};
      const ts = new Date().toLocaleString();
      const actor = currentUser?.name || 'System Sync';

      const nextContacts = prev.contacts.map((ct) => {
        if (!clientBelongsToContact(ct, id, existing.clientCode, existing.companyName)) {
          return ct;
        }
        const statusSynced =
          patch.status !== undefined ? patch.status : ct.status;

        if (ct.isCompanyRecord) {
          return {
            ...ct,
            clientId: updated.id,
            clientCode: updated.clientCode || ct.clientCode,
            name: updated.companyName,
            company: updated.companyName,
            industry: updated.industry,
            clientType: updated.clientType || updated.tier,
            email: updated.email,
            companyEmail: updated.email,
            phone: updated.companyPhone ?? ct.phone,
            companyPhone: updated.companyPhone ?? ct.companyPhone,
            website: updated.website ?? ct.website,
            linkedInUrl: updated.companyLinkedIn ?? ct.linkedInUrl,
            companyLinkedIn: updated.companyLinkedIn ?? ct.companyLinkedIn,
            status: statusSynced,
            owner: updated.assignedSalesManager || updated.owner,
            history: [
              {
                id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                text: `Synced updates from Client Account (${updated.clientCode || updated.id})${
                  patch.status ? ` · Status: ${patch.status}` : ''
                }`,
                by: actor,
                at: ts,
              },
              ...(ct.history || []),
            ],
          };
        }

        // Individual POC linked to this client: keep company metadata and deactivation status in sync
        return {
          ...ct,
          clientId: updated.id,
          clientCode: updated.clientCode || ct.clientCode,
          company: updated.companyName,
          industry: updated.industry,
          clientType: updated.clientType || updated.tier,
          companyEmail: updated.email,
          companyPhone: updated.companyPhone ?? ct.companyPhone,
          website: updated.website ?? ct.website,
          companyLinkedIn: updated.companyLinkedIn ?? ct.companyLinkedIn,
          status:
            patch.status === 'Inactive'
              ? 'Inactive'
              : patch.status === 'Active' && ct.status === 'Inactive'
              ? 'Active'
              : ct.status,
        };
      });

      return {
        ...prev,
        clients: prev.clients.map((c) => (c.id === id ? updated : c)),
        contacts: nextContacts,
        auditLogs: appendAudit(
          prev,
          'Client Management',
          'Updated',
          `${updated.companyName} (${updated.clientCode || id}) synced to Contact Management`
        ),
      };
    });
    notify('Client updated & synced to Contact Management', 'success');
  };

  const deleteClient = (id: string) => {
    if (!canDeleteClient(currentUser)) {
      notify('Access denied: Only Admins can delete client records.', 'warning');
      setState((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          prev,
          'Client Management',
          'Deleted',
          `Blocked unauthorized delete attempt on ${id} by ${currentUser?.name || 'Unknown'}`
        ),
      }));
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const target = prev.clients.find((c) => c.id === id);
      if (!target) return prev;

      // Never delete contact history when deleting a client — archive instead
      const nextContacts = prev.contacts.map((ct) => {
        if (!clientBelongsToContact(ct, id, target.clientCode, target.companyName)) {
          return ct;
        }
        return {
          ...ct,
          status: 'Archived' as const,
          archived: true,
          archivedAt: today,
          history: [
            {
              id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              text: `Client account "${target.companyName}" (${target.clientCode || id}) deleted — contact record archived to preserve history`,
              by: currentUser?.name || 'System Sync',
              at: new Date().toLocaleString(),
            },
            ...(ct.history || []),
          ],
        };
      });

      return {
        ...prev,
        clients: prev.clients.filter((c) => c.id !== id),
        contacts: nextContacts,
        auditLogs: appendAudit(
          prev,
          'Client Management',
          'Deleted',
          `${target.companyName} removed — linked contacts archived`
        ),
      };
    });
    notify('Client removed — linked contact history archived and preserved', 'warning');
  };

  const reassignClient = (
    clientId: string,
    newOwnerName: string,
    reason?: string
  ): boolean => {
    const existing = state.clients.find((c) => c.id === clientId);
    if (!existing) return false;
    if (!canReassignClient(existing, currentUser, state.managedUsers)) {
      notify('Access denied: Only Admin, Sales Manager, or authorized Sales Team Lead can reassign clients.', 'warning');
      return false;
    }
    const nextOwnerEmp = state.managedUsers.find(
      (u) => u.name.trim().toLowerCase() === newOwnerName.trim().toLowerCase()
    );
    const previousOwner = existing.assignedSalesExecutive || existing.owner || 'Unassigned';
    const nextOwner = nextOwnerEmp?.name || newOwnerName.trim();
    if (!nextOwner) {
      notify('Select a valid Sales Person to reassign this client.', 'warning');
      return false;
    }
    const nextManager =
      nextOwnerEmp?.reportingManager || existing.assignedSalesManager || 'Aditya Kapoor';
    const nextTeamLead =
      nextOwnerEmp?.teamLead || existing.assignedSalesTeamLead || 'Riya Malhotra';
    const actor = currentUser?.name || 'Sales Manager';
    const stamp = `${new Date().toISOString().slice(0, 10)} ${nowTime()}`;

    const entry: ClientOwnershipHistoryEntry = {
      id: `coh-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      activity: 'Client Reassigned',
      details:
        reason?.trim() ||
        `Reassigned from ${previousOwner} to ${nextOwner}. Previous owner access removed.`,
      previousOwner,
      newOwner: nextOwner,
      assignedManager: nextManager,
      assignedTeamLead: nextTeamLead,
      actor,
      timestamp: stamp,
    };

    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              owner: nextOwner,
              ownerId: nextOwnerEmp?.id,
              assignedSalesExecutive: nextOwner,
              assignedSalesManager: nextManager,
              assignedSalesTeamLead: nextTeamLead,
              ownershipHistory: [entry, ...(c.ownershipHistory || [])],
              activityHistory: [
                {
                  id: `ah-${Date.now()}`,
                  text: `Reassigned by ${actor}: ${previousOwner} → ${nextOwner}`,
                  by: actor,
                  at: stamp,
                },
                ...(c.activityHistory || []),
              ],
            }
          : c
      ),
      contacts: prev.contacts.map((ct) =>
        ct.isCompanyRecord && ct.clientId === clientId
          ? {...ct, owner: nextManager}
          : ct
      ),
      notifications: appendNotification(
        prev,
        `Client Reassigned: ${existing.companyName}`,
        `${existing.clientCode || existing.companyName} reassigned from ${previousOwner} to ${nextOwner} by ${actor}.`,
        'sales',
        'cm-all-clients'
      ),
      auditLogs: appendAudit(
        prev,
        'Client Ownership',
        'Updated',
        `${existing.companyName} (${existing.clientCode || clientId}): ${previousOwner} → ${nextOwner} by ${actor}`
      ),
    }));
    notify(`${existing.companyName} reassigned to ${nextOwner}. Previous owner access removed.`, 'success');
    return true;
  };

  const logClientSecurityEvent = (action: string, detail: string) => {
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev, 'Client Access Control', action as AuditLogEntry['action'], detail),
    }));
  };

  // Contacts CRUD
  const addContact = (contact: ClientContact) => {
    setState((prev) => ({
      ...prev,
      contacts: [contact, ...prev.contacts],
      auditLogs: appendAudit(prev, 'Contact Management', 'Created', contact.name),
    }));
    notify(`Contact added: ${contact.name}`, 'success');
  };

  const updateContact = (id: string, patch: Partial<ClientContact>) => {
    setState((prev) => {
      const actor = currentUser?.name || 'Recruitment Manager';
      const ts = `${new Date().toISOString().slice(0, 10)} ${nowTime()}`;
      const existing = prev.contacts.find((c) => c.id === id);
      const changeNotes: string[] = [];
      if (existing) {
        if (patch.assignedRecruitmentManager && patch.assignedRecruitmentManager !== existing.assignedRecruitmentManager) {
          changeNotes.push(`Recruitment Manager changed to ${patch.assignedRecruitmentManager}`);
        }
        if (patch.owner && patch.owner !== existing.owner) {
          changeNotes.push(`Owner transferred from ${existing.owner || 'Unassigned'} to ${patch.owner}`);
        }
        if (patch.assignedTeamLead && patch.assignedTeamLead !== existing.assignedTeamLead) {
          changeNotes.push(`Team Lead assigned: ${patch.assignedTeamLead}`);
        }
        if (patch.assignedRecruiter && patch.assignedRecruiter !== existing.assignedRecruiter) {
          changeNotes.push(`Recruiter assigned: ${patch.assignedRecruiter}`);
        }
        if (patch.pocPriority && patch.pocPriority !== existing.pocPriority) {
          changeNotes.push(`POC priority set to ${patch.pocPriority}`);
        }
        if (patch.status && patch.status !== existing.status) {
          changeNotes.push(`Status changed to ${patch.status}`);
        }
        if (patch.pocType && patch.pocType !== existing.pocType) {
          changeNotes.push(`POC type updated to ${patch.pocType}`);
        }
        if (changeNotes.length === 0) {
          changeNotes.push('POC profile details updated');
        }
      }
      return {
        ...prev,
        contacts: prev.contacts.map((c) => {
          if (c.id !== id) return c;
          const nextHistory = [
            ...changeNotes.map((text, idx) => ({
              id: `ph-${Date.now()}-${idx}`,
              text,
              by: actor,
              at: ts,
            })),
            ...(c.history || []),
          ];
          return {...c, ...patch, history: nextHistory};
        }),
        auditLogs: appendAudit(
          prev,
          'POC Management',
          patch.status && existing && patch.status !== existing.status ? 'Status Changed' : 'Updated',
          `${existing?.name || patch.name || id}: ${changeNotes[0] || 'Updated'}`
        ),
      };
    });
    notify('POC updated', 'success');
  };

  const deleteContact = (id: string) => {
    setState((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== id),
      auditLogs: appendAudit(prev, 'POC Management', 'Deleted', id),
    }));
    notify('POC deleted', 'warning');
  };

  const addClientCommunication = (comm: ClientCommunicationRecord) => {
    setState((prev) => {
      const actor = currentUser?.name || comm.by || 'Recruitment Manager';
      const ts = `${comm.date}${comm.time ? ` ${comm.time}` : ''}`;
      const summaryEntry = {
        id: `cc-${Date.now()}`,
        text: `[${comm.channel}] ${comm.subject} — ${comm.summary}`,
        by: actor,
        at: ts,
      };
      return {
        ...prev,
        clientCommunications: [comm, ...prev.clientCommunications],
        contacts: comm.pocId
          ? prev.contacts.map((c) =>
              c.id === comm.pocId
                ? {
                    ...c,
                    lastContacted: comm.date,
                    nextFollowUpDate: comm.nextFollowUpDate || c.nextFollowUpDate,
                    communicationHistory: [summaryEntry, ...(c.communicationHistory || [])],
                    meetingHistory:
                      comm.channel === 'Meeting'
                        ? [summaryEntry, ...(c.meetingHistory || [])]
                        : c.meetingHistory,
                    history: [
                      {
                        id: `ph-${Date.now()}`,
                        text: `Logged ${comm.channel}: ${comm.subject}`,
                        by: actor,
                        at: ts,
                      },
                      ...(c.history || []),
                    ],
                  }
                : c
            )
          : prev.contacts,
        auditLogs: appendAudit(
          prev,
          'Client Communication',
          'Created',
          `${comm.channel} with ${comm.pocName} (${comm.clientName})`
        ),
      };
    });
    notify(`${comm.channel} logged for ${comm.pocName}`, 'success');
  };

  const deleteClientCommunication = (id: string) => {
    setState((prev) => ({
      ...prev,
      clientCommunications: prev.clientCommunications.filter((c) => c.id !== id),
      auditLogs: appendAudit(prev, 'Client Communication', 'Deleted', id),
    }));
    notify('Communication record removed', 'warning');
  };

  const updateClientPocSettings = (patch: Partial<ClientPocSettings>) => {
    setState((prev) => ({
      ...prev,
      clientPocSettings: {...prev.clientPocSettings, ...patch},
      auditLogs: appendAudit(prev, 'Client POC Settings', 'Updated', 'Updated POC security & access controls'),
    }));
    notify('Client & POC settings saved', 'success');
  };

  const addTeamMessage = (msg: TeamMessageRecord) => {
    setState((prev) => ({
      ...prev,
      teamMessages: [msg, ...prev.teamMessages],
      auditLogs: appendAudit(prev, 'Team Communication', 'Created', `${msg.type}: ${msg.subject}`),
    }));
    notify(`${msg.type} sent to ${msg.recipient}`, 'success');
  };

  const updateAttendanceStatus = (
    memberId: string,
    memberName: string,
    designation: string,
    status: TeamAttendanceRecord['status'],
    leaveNote?: string
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => {
      const exists = prev.teamAttendance.some((a) => a.memberId === memberId && a.date === today);
      const next = exists
        ? prev.teamAttendance.map((a) =>
            a.memberId === memberId && a.date === today
              ? {...a, status, leaveNote: leaveNote ?? a.leaveNote}
              : a
          )
        : [
            {
              id: `att-${Date.now()}`,
              memberId,
              memberName,
              designation,
              date: today,
              status,
              checkIn: status === 'Present' || status === 'Remote' ? nowTime() : undefined,
              workingHours: status === 'Present' || status === 'Remote' ? 8 : undefined,
              leaveNote,
            },
            ...prev.teamAttendance,
          ];
      return {...prev, teamAttendance: next};
    });
    notify(`Attendance updated for ${memberName}`, 'success');
  };

  const updateRecruitmentSecurityPolicy = (patch: Partial<RecruitmentSecurityPolicy>) => {
    setState((prev) => ({
      ...prev,
      recruitmentSecurityPolicy: {...prev.recruitmentSecurityPolicy, ...patch},
      auditLogs: appendAudit(prev, 'Recruitment Security', 'Updated', 'Updated security & access policy'),
    }));
    notify('Recruitment security policy saved', 'success');
  };

  const deleteTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
    notify('Task removed', 'warning');
  };

  // Deals CRUD
  const addDeal = (deal: SalesDeal) => {
    setState((prev) => ({
      ...prev,
      deals: [deal, ...prev.deals],
      auditLogs: appendAudit(prev, 'Sales Pipeline', 'Created', deal.title),
    }));
    notify(`Deal added: ${deal.title}`, 'success');
  };

  const updateDeal = (id: string, patch: Partial<SalesDeal>) => {
    setState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) => (d.id === id ? {...d, ...patch} : d)),
      auditLogs: appendAudit(prev, 'Sales Pipeline', 'Updated', patch.title || id),
    }));
    notify('Deal updated', 'success');
  };

  const deleteDeal = (id: string) => {
    setState((prev) => ({
      ...prev,
      deals: prev.deals.filter((d) => d.id !== id),
      auditLogs: appendAudit(prev, 'Sales Pipeline', 'Deleted', id),
    }));
    notify('Deal deleted', 'warning');
  };

  const updateDealStage = (
    id: string,
    stage: SalesDeal['stage'],
    lostReason?: string
  ) => {
    const probMap: Record<string, number> = {
      'New Leads': 20,
      Prospecting: 20,
      Qualified: 35,
      Discovery: 40,
      'Requirement Discussion': 45,
      Proposal: 65,
      'Proposal Sent': 65,
      Negotiation: 85,
      'Won Deals': 100,
      'Closed Won': 100,
      'Lost Deals': 0,
    };
    setState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === id
          ? {
              ...d,
              stage,
              probability: probMap[stage] ?? d.probability,
              lostReason: lostReason ?? d.lostReason,
            }
          : d
      ),
      auditLogs: appendAudit(prev, 'Sales Pipeline', 'Status Changed', `${id} → ${stage}`),
    }));
    notify(`Deal moved to ${stage}`, 'success');
  };

  // Proposals CRUD
  const addProposal = (proposal: ProposalAgreement) => {
    setState((prev) => ({
      ...prev,
      proposals: [proposal, ...prev.proposals],
      auditLogs: appendAudit(prev, 'Proposals & Agreements', 'Created', proposal.code),
    }));
    notify(`Created ${proposal.code}`, 'success');
  };

  const updateProposal = (id: string, patch: Partial<ProposalAgreement>) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) => (p.id === id ? {...p, ...patch} : p)),
      auditLogs: appendAudit(prev, 'Proposals & Agreements', 'Updated', patch.code || id),
    }));
    notify('Proposal updated', 'success');
  };

  const deleteProposal = (id: string) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.filter((p) => p.id !== id),
      auditLogs: appendAudit(prev, 'Proposals & Agreements', 'Deleted', id),
    }));
    notify('Proposal deleted', 'warning');
  };

  const updateProposalStatus = (
    id: string,
    status: ProposalAgreement['status']
  ) => {
    setState((prev) => ({
      ...prev,
      proposals: prev.proposals.map((p) =>
        p.id === id
          ? {
              ...p,
              status,
              digitalSignatureStatus: status === 'Signed' ? 'Signed' : p.digitalSignatureStatus,
              agreementStatus: status === 'Signed' ? 'Active' : p.agreementStatus,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : p
      ),
      auditLogs: appendAudit(prev, 'Proposals & Agreements', 'Status Changed', `${id} → ${status}`),
    }));
    notify(`Agreement marked ${status}`, 'success');
  };

  // Invoices CRUD
  const markInvoicePaid = (
    id: string,
    mode: InvoiceRecord['paymentMode'] = 'Wire / ACH',
    txnId = `TXN-${Math.floor(1000000 + Math.random() * 8999999)}`
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === id
          ? {
              ...i,
              status: 'Paid',
              paymentMode: mode,
              transactionId: txnId,
              paymentDate: today,
              paymentHistory: [
                {
                  id: `ph-${Date.now()}`,
                  date: today,
                  amount: i.totalPayable || i.amount,
                  mode,
                  txnId,
                  note: 'Recorded full payment',
                },
                ...(i.paymentHistory || []),
              ],
            }
          : i
      ),
      auditLogs: appendAudit(prev, 'Revenue & Payments', 'Updated', `Invoice ${id} paid (${txnId})`),
    }));
    notify('Invoice marked Paid & recorded in payment history', 'success');
  };

  const addInvoice = (inv: InvoiceRecord) => {
    setState((prev) => ({
      ...prev,
      invoices: [inv, ...prev.invoices],
      auditLogs: appendAudit(prev, 'Revenue & Payments', 'Created', inv.invoiceNo),
    }));
    notify(`Invoice ${inv.invoiceNo} issued`, 'success');
  };

  const updateInvoice = (id: string, patch: Partial<InvoiceRecord>) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) => (i.id === id ? {...i, ...patch} : i)),
      auditLogs: appendAudit(prev, 'Revenue & Payments', 'Updated', patch.invoiceNo || id),
    }));
    notify('Invoice updated', 'success');
  };

  const deleteInvoice = (id: string) => {
    setState((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== id),
      auditLogs: appendAudit(prev, 'Revenue & Payments', 'Deleted', id),
    }));
    notify('Invoice deleted', 'warning');
  };

  // Meetings CRUD
  const addMeeting = (meeting: SalesMeeting) => {
    setState((prev) => ({
      ...prev,
      meetings: [meeting, ...prev.meetings],
      auditLogs: appendAudit(prev, 'Meetings & Activities', 'Created', meeting.title),
    }));
    notify(`Meeting logged: ${meeting.title}`, 'success');
  };

  const updateMeeting = (id: string, patch: Partial<SalesMeeting>) => {
    setState((prev) => ({
      ...prev,
      meetings: prev.meetings.map((m) => (m.id === id ? {...m, ...patch} : m)),
      auditLogs: appendAudit(prev, 'Meetings & Activities', 'Updated', patch.title || id),
    }));
    notify('Meeting updated', 'success');
  };

  const deleteMeeting = (id: string) => {
    setState((prev) => ({
      ...prev,
      meetings: prev.meetings.filter((m) => m.id !== id),
      auditLogs: appendAudit(prev, 'Meetings & Activities', 'Deleted', id),
    }));
    notify('Meeting deleted', 'warning');
  };

  // Super Admin: Company Management
  const addCompany = (company: PlatformCompany) => {
    setState((prev) => ({
      ...prev,
      companies: [company, ...prev.companies],
      auditLogs: appendAudit(prev, 'Company Management', 'Created', company.name),
    }));
    notify(`Company added: ${company.name}`, 'success');
  };

  const updateCompany = (id: string, patch: Partial<PlatformCompany>) => {
    setState((prev) => ({
      ...prev,
      companies: prev.companies.map((c) => (c.id === id ? {...c, ...patch} : c)),
      auditLogs: appendAudit(prev, 'Company Management', 'Updated', patch.name || id),
    }));
    notify('Company details updated', 'success');
  };

  const toggleCompanyStatus = (id: string) => {
    setState((prev) => {
      const target = prev.companies.find((c) => c.id === id);
      if (!target) return prev;
      const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
      return {
        ...prev,
        companies: prev.companies.map((c) =>
          c.id === id ? {...c, status: nextStatus} : c
        ),
        auditLogs: appendAudit(
          prev,
          'Company Management',
          'Status Changed',
          `${target.name} → ${nextStatus}`
        ),
      };
    });
    notify('Company status updated', 'info');
  };

  const deleteCompany = (id: string) => {
    setState((prev) => {
      const target = prev.companies.find((c) => c.id === id);
      return {
        ...prev,
        companies: prev.companies.filter((c) => c.id !== id),
        auditLogs: appendAudit(
          prev,
          'Company Management',
          'Deleted',
          target?.name || id
        ),
      };
    });
    notify('Company deleted', 'warning');
  };

  // Super Admin: User Management
  const addManagedUser = (user: ManagedUser) => {
    setState((prev) => ({
      ...prev,
      managedUsers: [user, ...prev.managedUsers],
      auditLogs: appendAudit(
        prev,
        'User Management',
        'Created',
        `${user.name} (${user.role})`
      ),
    }));
    notify(`User created: ${user.name} (${user.role})`, 'success');
  };

  const bulkAddManagedUsers = (users: ManagedUser[]) => {
    if (users.length === 0) return;
    setState((prev) => ({
      ...prev,
      managedUsers: [...users, ...prev.managedUsers],
      auditLogs: appendAudit(
        prev,
        'Employee Management',
        'Bulk Action',
        `Bulk added ${users.length} employee${users.length === 1 ? '' : 's'}`
      ),
    }));
    notify(
      `Bulk added ${users.length} employee${users.length === 1 ? '' : 's'}`,
      'success'
    );
  };

  const updateManagedUser = (id: string, patch: Partial<ManagedUser>) => {
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === id);
      const deptChanged = Boolean(target && patch.department && patch.department !== target.department);
      const mgrChanged = Boolean(target && patch.reportingManager !== undefined && patch.reportingManager !== target.reportingManager);
      const tlChanged = Boolean(target && patch.teamLead !== undefined && patch.teamLead !== target.teamLead);
      const transferDetail =
        target && (deptChanged || mgrChanged || tlChanged)
          ? `Transfer/Hierarchy updated for ${target.name} (${target.department}${patch.department ? ` → ${patch.department}` : ''}${mgrChanged ? `, Mgr: ${patch.reportingManager}` : ''}${tlChanged ? `, TL: ${patch.teamLead}` : ''})`
          : patch.name || target?.name || id;
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) => (u.id === id ? {...u, ...patch} : u)),
        auditLogs: appendAudit(
          prev,
          deptChanged || mgrChanged || tlChanged ? 'Access Control Transfer' : 'User Management',
          'Updated',
          transferDetail,
          target && deptChanged
            ? {previousValue: target.department, newValue: patch.department}
            : undefined
        ),
      };
    });
    notify('User details and permissions updated', 'success');
  };

  const toggleManagedUserStatus = (id: string) => {
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === id);
      if (!target) return prev;
      const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === id ? {...u, status: nextStatus} : u
        ),
        auditLogs: appendAudit(
          prev,
          'User Management',
          'Status Changed',
          `${target.name} → ${nextStatus}`
        ),
      };
    });
    notify('User status updated', 'info');
  };

  const resetManagedUserPassword = (id: string, newPassword: string) => {
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === id);
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === id ? {...u, password: newPassword} : u
        ),
        auditLogs: appendAudit(
          prev,
          'User Management',
          'Updated',
          `Password reset for ${target?.name || id}`
        ),
      };
    });
    notify('User password reset successfully', 'success');
  };

  const deleteManagedUser = (id: string) => {
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === id);
      return {
        ...prev,
        managedUsers: prev.managedUsers.filter((u) => u.id !== id),
        auditLogs: appendAudit(prev, 'User Management', 'Deleted', target?.name || id),
      };
    });
    notify('User deleted', 'warning');
  };

  // Super Admin: Role & Permission Management
  const addCustomRole = (role: CustomRole) => {
    setState((prev) => ({
      ...prev,
      customRoles: [...prev.customRoles, role],
      auditLogs: appendAudit(prev, 'Roles & Permissions', 'Created', role.name),
    }));
    notify(`Role created: ${role.name}`, 'success');
  };

  const updateCustomRole = (id: string, patch: Partial<CustomRole>) => {
    setState((prev) => ({
      ...prev,
      customRoles: prev.customRoles.map((r) => (r.id === id ? {...r, ...patch} : r)),
      auditLogs: appendAudit(prev, 'Roles & Permissions', 'Updated', patch.name || id),
    }));
    notify('Role permissions updated', 'success');
  };

  const deleteCustomRole = (id: string) => {
    setState((prev) => {
      const target = prev.customRoles.find((r) => r.id === id);
      return {
        ...prev,
        customRoles: prev.customRoles.filter((r) => r.id !== id),
        auditLogs: appendAudit(prev, 'Roles & Permissions', 'Deleted', target?.name || id),
      };
    });
    notify('Role deleted', 'warning');
  };

  // Super Admin: System Settings & Subscription Plans
  const updatePlatformSettings = (patch: Partial<PlatformSettings>) => {
    setState((prev) => ({
      ...prev,
      platformSettings: {
        general: {...prev.platformSettings.general, ...(patch.general || {})},
        email: {...prev.platformSettings.email, ...(patch.email || {})},
        notifications: {
          ...prev.platformSettings.notifications,
          ...(patch.notifications || {}),
        },
        payment: {...prev.platformSettings.payment, ...(patch.payment || {})},
        security: {...prev.platformSettings.security, ...(patch.security || {})},
      },
      auditLogs: appendAudit(prev, 'System Settings', 'Updated', Object.keys(patch).join(', ')),
    }));
    notify('System settings saved', 'success');
  };

  const addSubscriptionPlan = (plan: SubscriptionPlan) => {
    setState((prev) => ({
      ...prev,
      subscriptionPlans: [...prev.subscriptionPlans, plan],
      auditLogs: appendAudit(prev, 'Subscription Plans', 'Created', plan.name),
    }));
    notify(`Plan added: ${plan.name}`, 'success');
  };

  const updateSubscriptionPlan = (id: string, patch: Partial<SubscriptionPlan>) => {
    setState((prev) => ({
      ...prev,
      subscriptionPlans: prev.subscriptionPlans.map((p) =>
        p.id === id ? {...p, ...patch} : p
      ),
      auditLogs: appendAudit(prev, 'Subscription Plans', 'Updated', patch.name || id),
    }));
    notify('Subscription plan updated', 'success');
  };

  const deleteSubscriptionPlan = (id: string) => {
    setState((prev) => ({
      ...prev,
      subscriptionPlans: prev.subscriptionPlans.filter((p) => p.id !== id),
      auditLogs: appendAudit(prev, 'Subscription Plans', 'Deleted', id),
    }));
    notify('Subscription plan deleted', 'warning');
  };

  // Admin Enterprise Governance CRUD
  const addDepartment = (dept: DepartmentRecord) => {
    setState((prev) => ({
      ...prev,
      departments: [...prev.departments, dept],
      auditLogs: appendAudit(prev, 'Department Management', 'Created', dept.name),
    }));
    notify(`Department added: ${dept.name}`, 'success');
  };

  const updateDepartment = (id: string, patch: Partial<DepartmentRecord>) => {
    setState((prev) => ({
      ...prev,
      departments: prev.departments.map((d) => (d.id === id ? {...d, ...patch} : d)),
      auditLogs: appendAudit(prev, 'Department Management', 'Updated', patch.name || id),
    }));
    notify('Department updated', 'success');
  };

  const deleteDepartment = (id: string) => {
    setState((prev) => {
      const target = prev.departments.find((d) => d.id === id);
      return {
        ...prev,
        departments: prev.departments.filter((d) => d.id !== id),
        auditLogs: appendAudit(prev, 'Department Management', 'Deleted', target?.name || id),
      };
    });
    notify('Department deleted', 'warning');
  };

  const addDesignation = (des: DesignationRecord) => {
    setState((prev) => ({
      ...prev,
      designations: [...prev.designations, des],
      auditLogs: appendAudit(prev, 'Designation Management', 'Created', des.name),
    }));
    notify(`Designation added: ${des.name}`, 'success');
  };

  const updateDesignation = (id: string, patch: Partial<DesignationRecord>) => {
    setState((prev) => ({
      ...prev,
      designations: prev.designations.map((d) => (d.id === id ? {...d, ...patch} : d)),
      auditLogs: appendAudit(prev, 'Designation Management', 'Updated', patch.name || id),
    }));
    notify('Designation updated', 'success');
  };

  const deleteDesignation = (id: string) => {
    setState((prev) => {
      const target = prev.designations.find((d) => d.id === id);
      return {
        ...prev,
        designations: prev.designations.filter((d) => d.id !== id),
        auditLogs: appendAudit(prev, 'Designation Management', 'Deleted', target?.name || id),
      };
    });
    notify('Designation deleted', 'warning');
  };

  const addApprovalRequest = (
    req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>
  ) => {
    const item: ApprovalRequest = {
      ...req,
      id: `apr-${Date.now()}`,
      status: 'Pending',
      createdAt: `Today ${nowTime()}`,
    };
    setState((prev) => ({
      ...prev,
      approvals: [item, ...prev.approvals],
      auditLogs: appendAudit(prev, 'Approval Workflow', 'Created', `${req.activity}: ${req.targetLabel}`),
      notifications: appendNotification(
        prev,
        `Approval Required: ${req.activity}`,
        `${req.requestedBy} requested approval for ${req.targetLabel}.`,
        'system',
        'adm-approvals'
      ),
    }));
    notify(`Approval request submitted: ${req.activity}`, 'info');
  };

  const decideApprovalRequest = (id: string, decision: 'Approved' | 'Rejected') => {
    setState((prev) => {
      const target = prev.approvals.find((a) => a.id === id);
      if (!target) return prev;
      return {
        ...prev,
        approvals: prev.approvals.map((a) =>
          a.id === id
            ? {
                ...a,
                status: decision,
                decidedBy: currentUser?.name || 'Admin',
                decidedAt: `Today ${nowTime()}`,
              }
            : a
        ),
        auditLogs: appendAudit(
          prev,
          'Approval Workflow',
          decision === 'Approved' ? 'Approved' : 'Status Changed',
          `${target.activity}: ${target.targetLabel} → ${decision}`
        ),
      };
    });
    notify(`Request ${decision.toLowerCase()}`, decision === 'Approved' ? 'success' : 'warning');
  };

  const recordReportExport = (reportName: string, format: ReportExportLog['format']) => {
    setState((prev) => ({
      ...prev,
      reportExportLogs: [
        {
          id: `exp-${Date.now()}`,
          reportName,
          format,
          exportedBy: currentUser?.name || 'Admin',
          timestamp: `Today ${nowTime()}`,
        },
        ...prev.reportExportLogs.slice(0, 99),
      ],
      auditLogs: appendAudit(prev, 'Reports & Analytics', 'Updated', `Exported ${reportName} (${format})`),
    }));
  };

  const terminateSession = (sessionId: string) => {
    setState((prev) => {
      const target = prev.activeSessions.find((s) => s.id === sessionId);
      return {
        ...prev,
        activeSessions: prev.activeSessions.map((s) =>
          s.id === sessionId ? {...s, active: false} : s
        ),
        auditLogs: appendAudit(
          prev,
          'Session Management',
          'Updated',
          `Force-terminated session for ${target?.userName || sessionId}`
        ),
      };
    });
    notify('Session terminated', 'warning');
  };

  const unlockManagedUser = (userId: string) => {
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === userId);
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId
            ? {...u, status: 'Active', failedAttempts: 0, lockedUntil: undefined}
            : u
        ),
        auditLogs: appendAudit(
          prev,
          'User Access Management',
          'Updated',
          `Unlocked account for ${target?.name || userId}`
        ),
      };
    });
    notify('User account unlocked', 'success');
  };

  const createBackupSnapshot = (label?: string): string => {
    const json = JSON.stringify(
      {
        version: 'sages-ats-v5',
        exportedAt: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
    const sizeKb = Math.max(1, Math.round(json.length / 1024));
    const entry: BackupRecord = {
      id: `bkp-${Date.now()}`,
      label: label?.trim() || `Snapshot ${new Date().toISOString().slice(0, 10)}`,
      encrypted: Boolean(state.platformSettings.security.encryptedBackups),
      sizeKb,
      createdBy: currentUser?.name || 'Admin',
      createdAt: `Today ${nowTime()}`,
    };
    setState((prev) => ({
      ...prev,
      backups: [entry, ...prev.backups.slice(0, 29)],
      auditLogs: appendAudit(prev, 'Backup & Recovery', 'Created', `${entry.label} (${sizeKb} KB)`),
    }));
    notify('Backup snapshot created & ready', 'success');
    return json;
  };

  const restoreBackupSnapshot = (jsonPayload: string): {ok: boolean; error?: string} => {
    try {
      const parsed = JSON.parse(jsonPayload);
      const payloadData = parsed?.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      if (!payloadData || typeof payloadData !== 'object') {
        return {ok: false, error: 'Invalid backup file structure.'};
      }
      const base = initialState();
      setState((prev) => ({
        ...base,
        ...payloadData,
        currentRoleId: prev.currentRoleId,
        activeSection: prev.activeSection,
        auditLogs: appendAudit(prev, 'Backup & Recovery', 'Imported', 'Restored workspace from snapshot'),
      }));
      notify('Workspace restored from backup snapshot', 'success');
      return {ok: true};
    } catch {
      return {ok: false, error: 'Unable to parse JSON backup file.'};
    }
  };

  const clearLoginHistory = () => {
    setState((prev) => ({
      ...prev,
      loginHistory: [],
      auditLogs: appendAudit(prev, 'Session Management', 'Deleted', 'Cleared login history'),
    }));
    notify('Login history cleared', 'info');
  };

  const resetDemoData = () => {
    const current = state.currentRoleId;
    const fresh = initialState();
    setState({...fresh, currentRoleId: current, activeSection: state.activeSection});
    localStorage.removeItem(STORAGE_KEY);
    notify('Workspace data cleared', 'info');
  };

  /* =====================================================================
   * DICE CREDIT MANAGEMENT — RBAC, IDEMPOTENCY & AUDITABLE LEDGER
   * ===================================================================== */
  const stampDateTime = () => {
    const d = new Date().toISOString().slice(0, 10);
    return `${d} ${nowTime()}`;
  };

  const getCurrentRecruiterCreditAccount = (): DiceCreditAllocation | null =>
    findAllocationForCurrentUser(
      state.diceCreditAllocations,
      currentUser,
      state.activeManagedEmail
    );

  const ensureCreditAdminAccess = (actionName: string): boolean => {
    if (canModifyDiceCredits(currentUser, state.diceCreditSettings)) return true;
    notify(`Access denied: only authorized Admin users can ${actionName}.`, 'warning');
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(
        prev,
        'Dice Credit Management',
        'Updated',
        `BLOCKED unauthorized attempt by ${currentUser?.name || 'Unknown'} to ${actionName}`
      ),
    }));
    return false;
  };

  const assignDiceCredits: AtsContextValue['assignDiceCredits'] = (payload) => {
    if (!ensureCreditAdminAccess('assign Dice credits')) return false;
    const amount = Math.max(0, Math.round(Number(payload.allocatedCredits) || 0));
    const empId = payload.employeeId.trim().toUpperCase();
    const recName = payload.recruiterName.trim();
    if (!recName || !empId) {
      notify('Please select a recruiter and verify Employee ID.', 'warning');
      return false;
    }
    const stamp = stampDateTime();
    setState((prev) => {
      const existing = prev.diceCreditAllocations.find(
        (a) =>
          (payload.recruiterId && a.recruiterId === payload.recruiterId) ||
          a.employeeId.toUpperCase() === empId
      );
      let nextAllocations: DiceCreditAllocation[];
      let tx: DiceCreditTransaction;
      const targetRecId =
        existing?.recruiterId ||
        payload.recruiterId ||
        `rec-${empId.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;

      if (existing) {
        const beforeAvail = getAvailableCredits(existing);
        const updated: DiceCreditAllocation = {
          ...existing,
          recruiterName: recName,
          employeeId: empId,
          email: payload.email || existing.email,
          department: payload.department || 'Recruitment',
          teamLead: payload.teamLead || existing.teamLead,
          allocatedCredits: amount,
          usedCredits: Math.min(existing.usedCredits, amount),
          allocationType: payload.allocationType,
          validFrom: payload.validFrom,
          validUntil: payload.validUntil,
          remarks: payload.remarks,
          status: payload.status,
          updatedBy: currentUser?.name || 'Admin',
          updatedAt: stamp,
        };
        const afterAvail = getAvailableCredits(updated);
        nextAllocations = prev.diceCreditAllocations.map((a) =>
          a.id === existing.id ? updated : a
        );
        tx = {
          id: `dctx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          recruiterId: targetRecId,
          recruiterName: recName,
          employeeId: empId,
          type: 'Allocation',
          credits: afterAvail - beforeAvail,
          balanceBefore: beforeAvail,
          balanceAfter: afterAvail,
          reason:
            payload.remarks ||
            `${payload.allocationType} allocation updated to ${amount.toLocaleString()} credits (${formatDisplayDate(payload.validFrom)} – ${formatDisplayDate(payload.validUntil)})`,
          performedBy: currentUser?.name || 'Admin',
          timestamp: stamp,
        };
      } else {
        const created: DiceCreditAllocation = {
          id: `dca-${Date.now()}`,
          recruiterId: targetRecId,
          recruiterName: recName,
          employeeId: empId,
          email: payload.email,
          department: payload.department || 'Recruitment',
          teamLead: payload.teamLead || 'Unassigned',
          allocatedCredits: amount,
          usedCredits: 0,
          allocationType: payload.allocationType,
          validFrom: payload.validFrom,
          validUntil: payload.validUntil,
          remarks: payload.remarks,
          status: payload.status,
          updatedBy: currentUser?.name || 'Admin',
          updatedAt: stamp,
        };
        nextAllocations = [created, ...prev.diceCreditAllocations];
        tx = {
          id: `dctx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          recruiterId: targetRecId,
          recruiterName: recName,
          employeeId: empId,
          type: 'Allocation',
          credits: amount,
          balanceBefore: 0,
          balanceAfter: amount,
          reason:
            payload.remarks ||
            `Assigned ${amount.toLocaleString()} ${payload.allocationType.toLowerCase()} credits`,
          performedBy: currentUser?.name || 'Admin',
          timestamp: stamp,
        };
      }

      return {
        ...prev,
        diceCreditAllocations: nextAllocations,
        diceCreditTransactions: [tx, ...prev.diceCreditTransactions],
        notifications: appendNotification(
          prev,
          `Dice Credits Assigned — ${recName}`,
          'Dice credits assigned successfully.',
          'system',
          'home'
        ),
        auditLogs: appendAudit(
          prev,
          'Dice Credit Management',
          existing ? 'Updated' : 'Created',
          `${recName} (${empId}) — ${amount.toLocaleString()} ${payload.allocationType} credits`
        ),
      };
    });
    notify('Dice credits assigned successfully.', 'success');
    return true;
  };

  const adjustDiceCredits: AtsContextValue['adjustDiceCredits'] = (
    allocationId,
    mode,
    amountRaw,
    reason
  ) => {
    if (!ensureCreditAdminAccess(mode === 'increase' ? 'increase Dice credits' : 'reduce Dice credits')) {
      return false;
    }
    const amount = Math.round(Number(amountRaw) || 0);
    if (amount <= 0) {
      notify('Enter a credit amount greater than 0.', 'warning');
      return false;
    }
    const stamp = stampDateTime();
    setState((prev) => {
      const target = prev.diceCreditAllocations.find((a) => a.id === allocationId);
      if (!target) return prev;
      const beforeAvail = getAvailableCredits(target);
      const nextAllocated =
        mode === 'increase'
          ? target.allocatedCredits + amount
          : Math.max(target.usedCredits, target.allocatedCredits - amount);
      const actualDelta = nextAllocated - target.allocatedCredits;
      const afterAvail = Math.max(0, nextAllocated - target.usedCredits);
      const updated: DiceCreditAllocation = {
        ...target,
        allocatedCredits: nextAllocated,
        updatedBy: currentUser?.name || 'Admin',
        updatedAt: stamp,
      };
      const tx: DiceCreditTransaction = {
        id: `dctx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        recruiterId: target.recruiterId,
        recruiterName: target.recruiterName,
        employeeId: target.employeeId,
        type: mode === 'increase' ? 'Increase' : 'Reduction',
        credits: actualDelta,
        balanceBefore: beforeAvail,
        balanceAfter: afterAvail,
        reason:
          reason.trim() ||
          (mode === 'increase'
            ? `Admin increased allocation by ${actualDelta.toLocaleString()} credits`
            : `Admin reduced allocation by ${Math.abs(actualDelta).toLocaleString()} credits`),
        performedBy: currentUser?.name || 'Admin',
        timestamp: stamp,
      };
      const lowPct = prev.diceCreditSettings.lowCreditThresholdPercent || 20;
      const isLow =
        updated.allocatedCredits > 0 &&
        (afterAvail / updated.allocatedCredits) * 100 <= lowPct;
      return {
        ...prev,
        diceCreditAllocations: prev.diceCreditAllocations.map((a) =>
          a.id === allocationId ? updated : a
        ),
        diceCreditTransactions: [tx, ...prev.diceCreditTransactions],
        notifications: isLow
          ? appendNotification(
              prev,
              `Low Dice Credits — ${target.recruiterName}`,
              'Your Dice credits are running low.',
              'system',
              'home'
            )
          : prev.notifications,
        auditLogs: appendAudit(
          prev,
          'Dice Credit Management',
          'Updated',
          `${mode === 'increase' ? 'Increased' : 'Reduced'} ${target.recruiterName} (${target.employeeId}) by ${Math.abs(actualDelta)} credits`
        ),
      };
    });
    notify(
      mode === 'increase'
        ? `Added ${amount.toLocaleString()} credits successfully.`
        : `Reduced credits by up to ${amount.toLocaleString()}.`,
      'success'
    );
    return true;
  };

  const resetMonthlyDiceCredits: AtsContextValue['resetMonthlyDiceCredits'] = (
    allocationId
  ) => {
    if (!ensureCreditAdminAccess('reset monthly Dice credits')) return false;
    const stamp = stampDateTime();
    const newStart = startOfMonthIso();
    const newEnd = endOfMonthIso();
    setState((prev) => {
      const targets = allocationId
        ? prev.diceCreditAllocations.filter((a) => a.id === allocationId)
        : prev.diceCreditAllocations;
      if (!targets.length) return prev;
      const targetIds = new Set(targets.map((t) => t.id));
      const newTxs: DiceCreditTransaction[] = targets.map((t, i) => {
        const beforeAvail = getAvailableCredits(t);
        return {
          id: `dctx-${Date.now()}-${i}`,
          recruiterId: t.recruiterId,
          recruiterName: t.recruiterName,
          employeeId: t.employeeId,
          type: 'Monthly Reset',
          credits: t.allocatedCredits - beforeAvail,
          balanceBefore: beforeAvail,
          balanceAfter: t.allocatedCredits,
          reason: `Monthly cycle renewed — ${t.allocatedCredits.toLocaleString()} credits available through ${formatDisplayDate(newEnd)}`,
          performedBy: currentUser?.name || 'Admin',
          timestamp: stamp,
        };
      });
      return {
        ...prev,
        diceCreditAllocations: prev.diceCreditAllocations.map((a) =>
          targetIds.has(a.id)
            ? {
                ...a,
                usedCredits: 0,
                validFrom: newStart,
                validUntil: newEnd,
                status: a.status === 'Expired' ? 'Active' : a.status,
                updatedBy: currentUser?.name || 'Admin',
                updatedAt: stamp,
              }
            : a
        ),
        diceCreditTransactions: [...newTxs, ...prev.diceCreditTransactions],
        notifications: appendNotification(
          prev,
          allocationId
            ? `Monthly Credits Renewed — ${targets[0].recruiterName}`
            : `Monthly Credits Renewed (${targets.length} Recruiters)`,
          'Your monthly Dice credits have been renewed.',
          'system',
          'home'
        ),
        auditLogs: appendAudit(
          prev,
          'Dice Credit Management',
          'Updated',
          allocationId
            ? `Reset monthly credits for ${targets[0].recruiterName} (${targets[0].employeeId})`
            : `Reset monthly credits for all ${targets.length} recruiters`
        ),
      };
    });
    notify('Your monthly Dice credits have been renewed.', 'success');
    return true;
  };

  const transferDiceCredits: AtsContextValue['transferDiceCredits'] = (
    fromId,
    toId,
    amountRaw,
    reason
  ) => {
    if (!ensureCreditAdminAccess('transfer Dice credits')) return false;
    const amount = Math.round(Number(amountRaw) || 0);
    if (!fromId || !toId || fromId === toId) {
      notify('Select two different recruiters for credit transfer.', 'warning');
      return false;
    }
    if (amount <= 0) {
      notify('Enter a transfer amount greater than 0.', 'warning');
      return false;
    }
    const fromAlloc = state.diceCreditAllocations.find((a) => a.id === fromId);
    const toAlloc = state.diceCreditAllocations.find((a) => a.id === toId);
    if (!fromAlloc || !toAlloc) return false;
    const fromAvail = getAvailableCredits(fromAlloc);
    if (amount > fromAvail) {
      notify(
        `${fromAlloc.recruiterName} only has ${fromAvail.toLocaleString()} available credits to transfer.`,
        'warning'
      );
      return false;
    }
    const stamp = stampDateTime();
    setState((prev) => {
      const f = prev.diceCreditAllocations.find((a) => a.id === fromId);
      const t = prev.diceCreditAllocations.find((a) => a.id === toId);
      if (!f || !t) return prev;
      const fBefore = getAvailableCredits(f);
      const tBefore = getAvailableCredits(t);
      const fUpdated: DiceCreditAllocation = {
        ...f,
        allocatedCredits: Math.max(f.usedCredits, f.allocatedCredits - amount),
        updatedBy: currentUser?.name || 'Admin',
        updatedAt: stamp,
      };
      const tUpdated: DiceCreditAllocation = {
        ...t,
        allocatedCredits: t.allocatedCredits + amount,
        updatedBy: currentUser?.name || 'Admin',
        updatedAt: stamp,
      };
      const txOut: DiceCreditTransaction = {
        id: `dctx-${Date.now()}-out`,
        recruiterId: f.recruiterId,
        recruiterName: f.recruiterName,
        employeeId: f.employeeId,
        type: 'Transfer Out',
        credits: -amount,
        balanceBefore: fBefore,
        balanceAfter: getAvailableCredits(fUpdated),
        reason: reason.trim() || `Transferred ${amount.toLocaleString()} credits to ${t.recruiterName} (${t.employeeId})`,
        performedBy: currentUser?.name || 'Admin',
        timestamp: stamp,
      };
      const txIn: DiceCreditTransaction = {
        id: `dctx-${Date.now()}-in`,
        recruiterId: t.recruiterId,
        recruiterName: t.recruiterName,
        employeeId: t.employeeId,
        type: 'Transfer In',
        credits: amount,
        balanceBefore: tBefore,
        balanceAfter: getAvailableCredits(tUpdated),
        reason: reason.trim() || `Received ${amount.toLocaleString()} credits from ${f.recruiterName} (${f.employeeId})`,
        performedBy: currentUser?.name || 'Admin',
        timestamp: stamp,
      };
      return {
        ...prev,
        diceCreditAllocations: prev.diceCreditAllocations.map((a) =>
          a.id === fromId ? fUpdated : a.id === toId ? tUpdated : a
        ),
        diceCreditTransactions: [txIn, txOut, ...prev.diceCreditTransactions],
        notifications: appendNotification(
          prev,
          `Credits Transferred — ${amount.toLocaleString()} Credits`,
          `${amount.toLocaleString()} Dice credits transferred from ${f.recruiterName} to ${t.recruiterName}.`,
          'system',
          'adm-dice-credits'
        ),
        auditLogs: appendAudit(
          prev,
          'Dice Credit Management',
          'Updated',
          `Transferred ${amount} credits: ${f.employeeId} → ${t.employeeId}`
        ),
      };
    });
    notify(`Transferred ${amount.toLocaleString()} credits successfully.`, 'success');
    return true;
  };

  const extendDiceCreditValidity: AtsContextValue['extendDiceCreditValidity'] = (
    allocationId,
    newValidUntil,
    reason
  ) => {
    if (!ensureCreditAdminAccess('extend Dice credit validity')) return false;
    if (!newValidUntil) {
      notify('Select a valid expiry date.', 'warning');
      return false;
    }
    const stamp = stampDateTime();
    setState((prev) => {
      const target = prev.diceCreditAllocations.find((a) => a.id === allocationId);
      if (!target) return prev;
      const avail = getAvailableCredits(target);
      const today = new Date().toISOString().slice(0, 10);
      const nextStatus =
        target.status === 'Expired' && newValidUntil >= today ? 'Active' : target.status;
      const tx: DiceCreditTransaction = {
        id: `dctx-${Date.now()}`,
        recruiterId: target.recruiterId,
        recruiterName: target.recruiterName,
        employeeId: target.employeeId,
        type: 'Validity Extension',
        credits: 0,
        balanceBefore: avail,
        balanceAfter: avail,
        reason:
          reason.trim() ||
          `Extended validity from ${formatDisplayDate(target.validUntil)} to ${formatDisplayDate(newValidUntil)}`,
        performedBy: currentUser?.name || 'Admin',
        timestamp: stamp,
      };
      return {
        ...prev,
        diceCreditAllocations: prev.diceCreditAllocations.map((a) =>
          a.id === allocationId
            ? {
                ...a,
                validUntil: newValidUntil,
                status: nextStatus,
                updatedBy: currentUser?.name || 'Admin',
                updatedAt: stamp,
              }
            : a
        ),
        diceCreditTransactions: [tx, ...prev.diceCreditTransactions],
        auditLogs: appendAudit(
          prev,
          'Dice Credit Management',
          'Updated',
          `Extended validity for ${target.recruiterName} (${target.employeeId}) to ${newValidUntil}`
        ),
      };
    });
    notify(`Credit validity extended to ${formatDisplayDate(newValidUntil)}.`, 'success');
    return true;
  };

  const setDiceCreditStatus: AtsContextValue['setDiceCreditStatus'] = (
    allocationId,
    status,
    reason
  ) => {
    if (!ensureCreditAdminAccess('update Dice credit status')) return false;
    const stamp = stampDateTime();
    setState((prev) => {
      const target = prev.diceCreditAllocations.find((a) => a.id === allocationId);
      if (!target) return prev;
      const avail = getAvailableCredits(target);
      const tx: DiceCreditTransaction = {
        id: `dctx-${Date.now()}`,
        recruiterId: target.recruiterId,
        recruiterName: target.recruiterName,
        employeeId: target.employeeId,
        type: 'Status Change',
        credits: 0,
        balanceBefore: avail,
        balanceAfter: avail,
        reason: reason?.trim() || `Status changed from ${target.status} to ${status}`,
        performedBy: currentUser?.name || 'Admin',
        timestamp: stamp,
      };
      return {
        ...prev,
        diceCreditAllocations: prev.diceCreditAllocations.map((a) =>
          a.id === allocationId
            ? {...a, status, updatedBy: currentUser?.name || 'Admin', updatedAt: stamp}
            : a
        ),
        diceCreditTransactions: [tx, ...prev.diceCreditTransactions],
        auditLogs: appendAudit(
          prev,
          'Dice Credit Management',
          'Status Changed',
          `${target.recruiterName} (${target.employeeId}) → ${status}`
        ),
      };
    });
    notify(`Dice credit account marked as ${status}.`, status === 'Active' ? 'success' : 'warning');
    return true;
  };

  const refundDiceTransaction: AtsContextValue['refundDiceTransaction'] = (
    transactionId,
    reason
  ) => {
    if (!ensureCreditAdminAccess('refund Dice credits')) return false;
    const targetTx = state.diceCreditTransactions.find((t) => t.id === transactionId);
    if (!targetTx || targetTx.type !== 'Usage Deduction' || targetTx.credits >= 0) {
      notify('Only completed usage deductions can be refunded.', 'warning');
      return false;
    }
    if (targetTx.refunded) {
      notify('This transaction has already been refunded.', 'info');
      return false;
    }
    const refundAmount = Math.abs(targetTx.credits);
    const stamp = stampDateTime();
    setState((prev) => {
      const alloc = prev.diceCreditAllocations.find(
        (a) => a.recruiterId === targetTx.recruiterId || a.employeeId === targetTx.employeeId
      );
      if (!alloc) return prev;
      const beforeAvail = getAvailableCredits(alloc);
      const nextUsed = Math.max(0, alloc.usedCredits - refundAmount);
      const afterAvail = Math.max(0, alloc.allocatedCredits - nextUsed);
      const refundTx: DiceCreditTransaction = {
        id: `dctx-ref-${Date.now()}`,
        recruiterId: alloc.recruiterId,
        recruiterName: alloc.recruiterName,
        employeeId: alloc.employeeId,
        type: 'Refund',
        credits: refundAmount,
        balanceBefore: beforeAvail,
        balanceAfter: afterAvail,
        reason: reason?.trim() || `Refund of deduction ${targetTx.id} (${targetTx.reason})`,
        performedBy: currentUser?.name || 'Admin',
        idempotencyKey: makeCreditIdempotencyKey('refund', alloc.recruiterId, targetTx.id),
        timestamp: stamp,
      };
      return {
        ...prev,
        diceCreditAllocations: prev.diceCreditAllocations.map((a) =>
          a.id === alloc.id
            ? {...a, usedCredits: nextUsed, updatedBy: currentUser?.name || 'Admin', updatedAt: stamp}
            : a
        ),
        diceCreditTransactions: [
          refundTx,
          ...prev.diceCreditTransactions.map((t) =>
            t.id === transactionId ? {...t, refunded: true} : t
          ),
        ],
        diceCreditUsageHistory: prev.diceCreditUsageHistory.map((u) =>
          targetTx.idempotencyKey && u.idempotencyKey === targetTx.idempotencyKey
            ? {...u, status: 'Refunded'}
            : u
        ),
        auditLogs: appendAudit(
          prev,
          'Dice Credit Management',
          'Updated',
          `Refunded ${refundAmount} credits to ${alloc.recruiterName} (${alloc.employeeId})`
        ),
      };
    });
    notify(`Refunded ${refundAmount} credit(s) successfully.`, 'success');
    return true;
  };

  const updateDiceCreditSettings: AtsContextValue['updateDiceCreditSettings'] = (patch) => {
    if (!ensureCreditAdminAccess('update Dice credit settings')) return false;
    setState((prev) => ({
      ...prev,
      diceCreditSettings: {...prev.diceCreditSettings, ...patch},
      auditLogs: appendAudit(
        prev,
        'Dice Credit Management',
        'Updated',
        'Updated authorized Dice billing rules & credit settings'
      ),
    }));
    notify('Dice credit billing settings saved.', 'success');
    return true;
  };

  const consumeDiceCredits: AtsContextValue['consumeDiceCredits'] = (
    action,
    queryOrCandidate,
    idempotencyKey,
    overrideCost
  ) => {
    const settings = state.diceCreditSettings;
    const alloc = findAllocationForCurrentUser(
      state.diceCreditAllocations,
      currentUser,
      state.activeManagedEmail
    );

    const ruleCost =
      overrideCost !== undefined
        ? Math.max(0, Math.round(overrideCost))
        : action === 'Dice Search'
        ? settings.searchCost
        : action === 'Profile View'
        ? settings.profileViewCost
        : action === 'Resume Download'
        ? settings.resumeDownloadCost
        : settings.contactRevealCost;

    // Non-recruiter accounts (e.g., Admin / Super Admin) still log activity if no personal allocation exists
    if (!alloc) {
      return {ok: true, creditsDeducted: 0};
    }

    // Idempotency guard: prevent duplicate credit deductions during API retries / repeat views
    if (
      settings.preventDuplicateDeductions &&
      idempotencyKey &&
      state.diceProcessedDeductionKeys.includes(idempotencyKey)
    ) {
      return {
        ok: true,
        duplicate: true,
        creditsDeducted: 0,
        balanceAfter: getAvailableCredits(alloc),
      };
    }

    const expired = isAllocationExpired(alloc);
    const available = getAvailableCredits(alloc);

    if (settings.enforceCreditCheck) {
      if (alloc.status === 'Suspended') {
        const msg = 'Your Dice credits are suspended by Admin. Search actions are blocked.';
        notify(msg, 'warning');
        return {ok: false, blocked: true, creditsDeducted: 0, balanceAfter: available, error: msg};
      }
      if (alloc.status === 'Inactive') {
        const msg = 'Your Dice credit allocation is inactive. Contact Admin.';
        notify(msg, 'warning');
        return {ok: false, blocked: true, creditsDeducted: 0, balanceAfter: available, error: msg};
      }
      if (expired) {
        const msg = 'Your Dice credits have expired.';
        notify(msg, 'warning');
        pushNotification('Dice Credits Expired', msg, 'system', 'home');
        return {ok: false, blocked: true, creditsDeducted: 0, balanceAfter: available, error: msg};
      }
      if (ruleCost > 0 && available < ruleCost) {
        const msg = `Insufficient Dice credits (${available} remaining, ${ruleCost} required for ${action}).`;
        notify(msg, 'warning');
        return {ok: false, blocked: true, creditsDeducted: 0, balanceAfter: available, error: msg};
      }
    }

    const stamp = stampDateTime();
    const afterAvail = Math.max(0, available - ruleCost);
    const nextUsed = alloc.usedCredits + ruleCost;
    const usageEntry: DiceCreditUsageEntry = {
      id: `dcu-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      recruiterId: alloc.recruiterId,
      recruiterName: alloc.recruiterName,
      employeeId: alloc.employeeId,
      action,
      queryOrCandidate,
      creditsUsed: ruleCost,
      balanceAfter: afterAvail,
      idempotencyKey,
      timestamp: stamp,
      status: 'Completed',
    };

    const lowPct = settings.lowCreditThresholdPercent || 20;
    const crossedLow =
      ruleCost > 0 &&
      alloc.allocatedCredits > 0 &&
      (available / alloc.allocatedCredits) * 100 > lowPct &&
      (afterAvail / alloc.allocatedCredits) * 100 <= lowPct;

    setState((prev) => {
      const txList =
        ruleCost > 0
          ? [
              {
                id: `dctx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                recruiterId: alloc.recruiterId,
                recruiterName: alloc.recruiterName,
                employeeId: alloc.employeeId,
                type: 'Usage Deduction' as const,
                credits: -ruleCost,
                balanceBefore: available,
                balanceAfter: afterAvail,
                reason: `${action}: ${queryOrCandidate}`,
                performedBy: currentUser?.name || alloc.recruiterName,
                idempotencyKey,
                timestamp: stamp,
              },
              ...prev.diceCreditTransactions,
            ]
          : prev.diceCreditTransactions;

      return {
        ...prev,
        diceCreditAllocations:
          ruleCost > 0
            ? prev.diceCreditAllocations.map((a) =>
                a.id === alloc.id ? {...a, usedCredits: nextUsed, updatedAt: stamp} : a
              )
            : prev.diceCreditAllocations,
        diceCreditUsageHistory: [usageEntry, ...prev.diceCreditUsageHistory.slice(0, 199)],
        diceCreditTransactions: txList,
        diceProcessedDeductionKeys: idempotencyKey
          ? [...prev.diceProcessedDeductionKeys.slice(-499), idempotencyKey]
          : prev.diceProcessedDeductionKeys,
        notifications: crossedLow
          ? appendNotification(
              prev,
              'Dice Credits Running Low',
              'Your Dice credits are running low.',
              'system',
              'home'
            )
          : prev.notifications,
      };
    });

    if (crossedLow) {
      notify('Your Dice credits are running low.', 'warning');
    }

    return {
      ok: true,
      creditsDeducted: ruleCost,
      balanceAfter: afterAvail,
    };
  };

  /* =====================================================================
   * SECURITY SETTINGS SUITE — RBAC, AUDIT, DEVICES, API KEYS & ALERTS
   * ===================================================================== */
  const isSecurityAdmin = () =>
    currentUser?.id === 'admin' || currentUser?.id === 'super-admin';

  const generateSecureToken = (prefix: string): {raw: string; masked: string} => {
    const bytes = new Uint8Array(18);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const suffix = hex.slice(-4);
    return {raw: `${prefix}${hex}`, masked: `${prefix}••••${suffix}`};
  };

  const guardSecurityAdmin = (attemptedAction: string): boolean => {
    if (isSecurityAdmin()) return true;
    const stamp = `2026-12-22 ${nowTime()}`;
    setState((prev) => ({
      ...prev,
      auditLogs: appendAudit(prev, 'Security Settings', 'Status Changed', `Blocked unauthorized: ${attemptedAction}`, {
        result: 'Failed',
      }),
      securityAlerts: [
        {
          id: `alt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          severity: 'High',
          category: 'Unauthorized Access',
          title: 'Blocked security policy change attempt',
          description: `${currentUser?.name || 'Unknown'} (${currentUser?.role || 'Guest'}) attempted: ${attemptedAction}.`,
          userOrIp: `${currentUser?.name || 'Unknown'} · 192.168.10.14`,
          timestamp: stamp,
          status: 'Open',
        },
        ...prev.securityAlerts,
      ],
    }));
    notify('Only authorized Admin or Super Admin users can modify security settings.', 'warning');
    return false;
  };

  const addSecurityAlert = (
    alert: Omit<SecurityAlertRecord, 'id' | 'timestamp' | 'status'>
  ) => {
    const stamp = `2026-12-22 ${nowTime()}`;
    setState((prev) => ({
      ...prev,
      securityAlerts: [
        {
          ...alert,
          id: `alt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: stamp,
          status: 'Open',
        },
        ...prev.securityAlerts.slice(0, 99),
      ],
    }));
  };

  const updateSecuritySuiteConfig = (patch: Partial<SecuritySuiteConfig>): boolean => {
    if (!guardSecurityAdmin('Update security policy configuration')) return false;
    const stamp = `2026-12-22 ${nowTime()}`;
    const changedKeys = Object.keys(patch);
    const prevMfa = state.securitySuiteConfig.mfaEnabled;
    const prevIp = state.securitySuiteConfig.ipRestrictionEnabled;

    setState((prev) => {
      const nextCfg: SecuritySuiteConfig = {
        ...prev.securitySuiteConfig,
        ...patch,
      };
      const newAlerts: SecurityAlertRecord[] = [];
      if (patch.mfaEnabled === false && prevMfa) {
        newAlerts.push({
          id: `alt-mfa-${Date.now()}`,
          severity: 'Critical',
          category: 'MFA Disabled',
          title: 'Global MFA enforcement disabled',
          description: `${currentUser?.name || 'Admin'} turned off global Multi-Factor Authentication.`,
          userOrIp: `${currentUser?.name || 'Admin'} · 192.168.10.14`,
          timestamp: stamp,
          status: 'Open',
        });
      }
      if (
        patch.ipRestrictionEnabled !== undefined &&
        patch.ipRestrictionEnabled !== prevIp
      ) {
        newAlerts.push({
          id: `alt-ip-${Date.now()}`,
          severity: 'Medium',
          category: 'Admin Permission Change',
          title: `IP restrictions ${patch.ipRestrictionEnabled ? 'enabled' : 'disabled'}`,
          description: `IP access restriction policy was updated by ${currentUser?.name || 'Admin'}.`,
          userOrIp: `${currentUser?.name || 'Admin'} · 192.168.10.14`,
          timestamp: stamp,
          status: 'Open',
        });
      }

      return {
        ...prev,
        securitySuiteConfig: nextCfg,
        platformSettings: {
          ...prev.platformSettings,
          security: {
            ...prev.platformSettings.security,
            minPasswordLength: nextCfg.minPasswordLength,
            passwordExpiryDays: nextCfg.passwordExpiryDays,
            sessionTimeoutMinutes: nextCfg.idleSessionTimeoutMinutes,
            requireTwoFactor: nextCfg.mfaEnabled,
            maxLoginAttempts: nextCfg.maxFailedLoginAttempts,
            ipAllowlist: nextCfg.allowedIps,
            enforceRbac: nextCfg.enforceRbac,
            enforceDepartmentIsolation: nextCfg.enforceDepartmentIsolation,
            suspiciousLoginDetection: nextCfg.authSuspiciousLoginDetection,
            apiAccessControl: nextCfg.apiAuthRequired,
            encryptedBackups: nextCfg.encryptedBackupsEnabled,
            encryptionAtRest: nextCfg.encryptionAtRestEnabled,
            csrfProtection: nextCfg.csrfProtection,
            xssProtection: nextCfg.xssProtection,
            sqlInjectionProtection: nextCfg.sqlInjectionProtection,
            dataRetentionDays: nextCfg.auditRetentionDays,
          },
        },
        securityAlerts: [...newAlerts, ...prev.securityAlerts].slice(0, 100),
        auditLogs: appendAudit(
          prev,
          'Security Configuration',
          'Updated',
          `Updated ${changedKeys.slice(0, 4).join(', ')}${changedKeys.length > 4 ? ` (+${changedKeys.length - 4})` : ''}`,
          {
            previousValue: changedKeys.map((k) => `${k}=${String(prev.securitySuiteConfig[k as keyof SecuritySuiteConfig])}`).slice(0, 2).join('; '),
            newValue: changedKeys.map((k) => `${k}=${String(nextCfg[k as keyof SecuritySuiteConfig])}`).slice(0, 2).join('; '),
          }
        ),
      };
    });
    notify('Security settings updated', 'success');
    return true;
  };

  const toggleSecurityRolePermission = (
    role: string,
    flag: keyof Omit<SecurityRoleMatrixRow, 'role' | 'accessScope'>
  ): boolean => {
    if (!guardSecurityAdmin(`Modify ${flag} permission for ${role}`)) return false;
    const stamp = `2026-12-22 ${nowTime()}`;
    setState((prev) => {
      const target = prev.securityRoleMatrix.find((r) => r.role === role);
      const nextVal = target ? !target[flag] : true;
      const alert: SecurityAlertRecord = {
        id: `alt-perm-${Date.now()}`,
        severity: nextVal && (flag === 'manage' || flag === 'delete' || flag === 'export') ? 'High' : 'Low',
        category: 'Admin Permission Change',
        title: `Role permission changed: ${role}`,
        description: `${currentUser?.name || 'Admin'} set "${flag}" to ${nextVal ? 'Allowed' : 'Denied'} for ${role}.`,
        userOrIp: `${currentUser?.name || 'Admin'} · 192.168.10.14`,
        timestamp: stamp,
        status: 'Open',
      };
      return {
        ...prev,
        securityRoleMatrix: prev.securityRoleMatrix.map((row) =>
          row.role === role ? {...row, [flag]: nextVal} : row
        ),
        securityAlerts: [alert, ...prev.securityAlerts].slice(0, 100),
        auditLogs: appendAudit(prev, 'Role & Permission Management', 'Updated', `${role} · ${flag}`, {
          previousValue: String(Boolean(target?.[flag])),
          newValue: String(nextVal),
        }),
      };
    });
    notify(`Updated ${flag} permission for ${role}`, 'success');
    return true;
  };

  const updateDeviceTrustStatus = (
    deviceId: string,
    status: SecurityDeviceRecord['trustStatus']
  ): boolean => {
    if (!guardSecurityAdmin(`Update device trust status to ${status}`)) return false;
    setState((prev) => {
      const dev = prev.securityDevices.find((d) => d.id === deviceId);
      if (!dev) return prev;
      return {
        ...prev,
        securityDevices: prev.securityDevices.map((d) =>
          d.id === deviceId ? {...d, trustStatus: status} : d
        ),
        managedUsers: prev.managedUsers.map((u) =>
          u.email.toLowerCase() === dev.email.toLowerCase()
            ? {...u, deviceStatus: status === 'Trusted' ? 'Trusted' : 'Untrusted'}
            : u
        ),
        auditLogs: appendAudit(prev, 'Device Management', 'Status Changed', dev.deviceName, {
          previousValue: dev.trustStatus,
          newValue: status,
          ipAddress: dev.ipAddress,
        }),
      };
    });
    notify(`Device marked as ${status}`, status === 'Blocked' ? 'warning' : 'success');
    return true;
  };

  const revokeDeviceSessions = (deviceId: string): boolean => {
    if (!guardSecurityAdmin('Revoke sessions for device')) return false;
    const dev = state.securityDevices.find((d) => d.id === deviceId);
    if (!dev) return false;
    setState((prev) => ({
      ...prev,
      activeSessions: prev.activeSessions.map((s) =>
        s.userEmail.toLowerCase() === dev.email.toLowerCase() ? {...s, active: false} : s
      ),
      auditLogs: appendAudit(prev, 'Session Management', 'Status Changed', `Revoked sessions for ${dev.deviceName}`, {
        ipAddress: dev.ipAddress,
      }),
    }));
    notify(`Sessions revoked for ${dev.deviceName}`, 'info');
    return true;
  };

  const createSecurityApiKey = (
    name: string,
    scope: SecurityApiKeyRecord['scope'],
    expiresInDays: number
  ): string | null => {
    if (!guardSecurityAdmin('Create API key')) return null;
    const trimmed = name.trim();
    if (!trimmed) {
      notify('Enter an API key name', 'warning');
      return null;
    }
    const safeDays = Math.max(1, Math.min(365, Math.round(expiresInDays || 90)));
    const prefix = scope === 'Read-Only' ? 'sages_ro_' : 'sages_live_';
    const token = generateSecureToken(prefix);
    const createdAt = new Date().toISOString().slice(0, 10);
    const expiresDate = new Date(Date.now() + safeDays * 86400000).toISOString().slice(0, 10);
    const record: SecurityApiKeyRecord = {
      id: `key-${Date.now()}`,
      name: trimmed,
      keyPrefix: token.masked,
      scope,
      createdBy: currentUser?.name || 'Admin',
      createdAt,
      expiresAt: expiresDate,
      lastUsedAt: 'Never',
      status: 'Active',
    };
    setState((prev) => ({
      ...prev,
      securityApiKeys: [record, ...prev.securityApiKeys],
      apiAccessLogs: [
        {
          id: `apilog-${Date.now()}`,
          endpoint: '/api/v1/security/keys',
          method: 'POST',
          actor: currentUser?.name || 'Admin',
          ipAddress: '192.168.10.14',
          statusCode: 201,
          result: 'Success',
          timestamp: `2026-12-22 ${nowTime()}`,
        },
        ...prev.apiAccessLogs.slice(0, 99),
      ],
      auditLogs: appendAudit(prev, 'API Security', 'Created', `API Key: ${trimmed} (${token.masked})`, {
        newValue: `scope=${scope}; expires=${expiresDate}`,
      }),
    }));
    notify('API key created. Copy it now—it will not be shown again.', 'success');
    return token.raw;
  };

  const revokeSecurityApiKey = (keyId: string): boolean => {
    if (!guardSecurityAdmin('Revoke API key')) return false;
    setState((prev) => {
      const target = prev.securityApiKeys.find((k) => k.id === keyId);
      if (!target) return prev;
      return {
        ...prev,
        securityApiKeys: prev.securityApiKeys.map((k) =>
          k.id === keyId ? {...k, status: 'Revoked'} : k
        ),
        auditLogs: appendAudit(prev, 'API Security', 'Status Changed', `Revoked API key: ${target.name}`, {
          previousValue: target.status,
          newValue: 'Revoked',
        }),
      };
    });
    notify('API key revoked', 'warning');
    return true;
  };

  const rotateSecurityApiKey = (keyId: string): string | null => {
    if (!guardSecurityAdmin('Rotate API key')) return null;
    const target = state.securityApiKeys.find((k) => k.id === keyId);
    if (!target) return null;
    const prefix = target.scope === 'Read-Only' ? 'sages_ro_' : 'sages_live_';
    const token = generateSecureToken(prefix);
    const expiresDate = new Date(
      Date.now() + (state.securitySuiteConfig.apiAutoKeyRotationDays || 90) * 86400000
    )
      .toISOString()
      .slice(0, 10);
    setState((prev) => ({
      ...prev,
      securityApiKeys: prev.securityApiKeys.map((k) =>
        k.id === keyId
          ? {...k, keyPrefix: token.masked, expiresAt: expiresDate, status: 'Active'}
          : k
      ),
      auditLogs: appendAudit(prev, 'API Security', 'Updated', `Rotated API key: ${target.name}`, {
        previousValue: target.keyPrefix,
        newValue: token.masked,
      }),
    }));
    notify('API key rotated. Copy the new key immediately.', 'success');
    return token.raw;
  };

  const updateSecurityAlertStatus = (
    alertId: string,
    status: SecurityAlertRecord['status']
  ): boolean => {
    if (!guardSecurityAdmin(`Mark security alert ${status}`)) return false;
    setState((prev) => {
      const target = prev.securityAlerts.find((a) => a.id === alertId);
      if (!target) return prev;
      return {
        ...prev,
        securityAlerts: prev.securityAlerts.map((a) =>
          a.id === alertId ? {...a, status} : a
        ),
        auditLogs: appendAudit(prev, 'Security Alerts', 'Status Changed', target.title, {
          previousValue: target.status,
          newValue: status,
        }),
      };
    });
    notify(`Alert marked ${status}`, 'info');
    return true;
  };

  const revokeAllSessionsForUser = (email: string): boolean => {
    if (!guardSecurityAdmin(`Revoke all sessions for ${email}`)) return false;
    setState((prev) => ({
      ...prev,
      activeSessions: prev.activeSessions.map((s) =>
        s.userEmail.toLowerCase() === email.toLowerCase() ? {...s, active: false} : s
      ),
      auditLogs: appendAudit(prev, 'Session Management', 'Status Changed', `Revoked all sessions for ${email}`),
    }));
    notify(`All active sessions revoked for ${email}`, 'info');
    return true;
  };

  const terminateAllActiveSessions = (): boolean => {
    if (!guardSecurityAdmin('Terminate all active sessions')) return false;
    setState((prev) => ({
      ...prev,
      activeSessions: prev.activeSessions.map((s) => ({...s, active: false})),
      auditLogs: appendAudit(prev, 'Session Management', 'Bulk Action', 'Terminated all active user sessions'),
    }));
    notify('All active sessions terminated', 'warning');
    return true;
  };

  const forcePasswordChangeForUser = (userId: string): boolean => {
    if (!guardSecurityAdmin('Force password change')) return false;
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === userId);
      if (!target) return prev;
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId ? {...u, mustChangePassword: true} : u
        ),
        auditLogs: appendAudit(prev, 'User Access Control', 'Updated', `Forced password change: ${target.name}`, {
          newValue: 'mustChangePassword=true',
        }),
      };
    });
    notify('User will be prompted to change password on next login', 'info');
    return true;
  };

  const suspendManagedUser = (userId: string): boolean => {
    if (!guardSecurityAdmin('Suspend user account')) return false;
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === userId);
      if (!target) return prev;
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId ? {...u, status: 'Suspended'} : u
        ),
        activeSessions: prev.securitySuiteConfig.logoutOnAccountSuspension
          ? prev.activeSessions.map((s) =>
              s.userEmail.toLowerCase() === target.email.toLowerCase() ? {...s, active: false} : s
            )
          : prev.activeSessions,
        auditLogs: appendAudit(prev, 'User Access Control', 'Status Changed', `Suspended account: ${target.name}`, {
          previousValue: target.status,
          newValue: 'Suspended',
        }),
      };
    });
    notify('Account suspended and active sessions revoked', 'warning');
    return true;
  };

  const toggleUserLoginRestriction = (userId: string): boolean => {
    if (!guardSecurityAdmin('Toggle user login restriction')) return false;
    setState((prev) => {
      const target = prev.managedUsers.find((u) => u.id === userId);
      if (!target) return prev;
      const next = !target.loginRestricted;
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId ? {...u, loginRestricted: next} : u
        ),
        auditLogs: appendAudit(prev, 'User Access Control', 'Status Changed', `Login restriction: ${target.name}`, {
          previousValue: String(Boolean(target.loginRestricted)),
          newValue: String(next),
        }),
      };
    });
    notify('User login access restriction updated', 'info');
    return true;
  };

  /* =====================================================================
   * USER ACCESS MANAGEMENT — PROFILES, RBAC, NO SELF-ESCALATION & REQUESTS
   * ===================================================================== */
  const getUamProfile = (user: ManagedUser): UamUserPermissionProfile => {
    const existing = state.uamProfiles[user.id];
    if (existing) return existing;
    return buildDefaultUamProfile(user.id, user.email, user.role, user.department);
  };

  const isSelfAccount = (user: ManagedUser): boolean => {
    if (!currentUser) return false;
    return (
      user.email.toLowerCase() === currentUser.email.toLowerCase() ||
      user.id === currentUser.id
    );
  };

  const appendUamHistory = (
    prev: PersistedState,
    entry: Omit<UamAccessHistoryEntry, 'id' | 'timestamp' | 'ipAddress' | 'changedBy'>
  ): UamAccessHistoryEntry[] => [
    {
      ...entry,
      id: `uah-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      changedBy: currentUser?.name || 'Admin',
      timestamp: `2026-12-22 ${nowTime()}`,
      ipAddress: '192.168.10.14',
    },
    ...prev.uamAccessHistory.slice(0, 199),
  ];

  const updateUamLoginAccess = (
    userId: string,
    patch: Partial<
      Pick<
        UamUserPermissionProfile,
        'loginEnabled' | 'loginExpiryDate' | 'restrictByIp' | 'restrictUntrustedDevices'
      >
    >,
    remarks = 'Updated login access policy'
  ): boolean => {
    if (!guardSecurityAdmin('Modify user login access')) return false;
    const target = state.managedUsers.find((u) => u.id === userId);
    if (!target) return false;

    setState((prev) => {
      const currentProf =
        prev.uamProfiles[userId] ||
        buildDefaultUamProfile(target.id, target.email, target.role, target.department);
      const nextProf: UamUserPermissionProfile = {...currentProf, ...patch};
      const disableLogin = patch.loginEnabled === false;
      return {
        ...prev,
        uamProfiles: {...prev.uamProfiles, [userId]: nextProf},
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId && patch.loginEnabled !== undefined
            ? {...u, loginRestricted: !patch.loginEnabled}
            : u
        ),
        activeSessions: disableLogin
          ? prev.activeSessions.map((s) =>
              s.userEmail.toLowerCase() === target.email.toLowerCase() ? {...s, active: false} : s
            )
          : prev.activeSessions,
        uamAccessHistory: appendUamHistory(prev, {
          userId: target.employeeCode || target.id,
          employeeName: target.name,
          action: 'Login Access Change',
          previousAccess: `Login=${currentProf.loginEnabled ? 'Enabled' : 'Disabled'}; IP=${currentProf.restrictByIp}`,
          newAccess: `Login=${nextProf.loginEnabled ? 'Enabled' : 'Disabled'}; IP=${nextProf.restrictByIp}`,
          approvedBy: currentUser?.name || 'Admin',
          remarks,
        }),
        auditLogs: appendAudit(
          prev,
          'User Access Management',
          'Updated',
          `Login access updated: ${target.name}`,
          {
            previousValue: `loginEnabled=${currentProf.loginEnabled}`,
            newValue: `loginEnabled=${nextProf.loginEnabled}`,
          }
        ),
      };
    });
    notify(`Login access updated for ${target.name}`, 'success');
    return true;
  };

  const assignUamUserRole = (
    userId: string,
    department: string,
    designation: string,
    newRole: string,
    remarks = 'Role assignment update'
  ): boolean => {
    if (!guardSecurityAdmin('Assign user role')) return false;
    const target = state.managedUsers.find((u) => u.id === userId);
    if (!target) return false;
    if (isSelfAccount(target)) {
      notify('Users cannot modify or grant permissions to their own account.', 'warning');
      return false;
    }

    const isPrivilegedRole =
      newRole === 'Super Admin' || newRole === 'Admin' || newRole === 'IT Admin';
    const mappedDept: Department =
      department === 'Sales' ? 'Sales' : 'Recruitment';

    setState((prev) => {
      const approvalEntry = isPrivilegedRole
        ? [
            {
              id: `apr-${Date.now()}`,
              activity: 'Grant privileged role access',
              authority: 'Super Admin',
              requestedBy: currentUser?.name || 'Admin',
              targetLabel: `${target.name} → ${newRole}`,
              details: remarks,
              status: 'Pending' as const,
              createdAt: `2026-12-22 ${nowTime()}`,
            },
          ]
        : [];
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId
            ? {
                ...u,
                department: mappedDept,
                departmentName: department,
                designation,
                role: newRole,
                roleId: newRole.toLowerCase().replace(/\s+/g, '-'),
              }
            : u
        ),
        uamProfiles: {
          ...prev.uamProfiles,
          [userId]: buildDefaultUamProfile(target.id, target.email, newRole, department),
        },
        approvals: [...approvalEntry, ...prev.approvals],
        uamAccessHistory: appendUamHistory(prev, {
          userId: target.employeeCode || target.id,
          employeeName: target.name,
          action: 'Role Change',
          previousAccess: `${target.departmentName || target.department} / ${target.role}`,
          newAccess: `${department} / ${newRole}`,
          approvedBy: isPrivilegedRole ? 'Pending Super Admin Approval' : currentUser?.name || 'Admin',
          remarks,
        }),
        auditLogs: appendAudit(
          prev,
          'User Access Management',
          'Updated',
          `Role assigned: ${target.name} → ${newRole}`,
          {previousValue: target.role, newValue: newRole}
        ),
      };
    });
    notify(
      isPrivilegedRole
        ? `Role updated and privileged approval logged for ${target.name}.`
        : `Role updated for ${target.name}.`,
      'success'
    );
    return true;
  };

  const setUamDepartmentAccess = (
    userId: string,
    dept: UamDepartmentKey,
    allowed: boolean
  ): boolean => {
    if (!guardSecurityAdmin('Modify department access')) return false;
    const target = state.managedUsers.find((u) => u.id === userId);
    if (!target) return false;
    if (isSelfAccount(target)) {
      notify('Users cannot grant department access to themselves.', 'warning');
      return false;
    }
    setState((prev) => {
      const currentProf =
        prev.uamProfiles[userId] ||
        buildDefaultUamProfile(target.id, target.email, target.role, target.department);
      return {
        ...prev,
        uamProfiles: {
          ...prev.uamProfiles,
          [userId]: {
            ...currentProf,
            departmentAccess: {...currentProf.departmentAccess, [dept]: allowed},
          },
        },
        uamAccessHistory: appendUamHistory(prev, {
          userId: target.employeeCode || target.id,
          employeeName: target.name,
          action: 'Department Access',
          previousAccess: `${dept}: ${currentProf.departmentAccess[dept] ? 'Allow' : 'Deny'}`,
          newAccess: `${dept}: ${allowed ? 'Allow' : 'Deny'}`,
          approvedBy: currentUser?.name || 'Admin',
          remarks: `Department access ${allowed ? 'granted' : 'revoked'}`,
        }),
        auditLogs: appendAudit(
          prev,
          'User Access Management',
          'Updated',
          `${target.name} · ${dept} dept ${allowed ? 'Allowed' : 'Denied'}`
        ),
      };
    });
    return true;
  };

  const setUamModulePermission = (
    userId: string,
    moduleKey: string,
    allowed: boolean
  ): boolean => {
    if (!guardSecurityAdmin('Modify module permission')) return false;
    const target = state.managedUsers.find((u) => u.id === userId);
    if (!target) return false;
    if (isSelfAccount(target)) {
      notify('Users cannot grant module permissions to themselves.', 'warning');
      return false;
    }
    setState((prev) => {
      const currentProf =
        prev.uamProfiles[userId] ||
        buildDefaultUamProfile(target.id, target.email, target.role, target.department);
      return {
        ...prev,
        uamProfiles: {
          ...prev.uamProfiles,
          [userId]: {
            ...currentProf,
            moduleAccess: {...currentProf.moduleAccess, [moduleKey]: allowed},
          },
        },
        uamAccessHistory: appendUamHistory(prev, {
          userId: target.employeeCode || target.id,
          employeeName: target.name,
          action: 'Module Permission',
          previousAccess: `${moduleKey}: ${currentProf.moduleAccess[moduleKey] ? 'Enabled' : 'Disabled'}`,
          newAccess: `${moduleKey}: ${allowed ? 'Enabled' : 'Disabled'}`,
          approvedBy: currentUser?.name || 'Admin',
          remarks: 'Updated module permission matrix',
        }),
      };
    });
    return true;
  };

  const setUamPageActionPermission = (
    userId: string,
    moduleKey: string,
    flag: UamActionFlag,
    allowed: boolean
  ): boolean => {
    if (!guardSecurityAdmin('Modify page action permission')) return false;
    const target = state.managedUsers.find((u) => u.id === userId);
    if (!target) return false;
    if (isSelfAccount(target)) {
      notify('Users cannot grant action permissions to themselves.', 'warning');
      return false;
    }
    setState((prev) => {
      const currentProf =
        prev.uamProfiles[userId] ||
        buildDefaultUamProfile(target.id, target.email, target.role, target.department);
      const existingMod = currentProf.pagePermissions[moduleKey] || {
        view: true,
        create: false,
        edit: false,
        delete: false,
        assign: false,
        approve: false,
        download: false,
        export: false,
        manage: false,
      };
      return {
        ...prev,
        uamProfiles: {
          ...prev.uamProfiles,
          [userId]: {
            ...currentProf,
            pagePermissions: {
              ...currentProf.pagePermissions,
              [moduleKey]: {...existingMod, [flag]: allowed},
            },
          },
        },
        uamAccessHistory: appendUamHistory(prev, {
          userId: target.employeeCode || target.id,
          employeeName: target.name,
          action: 'Action Permission',
          previousAccess: `${moduleKey}.${flag}=${existingMod[flag]}`,
          newAccess: `${moduleKey}.${flag}=${allowed}`,
          approvedBy: currentUser?.name || 'Admin',
          remarks: 'Page & action permission updated',
        }),
      };
    });
    return true;
  };

  const submitUserAccessRequest = (
    req: Omit<UserAccessRequest, 'id' | 'status' | 'requestedAt' | 'managerRemarks'>
  ) => {
    const newReq: UserAccessRequest = {
      ...req,
      id: `uar-${Date.now()}`,
      managerRemarks: '',
      status: 'Pending Manager',
      requestedAt: `2026-12-22 ${nowTime()}`,
    };
    setState((prev) => ({
      ...prev,
      userAccessRequests: [newReq, ...prev.userAccessRequests],
      auditLogs: appendAudit(
        prev,
        'User Access Requests',
        'Created',
        `${req.employeeName} requested ${req.requestedPermission} on ${req.requestedModule}`
      ),
    }));
    notify('Access request submitted for Reporting Manager review.', 'success');
  };

  const reviewUserAccessRequest = (
    requestId: string,
    decision: 'ForwardToAdmin' | 'Approve' | 'Reject',
    managerRemarks: string
  ): boolean => {
    const targetReq = state.userAccessRequests.find((r) => r.id === requestId);
    if (!targetReq) return false;
    if (decision === 'Approve' && !guardSecurityAdmin('Approve user access request')) {
      return false;
    }

    const stamp = `2026-12-22 ${nowTime()}`;
    const nextStatus: UserAccessRequest['status'] =
      decision === 'ForwardToAdmin'
        ? 'Pending Admin'
        : decision === 'Approve'
        ? 'Approved'
        : 'Rejected';

    setState((prev) => {
      const matchedUser = prev.managedUsers.find(
        (u) =>
          u.email.toLowerCase() === targetReq.email.toLowerCase() ||
          (u.employeeCode && u.employeeCode === targetReq.employeeId)
      );
      let nextProfiles = prev.uamProfiles;
      if (decision === 'Approve' && matchedUser) {
        const prof =
          prev.uamProfiles[matchedUser.id] ||
          buildDefaultUamProfile(
            matchedUser.id,
            matchedUser.email,
            matchedUser.role,
            matchedUser.department
          );
        const modKey = `rec:${targetReq.requestedModule}`;
        const flagKey = targetReq.requestedPermission.toLowerCase() as UamActionFlag;
        const currentMod = prof.pagePermissions[modKey] || {
          view: true,
          create: false,
          edit: false,
          delete: false,
          assign: false,
          approve: false,
          download: false,
          export: false,
          manage: false,
        };
        nextProfiles = {
          ...prev.uamProfiles,
          [matchedUser.id]: {
            ...prof,
            moduleAccess: {...prof.moduleAccess, [modKey]: true},
            pagePermissions: {
              ...prof.pagePermissions,
              [modKey]: {
                ...currentMod,
                [flagKey]: true,
              },
            },
          },
        };
      }

      return {
        ...prev,
        userAccessRequests: prev.userAccessRequests.map((r) =>
          r.id === requestId
            ? {
                ...r,
                status: nextStatus,
                managerRemarks: managerRemarks || r.managerRemarks,
                reviewedBy:
                  decision === 'ForwardToAdmin' ? currentUser?.name || 'Manager' : r.reviewedBy,
                decidedBy:
                  decision === 'Approve' || decision === 'Reject'
                    ? currentUser?.name || 'Admin'
                    : r.decidedBy,
                decidedAt:
                  decision === 'Approve' || decision === 'Reject' ? stamp : r.decidedAt,
              }
            : r
        ),
        uamProfiles: nextProfiles,
        notifications: appendNotification(
          prev,
          `Access Request ${nextStatus}`,
          `${targetReq.employeeName}: ${targetReq.requestedPermission} on ${targetReq.requestedModule} is ${nextStatus}.`,
          'system',
          'adm-uam-requests'
        ),
        uamAccessHistory: appendUamHistory(prev, {
          userId: targetReq.employeeId,
          employeeName: targetReq.employeeName,
          action: `Access Request ${nextStatus}`,
          previousAccess: `${targetReq.requestedModule}: Standard`,
          newAccess:
            decision === 'Approve'
              ? `${targetReq.requestedModule}: +${targetReq.requestedPermission}`
              : nextStatus,
          approvedBy: currentUser?.name || 'Admin',
          remarks: managerRemarks || targetReq.reason,
        }),
        auditLogs: appendAudit(
          prev,
          'User Access Requests',
          decision === 'Approve' ? 'Approved' : 'Status Changed',
          `${targetReq.employeeName} · ${targetReq.requestedModule} (${nextStatus})`
        ),
      };
    });
    notify(`Access request marked ${nextStatus}`, decision === 'Reject' ? 'warning' : 'success');
    return true;
  };

  const terminateAndRevokeUser = (
    userId: string,
    remarks = 'Employee terminated — access & sessions revoked'
  ): boolean => {
    if (!guardSecurityAdmin('Terminate employee and revoke access')) return false;
    const target = state.managedUsers.find((u) => u.id === userId);
    if (!target) return false;
    if (isSelfAccount(target)) {
      notify('You cannot terminate your own active administrator account.', 'warning');
      return false;
    }

    setState((prev) => {
      const currentProf =
        prev.uamProfiles[userId] ||
        buildDefaultUamProfile(target.id, target.email, target.role, target.department);
      return {
        ...prev,
        managedUsers: prev.managedUsers.map((u) =>
          u.id === userId
            ? {
                ...u,
                status: 'Terminated',
                loginRestricted: true,
                exitDate: new Date().toISOString().slice(0, 10),
              }
            : u
        ),
        uamProfiles: {
          ...prev.uamProfiles,
          [userId]: {...currentProf, loginEnabled: false},
        },
        activeSessions: prev.activeSessions.map((s) =>
          s.userEmail.toLowerCase() === target.email.toLowerCase() ? {...s, active: false} : s
        ),
        uamAccessHistory: appendUamHistory(prev, {
          userId: target.employeeCode || target.id,
          employeeName: target.name,
          action: 'Termination & Revocation',
          previousAccess: `${target.status} / Login Enabled`,
          newAccess: 'Terminated / All Sessions Revoked',
          approvedBy: currentUser?.name || 'Admin',
          remarks,
        }),
        auditLogs: appendAudit(
          prev,
          'User Access Management',
          'Status Changed',
          `Terminated & revoked all sessions: ${target.name}`,
          {previousValue: target.status, newValue: 'Terminated'}
        ),
      };
    });
    notify(`${target.name} deactivated and all sessions revoked.`, 'warning');
    return true;
  };

  /* =====================================================================
   * MY JOBS — MANAGER / TEAM LEAD / RECRUITER ASSIGNMENT WORKFLOW
   * ===================================================================== */
  const canAssignJobsAcrossTeams = () =>
    currentUser?.id === 'rec-manager' ||
    currentUser?.id === 'admin' ||
    currentUser?.id === 'super-admin';

  const isTeamLeadActor = () => currentUser?.id === 'team-lead';

  const activeTeamLeadIdForActor = () => {
    const matched = ROSTER_TEAM_LEADS.find(
      (tl) =>
        tl.name.toLowerCase() === (currentUser?.name || '').toLowerCase() ||
        tl.email.toLowerCase() === (currentUser?.email || '').toLowerCase()
    );
    return matched?.id || 'tl-001';
  };

  const assignJobToTeamLead = (
    jobId: string,
    teamLeadId: string,
    priority: 'High' | 'Medium' | 'Low',
    targetDate: string,
    instructions: string
  ): boolean => {
    if (!canAssignJobsAcrossTeams()) {
      notify('Only Recruitment Manager or Admin can assign jobs to Team Leads.', 'warning');
      return false;
    }
    const job = state.requirements.find((r) => r.id === jobId);
    const tl = ROSTER_TEAM_LEADS.find((t) => t.id === teamLeadId);
    if (!job || !tl) return false;

    const stamp = `2026-12-22 ${nowTime()}`;
    const mappedPriority: 'High' | 'Medium' | 'Normal' =
      priority === 'Low' ? 'Normal' : priority;

    setState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === jobId
          ? {
              ...r,
              assignedTeamLead: tl.name,
              priority: mappedPriority,
              expectedClosureDate: targetDate || r.expectedClosureDate,
              managerRemarks: instructions || r.managerRemarks,
            }
          : r
      ),
      jobAssignmentHistory: [
        {
          id: `jah-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          jobId: job.id,
          jobCode: job.code,
          jobTitle: job.title,
          action: 'Assigned',
          previousRecruiter: job.assignedTeamLead || 'Unassigned',
          newRecruiter: `Team Lead: ${tl.name} (${tl.code})`,
          teamLeadName: tl.name,
          assignedBy: currentUser?.name || 'Recruitment Manager',
          timestamp: stamp,
          reason: instructions || 'Assigned to Team Lead for recruiter allocation.',
        },
        ...prev.jobAssignmentHistory,
      ],
      notifications: appendNotification(
        prev,
        `Job Assigned to Team Lead: ${job.code}`,
        `${job.title} (${job.client}) assigned to ${tl.name}.`,
        'system',
        'my-requirements'
      ),
      auditLogs: appendAudit(
        prev,
        'My Jobs Assignment',
        'Updated',
        `Assigned ${job.code} to Team Lead ${tl.name}`
      ),
    }));
    notify(`${job.code} assigned to Team Lead ${tl.name}.`, 'success');
    return true;
  };

  const assignJobToRecruiters = (payload: {
    jobId: string;
    teamLeadId: string;
    recruiterIds: string[];
    priority: 'High' | 'Medium' | 'Low';
    targetSubmissions: number;
    targetDate: string;
    instructions: string;
    clientName?: string;
  }): boolean => {
    const allowed = canAssignJobsAcrossTeams() || isTeamLeadActor();
    if (!allowed) {
      notify('Only Recruitment Manager, Team Lead, or Admin can assign recruiters.', 'warning');
      return false;
    }

    const effectiveTlId = isTeamLeadActor()
      ? activeTeamLeadIdForActor()
      : payload.teamLeadId;
    const job = state.requirements.find((r) => r.id === payload.jobId);
    const tl = ROSTER_TEAM_LEADS.find((t) => t.id === effectiveTlId);
    if (!job || !tl) return false;

    const selectedRecs = ROSTER_RECRUITERS.filter(
      (rec) =>
        payload.recruiterIds.includes(rec.id) &&
        rec.status === 'Active' &&
        (canAssignJobsAcrossTeams() || rec.teamLeadId === effectiveTlId)
    );
    if (selectedRecs.length === 0) {
      notify('Select at least one active recruiter from the authorized team.', 'warning');
      return false;
    }

    // Rule 6: Prevent duplicate assignment of the same job to the same recruiter
    const alreadyAssignedIds = new Set(
      state.jobAssignments
        .filter((a) => a.jobId === job.id)
        .map((a) => a.recruiterId)
    );
    const newRecs = selectedRecs.filter((r) => !alreadyAssignedIds.has(r.id));
    const skippedRecs = selectedRecs.filter((r) => alreadyAssignedIds.has(r.id));

    if (newRecs.length === 0) {
      notify(
        `Duplicate prevented: ${skippedRecs.map((r) => r.name).join(', ')} ${skippedRecs.length === 1 ? 'is' : 'are'} already assigned to ${job.code}.`,
        'warning'
      );
      return false;
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    const stamp = `${todayIso} ${nowTime()}`;
    const assigner = currentUser?.name || 'Recruitment Manager';
    const mappedPriority: 'High' | 'Medium' | 'Normal' =
      payload.priority === 'Low' ? 'Normal' : payload.priority;
    const effectiveClient =
      payload.clientName?.trim() ||
      (job.sendClientToRecruiter === false ? 'Confidential Client' : job.client);

    setState((prev) => {
      const nextAssignments = [...prev.jobAssignments];
      const nextHistory: JobAssignmentHistoryEntry[] = [];

      newRecs.forEach((rec) => {
        nextAssignments.unshift({
          id: `ja-${Date.now()}-${rec.code}`,
          jobId: job.id,
          jobCode: job.code,
          jobTitle: job.title,
          clientName: effectiveClient,
          recruitmentManager:
            currentUser?.id === 'admin' || currentUser?.id === 'super-admin'
              ? currentUser.name
              : 'Recruitment Manager',
          teamLeadId: tl.id,
          teamLeadName: tl.name,
          recruiterId: rec.id,
          recruiterCode: rec.code,
          recruiterName: rec.name,
          assignedBy: assigner,
          priority: payload.priority,
          targetSubmissions: Math.max(1, payload.targetSubmissions || 3),
          actualSubmissions: 0,
          assignmentDate: todayIso,
          targetDate: payload.targetDate || '2027-01-10',
          instructions: payload.instructions || 'Begin sourcing qualified profiles.',
          status: 'Assigned',
          remarks: '',
        });

        nextHistory.push({
          id: `jah-${Date.now()}-${rec.code}-${Math.random().toString(36).slice(2, 4)}`,
          jobId: job.id,
          jobCode: job.code,
          jobTitle: job.title,
          action: 'Assigned',
          previousRecruiter: 'Unassigned',
          newRecruiter: `${rec.name} (${rec.code})`,
          teamLeadName: tl.name,
          assignedBy: assigner,
          timestamp: stamp,
          reason: payload.instructions || 'Assigned via Assign Job workflow.',
        });
      });

      const mergedRecruiterNames = Array.from(
        new Set([
          ...(job.assignedRecruiters || []),
          ...newRecs.map((r) => r.name),
        ])
      );

      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === job.id
            ? {
                ...r,
                client: payload.clientName?.trim() ? payload.clientName.trim() : r.client,
                assignedTeamLead: tl.name,
                assignedRecruiter: newRecs[0].name,
                assignedRecruiterId: newRecs[0].id,
                assignedRecruiters: mergedRecruiterNames,
                priority: mappedPriority,
                expectedClosureDate: payload.targetDate || r.expectedClosureDate,
              }
            : r
        ),
        jobAssignments: nextAssignments,
        jobAssignmentHistory: [...nextHistory, ...prev.jobAssignmentHistory],
        notifications: appendNotification(
          prev,
          `New Job Assigned: ${job.code}`,
          `${job.title} assigned to ${newRecs.map((r) => r.name).join(', ')} (Team Lead: ${tl.name}).`,
          'system',
          'my-requirements'
        ),
        auditLogs: appendAudit(
          prev,
          'My Jobs Assignment',
          'Created',
          `Assigned ${job.code} to ${newRecs.map((r) => r.code).join(', ')}`
        ),
      };
    });

    notify(
      `${job.code} assigned to ${newRecs.map((r) => r.name).join(', ')}${
        skippedRecs.length > 0
          ? ` (skipped duplicate: ${skippedRecs.map((r) => r.name).join(', ')})`
          : ''
      }.`,
      'success'
    );
    return true;
  };

  const reassignJobAssignment = (
    assignmentId: string,
    newTeamLeadId: string,
    newRecruiterId: string,
    reason: string
  ): boolean => {
    const allowed = canAssignJobsAcrossTeams() || isTeamLeadActor();
    if (!allowed) {
      notify('You do not have permission to reassign jobs.', 'warning');
      return false;
    }
    const existing = state.jobAssignments.find((a) => a.id === assignmentId);
    if (!existing) return false;

    const effectiveTlId = isTeamLeadActor() ? activeTeamLeadIdForActor() : newTeamLeadId;
    if (isTeamLeadActor() && existing.teamLeadId !== effectiveTlId) {
      notify('Team Leads can only reassign jobs within their own team.', 'warning');
      return false;
    }

    const tl = ROSTER_TEAM_LEADS.find((t) => t.id === effectiveTlId);
    const rec = ROSTER_RECRUITERS.find(
      (r) =>
        r.id === newRecruiterId &&
        r.status === 'Active' &&
        (canAssignJobsAcrossTeams() || r.teamLeadId === effectiveTlId)
    );
    if (!tl || !rec) {
      notify('Select a valid active recruiter in the authorized team.', 'warning');
      return false;
    }

    const stamp = `2026-12-22 ${nowTime()}`;
    const assigner = currentUser?.name || 'Recruitment Manager';

    setState((prev) => ({
      ...prev,
      jobAssignments: prev.jobAssignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              teamLeadId: tl.id,
              teamLeadName: tl.name,
              recruiterId: rec.id,
              recruiterCode: rec.code,
              recruiterName: rec.name,
              assignedBy: assigner,
              status: 'Assigned',
              remarks: reason || a.remarks,
            }
          : a
      ),
      requirements: prev.requirements.map((r) =>
        r.id === existing.jobId
          ? {
              ...r,
              assignedTeamLead: tl.name,
              assignedRecruiter: rec.name,
              assignedRecruiterId: rec.id,
              assignedRecruiters: Array.from(
                new Set([
                  ...(r.assignedRecruiters || []).filter((n) => n !== existing.recruiterName),
                  rec.name,
                ])
              ),
            }
          : r
      ),
      jobAssignmentHistory: [
        {
          id: `jah-${Date.now()}-rea`,
          jobId: existing.jobId,
          jobCode: existing.jobCode,
          jobTitle: existing.jobTitle,
          action: 'Reassigned',
          previousRecruiter: `${existing.recruiterName} (${existing.recruiterCode})`,
          newRecruiter: `${rec.name} (${rec.code})`,
          teamLeadName: tl.name,
          assignedBy: assigner,
          timestamp: stamp,
          reason: reason || 'Rebalanced team workload.',
        },
        ...prev.jobAssignmentHistory,
      ],
      notifications: appendNotification(
        prev,
        `Job Reassigned: ${existing.jobCode}`,
        `${existing.jobTitle} reassigned from ${existing.recruiterName} to ${rec.name}.`,
        'system',
        'my-requirements'
      ),
      auditLogs: appendAudit(
        prev,
        'My Jobs Assignment',
        'Status Changed',
        `Reassigned ${existing.jobCode}: ${existing.recruiterName} → ${rec.name}`
      ),
    }));

    notify(`${existing.jobCode} reassigned to ${rec.name}.`, 'success');
    return true;
  };

  const removeJobAssignment = (assignmentId: string, reason?: string): boolean => {
    const allowed = canAssignJobsAcrossTeams() || isTeamLeadActor();
    if (!allowed) {
      notify('Only Recruitment Manager, Team Lead, or Admin can remove a recruiter.', 'warning');
      return false;
    }
    const existing = state.jobAssignments.find((a) => a.id === assignmentId);
    if (!existing) return false;
    const todayIso = new Date().toISOString().slice(0, 10);
    const stamp = `${todayIso} ${nowTime()}`;
    const actor = currentUser?.name || 'Recruitment Manager';

    setState((prev) => {
      const remaining = prev.jobAssignments.filter((a) => a.id !== assignmentId);
      const remainingForJob = remaining.filter((a) => a.jobId === existing.jobId);
      return {
        ...prev,
        jobAssignments: remaining,
        requirements: prev.requirements.map((r) =>
          r.id === existing.jobId
            ? {
                ...r,
                assignedRecruiters: remainingForJob.map((a) => a.recruiterName),
                assignedRecruiter: remainingForJob[0]?.recruiterName || 'Unassigned',
                assignedRecruiterId: remainingForJob[0]?.recruiterId,
              }
            : r
        ),
        jobAssignmentHistory: [
          {
            id: `jah-${Date.now()}-rem`,
            jobId: existing.jobId,
            jobCode: existing.jobCode,
            jobTitle: existing.jobTitle,
            action: 'Removed',
            previousRecruiter: `${existing.recruiterName} (${existing.recruiterCode})`,
            newRecruiter: 'Removed',
            teamLeadName: existing.teamLeadName,
            assignedBy: actor,
            timestamp: stamp,
            reason: reason?.trim() || 'Removed from job assignment.',
          },
          ...prev.jobAssignmentHistory,
        ],
        notifications: appendNotification(
          prev,
          `Recruiter Removed: ${existing.jobCode}`,
          `${existing.recruiterName} was removed from ${existing.jobTitle} by ${actor}.`,
          'system',
          'my-requirements'
        ),
        auditLogs: appendAudit(
          prev,
          'My Jobs Assignment',
          'Deleted',
          `Removed ${existing.recruiterName} (${existing.recruiterCode}) from ${existing.jobCode}`
        ),
      };
    });
    notify(`Removed ${existing.recruiterName} from ${existing.jobCode}`, 'info');
    return true;
  };

  const updateJobAssignmentProgress = (
    assignmentId: string,
    patch: {
      status?: JobAssignmentStatus;
      actualSubmissions?: number;
      remarks?: string;
      clarificationNote?: string;
    }
  ): boolean => {
    const existing = state.jobAssignments.find((a) => a.id === assignmentId);
    if (!existing) return false;
    const stamp = `2026-12-22 ${nowTime()}`;
    const actor = currentUser?.name || existing.recruiterName;

    setState((prev) => ({
      ...prev,
      jobAssignments: prev.jobAssignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              ...(patch.status ? {status: patch.status} : {}),
              ...(patch.actualSubmissions !== undefined
                ? {actualSubmissions: Math.max(0, patch.actualSubmissions)}
                : {}),
              ...(patch.remarks !== undefined ? {remarks: patch.remarks} : {}),
              ...(patch.clarificationNote !== undefined
                ? {clarificationNote: patch.clarificationNote}
                : {}),
            }
          : a
      ),
      jobAssignmentHistory: [
        {
          id: `jah-${Date.now()}-upd`,
          jobId: existing.jobId,
          jobCode: existing.jobCode,
          jobTitle: existing.jobTitle,
          action: patch.clarificationNote
            ? 'Clarification Requested'
            : patch.status === 'Accepted'
            ? 'Accepted'
            : 'Status Updated',
          previousRecruiter: `${existing.recruiterName} (${existing.status})`,
          newRecruiter: `${existing.recruiterName} (${patch.status || existing.status})`,
          teamLeadName: existing.teamLeadName,
          assignedBy: actor,
          timestamp: stamp,
          reason:
            patch.clarificationNote ||
            patch.remarks ||
            `Status changed to ${patch.status || existing.status}`,
        },
        ...prev.jobAssignmentHistory,
      ],
      notifications: patch.clarificationNote
        ? appendNotification(
            prev,
            `Clarification Requested: ${existing.jobCode}`,
            `${existing.recruiterName}: ${patch.clarificationNote}`,
            'system',
            'my-requirements'
          )
        : prev.notifications,
    }));

    notify(
      patch.clarificationNote
        ? 'Clarification request sent to Team Lead & Manager.'
        : 'Job progress updated.',
      'success'
    );
    return true;
  };

  return (
    <AtsContext.Provider
      value={{
        ...state,
        currentUser,
        accessProfile,
        selectedCandidateId,
        activeSearchJobId,
        toasts,
        loginAsRole,
        loginWithCredentials,
        logout,
        setActiveSection,
        setActiveSearchJobId,
        launchSearchForJob,
        openCandidateModal,
        closeCandidateModal,
        notify,
        pushNotification,
        dismissToast,
        addAuditLog,
        toggleShortlist,
        updateCandidateStage,
        addCandidateNote,
        addCandidateComm,
        updateCandidateProfile,
        addCandidate,
        recordDownload,
        recordSearch,
        addRequirement,
        updateRequirement,
        deleteRequirement,
        approveAndSyncRequirement,
        addSubmission,
        updateSubmission,
        deleteSubmission,
        updateSubmissionStatus,
        addInterview,
        updateInterview,
        deleteInterview,
        addOffer,
        updateOffer,
        deleteOffer,
        updateOfferStatus,
        convertOfferToPlacement,
        addPlacement,
        updatePlacement,
        deletePlacement,
        addFollowUp,
        updateFollowUp,
        deleteFollowUp,
        addTask,
        toggleTask,
        sendEmail,
        markEmailRead,
        addCalendarEvent,
        markNotificationRead,
        markAllNotificationsRead,
        completeTrainingModule,
        addLead,
        updateLead,
        deleteLead,
        bulkDeleteLeads,
        importLeadsBatch,
        updateLeadStage,
        convertLeadToClient,
        addClient,
        updateClient,
        deleteClient,
        reassignClient,
        logClientSecurityEvent,
        addContact,
        updateContact,
        deleteContact,
        addClientCommunication,
        deleteClientCommunication,
        updateClientPocSettings,
        addTeamMessage,
        updateAttendanceStatus,
        updateRecruitmentSecurityPolicy,
        deleteTask,
        addDeal,
        updateDeal,
        deleteDeal,
        updateDealStage,
        addProposal,
        updateProposal,
        deleteProposal,
        updateProposalStatus,
        markInvoicePaid,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        addMeeting,
        updateMeeting,
        deleteMeeting,
        addCompany,
        updateCompany,
        toggleCompanyStatus,
        deleteCompany,
        addManagedUser,
        bulkAddManagedUsers,
        updateManagedUser,
        toggleManagedUserStatus,
        resetManagedUserPassword,
        deleteManagedUser,
        addCustomRole,
        updateCustomRole,
        deleteCustomRole,
        updatePlatformSettings,
        addSubscriptionPlan,
        updateSubscriptionPlan,
        deleteSubscriptionPlan,
        addDepartment,
        updateDepartment,
        deleteDepartment,
        addDesignation,
        updateDesignation,
        deleteDesignation,
        addApprovalRequest,
        decideApprovalRequest,
        recordReportExport,
        terminateSession,
        unlockManagedUser,
        createBackupSnapshot,
        restoreBackupSnapshot,
        clearLoginHistory,
        resetDemoData,
        getCurrentRecruiterCreditAccount,
        assignDiceCredits,
        adjustDiceCredits,
        resetMonthlyDiceCredits,
        transferDiceCredits,
        extendDiceCreditValidity,
        setDiceCreditStatus,
        refundDiceTransaction,
        updateDiceCreditSettings,
        consumeDiceCredits,
        updateSecuritySuiteConfig,
        toggleSecurityRolePermission,
        updateDeviceTrustStatus,
        revokeDeviceSessions,
        createSecurityApiKey,
        revokeSecurityApiKey,
        rotateSecurityApiKey,
        updateSecurityAlertStatus,
        addSecurityAlert,
        revokeAllSessionsForUser,
        terminateAllActiveSessions,
        forcePasswordChangeForUser,
        suspendManagedUser,
        toggleUserLoginRestriction,
        getUamProfile,
        updateUamLoginAccess,
        assignUamUserRole,
        setUamDepartmentAccess,
        setUamModulePermission,
        setUamPageActionPermission,
        submitUserAccessRequest,
        reviewUserAccessRequest,
        terminateAndRevokeUser,
        assignJobToTeamLead,
        assignJobToRecruiters,
        reassignJobAssignment,
        removeJobAssignment,
        updateJobAssignmentProgress,
      }}
    >
      {children}
    </AtsContext.Provider>
  );
}

export function useAts() {
  const ctx = useContext(AtsContext);
  if (!ctx) throw new Error('useAts must be used inside AtsProvider');
  return ctx;
}
