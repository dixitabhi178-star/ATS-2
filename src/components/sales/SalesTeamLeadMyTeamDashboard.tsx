import React, {useMemo, useState} from 'react';
import {
  CalendarCheck,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  TrendingUp,
  UserCheck,
  UserRound,
  Users,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {SALES_EXECUTIVES} from '../../data/jobManagementDefaults';
import {EmptyState, PageHeader} from '../shared/UIPrimitives';
import {
  filterSalesClients,
  filterSalesFollowUps,
  filterSalesInvoices,
  filterSalesLeads,
  filterSalesMeetings,
  filterSalesProposals,
} from '../../utils/salesAccessControl';

export type SalesTeamLeadTab =
  | 'overview'
  | 'assigned'
  | 'details'
  | 'performance'
  | 'activities';

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;
const todayIso = () => new Date().toISOString().slice(0, 10);

interface AssignedSalesEmployee {
  id: string;
  code: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  territory: string;
  assignedBy: string;
  status: 'Active' | 'Inactive' | 'Pending';
  calls: number;
  meetings: number;
  proposals: number;
  clients: number;
  revenue: number;
  followUpsCount: number;
}

export function SalesTeamLeadMyTeamDashboard({
  activeTab,
  onSelectTab,
}: {
  activeTab: SalesTeamLeadTab;
  onSelectTab?: (tab: SalesTeamLeadTab) => void;
}) {
  const {
    currentUser,
    managedUsers: allManagedUsers,
    leads: allLeads,
    clients: allClients,
    meetings: allMeetings,
    proposals: allProposals,
    invoices: allInvoices,
    followUps: allFollowUps,
    accessProfile,
    addFollowUp,
    notify,
  } = useAts();
  const scope = accessProfile.salesScope;
  const managedUsers = useMemo(
    () =>
      allManagedUsers.filter(
        (u) =>
          u.department === 'Sales' &&
          (scope.tier === 'admin' ||
            scope.isGenericDemoLead ||
            scope.isGenericDemoManager ||
            scope.authorizedUserNames.has(u.name.trim().toLowerCase()) ||
            scope.authorizedUserIds.has(u.id))
      ),
    [allManagedUsers, scope]
  );
  const clients = useMemo(
    () => filterSalesClients(allClients, currentUser, allManagedUsers),
    [allClients, currentUser, allManagedUsers]
  );
  const leads = useMemo(
    () => filterSalesLeads(allLeads, scope),
    [allLeads, scope]
  );
  const meetings = useMemo(
    () => filterSalesMeetings(allMeetings, clients, scope),
    [allMeetings, clients, scope]
  );
  const proposals = useMemo(
    () => filterSalesProposals(allProposals, clients, scope),
    [allProposals, clients, scope]
  );
  const invoices = useMemo(
    () => filterSalesInvoices(allInvoices, clients, scope),
    [allInvoices, clients, scope]
  );
  const followUps = useMemo(
    () => filterSalesFollowUps(allFollowUps, clients, scope),
    [allFollowUps, clients, scope]
  );

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [activityOwnerFilter, setActivityOwnerFilter] = useState<string>('All');
  const [activityDateFilter, setActivityDateFilter] = useState<string>('');

  // Quick activity log form
  const [actMember, setActMember] = useState<string>('');
  const [actCompany, setActCompany] = useState<string>('');
  const [actChannel, setActChannel] = useState<'Call' | 'Email' | 'Meeting' | 'LinkedIn'>('Call');
  const [actNotes, setActNotes] = useState<string>('');

  const employees = useMemo<AssignedSalesEmployee[]>(() => {
    const leadName = (currentUser?.name || 'Sales Team Lead').toLowerCase();
    const managedAssigned = managedUsers.filter(
      (u) =>
        u.department === 'Sales' &&
        (u.reportingManager?.toLowerCase() === leadName ||
          u.reportingManager?.toLowerCase() === 'sales team lead')
    );

    const baseList =
      managedAssigned.length > 0
        ? managedAssigned.map((u) => ({
            id: u.id,
            code: u.employeeCode || u.id.slice(0, 7).toUpperCase(),
            name: u.name,
            role: u.designation || u.role,
            email: u.email,
            phone: u.phone || '—',
            territory: u.companyName || 'Assigned Territory',
            assignedBy: 'Sales Manager',
            status:
              u.status === 'Active'
                ? ('Active' as const)
                : u.status === 'Locked'
                ? ('Pending' as const)
                : ('Inactive' as const),
          }))
        : SALES_EXECUTIVES.filter((e) => e.teamLeader === 'Sales Team Lead').map((e) => ({
            id: e.salesUserId,
            code: e.salesUserId,
            name: e.name,
            role: 'Sales Executive',
            email: e.email,
            phone: '+1 (555) 204-8800',
            territory: e.territory,
            assignedBy: 'Sales Manager',
            status: 'Active' as const,
          }));

    return baseList.map((member) => {
      const mLeads = leads.filter((l) => l.owner === member.name);
      const mMeetings = meetings.filter((m) => m.owner === member.name);
      const mProposals = proposals.filter((p) => p.owner === member.name);
      const mClients = clients.filter((c) => c.owner === member.name);
      const mFollowUps = followUps.filter(
        (f) => f.scope === 'Sales' && f.assignedTo === member.name
      );
      const clientNames = new Set(mClients.map((c) => c.companyName));
      const revenue = invoices
        .filter((inv) => inv.status === 'Paid' && clientNames.has(inv.client))
        .reduce((s, inv) => s + (inv.totalPayable || inv.amount || 0), 0);

      return {
        ...member,
        calls: mLeads.length,
        meetings: mMeetings.length,
        proposals: mProposals.length,
        clients: mClients.length,
        revenue,
        followUpsCount: mFollowUps.length,
      };
    });
  }, [currentUser, managedUsers, leads, meetings, proposals, clients, followUps, invoices]);

  const selectedEmployee =
    employees.find((e) => e.id === selectedId) || employees[0];

  const activeCount = employees.filter((e) => e.status === 'Active').length;
  const totalRevenue = employees.reduce((s, e) => s + e.revenue, 0);
  const totalCalls = employees.reduce((s, e) => s + e.calls, 0);
  const totalMeetings = employees.reduce((s, e) => s + e.meetings, 0);

  const memberNames = useMemo(() => new Set(employees.map((e) => e.name)), [employees]);

  const activities = useMemo(() => {
    const fuRows = followUps
      .filter((f) => f.scope === 'Sales')
      .map((f) => ({
        id: `fu-${f.id}`,
        kind: f.channel || 'Follow-up',
        title: f.title,
        company: f.companyOrReq,
        owner: f.assignedTo || f.person || 'Sales Executive',
        date: f.dueDate,
        time: f.dueTime,
        status: f.status,
        notes: f.notes,
      }));
    const mtgRows = meetings.map((m) => ({
      id: `mtg-${m.id}`,
      kind: m.type || 'Meeting',
      title: m.title,
      company: m.company,
      owner: m.owner,
      date: m.date,
      time: m.time,
      status: 'Logged',
      notes: m.outcome,
    }));

    return [...fuRows, ...mtgRows]
      .filter((a) => {
        if (activityOwnerFilter !== 'All' && a.owner !== activityOwnerFilter) return false;
        if (activityDateFilter && a.date !== activityDateFilter) return false;
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [followUps, meetings, activityOwnerFilter, activityDateFilter]);

  const teamActivitiesCount = useMemo(
    () => activities.filter((a) => memberNames.has(a.owner)).length || activities.length,
    [activities, memberNames]
  );

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.code.toLowerCase().includes(q) ||
        e.territory.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q)
    );
  }, [employees, search]);

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const assigned = actMember || employees[0]?.name || 'Sales Executive';
    addFollowUp({
      id: `fu-stl-${Date.now()}`,
      followUpCode: `ACT-${Math.floor(1000 + Math.random() * 8999)}`,
      scope: 'Sales',
      title: `${actChannel} Activity: ${actCompany.trim()}`,
      person: assigned,
      companyOrReq: actCompany.trim(),
      dueDate: todayIso(),
      dueTime: new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}),
      priority: 'Medium',
      status: 'Pending',
      channel: actChannel,
      assignedTo: assigned,
      notes: actNotes.trim() || `Logged by ${currentUser?.name || 'Sales Team Lead'}.`,
    });
    setActCompany('');
    setActNotes('');
    notify(`Daily activity logged for ${assigned}`, 'success');
  };

  const metaMap: Record<
    SalesTeamLeadTab,
    {title: string; subtitle: string; icon: React.ComponentType<{className?: string}>}
  > = {
    overview: {
      title: 'My Team',
      subtitle: 'Overview of your Sales Manager–assigned team, performance, and daily activity.',
      icon: Users,
    },
    assigned: {
      title: 'Assigned Employees',
      subtitle: 'Employees assigned to your team by the Sales Manager.',
      icon: UserCheck,
    },
    details: {
      title: 'Team Member Details',
      subtitle: 'Inspect individual profiles, territories, accounts, and recent touchpoints.',
      icon: UserRound,
    },
    performance: {
      title: 'Individual Performance',
      subtitle: 'Monitor calls, meetings, proposals, conversions, and sales per team member.',
      icon: TrendingUp,
    },
    activities: {
      title: 'Daily Activities',
      subtitle: 'Track and log daily sales calls, meetings, and client follow-ups.',
      icon: CalendarCheck,
    },
  };

  const meta = metaMap[activeTab];

  const statusBadge = (status: AssignedSalesEmployee['status']) =>
    status === 'Active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'Pending'
      ? 'bg-amber-50 text-amber-800 border-amber-200'
      : 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Sales Team Lead · My Team Dashboard"
        title={meta.title}
        subtitle={meta.subtitle}
      />

      {/* Shared Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Assigned Employees</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {employees.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Active Members</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {activeCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Daily Activities</div>
          <div className="text-2xl font-bold text-teal-700 tabular-nums mt-1">
            {teamActivitiesCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Team Sales Revenue</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {moneyFmt(totalRevenue)}
          </div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Team Roster Snapshot</h3>
              {onSelectTab && (
                <button
                  type="button"
                  onClick={() => onSelectTab('assigned')}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  View all
                </button>
              )}
            </div>
            <div className="divide-y divide-slate-100">
              {employees.map((m) => (
                <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{m.name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {m.code} · {m.territory}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadge(
                      m.status
                    )}`}
                  >
                    {m.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Quick Highlights</h3>
              {onSelectTab && (
                <button
                  type="button"
                  onClick={() => onSelectTab('activities')}
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Track activities
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                <div className="text-[11px] text-slate-500">Total Leads / Calls</div>
                <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {totalCalls}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
                <div className="text-[11px] text-slate-500">Total Meetings</div>
                <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {totalMeetings}
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Use the second-column menu to inspect employees assigned by the Sales Manager, review
              individual member profiles, monitor performance metrics, and log daily sales
              activities.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'assigned' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-sm font-bold text-slate-900">
              Employees Assigned by Sales Manager ({filteredEmployees.length})
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee or territory..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>
          </div>
          {filteredEmployees.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No assigned employees found"
                description="Employees assigned by the Sales Manager will appear here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[720px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-5">Employee</th>
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Territory</th>
                    <th className="py-3 px-4">Assigned By</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{emp.name}</div>
                        <div className="text-[11px] text-slate-500">{emp.email}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-700">{emp.code}</td>
                      <td className="py-3.5 px-4 text-slate-700">{emp.role}</td>
                      <td className="py-3.5 px-4 text-slate-600">{emp.territory}</td>
                      <td className="py-3.5 px-4 text-slate-600">{emp.assignedBy}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge(
                            emp.status
                          )}`}
                        >
                          {emp.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(emp.id);
                            onSelectTab?.('details');
                          }}
                          className="px-3 py-1 text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'details' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold text-slate-800">
              Select Team Member ({employees.length})
            </div>
            <div className="divide-y divide-slate-100">
              {employees.map((emp) => {
                const active = selectedEmployee?.id === emp.id;
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setSelectedId(emp.id)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      active ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold ${
                          active ? 'text-teal-800' : 'text-slate-900'
                        }`}
                      >
                        {emp.name}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">{emp.code}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{emp.territory}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-2xs">
            {selectedEmployee ? (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="text-base font-bold text-slate-900">
                      {selectedEmployee.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {selectedEmployee.role} · ID: {selectedEmployee.code} · Assigned by{' '}
                      {selectedEmployee.assignedBy}
                    </div>
                  </div>
                  <span
                    className={`self-start px-3 py-1 rounded-full text-xs font-semibold border ${statusBadge(
                      selectedEmployee.status
                    )}`}
                  >
                    {selectedEmployee.status}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{selectedEmployee.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selectedEmployee.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{selectedEmployee.territory}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                    <div className="text-[11px] text-slate-500">Leads / Calls</div>
                    <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                      {selectedEmployee.calls}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                    <div className="text-[11px] text-slate-500">Meetings</div>
                    <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                      {selectedEmployee.meetings}
                    </div>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                    <div className="text-[11px] text-slate-500">Proposals</div>
                    <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                      {selectedEmployee.proposals}
                    </div>
                  </div>
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                    <div className="text-[11px] text-emerald-700">Revenue</div>
                    <div className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                      {moneyFmt(selectedEmployee.revenue)}
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <EmptyState
                title="No team member selected"
                description="Choose an employee from the left list to view details."
              />
            )}
          </div>
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
            Individual Performance Monitor
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[740px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Team Member</th>
                  <th className="py-3.5 px-4">Territory</th>
                  <th className="py-3.5 px-4">Calls / Leads</th>
                  <th className="py-3.5 px-4">Meetings</th>
                  <th className="py-3.5 px-4">Proposals</th>
                  <th className="py-3.5 px-4">Clients</th>
                  <th className="py-3.5 px-4">Follow-ups</th>
                  <th className="py-3.5 px-5">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{row.name}</div>
                      <div className="text-[11px] text-slate-500">{row.code}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{row.territory}</td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-700">{row.calls}</td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-700">{row.meetings}</td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-700">{row.proposals}</td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-teal-700">
                      {row.clients}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-700">
                      {row.followUpsCount}
                    </td>
                    <td className="py-3.5 px-5 tabular-nums font-bold text-emerald-700">
                      {moneyFmt(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'activities' && (
        <div className="space-y-4">
          <form
            onSubmit={handleLogActivity}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs"
          >
            <div className="text-sm font-bold text-slate-900">Log Daily Activity</div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={actMember}
                onChange={(e) => setActMember(e.target.value)}
                aria-label="Team member"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.name}>
                    {e.name}
                  </option>
                ))}
              </select>
              <select
                value={actChannel}
                onChange={(e) => setActChannel(e.target.value as typeof actChannel)}
                aria-label="Activity channel"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              >
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="LinkedIn">LinkedIn</option>
              </select>
              <input
                required
                value={actCompany}
                onChange={(e) => setActCompany(e.target.value)}
                placeholder="Client / Prospect company"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Log Activity
              </button>
            </div>
            <input
              value={actNotes}
              onChange={(e) => setActNotes(e.target.value)}
              placeholder="Summary notes (outcome, next step, call highlights)..."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-sm font-bold text-slate-900">
                Daily Activity Feed ({activities.length})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={activityOwnerFilter}
                  onChange={(e) => setActivityOwnerFilter(e.target.value)}
                  aria-label="Filter by member"
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="All">All Members</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.name}>
                      {e.name}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={activityDateFilter}
                  onChange={(e) => setActivityDateFilter(e.target.value)}
                  aria-label="Filter by date"
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            {activities.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No activities found"
                  description="Try clearing filters or log a new daily activity above."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activities.map((a) => (
                  <div
                    key={a.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-semibold border border-teal-200">
                          {a.kind}
                        </span>
                        <span className="text-xs font-bold text-slate-900">{a.title}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {a.owner} · {a.company} · {a.notes}
                      </div>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                      {a.date} {a.time}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
