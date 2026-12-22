import React, {useMemo, useState} from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FileText,
  Globe,
  Mail,
  MapPin,
  MessageSquare,
  Plus,
  Power,
  Search,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {ClientAccount} from '../../types/ats';
import {EmptyState, PageHeader, StatusText, statusTone} from '../shared/UIPrimitives';
import type {ClientPocMenuId} from './ClientPocWorkspace';

const todayIso = () => new Date().toISOString().slice(0, 10);

export function ClientDashboardView({
  onNavigate,
  onSelectClient,
}: {
  onNavigate: (menu: ClientPocMenuId) => void;
  onSelectClient: (clientId: string) => void;
}) {
  const {
    clients,
    contacts,
    requirements,
    submissions,
    meetings,
    followUps,
    clientCommunications,
  } = useAts();

  const metrics = useMemo(() => {
    const today = todayIso();
    const totalClients = clients.length;
    const activeClients = clients.filter((c) => (c.status || 'Active') === 'Active').length;
    const inactiveClients = clients.filter((c) => c.status === 'Inactive').length;
    const totalPocs = contacts.length;
    const activePocs = contacts.filter((c) => (c.status || 'Active') === 'Active').length;
    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
    const newClients = clients.filter(
      (c) => (c.createdAt || '') >= thirtyDaysAgo && Boolean(c.createdAt)
    ).length;
    const totalReqs = requirements.length;
    const activeReqs = requirements.filter(
      (r) => r.status === 'Open' || r.status === 'Pending Approval'
    ).length;
    const pendingFeedback = submissions.filter(
      (s) => s.status === 'Submitted to Client' || s.status === 'Client Review'
    ).length;
    const upcomingMeetings =
      meetings.filter((m) => !m.date || m.date >= today).length +
      clientCommunications.filter((c) => c.channel === 'Meeting' && c.date >= today).length;
    const pendingFollowUps = followUps.filter(
      (f) => f.status === 'Pending' || f.status === 'Due Today' || f.status === 'Overdue'
    ).length;
    return {
      totalClients,
      activeClients,
      inactiveClients,
      totalPocs,
      activePocs,
      newClients,
      totalReqs,
      activeReqs,
      pendingFeedback,
      upcomingMeetings,
      pendingFollowUps,
    };
  }, [clients, contacts, requirements, submissions, meetings, followUps, clientCommunications]);

  const kpis: {
    label: string;
    value: number;
    target: ClientPocMenuId;
    accent: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {label: 'Total Clients', value: metrics.totalClients, target: 'all-clients', accent: 'text-slate-900', icon: Building2},
    {label: 'Active Clients', value: metrics.activeClients, target: 'all-clients', accent: 'text-emerald-700', icon: CheckCircle2},
    {label: 'Inactive Clients', value: metrics.inactiveClients, target: 'all-clients', accent: 'text-rose-700', icon: Power},
    {label: 'Total Client POCs', value: metrics.totalPocs, target: 'poc-management', accent: 'text-indigo-700', icon: Users},
    {label: 'Active POCs', value: metrics.activePocs, target: 'poc-management', accent: 'text-emerald-700', icon: UserCheck},
    {label: 'New Clients', value: metrics.newClients, target: 'all-clients', accent: 'text-sky-700', icon: Plus},
    {label: 'Total Job Requirements', value: metrics.totalReqs, target: 'client-jobs', accent: 'text-slate-900', icon: Briefcase},
    {label: 'Active Job Requirements', value: metrics.activeReqs, target: 'client-jobs', accent: 'text-indigo-700', icon: Briefcase},
    {label: 'Pending Client Feedback', value: metrics.pendingFeedback, target: 'client-follow-ups', accent: 'text-amber-700', icon: MessageSquare},
    {label: 'Upcoming Client Meetings', value: metrics.upcomingMeetings, target: 'client-meetings', accent: 'text-violet-700', icon: CalendarClock},
    {label: 'Pending Follow-ups', value: metrics.pendingFollowUps, target: 'client-follow-ups', accent: 'text-rose-700', icon: Clock},
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client Management Dashboard"
        subtitle="Manage client companies, Points of Contact (POCs), job requirements, communications, and follow-ups."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onNavigate('add-client')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Client
            </button>
            <button
              type="button"
              onClick={() => onNavigate('add-poc')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add POC
            </button>
          </div>
        }
      />

      {/* 11 Real-Time KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => onNavigate(k.target)}
              className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-medium text-slate-500">{k.label}</span>
                <Icon className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
              <div className={`text-2xl font-bold tabular-nums ${k.accent}`}>{k.value}</div>
            </button>
          );
        })}
      </div>

      {/* Recent Clients & Recent POCs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent Client Companies</h2>
            <button
              type="button"
              onClick={() => onNavigate('all-clients')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              View All
            </button>
          </div>
          {clients.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No clients added yet. Click &ldquo;Add Client&rdquo; to create your first client company.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {clients.slice(0, 5).map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">{c.companyName}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {c.industry || 'General'} · {contacts.filter((p) => p.company === c.companyName).length} POCs
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusText label={c.status || 'Active'} tone={statusTone(c.status || 'Active')} />
                    <button
                      type="button"
                      onClick={() => {
                        onSelectClient(c.id);
                        onNavigate('client-profiles');
                      }}
                      className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
                    >
                      Profile
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent Client Communications</h2>
            <button
              type="button"
              onClick={() => onNavigate('client-communication')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Open Timeline
            </button>
          </div>
          {clientCommunications.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No communications recorded yet. Log emails, calls, meetings, or notes under Client Communication.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {clientCommunications.slice(0, 5).map((comm) => (
                <div key={comm.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      [{comm.channel}] {comm.subject}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {comm.pocName} · {comm.clientName}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">{comm.date}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ClientListView({
  onAdd,
  onEdit,
  onViewProfile,
}: {
  onAdd: () => void;
  onEdit: (client: ClientAccount) => void;
  onViewProfile: (clientId: string) => void;
}) {
  const {clients, contacts, requirements, updateClient, deleteClient, currentUser, clientPocSettings} =
    useAts();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Onboarding' | 'Inactive'>('All');

  const canDelete =
    !currentUser ||
    clientPocSettings.authorizedDeleteRoles.some(
      (r) => r.toLowerCase() === currentUser.role.toLowerCase() || r.toLowerCase() === 'recruitment manager' && currentUser.id === 'rec-manager'
    ) ||
    currentUser.id === 'admin' ||
    currentUser.id === 'super-admin';

  const filtered = useMemo(
    () =>
      clients.filter((c) => {
        const st = c.status || 'Active';
        if (statusFilter !== 'All' && st !== statusFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          c.companyName.toLowerCase().includes(q) ||
          (c.industry || '').toLowerCase().includes(q) ||
          (c.city || '').toLowerCase().includes(q) ||
          (c.owner || '').toLowerCase().includes(q) ||
          (c.assignedRecruitmentManager || '').toLowerCase().includes(q)
        );
      }),
    [clients, search, statusFilter]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Clients"
        subtitle="Manage client companies, recruitment manager assignments, status, and linked POCs."
        action={
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add New Client
          </button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company, industry, city, or manager..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Onboarding">Onboarding</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No clients found"
          description="Add a client company to begin managing POCs, job requirements, and client communications."
          actionLabel="Add New Client"
          onAction={onAdd}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Industry / Location</th>
                <th className="py-3 px-4">Rec. Manager</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4 text-center">POCs</th>
                <th className="py-3 px-4 text-center">Jobs</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((c) => {
                const pocCount = contacts.filter((p) => p.company === c.companyName).length;
                const reqCount = requirements.filter((r) => r.client === c.companyName).length;
                const st = c.status || 'Active';
                return (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{c.companyName}</div>
                      <div className="text-xs text-slate-500">{c.businessType || c.tier}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-700">{c.industry || '—'}</div>
                      <div className="text-xs text-slate-500">
                        {[c.city, c.state, c.country].filter(Boolean).join(', ') || '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{c.assignedRecruitmentManager || 'Unassigned'}</td>
                    <td className="py-3 px-4 text-slate-700">{c.owner || 'Unassigned'}</td>
                    <td className="py-3 px-4 text-center tabular-nums font-medium text-indigo-700">{pocCount}</td>
                    <td className="py-3 px-4 text-center tabular-nums font-medium text-slate-800">{reqCount}</td>
                    <td className="py-3 px-4">
                      <StatusText label={st} tone={statusTone(st)} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onViewProfile(c.id)}
                          title="View Client Profile"
                          className="p-1.5 rounded-md text-slate-500 hover:text-indigo-700 hover:bg-indigo-50"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(c)}
                          title="Edit Client"
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateClient(c.id, {status: st === 'Active' ? 'Inactive' : 'Active'})
                          }
                          title={st === 'Active' ? 'Deactivate Client' : 'Activate Client'}
                          className={`p-1.5 rounded-md ${
                            st === 'Active'
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteClient(c.id)}
                            title="Delete Client"
                            className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ClientFormView({
  editing,
  onSaved,
  onCancel,
}: {
  editing: ClientAccount | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const {addClient, updateClient, managedUsers, currentUser} = useAts();
  const [form, setForm] = useState({
    companyName: editing?.companyName || '',
    website: editing?.website || '',
    industry: editing?.industry || '',
    address: editing?.address || '',
    country: editing?.country || '',
    state: editing?.state || '',
    city: editing?.city || '',
    companySize: editing?.companySize || '',
    businessType: editing?.businessType || '',
    gstNumber: editing?.gstNumber || '',
    description: editing?.description || '',
    status: (editing?.status || 'Active') as NonNullable<ClientAccount['status']>,
    assignedRecruitmentManager: editing?.assignedRecruitmentManager || currentUser?.name || '',
    owner: editing?.owner || currentUser?.name || '',
    email: editing?.email || '',
    primaryContact: editing?.primaryContact || '',
    tier: (editing?.tier || 'Enterprise') as ClientAccount['tier'],
    msaStatus: (editing?.msaStatus || 'Draft') as ClientAccount['msaStatus'],
    paymentTerms: editing?.paymentTerms || 'Net 30',
  });

  const managers = managedUsers
    .filter((u) => u.status === 'Active')
    .map((u) => u.name);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) return;
    if (editing) {
      updateClient(editing.id, {
        ...form,
        companyName: form.companyName.trim(),
      });
    } else {
      const id = `cli-${Date.now()}`;
      addClient({
        id,
        clientCode: `CL-${String(Date.now()).slice(-4)}`,
        companyName: form.companyName.trim(),
        website: form.website.trim(),
        industry: form.industry.trim(),
        address: form.address.trim(),
        country: form.country.trim(),
        state: form.state.trim(),
        city: form.city.trim(),
        companySize: form.companySize.trim(),
        businessType: form.businessType.trim(),
        gstNumber: form.gstNumber.trim(),
        description: form.description.trim(),
        status: form.status,
        assignedRecruitmentManager: form.assignedRecruitmentManager.trim(),
        owner: form.owner.trim(),
        email: form.email.trim(),
        primaryContact: form.primaryContact.trim(),
        tier: form.tier,
        msaStatus: form.msaStatus,
        msaFile: '',
        activeReqs: 0,
        totalRevenueYtd: 0,
        paymentTerms: form.paymentTerms,
        createdAt: todayIso(),
        documents: [],
        activityHistory: [
          {
            id: `ca-${Date.now()}`,
            text: `Client company created and assigned to ${form.assignedRecruitmentManager || 'Recruitment Manager'}`,
            by: currentUser?.name || 'Recruitment Manager',
            at: todayIso(),
          },
        ],
      });
    }
    onSaved();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={editing ? `Edit Client — ${editing.companyName}` : 'Add New Client'}
        subtitle="Capture client company details, tax identifiers, status, and relationship ownership."
      />

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="Company Name *">
            <input
              required
              value={form.companyName}
              onChange={(e) => setForm({...form, companyName: e.target.value})}
              placeholder="e.g. Acme Technologies"
              className={inputCls}
            />
          </Field>
          <Field label="Company Website">
            <input
              value={form.website}
              onChange={(e) => setForm({...form, website: e.target.value})}
              placeholder="https://example.com"
              className={inputCls}
            />
          </Field>
          <Field label="Industry">
            <input
              value={form.industry}
              onChange={(e) => setForm({...form, industry: e.target.value})}
              placeholder="IT Services, FinTech, Healthcare..."
              className={inputCls}
            />
          </Field>
          <Field label="Business Type">
            <select
              value={form.businessType}
              onChange={(e) => setForm({...form, businessType: e.target.value})}
              className={inputCls}
            >
              <option value="">Select type</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Startup">Startup</option>
              <option value="Staffing Partner">Staffing Partner</option>
              <option value="Product Company">Product Company</option>
              <option value="Consulting">Consulting</option>
              <option value="MSP / VMS">MSP / VMS</option>
            </select>
          </Field>
          <Field label="Company Size">
            <select
              value={form.companySize}
              onChange={(e) => setForm({...form, companySize: e.target.value})}
              className={inputCls}
            >
              <option value="">Select size</option>
              <option value="1-50">1–50</option>
              <option value="51-200">51–200</option>
              <option value="201-500">201–500</option>
              <option value="501-1000">501–1,000</option>
              <option value="1000+">1,000+</option>
            </select>
          </Field>
          <Field label="GST Number (if applicable)">
            <input
              value={form.gstNumber}
              onChange={(e) => setForm({...form, gstNumber: e.target.value})}
              placeholder="GST / Tax ID"
              className={inputCls}
            />
          </Field>
          <Field label="Country">
            <input
              value={form.country}
              onChange={(e) => setForm({...form, country: e.target.value})}
              placeholder="United States / India"
              className={inputCls}
            />
          </Field>
          <Field label="State">
            <input
              value={form.state}
              onChange={(e) => setForm({...form, state: e.target.value})}
              placeholder="State / Province"
              className={inputCls}
            />
          </Field>
          <Field label="City">
            <input
              value={form.city}
              onChange={(e) => setForm({...form, city: e.target.value})}
              placeholder="City"
              className={inputCls}
            />
          </Field>
          <Field label="Company Email">
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              placeholder="hiring@company.com"
              className={inputCls}
            />
          </Field>
          <Field label="Assigned Recruitment Manager">
            <input
              list="client-rec-managers"
              value={form.assignedRecruitmentManager}
              onChange={(e) => setForm({...form, assignedRecruitmentManager: e.target.value})}
              placeholder="Recruitment Manager name"
              className={inputCls}
            />
            <datalist id="client-rec-managers">
              {managers.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </Field>
          <Field label="Client Relationship Owner">
            <input
              list="client-owners"
              value={form.owner}
              onChange={(e) => setForm({...form, owner: e.target.value})}
              placeholder="Relationship Owner name"
              className={inputCls}
            />
            <datalist id="client-owners">
              {managers.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </Field>
          <Field label="Client Status">
            <select
              value={form.status}
              onChange={(e) =>
                setForm({...form, status: e.target.value as NonNullable<ClientAccount['status']>})
              }
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Onboarding">Onboarding</option>
              <option value="Inactive">Inactive</option>
            </select>
          </Field>
          <Field label="MSA Status">
            <select
              value={form.msaStatus}
              onChange={(e) =>
                setForm({...form, msaStatus: e.target.value as ClientAccount['msaStatus']})
              }
              className={inputCls}
            >
              <option value="Draft">Draft</option>
              <option value="In Review">In Review</option>
              <option value="Signed">Signed</option>
            </select>
          </Field>
          <Field label="Payment Terms">
            <input
              value={form.paymentTerms}
              onChange={(e) => setForm({...form, paymentTerms: e.target.value})}
              placeholder="Net 30 / Net 45"
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="Company Address">
          <input
            value={form.address}
            onChange={(e) => setForm({...form, address: e.target.value})}
            placeholder="Street address, suite / floor, postal code"
            className={inputCls}
          />
        </Field>

        <Field label="Company Description">
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({...form, description: e.target.value})}
            placeholder="Overview of client business, hiring volume, engagement notes..."
            className={inputCls}
          />
        </Field>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            {editing ? 'Update Client' : 'Save Client'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ClientProfilesView({
  selectedClientId,
  onSelectClient,
  onEditClient,
  onAddPocForClient,
}: {
  selectedClientId: string | null;
  onSelectClient: (id: string) => void;
  onEditClient: (client: ClientAccount) => void;
  onAddPocForClient: (companyName: string) => void;
}) {
  const {clients, contacts, requirements, clientCommunications} = useAts();
  const activeClient =
    clients.find((c) => c.id === selectedClientId) || clients[0] || null;

  if (!activeClient) {
    return (
      <div className="space-y-5">
        <PageHeader title="Client Profiles" subtitle="View full client details, POCs, requirements, and history." />
        <EmptyState
          title="No client profiles available"
          description="Add a client company first to inspect its profile, POCs, job requirements, and communication timeline."
        />
      </div>
    );
  }

  const clientPocs = contacts.filter((p) => p.company === activeClient.companyName);
  const clientJobs = requirements.filter((r) => r.client === activeClient.companyName);
  const clientComms = clientCommunications.filter((c) => c.clientName === activeClient.companyName);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Profiles"
        subtitle="360° profile view of company info, linked POCs, active job requirements, and communication history."
        action={
          <div className="flex items-center gap-2">
            <select
              value={activeClient.id}
              onChange={(e) => onSelectClient(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg"
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.companyName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onEditClient(activeClient)}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Edit Client
            </button>
            <button
              type="button"
              onClick={() => onAddPocForClient(activeClient.companyName)}
              className="px-3 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              + Add POC
            </button>
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-slate-900">{activeClient.companyName}</h2>
              <StatusText
                label={activeClient.status || 'Active'}
                tone={statusTone(activeClient.status || 'Active')}
              />
            </div>
            <p className="text-sm text-slate-600 mt-1">
              {activeClient.description || 'No description added yet.'}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3 text-xs text-slate-600">
              {activeClient.website && (
                <span className="inline-flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-slate-400" /> {activeClient.website}
                </span>
              )}
              {activeClient.email && (
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {activeClient.email}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {[activeClient.address, activeClient.city, activeClient.state, activeClient.country]
                  .filter(Boolean)
                  .join(', ') || 'Location not set'}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs shrink-0">
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div className="text-slate-500">Industry</div>
              <div className="font-semibold text-slate-900 mt-0.5">{activeClient.industry || '—'}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div className="text-slate-500">Size / Type</div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {activeClient.companySize || '—'} {activeClient.businessType ? `· ${activeClient.businessType}` : ''}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div className="text-slate-500">Rec. Manager</div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {activeClient.assignedRecruitmentManager || 'Unassigned'}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div className="text-slate-500">GST / Terms</div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {activeClient.gstNumber || 'N/A'} · {activeClient.paymentTerms || 'Net 30'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" /> Linked POCs ({clientPocs.length})
          </h3>
          {clientPocs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No POCs linked to this client yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {clientPocs.map((p) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {p.name}{' '}
                      <span className="text-indigo-700 font-medium">
                        ({p.pocPriority || (p.primaryContact ? 'Primary' : 'Secondary')})
                      </span>
                    </div>
                    <div className="text-slate-500">
                      {p.title || p.pocType || p.roleType} · {p.email}
                    </div>
                  </div>
                  <StatusText label={p.status || 'Active'} tone={statusTone(p.status || 'Active')} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600" /> Job Requirements ({clientJobs.length})
          </h3>
          {clientJobs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No job requirements linked to this client yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {clientJobs.map((j) => (
                <div key={j.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{j.title}</div>
                    <div className="text-slate-500">
                      {j.code} · POC: {j.pocName || 'Unlinked'} · {j.openings} openings
                    </div>
                  </div>
                  <StatusText label={j.status} tone={statusTone(j.status)} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600" /> Communication Timeline ({clientComms.length})
        </h3>
        {clientComms.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No communication entries recorded for this client yet.</p>
        ) : (
          <div className="space-y-3">
            {clientComms.map((comm) => (
              <div key={comm.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    [{comm.channel}] {comm.subject}
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {comm.date} {comm.time || ''}
                  </span>
                </div>
                <p className="text-slate-600 mt-1">{comm.summary}</p>
                {comm.meetingMinutes && (
                  <p className="text-slate-500 mt-1 italic">Minutes: {comm.meetingMinutes}</p>
                )}
                <div className="text-[11px] text-slate-400 mt-1">
                  POC: {comm.pocName} · Logged by {comm.by}
                  {comm.nextFollowUpDate ? ` · Next Follow-up: ${comm.nextFollowUpDate}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';

function Field({label, children}: {label: string; children: React.ReactNode}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
