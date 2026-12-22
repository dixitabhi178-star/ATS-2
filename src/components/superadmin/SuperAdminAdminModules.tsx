import React, {useMemo, useState} from 'react';
import {
  BarChart3,
  Bell,
  Check,
  CreditCard,
  Download,
  Lock,
  Mail,
  Plus,
  Save,
  Search,
  Settings,
  Shield,
  Trash2,
} from 'lucide-react';
import {CustomRole, Department, ModulePermission, SubscriptionPlan} from '../../types/ats';
import {PLATFORM_MODULES, useAts} from '../../context/AtsContext';
import {exportCsv, Modal, PageHeader} from '../shared/UIPrimitives';

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;
const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

/* =====================================================================
 * STEP 5: ROLE & PERMISSION MANAGEMENT
 * ===================================================================== */
const DASHBOARD_OPTIONS: CustomRole['dashboardAccess'][] = [
  'Super Admin Dashboard',
  'Admin Dashboard',
  'Recruitment Manager Dashboard',
  'Team Lead Dashboard',
  'Recruiter Dashboard',
  'Sales Manager Dashboard',
  'Sales Dashboard',
];

export function RolePermissionPage() {
  const {customRoles, addCustomRole, updateCustomRole, deleteCustomRole} = useAts();
  const [selectedId, setSelectedId] = useState(customRoles[0]?.id || 'super-admin');
  const [createOpen, setCreateOpen] = useState(false);
  const [newRole, setNewRole] = useState({
    name: '',
    description: '',
    department: 'Recruitment' as Department,
    dashboardAccess: 'Recruiter Dashboard' as CustomRole['dashboardAccess'],
  });

  const activeRole = customRoles.find((r) => r.id === selectedId) || customRoles[0];

  const togglePerm = (
    moduleKey: string,
    field: keyof Pick<ModulePermission, 'enabled' | 'canView' | 'canAdd' | 'canEdit' | 'canDelete'>
  ) => {
    if (!activeRole) return;
    const updated = activeRole.permissions.map((p) => {
      if (p.moduleKey !== moduleKey) return p;
      const nextVal = !p[field];
      if (field === 'enabled' && !nextVal) {
        return {...p, enabled: false, canView: false, canAdd: false, canEdit: false, canDelete: false};
      }
      if (field === 'enabled' && nextVal) {
        return {...p, enabled: true, canView: true};
      }
      return {...p, [field]: nextVal, enabled: nextVal ? true : p.enabled};
    });
    updateCustomRole(activeRole.id, {permissions: updated});
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRole.name.trim()) return;
    const id = `role-${Date.now()}`;
    addCustomRole({
      id,
      name: newRole.name.trim(),
      description: newRole.description.trim() || 'Custom platform role',
      department: newRole.department,
      dashboardAccess: newRole.dashboardAccess,
      isSystem: false,
      permissions: PLATFORM_MODULES.map((m) => ({
        moduleKey: m.key,
        moduleLabel: m.label,
        enabled: m.key === 'dashboard',
        canView: m.key === 'dashboard',
        canAdd: false,
        canEdit: false,
        canDelete: false,
      })),
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setSelectedId(id);
    setCreateOpen(false);
    setNewRole({
      name: '',
      description: '',
      department: 'Recruitment',
      dashboardAccess: 'Recruiter Dashboard',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Super Admin · Access Control"
        title="Role & Permission Management"
        subtitle="Create roles, assign module access, control view/add/edit/delete permissions, and configure dashboard access."
        action={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Create Role
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Role List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1">
            Platform Roles ({customRoles.length})
          </div>
          {customRoles.map((r) => {
            const active = activeRole?.id === r.id;
            const enabledCount = r.permissions.filter((p) => p.enabled).length;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors ${
                  active
                    ? 'bg-indigo-50/80 border-indigo-200 text-indigo-900'
                    : 'bg-white border-transparent hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold truncate">{r.name}</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {enabledCount} modules
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">{r.dashboardAccess}</div>
              </button>
            );
          })}
        </div>

        {/* Right: Permission Matrix */}
        {activeRole && (
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-base font-bold text-slate-900">{activeRole.name}</h2>
                  {activeRole.isSystem && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      System Role
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">{activeRole.description}</p>
              </div>
              {!activeRole.isSystem && (
                <button
                  type="button"
                  onClick={() => deleteCustomRole(activeRole.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-rose-600 border border-rose-200 rounded-lg hover:bg-rose-50"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Role
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Control Dashboard Access</label>
                <select
                  value={activeRole.dashboardAccess}
                  onChange={(e) =>
                    updateCustomRole(activeRole.id, {
                      dashboardAccess: e.target.value as CustomRole['dashboardAccess'],
                    })
                  }
                  className={inputCls}
                >
                  {DASHBOARD_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Department</label>
                <select
                  value={activeRole.department}
                  onChange={(e) =>
                    updateCustomRole(activeRole.id, {department: e.target.value as Department})
                  }
                  className={inputCls}
                >
                  <option value="Recruitment">Recruitment</option>
                  <option value="Sales">Sales</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse min-w-[560px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Module</th>
                    <th className="py-3 px-3 text-center">Access</th>
                    <th className="py-3 px-3 text-center">View</th>
                    <th className="py-3 px-3 text-center">Add</th>
                    <th className="py-3 px-3 text-center">Edit</th>
                    <th className="py-3 px-3 text-center">Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeRole.permissions.map((perm) => (
                    <tr key={perm.moduleKey} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-semibold text-slate-800">
                        {perm.moduleLabel}
                      </td>
                      {(['enabled', 'canView', 'canAdd', 'canEdit', 'canDelete'] as const).map(
                        (field) => (
                          <td key={field} className="py-2.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={perm[field]}
                              onChange={() => togglePerm(perm.moduleKey, field)}
                              className="w-4 h-4 accent-indigo-600 cursor-pointer"
                            />
                          </td>
                        )
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Custom Role"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
          <div>
            <label className={labelCls}>Role Name *</label>
            <input
              required
              value={newRole.name}
              onChange={(e) => setNewRole({...newRole, name: e.target.value})}
              placeholder="e.g. Operations Coordinator"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input
              value={newRole.description}
              onChange={(e) => setNewRole({...newRole, description: e.target.value})}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Department</label>
              <select
                value={newRole.department}
                onChange={(e) =>
                  setNewRole({...newRole, department: e.target.value as Department})
                }
                className={inputCls}
              >
                <option value="Recruitment">Recruitment</option>
                <option value="Sales">Sales</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Dashboard Access</label>
              <select
                value={newRole.dashboardAccess}
                onChange={(e) =>
                  setNewRole({
                    ...newRole,
                    dashboardAccess: e.target.value as CustomRole['dashboardAccess'],
                  })
                }
                className={inputCls}
              >
                {DASHBOARD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Create Role
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * STEP 6: GLOBAL REPORTS
 * ===================================================================== */
const REPORT_TABS = [
  'Company Performance',
  'Recruitment Performance',
  'Sales Performance',
  'Revenue Reports',
  'Placement Reports',
  'User Activity Reports',
] as const;

export function GlobalReportsPage() {
  const {
    companies,
    managedUsers,
    requirements,
    candidates,
    submissions,
    interviews,
    placements,
    leads,
    clients,
    deals,
    invoices,
    auditLogs,
    notify,
  } = useAts();

  const [tab, setTab] = useState<(typeof REPORT_TABS)[number]>('Company Performance');

  const exportCurrent = () => {
    const rows =
      tab === 'Company Performance'
        ? companies.map((c) => ({
            Company: c.name,
            Status: c.status,
            Plan: c.subscriptionPlanName,
            SubscriptionStatus: c.subscriptionStatus,
            Admin: c.assignedAdminName || 'Unassigned',
            Renewal: c.renewalDate,
          }))
        : tab === 'Recruitment Performance'
        ? requirements.map((r) => ({
            Code: r.code,
            Title: r.title,
            Client: r.client,
            Status: r.status,
            Submissions: submissions.filter((s) => s.reqCode === r.code).length,
          }))
        : tab === 'Sales Performance'
        ? clients.map((c) => ({
            Client: c.companyName,
            Owner: c.owner,
            MSA: c.msaStatus,
            RevenueYTD: c.totalRevenueYtd,
          }))
        : tab === 'Revenue Reports'
        ? invoices.map((i) => ({
            Invoice: i.invoiceNo,
            Client: i.client,
            Amount: i.totalPayable || i.amount,
            Status: i.status,
            DueDate: i.dueDate,
          }))
        : tab === 'Placement Reports'
        ? placements.map((p) => ({
            Candidate: p.candidateName,
            Client: p.client,
            Role: p.reqTitle,
            StartDate: p.startDate,
            Margin: p.totalProjectedMargin,
          }))
        : auditLogs.map((l) => ({
            Module: l.module,
            Action: l.action,
            Record: l.recordLabel,
            Actor: l.actor,
            Time: l.timestamp,
          }));

    exportCsv(`super-admin-${tab.toLowerCase().replace(/\s+/g, '-')}.csv`, rows);
    notify(`${tab} exported to CSV`, 'success');
  };

  const paidRevenue = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
  const pendingRevenue = invoices
    .filter((i) => i.status !== 'Paid')
    .reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Super Admin · Analytics"
        title="Global Reports"
        subtitle="Cross-platform performance across companies, recruitment, sales, revenue, placements, and user activity."
        action={
          <button
            type="button"
            onClick={exportCurrent}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {REPORT_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors ${
              tab === t
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-600" />
          {tab}
        </h2>

        {tab === 'Company Performance' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Companies</div>
              <div className="text-2xl font-bold tabular-nums mt-1">{companies.length}</div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Active Companies</div>
              <div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">
                {companies.filter((c) => c.status === 'Active').length}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Active Subscriptions</div>
              <div className="text-2xl font-bold tabular-nums text-indigo-700 mt-1">
                {companies.filter((c) => c.subscriptionStatus === 'Active').length}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Platform Users</div>
              <div className="text-2xl font-bold tabular-nums mt-1">{managedUsers.length}</div>
            </div>
          </div>
        )}

        {tab === 'Recruitment Performance' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Active Jobs</div>
              <div className="text-2xl font-bold tabular-nums mt-1">
                {requirements.filter((r) => r.status === 'Open').length}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Candidates</div>
              <div className="text-2xl font-bold tabular-nums mt-1">{candidates.length}</div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Submissions</div>
              <div className="text-2xl font-bold tabular-nums text-indigo-700 mt-1">
                {submissions.length}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Interviews</div>
              <div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">
                {interviews.length}
              </div>
            </div>
          </div>
        )}

        {tab === 'Sales Performance' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Leads</div>
              <div className="text-2xl font-bold tabular-nums mt-1">{leads.length}</div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Clients</div>
              <div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">
                {clients.length}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Active Deals</div>
              <div className="text-2xl font-bold tabular-nums text-indigo-700 mt-1">
                {deals.length}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Deal Pipeline Value</div>
              <div className="text-2xl font-bold tabular-nums mt-1">
                {moneyFmt(deals.reduce((s, d) => s + d.value, 0))}
              </div>
            </div>
          </div>
        )}

        {tab === 'Revenue Reports' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Collected Revenue</div>
              <div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">
                {moneyFmt(paidRevenue)}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Pending Payments</div>
              <div className="text-2xl font-bold tabular-nums text-rose-700 mt-1">
                {moneyFmt(pendingRevenue)}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">Total Invoices</div>
              <div className="text-2xl font-bold tabular-nums mt-1">{invoices.length}</div>
            </div>
          </div>
        )}

        {tab === 'Placement Reports' && (
          placements.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">No placements recorded yet.</div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Candidate</th>
                    <th className="py-2.5 px-4">Client</th>
                    <th className="py-2.5 px-4">Role</th>
                    <th className="py-2.5 px-4">Start Date</th>
                    <th className="py-2.5 px-4 text-right">Projected Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {placements.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-semibold">{p.candidateName}</td>
                      <td className="py-2.5 px-4">{p.client}</td>
                      <td className="py-2.5 px-4">{p.reqTitle}</td>
                      <td className="py-2.5 px-4 tabular-nums">{p.startDate}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-semibold text-emerald-700">
                        {moneyFmt(p.totalProjectedMargin)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {tab === 'User Activity Reports' && (
          auditLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">No user activity logged yet.</div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Module</th>
                    <th className="py-2.5 px-4">Action</th>
                    <th className="py-2.5 px-4">Record</th>
                    <th className="py-2.5 px-4">User</th>
                    <th className="py-2.5 px-4 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.slice(0, 30).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-4 font-semibold">{log.module}</td>
                      <td className="py-2.5 px-4">{log.action}</td>
                      <td className="py-2.5 px-4">{log.recordLabel}</td>
                      <td className="py-2.5 px-4">{log.actor}</td>
                      <td className="py-2.5 px-4 text-right text-slate-500">{log.timestamp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 7: SYSTEM SETTINGS
 * ===================================================================== */
const SETTINGS_TABS = [
  {id: 'general', label: 'General Settings', icon: Settings},
  {id: 'email', label: 'Email Configuration', icon: Mail},
  {id: 'notifications', label: 'Notification Settings', icon: Bell},
  {id: 'plans', label: 'Subscription Plans', icon: CreditCard},
  {id: 'payment', label: 'Payment Settings', icon: CreditCard},
  {id: 'security', label: 'Security Settings', icon: Lock},
  {id: 'audit', label: 'Audit Logs', icon: Shield},
] as const;

export function SystemSettingsPage() {
  const {
    platformSettings,
    updatePlatformSettings,
    subscriptionPlans,
    addSubscriptionPlan,
    deleteSubscriptionPlan,
    auditLogs,
  } = useAts();

  const [tab, setTab] = useState<(typeof SETTINGS_TABS)[number]['id']>('general');
  const [general, setGeneral] = useState(platformSettings.general);
  const [email, setEmail] = useState(platformSettings.email);
  const [notifications, setNotifications] = useState(platformSettings.notifications);
  const [payment, setPayment] = useState(platformSettings.payment);
  const [security, setSecurity] = useState(platformSettings.security);
  const [auditSearch, setAuditSearch] = useState('');
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [newPlan, setNewPlan] = useState({
    name: '',
    monthlyPrice: 149,
    annualPrice: 1490,
    maxUsers: 25,
    maxJobs: 100,
    features: 'Core ATS, Pipeline, Email Support',
  });

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((l) =>
      [l.module, l.action, l.recordLabel, l.actor].join(' ').toLowerCase().includes(q)
    );
  }, [auditLogs, auditSearch]);

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlan.name.trim()) return;
    addSubscriptionPlan({
      id: `plan-${Date.now()}`,
      name: newPlan.name.trim(),
      monthlyPrice: Number(newPlan.monthlyPrice) || 0,
      annualPrice: Number(newPlan.annualPrice) || 0,
      maxUsers: Number(newPlan.maxUsers) || 10,
      maxJobs: Number(newPlan.maxJobs) || 25,
      features: newPlan.features.split(',').map((s) => s.trim()).filter(Boolean),
      active: true,
    });
    setPlanModalOpen(false);
    setNewPlan({
      name: '',
      monthlyPrice: 149,
      annualPrice: 1490,
      maxUsers: 25,
      maxJobs: 100,
      features: 'Core ATS, Pipeline, Email Support',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Super Admin · Configuration"
        title="System Settings"
        subtitle="Configure general preferences, email, notifications, subscription plans, payments, security, and audit logs."
      />

      <div className="flex flex-wrap gap-2">
        {SETTINGS_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors ${
                tab === t.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        {tab === 'general' && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Platform Name</label>
                <input
                  value={general.platformName}
                  onChange={(e) => setGeneral({...general, platformName: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Support Email</label>
                <input
                  type="email"
                  value={general.supportEmail}
                  onChange={(e) => setGeneral({...general, supportEmail: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Default Time Zone</label>
                <select
                  value={general.defaultTimeZone}
                  onChange={(e) => setGeneral({...general, defaultTimeZone: e.target.value})}
                  className={inputCls}
                >
                  <option>Eastern Time (ET)</option>
                  <option>Central Time (CT)</option>
                  <option>Mountain Time (MT)</option>
                  <option>Pacific Time (PT)</option>
                  <option>UTC</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Default Currency</label>
                <select
                  value={general.defaultCurrency}
                  onChange={(e) => setGeneral({...general, defaultCurrency: e.target.value})}
                  className={inputCls}
                >
                  <option>USD</option>
                  <option>EUR</option>
                  <option>GBP</option>
                  <option>INR</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={general.maintenanceMode}
                onChange={(e) => setGeneral({...general, maintenanceMode: e.target.checked})}
              />
              Enable Maintenance Mode
            </label>
            <button
              type="button"
              onClick={() => updatePlatformSettings({general})}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Save className="w-3.5 h-3.5" /> Save General Settings
            </button>
          </div>
        )}

        {tab === 'email' && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>SMTP Host</label>
                <input
                  value={email.smtpHost}
                  onChange={(e) => setEmail({...email, smtpHost: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>SMTP Port</label>
                <input
                  value={email.smtpPort}
                  onChange={(e) => setEmail({...email, smtpPort: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Sender Name</label>
                <input
                  value={email.senderName}
                  onChange={(e) => setEmail({...email, senderName: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Sender Email</label>
                <input
                  type="email"
                  value={email.senderEmail}
                  onChange={(e) => setEmail({...email, senderEmail: e.target.value})}
                  className={inputCls}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={email.useTls}
                onChange={(e) => setEmail({...email, useTls: e.target.checked})}
              />
              Use TLS Encryption
            </label>
            <button
              type="button"
              onClick={() => updatePlatformSettings({email})}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Save className="w-3.5 h-3.5" /> Save Email Configuration
            </button>
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-3 max-w-xl">
            {(
              [
                ['newCompanyAlert', 'New company registered alerts'],
                ['userCreatedAlert', 'User account created alerts'],
                ['jobApprovalAlert', 'Job requirement approval alerts'],
                ['submissionAlert', 'Candidate submission alerts'],
                ['interviewReminder', 'Interview schedule reminders'],
                ['paymentAlert', 'Invoice & payment status alerts'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 px-4 py-3 border border-slate-200 rounded-xl text-xs cursor-pointer hover:bg-slate-50"
              >
                <span className="font-medium text-slate-800">{label}</span>
                <input
                  type="checkbox"
                  checked={notifications[key]}
                  onChange={(e) =>
                    setNotifications({...notifications, [key]: e.target.checked})
                  }
                  className="w-4 h-4 accent-indigo-600"
                />
              </label>
            ))}
            <button
              type="button"
              onClick={() => updatePlatformSettings({notifications})}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 mt-2"
            >
              <Save className="w-3.5 h-3.5" /> Save Notification Settings
            </button>
          </div>
        )}

        {tab === 'plans' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Manage platform subscription tiers available to companies.
              </div>
              <button
                type="button"
                onClick={() => setPlanModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" /> Add Plan
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {subscriptionPlans.map((p: SubscriptionPlan) => (
                <div
                  key={p.id}
                  className="border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">{p.name}</h3>
                      <button
                        type="button"
                        onClick={() => deleteSubscriptionPlan(p.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        title="Delete Plan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-2xl font-bold tabular-nums text-indigo-700">
                      ${p.monthlyPrice}
                      <span className="text-xs font-normal text-slate-500"> / mo</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Up to {p.maxUsers} users · {p.maxJobs} jobs
                    </div>
                    <ul className="space-y-1.5 pt-2 text-xs text-slate-600">
                      {p.features.map((f) => (
                        <li key={f} className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'payment' && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Payment Gateway</label>
                <select
                  value={payment.gateway}
                  onChange={(e) =>
                    setPayment({
                      ...payment,
                      gateway: e.target.value as typeof payment.gateway,
                    })
                  }
                  className={inputCls}
                >
                  <option>Stripe</option>
                  <option>Razorpay</option>
                  <option>PayPal</option>
                  <option>Bank Wire</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Currency</label>
                <input
                  value={payment.currency}
                  onChange={(e) => setPayment({...payment, currency: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Tax Rate (%)</label>
                <input
                  type="number"
                  value={payment.taxRate}
                  onChange={(e) => setPayment({...payment, taxRate: Number(e.target.value)})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Invoice Prefix</label>
                <input
                  value={payment.invoicePrefix}
                  onChange={(e) => setPayment({...payment, invoicePrefix: e.target.value})}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Payment Terms (Days)</label>
                <input
                  type="number"
                  value={payment.paymentTermsDays}
                  onChange={(e) =>
                    setPayment({...payment, paymentTermsDays: Number(e.target.value)})
                  }
                  className={inputCls}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => updatePlatformSettings({payment})}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Save className="w-3.5 h-3.5" /> Save Payment Settings
            </button>
          </div>
        )}

        {tab === 'security' && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Minimum Password Length</label>
                <input
                  type="number"
                  min={6}
                  value={security.minPasswordLength}
                  onChange={(e) =>
                    setSecurity({...security, minPasswordLength: Number(e.target.value)})
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Session Timeout (Minutes)</label>
                <input
                  type="number"
                  min={5}
                  value={security.sessionTimeoutMinutes}
                  onChange={(e) =>
                    setSecurity({...security, sessionTimeoutMinutes: Number(e.target.value)})
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Max Login Attempts</label>
                <input
                  type="number"
                  min={3}
                  value={security.maxLoginAttempts}
                  onChange={(e) =>
                    setSecurity({...security, maxLoginAttempts: Number(e.target.value)})
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>IP Allowlist (Optional)</label>
                <input
                  value={security.ipAllowlist}
                  onChange={(e) => setSecurity({...security, ipAllowlist: e.target.value})}
                  placeholder="Comma-separated CIDRs"
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={security.requireTwoFactor}
                onChange={(e) =>
                  setSecurity({...security, requireTwoFactor: e.target.checked})
                }
              />
              Require Two-Factor Authentication (2FA) for Admins
            </label>
            <button
              type="button"
              onClick={() => updatePlatformSettings({security})}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Save className="w-3.5 h-3.5" /> Save Security Settings
            </button>
          </div>
        )}

        {tab === 'audit' && (
          <div className="space-y-4">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Filter logs by module, action, user..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl"
              />
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Module</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Record</th>
                    <th className="py-3 px-4">Actor</th>
                    <th className="py-3 px-4 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-400">
                        No audit logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-4 font-semibold text-slate-800">{log.module}</td>
                        <td className="py-2.5 px-4">{log.action}</td>
                        <td className="py-2.5 px-4">{log.recordLabel}</td>
                        <td className="py-2.5 px-4 text-slate-600">{log.actor}</td>
                        <td className="py-2.5 px-4 text-right text-slate-400">{log.timestamp}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title="Add Subscription Plan"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddPlan} className="space-y-3.5 text-xs">
          <div>
            <label className={labelCls}>Plan Name *</label>
            <input
              required
              value={newPlan.name}
              onChange={(e) => setNewPlan({...newPlan, name: e.target.value})}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Monthly Price ($)</label>
              <input
                type="number"
                value={newPlan.monthlyPrice}
                onChange={(e) =>
                  setNewPlan({...newPlan, monthlyPrice: Number(e.target.value)})
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Annual Price ($)</label>
              <input
                type="number"
                value={newPlan.annualPrice}
                onChange={(e) =>
                  setNewPlan({...newPlan, annualPrice: Number(e.target.value)})
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Max Users</label>
              <input
                type="number"
                value={newPlan.maxUsers}
                onChange={(e) =>
                  setNewPlan({...newPlan, maxUsers: Number(e.target.value)})
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Max Jobs</label>
              <input
                type="number"
                value={newPlan.maxJobs}
                onChange={(e) =>
                  setNewPlan({...newPlan, maxJobs: Number(e.target.value)})
                }
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Features (comma-separated)</label>
            <input
              value={newPlan.features}
              onChange={(e) => setNewPlan({...newPlan, features: e.target.value})}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Save Plan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
