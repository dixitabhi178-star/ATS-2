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
  AdminSecuritySettingsPage,
  AdminSessionsPage,
  AdminSystemConfigPage,
  AdminUserAccessPage,
} from './components/admin/AdminSecuritySuite';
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
        return <AdminSecuritySettingsPage />;
      case 'adm-user-access':
        return <AdminUserAccessPage />;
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
