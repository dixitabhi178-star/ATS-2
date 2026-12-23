import React, {useMemo, useState} from 'react';
import {
  CheckCircle2,
  Clock,
  DollarSign,
  RotateCcw,
  Search,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {SALES_ROLES} from '../../data/roles';
import {EmptyState, PageHeader} from '../shared/UIPrimitives';
import {
  filterSalesClients,
  filterSalesInvoices,
  filterSalesJobs,
  filterSalesLeads,
  filterSalesMeetings,
  filterSalesProposals,
} from '../../utils/salesAccessControl';

export type SalesTeamDashboardTab =
  | 'total'
  | 'active'
  | 'pending'
  | 'inactive'
  | 'revenue'
  | 'target'
  | 'performance';

const TARGETS_STORAGE_KEY = 'sages_sales_monthly_targets_v1';

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;

interface SalesMemberRow {
  id: string;
  name: string;
  role: string;
  email: string;
  status: 'Active' | 'Inactive' | 'Pending';
  isManaged: boolean;
  calls: number;
  meetings: number;
  proposals: number;
  convertedClients: number;
  revenue: number;
  pendingRevenue: number;
}

function loadTargets(): Record<string, number> {
  try {
    const raw = localStorage.getItem(TARGETS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function SalesMyTeamDashboard({activeTab}: {activeTab: SalesTeamDashboardTab}) {
  const {
    managedUsers: allManagedUsers,
    leads: allLeads,
    clients: allClients,
    meetings: allMeetings,
    proposals: allProposals,
    invoices: allInvoices,
    requirements: allRequirements,
    currentUser,
    accessProfile,
    updateManagedUser,
    updateRequirement,
    updateProposalStatus,
    notify,
  } = useAts();
  const scope = accessProfile.salesScope;
  const managedUsers = useMemo(
    () =>
      allManagedUsers.filter(
        (u) =>
          u.department === 'Sales' &&
          (scope.tier === 'admin' ||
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
  const requirements = useMemo(
    () => filterSalesJobs(allRequirements, clients, scope),
    [allRequirements, clients, scope]
  );

  const [search, setSearch] = useState('');
  const [targets, setTargets] = useState<Record<string, number>>(() => loadTargets());

  const saveTarget = (memberId: string, value: number) => {
    const safeVal = Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
    setTargets((prev) => {
      const next = {...prev, [memberId]: safeVal};
      try {
        localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const teamMembers = useMemo<SalesMemberRow[]>(() => {
    const managedSales = managedUsers.filter((u) => u.department === 'Sales');

    const baseList =
      managedSales.length > 0
        ? managedSales.map((u) => ({
            id: u.id,
            name: u.name,
            role: u.designation || u.role,
            email: u.email,
            status:
              u.status === 'Active'
                ? ('Active' as const)
                : u.status === 'Locked'
                ? ('Pending' as const)
                : ('Inactive' as const),
            isManaged: true,
          }))
        : SALES_ROLES.map((r) => ({
            id: r.id,
            name: r.name,
            role: r.role,
            email: r.email,
            status: 'Active' as const,
            isManaged: false,
          }));

    return baseList.map((member) => {
      const memberLeads = leads.filter((l) => l.owner === member.name);
      const memberMeetings = meetings.filter((m) => m.owner === member.name);
      const memberProposals = proposals.filter((p) => p.owner === member.name);
      const memberClients = clients.filter((c) => c.owner === member.name);
      const memberClientNames = new Set(memberClients.map((c) => c.companyName));
      const revenue = invoices
        .filter((inv) => inv.status === 'Paid' && memberClientNames.has(inv.client))
        .reduce((s, inv) => s + (inv.totalPayable || inv.amount || 0), 0);
      const pendingRevenue = invoices
        .filter((inv) => inv.status !== 'Paid' && memberClientNames.has(inv.client))
        .reduce((s, inv) => s + (inv.totalPayable || inv.amount || 0), 0);

      return {
        ...member,
        calls: memberLeads.length,
        meetings: memberMeetings.length,
        proposals: memberProposals.length,
        convertedClients: memberClients.length,
        revenue,
        pendingRevenue,
      };
    });
  }, [managedUsers, leads, meetings, proposals, clients, invoices]);

  const activeMembers = useMemo(
    () => teamMembers.filter((m) => m.status === 'Active'),
    [teamMembers]
  );
  const inactiveMembers = useMemo(
    () => teamMembers.filter((m) => m.status === 'Inactive'),
    [teamMembers]
  );
  const pendingMembers = useMemo(
    () => teamMembers.filter((m) => m.status === 'Pending'),
    [teamMembers]
  );

  const pendingRequirements = useMemo(
    () =>
      requirements.filter(
        (r) => r.status === 'Pending Approval' || r.managerApprovalStatus === 'Pending'
      ),
    [requirements]
  );

  const pendingProposals = useMemo(
    () =>
      proposals.filter(
        (p) =>
          p.approvalStatus === 'Pending' ||
          p.status === 'In Legal Review' ||
          p.status === 'Draft'
      ),
    [proposals]
  );

  const totalPendingApprovals =
    pendingMembers.length + pendingRequirements.length + pendingProposals.length;

  const paidInvoices = useMemo(
    () => invoices.filter((i) => i.status === 'Paid'),
    [invoices]
  );
  const unpaidInvoices = useMemo(
    () => invoices.filter((i) => i.status !== 'Paid'),
    [invoices]
  );
  const totalSalesGenerated = useMemo(
    () => paidInvoices.reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0),
    [paidInvoices]
  );
  const totalPendingRevenue = useMemo(
    () => unpaidInvoices.reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0),
    [unpaidInvoices]
  );
  const totalMonthlyTarget = useMemo(
    () => teamMembers.reduce((s, m) => s + (targets[m.id] || 0), 0),
    [teamMembers, targets]
  );
  const attainmentPct =
    totalMonthlyTarget > 0
      ? Math.min(100, Math.round((totalSalesGenerated / totalMonthlyTarget) * 100))
      : 0;

  const filterBySearch = (rows: SalesMemberRow[]) => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
    );
  };

  const statusBadge = (status: SalesMemberRow['status']) => {
    if (status === 'Active') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (status === 'Pending') {
      return 'bg-amber-50 text-amber-800 border-amber-200';
    }
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const headingMeta: Record<
    SalesTeamDashboardTab,
    {title: string; subtitle: string; icon: React.ComponentType<{className?: string}>}
  > = {
    total: {
      title: '1. Total Team Members',
      subtitle: 'Complete directory of your sales organization and member status.',
      icon: Users,
    },
    active: {
      title: '2. Active Team Members',
      subtitle: 'Sales representatives currently active with live pipeline metrics.',
      icon: UserCheck,
    },
    pending: {
      title: '3. Pending Approval',
      subtitle: 'Pending sales member accounts, requirements, and proposals awaiting review.',
      icon: Clock,
    },
    inactive: {
      title: '4. Inactive Team Members',
      subtitle: 'Deactivated or paused sales accounts with quick reactivation controls.',
      icon: UserX,
    },
    revenue: {
      title: '5. Total Sales Generated',
      subtitle: 'Collected revenue, pending invoices, and rep-level sales contribution.',
      icon: DollarSign,
    },
    target: {
      title: '6. Monthly Sales Target',
      subtitle: 'Set monthly targets per sales representative and monitor goal attainment.',
      icon: Target,
    },
    performance: {
      title: '7. Team Performance',
      subtitle: 'Live comparison of calls, meetings, proposals, conversions, and revenue.',
      icon: TrendingUp,
    },
  };

  const currentMeta = headingMeta[activeTab];

  const renderMemberTable = (rows: SalesMemberRow[], emptyTitle: string, emptyDesc: string) => {
    const filtered = filterBySearch(rows);
    return (
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-sm font-bold text-slate-900">
            Team Directory ({filtered.length})
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, role, email..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState title={emptyTitle} description={emptyDesc} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[720px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3 px-5">Member</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Leads / Calls</th>
                  <th className="py-3 px-4">Converted Clients</th>
                  <th className="py-3 px-4">Sales Generated</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{m.name}</div>
                      <div className="text-[11px] text-slate-500">{m.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{m.role}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadge(
                          m.status
                        )}`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-slate-700">{m.calls}</td>
                    <td className="py-3.5 px-4 tabular-nums font-semibold text-teal-700">
                      {m.convertedClients}
                    </td>
                    <td className="py-3.5 px-4 tabular-nums font-bold text-emerald-700">
                      {moneyFmt(m.revenue)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {m.isManaged ? (
                        m.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => {
                              updateManagedUser(m.id, {status: 'Inactive'});
                              notify(`${m.name} marked Inactive`, 'info');
                            }}
                            className="px-3 py-1 text-[11px] font-semibold border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
                          >
                            Deactivate
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              updateManagedUser(m.id, {status: 'Active'});
                              notify(`${m.name} activated`, 'success');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                          >
                            <RotateCcw className="w-3 h-3" /> Activate
                          </button>
                        )
                      ) : (
                        <span className="text-[11px] text-slate-400">Core Role</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Sales Manager · My Team Dashboard"
        title={currentMeta.title}
        subtitle={currentMeta.subtitle}
      />

      {/* Shared Live KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Total Team Members</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {teamMembers.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Active Members</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {activeMembers.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Pending Approval</div>
          <div className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {totalPendingApprovals}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-500">Total Sales Generated</div>
          <div className="text-2xl font-bold text-teal-700 tabular-nums mt-1">
            {moneyFmt(totalSalesGenerated)}
          </div>
        </div>
      </div>

      {activeTab === 'total' &&
        renderMemberTable(
          teamMembers,
          'No sales team members found',
          'Try clearing your search or add sales users in Admin User Management.'
        )}

      {activeTab === 'active' &&
        renderMemberTable(
          activeMembers,
          'No active team members',
          'Activate a member from the Total or Inactive list to show them here.'
        )}

      {activeTab === 'inactive' &&
        renderMemberTable(
          inactiveMembers,
          'No inactive team members',
          'All sales team members are currently active.'
        )}

      {activeTab === 'pending' && (
        <div className="space-y-4">
          {pendingMembers.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
                Pending Team Accounts ({pendingMembers.length})
              </div>
              <div className="divide-y divide-slate-100">
                {pendingMembers.map((m) => (
                  <div
                    key={m.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">{m.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {m.role} · {m.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateManagedUser(m.id, {status: 'Active', lockedUntil: undefined});
                        notify(`${m.name} approved and activated`, 'success');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve Member
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
              Pending Requirements ({pendingRequirements.length})
            </div>
            {pendingRequirements.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No pending requirements"
                  description="All job requirements have been approved."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingRequirements.map((req) => (
                  <div
                    key={req.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {req.code} · {req.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {req.client} · {req.location} · AM: {req.accountManager}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateRequirement(req.id, {
                          status: 'Open',
                          managerApprovalStatus: 'Approved',
                          approvalDateTime: new Date().toISOString().slice(0, 16).replace('T', ' '),
                        });
                        notify(`${req.code} approved and opened`, 'success');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
              Pending Proposals &amp; Agreements ({pendingProposals.length})
            </div>
            {pendingProposals.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No pending proposals"
                  description="All client proposals and agreements are signed or reviewed."
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pendingProposals.map((p) => (
                  <div
                    key={p.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {p.code} · {p.company} — {p.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Owner: {p.owner} · Status: {p.status} · Value: {moneyFmt(p.value)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateProposalStatus(p.id, 'Signed');
                        notify(`${p.code} approved and marked Signed`, 'success');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Sign
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'revenue' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-5">
              <div className="text-xs font-medium text-emerald-800">Collected / Paid Revenue</div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {moneyFmt(totalSalesGenerated)}
              </div>
              <div className="text-[11px] text-emerald-700/80 mt-1">
                {paidInvoices.length} paid invoice(s)
              </div>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5">
              <div className="text-xs font-medium text-amber-800">Outstanding / Pending</div>
              <div className="text-2xl font-bold text-amber-800 tabular-nums mt-1">
                {moneyFmt(totalPendingRevenue)}
              </div>
              <div className="text-[11px] text-amber-800/80 mt-1">
                {unpaidInvoices.length} unpaid invoice(s)
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-600">Signed Proposals</div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {proposals.filter((p) => p.status === 'Signed').length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Across {clients.length} client account(s)
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
              Revenue by Sales Representative
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-5">Sales Representative</th>
                    <th className="py-3 px-4">Clients</th>
                    <th className="py-3 px-4">Proposals</th>
                    <th className="py-3 px-4">Paid Revenue</th>
                    <th className="py-3 px-5">Pending Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teamMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{m.name}</div>
                        <div className="text-[11px] text-slate-500">{m.role}</div>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-slate-700">
                        {m.convertedClients}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-slate-700">{m.proposals}</td>
                      <td className="py-3.5 px-4 tabular-nums font-bold text-emerald-700">
                        {moneyFmt(m.revenue)}
                      </td>
                      <td className="py-3.5 px-5 tabular-nums font-semibold text-amber-700">
                        {moneyFmt(m.pendingRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'target' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-slate-500">Team Monthly Sales Target</div>
                <div className="text-2xl font-bold text-slate-900 tabular-nums mt-0.5">
                  {moneyFmt(totalMonthlyTarget)}
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xs font-medium text-slate-500">
                  Achieved: <span className="font-bold text-emerald-700">{moneyFmt(totalSalesGenerated)}</span>
                </div>
                <div className="text-sm font-bold text-teal-700 tabular-nums mt-0.5">
                  {attainmentPct}% Attainment
                </div>
              </div>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 rounded-full transition-all"
                style={{width: `${attainmentPct}%`}}
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
              Individual Monthly Targets
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[700px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3 px-5">Sales Representative</th>
                    <th className="py-3 px-4">Monthly Target ($)</th>
                    <th className="py-3 px-4">Actual Revenue</th>
                    <th className="py-3 px-5">Attainment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teamMembers.map((m) => {
                    const targetVal = targets[m.id] || 0;
                    const pct =
                      targetVal > 0
                        ? Math.min(100, Math.round((m.revenue / targetVal) * 100))
                        : 0;
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="font-bold text-slate-900">{m.name}</div>
                          <div className="text-[11px] text-slate-500">{m.role}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            value={targetVal}
                            onChange={(e) => saveTarget(m.id, Number(e.target.value))}
                            className="w-36 px-3 py-1.5 text-xs tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                          />
                        </td>
                        <td className="py-3.5 px-4 tabular-nums font-bold text-emerald-700">
                          {moneyFmt(m.revenue)}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-teal-600 rounded-full transition-all"
                                style={{width: `${pct}%`}}
                              />
                            </div>
                            <span className="text-[11px] font-semibold tabular-nums text-slate-700">
                              {pct}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 border-b border-slate-200 text-sm font-bold text-slate-900">
            Sales Team Performance
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[780px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Sales Representative</th>
                  <th className="py-3.5 px-4">Monthly Target</th>
                  <th className="py-3.5 px-4">Calls / Leads</th>
                  <th className="py-3.5 px-4">Meetings</th>
                  <th className="py-3.5 px-4">Proposals</th>
                  <th className="py-3.5 px-4">Converted Clients</th>
                  <th className="py-3.5 px-4">Revenue</th>
                  <th className="py-3.5 px-5">Attainment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teamMembers.map((row) => {
                  const targetVal = targets[row.id] || 0;
                  const pct =
                    targetVal > 0 ? Math.round((row.revenue / targetVal) * 100) : 0;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">{row.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{row.role}</div>
                      </td>
                      <td className="py-4 px-4 tabular-nums font-medium text-slate-800">
                        {moneyFmt(targetVal)}
                      </td>
                      <td className="py-4 px-4 tabular-nums text-slate-700">{row.calls}</td>
                      <td className="py-4 px-4 tabular-nums text-slate-700">{row.meetings}</td>
                      <td className="py-4 px-4 tabular-nums text-slate-700">{row.proposals}</td>
                      <td className="py-4 px-4 tabular-nums font-bold text-teal-700">
                        {row.convertedClients}
                      </td>
                      <td className="py-4 px-4 tabular-nums font-bold text-emerald-700">
                        {moneyFmt(row.revenue)}
                      </td>
                      <td className="py-4 px-5 tabular-nums font-semibold text-slate-700">
                        {targetVal > 0 ? `${pct}%` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
