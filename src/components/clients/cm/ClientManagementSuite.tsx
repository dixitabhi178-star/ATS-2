import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  ClipboardList,
  FileSignature,
  FileText,
  History,
  Plus,
  Send,
  ShieldAlert,
  UserCheck,
  Users,
  Video,
} from 'lucide-react';
import {ClientAccount} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {
  filterAuthorizedClients,
  resolveClientRoleTier,
} from '../../../utils/clientAccessControl';
import {
  ClientMgmtTabId,
  CM_TOKENS,
  getClientPermissions,
  isContractExpiringSoon,
  todayIso,
} from './cmTheme';
import {AllClientsView} from './AllClientsView';
import {AddClientFormView} from './AddClientFormView';
import {ClientProfileTab, ClientProfileView} from './ClientProfileView';
import {ClientContactModal} from './ClientContactModal';
import {ClientJobOrderModal} from './ClientJobOrderModal';
import {
  ClientActivitiesModule,
  ClientContactsModule,
  ClientDocumentsModule,
  ClientFollowUpsModule,
  ClientInterviewsModule,
  ClientJobOrdersModule,
  ClientNotesModule,
  ClientOffersModule,
  ClientOwnershipHistoryModule,
  ClientPlacementsModule,
  ClientReportsModule,
  ClientSubmissionsModule,
} from './ClientGlobalModules';

interface ClientManagementSuiteProps {
  initialTab?: ClientMgmtTabId;
  onNavigateTab?: (tab: ClientMgmtTabId) => void;
  hideSubNav?: boolean;
}

type SuiteTabDef = {
  id: ClientMgmtTabId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
};

const SUITE_TABS: SuiteTabDef[] = [
  {id: 'all-clients', label: 'All Clients', icon: Building2},
  {id: 'add-client', label: 'Add New Client', icon: Plus},
  {id: 'contacts', label: 'Client Contacts / POC', icon: Users},
  {id: 'follow-ups', label: 'Client Follow-ups', icon: CalendarClock},
  {id: 'job-orders', label: 'Client Job Orders', icon: Briefcase},
  {id: 'submissions', label: 'Client Submissions', icon: Send},
  {id: 'interviews', label: 'Client Interviews', icon: Video},
  {id: 'offers', label: 'Client Offers', icon: FileSignature},
  {id: 'placements', label: 'Client Placements', icon: UserCheck},
  {id: 'activities', label: 'Client Activities', icon: Activity},
  {id: 'history', label: 'Client History', icon: History},
  {id: 'documents', label: 'Client Documents', icon: FileText},
  {id: 'notes', label: 'Client Notes', icon: ClipboardList},
  {id: 'reports', label: 'Client Reports', icon: BarChart3},
];

const SALES_EXEC_TABS: SuiteTabDef[] = [
  {id: 'all-clients', label: 'My Clients', icon: Building2},
  {id: 'add-client', label: 'Add New Client', icon: Plus},
  {id: 'contacts', label: 'Client Contacts / POC', icon: Users},
  {id: 'follow-ups', label: 'Client Follow-ups', icon: CalendarClock},
  {id: 'activities', label: 'Client Activities', icon: Activity},
  {id: 'history', label: 'Client History', icon: History},
];

export function ClientManagementSuite({
  initialTab = 'all-clients',
  onNavigateTab,
  hideSubNav = false,
}: ClientManagementSuiteProps) {
  const {
    clients,
    managedUsers,
    currentUser,
    pushNotification,
    logClientSecurityEvent,
  } = useAts();
  const perms = useMemo(() => getClientPermissions(currentUser), [currentUser]);
  const roleTier = useMemo(() => resolveClientRoleTier(currentUser), [currentUser]);
  const visibleTabs = roleTier === 'sales-exec' ? SALES_EXEC_TABS : SUITE_TABS;

  const [activeTab, setActiveTab] = useState<ClientMgmtTabId>(initialTab);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<ClientProfileTab>('overview');
  const [editingClient, setEditingClient] = useState<ClientAccount | null>(null);

  const [postSaveContactClient, setPostSaveContactClient] = useState<ClientAccount | null>(null);
  const [postSaveJobClient, setPostSaveJobClient] = useState<ClientAccount | null>(null);

  const notifiedKeysRef = useRef<Set<string>>(new Set());
  const deniedLoggedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setActiveTab(initialTab);
    setSelectedClientId(null);
    if (initialTab !== 'add-client') {
      setEditingClient(null);
    }
  }, [initialTab]);

  // Strict RBAC record-level filtering across all roles
  const visibleClients = useMemo(
    () => filterAuthorizedClients(clients, currentUser, managedUsers),
    [clients, currentUser, managedUsers]
  );

  // Automation: Contract-expiry alerts and due follow-up reminders (only for authorized clients)
  useEffect(() => {
    if (roleTier === 'recruitment') return;
    const today = todayIso();
    const notified = notifiedKeysRef.current;

    for (const c of visibleClients) {
      if (
        c.status !== 'Inactive' &&
        c.status !== 'Blacklisted' &&
        c.status !== 'Draft' &&
        isContractExpiringSoon(c.contractEndDate, 30)
      ) {
        const key = `contract-${c.id}-${c.contractEndDate}`;
        if (!notified.has(key)) {
          notified.add(key);
          pushNotification(
            'Client Contract Expiring',
            `${c.companyName} (${c.clientCode}) contract ends on ${c.contractEndDate}. Assigned: ${c.assignedSalesExecutive || c.owner || 'Sales'}.`,
            'sales',
            'cm-all-clients'
          );
        }
      }

      for (const act of c.clientActivities || []) {
        if (act.nextFollowUpDate && act.nextFollowUpDate <= today && act.reminder !== false) {
          const key = `followup-${c.id}-${act.id}-${act.nextFollowUpDate}`;
          if (!notified.has(key)) {
            notified.add(key);
            pushNotification(
              'Client Follow-up Due',
              `${c.companyName}: ${act.description || act.activityType} (due ${act.nextFollowUpDate}).`,
              'sales',
              'cm-activities'
            );
          }
        }
      }
    }
  }, [visibleClients, pushNotification, roleTier]);

  // Strictly resolve selectedClient ONLY from authorized visibleClients
  const selectedClient = useMemo(
    () =>
      selectedClientId
        ? visibleClients.find((c) => c.id === selectedClientId) || null
        : null,
    [visibleClients, selectedClientId]
  );

  const isDirectAccessDenied = Boolean(selectedClientId && !selectedClient);

  useEffect(() => {
    if (!isDirectAccessDenied || !selectedClientId) return;
    const logKey = `${currentUser?.id || 'anon'}-${selectedClientId}`;
    if (!deniedLoggedRef.current.has(logKey)) {
      deniedLoggedRef.current.add(logKey);
      logClientSecurityEvent(
        'Access Denied',
        `Blocked unauthorized client profile access (${selectedClientId}) for ${currentUser?.name || 'Unknown'}.`
      );
    }
  }, [isDirectAccessDenied, selectedClientId, currentUser?.id, currentUser?.name, logClientSecurityEvent]);

  const handleTabClick = (tab: ClientMgmtTabId) => {
    if (tab === 'add-client' && !perms.canCreateClient) return;
    setActiveTab(tab);
    setSelectedClientId(null);
    if (tab !== 'add-client') setEditingClient(null);
    onNavigateTab?.(tab);
  };

  const handleViewClient = (clientId: string, tab: ClientProfileTab = 'overview') => {
    const allowed = visibleClients.some((c) => c.id === clientId);
    if (!allowed) {
      logClientSecurityEvent(
        'Access Denied',
        `Blocked unauthorized view attempt on client ID ${clientId}.`
      );
      setSelectedClientId(clientId);
      return;
    }
    setProfileInitialTab(tab);
    setSelectedClientId(clientId);
  };

  const handleEditClient = (client: ClientAccount) => {
    const allowed = visibleClients.some((c) => c.id === client.id);
    if (!allowed) {
      logClientSecurityEvent(
        'Access Denied',
        `Blocked unauthorized edit attempt on client ${client.clientCode || client.id}.`
      );
      return;
    }
    setEditingClient(client);
    setSelectedClientId(null);
    setActiveTab('add-client');
  };

  const handleClientSaved = (
    client: ClientAccount,
    nextAction: 'profile' | 'add-contact' | 'add-job'
  ) => {
    setEditingClient(null);
    setSelectedClientId(client.id);
    setActiveTab('all-clients');
    if (nextAction === 'add-contact') {
      setProfileInitialTab('contacts');
      setPostSaveContactClient(client);
    } else if (nextAction === 'add-job') {
      setProfileInitialTab('jobs');
      setPostSaveJobClient(client);
    } else {
      setProfileInitialTab('overview');
    }
  };

  const expiringCount = useMemo(
    () =>
      visibleClients.filter(
        (c) =>
          c.status !== 'Inactive' &&
          c.status !== 'Blacklisted' &&
          c.status !== 'Draft' &&
          isContractExpiringSoon(c.contractEndDate, 30)
      ).length,
    [visibleClients]
  );

  const dueFollowUpsCount = useMemo(() => {
    const today = todayIso();
    let count = 0;
    for (const c of visibleClients) {
      for (const act of c.clientActivities || []) {
        if (act.nextFollowUpDate && act.nextFollowUpDate <= today && act.reminder !== false) {
          count += 1;
        }
      }
    }
    return count;
  }, [visibleClients]);

  // Recruitment Team has NO access to Client Management by default
  if (roleTier === 'recruitment') {
    return (
      <div className={`${CM_TOKENS.page} rounded-2xl border border-[#E6E0D4] p-6 sm:p-10`}>
        <div className={`${CM_TOKENS.card} max-w-lg mx-auto p-8 text-center space-y-3`}>
          <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#161922]">Access Restricted</h2>
          <p className="text-xs text-[#686051] leading-relaxed">
            Client Management is restricted to Sales and Admin teams. Recruitment accounts ({perms.roleLabel}) do not have access to client records, contacts, or ownership details by default.
          </p>
        </div>
      </div>
    );
  }

  const showTopSubNav =
    !hideSubNav && !selectedClient && !isDirectAccessDenied && activeTab !== 'add-client';

  const headerTitle =
    roleTier === 'sales-exec' && activeTab === 'all-clients'
      ? 'My Clients'
      : visibleTabs.find((t) => t.id === activeTab)?.label ||
        SUITE_TABS.find((t) => t.id === activeTab)?.label ||
        'All Clients';

  return (
    <div
      className={`${CM_TOKENS.page} rounded-2xl border border-[#E6E0D4] p-4 sm:p-6 space-y-5`}
    >
      {/* Suite Header */}
      {!selectedClient && !isDirectAccessDenied && activeTab !== 'add-client' && (
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[#E6E0D4] pb-4">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-semibold tracking-wider uppercase text-[#9A762B]">
              Client Management ·{' '}
              {roleTier === 'admin'
                ? 'Company-wide Access'
                : roleTier === 'sales-manager'
                ? 'Managed Team Clients'
                : roleTier === 'sales-team-lead'
                ? 'Assigned Team Clients'
                : 'Private Account Access'}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#161922] font-display">
              {headerTitle}
            </h1>
            <p className="text-xs text-[#686051] tabular-nums">
              {visibleClients.length} authorized client account{visibleClients.length === 1 ? '' : 's'} · Role: {perms.roleLabel}
              {expiringCount > 0 ? ` · ${expiringCount} expiring within 30d` : ''}
              {dueFollowUpsCount > 0 ? ` · ${dueFollowUpsCount} follow-ups due` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {perms.canCreateClient && (
              <button
                type="button"
                onClick={() => {
                  setEditingClient(null);
                  setActiveTab('add-client');
                  onNavigateTab?.('add-client');
                }}
                className={CM_TOKENS.btnPrimary}
              >
                <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Add New Client
              </button>
            )}
          </div>
        </div>
      )}

      {/* Role-Aware Navigation Bar */}
      {showTopSubNav && (
        <nav
          aria-label="Client Management Sections"
          className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#E6E0D4]"
        >
          {visibleTabs.map((tab) => {
            if (tab.id === 'add-client' && !perms.canCreateClient) return null;
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabClick(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#C4A052] text-[#161922] bg-[#FFFFFF]'
                    : 'border-transparent text-[#686051] hover:text-[#161922] hover:bg-[#F2EDE3]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'text-[#B58E3E]' : 'text-[#8A8273]'
                  }`}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Active View */}
      {isDirectAccessDenied ? (
        <div className={`${CM_TOKENS.card} max-w-lg mx-auto p-8 text-center space-y-3`}>
          <div className="w-12 h-12 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#161922]">Access Denied</h2>
          <p className="text-xs text-[#686051]">
            You do not have permission to view this client account. This record belongs to another owner or team.
          </p>
          <button
            type="button"
            onClick={() => setSelectedClientId(null)}
            className={CM_TOKENS.btnPrimary}
          >
            Return to My Clients
          </button>
        </div>
      ) : selectedClient ? (
        <ClientProfileView
          client={selectedClient}
          clients={visibleClients}
          perms={perms}
          initialTab={profileInitialTab}
          onBack={() => setSelectedClientId(null)}
          onEditClient={() => handleEditClient(selectedClient)}
          onDeleted={() => {
            setSelectedClientId(null);
            setActiveTab('all-clients');
          }}
        />
      ) : activeTab === 'add-client' ? (
        perms.canCreateClient || (editingClient && perms.canEditClient) ? (
          <AddClientFormView
            editingClient={editingClient}
            onCancel={() => {
              const target = editingClient;
              setEditingClient(null);
              if (target) {
                setSelectedClientId(target.id);
              } else {
                handleTabClick('all-clients');
              }
            }}
            onSaved={handleClientSaved}
          />
        ) : (
          <div className={`${CM_TOKENS.card} p-8 text-center text-xs text-[#686051]`}>
            Your role ({perms.roleLabel}) has read-only access to client accounts.
          </div>
        )
      ) : activeTab === 'all-clients' ? (
        <AllClientsView
          clients={visibleClients}
          perms={perms}
          onAddClient={() => handleTabClick('add-client')}
          onViewClient={(id) => handleViewClient(id, 'overview')}
          onEditClient={handleEditClient}
        />
      ) : activeTab === 'contacts' ? (
        <ClientContactsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'contacts')}
        />
      ) : activeTab === 'follow-ups' ? (
        <ClientFollowUpsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'activities')}
        />
      ) : activeTab === 'job-orders' ? (
        <ClientJobOrdersModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'jobs')}
        />
      ) : activeTab === 'submissions' ? (
        <ClientSubmissionsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'submissions')}
        />
      ) : activeTab === 'interviews' ? (
        <ClientInterviewsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'interviews')}
        />
      ) : activeTab === 'offers' ? (
        <ClientOffersModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'offers')}
        />
      ) : activeTab === 'placements' ? (
        <ClientPlacementsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'placements')}
        />
      ) : activeTab === 'activities' ? (
        <ClientActivitiesModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'activities')}
        />
      ) : activeTab === 'history' ? (
        <ClientOwnershipHistoryModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'communication')}
        />
      ) : activeTab === 'documents' ? (
        <ClientDocumentsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'documents')}
        />
      ) : activeTab === 'notes' ? (
        <ClientNotesModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'notes')}
        />
      ) : (
        <ClientReportsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'overview')}
        />
      )}

      {/* Post-save quick action modals */}
      <ClientContactModal
        open={Boolean(postSaveContactClient)}
        onClose={() => setPostSaveContactClient(null)}
        client={postSaveContactClient}
        clients={visibleClients}
      />
      <ClientJobOrderModal
        open={Boolean(postSaveJobClient)}
        onClose={() => setPostSaveJobClient(null)}
        client={postSaveJobClient}
        clients={visibleClients}
      />
    </div>
  );
}
