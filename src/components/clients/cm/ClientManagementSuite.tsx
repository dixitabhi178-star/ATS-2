import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  ClipboardList,
  FileSignature,
  FileText,
  Plus,
  Send,
  UserCheck,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import {ClientAccount} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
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
  ClientDocumentsModule,
  ClientInterviewsModule,
  ClientJobOrdersModule,
  ClientNotesModule,
  ClientOffersModule,
  ClientPlacementsModule,
  ClientReportsModule,
  ClientSubmissionsModule,
  ClientContactsModule,
} from './ClientGlobalModules';

interface ClientManagementSuiteProps {
  initialTab?: ClientMgmtTabId;
  onNavigateTab?: (tab: ClientMgmtTabId) => void;
  hideSubNav?: boolean;
}

const SUITE_TABS: {
  id: ClientMgmtTabId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'all-clients', label: 'All Clients', icon: Building2},
  {id: 'add-client', label: 'Add New Client', icon: Plus},
  {id: 'contacts', label: 'Client Contacts (POC)', icon: Users},
  {id: 'job-orders', label: 'Client Job Orders', icon: Briefcase},
  {id: 'submissions', label: 'Client Submissions', icon: Send},
  {id: 'interviews', label: 'Client Interviews', icon: Video},
  {id: 'offers', label: 'Client Offers', icon: FileSignature},
  {id: 'placements', label: 'Client Placements', icon: UserCheck},
  {id: 'activities', label: 'Client Activities', icon: Activity},
  {id: 'documents', label: 'Client Documents', icon: FileText},
  {id: 'notes', label: 'Client Notes', icon: ClipboardList},
  {id: 'reports', label: 'Client Reports', icon: BarChart3},
];

export function ClientManagementSuite({
  initialTab = 'all-clients',
  onNavigateTab,
  hideSubNav = false,
}: ClientManagementSuiteProps) {
  const {clients, requirements, currentUser, pushNotification} = useAts();
  const perms = useMemo(() => getClientPermissions(currentUser), [currentUser]);

  const [activeTab, setActiveTab] = useState<ClientMgmtTabId>(initialTab);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [profileInitialTab, setProfileInitialTab] = useState<ClientProfileTab>('overview');
  const [editingClient, setEditingClient] = useState<ClientAccount | null>(null);

  const [postSaveContactClient, setPostSaveContactClient] = useState<ClientAccount | null>(null);
  const [postSaveJobClient, setPostSaveJobClient] = useState<ClientAccount | null>(null);

  const notifiedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setActiveTab(initialTab);
    setSelectedClientId(null);
    if (initialTab !== 'add-client') {
      setEditingClient(null);
    }
  }, [initialTab]);

  // RBAC: Recruiters only see clients connected to their assigned jobs
  const visibleClients = useMemo(() => {
    if (!perms.isRecruiter) return clients;
    const myName = (currentUser?.name || '').toLowerCase();
    const myClientNames = new Set(
      requirements
        .filter((r) => {
          if (r.sendClientToRecruiter === false) return false;
          const assigned = (r.assignedRecruiter || '').toLowerCase();
          return myName && (assigned.includes(myName) || assigned === 'recruiter');
        })
        .map((r) => r.client.trim().toLowerCase())
    );
    const filtered = clients.filter((c) =>
      myClientNames.has(c.companyName.trim().toLowerCase())
    );
    return filtered;
  }, [clients, requirements, perms.isRecruiter, currentUser?.name]);

  // Automation: Contract-expiry alerts and due follow-up reminders
  useEffect(() => {
    const today = todayIso();
    const notified = notifiedKeysRef.current;

    for (const c of visibleClients) {
      if (
        c.status !== 'Inactive' &&
        c.status !== 'Blacklisted' &&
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
  }, [visibleClients, pushNotification]);

  const selectedClient = useMemo(
    () => (selectedClientId ? clients.find((c) => c.id === selectedClientId) || null : null),
    [clients, selectedClientId]
  );

  const handleTabClick = (tab: ClientMgmtTabId) => {
    if (tab === 'add-client' && !perms.canCreateClient) return;
    setActiveTab(tab);
    setSelectedClientId(null);
    if (tab !== 'add-client') setEditingClient(null);
    onNavigateTab?.(tab);
  };

  const handleViewClient = (clientId: string, tab: ClientProfileTab = 'overview') => {
    setProfileInitialTab(tab);
    setSelectedClientId(clientId);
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

  const showTopSubNav = !hideSubNav && !selectedClient && activeTab !== 'add-client';

  return (
    <div
      className={`${CM_TOKENS.page} rounded-2xl border border-[#E6E0D4] p-4 sm:p-6 space-y-5`}
    >
      {/* Suite Header */}
      {!selectedClient && activeTab !== 'add-client' && (
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 border-b border-[#E6E0D4] pb-4">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-semibold tracking-wider uppercase text-[#9A762B]">
              Client Management
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#161922] font-display">
              {SUITE_TABS.find((t) => t.id === activeTab)?.label || 'All Clients'}
            </h1>
            <p className="text-xs text-[#686051] tabular-nums">
              {visibleClients.length} client accounts · Role: {perms.roleLabel}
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

      {/* Horizontal 12-Section Navigation Bar */}
      {showTopSubNav && (
        <nav
          aria-label="Client Management Sections"
          className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#E6E0D4]"
        >
          {SUITE_TABS.map((tab) => {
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
      {selectedClient ? (
        <ClientProfileView
          client={selectedClient}
          clients={visibleClients}
          perms={perms}
          initialTab={profileInitialTab}
          onBack={() => setSelectedClientId(null)}
          onEditClient={() => {
            setEditingClient(selectedClient);
            setSelectedClientId(null);
            setActiveTab('add-client');
          }}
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
        />
      ) : activeTab === 'contacts' ? (
        <ClientContactsModule
          clients={visibleClients}
          perms={perms}
          onViewClient={(id) => handleViewClient(id, 'contacts')}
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
        <ClientInterviewsModule />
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

      {/* Post-save quick action modals ("Save & Add Contact" / "Save & Add Job") */}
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
