import React, {useEffect, useState} from 'react';
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  Award,
  Ban,
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Code2,
  Coins,
  Database,
  DollarSign,
  Download,
  FileArchive,
  FileSignature,
  FileText,
  Fingerprint,
  GitBranch,
  GraduationCap,
  Handshake,
  HardDrive,
  History,
  Home,
  KeyRound,
  Laptop,
  Layers,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Target,
  Timer,
  TrendingUp,
  UserCheck,
  UserCog,
  UserPlus,
  UserRound,
  Users,
  UserSearch,
  UserX,
  Video,
  X,
} from 'lucide-react';
import {AnySectionId, JobBoardKey} from '../../types/ats';
import {JOB_BOARDS} from '../../data/roles';
import {useAts} from '../../context/AtsContext';
import {getAvailableCredits} from '../../utils/diceCredits';
import {INITIAL_INTERVIEW_STATE} from '../../data/interviewManagementDefaults';
import {INITIAL_PLACEMENT_STATE} from '../../data/placementManagementDefaults';
import {Avatar} from '../shared/UIPrimitives';

interface NavDef {
  id: AnySectionId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
  badge?: number;
}

export const SALES_NAV_ITEMS: NavDef[] = [
  {id: 'sales-overview', label: 'Sales Overview', icon: LayoutDashboard},
  {id: 'client-management', label: 'Client Management', icon: Building2},
  {id: 'contact-management', label: 'Contact Management', icon: Users},
  {id: 'job-requirements', label: 'Job Requirements', icon: Briefcase},
  {id: 'all-submissions', label: 'All Submissions', icon: Send},
  {id: 'interviews', label: 'Interviews', icon: Video},
  {id: 'offer-management', label: 'Offer Management', icon: FileSignature},
  {id: 'all-placements', label: 'All Placements', icon: UserCheck},
  {id: 'follow-ups', label: 'Follow-ups', icon: PhoneCall},
  {id: 'meetings-activities', label: 'Meetings & Activities', icon: Calendar},
  {id: 'revenue-payments', label: 'Revenue & Payments', icon: Receipt},
  {id: 'sales-reports', label: 'Sales Reports', icon: BarChart3},
  {id: 'sales-team-performance', label: 'Sales Team Performance', icon: TrendingUp},
];

export const CLIENT_MGMT_SUBNAV: NavDef[] = [
  {id: 'cm-all-clients', label: 'All Clients', icon: Building2},
  {id: 'cm-add-client', label: 'Add New Client', icon: Plus},
  {id: 'cm-contacts', label: 'Client Contacts / POC', icon: Users},
  {id: 'cm-follow-ups', label: 'Client Follow-ups', icon: CalendarClock},
  {id: 'cm-job-orders', label: 'Client Job Orders', icon: Briefcase},
  {id: 'cm-submissions', label: 'Client Submissions', icon: Send},
  {id: 'cm-interviews', label: 'Client Interviews', icon: Video},
  {id: 'cm-offers', label: 'Client Offers', icon: FileSignature},
  {id: 'cm-placements', label: 'Client Placements', icon: UserCheck},
  {id: 'cm-activities', label: 'Client Activities', icon: Activity},
  {id: 'cm-history', label: 'Client History', icon: History},
  {id: 'cm-documents', label: 'Client Documents', icon: FileText},
  {id: 'cm-notes', label: 'Client Notes', icon: ClipboardList},
  {id: 'cm-reports', label: 'Client Reports', icon: BarChart3},
];

export const SUPER_ADMIN_NAV_ITEMS: NavDef[] = [
  {id: 'sa-overview', label: 'Dashboard Overview', icon: LayoutDashboard},
  {id: 'sa-companies', label: 'Company Management', icon: Building2},
  {id: 'sa-users', label: 'User Management', icon: Users},
  {id: 'sa-roles', label: 'Roles & Permissions', icon: Shield},
  {id: 'sa-reports', label: 'Global Reports', icon: BarChart3},
  {id: 'sa-settings', label: 'System Settings', icon: Settings},
  {id: 'adm-jobs', label: 'Job Management', icon: Briefcase},
  {id: 'adm-interviews', label: 'Interview Management', icon: Video},
  {id: 'adm-placements', label: 'Placement Management', icon: UserCheck},
  {id: 'adm-backup', label: 'Backup & Recovery', icon: Database},
];

export const ADMIN_NAV_ITEMS: NavDef[] = [
  {id: 'adm-overview', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'adm-employees', label: 'Employee Management', icon: Users},
  {id: 'adm-departments', label: 'Department Management', icon: Layers},
  {id: 'adm-designations', label: 'Designation Management', icon: Award},
  {id: 'adm-roles', label: 'Role & Permission Mgmt', icon: Shield},
  {id: 'adm-recruitment', label: 'Recruitment Management', icon: UserSearch},
  {id: 'adm-jobs', label: 'Job Management', icon: Briefcase},
  {id: 'adm-candidates', label: 'Candidate Management', icon: UserPlus},
  {id: 'adm-interviews', label: 'Interview Management', icon: Video},
  {id: 'adm-placements', label: 'Placement Management', icon: UserCheck},
  {id: 'adm-clients', label: 'Client Management', icon: Building2},
  {id: 'adm-sales', label: 'Sales Management', icon: TrendingUp},
  {id: 'adm-leads', label: 'Lead Management', icon: Target},
  {id: 'adm-finance', label: 'Finance & Revenue', icon: DollarSign},
  {id: 'adm-reports', label: 'Reports & Analytics', icon: BarChart3},
  {id: 'adm-approvals', label: 'Approval Management', icon: CheckSquare},
  {id: 'adm-audit-logs', label: 'Audit Logs', icon: ScrollText},
  {id: 'adm-sessions', label: 'Login & Session Mgmt', icon: Activity},
  {id: 'adm-notifications', label: 'Notification Management', icon: Bell},
  {id: 'adm-config', label: 'System Configuration', icon: Settings},
  {id: 'adm-backup', label: 'Backup & Recovery', icon: Database},
];

export const EMPLOYEE_SUBNAV: NavDef[] = [
  {id: 'adm-employees', label: 'Employee Directory', icon: Users},
  {id: 'adm-departments', label: 'Departments', icon: Layers},
  {id: 'adm-designations', label: 'Designations', icon: Award},
  {id: 'adm-roles', label: 'Roles & Permissions', icon: Shield},
  {id: 'adm-uam-dashboard', label: 'User Access Control', icon: UserCog},
];

export const JOB_MGMT_SUBNAV: NavDef[] = [
  {id: 'adm-jobs-overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'adm-jobs-all', label: 'All Jobs', icon: Briefcase},
  {id: 'adm-jobs-sales-tracking', label: 'Sales-Wise Tracking', icon: Users},
  {id: 'adm-jobs-approvals', label: 'Approvals', icon: CheckSquare},
  {id: 'adm-jobs-assignments', label: 'Recruiter Assignments', icon: UserPlus},
  {id: 'adm-jobs-statuses', label: 'Status Management', icon: GitBranch},
  {id: 'adm-jobs-performance', label: 'Sales Performance', icon: BarChart3},
  {id: 'adm-jobs-notifications', label: 'Notifications', icon: Bell},
  {id: 'adm-jobs-schema-api', label: 'Schema & API', icon: Code2},
];

export const INTERVIEW_MGMT_SUBNAV: NavDef[] = [
  {id: 'adm-interviews-overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'adm-interviews-candidates', label: 'Interview Candidates', icon: Users},
  {id: 'adm-interviews-rounds', label: 'Rounds Config', icon: GitBranch},
  {id: 'adm-interviews-next-round', label: 'Next Round Queue', icon: ArrowRight},
  {id: 'adm-interviews-calendar', label: 'Calendar', icon: Calendar},
  {id: 'adm-interviews-reports', label: 'Reports', icon: BarChart3},
  {id: 'adm-interviews-reminders', label: 'Reminders & Alerts', icon: Bell},
  {id: 'adm-interviews-activity', label: 'Activity History', icon: History},
];

export const PLACEMENT_MGMT_SUBNAV: NavDef[] = [
  {id: 'adm-placements-overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'adm-placements-selected', label: 'Selected Candidates', icon: UserCheck},
  {id: 'adm-placements-all', label: 'All Placements', icon: Users},
  {id: 'adm-placements-offers', label: 'Offers & Approvals', icon: FileSignature},
  {id: 'adm-placements-joining', label: 'Joining & Verification', icon: ClipboardCheck},
  {id: 'adm-placements-revenue', label: 'Revenue', icon: DollarSign},
  {id: 'adm-placements-replacements', label: 'Replacements', icon: RefreshCw},
  {id: 'adm-placements-documents', label: 'Documents', icon: FileText},
  {id: 'adm-placements-reports', label: 'Reports', icon: BarChart3},
  {id: 'adm-placements-alerts', label: 'Alerts & Activity', icon: Bell},
  {id: 'adm-placements-schema-api', label: 'Schema & API', icon: Database},
];

export const REPORTS_SUBNAV: NavDef[] = [
  {id: 'adm-reports-employee', label: 'Employee Performance', icon: Users},
  {id: 'adm-reports-recruiter', label: 'Recruiter Performance', icon: UserCheck},
  {id: 'adm-reports-team', label: 'Team Performance', icon: TrendingUp},
  {id: 'adm-reports-recruitment', label: 'Recruitment Reports', icon: Briefcase},
  {id: 'adm-reports-sales', label: 'Sales Reports', icon: BarChart3},
  {id: 'adm-reports-client', label: 'Client Reports', icon: Building2},
  {id: 'adm-reports-placement', label: 'Placement Reports', icon: Award},
];

export const BACKUP_RECOVERY_SUBNAV: NavDef[] = [
  {id: 'adm-backup-overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'adm-backup-manage', label: 'Backup Management', icon: Database},
  {id: 'adm-backup-schedules', label: 'Schedules', icon: CalendarClock},
  {id: 'adm-backup-database', label: 'Database (22)', icon: Server},
  {id: 'adm-backup-files', label: 'Files & Docs', icon: FileArchive},
  {id: 'adm-backup-storage-history', label: 'Storage History', icon: HardDrive},
  {id: 'adm-backup-verification', label: 'Verification', icon: ShieldCheck},
  {id: 'adm-backup-recovery', label: 'Recovery', icon: RotateCcw},
  {id: 'adm-backup-pitr', label: 'PITR', icon: Timer},
  {id: 'adm-backup-dr', label: 'Disaster Recovery', icon: ShieldAlert},
  {id: 'adm-backup-notifications', label: 'Notifications', icon: Bell},
  {id: 'adm-backup-security', label: 'Security', icon: Lock},
  {id: 'adm-backup-retention', label: 'Retention', icon: Sliders},
  {id: 'adm-backup-audit', label: 'Audit Logs', icon: ScrollText},
  {id: 'adm-backup-permissions', label: 'Access Control', icon: UserCog},
  {id: 'adm-backup-architecture', label: 'Schema & API', icon: Code2},
];

export const DICE_CREDIT_SUBNAV: NavDef[] = [
  {id: 'adm-dice-credits', label: 'Credit Overview', icon: Coins},
  {id: 'adm-dice-assign', label: 'Assign Credits', icon: Plus},
  {id: 'adm-dice-details', label: 'Recruiter Credit Details', icon: Users},
  {id: 'adm-dice-usage', label: 'Credit Usage History', icon: History},
  {id: 'adm-dice-transactions', label: 'Credit Transactions', icon: FileText},
  {id: 'adm-dice-settings', label: 'Credit Settings', icon: Settings},
];

export const SECURITY_SETTINGS_SUBNAV: NavDef[] = [
  {id: 'adm-sec-dashboard', label: 'Security Dashboard', icon: ShieldCheck},
  {id: 'adm-sec-user-access', label: 'User Access Control', icon: Users},
  {id: 'adm-sec-roles', label: 'Role & Permission Mgmt', icon: UserCog},
  {id: 'adm-sec-auth', label: 'Login & Authentication', icon: LogIn},
  {id: 'adm-sec-password', label: 'Password Policy', icon: KeyRound},
  {id: 'adm-sec-mfa', label: 'Multi-Factor Auth (MFA)', icon: Fingerprint},
  {id: 'adm-sec-ip', label: 'IP Address Restrictions', icon: Network},
  {id: 'adm-sec-devices', label: 'Device Management', icon: Laptop},
  {id: 'adm-sec-sessions', label: 'Session Management', icon: Activity},
  {id: 'adm-sec-login-history', label: 'Login History', icon: History},
  {id: 'adm-sec-failed-logins', label: 'Failed Login Attempts', icon: UserX},
  {id: 'adm-sec-lockout', label: 'Account Lockout Policy', icon: Ban},
  {id: 'adm-sec-data-access', label: 'Data Access Control', icon: Layers},
  {id: 'adm-sec-exports', label: 'Download & Export Controls', icon: Download},
  {id: 'adm-sec-api', label: 'API Security', icon: Code2},
  {id: 'adm-sec-alerts', label: 'Security Alerts', icon: Bell},
  {id: 'adm-sec-audit', label: 'Audit Logs', icon: ScrollText},
  {id: 'adm-sec-backup', label: 'Backup & Recovery', icon: Database},
  {id: 'adm-sec-config', label: 'Security Configuration', icon: Settings},
];

export const UAM_SUBNAV: NavDef[] = [
  {id: 'adm-uam-dashboard', label: 'User Access Dashboard', icon: ShieldCheck},
  {id: 'adm-uam-users', label: 'All Users', icon: Users},
  {id: 'adm-uam-add-user', label: 'Add New User', icon: UserPlus},
  {id: 'adm-uam-assign-role', label: 'Assign User Role', icon: UserCog},
  {id: 'adm-uam-dept-access', label: 'Department Access', icon: Building2},
  {id: 'adm-uam-module-perms', label: 'Module Permissions', icon: Layers},
  {id: 'adm-uam-page-perms', label: 'Page & Action Permissions', icon: Sliders},
  {id: 'adm-uam-login-access', label: 'User Login Access', icon: KeyRound},
  {id: 'adm-uam-ip', label: 'IP Address Restrictions', icon: Network},
  {id: 'adm-uam-devices', label: 'Device Management', icon: Laptop},
  {id: 'adm-uam-sessions', label: 'Active Sessions', icon: Activity},
  {id: 'adm-uam-requests', label: 'User Access Requests', icon: Send},
  {id: 'adm-uam-approvals', label: 'Pending Approvals', icon: CheckSquare},
  {id: 'adm-uam-suspended', label: 'Suspended Users', icon: Ban},
  {id: 'adm-uam-inactive', label: 'Inactive Users', icon: UserX},
  {id: 'adm-uam-history', label: 'Access History', icon: History},
  {id: 'adm-uam-reports', label: 'User Access Reports', icon: BarChart3},
];

export const TEAM_LEAD_JOBS_SUBNAV: NavDef[] = [
  {id: 'tl-jobs-team', label: 'My Team Jobs', icon: Briefcase},
  {id: 'tl-jobs-assigned', label: 'All Assigned Jobs', icon: UserCheck},
  {id: 'tl-jobs-unassigned', label: 'Unassigned Team Jobs', icon: Layers},
  {id: 'tl-jobs-assign-rec', label: 'Assign Job to Recruiter', icon: UserPlus},
  {id: 'tl-jobs-reassign', label: 'Reassign Job', icon: ArrowLeftRight},
  {id: 'tl-jobs-workload', label: 'Recruiter Workload', icon: ClipboardList},
  {id: 'tl-jobs-progress', label: 'Job Progress Tracking', icon: BarChart3},
  {id: 'tl-jobs-history', label: 'Job Assignment History', icon: History},
];

export const REC_MANAGER_JOBS_SUBNAV: NavDef[] = [
  {id: 'rm-jobs-all', label: 'All Jobs', icon: Briefcase},
  {id: 'rm-jobs-assigned', label: 'My Assigned Jobs', icon: UserCheck},
  {id: 'rm-jobs-unassigned', label: 'Unassigned Jobs', icon: Layers},
  {id: 'rm-jobs-assign-tl', label: 'Assign Job to Team Lead', icon: Users},
  {id: 'rm-jobs-assign-rec', label: 'Assign Job to Recruiter', icon: UserPlus},
  {id: 'rm-jobs-reassign', label: 'Reassign Job', icon: ArrowLeftRight},
  {id: 'rm-jobs-history', label: 'Job Assignment History', icon: History},
  {id: 'rm-jobs-progress', label: 'Job Progress Tracking', icon: BarChart3},
];

export const REC_MANAGER_TEAM_SUBNAV: NavDef[] = [
  {id: 'rm-team-overview', label: '2.1 Team Overview', icon: LayoutDashboard},
  {id: 'rm-team-members', label: '2.3 Members', icon: Users},
  {id: 'rm-team-jobs', label: '2.4 Job Assignment', icon: Briefcase},
  {id: 'rm-team-candidates', label: '2.5 Candidates', icon: UserPlus},
  {id: 'rm-team-tasks', label: '2.6 Team Tasks', icon: CheckSquare},
  {id: 'rm-team-performance', label: '2.7 Performance', icon: BarChart3},
];

export const SALES_MANAGER_TEAM_SUBNAV: NavDef[] = [
  {id: 'sales-team-total', label: '1. Total Team Members', icon: Users},
  {id: 'sales-team-active', label: '2. Active Team Members', icon: UserCheck},
  {id: 'sales-team-pending', label: '3. Pending Approval', icon: Clock},
  {id: 'sales-team-inactive', label: '4. Inactive Team Members', icon: UserX},
  {id: 'sales-team-revenue', label: '5. Total Sales Generated', icon: DollarSign},
  {id: 'sales-team-target', label: '6. Monthly Sales Target', icon: Target},
  {id: 'sales-team-performance', label: '7. Team Performance', icon: TrendingUp},
];

export const SALES_TEAM_LEAD_TEAM_SUBNAV: NavDef[] = [
  {id: 'stl-team-overview', label: 'My Team', icon: Users},
  {id: 'stl-team-assigned', label: 'Assigned Employees', icon: UserCheck},
  {id: 'stl-team-details', label: 'Member Details', icon: UserRound},
  {id: 'stl-team-performance', label: 'Individual Performance', icon: TrendingUp},
  {id: 'stl-team-activities', label: 'Daily Activities', icon: CalendarCheck},
];

export function AppShell({children}: {children: React.ReactNode}) {
  const {
    currentUser,
    activeSection,
    setActiveSection,
    logout,
    candidates,
    followUps,
    notifications,
    downloadHistory,
    searchHistory,
    boardCredits,
    platformSettings,
    getCurrentRecruiterCreditAccount,
    notify,
  } = useAts();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [diceMenuOpen, setDiceMenuOpen] = useState(true);
  const isDiceSectionActive = DICE_CREDIT_SUBNAV.some((item) => item.id === activeSection);
  const [securityMenuOpen, setSecurityMenuOpen] = useState(false);
  const isSecuritySectionActive =
    activeSection === 'adm-security' ||
    SECURITY_SETTINGS_SUBNAV.some((item) => item.id === activeSection);
  const [uamMenuOpen, setUamMenuOpen] = useState(false);
  const isUamSectionActive =
    activeSection === 'adm-user-access' ||
    UAM_SUBNAV.some((item) => item.id === activeSection);
  const isBackupSectionActive =
    activeSection === 'adm-backup' ||
    BACKUP_RECOVERY_SUBNAV.some((item) => item.id === activeSection);
  const isJobSectionActive =
    activeSection === 'adm-jobs' ||
    JOB_MGMT_SUBNAV.some((item) => item.id === activeSection);
  const isInterviewSectionActive =
    activeSection === 'adm-interviews' ||
    INTERVIEW_MGMT_SUBNAV.some((item) => item.id === activeSection);
  const isPlacementSectionActive =
    activeSection === 'adm-placements' ||
    PLACEMENT_MGMT_SUBNAV.some((item) => item.id === activeSection);
  const isReportsSectionActive =
    activeSection === 'adm-reports' ||
    REPORTS_SUBNAV.some((item) => item.id === activeSection);
  const isTeamLeadJobsActive =
    activeSection === 'my-requirements' ||
    TEAM_LEAD_JOBS_SUBNAV.some((item) => item.id === activeSection);
  const isRecManagerJobsActive =
    activeSection === 'my-requirements' ||
    REC_MANAGER_JOBS_SUBNAV.some((item) => item.id === activeSection);
  const isRecManagerTeamActive =
    activeSection === 'rm-team' ||
    REC_MANAGER_TEAM_SUBNAV.some((item) => item.id === activeSection);
  const isSalesManagerTeamActive = SALES_MANAGER_TEAM_SUBNAV.some(
    (item) => item.id === activeSection
  );
  const isSalesTeamLeadTeamActive = SALES_TEAM_LEAD_TEAM_SUBNAV.some(
    (item) => item.id === activeSection
  );
  const isClientMgmtActive =
    activeSection === 'client-management' ||
    activeSection === 'adm-clients' ||
    CLIENT_MGMT_SUBNAV.some((item) => item.id === activeSection);
  const [tlJobsPanelOpen, setTlJobsPanelOpen] = useState(false);
  const [rmJobsPanelOpen, setRmJobsPanelOpen] = useState(false);
  const [rmTeamPanelOpen, setRmTeamPanelOpen] = useState(false);
  const [salesTeamPanelOpen, setSalesTeamPanelOpen] = useState(false);
  const [salesTeamLeadPanelOpen, setSalesTeamLeadPanelOpen] = useState(false);
  const [salesClientPanelOpen, setSalesClientPanelOpen] = useState(false);

  let interviewNextRoundCount = 0;
  let interviewRemindersCount = 0;
  let placementSelectedCount = 0;
  let placementPendingOffersCount = 0;
  if (currentUser?.id === 'admin') {
    try {
      const raw = localStorage.getItem('careerbridge_interview_mgmt_v1');
      const parsed = raw ? JSON.parse(raw) : INITIAL_INTERVIEW_STATE;
      const list = Array.isArray(parsed?.interviews)
        ? parsed.interviews
        : INITIAL_INTERVIEW_STATE.interviews;
      const notifs = Array.isArray(parsed?.notifications)
        ? parsed.notifications
        : INITIAL_INTERVIEW_STATE.notifications;
      interviewNextRoundCount = list.filter(
        (i: {awaitingScheduling?: boolean; status?: string}) =>
          i.awaitingScheduling && i.status !== 'Cancelled'
      ).length;
      interviewRemindersCount = notifs.filter((n: {read?: boolean}) => !n.read).length;
    } catch {
      interviewNextRoundCount = INITIAL_INTERVIEW_STATE.interviews.filter(
        (i: {awaitingScheduling?: boolean; status?: string}) =>
          i.awaitingScheduling && i.status !== 'Cancelled'
      ).length;
      interviewRemindersCount = INITIAL_INTERVIEW_STATE.notifications.filter(
        (n: {read?: boolean}) => !n.read
      ).length;
    }

    try {
      const rawP = localStorage.getItem('careerbridge_placement_mgmt_v1');
      const parsedP = rawP ? JSON.parse(rawP) : INITIAL_PLACEMENT_STATE;
      const selectedList = Array.isArray(parsedP?.selectedCandidates)
        ? parsedP.selectedCandidates
        : INITIAL_PLACEMENT_STATE.selectedCandidates;
      const placementsList = Array.isArray(parsedP?.placements)
        ? parsedP.placements
        : INITIAL_PLACEMENT_STATE.placements;
      placementSelectedCount = selectedList.filter(
        (s: {selectionStatus?: string}) => s.selectionStatus === 'Selected'
      ).length;
      placementPendingOffersCount = placementsList.filter(
        (p: {offer?: {offerStatus?: string}}) => p.offer?.offerStatus === 'Pending Approval'
      ).length;
    } catch {
      placementSelectedCount = INITIAL_PLACEMENT_STATE.selectedCandidates.filter(
        (s: {selectionStatus?: string}) => s.selectionStatus === 'Selected'
      ).length;
      placementPendingOffersCount = INITIAL_PLACEMENT_STATE.placements.filter(
        (p: {offer?: {offerStatus?: string}}) => p.offer?.offerStatus === 'Pending Approval'
      ).length;
    }
  }

  type AdminSubPanelKey =
    | 'employees'
    | 'jobs'
    | 'interviews'
    | 'placements'
    | 'clients'
    | 'reports'
    | 'backup'
    | 'dice'
    | 'security'
    | 'uam';

  // Default Dashboard View: second column completely hidden (null)
  const [adminSubPanel, setAdminSubPanel] = useState<AdminSubPanelKey | null>(null);
  const [adminRailExpanded, setAdminRailExpanded] = useState(false);
  const activeDiceAccount = getCurrentRecruiterCreditAccount();

  const toggleAdminSubPanel = (key: AdminSubPanelKey, defaultSection: AnySectionId) => {
    if (adminSubPanel === key) {
      // Clicking the same module again closes the second column
      setAdminSubPanel(null);
      return;
    }
    // Clicking another module switches submenu immediately and updates main content
    setAdminSubPanel(key);
    handleNav(defaultSection);
  };

  // Automatic idle session timeout honoring Admin Security Settings
  useEffect(() => {
    if (!currentUser) return;
    const mins = platformSettings?.security?.sessionTimeoutMinutes || 60;
    const ms = Math.max(5, mins) * 60 * 1000;
    let timer = window.setTimeout(() => {
      notify('Session timed out due to inactivity.', 'warning');
      logout();
    }, ms);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        notify('Session timed out due to inactivity.', 'warning');
        logout();
      }, ms);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, reset, {passive: true}));
    return () => {
      window.clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [currentUser, platformSettings?.security?.sessionTimeoutMinutes]);

  if (!currentUser) return null;

  const isSales = currentUser.department === 'Sales';
  const isSalesManager = currentUser.id === 'sales-manager';
  const isSalesTeamLead = currentUser.id === 'sales-team-lead';
  const isSuperAdmin = currentUser.id === 'super-admin';
  const isAdmin = currentUser.id === 'admin';
  const isRecManager = currentUser.id === 'rec-manager';
  const isTeamLead = currentUser.id === 'team-lead';
  const isTrainee = currentUser.department === 'Recruitment' && currentUser.level === 1;

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const dueFollowUps = followUps.filter(
    (f) => f.status === 'Due Today' || f.status === 'Overdue'
  ).length;
  const offeredCount = candidates.filter((c) => c.stage === 'Offer').length;
  const rejectedCount = candidates.filter((c) => c.stage === 'Rejected').length;
  const shortlistedCount = candidates.filter((c) => c.shortlisted).length;

  const recManagerItems: NavDef[] = [
    {id: 'home', label: 'Dashboard', icon: Home},
    {id: 'rm-team', label: 'My Team', icon: Users},
    {id: 'my-requirements', label: 'My Jobs', icon: Briefcase},
    {id: 'my-candidates', label: 'Candidates', icon: UserPlus, badge: candidates.length},
    {id: 'dice-search', label: 'Resume Search', icon: Search},
    {id: 'candidate-pipeline', label: 'Candidate Pipeline', icon: GitBranch},
    {id: 'my-submissions', label: 'Submissions', icon: Send},
    {id: 'interview-management', label: 'Interview Management', icon: Video},
    {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
    {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
    {id: 'my-placements', label: 'Placements Management', icon: Handshake},
    {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
    {id: 'my-performance', label: 'My Performance', icon: TrendingUp},
    {id: 'reports', label: 'Reports', icon: BarChart3},
    {id: 'profile-settings', label: 'My Settings', icon: Settings},
    {id: 'rm-job-boards', label: 'Job Board Sources', icon: Layers},
    {id: 'rm-saved-history', label: 'Saved & History', icon: History},
    {id: 'rm-security', label: 'Security & Access Control', icon: ShieldCheck},
  ];

  const teamLeadItems: NavDef[] = [
    {id: 'home', label: 'Dashboard', icon: Home},
    {id: 'tl-team', label: 'My Team', icon: Users},
    {id: 'my-requirements', label: 'My Jobs', icon: Briefcase},
    {id: 'my-candidates', label: 'Candidates', icon: UserPlus, badge: candidates.length},
    {id: 'dice-search', label: 'Resume Search', icon: Search},
    {id: 'candidate-pipeline', label: 'Candidate Pipeline', icon: GitBranch},
    {id: 'my-submissions', label: 'Submissions', icon: Send},
    {id: 'interview-management', label: 'Interview Management', icon: Video},
    {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
    {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
    {id: 'my-placements', label: 'Placements Management', icon: Handshake},
    {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
    {id: 'tl-performance', label: 'Team Performance', icon: TrendingUp},
    {id: 'tl-reports', label: 'Reports', icon: BarChart3},
    {id: 'profile-settings', label: 'My Settings', icon: Settings},
    {id: 'tl-settings', label: 'Security & Access Logs', icon: ShieldCheck},
  ];

  const recruitmentItems: NavDef[] = isRecManager
    ? recManagerItems
    : isTeamLead
    ? teamLeadItems
    : isTrainee
    ? [
        {id: 'home', label: 'Dashboard', icon: Home},
        {id: 'my-requirements', label: 'My Assigned Jobs', icon: Briefcase},
        {id: 'dice-search', label: 'Search Candidates', icon: Search},
        {id: 'my-candidates', label: 'My Candidates', icon: Users, badge: candidates.length},
        {id: 'candidate-pipeline', label: 'Candidate Pipeline', icon: GitBranch},
        {id: 'my-submissions', label: 'Submissions', icon: Send},
        {id: 'interview-management', label: 'Interviews', icon: Video},
        {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
        {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
        {id: 'my-placements', label: 'Placements', icon: Handshake},
        {id: 'reports', label: 'Reports & Performance', icon: BarChart3},
        {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
        {id: 'profile-settings', label: 'My Profile', icon: Settings},
      ]
    : [
        {id: 'home', label: 'Dashboard', icon: Home},
        {id: 'my-requirements', label: 'My Jobs', icon: Briefcase},
        {id: 'my-candidates', label: 'Candidates', icon: Users, badge: candidates.length},
        {id: 'dice-search', label: 'Resume Search', icon: Search},
        {id: 'candidate-pipeline', label: 'Candidate Pipeline', icon: GitBranch},
        {id: 'my-submissions', label: 'Submissions', icon: Send},
        {id: 'interview-management', label: 'Interview Management', icon: Video},
        {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
        {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
        {id: 'my-placements', label: 'Placements Management', icon: Handshake},
        {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
        {id: 'my-performance', label: 'My Performance', icon: TrendingUp},
        {id: 'reports', label: 'Reports', icon: BarChart3},
        {id: 'profile-settings', label: 'My Settings', icon: Settings},
        {id: 'rm-saved-history', label: 'Saved & History', icon: History},
        {id: 'tl-settings', label: 'Security & Access Logs', icon: ShieldCheck},
      ];

  const activeBoardKey: JobBoardKey =
    activeSection === 'indeed-search'
      ? 'indeed'
      : activeSection === 'linkedin-search'
      ? 'linkedin'
      : activeSection === 'ziprecruiter-search'
      ? 'ziprecruiter'
      : activeSection === 'monster-search'
      ? 'monster'
      : activeSection === 'careerbuilder-search'
      ? 'careerbuilder'
      : 'dice';

  const currentCreditBoard = JOB_BOARDS.find((b) => b.key === activeBoardKey)!;
  const currentCredits = boardCredits[activeBoardKey];

  const allLabels = new Map<string, string>();
  [
    ...SUPER_ADMIN_NAV_ITEMS,
    ...ADMIN_NAV_ITEMS,
    ...EMPLOYEE_SUBNAV,
    ...JOB_MGMT_SUBNAV,
    ...INTERVIEW_MGMT_SUBNAV,
    ...PLACEMENT_MGMT_SUBNAV,
    ...REPORTS_SUBNAV,
    ...BACKUP_RECOVERY_SUBNAV,
    ...DICE_CREDIT_SUBNAV,
    ...SECURITY_SETTINGS_SUBNAV,
    ...UAM_SUBNAV,
    ...TEAM_LEAD_JOBS_SUBNAV,
    ...REC_MANAGER_JOBS_SUBNAV,
    ...REC_MANAGER_TEAM_SUBNAV,
    ...SALES_MANAGER_TEAM_SUBNAV,
    ...SALES_TEAM_LEAD_TEAM_SUBNAV,
    ...CLIENT_MGMT_SUBNAV,
    ...recruitmentItems,
    ...SALES_NAV_ITEMS,
  ].forEach((n) => allLabels.set(n.id, n.label));
  JOB_BOARDS.forEach((b) => allLabels.set(b.section, `${b.label} Search`));
  allLabels.set('shortlisted', 'Shortlisted');
  allLabels.set('download-history', 'Download History');
  allLabels.set('search-history', 'Search History');
  allLabels.set('adm-security', 'Security Dashboard');
  allLabels.set('adm-user-access', 'User Access Dashboard');

  const activeLabel = allLabels.get(activeSection) || 'Dashboard';

  const handleNav = (id: AnySectionId) => {
    setActiveSection(id);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0F172A] border-r border-slate-800/80 w-[264px]">
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-slate-800/90 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-lg text-white font-display font-bold text-sm flex items-center justify-center shrink-0 ${
              isSales ? 'bg-teal-600' : 'bg-blue-600'
            }`}
          >
            S
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white font-display truncate">
              SAGES ATS
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {isSuperAdmin
                ? 'Super Admin Console'
                : isAdmin
                ? 'Admin Operations'
                : isSales
                ? 'Sales CRM Workspace'
                : 'Recruitment Workspace'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav Scroll Area */}
      <div className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-5">
        <div>
          <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            {isSuperAdmin
              ? 'Super Admin Modules'
              : isAdmin
              ? 'Admin Modules'
              : isSales
              ? 'Sales CRM Modules'
              : isRecManager
              ? 'Recruitment Manager'
              : isTeamLead
              ? 'Team Lead Workspace'
              : isTrainee
              ? 'Recruitment Trainee Menu'
              : 'Recruiter Workspace'}
          </div>
          <nav className="space-y-0.5" aria-label="Primary Workspace Navigation">
            {(isSuperAdmin
              ? SUPER_ADMIN_NAV_ITEMS
              : isAdmin
              ? ADMIN_NAV_ITEMS
              : isSales
              ? SALES_NAV_ITEMS
              : recruitmentItems
            ).map((item) => {
              const Icon = item.icon;
              const isTlJobsItem = isTeamLead && item.id === 'my-requirements';
              const isRmJobsItem = isRecManager && item.id === 'my-requirements';
              const isRmTeamItem = isRecManager && item.id === 'rm-team';
              const isSalesTeamItem = isSalesManager && item.id === 'sales-team-performance';
              const isStlTeamItem = isSalesTeamLead && item.id === 'sales-team-performance';
              const isClientMgmtItem = isSales && item.id === 'client-management';
              const isSubmenuItem =
                isTlJobsItem ||
                isRmJobsItem ||
                isRmTeamItem ||
                isSalesTeamItem ||
                isStlTeamItem ||
                isClientMgmtItem;
              const subnavItems = isClientMgmtItem
                ? CLIENT_MGMT_SUBNAV
                : isStlTeamItem
                ? SALES_TEAM_LEAD_TEAM_SUBNAV
                : isSalesTeamItem
                ? SALES_MANAGER_TEAM_SUBNAV
                : isRmTeamItem
                ? REC_MANAGER_TEAM_SUBNAV
                : isRmJobsItem
                ? REC_MANAGER_JOBS_SUBNAV
                : TEAM_LEAD_JOBS_SUBNAV;
              const subnavDefaultSection: AnySectionId = isClientMgmtItem
                ? 'cm-all-clients'
                : isStlTeamItem
                ? 'stl-team-overview'
                : isSalesTeamItem
                ? 'sales-team-total'
                : isRmTeamItem
                ? 'rm-team-overview'
                : isRmJobsItem
                ? 'rm-jobs-all'
                : 'tl-jobs-team';
              const subnavFallbackId: AnySectionId = isClientMgmtItem
                ? 'client-management'
                : isStlTeamItem
                ? 'stl-team-overview'
                : isSalesTeamItem
                ? 'sales-team-total'
                : isRmTeamItem
                ? 'rm-team'
                : 'my-requirements';
              const subPanelOpen = isClientMgmtItem
                ? salesClientPanelOpen
                : isStlTeamItem
                ? salesTeamLeadPanelOpen
                : isSalesTeamItem
                ? salesTeamPanelOpen
                : isRmTeamItem
                ? rmTeamPanelOpen
                : isRmJobsItem
                ? rmJobsPanelOpen
                : tlJobsPanelOpen;
              const subSectionActive = isClientMgmtItem
                ? isClientMgmtActive
                : isStlTeamItem
                ? isSalesTeamLeadTeamActive
                : isSalesTeamItem
                ? isSalesManagerTeamActive
                : isRmTeamItem
                ? isRecManagerTeamActive
                : isRmJobsItem
                ? isRecManagerJobsActive
                : isTeamLeadJobsActive;
              const active = isSubmenuItem
                ? subSectionActive || subPanelOpen
                : activeSection === item.id;
              const displayLabel =
                isSalesTeamItem || isStlTeamItem ? 'My Team Dashboard' : item.label;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (isSubmenuItem) {
                        if (isClientMgmtItem) {
                          if (salesClientPanelOpen && isClientMgmtActive) {
                            setSalesClientPanelOpen(false);
                          } else {
                            setSalesClientPanelOpen(true);
                            setSalesTeamPanelOpen(false);
                            setSalesTeamLeadPanelOpen(false);
                            setActiveSection('cm-all-clients');
                          }
                        } else if (isStlTeamItem) {
                          if (salesTeamLeadPanelOpen && isSalesTeamLeadTeamActive) {
                            setSalesTeamLeadPanelOpen(false);
                          } else {
                            setSalesTeamLeadPanelOpen(true);
                            setSalesClientPanelOpen(false);
                            setActiveSection('stl-team-overview');
                          }
                        } else if (isSalesTeamItem) {
                          if (salesTeamPanelOpen && isSalesManagerTeamActive) {
                            setSalesTeamPanelOpen(false);
                          } else {
                            setSalesTeamPanelOpen(true);
                            setSalesClientPanelOpen(false);
                            setActiveSection('sales-team-total');
                          }
                        } else if (isRmTeamItem) {
                          if (rmTeamPanelOpen && isRecManagerTeamActive) {
                            setRmTeamPanelOpen(false);
                          } else {
                            setRmTeamPanelOpen(true);
                            setRmJobsPanelOpen(false);
                            setActiveSection('rm-team-overview');
                          }
                        } else if (isRmJobsItem) {
                          if (rmJobsPanelOpen && isRecManagerJobsActive) {
                            setRmJobsPanelOpen(false);
                          } else {
                            setRmJobsPanelOpen(true);
                            setRmTeamPanelOpen(false);
                            setActiveSection('rm-jobs-all');
                          }
                        } else {
                          if (tlJobsPanelOpen && isTeamLeadJobsActive) {
                            setTlJobsPanelOpen(false);
                          } else {
                            setTlJobsPanelOpen(true);
                            setActiveSection('tl-jobs-team');
                          }
                        }
                        return;
                      }
                      if (isTeamLead) setTlJobsPanelOpen(false);
                      if (isRecManager) {
                        setRmJobsPanelOpen(false);
                        setRmTeamPanelOpen(false);
                      }
                      if (isSales) setSalesClientPanelOpen(false);
                      if (isSalesManager) setSalesTeamPanelOpen(false);
                      if (isSalesTeamLead) setSalesTeamLeadPanelOpen(false);
                      handleNav(item.id);
                    }}
                    aria-expanded={isSubmenuItem ? subPanelOpen : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                      active
                        ? isSales
                          ? 'bg-teal-500/15 text-teal-200 font-semibold'
                          : 'bg-blue-500/15 text-blue-200 font-semibold'
                        : 'text-slate-300/85 hover:bg-slate-800/80 hover:text-white font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active
                            ? isSales
                              ? 'text-teal-400'
                              : 'text-blue-400'
                            : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{displayLabel}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 ? (
                      <span
                        className={`text-[11px] font-mono tabular-nums ${
                          active ? 'text-white' : 'text-slate-400'
                        }`}
                      >
                        {item.badge}
                      </span>
                    ) : isSubmenuItem ? (
                      subPanelOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      )
                    ) : null}
                  </button>
                  {isSubmenuItem && subPanelOpen && (
                    <div className="lg:hidden mt-0.5 ml-4 pl-3 border-l border-slate-700/70 space-y-0.5">
                      {subnavItems.map((sub) => {
                        const subActive =
                          activeSection === sub.id ||
                          (sub.id === subnavDefaultSection && activeSection === subnavFallbackId);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleNav(sub.id)}
                            className={`w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] transition-colors whitespace-nowrap ${
                              subActive
                                ? isSales
                                  ? 'bg-teal-500/20 text-teal-100 font-semibold'
                                  : 'bg-blue-500/20 text-blue-100 font-semibold'
                                : 'text-slate-400 hover:text-white hover:bg-slate-800/70 font-medium'
                            }`}
                          >
                            <span className="truncate">{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            {isAdmin && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setDiceMenuOpen((o) => !o)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                    isDiceSectionActive
                      ? 'bg-blue-500/15 text-blue-200 font-semibold'
                      : 'text-slate-300/85 hover:bg-slate-800/80 hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Coins
                      className={`w-4 h-4 shrink-0 ${
                        isDiceSectionActive ? 'text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">Dice Credit Management</span>
                  </span>
                  {diceMenuOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  )}
                </button>
                {diceMenuOpen && (
                  <div className="mt-0.5 ml-4 pl-3 border-l border-slate-700/70 space-y-0.5">
                    {DICE_CREDIT_SUBNAV.map((sub) => {
                      const subActive = activeSection === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleNav(sub.id)}
                          className={`w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] transition-colors whitespace-nowrap ${
                            subActive
                              ? 'bg-blue-500/20 text-blue-100 font-semibold'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/70 font-medium'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            {isAdmin && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setSecurityMenuOpen((o) => !o)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                    isSecuritySectionActive
                      ? 'bg-blue-500/15 text-blue-200 font-semibold'
                      : 'text-slate-300/85 hover:bg-slate-800/80 hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ShieldCheck
                      className={`w-4 h-4 shrink-0 ${
                        isSecuritySectionActive ? 'text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">Security Settings</span>
                  </span>
                  {securityMenuOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  )}
                </button>
                {securityMenuOpen && (
                  <div className="mt-0.5 ml-4 pl-3 border-l border-slate-700/70 space-y-0.5">
                    {SECURITY_SETTINGS_SUBNAV.map((sub) => {
                      const subActive = activeSection === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleNav(sub.id)}
                          className={`w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] transition-colors whitespace-nowrap ${
                            subActive
                              ? 'bg-blue-500/20 text-blue-100 font-semibold'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/70 font-medium'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            {isAdmin && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setUamMenuOpen((o) => !o)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                    isUamSectionActive
                      ? 'bg-blue-500/15 text-blue-200 font-semibold'
                      : 'text-slate-300/85 hover:bg-slate-800/80 hover:text-white font-medium'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <UserCog
                      className={`w-4 h-4 shrink-0 ${
                        isUamSectionActive ? 'text-blue-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">User Access Management</span>
                  </span>
                  {uamMenuOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  )}
                </button>
                {uamMenuOpen && (
                  <div className="mt-0.5 ml-4 pl-3 border-l border-slate-700/70 space-y-0.5">
                    {UAM_SUBNAV.map((sub) => {
                      const subActive = activeSection === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => handleNav(sub.id)}
                          className={`w-full text-left flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[12px] transition-colors whitespace-nowrap ${
                            subActive
                              ? 'bg-blue-500/20 text-blue-100 font-semibold'
                              : 'text-slate-400 hover:text-white hover:bg-slate-800/70 font-medium'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>

        {isTrainee && !isSales && !isSuperAdmin && !isAdmin && !isRecManager && !isTeamLead && (
          <>
            <div className="border-t border-slate-800/90 pt-4">
              <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
                Job Board Sources
              </div>
              <nav className="space-y-0.5" aria-label="Job Board Navigation">
                {JOB_BOARDS.map((b) => {
                  const active = activeSection === b.section;
                  const count = candidates.filter((c) => c.boardSource === b.key).length;
                  return (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => handleNav(b.section)}
                      className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-500/15 text-blue-200 font-semibold'
                          : 'text-slate-300/85 hover:bg-slate-800/80 hover:text-white font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded text-[10px] font-bold text-white flex items-center justify-center shrink-0 ${b.dotBg}`}
                        >
                          {b.abbr}
                        </span>
                        <span className="truncate">{b.label}</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-slate-800/90 pt-4">
              <div className="px-3 mb-2 text-[11px] font-medium text-slate-400">
                Saved &amp; History
              </div>
              <div className="space-y-0.5">
                {[
                  {id: 'shortlisted' as const, label: 'Shortlisted', icon: Bookmark, count: shortlistedCount},
                  {id: 'download-history' as const, label: 'Download History', icon: Download, count: downloadHistory.length},
                  {id: 'search-history' as const, label: 'Search History', icon: History, count: searchHistory.length},
                ].map((s) => {
                  const Icon = s.icon;
                  const active = activeSection === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleNav(s.id)}
                      className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-500/15 text-blue-200 font-semibold'
                          : 'text-slate-300/85 hover:bg-slate-800/80 hover:text-white font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4 shrink-0 text-slate-400" />
                        <span>{s.label}</span>
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400">
                        {s.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Bottom Credits + Sign Out */}
      <div className="border-t border-slate-800/90 bg-slate-900/90 p-3 space-y-2.5 shrink-0">
        {!isSales && !isSuperAdmin && !isAdmin && (
          <div className="bg-slate-800/70 border border-slate-700/70 rounded-lg p-3 space-y-2">
            {activeBoardKey === 'dice' && activeDiceAccount ? (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">Dice Credits</span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {getAvailableCredits(activeDiceAccount).toLocaleString()} / {activeDiceAccount.allocatedCredits.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all"
                    style={{
                      width: `${
                        activeDiceAccount.allocatedCredits > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (getAvailableCredits(activeDiceAccount) /
                                  activeDiceAccount.allocatedCredits) *
                                  100
                              )
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-300">
                    {currentCreditBoard.label} View Credits
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {currentCredits} / 100
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all"
                    style={{width: `${Math.min(100, currentCredits)}%`}}
                  />
                </div>
              </>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{isAdmin ? 'Logout' : 'Switch Role / Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  // Column 1 (Admin Desktop): Expandable / Collapsible main navigation rail
  const AdminIconRail = (
    <div
      className={`flex flex-col h-full bg-[#0F172A] border-r border-slate-800/80 shrink-0 transition-[width] duration-200 ${
        adminRailExpanded ? 'w-[228px]' : 'w-[64px]'
      }`}
    >
      <div
        className={`h-16 border-b border-slate-800/90 flex items-center shrink-0 ${
          adminRailExpanded ? 'px-3 justify-between gap-2' : 'justify-center'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setAdminSubPanel(null);
            handleNav('adm-overview');
          }}
          title="SAGES ATS — Admin Overview"
          aria-label="SAGES ATS Home"
          className="flex items-center gap-2.5 min-w-0 text-left group"
        >
          <span className="w-9 h-9 rounded-lg bg-blue-600 group-hover:bg-blue-700 text-white font-display font-bold text-sm flex items-center justify-center transition-colors shrink-0">
            S
          </span>
          {adminRailExpanded && (
            <span className="min-w-0">
              <span className="block text-sm font-bold tracking-tight text-white font-display truncate">
                SAGES ATS
              </span>
              <span className="block text-[11px] text-slate-400 truncate">
                Admin Operations
              </span>
            </span>
          )}
        </button>
        {adminRailExpanded && (
          <button
            type="button"
            onClick={() => setAdminRailExpanded(false)}
            title="Collapse navigation"
            aria-label="Collapse navigation"
            aria-expanded={true}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-colors shrink-0"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {!adminRailExpanded && (
        <div className="pt-2.5 px-2 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => setAdminRailExpanded(true)}
            title="Expand navigation"
            aria-label="Expand navigation"
            aria-expanded={false}
            className="w-10 h-9 rounded-lg flex items-center justify-center text-slate-300 bg-slate-800/70 hover:bg-slate-800 hover:text-white border border-slate-700/70 transition-colors"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      <nav
        className={`flex-1 overflow-y-auto sidebar-scroll py-3 flex flex-col gap-1 ${
          adminRailExpanded ? 'px-2.5 items-stretch' : 'px-2 items-center'
        }`}
        aria-label="Admin Main Navigation"
      >
        {ADMIN_NAV_ITEMS.filter(
          (item) =>
            item.id !== 'adm-departments' &&
            item.id !== 'adm-designations' &&
            item.id !== 'adm-roles'
        ).map((item) => {
          const Icon = item.icon;
          const modulePanelMap: Partial<
            Record<AnySectionId, {key: AdminSubPanelKey; defaultSection: AnySectionId}>
          > = {
            'adm-employees': {key: 'employees', defaultSection: 'adm-employees'},
            'adm-jobs': {key: 'jobs', defaultSection: 'adm-jobs-overview'},
            'adm-interviews': {key: 'interviews', defaultSection: 'adm-interviews-overview'},
            'adm-placements': {key: 'placements', defaultSection: 'adm-placements-overview'},
            'adm-clients': {key: 'clients', defaultSection: 'cm-all-clients'},
            'adm-reports': {key: 'reports', defaultSection: 'adm-reports-employee'},
            'adm-backup': {key: 'backup', defaultSection: 'adm-backup-overview'},
          };
          const mapped = modulePanelMap[item.id];
          const isPanelOpen = mapped ? adminSubPanel === mapped.key : false;
          const isCurrentRoute =
            item.id === 'adm-backup'
              ? isBackupSectionActive
              : item.id === 'adm-jobs'
              ? isJobSectionActive
              : item.id === 'adm-interviews'
              ? isInterviewSectionActive
              : item.id === 'adm-placements'
              ? isPlacementSectionActive
              : item.id === 'adm-clients'
              ? isClientMgmtActive
              : item.id === 'adm-reports'
              ? isReportsSectionActive
              : item.id === 'adm-recruitment'
              ? activeSection === 'adm-recruitment'
              : item.id === 'adm-employees'
              ? activeSection === 'adm-employees' ||
                activeSection === 'adm-departments' ||
                activeSection === 'adm-designations' ||
                activeSection === 'adm-roles'
              : activeSection === item.id;
          const active = isPanelOpen || isCurrentRoute;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (mapped) {
                  toggleAdminSubPanel(mapped.key, mapped.defaultSection);
                } else {
                  setAdminSubPanel(null);
                  handleNav(item.id);
                }
              }}
              title={item.label}
              aria-label={item.label}
              aria-expanded={mapped ? isPanelOpen : undefined}
              aria-current={isCurrentRoute ? 'page' : undefined}
              className={`rounded-lg flex items-center transition-colors shrink-0 ${
                adminRailExpanded
                  ? 'w-full px-3 py-2 gap-2.5 text-[13px] justify-start whitespace-nowrap'
                  : 'w-10 h-10 justify-center'
              } ${
                active
                  ? 'bg-blue-600 text-white font-semibold'
                  : 'text-slate-300/85 hover:bg-slate-800 hover:text-white font-medium'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              {adminRailExpanded && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}

        <div
          className={`border-t border-slate-800 my-1.5 ${
            adminRailExpanded ? 'w-full' : 'w-6'
          }`}
        />

        {adminRailExpanded && (
          <div className="px-3 pt-0.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Submenus
          </div>
        )}

        <button
          type="button"
          onClick={() => toggleAdminSubPanel('dice', 'adm-dice-credits')}
          title="Dice Credit Management"
          aria-label="Dice Credit Management"
          aria-expanded={adminSubPanel === 'dice'}
          className={`rounded-lg flex items-center transition-colors shrink-0 ${
            adminRailExpanded
              ? 'w-full px-3 py-2 gap-2.5 text-[13px] justify-start whitespace-nowrap'
              : 'w-10 h-10 justify-center'
          } ${
            adminSubPanel === 'dice' || isDiceSectionActive
              ? 'bg-blue-600 text-white font-semibold'
              : 'text-slate-300/85 hover:bg-slate-800 hover:text-white font-medium'
          }`}
        >
          <Coins className="w-[18px] h-[18px] shrink-0" />
          {adminRailExpanded && <span className="truncate">Dice Credit Management</span>}
        </button>
        <button
          type="button"
          onClick={() => toggleAdminSubPanel('security', 'adm-sec-dashboard')}
          title="Security Settings"
          aria-label="Security Settings"
          aria-expanded={adminSubPanel === 'security'}
          className={`rounded-lg flex items-center transition-colors shrink-0 ${
            adminRailExpanded
              ? 'w-full px-3 py-2 gap-2.5 text-[13px] justify-start whitespace-nowrap'
              : 'w-10 h-10 justify-center'
          } ${
            adminSubPanel === 'security' || isSecuritySectionActive
              ? 'bg-blue-600 text-white font-semibold'
              : 'text-slate-300/85 hover:bg-slate-800 hover:text-white font-medium'
          }`}
        >
          <ShieldCheck className="w-[18px] h-[18px] shrink-0" />
          {adminRailExpanded && <span className="truncate">Security Settings</span>}
        </button>
        <button
          type="button"
          onClick={() => toggleAdminSubPanel('uam', 'adm-uam-dashboard')}
          title="User Access Management"
          aria-label="User Access Management"
          aria-expanded={adminSubPanel === 'uam'}
          className={`rounded-lg flex items-center transition-colors shrink-0 ${
            adminRailExpanded
              ? 'w-full px-3 py-2 gap-2.5 text-[13px] justify-start whitespace-nowrap'
              : 'w-10 h-10 justify-center'
          } ${
            adminSubPanel === 'uam' || isUamSectionActive
              ? 'bg-blue-600 text-white font-semibold'
              : 'text-slate-300/85 hover:bg-slate-800 hover:text-white font-medium'
          }`}
        >
          <UserCog className="w-[18px] h-[18px] shrink-0" />
          {adminRailExpanded && <span className="truncate">User Access Management</span>}
        </button>
      </nav>

      <div
        className={`border-t border-slate-800/90 py-3 flex flex-col shrink-0 ${
          adminRailExpanded ? 'px-2.5 items-stretch' : 'px-2 items-center'
        }`}
      >
        <button
          type="button"
          onClick={logout}
          title="Logout"
          aria-label="Logout"
          className={`rounded-lg flex items-center justify-center text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors ${
            adminRailExpanded ? 'w-full px-3 py-2 gap-2 text-xs font-semibold' : 'w-10 h-10'
          }`}
        >
          <LogOut className="w-[18px] h-[18px] shrink-0" />
          {adminRailExpanded && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  // Column 2 (Admin Desktop): Shown only when a module with a submenu is active
  const SUBPANEL_CONFIG: Record<
    AdminSubPanelKey,
    {title: string; subtitle: string; items: NavDef[]}
  > = {
    employees: {
      title: 'Employee Management',
      subtitle: 'Directory, org structure & roles',
      items: EMPLOYEE_SUBNAV,
    },
    jobs: {
      title: 'Job Management',
      subtitle: 'Requirements, approvals & tracking',
      items: JOB_MGMT_SUBNAV,
    },
    interviews: {
      title: 'Interview Management',
      subtitle: 'Scheduling, rounds & feedback',
      items: INTERVIEW_MGMT_SUBNAV.map((item) =>
        item.id === 'adm-interviews-next-round' && interviewNextRoundCount > 0
          ? {...item, badge: interviewNextRoundCount}
          : item.id === 'adm-interviews-reminders' && interviewRemindersCount > 0
          ? {...item, badge: interviewRemindersCount}
          : item
      ),
    },
    placements: {
      title: 'Placement Management',
      subtitle: 'Offers, joining & revenue',
      items: PLACEMENT_MGMT_SUBNAV.map((item) =>
        item.id === 'adm-placements-selected' && placementSelectedCount > 0
          ? {...item, badge: placementSelectedCount}
          : item.id === 'adm-placements-offers' && placementPendingOffersCount > 0
          ? {...item, badge: placementPendingOffersCount}
          : item
      ),
    },
    clients: {
      title: 'Client Management',
      subtitle: 'Accounts, POCs, jobs & reports',
      items: CLIENT_MGMT_SUBNAV,
    },
    reports: {
      title: 'Reports & Analytics',
      subtitle: 'Performance & operational exports',
      items: REPORTS_SUBNAV,
    },
    backup: {
      title: 'Backup & Recovery',
      subtitle: 'Snapshots, DR & PITR',
      items: BACKUP_RECOVERY_SUBNAV,
    },
    dice: {
      title: 'Dice Credit Management',
      subtitle: 'Credits, allocation & history',
      items: DICE_CREDIT_SUBNAV,
    },
    security: {
      title: 'Security Settings',
      subtitle: 'Authentication, policies & audit',
      items: SECURITY_SETTINGS_SUBNAV,
    },
    uam: {
      title: 'User Access Management',
      subtitle: 'Roles, permissions & access',
      items: UAM_SUBNAV,
    },
  };

  const currentSubPanel = adminSubPanel ? SUBPANEL_CONFIG[adminSubPanel] : null;

  const AdminSubmenuPanel = currentSubPanel ? (
    <div className="flex flex-col h-full w-[232px] bg-white border-r border-slate-200 shrink-0">
      <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-slate-900 font-display truncate">
            {currentSubPanel.title}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {currentSubPanel.subtitle}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setAdminSubPanel(null)}
          title="Close submenu"
          aria-label="Close submenu"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav
        className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-1"
        aria-label={currentSubPanel.title}
      >
        {currentSubPanel.items.map((sub) => {
          const Icon = sub.icon;
          const subActive =
            activeSection === sub.id ||
            (sub.id === 'adm-backup-overview' && activeSection === 'adm-backup') ||
            (sub.id === 'adm-jobs-overview' && activeSection === 'adm-jobs') ||
            (sub.id === 'adm-interviews-overview' && activeSection === 'adm-interviews') ||
            (sub.id === 'adm-placements-overview' && activeSection === 'adm-placements') ||
            (sub.id === 'cm-all-clients' &&
              (activeSection === 'adm-clients' || activeSection === 'client-management')) ||
            (sub.id === 'adm-reports-employee' && activeSection === 'adm-reports');
          return (
            <button
              key={`${adminSubPanel}-${sub.id}`}
              type="button"
              onClick={() => handleNav(sub.id)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                subActive
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    subActive ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{sub.label}</span>
              </span>
              {typeof sub.badge === 'number' && sub.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded tabular-nums shrink-0 ${
                    sub.id === 'adm-interviews-next-round' || sub.id === 'adm-placements-offers'
                      ? 'bg-amber-100 text-amber-800'
                      : sub.id === 'adm-placements-selected'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {sub.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  ) : null;

  const activeJobsSubPanel =
    isTeamLead && tlJobsPanelOpen
      ? {
          title: 'My Jobs',
          subtitle: 'Team jobs & assignments',
          items: TEAM_LEAD_JOBS_SUBNAV,
          defaultId: 'tl-jobs-team' as AnySectionId,
          fallbackId: 'my-requirements' as AnySectionId,
          close: () => setTlJobsPanelOpen(false),
        }
      : isRecManager && rmTeamPanelOpen
      ? {
          title: 'My Team',
          subtitle: 'Overview, hierarchy & operations',
          items: REC_MANAGER_TEAM_SUBNAV,
          defaultId: 'rm-team-overview' as AnySectionId,
          fallbackId: 'rm-team' as AnySectionId,
          close: () => setRmTeamPanelOpen(false),
        }
      : isRecManager && rmJobsPanelOpen
      ? {
          title: 'My Jobs',
          subtitle: 'Job assignments & tracking',
          items: REC_MANAGER_JOBS_SUBNAV,
          defaultId: 'rm-jobs-all' as AnySectionId,
          fallbackId: 'my-requirements' as AnySectionId,
          close: () => setRmJobsPanelOpen(false),
        }
      : isSalesManager && salesTeamPanelOpen
      ? {
          title: 'My Team Dashboard',
          subtitle: 'Members, approvals & targets',
          items: SALES_MANAGER_TEAM_SUBNAV,
          defaultId: 'sales-team-total' as AnySectionId,
          fallbackId: 'sales-team-total' as AnySectionId,
          close: () => setSalesTeamPanelOpen(false),
        }
      : isSales && salesClientPanelOpen
      ? {
          title: 'Client Management',
          subtitle: 'Accounts, POCs, jobs & reports',
          items: CLIENT_MGMT_SUBNAV,
          defaultId: 'cm-all-clients' as AnySectionId,
          fallbackId: 'client-management' as AnySectionId,
          close: () => setSalesClientPanelOpen(false),
        }
      : isSalesTeamLead && salesTeamLeadPanelOpen
      ? {
          title: 'My Team Dashboard',
          subtitle: 'Assigned team & daily activities',
          items: SALES_TEAM_LEAD_TEAM_SUBNAV,
          defaultId: 'stl-team-overview' as AnySectionId,
          fallbackId: 'stl-team-overview' as AnySectionId,
          close: () => setSalesTeamLeadPanelOpen(false),
        }
      : null;

  const RoleJobsSubmenuPanel = activeJobsSubPanel ? (
    <div className="flex flex-col h-full w-[240px] bg-white border-r border-slate-200 shrink-0">
      <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <div className="text-[13px] font-bold text-slate-900 font-display truncate">
            {activeJobsSubPanel.title}
          </div>
          <div className="text-[11px] text-slate-500 truncate">
            {activeJobsSubPanel.subtitle}
          </div>
        </div>
        <button
          type="button"
          onClick={activeJobsSubPanel.close}
          title="Close submenu"
          aria-label="Close submenu"
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav
        className="flex-1 overflow-y-auto sidebar-scroll px-3 py-4 space-y-1"
        aria-label={`${activeJobsSubPanel.title} Submenu`}
      >
        {activeJobsSubPanel.items.map((sub) => {
          const Icon = sub.icon;
          const subActive =
            activeSection === sub.id ||
            (sub.id === activeJobsSubPanel.defaultId &&
              activeSection === activeJobsSubPanel.fallbackId);
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => handleNav(sub.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                subActive
                  ? isSales
                    ? 'bg-teal-50 text-teal-700 font-semibold'
                    : 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  subActive
                    ? isSales
                      ? 'text-teal-600'
                      : 'text-blue-600'
                    : 'text-slate-400'
                }`}
              />
              <span className="truncate">{sub.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  ) : null;

  return (
    <div className="min-h-screen flex bg-[#F6F8FB]">
      {/* Desktop Navigation: Main rail always visible; second column opens on demand per module */}
      <aside className="hidden lg:flex shrink-0 sticky top-0 h-screen">
        {isAdmin ? (
          <>
            {AdminIconRail}
            {AdminSubmenuPanel}
          </>
        ) : (
          <>
            {SidebarContent}
            {RoleJobsSubmenuPanel}
          </>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 h-full">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb | Compact functional controls | Profile */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0 shrink-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {isSales ? currentUser.department : 'Talent Sourcing'}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {activeSection === 'home' ? 'Home' : activeLabel}
              </span>
            </div>
            {!isSales && (
              <div className="hidden lg:flex items-center relative max-w-sm w-full ml-3">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Quick jump (jobs, candidates, submissions, dice...)"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = (e.currentTarget.value || '').toLowerCase();
                      if (val.includes('job') || val.includes('req')) handleNav('my-requirements');
                      else if (val.includes('sub')) handleNav('my-submissions');
                      else if (val.includes('int')) handleNav('interview-management');
                      else if (val.includes('place')) handleNav('my-placements');
                      else if (val.includes('cand')) handleNav('my-candidates');
                      else if (val.includes('dice')) handleNav('dice-search');
                      e.currentTarget.value = '';
                    }
                  }}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isSales && (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('notifications')}
                  title="Notifications"
                  className="relative p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifs > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadNotifs > 9 ? '9+' : unreadNotifs}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('email-messages')}
                  title="Email & Messages"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('my-calendar')}
                  title="Calendar"
                  className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors hidden sm:inline-flex"
                >
                  <Calendar className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('add-candidate')}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" /> Quick Create
                </button>
                <button
                  type="button"
                  onClick={() => notify('Sourcing updates synced across all 6 job boards', 'success')}
                  className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync Updates
                </button>
              </>
            )}

            <button
              type="button"
              onClick={logout}
              title="Switch Recruiter / Sales Role"
              className="hidden sm:inline-flex px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isSales ? 'Switch Role' : 'Switch'}
            </button>

            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <Avatar
                initials={currentUser.initials}
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                size="sm"
                tone={isSales ? 'emerald' : 'indigo'}
              />
              <div className="hidden md:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900 whitespace-nowrap">
                  {currentUser.name}
                </div>
                <div className="text-[11px] text-slate-500 whitespace-nowrap max-w-[210px] truncate">
                  {currentUser.role}
                  {currentUser.location ? ` · ${currentUser.location}` : ''}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
