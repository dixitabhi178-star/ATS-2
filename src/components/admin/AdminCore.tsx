import React, {useEffect, useMemo, useState} from 'react';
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
import {
  computeTeamMemberStats,
  consumePendingTeamDirectoryFilter,
  generateUniqueEmployeeCode,
  getEmployeeDepartmentGroup,
  setPendingTeamDirectoryFilter,
  TeamDirectoryFilter,
} from '../../utils/teamMembers';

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

  const teamStats = useMemo(
    () => computeTeamMemberStats(managedUsers),
    [managedUsers]
  );

  const activeRec = teamStats.recruitmentMembers;
  const activeSales = teamStats.salesMembers;

  const totalRecManagers = activeRec.filter((u) =>
    (u.designation || u.role).toLowerCase().includes('manager')
  ).length;
  const totalTeamLeads = activeRec.filter((u) =>
    (u.designation || u.role).toLowerCase().includes('lead')
  ).length;
  const totalRecruiters = activeRec.filter((u) =>
    (u.designation || u.role).toLowerCase().includes('recruiter')
  ).length;
  const totalSalesManagers = activeSales.filter((u) =>
    (u.designation || u.role).toLowerCase().includes('manager')
  ).length;
  const totalSalesEmployees = activeSales.filter(
    (u) => !(u.designation || u.role).toLowerCase().includes('manager')
  ).length;
  const activeJobs = requirements.filter((r) => r.status === 'Open').length;
  const activeClients = clients.filter((c) => (c.status || 'Active') === 'Active').length;
  const totalRevenue = invoices
    .filter((i) => i.status === 'Paid')
    .reduce((sum, i) => sum + (i.totalPayable || i.amount || 0), 0);
  const pendingApprovals = approvals.filter((a) => a.status === 'Pending').length;
  const activeUsers = teamStats.totalCount;
  const inactiveUsers = teamStats.inactiveMembers.length;

  const openTeamList = (filter: TeamDirectoryFilter) => {
    setPendingTeamDirectoryFilter(filter);
    setActiveSection('adm-employees');
  };

  const kpis = [
    {label: 'Total Employees', value: teamStats.totalCount, icon: Users, cls: 'bg-slate-50 border-slate-200 text-slate-900', target: 'adm-employees' as const, teamFilter: 'all-active' as TeamDirectoryFilter},
    {label: 'Recruitment Managers', value: totalRecManagers, icon: UserCog, cls: 'bg-indigo-50/70 border-indigo-200/80 text-indigo-700', target: 'adm-employees' as const, teamFilter: 'recruitment' as TeamDirectoryFilter},
    {label: 'Team Leads', value: totalTeamLeads, icon: Users, cls: 'bg-violet-50/70 border-violet-200/80 text-violet-700', target: 'adm-employees' as const, teamFilter: 'recruitment' as TeamDirectoryFilter},
    {label: 'Recruiters', value: totalRecruiters, icon: UserCheck, cls: 'bg-sky-50/70 border-sky-200/80 text-sky-700', target: 'adm-employees' as const, teamFilter: 'recruitment' as TeamDirectoryFilter},
    {label: 'Sales Managers', value: totalSalesManagers, icon: TrendingUp, cls: 'bg-emerald-50/70 border-emerald-200/80 text-emerald-700', target: 'adm-employees' as const, teamFilter: 'sales' as TeamDirectoryFilter},
    {label: 'Sales Employees', value: totalSalesEmployees, icon: UserPlus, cls: 'bg-teal-50/70 border-teal-200/80 text-teal-700', target: 'adm-employees' as const, teamFilter: 'sales' as TeamDirectoryFilter},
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

      {/* Admin Dashboard – Team Overview (3 Separate Live Cards) */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Admin Dashboard – Team Overview
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any card to open its respective employee list.
            </p>
          </div>
          <span className="text-[11px] font-medium text-slate-500 tabular-nums">
            Total = Recruitment ({teamStats.recruitmentCount}) + Sales ({teamStats.salesCount})
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => openTeamList('all-active')}
            className="text-left bg-slate-900 text-white rounded-2xl p-5 transition-all hover:bg-slate-800 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
              <ArrowRight className="w-4 h-4 text-white/60" />
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold tabular-nums leading-none">
                {teamStats.totalCount}
              </div>
              <div className="text-xs font-semibold text-white mt-2">
                Total Team Members
              </div>
              <div className="text-[11px] text-white/70 mt-0.5">
                All active departments
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openTeamList('recruitment')}
            className="text-left bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5 transition-all hover:border-indigo-400 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <UserCog className="w-4 h-4" />
              </span>
              <ArrowRight className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold tabular-nums text-indigo-950 leading-none">
                {teamStats.recruitmentCount}
              </div>
              <div className="text-xs font-semibold text-indigo-900 mt-2">
                Recruitment Members
              </div>
              <div className="text-[11px] text-indigo-700/80 mt-0.5">
                Recruitment Manager, Team Lead &amp; Recruiters
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => openTeamList('sales')}
            className="text-left bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 transition-all hover:border-emerald-400 hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <TrendingUp className="w-4 h-4" />
              </span>
              <ArrowRight className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-4">
              <div className="text-3xl font-bold tabular-nums text-emerald-950 leading-none">
                {teamStats.salesCount}
              </div>
              <div className="text-xs font-semibold text-emerald-900 mt-2">
                Sales Members
              </div>
              <div className="text-[11px] text-emerald-700/80 mt-0.5">
                Sales Manager, Team Lead &amp; Executives
              </div>
            </div>
          </button>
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
              onClick={() =>
                'teamFilter' in card && card.teamFilter
                  ? openTeamList(card.teamFilter)
                  : setActiveSection(card.target)
              }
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
    toggleManagedUserStatus,
    resetManagedUserPassword,
    unlockManagedUser,
    deleteManagedUser,
    addApprovalRequest,
  } = useAts();

  const [teamView, setTeamView] = useState<TeamDirectoryFilter>(
    () => consumePendingTeamDirectoryFilter() || 'all-active'
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Active' | 'Inactive' | 'Locked' | 'Terminated' | 'All'>('Active');
  const [modalOpen, setModalOpen] = useState(false);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedUser | null>(null);
  const [formError, setFormError] = useState('');
  const [pwTarget, setPwTarget] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    const pending = consumePendingTeamDirectoryFilter();
    if (pending) {
      setTeamView(pending);
      setStatusFilter(pending === 'all' ? 'All' : 'Active');
    }
  }, []);

  const teamStats = useMemo(
    () => computeTeamMemberStats(managedUsers),
    [managedUsers]
  );

  const [form, setForm] = useState({
    employeeCode: '',
    name: '',
    email: '',
    phone: '',
    password: 'Password@123',
    department: 'Recruitment' as 'Recruitment' | 'Sales',
    departmentName: 'Recruitment Department',
    designation: 'Technical Recruiter',
    roleId: 'recruiter',
    reportingManager: 'Rahul Sharma',
    teamLead: 'Amit Verma',
    companyId: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    exitDate: '',
    mfaEnabled: false,
    status: 'Active' as ManagedUser['status'],
    documents: [] as {id: string; name: string; uploadedAt: string}[],
  });

  const managerOptions = useMemo(() => {
    const list = managedUsers.filter(
      (u) =>
        (u.designation || u.role).toLowerCase().includes('manager') ||
        u.role === 'Admin' ||
        u.role === 'Super Admin'
    );
    return list;
  }, [managedUsers]);

  const teamLeadOptions = useMemo(() => {
    return managedUsers.filter((u) => {
      const label = (u.designation || u.role).toLowerCase();
      if (!label.includes('lead')) return false;
      return getEmployeeDepartmentGroup(u) === form.department;
    });
  }, [managedUsers, form.department]);

  const designationOptions = useMemo(() => {
    const base =
      form.department === 'Sales'
        ? ['Sales Manager', 'Sales Team Lead', 'Sales Executive']
        : [
            'Recruitment Manager',
            'Team Lead – Recruitment',
            'Senior Recruiter',
            'Technical Recruiter',
            'Recruiter',
          ];
    const fromConfig = designations
      .filter((d) =>
        form.department === 'Sales'
          ? d.department.toLowerCase().includes('sales')
          : d.department.toLowerCase().includes('recruit')
      )
      .map((d) => d.name);
    return Array.from(new Set([...base, ...fromConfig]));
  }, [designations, form.department]);

  const selectTeamView = (next: TeamDirectoryFilter) => {
    setTeamView(next);
    if (next === 'all') {
      setStatusFilter('All');
    } else {
      setStatusFilter('Active');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return managedUsers.filter((u) => {
      const deptGroup = getEmployeeDepartmentGroup(u);
      if (teamView === 'recruitment' && deptGroup !== 'Recruitment') return false;
      if (teamView === 'sales' && deptGroup !== 'Sales') return false;
      if (teamView === 'all-active' && u.status !== 'Active') return false;
      if (statusFilter !== 'All' && u.status !== statusFilter) return false;
      if (!q) return true;
      return [
        u.employeeCode,
        u.name,
        u.email,
        u.role,
        u.departmentName,
        u.designation,
        u.reportingManager,
        u.teamLead,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [managedUsers, search, teamView, statusFilter]);

  const handleDepartmentChange = (nextDept: 'Recruitment' | 'Sales') => {
    const defaultDesignation =
      nextDept === 'Sales' ? 'Sales Executive' : 'Technical Recruiter';
    const defaultRoleId = nextDept === 'Sales' ? 'sales' : 'recruiter';
    const defaultManager =
      nextDept === 'Sales' ? 'Aditya Kapoor' : 'Rahul Sharma';
    const defaultTl = nextDept === 'Sales' ? 'Riya Malhotra' : 'Amit Verma';
    setForm((prev) => ({
      ...prev,
      department: nextDept,
      departmentName:
        nextDept === 'Sales' ? 'Sales Department' : 'Recruitment Department',
      designation: defaultDesignation,
      roleId: defaultRoleId,
      reportingManager: defaultManager,
      teamLead: defaultTl,
      employeeCode: editing
        ? prev.employeeCode
        : generateUniqueEmployeeCode(managedUsers, nextDept),
    }));
  };

  const openAdd = () => {
    setEditing(null);
    setFormError('');
    const defaultDept: 'Recruitment' | 'Sales' =
      teamView === 'sales' ? 'Sales' : 'Recruitment';
    setForm({
      employeeCode: generateUniqueEmployeeCode(managedUsers, defaultDept),
      name: '',
      email: '',
      phone: '',
      password: 'Password@123',
      department: defaultDept,
      departmentName:
        defaultDept === 'Sales' ? 'Sales Department' : 'Recruitment Department',
      designation: defaultDept === 'Sales' ? 'Sales Executive' : 'Technical Recruiter',
      roleId: defaultDept === 'Sales' ? 'sales' : 'recruiter',
      reportingManager: defaultDept === 'Sales' ? 'Aditya Kapoor' : 'Rahul Sharma',
      teamLead: defaultDept === 'Sales' ? 'Riya Malhotra' : 'Amit Verma',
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
    const deptGroup = getEmployeeDepartmentGroup(u);
    setEditing(u);
    setFormError('');
    setForm({
      employeeCode: u.employeeCode || '',
      name: u.name,
      email: u.email,
      phone: u.phone,
      password: u.password,
      department: deptGroup,
      departmentName:
        deptGroup === 'Sales' ? 'Sales Department' : 'Recruitment Department',
      designation: u.designation || u.role,
      roleId: u.roleId,
      reportingManager: u.reportingManager || '',
      teamLead: u.teamLead || '',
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
    setFormError('');
    const normalizedEmail = form.email.trim().toLowerCase();
    const normalizedCode = form.employeeCode.trim().toUpperCase();
    if (!form.name.trim() || !normalizedEmail) {
      setFormError('Employee name and official email address are required.');
      return;
    }

    // Rule 5: Prevent duplicate employee records (email or employee ID)
    const duplicateEmail = managedUsers.find(
      (u) =>
        u.id !== editing?.id && u.email.trim().toLowerCase() === normalizedEmail
    );
    if (duplicateEmail) {
      setFormError(`An employee with email "${normalizedEmail}" already exists (${duplicateEmail.name}).`);
      return;
    }
    const duplicateCode = normalizedCode
      ? managedUsers.find(
          (u) =>
            u.id !== editing?.id &&
            (u.employeeCode || '').trim().toUpperCase() === normalizedCode
        )
      : undefined;
    if (duplicateCode) {
      setFormError(`Employee ID "${normalizedCode}" is already assigned to ${duplicateCode.name}.`);
      return;
    }

    const roleObj = customRoles.find((r) => r.id === form.roleId);
    const companyObj = companies.find((c) => c.id === form.companyId);
    const deptGroup: 'Recruitment' | 'Sales' = form.department;
    const deptName =
      deptGroup === 'Sales' ? 'Sales Department' : 'Recruitment Department';

    const payload: Partial<ManagedUser> = {
      employeeCode:
        normalizedCode || generateUniqueEmployeeCode(managedUsers, deptGroup),
      name: form.name.trim(),
      email: normalizedEmail,
      phone: form.phone.trim(),
      password: form.password || 'Password@123',
      department: deptGroup,
      departmentName: deptName,
      designation: form.designation,
      roleId: form.roleId,
      role: form.designation || roleObj?.name || 'Recruiter',
      reportingManager: form.reportingManager.trim(),
      teamLead: form.teamLead.trim(),
      companyId: companyObj?.id || '',
      companyName: companyObj?.name || '',
      joiningDate: form.joiningDate,
      exitDate:
        form.status === 'Terminated' && !form.exitDate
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
        email: normalizedEmail,
        phone: form.phone.trim(),
        password: form.password || 'Password@123',
        role: form.designation || roleObj?.name || 'Recruiter',
        roleId: form.roleId,
        department: deptGroup,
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
        meta="Admin Dashboard · Team Management"
        title="Employee Management"
        subtitle="Manage Recruitment and Sales team members, unique Employee IDs, reporting hierarchy, and live active headcount."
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
              <UserPlus className="w-3.5 h-3.5" /> Add New Employee
            </button>
          </div>
        }
      />

      {/* Synced Team Overview Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          type="button"
          onClick={() => selectTeamView('all-active')}
          className={`text-left rounded-2xl p-4 border transition-all ${
            teamView === 'all-active'
              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
              : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-semibold ${teamView === 'all-active' ? 'text-white/75' : 'text-slate-500'}`}>
              Total Team Members
            </span>
            <Users className={`w-4 h-4 ${teamView === 'all-active' ? 'text-white/80' : 'text-slate-400'}`} />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-2">{teamStats.totalCount}</div>
          <div className={`text-[11px] mt-1 ${teamView === 'all-active' ? 'text-white/70' : 'text-slate-500'}`}>
            All active departments ({teamStats.inactiveMembers.length} inactive excluded)
          </div>
        </button>

        <button
          type="button"
          onClick={() => selectTeamView('recruitment')}
          className={`text-left rounded-2xl p-4 border transition-all ${
            teamView === 'recruitment'
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
              : 'bg-indigo-50/60 text-indigo-950 border-indigo-200 hover:border-indigo-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-semibold ${teamView === 'recruitment' ? 'text-white/85' : 'text-indigo-700'}`}>
              Recruitment Members
            </span>
            <UserCog className={`w-4 h-4 ${teamView === 'recruitment' ? 'text-white/85' : 'text-indigo-600'}`} />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-2">{teamStats.recruitmentCount}</div>
          <div className={`text-[11px] mt-1 ${teamView === 'recruitment' ? 'text-white/80' : 'text-indigo-700/80'}`}>
            Manager, Team Lead &amp; Recruiters
          </div>
        </button>

        <button
          type="button"
          onClick={() => selectTeamView('sales')}
          className={`text-left rounded-2xl p-4 border transition-all ${
            teamView === 'sales'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
              : 'bg-emerald-50/60 text-emerald-950 border-emerald-200 hover:border-emerald-400'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-semibold ${teamView === 'sales' ? 'text-white/85' : 'text-emerald-700'}`}>
              Sales Members
            </span>
            <TrendingUp className={`w-4 h-4 ${teamView === 'sales' ? 'text-white/85' : 'text-emerald-600'}`} />
          </div>
          <div className="text-2xl font-bold tabular-nums mt-2">{teamStats.salesCount}</div>
          <div className={`text-[11px] mt-1 ${teamView === 'sales' ? 'text-white/80' : 'text-emerald-700/80'}`}>
            Manager, Team Lead &amp; Sales Executives
          </div>
        </button>
      </section>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID, email, designation..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={teamView}
            onChange={(e) => selectTeamView(e.target.value as TeamDirectoryFilter)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
          >
            <option value="all-active">All Active Departments ({teamStats.totalCount})</option>
            <option value="recruitment">Recruitment Members ({teamStats.recruitmentCount})</option>
            <option value="sales">Sales Members ({teamStats.salesCount})</option>
            <option value="all">All Employees incl. Inactive ({managedUsers.length})</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value as typeof statusFilter;
              setStatusFilter(next);
              if (next !== 'Active' && teamView === 'all-active') {
                setTeamView('all');
              }
            }}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white"
          >
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive</option>
            <option value="Locked">Locked</option>
            <option value="Terminated">Terminated</option>
            <option value="All">All Statuses</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[960px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Employee Name &amp; ID</th>
                <th className="py-3.5 px-4">Designation</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Email Address</th>
                <th className="py-3.5 px-4">Hierarchy</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No matching employees found in this view.
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const deptGroup = getEmployeeDepartmentGroup(emp);
                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{emp.name}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          {emp.employeeCode || '—'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800">{emp.designation || emp.role}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            deptGroup === 'Sales'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {deptGroup}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{emp.email}</td>
                      <td className="py-3.5 px-4 text-[11px] text-slate-500">
                        <div>Mgr: {emp.reportingManager || '—'}</div>
                        {emp.teamLead && <div>TL: {emp.teamLead}</div>}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusTone(emp.status)}`}>
                          {emp.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => toggleManagedUserStatus(emp.id)}
                            className={`px-2 py-1 text-[10px] font-semibold rounded-lg border ${
                              emp.status === 'Active'
                                ? 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
                                : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                            }`}
                            title={emp.status === 'Active' ? 'Deactivate Employee' : 'Reactivate Employee'}
                          >
                            {emp.status === 'Active' ? 'Deactivate' : 'Reactivate'}
                          </button>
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Employee Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Employee Profile' : 'Add New Employee'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          {formError && (
            <div className="sm:col-span-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {formError}
            </div>
          )}
          <div>
            <label className={labelCls}>Employee Name *</label>
            <input
              required
              placeholder="Enter employee name"
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Department *</label>
            <select
              value={form.department}
              onChange={(e) =>
                handleDepartmentChange(e.target.value as 'Recruitment' | 'Sales')
              }
              className={inputCls}
            >
              <option value="Recruitment">Recruitment</option>
              <option value="Sales">Sales</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Designation *</label>
            <select
              value={form.designation}
              onChange={(e) => setForm({...form, designation: e.target.value})}
              className={inputCls}
            >
              {designationOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Email Address *</label>
            <input
              required
              type="email"
              placeholder="name@sages-demo.com"
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Employee ID (Auto-generated)</label>
            <input
              required
              value={form.employeeCode}
              onChange={(e) => setForm({...form, employeeCode: e.target.value})}
              className={`${inputCls} font-mono`}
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
            <label className={labelCls}>Reporting Manager</label>
            <select
              value={form.reportingManager}
              onChange={(e) => setForm({...form, reportingManager: e.target.value})}
              className={inputCls}
            >
              <option value="">None / Unassigned</option>
              {managerOptions.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name} ({m.designation || m.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Team Lead</label>
            <select
              value={form.teamLead}
              onChange={(e) => setForm({...form, teamLead: e.target.value})}
              className={inputCls}
            >
              <option value="">None / Unassigned</option>
              {teamLeadOptions.map((tl) => (
                <option key={tl.id} value={tl.name}>
                  {tl.name} ({tl.designation || tl.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Employee Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({...form, status: e.target.value as ManagedUser['status']})
              }
              className={inputCls}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              {editing && <option value="Locked">Locked</option>}
              {editing && <option value="Terminated">Terminated</option>}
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
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Joining Date</label>
            <input
              type="date"
              value={form.joiningDate}
              onChange={(e) => setForm({...form, joiningDate: e.target.value})}
              className={inputCls}
            />
          </div>
          {!editing && (
            <div>
              <label className={labelCls}>Initial Password</label>
              <input
                value={form.password}
                onChange={(e) => setForm({...form, password: e.target.value})}
                className={`${inputCls} font-mono`}
              />
            </div>
          )}
          <div className="sm:col-span-2 flex items-center gap-2 pt-1">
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
