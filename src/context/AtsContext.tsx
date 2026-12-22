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
  ClientPocSettings,
  CustomRole,
  DepartmentRecord,
  DesignationRecord,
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
import {ALL_ROLES} from '../data/roles';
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
  managedUsers: [],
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
});

interface AtsContextValue extends PersistedState {
  currentUser: RoleAccount | null;
  selectedCandidateId: string | null;
  toasts: ToastItem[];
  loginAsRole: (roleId: string) => void;
  loginWithCredentials: (
    email: string,
    password: string,
    mfaCode?: string
  ) => {ok: boolean; error?: string; requireMfa?: boolean};
  logout: () => void;
  setActiveSection: (section: AnySectionId) => void;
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
        return merged;
      }
    } catch {
      // ignore corrupted storage
    }
    return initialState();
  });

  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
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

  const currentUser = useMemo(
    () => ALL_ROLES.find((r) => r.id === state.currentRoleId) || null,
    [state.currentRoleId]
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
    recordLabel: string
  ): AuditLogEntry[] => [
    {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      module,
      action,
      recordLabel,
      actor: currentUser?.name || 'System',
      timestamp: `Today ${nowTime()}`,
    },
    ...prev.auditLogs.slice(0, 59),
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

  const setActiveSection = (section: AnySectionId) =>
    setState((prev) => ({...prev, activeSection: section}));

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
        `${req.title} at ${req.client} (${req.location}) is ${req.status === 'Open' ? 'open for sourcing' : 'pending approval'}.`,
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
          `${target.title} (${target.client}) is now Open in Recruitment My Jobs.`,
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

  // Clients CRUD
  const addClient = (client: ClientAccount) => {
    setState((prev) => ({
      ...prev,
      clients: [client, ...prev.clients],
      auditLogs: appendAudit(prev, 'Client Management', 'Created', client.companyName),
    }));
    notify(`Client account created: ${client.companyName}`, 'success');
  };

  const updateClient = (id: string, patch: Partial<ClientAccount>) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => (c.id === id ? {...c, ...patch} : c)),
      auditLogs: appendAudit(prev, 'Client Management', 'Updated', patch.companyName || id),
    }));
    notify('Client updated', 'success');
  };

  const deleteClient = (id: string) => {
    setState((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== id),
      auditLogs: appendAudit(prev, 'Client Management', 'Deleted', id),
    }));
    notify('Client removed', 'warning');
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
    setState((prev) => ({
      ...prev,
      managedUsers: prev.managedUsers.map((u) => (u.id === id ? {...u, ...patch} : u)),
      auditLogs: appendAudit(prev, 'User Management', 'Updated', patch.name || id),
    }));
    notify('User details updated', 'success');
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

  return (
    <AtsContext.Provider
      value={{
        ...state,
        currentUser,
        selectedCandidateId,
        toasts,
        loginAsRole,
        loginWithCredentials,
        logout,
        setActiveSection,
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
