import React from 'react';
import {ShieldAlert} from 'lucide-react';
import {AtsProvider, useAts} from './context/AtsContext';
import {isSectionAllowedForDepartment} from './utils/accessScope';
import {LoginRoleSelector} from './components/auth/LoginRoleSelector';
import {AppShell} from './components/layout/AppShell';
import {RoleDashboardView} from './components/dashboards/RoleDashboardView';
import {CandidateProfileModal} from './components/recruitment/CandidateProfileModal';
import {
  DownloadHistoryPage,
  JobBoardSearchPage,
  ResumeSearchHubPage,
  SearchHistoryPage,
  ShortlistedPage,
} from './components/recruitment/JobBoardSearchPage';
import {
  CandidatePipelinePage,
  MyCandidatesPage,
  MyRequirementsPage,
  ResumeParserPage,
  SubmissionsPage,
} from './components/recruitment/RecruitmentCorePages';
import {MyJobsAssignmentHub} from './components/recruitment/MyJobsAssignmentHub';
import {RecruiterMyJobsPage} from './components/recruitment/RecruiterMyJobsPage';
import {
  CalendarPage,
  EmailMessagesPage,
  FollowUpsPage,
  InterviewManagementPage,
  MyPerformancePage,
  NotificationsPage,
  OfferedCandidatesPage,
  PlacementsPage,
  ProfileSettingsPage,
  RejectedCandidatesPage,
  ReportsPage,
  TasksPage,
  TrainingLearningPage,
} from './components/recruitment/RecruitmentLifecyclePages';
import {SalesWorkspace} from './components/sales/SalesWorkspace';
import {
  CompanyManagementPage,
  SuperAdminOverviewPage,
  UserManagementPage,
} from './components/superadmin/SuperAdminCore';
import {
  GlobalReportsPage,
  RolePermissionPage,
  SystemSettingsPage,
} from './components/superadmin/SuperAdminAdminModules';
import {
  AdminDepartmentsPage,
  AdminDesignationsPage,
  AdminEmployeesPage,
  AdminOverviewPage,
  AdminRecruitmentPage,
} from './components/admin/AdminCore';
import {
  AdminCandidatesPage,
  AdminFinancePage,
  AdminInterviewsPage,
  AdminJobsPage,
  AdminLeadsPage,
  AdminPlacementsPage,
  AdminReportsPage,
  AdminSalesPage,
} from './components/admin/AdminOperations';
import {
  AdminApprovalsPage,
  AdminAuditLogsPage,
  AdminBackupPage,
  AdminNotificationsPage,
  AdminSessionsPage,
  AdminSystemConfigPage,
} from './components/admin/AdminSecuritySuite';
import {SecuritySettingsSuitePage} from './components/admin/SecuritySuiteHub';
import {UserAccessManagementPage} from './components/admin/UserAccessHub';
import {DiceCreditManagementPage} from './components/admin/DiceCreditManagement';
import {ClientPocWorkspace} from './components/clients/ClientPocWorkspace';
import {ClientManagementSuite} from './components/clients/cm/ClientManagementSuite';
import {ClientMgmtTabId} from './components/clients/cm/cmTheme';
import {RecManagerDashboard} from './components/recmanager/RecManagerDashboard';
import {MyTeamWorkspace} from './components/recmanager/MyTeamWorkspace';
import {
  JobBoardSourcesPage,
  RecManagerSecurityPage,
  SavedAndHistoryPage,
} from './components/recmanager/RecManagerExtras';
import {TeamLeadDashboard} from './components/teamlead/TeamLeadDashboard';
import {TeamLeadTeamPage} from './components/teamlead/TeamLeadTeamPage';
import {
  TeamLeadPerformancePage,
  TeamLeadReportsPage,
  TeamLeadSettingsPage,
} from './components/teamlead/TeamLeadModules';
import {RecruiterDashboard} from './components/recruiter/RecruiterDashboard';
import {ToastStack} from './components/shared/UIPrimitives';
import {SalesSectionId} from './types/ats';

function WorkspaceRouter() {
  const {currentUser, activeSection, setActiveSection, accessProfile} = useAts();
  const [showLegacyJobs, setShowLegacyJobs] = React.useState(false);

  if (!currentUser) {
    return (
      <>
        <LoginRoleSelector />
        <ToastStack />
      </>
    );
  }

  const getHomeSection = () => {
    if (accessProfile.isAdmin) {
      return currentUser.id === 'super-admin' ? 'sa-overview' : 'adm-overview';
    }
    if (accessProfile.department === 'Sales') return 'sales-overview';
    return 'home';
  };

  const renderContent = () => {
    if (!isSectionAllowedForDepartment(activeSection, accessProfile)) {
      return (
        <div className="bg-white border border-rose-200 rounded-2xl p-8 max-w-xl mx-auto mt-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">Access Restricted</h2>
            <p className="text-xs text-slate-500">
              Your department ({accessProfile.department}) and role ({accessProfile.userRole}) do not have permission to view this section.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection(getHomeSection())}
            className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            Return to Dashboard
          </button>
        </div>
      );
    }

    if (accessProfile.department === 'Sales') {
      return <SalesWorkspace section={activeSection as SalesSectionId} />;
    }

    switch (activeSection) {
      case 'sa-overview':
        return <SuperAdminOverviewPage />;
      case 'sa-companies':
        return <CompanyManagementPage />;
      case 'sa-users':
        return <UserManagementPage />;
      case 'sa-roles':
        return <RolePermissionPage />;
      case 'sa-reports':
        return <GlobalReportsPage />;
      case 'sa-settings':
        return <SystemSettingsPage />;
      case 'adm-overview':
        return <AdminOverviewPage />;
      case 'adm-employees':
        return <AdminEmployeesPage />;
      case 'adm-departments':
        return <AdminDepartmentsPage />;
      case 'adm-designations':
        return <AdminDesignationsPage />;
      case 'adm-roles':
        return <RolePermissionPage />;
      case 'adm-recruitment':
        return <AdminRecruitmentPage />;
      case 'adm-jobs':
      case 'adm-jobs-overview':
        return <AdminJobsPage initialTab="overview" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-all':
        return <AdminJobsPage initialTab="all-jobs" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-sales-tracking':
        return <AdminJobsPage initialTab="sales-tracking" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-approvals':
        return <AdminJobsPage initialTab="approvals" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-assignments':
        return <AdminJobsPage initialTab="assignments" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-statuses':
        return <AdminJobsPage initialTab="statuses" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-performance':
        return <AdminJobsPage initialTab="performance" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-notifications':
        return <AdminJobsPage initialTab="notifications" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-jobs-schema-api':
        return <AdminJobsPage initialTab="schema-api" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-candidates':
        return <AdminCandidatesPage />;
      case 'adm-interviews':
      case 'adm-interviews-overview':
        return <AdminInterviewsPage initialTab="overview" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-interviews-candidates':
        return <AdminInterviewsPage initialTab="candidates" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-interviews-rounds':
        return <AdminInterviewsPage initialTab="rounds" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-interviews-next-round':
        return <AdminInterviewsPage initialTab="next-round" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-interviews-calendar':
        return <AdminInterviewsPage initialTab="calendar" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-interviews-reports':
        return <AdminInterviewsPage initialTab="reports" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-interviews-reminders':
        return <AdminInterviewsPage initialTab="reminders" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-interviews-activity':
        return <AdminInterviewsPage initialTab="activity" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements':
      case 'adm-placements-overview':
        return <AdminPlacementsPage initialTab="overview" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-selected':
        return <AdminPlacementsPage initialTab="selected" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-all':
        return <AdminPlacementsPage initialTab="all" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-offers':
        return <AdminPlacementsPage initialTab="offers" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-joining':
        return <AdminPlacementsPage initialTab="joining" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-revenue':
        return <AdminPlacementsPage initialTab="revenue" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-replacements':
        return <AdminPlacementsPage initialTab="replacements" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-documents':
        return <AdminPlacementsPage initialTab="documents" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-reports':
        return <AdminPlacementsPage initialTab="reports" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-alerts':
        return <AdminPlacementsPage initialTab="alerts" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-placements-schema-api':
        return <AdminPlacementsPage initialTab="schema-api" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-clients':
      case 'cm-all-clients':
      case 'cm-add-client':
      case 'cm-contacts':
      case 'cm-follow-ups':
      case 'cm-job-orders':
      case 'cm-submissions':
      case 'cm-interviews':
      case 'cm-offers':
      case 'cm-placements':
      case 'cm-activities':
      case 'cm-history':
      case 'cm-documents':
      case 'cm-notes':
      case 'cm-reports': {
        const cmTab = (
          activeSection === 'adm-clients'
            ? 'all-clients'
            : activeSection.replace('cm-', '')
        ) as ClientMgmtTabId;
        return (
          <ClientManagementSuite
            initialTab={cmTab}
            onNavigateTab={(t) => setActiveSection(`cm-${t}` as SalesSectionId)}
          />
        );
      }
      case 'adm-sales':
        return <AdminSalesPage />;
      case 'adm-leads':
        return <AdminLeadsPage />;
      case 'adm-finance':
        return <AdminFinancePage />;
      case 'adm-reports':
      case 'adm-reports-employee':
        return <AdminReportsPage initialTab="Employee Performance" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-reports-recruiter':
        return <AdminReportsPage initialTab="Recruiter Performance" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-reports-team':
        return <AdminReportsPage initialTab="Team Performance" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-reports-recruitment':
        return <AdminReportsPage initialTab="Recruitment Reports" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-reports-sales':
        return <AdminReportsPage initialTab="Sales Reports" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-reports-client':
        return <AdminReportsPage initialTab="Client Reports" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-reports-placement':
        return <AdminReportsPage initialTab="Placement Reports" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-approvals':
        return <AdminApprovalsPage />;
      case 'adm-security':
      case 'adm-sec-dashboard':
        return <SecuritySettingsSuitePage initialTab="dashboard" />;
      case 'adm-sec-user-access':
        return <SecuritySettingsSuitePage initialTab="user-access" />;
      case 'adm-sec-roles':
        return <SecuritySettingsSuitePage initialTab="roles" />;
      case 'adm-sec-auth':
        return <SecuritySettingsSuitePage initialTab="auth" />;
      case 'adm-sec-password':
        return <SecuritySettingsSuitePage initialTab="password" />;
      case 'adm-sec-mfa':
        return <SecuritySettingsSuitePage initialTab="mfa" />;
      case 'adm-sec-ip':
        return <SecuritySettingsSuitePage initialTab="ip" />;
      case 'adm-sec-devices':
        return <SecuritySettingsSuitePage initialTab="devices" />;
      case 'adm-sec-sessions':
        return <SecuritySettingsSuitePage initialTab="sessions" />;
      case 'adm-sec-login-history':
        return <SecuritySettingsSuitePage initialTab="login-history" />;
      case 'adm-sec-failed-logins':
        return <SecuritySettingsSuitePage initialTab="failed-logins" />;
      case 'adm-sec-lockout':
        return <SecuritySettingsSuitePage initialTab="lockout" />;
      case 'adm-sec-data-access':
        return <SecuritySettingsSuitePage initialTab="data-access" />;
      case 'adm-sec-exports':
        return <SecuritySettingsSuitePage initialTab="exports" />;
      case 'adm-sec-api':
        return <SecuritySettingsSuitePage initialTab="api" />;
      case 'adm-sec-alerts':
        return <SecuritySettingsSuitePage initialTab="alerts" />;
      case 'adm-sec-audit':
        return <SecuritySettingsSuitePage initialTab="audit" />;
      case 'adm-sec-backup':
        return <SecuritySettingsSuitePage initialTab="backup" />;
      case 'adm-sec-config':
        return <SecuritySettingsSuitePage initialTab="config" />;
      case 'adm-user-access':
      case 'adm-uam-dashboard':
        return <UserAccessManagementPage initialTab="dashboard" />;
      case 'adm-uam-users':
        return <UserAccessManagementPage initialTab="users" />;
      case 'adm-uam-add-user':
        return <UserAccessManagementPage initialTab="add-user" />;
      case 'adm-uam-assign-role':
        return <UserAccessManagementPage initialTab="assign-role" />;
      case 'adm-uam-dept-access':
        return <UserAccessManagementPage initialTab="dept-access" />;
      case 'adm-uam-module-perms':
        return <UserAccessManagementPage initialTab="module-perms" />;
      case 'adm-uam-page-perms':
        return <UserAccessManagementPage initialTab="page-perms" />;
      case 'adm-uam-login-access':
        return <UserAccessManagementPage initialTab="login-access" />;
      case 'adm-uam-ip':
        return <UserAccessManagementPage initialTab="ip" />;
      case 'adm-uam-devices':
        return <UserAccessManagementPage initialTab="devices" />;
      case 'adm-uam-sessions':
        return <UserAccessManagementPage initialTab="sessions" />;
      case 'adm-uam-requests':
        return <UserAccessManagementPage initialTab="requests" />;
      case 'adm-uam-approvals':
        return <UserAccessManagementPage initialTab="approvals" />;
      case 'adm-uam-suspended':
        return <UserAccessManagementPage initialTab="suspended" />;
      case 'adm-uam-inactive':
        return <UserAccessManagementPage initialTab="inactive" />;
      case 'adm-uam-history':
        return <UserAccessManagementPage initialTab="history" />;
      case 'adm-uam-reports':
        return <UserAccessManagementPage initialTab="reports" />;
      case 'adm-audit-logs':
        return <AdminAuditLogsPage />;
      case 'adm-sessions':
        return <AdminSessionsPage />;
      case 'adm-notifications':
        return <AdminNotificationsPage />;
      case 'adm-config':
        return <AdminSystemConfigPage />;
      case 'adm-backup':
      case 'adm-backup-overview':
        return <AdminBackupPage initialTab="overview" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-manage':
        return <AdminBackupPage initialTab="backups" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-schedules':
        return <AdminBackupPage initialTab="schedules" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-database':
        return <AdminBackupPage initialTab="database" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-files':
        return <AdminBackupPage initialTab="files" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-storage-history':
        return <AdminBackupPage initialTab="storage-history" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-verification':
        return <AdminBackupPage initialTab="verification" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-recovery':
        return <AdminBackupPage initialTab="recovery" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-pitr':
        return <AdminBackupPage initialTab="pitr" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-dr':
        return <AdminBackupPage initialTab="disaster-recovery" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-notifications':
        return <AdminBackupPage initialTab="notifications" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-security':
        return <AdminBackupPage initialTab="security" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-retention':
        return <AdminBackupPage initialTab="retention" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-audit':
        return <AdminBackupPage initialTab="audit" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-permissions':
        return <AdminBackupPage initialTab="permissions" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-backup-architecture':
        return <AdminBackupPage initialTab="architecture" hideTabBar={currentUser.id === 'admin'} />;
      case 'adm-dice-credits':
        return <DiceCreditManagementPage initialTab="overview" />;
      case 'adm-dice-assign':
        return <DiceCreditManagementPage initialTab="assign" />;
      case 'adm-dice-details':
        return <DiceCreditManagementPage initialTab="details" />;
      case 'adm-dice-usage':
        return <DiceCreditManagementPage initialTab="usage" />;
      case 'adm-dice-transactions':
        return <DiceCreditManagementPage initialTab="transactions" />;
      case 'adm-dice-settings':
        return <DiceCreditManagementPage initialTab="settings" />;
      case 'home':
        return currentUser.id === 'super-admin' ? (
          <SuperAdminOverviewPage />
        ) : currentUser.id === 'admin' ? (
          <AdminOverviewPage />
        ) : currentUser.id === 'rec-manager' ? (
          <RecManagerDashboard />
        ) : currentUser.id === 'team-lead' ? (
          <TeamLeadDashboard />
        ) : currentUser.id === 'recruiter' ? (
          <RecruiterDashboard />
        ) : (
          <RoleDashboardView user={currentUser} />
        );
      case 'my-requirements':
      case 'tl-jobs-team':
      case 'tl-jobs-assigned':
      case 'tl-jobs-unassigned':
      case 'tl-jobs-assign-rec':
      case 'tl-jobs-reassign':
      case 'tl-jobs-workload':
      case 'tl-jobs-progress':
      case 'tl-jobs-history':
      case 'rm-jobs-all':
      case 'rm-jobs-assigned':
      case 'rm-jobs-unassigned':
      case 'rm-jobs-assign-tl':
      case 'rm-jobs-assign-rec':
      case 'rm-jobs-reassign':
      case 'rm-jobs-history':
      case 'rm-jobs-progress': {
        const tlJobTabMap: Record<string, string> = {
          'my-requirements': 'team-jobs',
          'tl-jobs-team': 'team-jobs',
          'tl-jobs-assigned': 'assigned',
          'tl-jobs-unassigned': 'unassigned',
          'tl-jobs-assign-rec': 'assign-rec',
          'tl-jobs-reassign': 'reassign',
          'tl-jobs-workload': 'workload',
          'tl-jobs-progress': 'progress',
          'tl-jobs-history': 'history',
        };
        const rmJobTabMap: Record<string, string> = {
          'my-requirements': 'all',
          'rm-jobs-all': 'all',
          'rm-jobs-assigned': 'assigned',
          'rm-jobs-unassigned': 'unassigned',
          'rm-jobs-assign-tl': 'assign-tl',
          'rm-jobs-assign-rec': 'assign-rec',
          'rm-jobs-reassign': 'reassign',
          'rm-jobs-history': 'history',
          'rm-jobs-progress': 'progress',
        };
        if (showLegacyJobs) {
          return (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowLegacyJobs(false)}
                  className="px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Back to Job Assignment Workflow
                </button>
              </div>
              <MyRequirementsPage />
            </div>
          );
        }
        if (currentUser.id === 'recruiter') {
          return <RecruiterMyJobsPage />;
        }
        if (currentUser.id === 'team-lead') {
          return (
            <MyJobsAssignmentHub
              mode="team-lead"
              initialTab={tlJobTabMap[activeSection] || 'team-jobs'}
              hideTabBar={true}
              onOpenLegacyList={() => setShowLegacyJobs(true)}
            />
          );
        }
        if (
          currentUser.id === 'rec-manager' ||
          currentUser.id === 'admin' ||
          currentUser.id === 'super-admin'
        ) {
          return (
            <MyJobsAssignmentHub
              mode="manager"
              initialTab={currentUser.id === 'rec-manager' ? rmJobTabMap[activeSection] || 'all' : undefined}
              hideTabBar={currentUser.id === 'rec-manager'}
              onOpenLegacyList={() => setShowLegacyJobs(true)}
            />
          );
        }
        return <MyRequirementsPage />;
      }
      case 'my-candidates':
        return <MyCandidatesPage />;
      case 'dice-search':
        return <ResumeSearchHubPage />;
      case 'indeed-search':
        return <JobBoardSearchPage boardKey="indeed" />;
      case 'linkedin-search':
        return <JobBoardSearchPage boardKey="linkedin" />;
      case 'ziprecruiter-search':
        return <JobBoardSearchPage boardKey="ziprecruiter" />;
      case 'monster-search':
        return <JobBoardSearchPage boardKey="monster" />;
      case 'careerbuilder-search':
        return <JobBoardSearchPage boardKey="careerbuilder" />;
      case 'add-candidate':
        return <ResumeParserPage />;
      case 'candidate-pipeline':
        return <CandidatePipelinePage />;
      case 'my-submissions':
        return <SubmissionsPage />;
      case 'interview-management':
        return <InterviewManagementPage />;
      case 'offered-candidates':
        return <OfferedCandidatesPage />;
      case 'rejected-candidates':
        return <RejectedCandidatesPage />;
      case 'my-placements':
        return <PlacementsPage />;
      case 'follow-ups':
        return <FollowUpsPage />;
      case 'my-tasks':
        return <TasksPage />;
      case 'email-messages':
        return <EmailMessagesPage />;
      case 'my-calendar':
        return <CalendarPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'my-performance':
        return <MyPerformancePage />;
      case 'reports':
        return <ReportsPage />;
      case 'training-learning':
        return <TrainingLearningPage />;
      case 'clients':
        return <ClientPocWorkspace />;
      case 'rm-team':
      case 'rm-team-overview':
      case 'rm-team-hierarchy':
      case 'rm-team-members':
      case 'rm-team-jobs':
      case 'rm-team-candidates':
      case 'rm-team-tasks':
      case 'rm-team-performance':
      case 'rm-team-attendance':
      case 'rm-team-communication': {
        const rmTeamTabMap: Record<
          string,
          | 'overview'
          | 'hierarchy'
          | 'members'
          | 'jobs'
          | 'candidates'
          | 'tasks'
          | 'performance'
          | 'attendance'
          | 'communication'
        > = {
          'rm-team': 'overview',
          'rm-team-overview': 'overview',
          'rm-team-hierarchy': 'hierarchy',
          'rm-team-members': 'members',
          'rm-team-jobs': 'jobs',
          'rm-team-candidates': 'candidates',
          'rm-team-tasks': 'tasks',
          'rm-team-performance': 'performance',
          'rm-team-attendance': 'attendance',
          'rm-team-communication': 'communication',
        };
        return (
          <MyTeamWorkspace
            initialTab={rmTeamTabMap[activeSection] || 'overview'}
            hideTabBar={true}
          />
        );
      }
      case 'rm-job-boards':
        return <JobBoardSourcesPage />;
      case 'rm-saved-history':
        return <SavedAndHistoryPage />;
      case 'rm-security':
        return <RecManagerSecurityPage />;
      case 'tl-team':
        return <TeamLeadTeamPage />;
      case 'tl-performance':
        return <TeamLeadPerformancePage />;
      case 'tl-reports':
        return <TeamLeadReportsPage />;
      case 'tl-settings':
        return <TeamLeadSettingsPage />;
      case 'profile-settings':
        return <ProfileSettingsPage />;
      case 'shortlisted':
        return <ShortlistedPage />;
      case 'download-history':
        return <DownloadHistoryPage />;
      case 'search-history':
        return <SearchHistoryPage />;
      default:
        return <RoleDashboardView user={currentUser} />;
    }
  };

  return (
    <AppShell>
      {renderContent()}
      <CandidateProfileModal />
      <ToastStack />
    </AppShell>
  );
}

export default function App() {
  return (
    <AtsProvider>
      <WorkspaceRouter />
    </AtsProvider>
  );
}
