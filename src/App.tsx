import React from 'react';
import {AtsProvider, useAts} from './context/AtsContext';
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
  AdminClientsPage,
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
  const {currentUser, activeSection} = useAts();
  const [showLegacyJobs, setShowLegacyJobs] = React.useState(false);

  if (!currentUser) {
    return (
      <>
        <LoginRoleSelector />
        <ToastStack />
      </>
    );
  }

  const renderContent = () => {
    if (currentUser.department === 'Sales') {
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
        return <AdminJobsPage />;
      case 'adm-candidates':
        return <AdminCandidatesPage />;
      case 'adm-interviews':
        return <AdminInterviewsPage />;
      case 'adm-placements':
        return <AdminPlacementsPage />;
      case 'adm-clients':
        return <AdminClientsPage />;
      case 'adm-sales':
        return <AdminSalesPage />;
      case 'adm-leads':
        return <AdminLeadsPage />;
      case 'adm-finance':
        return <AdminFinancePage />;
      case 'adm-reports':
        return <AdminReportsPage />;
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
        return <AdminBackupPage />;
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
              onOpenLegacyList={() => setShowLegacyJobs(true)}
            />
          );
        }
        return <MyRequirementsPage />;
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
        return <MyTeamWorkspace />;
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
