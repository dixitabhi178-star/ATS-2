import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Coins,
  DollarSign,
  Edit2,
  FileUp,
  GitBranch,
  KeyRound,
  Layers,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Unlock,
  UserCheck,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import {
  Department,
  DepartmentRecord,
  DesignationPermissions,
  DesignationRecord,
  ManagedUser,
} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {Modal, PageHeader} from '../shared/UIPrimitives';
import {AddRequirementModal} from '../shared/AddRequirementModal';
import {BulkAddEmployeesModal} from './BulkAddEmployeesModal';

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';
const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;

/* =====================================================================
 * ADMIN DASHBOARD OVERVIEW — 15 REAL-TIME KPIS
 * ===================================================================== */
export function AdminOverviewPage() {
  const {
    managedUsers,
    requirements,
    candidates,
    interviews,
    placements,
    clients,
    invoices,
    approvals,
    auditLogs,
    departments,
    designations,
    diceCreditAllocations,
    setActiveSection,
  } = useAts();

  const totalRecManagers = managedUsers.filter((u) => u.role === 'Recruitment Manager').length;
  const totalTeamLeads = managedUsers.filter((u) => u.role === 'Team Lead').length;
  const totalRecruiters = managedUsers.filter((u) => u.role === 'Recruiter').length;
  const totalSalesManagers = managedUsers.filter((u) => u.role === 'Sales Manager').length;
  const totalSalesEmployees = managedUsers.filter(
    (u) => u.role === 'Sales' || u.role === 'Sales User' || (u.department === 'Sales' && u.role !== 'Sales Manager')
  ).length;
  const activeJobs = requirements.filter((r) => r.status === 'Open').length;
  const activeClients = clients.filter((c) => (c.status || 'Active') === 'Active').length;
  const totalRevenue = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((sum, i) => sum + (i.totalPayable || i.amount || 0), 0);
  const pendingApprovals = approvals.filter((a) => a.status === 'Pending').length;
  const activeUsers = managedUsers.filter((u) => u.status === 'Active').length;
  const inactiveUsers = managedUsers.filter((u) => u.status !== 'Active').length;

  const kpis = [
    {label: 'Total Employees', value: managedUsers.length, icon: Users, cls: 'bg-slate-50 border-slate-200 text-slate-900', target: 'adm-employees' as const},
    {label: 'Recruitment Managers', value: totalRecManagers, icon: UserCog, cls: 'bg-indigo-50/70 border-indigo-200/80 text-indigo-700', target: 'adm-employees' as const},
    {label: 'Team Leads', value: totalTeamLeads, icon: Users, cls: 'bg-violet-50/70 border-violet-200/80 text-violet-700', target: 'adm-employees' as const},
    {label: 'Recruiters', value: totalRecruiters, icon: UserCheck, cls: 'bg-sky-50/70 border-sky-200/80 text-sky-700', target: 'adm-employees' as const},
    {label: 'Sales Managers', value: totalSalesManagers, icon: TrendingUp, cls: 'bg-emerald-50/70 border-emerald-200/80 text-emerald-700', target: 'adm-employees' as const},
    {label: 'Sales Employees', value: totalSalesEmployees, icon: UserPlus, cls: 'bg-teal-50/70 border-teal-200/80 text-teal-700', target: 'adm-employees' as const},
    {label: 'Active Jobs', value: activeJobs, icon: Briefcase, cls: 'bg-amber-50/70 border-amber-200/80 text-amber-700', target: 'adm-jobs' as const},
    {label: 'Total Candidates', value: candidates.length, icon: Users, cls: 'bg-blue-50/70 border-blue-200/80 text-blue-700', target: 'adm-candidates' as const},
    {label: 'Total Interviews', value: interviews.length, icon: Video, cls: 'bg-purple-50/70 border-purple-200/80 text-purple-700', target: 'adm-interviews' as const},
    {label: 'Total Placements', value: placements.length, icon: CheckCircle2, cls: 'bg-green-50/70 border-green-200/80 text-green-700', target: 'adm-placements' as const},
    {label: 'Active Clients', value: activeClients, icon: Building2, cls: 'bg-cyan-50/70 border-cyan-200/80 text-cyan-700', target: 'adm-clients' as const},
    {label: 'Total Revenue', value: moneyFmt(totalRevenue), icon: DollarSign, cls: 'bg-emerald-50/80 border-emerald-300/70 text-emerald-800', target: 'adm-finance' as const},
    {label: 'Pending Approvals', value: pendingApprovals, icon: ShieldCheck, cls: 'bg-orange-50/70 border-orange-200/80 text-orange-700', target: 'adm-approvals' as const},
    {label: 'Active Users', value: activeUsers, icon: UserCheck, cls: 'bg-lime-50/70 border-lime-200/80 text-lime-700', target: 'adm-user-access' as const},
    {label: 'Inactive Users', value: inactiveUsers, icon: UserMinus, cls: 'bg-rose-50/70 border-rose-200/80 text-rose-700', target: 'adm-user-access' as const},
  ];

  const shortcuts = [
    {title: 'Dice Credit Management', desc: `Manage ${diceCreditAllocations.reduce((s, a) => s + a.allocatedCredits, 0).toLocaleString()} allocated Dice credits across ${diceCreditAllocations.length} recruiters.`, target: 'adm-dice-credits' as const, icon: Coins},
    {title: 'Departments & Designations', desc: `${departments.length} departments & ${designations.length} designations with 9-flag access matrix.`, target: 'adm-designations' as const, icon: Layers},
    {title: 'Approval Workflows', desc: `${pendingApprovals} pending authorization requests across HR, Finance & Security.`, target: 'adm-approvals' as const, icon: ShieldCheck},
    {title: 'Security & Audit Logs', desc: 'Configure MFA, password policy, lockout limits, and review immutable logs.', target: 'adm-security' as const, icon: Lock},
    {title: 'Backup & Recovery', desc: 'Export encrypted JSON snapshots and restore workspace state anytime.', target: 'adm-backup' as const, icon: GitBranch},
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 text-white px-6 py-6 sm:px-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold">
              Enterprise Admin Control Center
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Admin Dashboard</h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
              Manage employees, hierarchy, designations, recruitment, clients, sales, finance, approvals, and security governance from one workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('adm-dice-credits')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-slate-900 rounded-xl hover:bg-slate-100"
            >
              <Coins className="w-3.5 h-3.5" /> Dice Credits
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('adm-employees')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white/10 text-white border border-white/20 rounded-xl hover:bg-white/20"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Employee
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('adm-security')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-500"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Security Settings
            </button>
          </div>
        </div>
      </section>

      {/* 15 Exact Real-Time KPI Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {kpis.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveSection(card.target)}
              className={`text-left border rounded-2xl p-4 space-y-2.5 transition-all hover:shadow-xs ${card.cls}`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4 opacity-80" />
                <ArrowRight className="w-3.5 h-3.5 opacity-45" />
              </div>
              <div>
                <div className="text-xl font-bold tabular-nums leading-none">{card.value}</div>
                <div className="text-[11px] font-semibold text-slate-800 mt-1.5 truncate">
                  {card.label}
                </div>
              </div>
            </button>
          );
        })}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {shortcuts.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.title}
                type="button"
                onClick={() => setActiveSection(s.target)}
                className="text-left bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Recent Audit Activity</h2>
            <button
              type="button"
              onClick={() => setActiveSection('adm-audit-logs')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              View Audit Logs
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No administrative activity recorded yet.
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
 * EMPLOYEE MANAGEMENT — FULL HR & ACCESS SECURITY
 * ===================================================================== */
export function AdminEmployeesPage() {
  const {
    managedUsers,
    customRoles,
    departments,
    designations,
    companies,
    addManagedUser,
    updateManagedUser,
    resetManagedUserPassword,
    unlockManagedUser,
    deleteManagedUser,
    addApprovalRequest,
  } = useAts();

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [pwTarget, setPwTarget] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const [form, setForm] = useState({
    employeeCode: '',
    name: '',
    email: '',
    phone: '',
    password: 'Password@123',
    department: 'Recruitment' as Department,
    departmentName: 'Recruitment Department',
    designation: 'Recruiter',
    roleId: 'recruiter',
    reportingManager: '',
    companyId: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    exitDate: '',
    mfaEnabled: false,
    status: 'Active' as ManagedUser['status'],
    documents: [] as {id: string; name: string; uploadedAt: string}[],
  });

  const managerOptions = managedUsers.filter(
    (u) =>
      u.role.includes('Manager') ||
      u.role.includes('Lead') ||
      u.role === 'Admin' ||
      u.role === 'Super Admin'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (deptFilter !== 'All' && (u.departmentName || u.department) !== deptFilter) return false;
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      if (!q) return true;
      return [u.employeeCode, u.name, u.email, u.role, u.departmentName, u.designation, u.reportingManager]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [managedUsers, search, deptFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      employeeCode: `EMP-${String(managedUsers.length + 101).padStart(4, '0')}`,
      name: '',
      email: '',
      phone: '',
      password: 'Password@123',
      department: 'Recruitment',
      departmentName: departments[2]?.name || 'Recruitment Department',
      designation: 'Recruiter',
      roleId: 'recruiter',
      reportingManager: '',
      companyId: companies[0]?.id || '',
      joiningDate: new Date().toISOString().slice(0, 10),
      exitDate: '',
      mfaEnabled: false,
      status: 'Active',
      documents: [],
    });
    setModalOpen(true);
  };

  const openEdit = (u: ManagedUser) => {
    setEditing(u);
    setForm({
      employeeCode: u.employeeCode || '',
      name: u.name,
      email: u.email,
      phone: u.phone,
      password: u.password,
      department: u.department,
      departmentName: u.departmentName || u.department,
      designation: u.designation || '',
      roleId: u.roleId,
      reportingManager: u.reportingManager || '',
      companyId: u.companyId || '',
      joiningDate: u.joiningDate || '',
      exitDate: u.exitDate || '',
      mfaEnabled: Boolean(u.mfaEnabled),
      status: u.status,
      documents: u.documents || [],
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const roleObj = customRoles.find((r) => r.id === form.roleId);
    const companyObj = companies.find((c) => c.id === form.companyId);
    const payload: Partial<ManagedUser> = {
      employeeCode: form.employeeCode.trim(),
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      password: form.password || 'Password@123',
      department: form.departmentName.toLowerCase().includes('sales') ? 'Sales' : 'Recruitment',
      departmentName: form.departmentName,
      designation: form.designation,
      roleId: form.roleId,
      role: roleObj?.name || 'Recruiter',
      reportingManager: form.reportingManager.trim(),
      companyId: companyObj?.id || '',
      companyName: companyObj?.name || '',
      joiningDate: form.joiningDate,
      exitDate: form.status === 'Terminated' && !form.exitDate
        ? new Date().toISOString().slice(0, 10)
        : form.exitDate,
      mfaEnabled: form.mfaEnabled,
      documents: form.documents,
      status: form.status,
    };
    if (editing) {
      updateManagedUser(editing.id, payload);
      if (editing.status !== 'Terminated' && payload.status === 'Terminated') {
        addApprovalRequest({
          activity: 'Employee Termination',
          authority: 'HR Manager / Director',
          requestedBy: 'Admin',
          targetLabel: `${payload.name} — access immediately revoked`,
        });
      }
    } else {
      addManagedUser({
        id: `emp-${Date.now()}`,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password || 'Password@123',
        role: roleObj?.name || 'Recruiter',
        roleId: form.roleId,
        department: form.departmentName.toLowerCase().includes('sales') ? 'Sales' : 'Recruitment',
        status: form.status,
        createdAt: new Date().toISOString().slice(0, 10),
        ...payload,
      });
    }
    setModalOpen(false);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((prev) => ({
      ...prev,
      documents: [
        ...prev.documents,
        {id: `doc-${Date.now()}`, name: file.name, uploadedAt: new Date().toISOString().slice(0, 10)},
      ],
    }));
    e.target.value = '';
  };

  const statusTone = (st: ManagedUser['status']) => {
    if (st === 'Active') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (st === 'Locked') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (st === 'Terminated') return 'bg-rose-50 text-rose-700 border-rose-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · People & HR Security"
        title="Employee Management"
        subtitle="Manage Employee IDs, departments, designations, reporting hierarchy, documents, and immediate access revocation."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBulkModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
            >
              <Users className="w-3.5 h-3.5" /> Bulk Add
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Employee
            </button>
          </div>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, designation, role..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
          >
            <option value="All">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Locked">Locked</option>
            <option value="Terminated">Terminated</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1020px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Employee &amp; ID</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Designation &amp; Role</th>
                <th className="py-3.5 px-4">Joining / Exit</th>
                <th className="py-3.5 px-4">Status &amp; MFA</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No employees added yet. Click &ldquo;Add Employee&rdquo; to create staff accounts.
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/60">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900">{emp.name}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {emp.employeeCode || '—'} · {emp.email}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium text-slate-800">{emp.departmentName || emp.department}</div>
                      <div className="text-[11px] text-slate-400">Mgr: {emp.reportingManager || 'Unassigned'}</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900">{emp.designation || emp.role}</div>
                      <div className="text-[11px] text-indigo-600">{emp.role}</div>
                    </td>
                    <td className="py-4 px-4 tabular-nums text-[11px] text-slate-600">
                      <div>In: {emp.joiningDate || '—'}</div>
                      {emp.exitDate && <div className="text-rose-600">Out: {emp.exitDate}</div>}
                    </td>
                    <td className="py-4 px-4 space-y-1">
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusTone(emp.status)}`}>
                        {emp.status}
                      </span>
                      <div className="text-[10px] text-slate-400">
                        MFA: {emp.mfaEnabled ? 'On' : 'Off'} · {(emp.documents || []).length} docs
                      </div>
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {emp.status === 'Locked' && (
                          <button
                            type="button"
                            onClick={() => unlockManagedUser(emp.id)}
                            className="p-1.5 text-amber-700 hover:bg-amber-50 rounded-lg"
                            title="Unlock Account"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setPwTarget(emp);
                            setNewPassword('');
                          }}
                          className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="Reset Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(emp)}
                          className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg"
                          title="Edit Employee"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteManagedUser(emp.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Delete Employee"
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

      {/* Add / Edit Employee Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Employee Profile & Access' : 'Add Employee'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div>
            <label className={labelCls}>Employee ID *</label>
            <input required value={form.employeeCode} onChange={(e) => setForm({...form, employeeCode: e.target.value})} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className={labelCls}>Full Name *</label>
            <input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Email Address *</label>
            <input required type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Phone Number</label>
            <input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Department</label>
            <select
              value={form.departmentName}
              onChange={(e) => setForm({...form, departmentName: e.target.value})}
              className={inputCls}
            >
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Designation</label>
            <select
              value={form.designation}
              onChange={(e) => setForm({...form, designation: e.target.value})}
              className={inputCls}
            >
              {designations.map((d) => (
                <option key={d.id} value={d.name}>{d.name} ({d.department})</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>System Role</label>
            <select
              value={form.roleId}
              onChange={(e) => setForm({...form, roleId: e.target.value})}
              className={inputCls}
            >
              {customRoles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Reporting Manager</label>
            <select
              value={form.reportingManager}
              onChange={(e) => setForm({...form, reportingManager: e.target.value})}
              className={inputCls}
            >
              <option value="">None / Unassigned</option>
              {managerOptions.map((m) => (
                <option key={m.id} value={m.name}>{m.name} ({m.role})</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Joining Date</label>
            <input type="date" value={form.joiningDate} onChange={(e) => setForm({...form, joiningDate: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Exit Date (if applicable)</label>
            <input type="date" value={form.exitDate} onChange={(e) => setForm({...form, exitDate: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Account Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value as ManagedUser['status']})}
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive (Suspend Access)</option>
              <option value="Locked">Locked</option>
              <option value="Terminated">Terminated (Revoke Access)</option>
            </select>
          </div>
          {!editing && (
            <div>
              <label className={labelCls}>Initial Password</label>
              <input value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} className={`${inputCls} font-mono`} />
            </div>
          )}
          <div className="flex items-center gap-2 pt-4">
            <input
              id="emp-mfa"
              type="checkbox"
              checked={form.mfaEnabled}
              onChange={(e) => setForm({...form, mfaEnabled: e.target.checked})}
              className="rounded border-slate-300"
            />
            <label htmlFor="emp-mfa" className="text-xs font-semibold text-slate-700">
              Require MFA on sign-in (demo code: 123456)
            </label>
          </div>
          <div className="sm:col-span-2 border border-dashed border-slate-300 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-600">Employee Documents</span>
              <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">
                <FileUp className="w-3 h-3" /> Attach File
                <input type="file" onChange={handleDocUpload} className="hidden" />
              </label>
            </div>
            {form.documents.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {form.documents.map((doc) => (
                  <span key={doc.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px]">
                    {doc.name}
                    <button
                      type="button"
                      onClick={() => setForm((prev) => ({...prev, documents: prev.documents.filter((d) => d.id !== doc.id)}))}
                      className="text-rose-500 hover:text-rose-700"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              {editing ? 'Save Changes' : 'Add Employee'}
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!pwTarget || !newPassword.trim()) return;
            resetManagedUserPassword(pwTarget.id, newPassword.trim());
            setPwTarget(null);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className={labelCls}>New Temporary Password *</label>
            <input
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setPwTarget(null)} className="px-3 py-1.5 border border-slate-200 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg">
              Reset Password
            </button>
          </div>
        </form>
      </Modal>

      <BulkAddEmployeesModal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
      />
    </div>
  );
}

/* =====================================================================
 * DEPARTMENT MANAGEMENT
 * ===================================================================== */
export function AdminDepartmentsPage() {
  const {departments, managedUsers, addDepartment, updateDepartment, deleteDepartment} = useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentRecord | null>(null);
  const [form, setForm] = useState({name: '', headName: '', description: '', status: 'Active' as 'Active' | 'Inactive'});

  const openAdd = () => {
    setEditing(null);
    setForm({name: '', headName: '', description: '', status: 'Active'});
    setModalOpen(true);
  };

  const openEdit = (d: DepartmentRecord) => {
    setEditing(d);
    setForm({name: d.name, headName: d.headName, description: d.description, status: d.status});
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      updateDepartment(editing.id, form);
    } else {
      addDepartment({
        id: `dept-${Date.now()}`,
        ...form,
        createdAt: new Date().toISOString().slice(0, 10),
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Organization Structure"
        title="Department Management"
        subtitle="Manage organizational departments, heads, and data isolation boundaries."
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add Department
          </button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => {
          const headcount = managedUsers.filter(
            (u) => (u.departmentName || u.department) === dept.name
          ).length;
          return (
            <div key={dept.id} className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{dept.name}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">{dept.description || '—'}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${dept.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                    {dept.status}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                  <span>Head: <strong className="text-slate-800">{dept.headName || 'Unassigned'}</strong></span>
                  <span className="tabular-nums font-semibold">{headcount} staff</span>
                </div>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <button type="button" onClick={() => openEdit(dept)} className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg">
                  Edit
                </button>
                <button type="button" onClick={() => deleteDepartment(dept.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Delete">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Department' : 'Add Department'} maxWidth="max-w-md">
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div>
            <label className={labelCls}>Department Name *</label>
            <input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Department Head</label>
            <input value={form.headName} onChange={(e) => setForm({...form, headName: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value as 'Active' | 'Inactive'})} className={inputCls}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * DESIGNATION MANAGEMENT — HIERARCHY & 9-FLAG MATRIX
 * ===================================================================== */
const PERM_FLAGS: (keyof DesignationPermissions)[] = [
  'view', 'create', 'edit', 'delete', 'approve', 'export', 'assign', 'manage', 'configure',
];

export function AdminDesignationsPage() {
  const {designations, departments, addDesignation, updateDesignation, deleteDesignation} = useAts();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({name: '', department: 'Recruitment Department', level: 4, accessSummary: ''});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return designations.filter((d) => {
      if (deptFilter !== 'All' && d.department !== deptFilter) return false;
      if (!q) return true;
      return [d.name, d.department, d.accessSummary].join(' ').toLowerCase().includes(q);
    });
  }, [designations, search, deptFilter]);

  const toggleFlag = (des: DesignationRecord, flag: keyof DesignationPermissions) => {
    updateDesignation(des.id, {
      permissions: {...des.permissions, [flag]: !des.permissions[flag]},
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    addDesignation({
      id: `des-${Date.now()}`,
      name: form.name.trim(),
      department: form.department,
      level: Number(form.level) || 3,
      accessSummary: form.accessSummary.trim() || 'Assigned tasks & records',
      permissions: {
        view: true, create: false, edit: false, delete: false, approve: false,
        export: false, assign: false, manage: false, configure: false,
      },
    });
    setForm({name: '', department: 'Recruitment Department', level: 4, accessSummary: ''});
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Hierarchy & RBAC Matrix"
        title="Designation Management"
        subtitle="Configure the organizational designation hierarchy and 9-flag access control matrix (View, Create, Edit, Delete, Approve, Export, Assign, Manage, Configure)."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add Designation
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search designations..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl"
          />
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
        >
          <option value="All">All Departments ({designations.length})</option>
          {departments.map((d) => (
            <option key={d.id} value={d.name}>{d.name}</option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1060px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-3">Department</th>
                <th className="py-3 px-2 text-center">Lvl</th>
                {PERM_FLAGS.map((f) => (
                  <th key={f} className="py-3 px-2 text-center">{f}</th>
                ))}
                <th className="py-3 px-3 text-right">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((des) => (
                <tr key={des.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-4">
                    <div className="font-bold text-slate-900">{des.name}</div>
                    <div className="text-[10px] text-slate-400">{des.accessSummary}</div>
                  </td>
                  <td className="py-2.5 px-3 text-[11px] text-slate-600">{des.department}</td>
                  <td className="py-2.5 px-2 text-center font-mono text-[11px] font-semibold text-slate-700">
                    {des.level}
                  </td>
                  {PERM_FLAGS.map((flag) => (
                    <td key={flag} className="py-2.5 px-2 text-center">
                      <input
                        type="checkbox"
                        checked={des.permissions[flag]}
                        onChange={() => toggleFlag(des, flag)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/30 cursor-pointer"
                      />
                    </td>
                  ))}
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => deleteDesignation(des.id)}
                      className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                      title="Delete Designation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Custom Designation" maxWidth="max-w-md">
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div>
            <label className={labelCls}>Designation Name *</label>
            <input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Department</label>
            <select value={form.department} onChange={(e) => setForm({...form, department: e.target.value})} className={inputCls}>
              {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Hierarchy Level (1–10)</label>
            <input type="number" min={1} max={10} value={form.level} onChange={(e) => setForm({...form, level: Number(e.target.value)})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Access Summary</label>
            <input value={form.accessSummary} onChange={(e) => setForm({...form, accessSummary: e.target.value})} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg">Add Designation</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * RECRUITMENT MANAGEMENT (Combined Overview Hub)
 * ===================================================================== */
const REC_TABS = [
  {id: 'jobs', label: 'All Jobs', icon: Briefcase},
  {id: 'pipeline', label: 'Candidate Pipeline', icon: GitBranch},
  {id: 'interviews', label: 'Interviews', icon: Video},
  {id: 'offers', label: 'Offers', icon: Calendar},
  {id: 'placements', label: 'Placements', icon: UserCheck},
] as const;

export function AdminRecruitmentPage() {
  const {
    requirements,
    candidates,
    interviews,
    offers,
    placements,
    managedUsers,
    updateRequirement,
  } = useAts();

  const [tab, setTab] = useState<(typeof REC_TABS)[number]['id']>('jobs');
  const [jobModalOpen, setJobModalOpen] = useState(false);

  const recManagers = managedUsers.filter(
    (u) => u.role === 'Recruitment Manager' || u.role === 'Team Lead' || u.department === 'Recruitment'
  );

  const stages = ['New', 'Screened', 'Shortlisted', 'Submitted', 'Interview', 'Offer', 'Placed', 'Rejected'];

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Delivery Oversight"
        title="Recruitment Management"
        subtitle="Create jobs, assign them to Recruitment Managers, and monitor pipeline, interviews, offers, and placements."
        action={
          <button
            type="button"
            onClick={() => setJobModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Create Job
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {REC_TABS.map((t) => {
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

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {tab === 'jobs' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-3.5 px-5">Job Title &amp; Code</th>
                  <th className="py-3.5 px-4">Client</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-5">Assign Recruitment Manager</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requirements.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-slate-400">
                      No jobs created yet. Click &ldquo;Create Job&rdquo; to add a requirement.
                    </td>
                  </tr>
                ) : (
                  requirements.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{r.title}</div>
                        <div className="text-[11px] font-mono text-indigo-600">{r.code}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{r.client}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        <select
                          value={r.assignedRecruiter || ''}
                          onChange={(e) =>
                            updateRequirement(r.id, {assignedRecruiter: e.target.value})
                          }
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                        >
                          <option value="">Unassigned</option>
                          <option value="Recruitment Manager">Recruitment Manager</option>
                          {recManagers.map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name} ({m.role})
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'pipeline' && (
          <div className="p-5 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
              {stages.map((st) => (
                <div key={st} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
                  <div className="text-xl font-bold tabular-nums text-slate-900">
                    {candidates.filter((c) => c.stage === st).length}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{st}</div>
                </div>
              ))}
            </div>
            {candidates.length === 0 && (
              <div className="py-6 text-center text-xs text-slate-400">
                No candidates in the pipeline yet.
              </div>
            )}
          </div>
        )}

        {tab === 'interviews' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-5">Candidate</th>
                  <th className="py-3 px-4">Job &amp; Client</th>
                  <th className="py-3 px-4">Round</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {interviews.length === 0 ? (
                  <tr><td colSpan={5} className="py-12 text-center text-slate-400">No interviews scheduled yet.</td></tr>
                ) : (
                  interviews.map((i) => (
                    <tr key={i.id}>
                      <td className="py-3 px-5 font-semibold">{i.candidateName}</td>
                      <td className="py-3 px-4">{i.reqTitle} · {i.client}</td>
                      <td className="py-3 px-4">{i.round}</td>
                      <td className="py-3 px-4 tabular-nums">{i.date} · {i.time}</td>
                      <td className="py-3 px-5">{i.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'offers' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-5">Candidate</th>
                  <th className="py-3 px-4">Client &amp; Role</th>
                  <th className="py-3 px-4">Offer Rate</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offers.length === 0 ? (
                  <tr><td colSpan={4} className="py-12 text-center text-slate-400">No offers extended yet.</td></tr>
                ) : (
                  offers.map((o) => (
                    <tr key={o.id}>
                      <td className="py-3 px-5 font-semibold">{o.candidateName}</td>
                      <td className="py-3 px-4">{o.client} · {o.reqTitle}</td>
                      <td className="py-3 px-4 font-mono">{o.offeredPayRate}</td>
                      <td className="py-3 px-5">{o.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'placements' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-5">Candidate</th>
                  <th className="py-3 px-4">Client &amp; Role</th>
                  <th className="py-3 px-4">Start Date</th>
                  <th className="py-3 px-5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {placements.length === 0 ? (
                  <tr><td colSpan={4} className="py-12 text-center text-slate-400">No placements recorded yet.</td></tr>
                ) : (
                  placements.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-5 font-semibold">{p.candidateName}</td>
                      <td className="py-3 px-4">{p.client} · {p.reqTitle}</td>
                      <td className="py-3 px-4 tabular-nums">{p.startDate}</td>
                      <td className="py-3 px-5">{p.placementStatus || 'Active'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddRequirementModal open={jobModalOpen} onClose={() => setJobModalOpen(false)} />
    </div>
  );
}
