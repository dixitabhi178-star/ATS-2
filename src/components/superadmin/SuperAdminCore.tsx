import React, {useMemo, useState} from 'react';
import {
  Activity,
  ArrowRight,
  Briefcase,
  Building2,
  CreditCard,
  DollarSign,
  Edit2,
  KeyRound,
  Plus,
  Power,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  CompanyStatus,
  ManagedUser,
  ManagedUserRoleType,
  PlatformCompany,
  SubscriptionStatus,
} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {Modal, PageHeader} from '../shared/UIPrimitives';
import {computeTeamMemberStats} from '../../utils/teamMembers';

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

/* =====================================================================
 * STEP 2: SUPER ADMIN DASHBOARD OVERVIEW
 * ===================================================================== */
export function SuperAdminOverviewPage() {
  const {
    companies,
    managedUsers,
    candidates,
    clients,
    requirements,
    placements,
    invoices,
    auditLogs,
    setActiveSection,
  } = useAts();

  const teamStats = useMemo(
    () => computeTeamMemberStats(managedUsers),
    [managedUsers]
  );

  const totalAdmins = managedUsers.filter(
    (u) => u.status === 'Active' && (u.role === 'Admin' || u.role === 'Super Admin')
  ).length;
  const totalRecruiters = teamStats.recruitmentCount;
  const totalActiveJobs = requirements.filter((r) => r.status === 'Open').length;
  const totalRevenue = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
  const totalPendingPayments = invoices
    .filter((i) => i.status !== 'Paid')
    .reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);

  const stats = [
    {
      label: 'Total Companies',
      value: companies.length,
      icon: Building2,
      cls: 'bg-indigo-50/70 border-indigo-200/80 text-indigo-700',
      target: 'sa-companies' as const,
    },
    {
      label: 'Total Admins',
      value: totalAdmins,
      icon: ShieldCheck,
      cls: 'bg-violet-50/70 border-violet-200/80 text-violet-700',
      target: 'sa-users' as const,
    },
    {
      label: 'Total Team Members',
      value: teamStats.totalCount,
      icon: Users,
      cls: 'bg-sky-50/70 border-sky-200/80 text-sky-700',
      target: 'sa-users' as const,
    },
    {
      label: 'Recruitment Members',
      value: totalRecruiters,
      icon: UserCog,
      cls: 'bg-blue-50/70 border-blue-200/80 text-blue-700',
      target: 'sa-users' as const,
    },
    {
      label: 'Total Candidates',
      value: candidates.length,
      icon: UserCheck,
      cls: 'bg-emerald-50/70 border-emerald-200/80 text-emerald-700',
      target: 'my-candidates' as const,
    },
    {
      label: 'Total Clients',
      value: clients.length,
      icon: Building2,
      cls: 'bg-teal-50/70 border-teal-200/80 text-teal-700',
      target: 'sa-reports' as const,
    },
    {
      label: 'Total Active Jobs',
      value: totalActiveJobs,
      icon: Briefcase,
      cls: 'bg-amber-50/70 border-amber-200/80 text-amber-700',
      target: 'my-requirements' as const,
    },
    {
      label: 'Total Placements',
      value: placements.length,
      icon: UserCheck,
      cls: 'bg-green-50/70 border-green-200/80 text-green-700',
      target: 'my-placements' as const,
    },
    {
      label: 'Total Revenue',
      value: moneyFmt(totalRevenue),
      icon: DollarSign,
      cls: 'bg-emerald-50/80 border-emerald-200 text-emerald-800',
      target: 'sa-reports' as const,
    },
    {
      label: 'Total Pending Payments',
      value: moneyFmt(totalPendingPayments),
      icon: CreditCard,
      cls: 'bg-rose-50/70 border-rose-200/80 text-rose-700',
      target: 'sa-reports' as const,
    },
  ];

  const quickModules = [
    {
      title: 'Company Management',
      desc: 'Add companies, assign admins, manage subscriptions & status.',
      target: 'sa-companies' as const,
      icon: Building2,
    },
    {
      title: 'User Management',
      desc: 'Create Admin, Manager, Lead, Recruiter & Sales users.',
      target: 'sa-users' as const,
      icon: UserPlus,
    },
    {
      title: 'Roles & Permissions',
      desc: 'Create roles and control module-level view/add/edit/delete.',
      target: 'sa-roles' as const,
      icon: Shield,
    },
    {
      title: 'Global Reports',
      desc: 'Company, recruitment, sales, revenue & placement analytics.',
      target: 'sa-reports' as const,
      icon: Activity,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-6 py-6 sm:px-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold">
              Super Admin Control Center
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Platform Overview</h1>
            <p className="text-xs sm:text-sm text-white/75 max-w-2xl">
              Manage companies, users, role permissions, global performance reports, and system-wide configuration from one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('sa-companies')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Company
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('sa-users')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" /> Create User
            </button>
          </div>
        </div>
      </section>

      {/* 10 Exact Platform KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {stats.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveSection(card.target)}
              className={`text-left border rounded-2xl p-4 space-y-3 transition-all hover:shadow-xs ${card.cls}`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4 opacity-80" />
                <ArrowRight className="w-3.5 h-3.5 opacity-50" />
              </div>
              <div>
                <div className="text-2xl font-bold tabular-nums leading-none">{card.value}</div>
                <div className="text-xs font-semibold text-slate-800 mt-1.5">{card.label}</div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Quick Admin Modules + Live Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.title}
                type="button"
                onClick={() => setActiveSection(mod.target)}
                className="text-left bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{mod.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{mod.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  Open module <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Platform Activity</h2>
            <button
              type="button"
              onClick={() => setActiveSection('sa-settings')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Audit Logs
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No platform activity recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 truncate">
                      {log.recordLabel}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {log.module} · {log.actor}
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                    {log.timestamp}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 3: COMPANY MANAGEMENT
 * ===================================================================== */
export function CompanyManagementPage() {
  const {
    companies,
    managedUsers,
    subscriptionPlans,
    addCompany,
    updateCompany,
    toggleCompanyStatus,
    deleteCompany,
  } = useAts();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlatformCompany | null>(null);
  const [adminAssignTarget, setAdminAssignTarget] = useState<PlatformCompany | null>(null);
  const [subTarget, setSubTarget] = useState<PlatformCompany | null>(null);
  const [selectedAdminId, setSelectedAdminId] = useState('');

  const [form, setForm] = useState({
    name: '',
    industry: 'IT Staffing',
    domain: '',
    contactEmail: '',
    contactPhone: '',
    location: '',
    status: 'Active' as CompanyStatus,
    subscriptionPlanId: subscriptionPlans[0]?.id || 'plan-starter',
    billingCycle: 'Monthly' as 'Monthly' | 'Annual',
    subscriptionStatus: 'Active' as SubscriptionStatus,
    renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    maxUsers: 25,
  });

  const adminUsers = managedUsers.filter(
    (u) => u.role === 'Admin' || u.role === 'Super Admin' || u.role === 'Recruitment Manager'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) =>
      [c.name, c.industry, c.domain, c.contactEmail, c.location, c.assignedAdminName]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [companies, search]);

  const openAdd = () => {
    setEditing(null);
    const defaultPlan = subscriptionPlans[0];
    setForm({
      name: '',
      industry: 'IT Staffing',
      domain: '',
      contactEmail: '',
      contactPhone: '',
      location: '',
      status: 'Active',
      subscriptionPlanId: defaultPlan?.id || 'plan-starter',
      billingCycle: 'Monthly',
      subscriptionStatus: 'Active',
      renewalDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      maxUsers: defaultPlan?.maxUsers || 25,
    });
    setModalOpen(true);
  };

  const openEdit = (c: PlatformCompany) => {
    setEditing(c);
    setForm({
      name: c.name,
      industry: c.industry,
      domain: c.domain,
      contactEmail: c.contactEmail,
      contactPhone: c.contactPhone,
      location: c.location,
      status: c.status,
      subscriptionPlanId: c.subscriptionPlanId,
      billingCycle: c.billingCycle,
      subscriptionStatus: c.subscriptionStatus,
      renewalDate: c.renewalDate,
      maxUsers: c.maxUsers,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const plan = subscriptionPlans.find((p) => p.id === form.subscriptionPlanId);
    const payload = {
      ...form,
      name: form.name.trim(),
      subscriptionPlanName: plan?.name || 'Starter',
    };
    if (editing) {
      updateCompany(editing.id, payload);
    } else {
      addCompany({
        id: `cmp-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }
    setModalOpen(false);
  };

  const handleSaveAdminAssign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminAssignTarget) return;
    const admin = managedUsers.find((u) => u.id === selectedAdminId);
    updateCompany(adminAssignTarget.id, {
      assignedAdminId: admin?.id || '',
      assignedAdminName: admin?.name || '',
    });
    setAdminAssignTarget(null);
  };

  const handleSaveSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subTarget) return;
    const plan = subscriptionPlans.find((p) => p.id === form.subscriptionPlanId);
    updateCompany(subTarget.id, {
      subscriptionPlanId: form.subscriptionPlanId,
      subscriptionPlanName: plan?.name || 'Starter',
      billingCycle: form.billingCycle,
      subscriptionStatus: form.subscriptionStatus,
      renewalDate: form.renewalDate,
      maxUsers: plan?.maxUsers || form.maxUsers,
    });
    setSubTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Super Admin · Multi-Tenant"
        title="Company Management"
        subtitle="Add companies, assign company admins, manage subscriptions, and activate or deactivate tenants."
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add New Company
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies, domain, admin..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {filtered.length} total companies ·{' '}
          <strong className="text-emerald-700">
            {companies.filter((c) => c.status === 'Active').length} active
          </strong>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[900px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Company</th>
                <th className="py-3.5 px-4">Assigned Admin</th>
                <th className="py-3.5 px-4">Subscription</th>
                <th className="py-3.5 px-4">Renewal</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No companies added yet. Click &ldquo;Add New Company&rdquo; to create your first company.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {c.industry} · {c.location || c.domain || c.contactEmail || '—'}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium text-slate-800">
                        {c.assignedAdminName || 'Unassigned'}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAdminAssignTarget(c);
                          setSelectedAdminId(c.assignedAdminId || '');
                        }}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline mt-0.5"
                      >
                        Assign Admin
                      </button>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900">
                        {c.subscriptionPlanName} ({c.billingCycle})
                      </div>
                      <span
                        className={`inline-flex mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          c.subscriptionStatus === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : c.subscriptionStatus === 'Trial'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {c.subscriptionStatus}
                      </span>
                    </td>
                    <td className="py-4 px-4 tabular-nums text-slate-600">{c.renewalDate}</td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          c.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSubTarget(c);
                            setForm((prev) => ({
                              ...prev,
                              subscriptionPlanId: c.subscriptionPlanId,
                              billingCycle: c.billingCycle,
                              subscriptionStatus: c.subscriptionStatus,
                              renewalDate: c.renewalDate,
                              maxUsers: c.maxUsers,
                            }));
                          }}
                          className="px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"
                          title="Manage Subscription"
                        >
                          Plan
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                          title="Edit Company"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCompanyStatus(c.id)}
                          className={`p-1.5 rounded-lg ${
                            c.status === 'Active'
                              ? 'text-amber-700 hover:bg-amber-50'
                              : 'text-emerald-700 hover:bg-emerald-50'
                          }`}
                          title={c.status === 'Active' ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCompany(c.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete Company"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Company Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Company Details' : 'Add New Company'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div className="sm:col-span-2">
            <label className={labelCls}>Company Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              placeholder="e.g. Acme Staffing Corp"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Industry</label>
            <input
              value={form.industry}
              onChange={(e) => setForm({...form, industry: e.target.value})}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Domain</label>
            <input
              value={form.domain}
              onChange={(e) => setForm({...form, domain: e.target.value})}
              placeholder="acme.com"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Contact Email</label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({...form, contactEmail: e.target.value})}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Contact Phone</label>
            <input
              value={form.contactPhone}
              onChange={(e) => setForm({...form, contactPhone: e.target.value})}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Location</label>
            <input
              value={form.location}
              onChange={(e) => setForm({...form, location: e.target.value})}
              placeholder="City, State"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Subscription Plan</label>
            <select
              value={form.subscriptionPlanId}
              onChange={(e) => setForm({...form, subscriptionPlanId: e.target.value})}
              className={inputCls}
            >
              {subscriptionPlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (${p.monthlyPrice}/mo)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value as CompanyStatus})}
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              {editing ? 'Save Changes' : 'Add Company'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Company Admin Modal */}
      <Modal
        open={!!adminAssignTarget}
        onClose={() => setAdminAssignTarget(null)}
        title={`Assign Admin — ${adminAssignTarget?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveAdminAssign} className="space-y-4 text-xs">
          <div>
            <label className={labelCls}>Select Company Admin</label>
            <select
              value={selectedAdminId}
              onChange={(e) => setSelectedAdminId(e.target.value)}
              className={inputCls}
            >
              <option value="">Unassigned</option>
              {adminUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role} · {u.email})
                </option>
              ))}
            </select>
            {adminUsers.length === 0 && (
              <p className="text-[11px] text-amber-700 mt-1.5">
                Tip: Create an Admin user in User Management first to assign them here.
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdminAssignTarget(null)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Save Admin
            </button>
          </div>
        </form>
      </Modal>

      {/* Manage Subscription Modal */}
      <Modal
        open={!!subTarget}
        onClose={() => setSubTarget(null)}
        title={`Manage Subscription — ${subTarget?.name || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveSub} className="space-y-3.5 text-xs">
          <div>
            <label className={labelCls}>Plan</label>
            <select
              value={form.subscriptionPlanId}
              onChange={(e) => setForm({...form, subscriptionPlanId: e.target.value})}
              className={inputCls}
            >
              {subscriptionPlans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ${p.monthlyPrice}/mo · {p.maxUsers} users
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Billing Cycle</label>
              <select
                value={form.billingCycle}
                onChange={(e) =>
                  setForm({...form, billingCycle: e.target.value as 'Monthly' | 'Annual'})
                }
                className={inputCls}
              >
                <option value="Monthly">Monthly</option>
                <option value="Annual">Annual</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Subscription Status</label>
              <select
                value={form.subscriptionStatus}
                onChange={(e) =>
                  setForm({...form, subscriptionStatus: e.target.value as SubscriptionStatus})
                }
                className={inputCls}
              >
                <option value="Active">Active</option>
                <option value="Trial">Trial</option>
                <option value="Suspended">Suspended</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>Renewal Date</label>
            <input
              type="date"
              value={form.renewalDate}
              onChange={(e) => setForm({...form, renewalDate: e.target.value})}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSubTarget(null)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              Update Subscription
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * STEP 4: USER MANAGEMENT
 * ===================================================================== */
const QUICK_USER_ROLES: ManagedUserRoleType[] = [
  'Admin',
  'Recruitment Manager',
  'Team Lead',
  'Recruiter',
  'Sales Manager',
  'Sales User',
];

export function UserManagementPage() {
  const {
    managedUsers,
    companies,
    customRoles,
    addManagedUser,
    updateManagedUser,
    toggleManagedUserStatus,
    resetManagedUserPassword,
    deleteManagedUser,
  } = useAts();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [pwTarget, setPwTarget] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'Recruiter' as string,
    roleId: 'recruiter',
    department: 'Recruitment' as 'Recruitment' | 'Sales',
    companyId: '',
    status: 'Active' as ManagedUser['status'],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      if (!q) return true;
      return [u.name, u.email, u.role, u.companyName, u.department]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [managedUsers, search, roleFilter]);

  const openCreateForRole = (roleName: string) => {
    const matchedRole = customRoles.find(
      (r) =>
        r.name.toLowerCase() === roleName.toLowerCase() ||
        (roleName === 'Sales User' && r.name === 'Sales')
    );
    const dept =
      roleName.toLowerCase().includes('sales') || matchedRole?.department === 'Sales'
        ? 'Sales'
        : 'Recruitment';
    setEditing(null);
    setForm({
      name: '',
      email: '',
      phone: '',
      password: 'Password@123',
      role: roleName,
      roleId: matchedRole?.id || (dept === 'Sales' ? 'sales' : 'recruiter'),
      department: dept,
      companyId: companies[0]?.id || '',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (u: ManagedUser) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      phone: u.phone,
      password: u.password,
      role: u.role,
      roleId: u.roleId,
      department: u.department,
      companyId: u.companyId || '',
      status: u.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const company = companies.find((c) => c.id === form.companyId);
    const matchedRole = customRoles.find((r) => r.id === form.roleId);
    const payload = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      password: form.password || 'Password@123',
      role: matchedRole?.name || form.role,
      roleId: form.roleId,
      department: matchedRole?.department || form.department,
      companyId: company?.id || '',
      companyName: company?.name || '',
      status: form.status,
    };
    if (editing) {
      updateManagedUser(editing.id, payload);
    } else {
      addManagedUser({
        id: `usr-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }
    setModalOpen(false);
  };

  const handleResetPw = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwTarget || !newPassword.trim()) return;
    resetManagedUserPassword(pwTarget.id, newPassword.trim());
    setPwTarget(null);
    setNewPassword('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Super Admin · Accounts"
        title="User Management"
        subtitle="Create and manage Admin, Recruitment Manager, Team Lead, Recruiter, Sales Manager, and Sales users."
      />

      {/* Quick Create Role Action Strip */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Quick Create User by Role
        </div>
        <div className="flex flex-wrap gap-2">
          {QUICK_USER_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => openCreateForRole(r)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg border border-indigo-200/70 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Create {r}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, role, company..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
        >
          <option value="All">All Roles</option>
          {customRoles.map((r) => (
            <option key={r.id} value={r.name}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[860px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">User</th>
                <th className="py-3.5 px-4">Role &amp; Department</th>
                <th className="py-3.5 px-4">Company</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Last Login</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No users created yet. Use any &ldquo;Create …&rdquo; button above to add users.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900">{u.name}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">{u.email}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900">{u.role}</div>
                      <div className="text-[11px] text-slate-500">{u.department}</div>
                    </td>
                    <td className="py-4 px-4 text-slate-700">{u.companyName || 'Global'}</td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                          u.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-slate-500">{u.lastLogin || 'Never'}</td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(u)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                          title="Edit User"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPwTarget(u);
                            setNewPassword('');
                          }}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="Reset Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleManagedUserStatus(u.id)}
                          className={`p-1.5 rounded-lg ${
                            u.status === 'Active'
                              ? 'text-amber-700 hover:bg-amber-50'
                              : 'text-emerald-700 hover:bg-emerald-50'
                          }`}
                          title={u.status === 'Active' ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteManagedUser(u.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete User"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit User Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit User Details' : `Create ${form.role}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div className="sm:col-span-2">
            <label className={labelCls}>Full Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Email Address *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Phone Number</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({...form, phone: e.target.value})}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Assign Role &amp; Permissions</label>
            <select
              value={form.roleId}
              onChange={(e) => {
                const picked = customRoles.find((r) => r.id === e.target.value);
                setForm({
                  ...form,
                  roleId: e.target.value,
                  role: picked?.name || form.role,
                  department: picked?.department || form.department,
                });
              }}
              className={inputCls}
            >
              {customRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.department})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Company</label>
            <select
              value={form.companyId}
              onChange={(e) => setForm({...form, companyId: e.target.value})}
              className={inputCls}
            >
              <option value="">Global / All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {!editing && (
            <div>
              <label className={labelCls}>Initial Password *</label>
              <input
                required
                value={form.password}
                onChange={(e) => setForm({...form, password: e.target.value})}
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div>
            <label className={labelCls}>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value as 'Active' | 'Inactive'})}
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              {editing ? 'Save Changes' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={!!pwTarget}
        onClose={() => setPwTarget(null)}
        title={`Reset Password — ${pwTarget?.name || ''}`}
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleResetPw} className="space-y-4 text-xs">
          <div>
            <label className={labelCls}>New Password *</label>
            <input
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPwTarget(null)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Reset Password
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
