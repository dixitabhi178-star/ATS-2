import React, {useMemo, useState} from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  CheckSquare,
  Globe,
  History,
  KeyRound,
  Laptop,
  LayoutGrid,
  Lock,
  Search,
  Send,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {AdminSectionId, Department, ManagedUser} from '../../types/ats';
import {UamTabId} from '../../types/userAccess';
import {
  UAM_ACTION_FLAGS,
  UAM_DEPARTMENTS,
  UAM_RECRUITMENT_MODULES,
  UAM_ROLE_BY_DEPT,
  UAM_SALES_MODULES,
} from '../../data/userAccessDefaults';
import {EmptyState, Modal, PageHeader} from '../shared/UIPrimitives';
import {
  UamApprovalsTab,
  UamDevicesTab,
  UamHistoryTab,
  UamIpTab,
  UamReportsTab,
  UamRequestsTab,
  UamSessionsTab,
  UamStatusUsersTab,
} from './UserAccessOps';

export const UAM_TABS: {
  id: UamTabId;
  sectionId: AdminSectionId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'dashboard', sectionId: 'adm-uam-dashboard', label: 'User Access Dashboard', icon: ShieldCheck},
  {id: 'users', sectionId: 'adm-uam-users', label: 'All Users', icon: Users},
  {id: 'add-user', sectionId: 'adm-uam-add-user', label: 'Add New User', icon: UserPlus},
  {id: 'assign-role', sectionId: 'adm-uam-assign-role', label: 'Assign User Role', icon: UserCog},
  {id: 'dept-access', sectionId: 'adm-uam-dept-access', label: 'Department Access', icon: Building2},
  {id: 'module-perms', sectionId: 'adm-uam-module-perms', label: 'Module Permissions', icon: LayoutGrid},
  {id: 'page-perms', sectionId: 'adm-uam-page-perms', label: 'Page & Action Permissions', icon: SlidersHorizontal},
  {id: 'login-access', sectionId: 'adm-uam-login-access', label: 'User Login Access', icon: KeyRound},
  {id: 'ip', sectionId: 'adm-uam-ip', label: 'IP Address Restrictions', icon: Globe},
  {id: 'devices', sectionId: 'adm-uam-devices', label: 'Device Management', icon: Laptop},
  {id: 'sessions', sectionId: 'adm-uam-sessions', label: 'Active Sessions', icon: Activity},
  {id: 'requests', sectionId: 'adm-uam-requests', label: 'User Access Requests', icon: Send},
  {id: 'approvals', sectionId: 'adm-uam-approvals', label: 'Pending Approvals', icon: CheckSquare},
  {id: 'suspended', sectionId: 'adm-uam-suspended', label: 'Suspended Users', icon: Lock},
  {id: 'inactive', sectionId: 'adm-uam-inactive', label: 'Inactive Users', icon: UserMinus},
  {id: 'history', sectionId: 'adm-uam-history', label: 'Access History', icon: History},
  {id: 'reports', sectionId: 'adm-uam-reports', label: 'User Access Reports', icon: BarChart3},
];

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

const badgeCls = (tone: 'emerald' | 'amber' | 'rose' | 'indigo' | 'slate') => {
  switch (tone) {
    case 'emerald':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'amber':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'rose':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'indigo':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

/* ---------------- 1. User Access Dashboard ---------------- */
function UamDashboardTab() {
  const {managedUsers, activeSessions, approvals, userAccessRequests, setActiveSection} = useAts();

  const totalUsers = managedUsers.length;
  const activeUsers = managedUsers.filter((u) => u.status === 'Active').length;
  const inactiveUsers = managedUsers.filter((u) => u.status === 'Inactive' || u.status === 'Terminated').length;
  const suspendedUsers = managedUsers.filter((u) => u.status === 'Suspended' || u.status === 'Locked').length;
  const pendingApproval = approvals.filter((a) => a.status === 'Pending').length;
  const adminUsers = managedUsers.filter((u) => u.role.toLowerCase().includes('admin')).length;
  const recUsers = managedUsers.filter((u) => u.department === 'Recruitment').length;
  const salesUsers = managedUsers.filter((u) => u.department === 'Sales').length;
  const liveSessions = activeSessions.filter((s) => s.active).length;
  const pendingRequests = userAccessRequests.filter((r) => r.status === 'Pending Manager' || r.status === 'Pending Admin').length;

  const cards: {label: string; value: number; tone: string; target: AdminSectionId}[] = [
    {label: 'Total Users', value: totalUsers, tone: 'text-slate-900', target: 'adm-uam-users'},
    {label: 'Active Users', value: activeUsers, tone: 'text-emerald-700', target: 'adm-uam-users'},
    {label: 'Inactive Users', value: inactiveUsers, tone: 'text-slate-600', target: 'adm-uam-inactive'},
    {label: 'Suspended Users', value: suspendedUsers, tone: 'text-amber-700', target: 'adm-uam-suspended'},
    {label: 'Pending Approval', value: pendingApproval, tone: 'text-indigo-700', target: 'adm-uam-approvals'},
    {label: 'Admin Users', value: adminUsers, tone: 'text-indigo-700', target: 'adm-uam-users'},
    {label: 'Recruitment Users', value: recUsers, tone: 'text-blue-700', target: 'adm-uam-users'},
    {label: 'Sales Users', value: salesUsers, tone: 'text-teal-700', target: 'adm-uam-users'},
    {label: 'Active Sessions', value: liveSessions, tone: 'text-emerald-700', target: 'adm-uam-sessions'},
    {label: 'Access Requests', value: pendingRequests, tone: pendingRequests > 0 ? 'text-amber-700' : 'text-slate-700', target: 'adm-uam-requests'},
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {cards.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => setActiveSection(c.target)}
            className="text-left p-4 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-colors"
          >
            <p className="text-[11px] font-medium text-slate-500">{c.label}</p>
            <p className={`text-2xl font-bold mt-1.5 tabular-nums ${c.tone}`}>{c.value}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-2">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {label: 'Add New User', target: 'adm-uam-add-user' as AdminSectionId},
              {label: 'Assign User Role', target: 'adm-uam-assign-role' as AdminSectionId},
              {label: 'Department Access', target: 'adm-uam-dept-access' as AdminSectionId},
              {label: 'Module Permissions', target: 'adm-uam-module-perms' as AdminSectionId},
              {label: 'Review Access Requests', target: 'adm-uam-requests' as AdminSectionId},
              {label: 'Export Access Report', target: 'adm-uam-reports' as AdminSectionId},
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setActiveSection(q.target)}
                className="px-3 py-2 text-left text-xs font-semibold text-indigo-700 bg-indigo-50/70 border border-indigo-200/80 rounded-lg hover:bg-indigo-100/70"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-2">Account Provisioning Workflow</h3>
          <ol className="space-y-1.5 text-xs text-slate-600 list-decimal list-inside">
            <li>Add employee information & official email (unique User ID).</li>
            <li>Select department, designation, and system role.</li>
            <li>Configure department and module permissions.</li>
            <li>Submit privileged accounts for approval when required.</li>
            <li>Activate account and send secure login invitation.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. All Users ---------------- */
function UamAllUsersTab({
  canEdit,
  onSelectUser,
}: {
  canEdit: boolean;
  onSelectUser: (userId: string, tab: AdminSectionId) => void;
}) {
  const {
    managedUsers,
    getUamProfile,
    updateUamLoginAccess,
    suspendManagedUser,
    resetManagedUserPassword,
    revokeAllSessionsForUser,
    updateManagedUser,
    terminateAndRevokeUser,
    securitySuiteConfig,
    notify,
  } = useAts();

  const [query, setQuery] = useState('');
  const [viewUser, setViewUser] = useState<ManagedUser | null>(null);
  const [editUser, setEditUser] = useState<ManagedUser | null>(null);
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return managedUsers;
    return managedUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.employeeCode || '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [managedUsers, query]);

  const handleSaveEdit = () => {
    if (!editUser) return;
    updateManagedUser(editUser.id, {
      name: editUser.name,
      designation: editUser.designation,
      reportingManager: editUser.reportingManager,
      phone: editUser.phone,
    });
    setEditUser(null);
  };

  const handleReset = () => {
    if (!resetTarget) return;
    const minLen = securitySuiteConfig.minPasswordLength || 12;
    if (newPassword.length < minLen) {
      notify(`Password must be at least ${minLen} characters.`, 'warning');
      return;
    }
    resetManagedUserPassword(resetTarget.id, newPassword);
    revokeAllSessionsForUser(resetTarget.email);
    setResetTarget(null);
    setNewPassword('');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search user ID, employee ID, name, email..."
            className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">{filtered.length} employee accounts</span>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6"><EmptyState title="No users found" description="Adjust your search filter or add a new employee account." /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 font-semibold">User / Emp ID</th>
                <th className="px-3 py-2.5 font-semibold">Employee</th>
                <th className="px-3 py-2.5 font-semibold">Dept / Designation</th>
                <th className="px-3 py-2.5 font-semibold">Role</th>
                <th className="px-3 py-2.5 font-semibold">Reporting Manager</th>
                <th className="px-3 py-2.5 font-semibold">Login Access</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Last Login / Created</th>
                <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => {
                const prof = getUamProfile(u);
                const loginEnabled = prof.loginEnabled && !u.loginRestricted && u.status === 'Active';
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-mono text-[10px] text-slate-600">
                      <p>{u.id.slice(0, 10)}</p>
                      <p className="text-slate-400">{u.employeeCode || '—'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-900">{u.name}</p>
                      <p className="text-[10px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-600">
                      <p>{u.departmentName || u.department}</p>
                      <p className="text-[10px] text-slate-400">{u.designation || u.role}</p>
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-800 whitespace-nowrap">{u.role}</td>
                    <td className="px-3 py-3 text-slate-600">{u.reportingManager || '—'}</td>
                    <td className="px-3 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(loginEnabled ? 'emerald' : 'rose')}`}>
                        {loginEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                          u.status === 'Active' ? 'emerald' : u.status === 'Suspended' || u.status === 'Locked' ? 'amber' : 'rose'
                        )}`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[10px] text-slate-500 whitespace-nowrap">
                      <p>{u.lastLogin || 'Never'}</p>
                      <p className="text-slate-400">Created {u.createdAt}</p>
                    </td>
                    <td className="px-3 py-3 text-right min-w-[260px]">
                      <div className="flex flex-wrap justify-end gap-1">
                        <button type="button" onClick={() => setViewUser(u)} className="px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-slate-300 rounded">View</button>
                        {canEdit && (
                          <>
                            <button type="button" onClick={() => setEditUser({...u})} className="px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-slate-300 rounded">Edit</button>
                            <button type="button" onClick={() => onSelectUser(u.id, 'adm-uam-assign-role')} className="px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">Role</button>
                            <button type="button" onClick={() => onSelectUser(u.id, 'adm-uam-module-perms')} className="px-1.5 py-0.5 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">Permissions</button>
                            {loginEnabled ? (
                              <button type="button" onClick={() => updateUamLoginAccess(u.id, {loginEnabled: false}, 'Disabled from All Users')} className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded">Disable Login</button>
                            ) : (
                              <button type="button" onClick={() => updateUamLoginAccess(u.id, {loginEnabled: true}, 'Enabled from All Users')} className="px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded">Enable Login</button>
                            )}
                            {u.status === 'Active' && (
                              <button type="button" onClick={() => suspendManagedUser(u.id)} className="px-1.5 py-0.5 text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded">Suspend</button>
                            )}
                            <button type="button" onClick={() => setResetTarget(u)} className="px-1.5 py-0.5 text-[10px] font-semibold bg-white border border-indigo-200 text-indigo-700 rounded">Reset PW</button>
                            <button type="button" onClick={() => revokeAllSessionsForUser(u.email)} className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded">Revoke</button>
                            {u.status !== 'Terminated' && (
                              <button type="button" onClick={() => terminateAndRevokeUser(u.id)} className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-600 text-white rounded">Terminate</button>
                            )}
                          </>
                        )}
                        <button type="button" onClick={() => onSelectUser(u.id, 'adm-uam-history')} className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 rounded">History</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(viewUser)} onClose={() => setViewUser(null)} title={viewUser?.name || 'User Profile'} maxWidth="max-w-md">
        {viewUser && (
          <div className="space-y-2 text-xs">
            <p><span className="font-semibold text-slate-600">User ID:</span> <span className="font-mono">{viewUser.id}</span></p>
            <p><span className="font-semibold text-slate-600">Employee ID:</span> {viewUser.employeeCode || '—'}</p>
            <p><span className="font-semibold text-slate-600">Official Email:</span> {viewUser.email}</p>
            <p><span className="font-semibold text-slate-600">Department:</span> {viewUser.departmentName || viewUser.department}</p>
            <p><span className="font-semibold text-slate-600">Designation:</span> {viewUser.designation || '—'}</p>
            <p><span className="font-semibold text-slate-600">Role:</span> {viewUser.role}</p>
            <p><span className="font-semibold text-slate-600">Reporting Manager:</span> {viewUser.reportingManager || '—'}</p>
            <p><span className="font-semibold text-slate-600">Status:</span> {viewUser.status}</p>
            <p><span className="font-semibold text-slate-600">MFA:</span> {viewUser.mfaEnabled ? 'Enabled' : 'Disabled'}</p>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(editUser)} onClose={() => setEditUser(null)} title={`Edit User — ${editUser?.name || ''}`} maxWidth="max-w-md">
        {editUser && (
          <div className="space-y-3">
            <div><label className={labelCls}>Full Name</label><input value={editUser.name} onChange={(e) => setEditUser({...editUser, name: e.target.value})} className={inputCls} /></div>
            <div><label className={labelCls}>Designation</label><input value={editUser.designation || ''} onChange={(e) => setEditUser({...editUser, designation: e.target.value})} className={inputCls} /></div>
            <div><label className={labelCls}>Reporting Manager</label><input value={editUser.reportingManager || ''} onChange={(e) => setEditUser({...editUser, reportingManager: e.target.value})} className={inputCls} /></div>
            <div><label className={labelCls}>Mobile Number</label><input value={editUser.phone} onChange={(e) => setEditUser({...editUser, phone: e.target.value})} className={inputCls} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditUser(null)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
              <button type="button" onClick={handleSaveEdit} className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg">Save Changes</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(resetTarget)} onClose={() => setResetTarget(null)} title={`Reset Password — ${resetTarget?.name || ''}`} maxWidth="max-w-sm">
        <div className="space-y-4">
          <div>
            <label className={labelCls}>New Temporary Password (min {securitySuiteConfig.minPasswordLength} chars)</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResetTarget(null)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
            <button type="button" onClick={handleReset} className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg">Reset Password</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- 3. Add New User ---------------- */
function UamAddUserTab({canEdit}: {canEdit: boolean}) {
  const {addManagedUser, addApprovalRequest, managedUsers, securitySuiteConfig, notify, setActiveSection} = useAts();
  const [form, setForm] = useState({
    employeeCode: '',
    name: '',
    email: '',
    phone: '',
    department: 'Recruitment',
    designation: 'Recruiter',
    reportingManager: 'Recruitment Manager',
    joiningDate: '2026-12-22',
    username: '',
    activationMode: 'temp_password' as 'temp_password' | 'activation_link',
    tempPassword: '',
    mfaRequired: true,
    status: 'Active' as 'Active' | 'Inactive',
    role: 'Recruiter',
    submitForApproval: false,
  });

  const deptRoles = UAM_ROLE_BY_DEPT[form.department] || ['Recruiter'];

  const handleCreate = () => {
    if (!canEdit) {
      notify('Only authorized Admin or Super Admin users can create accounts.', 'warning');
      return;
    }
    if (!form.name.trim() || !form.email.trim()) {
      notify('Employee name and official email are required.', 'warning');
      return;
    }
    if (managedUsers.some((u) => u.email.toLowerCase() === form.email.trim().toLowerCase())) {
      notify('An account with this official email already exists (accounts cannot be shared).', 'warning');
      return;
    }
    const minLen = securitySuiteConfig.minPasswordLength || 12;
    if (form.activationMode === 'temp_password' && form.tempPassword.length < minLen) {
      notify(`Temporary password must be at least ${minLen} characters.`, 'warning');
      return;
    }

    const mappedDept: Department =
      form.department === 'Sales' ? 'Sales' : 'Recruitment';
    const isPrivileged = form.role === 'Super Admin' || form.role === 'Admin' || form.role === 'IT Admin';
    const needsApproval = form.submitForApproval || isPrivileged;

    const newUser: ManagedUser = {
      id: `usr-${Date.now()}`,
      employeeCode: form.employeeCode.trim() || `EMP${Math.floor(100 + Math.random() * 900)}`,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || '—',
      password:
        form.activationMode === 'temp_password'
          ? form.tempPassword
          : `pending-${Math.random().toString(36).slice(2, 14)}`,
      role: form.role,
      roleId: form.role.toLowerCase().replace(/\s+/g, '-'),
      department: mappedDept,
      departmentName: form.department,
      designation: form.designation,
      reportingManager: form.reportingManager,
      joiningDate: form.joiningDate,
      mfaEnabled: form.mfaRequired,
      mustChangePassword: true,
      deviceStatus: 'Trusted',
      status: needsApproval ? 'Inactive' : form.status,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    addManagedUser(newUser);
    if (needsApproval) {
      addApprovalRequest({
        activity: isPrivileged ? 'Grant privileged access' : 'Activate new employee account',
        authority: isPrivileged ? 'Super Admin' : 'Admin',
        requestedBy: 'Admin',
        targetLabel: `${newUser.name} (${newUser.role})`,
        details: `Onboarding account awaiting approval for ${form.department}.`,
      });
    }
    notify(
      needsApproval
        ? 'User created and submitted for approval before activation.'
        : 'User account created and secure login invitation queued.',
      'success'
    );
    setActiveSection('adm-uam-users');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-3"><h3 className="text-sm font-bold text-slate-900">1. Employee Information</h3></div>
        <div><label className={labelCls}>Employee ID</label><input value={form.employeeCode} onChange={(e) => setForm({...form, employeeCode: e.target.value})} placeholder="EMP006" className={inputCls} /></div>
        <div><label className={labelCls}>Employee Name *</label><input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} placeholder="Full name" className={inputCls} /></div>
        <div><label className={labelCls}>Official Email *</label><input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value, username: e.target.value.split('@')[0]})} placeholder="employee@company.com" className={inputCls} /></div>
        <div><label className={labelCls}>Mobile Number</label><input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} placeholder="+1 555-0140" className={inputCls} /></div>
        <div><label className={labelCls}>Reporting Manager</label><input value={form.reportingManager} onChange={(e) => setForm({...form, reportingManager: e.target.value})} className={inputCls} /></div>
        <div><label className={labelCls}>Joining Date</label><input type="date" value={form.joiningDate} onChange={(e) => setForm({...form, joiningDate: e.target.value})} className={inputCls} /></div>

        <div className="lg:col-span-3 pt-2 border-t border-slate-100"><h3 className="text-sm font-bold text-slate-900">2. Department & Role Assignment</h3></div>
        <div>
          <label className={labelCls}>Department</label>
          <select
            value={form.department}
            onChange={(e) => {
              const dept = e.target.value;
              const roles = UAM_ROLE_BY_DEPT[dept] || ['Recruiter'];
              setForm({...form, department: dept, role: roles[0], designation: roles[0]});
            }}
            className={inputCls}
          >
            {Object.keys(UAM_ROLE_BY_DEPT).map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>System Role</label>
          <select value={form.role} onChange={(e) => setForm({...form, role: e.target.value, designation: e.target.value})} className={inputCls}>
            {deptRoles.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div><label className={labelCls}>Designation</label><input value={form.designation} onChange={(e) => setForm({...form, designation: e.target.value})} className={inputCls} /></div>

        <div className="lg:col-span-3 pt-2 border-t border-slate-100"><h3 className="text-sm font-bold text-slate-900">3. Login Information</h3></div>
        <div><label className={labelCls}>Username</label><input value={form.username} onChange={(e) => setForm({...form, username: e.target.value})} className={inputCls} /></div>
        <div>
          <label className={labelCls}>Provisioning Method</label>
          <select value={form.activationMode} onChange={(e) => setForm({...form, activationMode: e.target.value as 'temp_password' | 'activation_link'})} className={inputCls}>
            <option value="temp_password">Temporary Password</option>
            <option value="activation_link">Secure Activation Link</option>
          </select>
        </div>
        {form.activationMode === 'temp_password' ? (
          <div><label className={labelCls}>Temporary Password (min {securitySuiteConfig.minPasswordLength})</label><input type="password" value={form.tempPassword} onChange={(e) => setForm({...form, tempPassword: e.target.value})} className={inputCls} /></div>
        ) : (
          <div className="flex items-end"><p className="text-[11px] text-slate-500 p-2 bg-slate-50 border border-slate-200 rounded-lg w-full">One-time activation link will be sent to the official email.</p></div>
        )}
        <div>
          <label className={labelCls}>Account Status</label>
          <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value as 'Active' | 'Inactive'})} className={inputCls}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-700 pt-5">
          <input type="checkbox" checked={form.mfaRequired} onChange={(e) => setForm({...form, mfaRequired: e.target.checked})} />
          Require MFA on login
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-700 pt-5">
          <input type="checkbox" checked={form.submitForApproval} onChange={(e) => setForm({...form, submitForApproval: e.target.checked})} />
          Submit for Approval before activation
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
        <button type="button" onClick={handleCreate} className="px-5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
          Create Employee Login Account
        </button>
      </div>
    </div>
  );
}

/* ---------------- 4. Assign User Role ---------------- */
function UamAssignRoleTab({canEdit, selectedUserId, onChangeUser}: {canEdit: boolean; selectedUserId: string; onChangeUser: (id: string) => void}) {
  const {managedUsers, assignUamUserRole} = useAts();
  const user = managedUsers.find((u) => u.id === selectedUserId) || managedUsers[0];
  const [department, setDepartment] = useState(user?.departmentName || user?.department || 'Recruitment');
  const [role, setRole] = useState(user?.role || 'Recruiter');
  const [designation, setDesignation] = useState(user?.designation || user?.role || 'Recruiter');
  const [remarks, setRemarks] = useState('');

  const availableRoles = UAM_ROLE_BY_DEPT[department] || ['Recruiter'];

  const handleSave = () => {
    if (!user) return;
    assignUamUserRole(user.id, department, designation, role, remarks || 'Admin role assignment');
    setRemarks('');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 max-w-2xl space-y-4">
      <h3 className="text-sm font-bold text-slate-900">Assign or Change User Role</h3>
      <div>
        <label className={labelCls}>Select Employee</label>
        <select
          value={user?.id || ''}
          onChange={(e) => {
            onChangeUser(e.target.value);
            const next = managedUsers.find((m) => m.id === e.target.value);
            if (next) {
              setDepartment(next.departmentName || next.department);
              setRole(next.role);
              setDesignation(next.designation || next.role);
            }
          }}
          className={inputCls}
        >
          {managedUsers.map((u) => (
            <option key={u.id} value={u.id}>{u.name} ({u.employeeCode || u.id.slice(0, 6)}) — Current: {u.role}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Select Department</label>
          <select
            value={department}
            onChange={(e) => {
              const d = e.target.value;
              const rs = UAM_ROLE_BY_DEPT[d] || ['Recruiter'];
              setDepartment(d);
              setRole(rs[0]);
              setDesignation(rs[0]);
            }}
            className={inputCls}
          >
            {Object.keys(UAM_ROLE_BY_DEPT).map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Select System Role</label>
          <select value={role} onChange={(e) => setRole(e.target.value)} className={inputCls}>
            {availableRoles.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className={labelCls}>Select Designation</label>
        <input value={designation} onChange={(e) => setDesignation(e.target.value)} className={inputCls} />
      </div>
      <div>
        <label className={labelCls}>Audit Remarks / Reason</label>
        <input value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g., Promoted to Team Lead" className={inputCls} />
      </div>
      <p className="text-[11px] text-slate-500">
        Privileged roles (Admin / Super Admin / IT Admin) automatically log an approval request. Users cannot escalate their own role.
      </p>
      {canEdit && (
        <button type="button" onClick={handleSave} className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
          Save Role Assignment
        </button>
      )}
    </div>
  );
}

/* ---------------- 5. Department Access ---------------- */
function UamDeptAccessTab({canEdit, selectedUserId, onChangeUser}: {canEdit: boolean; selectedUserId: string; onChangeUser: (id: string) => void}) {
  const {managedUsers, getUamProfile, setUamDepartmentAccess} = useAts();
  const user = managedUsers.find((u) => u.id === selectedUserId) || managedUsers[0];
  const prof = user ? getUamProfile(user) : null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Department Access Controls</h3>
          <p className="text-xs text-slate-500">Users can only view departments authorized for their role and responsibilities.</p>
        </div>
        <select value={user?.id || ''} onChange={(e) => onChangeUser(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
          {managedUsers.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
        </select>
      </div>
      {user && prof && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {UAM_DEPARTMENTS.map((dept) => {
            const allowed = prof.departmentAccess[dept];
            return (
              <div key={dept} className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/40">
                <div>
                  <p className="text-xs font-bold text-slate-900">{dept}</p>
                  <p className={`text-[10px] font-semibold ${allowed ? 'text-emerald-700' : 'text-rose-700'}`}>{allowed ? 'Allow' : 'Deny'}</p>
                </div>
                <button
                  type="button"
                  disabled={!canEdit}
                  onClick={() => setUamDepartmentAccess(user.id, dept, !allowed)}
                  className={`px-2.5 py-1 text-[10px] font-semibold rounded-md border ${
                    allowed
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-white text-slate-600 border-slate-300'
                  }`}
                >
                  {allowed ? 'Deny' : 'Allow'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- 6. Module Permissions ---------------- */
function UamModulePermsTab({canEdit, selectedUserId, onChangeUser}: {canEdit: boolean; selectedUserId: string; onChangeUser: (id: string) => void}) {
  const {managedUsers, getUamProfile, setUamModulePermission} = useAts();
  const user = managedUsers.find((u) => u.id === selectedUserId) || managedUsers[0];
  const prof = user ? getUamProfile(user) : null;

  const renderGroup = (title: string, prefix: 'rec' | 'sales', list: string[]) => (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <h3 className="text-sm font-bold text-slate-900 mb-3">{title}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {list.map((mod) => {
          const key = `${prefix}:${mod}`;
          const enabled = Boolean(prof?.moduleAccess[key]);
          return (
            <label key={key} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-indigo-300 cursor-pointer">
              <span className="text-xs text-slate-800">{mod}</span>
              <input
                type="checkbox"
                checked={enabled}
                disabled={!canEdit}
                onChange={(e) => user && setUamModulePermission(user.id, key, e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-semibold text-slate-700">Select employee to configure Recruitment & Sales module access:</p>
        <select value={user?.id || ''} onChange={(e) => onChangeUser(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
          {managedUsers.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
        </select>
      </div>
      {renderGroup('Recruitment Modules (16)', 'rec', UAM_RECRUITMENT_MODULES)}
      {renderGroup('Sales Modules (16)', 'sales', UAM_SALES_MODULES)}
    </div>
  );
}

/* ---------------- 7. Page & Action Permissions ---------------- */
function UamPagePermsTab({canEdit, selectedUserId, onChangeUser}: {canEdit: boolean; selectedUserId: string; onChangeUser: (id: string) => void}) {
  const {managedUsers, getUamProfile, setUamPageActionPermission} = useAts();
  const [group, setGroup] = useState<'rec' | 'sales'>('rec');
  const user = managedUsers.find((u) => u.id === selectedUserId) || managedUsers[0];
  const prof = user ? getUamProfile(user) : null;
  const modules = group === 'rec' ? UAM_RECRUITMENT_MODULES : UAM_SALES_MODULES;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setGroup('rec')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${group === 'rec' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Recruitment</button>
          <button type="button" onClick={() => setGroup('sales')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${group === 'sales' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Sales</button>
        </div>
        <select value={user?.id || ''} onChange={(e) => onChangeUser(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg">
          {managedUsers.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Module</th>
              {UAM_ACTION_FLAGS.map((f) => (
                <th key={f.key} className="px-2.5 py-2.5 font-semibold text-center" title={f.desc}>{f.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {modules.map((mod) => {
              const key = `${group}:${mod}`;
              const row = prof?.pagePermissions[key];
              return (
                <tr key={key} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">{mod}</td>
                  {UAM_ACTION_FLAGS.map((f) => (
                    <td key={f.key} className="px-2.5 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={Boolean(row?.[f.key])}
                        disabled={!canEdit}
                        onChange={(e) => user && setUamPageActionPermission(user.id, key, f.key, e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- 8. User Login Access ---------------- */
function UamLoginAccessTab({canEdit}: {canEdit: boolean}) {
  const {
    managedUsers,
    getUamProfile,
    updateUamLoginAccess,
    suspendManagedUser,
    forcePasswordChangeForUser,
    updateManagedUser,
    revokeAllSessionsForUser,
  } = useAts();

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200">
        <h3 className="text-sm font-bold text-slate-900">Employee Login Controls</h3>
        <p className="text-xs text-slate-500">Enable/disable logins, enforce MFA, restrict by IP/device, and configure expiry dates.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Employee</th>
              <th className="px-3 py-2.5 font-semibold">Login Status</th>
              <th className="px-3 py-2.5 font-semibold">MFA</th>
              <th className="px-3 py-2.5 font-semibold">IP Restrict</th>
              <th className="px-3 py-2.5 font-semibold">Device Restrict</th>
              <th className="px-3 py-2.5 font-semibold">Login Expiry</th>
              <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {managedUsers.map((u) => {
              const prof = getUamProfile(u);
              return (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-3">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-[10px] text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => updateUamLoginAccess(u.id, {loginEnabled: !prof.loginEnabled})}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(prof.loginEnabled ? 'emerald' : 'rose')}`}
                    >
                      {prof.loginEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={Boolean(u.mfaEnabled)}
                      disabled={!canEdit}
                      onChange={(e) => updateManagedUser(u.id, {mfaEnabled: e.target.checked})}
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={prof.restrictByIp}
                      disabled={!canEdit}
                      onChange={(e) => updateUamLoginAccess(u.id, {restrictByIp: e.target.checked})}
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      checked={prof.restrictUntrustedDevices}
                      disabled={!canEdit}
                      onChange={(e) => updateUamLoginAccess(u.id, {restrictUntrustedDevices: e.target.checked})}
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="date"
                      disabled={!canEdit}
                      value={prof.loginExpiryDate || ''}
                      onChange={(e) => updateUamLoginAccess(u.id, {loginExpiryDate: e.target.value})}
                      className="px-2 py-1 text-[10px] border border-slate-300 rounded"
                    />
                  </td>
                  <td className="px-3 py-3 text-right space-x-1 whitespace-nowrap">
                    {canEdit && (
                      <>
                        <button type="button" onClick={() => suspendManagedUser(u.id)} className="px-2 py-1 text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded">Suspend</button>
                        <button type="button" onClick={() => forcePasswordChangeForUser(u.id)} className="px-2 py-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">Force PW Reset</button>
                        <button type="button" onClick={() => revokeAllSessionsForUser(u.email)} className="px-2 py-1 text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded">Revoke Sessions</button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- Main Shell ---------------- */
export function UserAccessManagementPage({initialTab}: {initialTab: UamTabId}) {
  const {currentUser, setActiveSection, managedUsers} = useAts();
  const canEdit = currentUser?.id === 'admin' || currentUser?.id === 'super-admin';
  const [selectedUserId, setSelectedUserId] = useState<string>(managedUsers[0]?.id || '');

  const activeMeta = UAM_TABS.find((t) => t.id === initialTab) || UAM_TABS[0];

  const handleSelectUserAndGo = (userId: string, section: AdminSectionId) => {
    setSelectedUserId(userId);
    setActiveSection(section);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin Dashboard · User Access Management"
        title={activeMeta.label}
        subtitle="Manage employee accounts, login access, department access, module and action permissions, devices, sessions, and access requests."
        action={
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
              canEdit ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {canEdit ? 'Authorized Admin Access' : 'Read-Only View'}
          </span>
        }
      />

      <div className="bg-white border border-slate-200 rounded-xl p-1.5 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {UAM_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === initialTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.sectionId)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {initialTab === 'dashboard' && <UamDashboardTab />}
      {initialTab === 'users' && <UamAllUsersTab canEdit={canEdit} onSelectUser={handleSelectUserAndGo} />}
      {initialTab === 'add-user' && <UamAddUserTab canEdit={canEdit} />}
      {initialTab === 'assign-role' && <UamAssignRoleTab canEdit={canEdit} selectedUserId={selectedUserId} onChangeUser={setSelectedUserId} />}
      {initialTab === 'dept-access' && <UamDeptAccessTab canEdit={canEdit} selectedUserId={selectedUserId} onChangeUser={setSelectedUserId} />}
      {initialTab === 'module-perms' && <UamModulePermsTab canEdit={canEdit} selectedUserId={selectedUserId} onChangeUser={setSelectedUserId} />}
      {initialTab === 'page-perms' && <UamPagePermsTab canEdit={canEdit} selectedUserId={selectedUserId} onChangeUser={setSelectedUserId} />}
      {initialTab === 'login-access' && <UamLoginAccessTab canEdit={canEdit} />}
      {initialTab === 'ip' && <UamIpTab canEdit={canEdit} />}
      {initialTab === 'devices' && <UamDevicesTab canEdit={canEdit} />}
      {initialTab === 'sessions' && <UamSessionsTab canEdit={canEdit} />}
      {initialTab === 'requests' && <UamRequestsTab canEdit={canEdit} />}
      {initialTab === 'approvals' && <UamApprovalsTab canEdit={canEdit} />}
      {initialTab === 'suspended' && <UamStatusUsersTab mode="suspended" canEdit={canEdit} />}
      {initialTab === 'inactive' && <UamStatusUsersTab mode="inactive" canEdit={canEdit} />}
      {initialTab === 'history' && <UamHistoryTab />}
      {initialTab === 'reports' && <UamReportsTab />}
    </div>
  );
}

export {UserX};
