import React, {useState} from 'react';
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  FileSignature,
  FileText,
  FolderOpen,
  History,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Settings,
  Star,
  UserPlus,
  Users,
} from 'lucide-react';
import {ClientAccount, ClientContact} from '../../types/ats';
import {
  ClientDashboardView,
  ClientFormView,
  ClientListView,
  ClientProfilesView,
} from './ClientCompanyViews';
import {
  ClientJobRequirementsView,
  PocFormView,
  PocJobTrackingView,
  PocManagementView,
} from './ClientPocViews';
import {
  ClientCommunicationView,
  ClientDocsAgreementsView,
  ClientFollowUpsView,
  ClientMeetingsView,
  ClientPerformanceView,
  ClientReportsView,
  ClientSettingsView,
  PocActivityHistoryView,
} from './ClientEngagementViews';

export type ClientPocMenuId =
  | 'dashboard'
  | 'all-clients'
  | 'add-client'
  | 'client-profiles'
  | 'poc-management'
  | 'add-poc'
  | 'primary-pocs'
  | 'secondary-pocs'
  | 'poc-directory'
  | 'client-jobs'
  | 'poc-job-tracking'
  | 'client-communication'
  | 'client-meetings'
  | 'client-follow-ups'
  | 'client-documents'
  | 'client-agreements'
  | 'client-performance'
  | 'client-reports'
  | 'poc-history'
  | 'client-settings';

const MENU_ITEMS: {
  id: ClientPocMenuId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'dashboard', label: '1. Client Dashboard', icon: LayoutDashboard},
  {id: 'all-clients', label: '2. All Clients', icon: Building2},
  {id: 'add-client', label: '3. Add New Client', icon: Plus},
  {id: 'client-profiles', label: '4. Client Profiles', icon: FolderOpen},
  {id: 'poc-management', label: '5. POC Management', icon: Users},
  {id: 'add-poc', label: '6. Add New POC', icon: UserPlus},
  {id: 'primary-pocs', label: '7. Primary POCs', icon: Star},
  {id: 'secondary-pocs', label: '8. Secondary POCs', icon: Users},
  {id: 'poc-directory', label: '9. POC Directory', icon: FolderOpen},
  {id: 'client-jobs', label: '10. Client Job Requirements', icon: Briefcase},
  {id: 'poc-job-tracking', label: '11. POC-Wise Job Tracking', icon: Activity},
  {id: 'client-communication', label: '12. Client Communication', icon: MessageSquare},
  {id: 'client-meetings', label: '13. Client Meetings', icon: Calendar},
  {id: 'client-follow-ups', label: '14. Client Follow-ups', icon: Clock},
  {id: 'client-documents', label: '15. Client Documents', icon: FileText},
  {id: 'client-agreements', label: '16. Client Agreements', icon: FileSignature},
  {id: 'client-performance', label: '17. Client Performance', icon: BarChart3},
  {id: 'client-reports', label: '18. Client Reports', icon: FileText},
  {id: 'poc-history', label: '19. POC Activity History', icon: History},
  {id: 'client-settings', label: '20. Client Settings', icon: Settings},
];

export function ClientPocWorkspace() {
  const [activeMenu, setActiveMenu] = useState<ClientPocMenuId>('dashboard');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<ClientAccount | null>(null);
  const [editingPoc, setEditingPoc] = useState<ClientContact | null>(null);
  const [defaultPocCompany, setDefaultPocCompany] = useState<string | undefined>(undefined);

  const navigate = (menu: ClientPocMenuId) => {
    if (menu === 'add-client') setEditingClient(null);
    if (menu === 'add-poc') {
      setEditingPoc(null);
      setDefaultPocCompany(undefined);
    }
    setActiveMenu(menu);
  };

  const handleEditClient = (client: ClientAccount) => {
    setEditingClient(client);
    setActiveMenu('add-client');
  };

  const handleEditPoc = (poc: ClientContact) => {
    setEditingPoc(poc);
    setDefaultPocCompany(poc.company);
    setActiveMenu('add-poc');
  };

  const handleAddPocForClient = (companyName: string) => {
    setEditingPoc(null);
    setDefaultPocCompany(companyName);
    setActiveMenu('add-poc');
  };

  const renderView = () => {
    switch (activeMenu) {
      case 'dashboard':
        return (
          <ClientDashboardView
            onNavigate={navigate}
            onSelectClient={(id) => setSelectedClientId(id)}
          />
        );
      case 'all-clients':
        return (
          <ClientListView
            onAdd={() => navigate('add-client')}
            onEdit={handleEditClient}
            onViewProfile={(id) => {
              setSelectedClientId(id);
              setActiveMenu('client-profiles');
            }}
          />
        );
      case 'add-client':
        return (
          <ClientFormView
            editing={editingClient}
            onSaved={() => {
              setEditingClient(null);
              setActiveMenu('all-clients');
            }}
            onCancel={() => {
              setEditingClient(null);
              setActiveMenu('all-clients');
            }}
          />
        );
      case 'client-profiles':
        return (
          <ClientProfilesView
            selectedClientId={selectedClientId}
            onSelectClient={(id) => setSelectedClientId(id)}
            onEditClient={handleEditClient}
            onAddPocForClient={handleAddPocForClient}
          />
        );
      case 'poc-management':
        return <PocManagementView mode="all" onAdd={() => navigate('add-poc')} onEdit={handleEditPoc} />;
      case 'add-poc':
        return (
          <PocFormView
            editing={editingPoc}
            defaultCompany={defaultPocCompany}
            onSaved={() => {
              setEditingPoc(null);
              setDefaultPocCompany(undefined);
              setActiveMenu('poc-management');
            }}
            onCancel={() => {
              setEditingPoc(null);
              setDefaultPocCompany(undefined);
              setActiveMenu('poc-management');
            }}
          />
        );
      case 'primary-pocs':
        return <PocManagementView mode="primary" onAdd={() => navigate('add-poc')} onEdit={handleEditPoc} />;
      case 'secondary-pocs':
        return <PocManagementView mode="secondary" onAdd={() => navigate('add-poc')} onEdit={handleEditPoc} />;
      case 'poc-directory':
        return <PocManagementView mode="directory" onAdd={() => navigate('add-poc')} onEdit={handleEditPoc} />;
      case 'client-jobs':
        return <ClientJobRequirementsView />;
      case 'poc-job-tracking':
        return <PocJobTrackingView />;
      case 'client-communication':
        return <ClientCommunicationView />;
      case 'client-meetings':
        return <ClientMeetingsView />;
      case 'client-follow-ups':
        return <ClientFollowUpsView />;
      case 'client-documents':
        return <ClientDocsAgreementsView mode="documents" />;
      case 'client-agreements':
        return <ClientDocsAgreementsView mode="agreements" />;
      case 'client-performance':
        return <ClientPerformanceView />;
      case 'client-reports':
        return <ClientReportsView />;
      case 'poc-history':
        return <PocActivityHistoryView />;
      case 'client-settings':
        return <ClientSettingsView />;
      default:
        return (
          <ClientDashboardView
            onNavigate={navigate}
            onSelectClient={(id) => setSelectedClientId(id)}
          />
        );
    }
  };

  return (
    <div className="flex flex-col xl:flex-row gap-5 items-start">
      {/* Mobile / Tablet Selector */}
      <div className="w-full xl:hidden">
        <select
          value={activeMenu}
          onChange={(e) => navigate(e.target.value as ClientPocMenuId)}
          className="w-full px-3 py-2.5 text-sm font-medium bg-white border border-slate-200 rounded-xl shadow-sm"
        >
          {MENU_ITEMS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      {/* Desktop 20-Item Client Management Sidebar */}
      <aside className="hidden xl:block w-64 shrink-0 bg-white border border-slate-200 rounded-xl p-2.5 sticky top-4 max-h-[calc(100vh-7rem)] overflow-y-auto">
        <div className="px-2.5 py-2 mb-1 border-b border-slate-100">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Client Management (POC)
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">20 Module Views</div>
        </div>
        <nav className="space-y-0.5" aria-label="Client Management POC Menu">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex-1 min-w-0 w-full">{renderView()}</div>
    </div>
  );
}
