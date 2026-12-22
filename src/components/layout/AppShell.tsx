import React, {useEffect, useState} from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Database,
  DollarSign,
  Download,
  FileSignature,
  FileText,
  GitBranch,
  GraduationCap,
  History,
  Home,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Menu,
  PhoneCall,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  UserX,
  Video,
  X,
} from 'lucide-react';
import {AnySectionId, JobBoardKey} from '../../types/ats';
import {JOB_BOARDS} from '../../data/roles';
import {useAts} from '../../context/AtsContext';
import {getAvailableCredits} from '../../utils/diceCredits';
import {Avatar} from '../shared/UIPrimitives';

interface NavDef {
  id: AnySectionId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
  badge?: number;
}

export const SALES_NAV_ITEMS: NavDef[] = [
  {id: 'sales-overview', label: 'Sales Overview', icon: LayoutDashboard},
  {id: 'lead-management', label: 'Lead Management', icon: UserPlus},
  {id: 'client-management', label: 'Client Management', icon: Building2},
  {id: 'contact-management', label: 'Contact Management', icon: Users},
  {id: 'job-requirements', label: 'Job Requirements', icon: Briefcase},
  {id: 'all-submissions', label: 'All Submissions', icon: Send},
  {id: 'interviews', label: 'Interviews', icon: Video},
  {id: 'offer-management', label: 'Offer Management', icon: FileSignature},
  {id: 'all-placements', label: 'All Placements', icon: UserCheck},
  {id: 'sales-pipeline', label: 'Sales Pipeline', icon: GitBranch},
  {id: 'follow-ups', label: 'Follow-ups', icon: PhoneCall},
  {id: 'meetings-activities', label: 'Meetings & Activities', icon: Calendar},
  {id: 'proposals-agreements', label: 'Proposals & Agreements', icon: FileText},
  {id: 'revenue-payments', label: 'Revenue & Payments', icon: Receipt},
  {id: 'sales-reports', label: 'Sales Reports', icon: BarChart3},
  {id: 'sales-team-performance', label: 'Sales Team Performance', icon: TrendingUp},
];

export const SUPER_ADMIN_NAV_ITEMS: NavDef[] = [
  {id: 'sa-overview', label: 'Dashboard Overview', icon: LayoutDashboard},
  {id: 'sa-companies', label: 'Company Management', icon: Building2},
  {id: 'sa-users', label: 'User Management', icon: Users},
  {id: 'sa-roles', label: 'Roles & Permissions', icon: Shield},
  {id: 'sa-reports', label: 'Global Reports', icon: BarChart3},
  {id: 'sa-settings', label: 'System Settings', icon: Settings},
];

export const ADMIN_NAV_ITEMS: NavDef[] = [
  {id: 'adm-overview', label: 'Dashboard', icon: LayoutDashboard},
  {id: 'adm-employees', label: 'Employee Management', icon: Users},
  {id: 'adm-departments', label: 'Department Management', icon: Layers},
  {id: 'adm-designations', label: 'Designation Management', icon: Award},
  {id: 'adm-roles', label: 'Role & Permission Mgmt', icon: Shield},
  {id: 'adm-recruitment', label: 'Recruitment Management', icon: Briefcase},
  {id: 'adm-jobs', label: 'Job Management', icon: Briefcase},
  {id: 'adm-candidates', label: 'Candidate Management', icon: UserPlus},
  {id: 'adm-interviews', label: 'Interview Management', icon: Video},
  {id: 'adm-placements', label: 'Placement Management', icon: UserCheck},
  {id: 'adm-clients', label: 'Client Management', icon: Building2},
  {id: 'adm-sales', label: 'Sales Management', icon: TrendingUp},
  {id: 'adm-leads', label: 'Lead Management', icon: Send},
  {id: 'adm-finance', label: 'Finance & Revenue', icon: DollarSign},
  {id: 'adm-reports', label: 'Reports & Analytics', icon: BarChart3},
  {id: 'adm-approvals', label: 'Approval Management', icon: CheckSquare},
  {id: 'adm-audit-logs', label: 'Audit Logs', icon: FileText},
  {id: 'adm-sessions', label: 'Login & Session Mgmt', icon: Activity},
  {id: 'adm-notifications', label: 'Notification Management', icon: Bell},
  {id: 'adm-config', label: 'System Configuration', icon: Settings},
  {id: 'adm-backup', label: 'Backup & Recovery', icon: Database},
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
  {id: 'adm-sec-auth', label: 'Login & Authentication', icon: Lock},
  {id: 'adm-sec-password', label: 'Password Policy', icon: Lock},
  {id: 'adm-sec-mfa', label: 'Multi-Factor Auth (MFA)', icon: Shield},
  {id: 'adm-sec-ip', label: 'IP Address Restrictions', icon: Shield},
  {id: 'adm-sec-devices', label: 'Device Management', icon: Activity},
  {id: 'adm-sec-sessions', label: 'Session Management', icon: Activity},
  {id: 'adm-sec-login-history', label: 'Login History', icon: History},
  {id: 'adm-sec-failed-logins', label: 'Failed Login Attempts', icon: UserX},
  {id: 'adm-sec-lockout', label: 'Account Lockout Policy', icon: RefreshCw},
  {id: 'adm-sec-data-access', label: 'Data Access Control', icon: Layers},
  {id: 'adm-sec-exports', label: 'Download & Export Controls', icon: Download},
  {id: 'adm-sec-api', label: 'API Security', icon: GitBranch},
  {id: 'adm-sec-alerts', label: 'Security Alerts', icon: Bell},
  {id: 'adm-sec-audit', label: 'Audit Logs', icon: FileText},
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
  {id: 'adm-uam-page-perms', label: 'Page & Action Permissions', icon: Settings},
  {id: 'adm-uam-login-access', label: 'User Login Access', icon: Lock},
  {id: 'adm-uam-ip', label: 'IP Address Restrictions', icon: Shield},
  {id: 'adm-uam-devices', label: 'Device Management', icon: Activity},
  {id: 'adm-uam-sessions', label: 'Active Sessions', icon: Activity},
  {id: 'adm-uam-requests', label: 'User Access Requests', icon: Send},
  {id: 'adm-uam-approvals', label: 'Pending Approvals', icon: CheckSquare},
  {id: 'adm-uam-suspended', label: 'Suspended Users', icon: Lock},
  {id: 'adm-uam-inactive', label: 'Inactive Users', icon: UserX},
  {id: 'adm-uam-history', label: 'Access History', icon: History},
  {id: 'adm-uam-reports', label: 'User Access Reports', icon: BarChart3},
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
  const activeDiceAccount = getCurrentRecruiterCreditAccount();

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
    {id: 'clients', label: 'Client Management – POC', icon: Building2},
    {id: 'my-candidates', label: 'Candidates', icon: UserPlus, badge: candidates.length},
    {id: 'dice-search', label: 'Resume Search', icon: Search},
    {id: 'add-candidate', label: 'Resume Parser', icon: FileText},
    {id: 'candidate-pipeline', label: 'Candidate Pipeline', icon: GitBranch},
    {id: 'my-submissions', label: 'Submissions', icon: Send},
    {id: 'interview-management', label: 'Interview Management', icon: Video},
    {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
    {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
    {id: 'my-placements', label: 'Placements Management', icon: Building2},
    {id: 'follow-ups', label: 'Follow-ups', icon: PhoneCall, badge: dueFollowUps || undefined},
    {id: 'my-tasks', label: 'Tasks & Follow-ups', icon: CheckSquare},
    {id: 'email-messages', label: 'Email & Messages', icon: Mail},
    {id: 'my-calendar', label: 'Calendar', icon: Calendar},
    {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
    {id: 'my-performance', label: 'My Performance', icon: TrendingUp},
    {id: 'reports', label: 'Reports', icon: BarChart3},
    {id: 'training-learning', label: 'Training & Learning', icon: GraduationCap},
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
    {id: 'add-candidate', label: 'Resume Parser', icon: FileText},
    {id: 'candidate-pipeline', label: 'Candidate Pipeline', icon: GitBranch},
    {id: 'my-submissions', label: 'Submissions', icon: Send},
    {id: 'interview-management', label: 'Interview Management', icon: Video},
    {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
    {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
    {id: 'my-placements', label: 'Placements Management', icon: Building2},
    {id: 'clients', label: 'Client Management – POC', icon: Building2},
    {id: 'my-tasks', label: 'Tasks & Follow-ups', icon: CheckSquare},
    {id: 'email-messages', label: 'Email & Messages', icon: Mail},
    {id: 'my-calendar', label: 'Calendar', icon: Calendar},
    {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
    {id: 'tl-performance', label: 'Team Performance', icon: TrendingUp},
    {id: 'tl-reports', label: 'Reports', icon: BarChart3},
    {id: 'training-learning', label: 'Training & Learning', icon: GraduationCap},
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
        {id: 'follow-ups', label: 'Follow-ups', icon: Clock, badge: dueFollowUps || undefined},
        {id: 'my-tasks', label: 'Tasks & Activities', icon: CheckSquare},
        {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
        {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
        {id: 'my-placements', label: 'Placements', icon: Building2},
        {id: 'reports', label: 'Reports & Performance', icon: BarChart3},
        {id: 'training-learning', label: 'Training & Learning', icon: GraduationCap},
        {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
        {id: 'profile-settings', label: 'My Profile', icon: Settings},
      ]
    : [
        {id: 'home', label: 'Dashboard', icon: Home},
        {id: 'my-requirements', label: 'My Jobs', icon: Briefcase},
        {id: 'my-candidates', label: 'Candidates', icon: Users, badge: candidates.length},
        {id: 'dice-search', label: 'Resume Search', icon: Search},
        {id: 'add-candidate', label: 'Resume Parser', icon: FileText},
        {id: 'candidate-pipeline', label: 'Candidate Pipeline', icon: GitBranch},
        {id: 'my-submissions', label: 'Submissions', icon: Send},
        {id: 'interview-management', label: 'Interview Management', icon: Video},
        {id: 'offered-candidates', label: 'Offered Candidates', icon: UserCheck, badge: offeredCount || undefined},
        {id: 'rejected-candidates', label: 'Rejected Candidates', icon: UserX, badge: rejectedCount || undefined},
        {id: 'my-placements', label: 'Placements Management', icon: Building2},
        {id: 'follow-ups', label: 'Follow-ups', icon: PhoneCall, badge: dueFollowUps || undefined},
        {id: 'my-tasks', label: 'Tasks', icon: CheckSquare},
        {id: 'email-messages', label: 'Email & Messages', icon: Mail},
        {id: 'my-calendar', label: 'Calendar', icon: Calendar},
        {id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || undefined},
        {id: 'my-performance', label: 'My Performance', icon: TrendingUp},
        {id: 'reports', label: 'Reports', icon: BarChart3},
        {id: 'training-learning', label: 'Training & Learning', icon: GraduationCap},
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
    ...DICE_CREDIT_SUBNAV,
    ...SECURITY_SETTINGS_SUBNAV,
    ...UAM_SUBNAV,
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
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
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
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? 'text-white' : 'text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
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

  return (
    <div className="min-h-screen flex bg-[#F6F8FB]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {SidebarContent}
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
                <div className="text-[11px] text-slate-500 whitespace-nowrap max-w-[160px] truncate">
                  {currentUser.role}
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
