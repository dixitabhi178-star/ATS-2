import React, {useMemo, useState} from 'react';
import {
  Activity,
  AlertTriangle,
  Database,
  Download,
  FileText,
  Fingerprint,
  Globe,
  History,
  KeyRound,
  Laptop,
  Lock,
  MonitorCheck,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sliders,
  Unlock,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {AdminSectionId, Department, ManagedUser} from '../../types/ats';
import {SecurityRoleMatrixRow, SecuritySuiteTabId} from '../../types/securitySuite';
import {EmptyState, Modal, PageHeader} from '../shared/UIPrimitives';
import {
  SecurityAlertsTab,
  SecurityApiTab,
  SecurityAuditLogsTab,
  SecurityBackupTab,
  SecurityConfigTab,
  SecurityDataAccessTab,
  SecurityExportsTab,
  SecurityFailedLoginsTab,
  SecurityLockoutTab,
  SecurityLoginHistoryTab,
  SecuritySessionsTab,
} from './SecuritySuiteOps';

export const SECURITY_TABS: {
  id: SecuritySuiteTabId;
  sectionId: AdminSectionId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'dashboard', sectionId: 'adm-sec-dashboard', label: 'Security Dashboard', icon: ShieldCheck},
  {id: 'user-access', sectionId: 'adm-sec-user-access', label: 'User Access Control', icon: Users},
  {id: 'roles', sectionId: 'adm-sec-roles', label: 'Role & Permission Management', icon: UserCog},
  {id: 'auth', sectionId: 'adm-sec-auth', label: 'Login & Authentication', icon: KeyRound},
  {id: 'password', sectionId: 'adm-sec-password', label: 'Password Policy', icon: Lock},
  {id: 'mfa', sectionId: 'adm-sec-mfa', label: 'Multi-Factor Auth (MFA)', icon: Fingerprint},
  {id: 'ip', sectionId: 'adm-sec-ip', label: 'IP Address Restrictions', icon: Globe},
  {id: 'devices', sectionId: 'adm-sec-devices', label: 'Device Management', icon: Laptop},
  {id: 'sessions', sectionId: 'adm-sec-sessions', label: 'Session Management', icon: Activity},
  {id: 'login-history', sectionId: 'adm-sec-login-history', label: 'Login History', icon: History},
  {id: 'failed-logins', sectionId: 'adm-sec-failed-logins', label: 'Failed Login Attempts', icon: ShieldOff},
  {id: 'lockout', sectionId: 'adm-sec-lockout', label: 'Account Lockout Policy', icon: RotateCcw},
  {id: 'data-access', sectionId: 'adm-sec-data-access', label: 'Data Access Control', icon: Sliders},
  {id: 'exports', sectionId: 'adm-sec-exports', label: 'Download & Export Restrictions', icon: Download},
  {id: 'api', sectionId: 'adm-sec-api', label: 'API Security', icon: MonitorCheck},
  {id: 'alerts', sectionId: 'adm-sec-alerts', label: 'Security Alerts', icon: ShieldAlert},
  {id: 'audit', sectionId: 'adm-sec-audit', label: 'Audit Logs', icon: FileText},
  {id: 'backup', sectionId: 'adm-sec-backup', label: 'Backup & Recovery', icon: Database},
  {id: 'config', sectionId: 'adm-sec-config', label: 'Security Configuration', icon: Settings},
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

function ToggleCard({
  title,
  description,
  checked,
  disabled,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      className={`flex items-start justify-between gap-4 p-3.5 rounded-xl border border-slate-200 bg-white ${
        disabled ? 'opacity-65 cursor-not-allowed' : 'hover:border-slate-300 cursor-pointer'
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-900">{title}</p>
        <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{description}</p>
      </div>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 shrink-0"
      />
    </label>
  );
}

const isValidIpOrCidrList = (raw: string): boolean => {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  const ipv4Cidr = /^(\d{1,3}\.){3}\d{1,3}(\/([0-9]|[1-2][0-9]|3[0-2]))?$/;
  return trimmed.split(',').every((item) => {
    const token = item.trim();
    if (!token) return true;
    if (!ipv4Cidr.test(token)) return false;
    const octets = token.split('/')[0].split('.').map(Number);
    return octets.every((n) => n >= 0 && n <= 255);
  });
};

const generateRecoveryCodes = (): string[] => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const codes: string[] = [];
  for (let i = 0; i < 6; i += 1) {
    const bytes = new Uint8Array(8);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let j = 0; j < 8; j += 1) bytes[j] = Math.floor(Math.random() * 256);
    }
    const raw = Array.from(bytes, (b) => chars[b % chars.length]).join('');
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
};

/* ---------------- 1. Security Dashboard ---------------- */
function SecurityDashboardTab() {
  const {
    managedUsers,
    activeSessions,
    loginHistory,
    securityDevices,
    securityAlerts,
    auditLogs,
    setActiveSection,
  } = useAts();

  const activeUsers = managedUsers.filter((u) => u.status === 'Active').length;
  const inactiveUsers = managedUsers.filter((u) => u.status !== 'Active').length;
  const liveSessions = activeSessions.filter((s) => s.active).length;
  const failedLogins = loginHistory.filter((e) => e.status === 'Failed').length;
  const lockedAccounts = managedUsers.filter((u) => u.status === 'Locked').length;
  const unauthorizedAttempts =
    securityAlerts.filter((a) => a.category === 'Unauthorized Access').length +
    loginHistory.filter((e) => e.status === 'Suspicious').length;
  const unrecognizedDevices = securityDevices.filter(
    (d) => d.trustStatus === 'Pending Review' || d.trustStatus === 'Untrusted'
  ).length;
  const mfaEnabledUsers = managedUsers.filter((u) => u.mfaEnabled).length;
  const openAlerts = securityAlerts.filter((a) => a.status === 'Open').length;

  const kpis: {label: string; value: number; tone: string; target: AdminSectionId}[] = [
    {label: 'Total Active Users', value: activeUsers, tone: 'text-emerald-700', target: 'adm-sec-user-access'},
    {label: 'Inactive Users', value: inactiveUsers, tone: 'text-slate-700', target: 'adm-sec-user-access'},
    {label: 'Active Sessions', value: liveSessions, tone: 'text-indigo-700', target: 'adm-sec-sessions'},
    {label: 'Failed Login Attempts', value: failedLogins, tone: 'text-rose-700', target: 'adm-sec-failed-logins'},
    {label: 'Locked Accounts', value: lockedAccounts, tone: 'text-amber-700', target: 'adm-sec-lockout'},
    {label: 'Unauthorized Attempts', value: unauthorizedAttempts, tone: 'text-rose-700', target: 'adm-sec-alerts'},
    {label: 'Unrecognized Devices', value: unrecognizedDevices, tone: 'text-amber-700', target: 'adm-sec-devices'},
    {label: 'MFA Enabled Users', value: mfaEnabledUsers, tone: 'text-emerald-700', target: 'adm-sec-mfa'},
    {label: 'Open Security Alerts', value: openAlerts, tone: openAlerts > 0 ? 'text-rose-700' : 'text-emerald-700', target: 'adm-sec-alerts'},
    {label: 'Recent Admin Activities', value: auditLogs.length, tone: 'text-indigo-700', target: 'adm-sec-audit'},
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => setActiveSection(kpi.target)}
            className="text-left p-4 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-colors"
          >
            <p className="text-[11px] font-medium text-slate-500 leading-tight">{kpi.label}</p>
            <p className={`text-2xl font-bold mt-1.5 tabular-nums ${kpi.tone}`}>{kpi.value}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Active Security Alerts</h3>
            <button
              type="button"
              onClick={() => setActiveSection('adm-sec-alerts')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {securityAlerts.slice(0, 4).map((a) => (
              <div key={a.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{a.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{a.userOrIp} · {a.timestamp}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${badgeCls(
                    a.severity === 'Critical' || a.severity === 'High' ? 'rose' : 'amber'
                  )}`}
                >
                  {a.severity}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Recent Admin Activities</h3>
            <button
              type="button"
              onClick={() => setActiveSection('adm-sec-audit')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Open Audit Log
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {log.module}: {log.action}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    {log.actor} · {log.recordLabel}
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">{log.timestamp}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 2. User Access Control ---------------- */
function SecurityUserAccessTab({canEdit}: {canEdit: boolean}) {
  const {
    managedUsers,
    loginHistory,
    addManagedUser,
    updateManagedUser,
    resetManagedUserPassword,
    unlockManagedUser,
    forcePasswordChangeForUser,
    suspendManagedUser,
    revokeAllSessionsForUser,
    toggleUserLoginRestriction,
    securitySuiteConfig,
    notify,
  } = useAts();

  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [historyTarget, setHistoryTarget] = useState<ManagedUser | null>(null);

  const [form, setForm] = useState({
    employeeCode: '',
    name: '',
    email: '',
    department: 'Recruitment' as Department,
    designation: 'Recruiter',
    role: 'Recruiter',
    phone: '',
    mfaEnabled: true,
    tempPassword: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return managedUsers;
    return managedUsers.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.employeeCode || '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [managedUsers, query]);

  const handleCreateUser = () => {
    if (!form.name.trim() || !form.email.trim()) {
      notify('Employee name and official email are required.', 'warning');
      return;
    }
    const minLen = securitySuiteConfig.minPasswordLength || 12;
    if (form.tempPassword.length < minLen) {
      notify(`Initial password must be at least ${minLen} characters.`, 'warning');
      return;
    }
    const newUser: ManagedUser = {
      id: `usr-${Date.now()}`,
      employeeCode: form.employeeCode.trim() || `EMP${Math.floor(100 + Math.random() * 900)}`,
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || '—',
      password: form.tempPassword,
      role: form.role,
      roleId: form.role.toLowerCase().replace(/\s+/g, '-'),
      department: form.department,
      designation: form.designation,
      mfaEnabled: form.mfaEnabled,
      mustChangePassword: true,
      deviceStatus: 'Trusted',
      status: 'Active',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    addManagedUser(newUser);
    setCreateOpen(false);
    setForm({
      employeeCode: '',
      name: '',
      email: '',
      department: 'Recruitment',
      designation: 'Recruiter',
      role: 'Recruiter',
      phone: '',
      mfaEnabled: true,
      tempPassword: '',
    });
  };

  const handleResetPassword = () => {
    if (!resetTarget) return;
    const minLen = securitySuiteConfig.minPasswordLength || 12;
    if (newPassword.length < minLen) {
      notify(`Password must be at least ${minLen} characters.`, 'warning');
      return;
    }
    resetManagedUserPassword(resetTarget.id, newPassword);
    forcePasswordChangeForUser(resetTarget.id);
    if (securitySuiteConfig.logoutOnPasswordReset) {
      revokeAllSessionsForUser(resetTarget.email);
    }
    setResetTarget(null);
    setNewPassword('');
  };

  const userHistory = useMemo(
    () =>
      historyTarget
        ? loginHistory.filter((h) => h.email.toLowerCase() === historyTarget.email.toLowerCase())
        : [],
    [historyTarget, loginHistory]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, name, email, role..."
            className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <UserPlus className="w-3.5 h-3.5" /> Create User Access
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No employee accounts found"
            description="Create user access records to manage logins, MFA, and device trust."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Emp ID</th>
                <th className="px-3 py-2.5 font-semibold">Employee</th>
                <th className="px-3 py-2.5 font-semibold">Dept / Designation</th>
                <th className="px-3 py-2.5 font-semibold">Role</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">MFA</th>
                <th className="px-3 py-2.5 font-semibold">Device</th>
                <th className="px-3 py-2.5 font-semibold">Last Login</th>
                <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-3 font-mono text-slate-600">{u.employeeCode || u.id.slice(0, 8)}</td>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-[10px] text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-3 py-3 text-slate-600">
                    <p>{u.department}</p>
                    <p className="text-[10px] text-slate-400">{u.designation || u.role}</p>
                  </td>
                  <td className="px-3 py-3 text-slate-700">{u.role}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                        u.status === 'Active'
                          ? 'emerald'
                          : u.status === 'Locked' || u.status === 'Suspended'
                          ? 'amber'
                          : 'rose'
                      )}`}
                    >
                      {u.status}
                    </span>
                    {u.loginRestricted && (
                      <span className="ml-1 text-[10px] font-semibold text-rose-600">Restricted</span>
                    )}
                    {u.mustChangePassword && (
                      <p className="text-[10px] text-amber-700 mt-0.5">PW reset required</p>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                        u.mfaEnabled ? 'emerald' : 'slate'
                      )}`}
                    >
                      {u.mfaEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-slate-600">{u.deviceStatus || 'Trusted'}</td>
                  <td className="px-3 py-3 text-slate-500 whitespace-nowrap">{u.lastLogin || 'Never'}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex flex-wrap justify-end gap-1">
                      {canEdit && u.status !== 'Active' && u.status !== 'Locked' && (
                        <button
                          type="button"
                          onClick={() => updateManagedUser(u.id, {status: 'Active'})}
                          className="px-2 py-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded"
                        >
                          Activate
                        </button>
                      )}
                      {canEdit && u.status === 'Active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateManagedUser(u.id, {status: 'Inactive'})}
                            className="px-2 py-1 text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded"
                          >
                            Deactivate
                          </button>
                          <button
                            type="button"
                            onClick={() => suspendManagedUser(u.id)}
                            className="px-2 py-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded"
                          >
                            Suspend
                          </button>
                        </>
                      )}
                      {canEdit && u.status === 'Locked' && (
                        <button
                          type="button"
                          onClick={() => unlockManagedUser(u.id)}
                          className="inline-flex items-center gap-0.5 px-2 py-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded"
                        >
                          <Unlock className="w-2.5 h-2.5" /> Unlock
                        </button>
                      )}
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => setResetTarget(u)}
                            className="px-2 py-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded"
                          >
                            Reset PW
                          </button>
                          <button
                            type="button"
                            onClick={() => forcePasswordChangeForUser(u.id)}
                            className="px-2 py-1 text-[10px] font-semibold text-indigo-700 bg-white border border-indigo-200 rounded"
                          >
                            Force Change
                          </button>
                          <button
                            type="button"
                            onClick={() => revokeAllSessionsForUser(u.email)}
                            className="px-2 py-1 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded"
                          >
                            Revoke Sessions
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleUserLoginRestriction(u.id)}
                            className="px-2 py-1 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded"
                          >
                            {u.loginRestricted ? 'Allow Login' : 'Restrict'}
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setHistoryTarget(u)}
                        className="px-2 py-1 text-[10px] font-semibold text-slate-700 bg-white border border-slate-300 rounded"
                      >
                        History
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create User Access" maxWidth="max-w-lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Employee ID</label>
            <input value={form.employeeCode} onChange={(e) => setForm({...form, employeeCode: e.target.value})} placeholder="REC006" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Full Name *</label>
            <input value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} placeholder="Jane Doe" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Official Email *</label>
            <input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} placeholder="jane.doe@company.com" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Phone</label>
            <input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} placeholder="+1 555-0100" className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Department</label>
            <select value={form.department} onChange={(e) => setForm({...form, department: e.target.value as Department})} className={inputCls}>
              <option value="Recruitment">Recruitment</option>
              <option value="Sales">Sales</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Role</label>
            <select value={form.role} onChange={(e) => setForm({...form, role: e.target.value})} className={inputCls}>
              {['Admin', 'Manager', 'Team Lead', 'Recruiter', 'Sales'].map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Designation</label>
            <input value={form.designation} onChange={(e) => setForm({...form, designation: e.target.value})} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Initial Password (min {securitySuiteConfig.minPasswordLength})</label>
            <input type="password" value={form.tempPassword} onChange={(e) => setForm({...form, tempPassword: e.target.value})} className={inputCls} />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={form.mfaEnabled} onChange={(e) => setForm({...form, mfaEnabled: e.target.checked})} />
              Require MFA on sign-in
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setCreateOpen(false)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
              <button type="button" onClick={handleCreateUser} className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Create Access</button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(resetTarget)} onClose={() => setResetTarget(null)} title={`Reset Password — ${resetTarget?.name || ''}`} maxWidth="max-w-sm">
        <div className="space-y-4">
          <div>
            <label className={labelCls}>New Temporary Password (min {securitySuiteConfig.minPasswordLength} chars)</label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResetTarget(null)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
            <button type="button" onClick={handleResetPassword} className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Reset & Force Change</button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title={`Login History — ${historyTarget?.name || ''}`} maxWidth="max-w-2xl">
        {userHistory.length === 0 ? (
          <EmptyState title="No login activity" description="No recorded sign-in events for this employee yet." />
        ) : (
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">IP</th>
                <th className="px-3 py-2 font-semibold">Device</th>
                <th className="px-3 py-2 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {userHistory.map((h) => (
                <tr key={h.id}>
                  <td className="px-3 py-2 font-semibold">{h.status}</td>
                  <td className="px-3 py-2 font-mono text-[11px]">{h.ipAddress}</td>
                  <td className="px-3 py-2">{h.device}</td>
                  <td className="px-3 py-2 text-slate-500">{h.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Modal>
    </div>
  );
}

/* ---------------- 3. Role & Permission Management ---------------- */
function SecurityRolesTab({canEdit}: {canEdit: boolean}) {
  const {securityRoleMatrix, toggleSecurityRolePermission} = useAts();
  const flags: (keyof Omit<SecurityRoleMatrixRow, 'role' | 'accessScope'>)[] = [
    'view',
    'create',
    'edit',
    'delete',
    'approve',
    'assign',
    'download',
    'export',
    'manage',
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200">
        <h3 className="text-sm font-bold text-slate-900">Role & Permission Matrix</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          All permissions must be enforced on the server, not just hidden in the user interface.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5 font-semibold">Role</th>
              <th className="px-4 py-2.5 font-semibold">Access Scope</th>
              {flags.map((flag) => (
                <th key={flag} className="px-3 py-2.5 font-semibold text-center capitalize">{flag}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {securityRoleMatrix.map((row) => (
              <tr key={row.role} className="hover:bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{row.role}</td>
                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{row.accessScope}</td>
                {flags.map((flag) => (
                  <td key={flag} className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={row[flag]}
                      disabled={!canEdit}
                      onChange={() => toggleSecurityRolePermission(row.role, flag)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- 4. Login & Authentication ---------------- */
function SecurityAuthTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig} = useAts();

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Login & Authentication Controls</h3>
        <p className="text-xs text-slate-500">Configure sign-in methods, bot protection, and suspicious login checks.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <ToggleCard title="Official Email + Password" description="Primary employee credential authentication." checked={cfg.authEmailPassword} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authEmailPassword: v})} />
        <ToggleCard title="MFA Verification" description="Require secondary factor verification during sign-in." checked={cfg.authMfaVerification} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authMfaVerification: v})} />
        <ToggleCard title="Single Sign-On (SSO)" description="Allow federated enterprise identity sign-in." checked={cfg.authSsoEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authSsoEnabled: v})} />
        <ToggleCard title="Trusted Device Verification" description="Verify recognized device fingerprints before granting access." checked={cfg.authTrustedDeviceVerification} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authTrustedDeviceVerification: v})} />
        <ToggleCard title="CAPTCHA / Bot Protection" description="Apply risk-based challenge on suspicious sign-in attempts." checked={cfg.authCaptchaEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authCaptchaEnabled: v})} />
        <ToggleCard title="Login Notification" description="Alert users when a new sign-in occurs on their account." checked={cfg.authLoginNotification} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authLoginNotification: v})} />
        <ToggleCard title="Suspicious Login Detection" description="Flag impossible travel, unusual hours, or unfamiliar IPs." checked={cfg.authSuspiciousLoginDetection} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authSuspiciousLoginDetection: v})} />
        <ToggleCard title="New Device Verification" description="Require extra verification for previously unseen devices." checked={cfg.authNewDeviceVerification} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authNewDeviceVerification: v})} />
        <ToggleCard title="Secure Password Reset" description="Time-limited verified recovery links for password resets." checked={cfg.authSecurePasswordReset} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authSecurePasswordReset: v})} />
        <ToggleCard title="Lockout After Repeated Failures" description="Auto-lock accounts after exceeding failure threshold." checked={cfg.authLockoutOnRepeatedFail} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({authLockoutOnRepeatedFail: v})} />
      </div>
      <div className="max-w-sm">
        <label className={labelCls}>Configured SSO Provider Protocol</label>
        <select
          disabled={!canEdit}
          value={cfg.authSsoProvider}
          onChange={(e) => updateSecuritySuiteConfig({authSsoProvider: e.target.value})}
          className={inputCls}
        >
          <option value="OIDC / SAML 2.0">OIDC / SAML 2.0</option>
          <option value="Microsoft Entra ID">Microsoft Entra ID</option>
          <option value="Google Workspace SSO">Google Workspace SSO</option>
          <option value="Okta">Okta</option>
        </select>
      </div>
    </div>
  );
}

/* ---------------- 5. Password Policy ---------------- */
function SecurityPasswordTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig} = useAts();

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Password Policy</h3>
        <p className="text-xs text-slate-500">Enforce length, complexity, reuse blocking, and breach protection.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className={labelCls}>Minimum Password Length</label>
          <input
            type="number"
            min={8}
            max={64}
            disabled={!canEdit}
            value={cfg.minPasswordLength}
            onChange={(e) =>
              updateSecuritySuiteConfig({
                minPasswordLength: Math.max(8, Math.min(64, Number(e.target.value) || 12)),
              })
            }
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Block Recent Reuse (count)</label>
          <input
            type="number"
            min={0}
            max={24}
            disabled={!canEdit}
            value={cfg.blockPasswordReuseCount}
            onChange={(e) =>
              updateSecuritySuiteConfig({
                blockPasswordReuseCount: Math.max(0, Math.min(24, Number(e.target.value) || 5)),
              })
            }
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Password Expiry (days)</label>
          <input
            type="number"
            min={0}
            max={365}
            disabled={!canEdit}
            value={cfg.passwordExpiryDays}
            onChange={(e) =>
              updateSecuritySuiteConfig({
                passwordExpiryDays: Math.max(0, Math.min(365, Number(e.target.value) || 90)),
              })
            }
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Password Storage Standard</label>
          <input
            readOnly
            value={cfg.saltedHashingAlgorithm}
            className={`${inputCls} bg-slate-50 text-slate-600`}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <ToggleCard title="Require Uppercase Letters" description="At least one uppercase character (A–Z)." checked={cfg.requireUppercase} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({requireUppercase: v})} />
        <ToggleCard title="Require Lowercase Letters" description="At least one lowercase character (a–z)." checked={cfg.requireLowercase} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({requireLowercase: v})} />
        <ToggleCard title="Require Numbers" description="At least one numeric digit (0–9)." checked={cfg.requireNumbers} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({requireNumbers: v})} />
        <ToggleCard title="Require Special Characters" description="At least one symbol (!@#$%^&*)." checked={cfg.requireSpecialChars} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({requireSpecialChars: v})} />
        <ToggleCard title="Compromised Password Check" description="Block passwords found in known breach databases." checked={cfg.compromisedPasswordCheck} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({compromisedPasswordCheck: v})} />
        <ToggleCard title="Force Change After Compromise" description="Mandate reset after suspected compromise or admin reset." checked={cfg.requireChangeAfterCompromise} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({requireChangeAfterCompromise: v})} />
      </div>
    </div>
  );
}

/* ---------------- 6. Multi-Factor Authentication ---------------- */
function SecurityMfaTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig, managedUsers, updateManagedUser, notify} = useAts();
  const [recoveryUser, setRecoveryUser] = useState<ManagedUser | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  const rolesList = [
    'Super Admin',
    'Admin',
    'Recruitment Manager',
    'Recruitment Team Lead',
    'Recruiter',
    'Sales Manager',
    'Sales Team Lead',
    'Sales Executive',
  ];

  const toggleRole = (role: string) => {
    const exists = cfg.mfaEnforcedRoles.includes(role);
    const next = exists
      ? cfg.mfaEnforcedRoles.filter((r) => r !== role)
      : [...cfg.mfaEnforcedRoles, role];
    updateSecuritySuiteConfig({mfaEnforcedRoles: next});
  };

  const openRecovery = (u: ManagedUser) => {
    setRecoveryUser(u);
    setRecoveryCodes(generateRecoveryCodes());
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <ToggleCard title="Global MFA Enabled" description="Enable multi-factor authentication platform-wide." checked={cfg.mfaEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({mfaEnabled: v})} />
          <ToggleCard title="Authenticator App (TOTP)" description="Allow Google/Microsoft Authenticator & 1Password." checked={cfg.mfaAuthenticatorApp} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({mfaAuthenticatorApp: v})} />
          <ToggleCard title="Passkeys / Security Keys" description="Allow FIDO2/WebAuthn hardware keys & passkeys." checked={cfg.mfaPasskeys} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({mfaPasskeys: v})} />
          <ToggleCard title="Email OTP" description="Allow verified one-time email passcodes." checked={cfg.mfaEmailOtp} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({mfaEmailOtp: v})} />
          <ToggleCard title="Backup Recovery Codes" description="Provide one-time backup codes for account recovery." checked={cfg.mfaBackupCodesEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({mfaBackupCodesEnabled: v})} />
        </div>
        <div>
          <h4 className="text-xs font-bold text-slate-700 mb-2">Role-Based MFA Enforcement</h4>
          <div className="flex flex-wrap gap-2">
            {rolesList.map((role) => {
              const active = cfg.mfaEnforcedRoles.includes(role);
              return (
                <label
                  key={role}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    active ? 'bg-indigo-50 border-indigo-200 text-indigo-800' : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    disabled={!canEdit}
                    onChange={() => toggleRole(role)}
                  />
                  {role}
                </label>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Employee MFA Enrollment</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee</th>
                <th className="px-4 py-2.5 font-semibold">Role</th>
                <th className="px-4 py-2.5 font-semibold">MFA Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {managedUsers.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{u.name} <span className="font-normal text-slate-500">({u.email})</span></td>
                  <td className="px-4 py-3 text-slate-600">{u.role}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(u.mfaEnabled ? 'emerald' : 'amber')}`}>
                      {u.mfaEnabled ? 'Enrolled' : 'Not Enrolled'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {canEdit && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            updateManagedUser(u.id, {mfaEnabled: !u.mfaEnabled});
                            notify(`MFA ${!u.mfaEnabled ? 'enabled' : 'reset'} for ${u.name}`, 'info');
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md"
                        >
                          {u.mfaEnabled ? 'Reset MFA' : 'Enable MFA'}
                        </button>
                        <button
                          type="button"
                          onClick={() => openRecovery(u)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-white border border-slate-300 rounded-md"
                        >
                          Recovery Codes
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(recoveryUser)} onClose={() => setRecoveryUser(null)} title={`One-Time Recovery Codes — ${recoveryUser?.name || ''}`} subtitle="Provide these codes only after verifying employee identity." maxWidth="max-w-md">
        <div className="grid grid-cols-2 gap-2 mb-4">
          {recoveryCodes.map((code) => (
            <div key={code} className="p-2 text-center font-mono text-xs font-bold bg-slate-100 rounded-lg border border-slate-200">
              {code}
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={() => setRecoveryUser(null)} className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg">Done</button>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- 7. IP Address Restrictions ---------------- */
function SecurityIpTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig, notify} = useAts();
  const [allowedIps, setAllowedIps] = useState(cfg.allowedIps);
  const [blockedIps, setBlockedIps] = useState(cfg.blockedIps);
  const [vpnRanges, setVpnRanges] = useState(cfg.approvedVpnRanges);
  const [recoveryEmail, setRecoveryEmail] = useState(cfg.emergencyRecoveryEmail);

  const handleSaveLists = () => {
    if (!isValidIpOrCidrList(allowedIps) || !isValidIpOrCidrList(blockedIps) || !isValidIpOrCidrList(vpnRanges)) {
      notify('Enter valid comma-separated IPv4 addresses or CIDR ranges (e.g., 192.168.10.0/24).', 'warning');
      return;
    }
    updateSecuritySuiteConfig({
      allowedIps: allowedIps.trim(),
      blockedIps: blockedIps.trim(),
      approvedVpnRanges: vpnRanges.trim(),
      emergencyRecoveryEmail: recoveryEmail.trim(),
    });
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <ToggleCard title="Enable IP Restrictions" description="Restrict employee logins to allowed IP ranges." checked={cfg.ipRestrictionEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({ipRestrictionEnabled: v})} />
          <ToggleCard title="Whitelist Selected Accounts Only" description="Apply strict allowlisting selectively to privileged users." checked={cfg.whitelistSelectedAccountsOnly} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({whitelistSelectedAccountsOnly: v})} />
          <ToggleCard title="VPN Access Allowed" description="Permit access through approved corporate VPN subnets." checked={cfg.vpnAccessEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({vpnAccessEnabled: v})} />
          <ToggleCard title="Record Login Location" description="Capture geo/network location metadata in login history." checked={cfg.recordLoginLocation} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({recordLoginLocation: v})} />
          <ToggleCard title="Alert on IP Change" description="Notify administrators when privileged users change IPs." checked={cfg.ipChangeAlert} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({ipChangeAlert: v})} />
          <ToggleCard title="Emergency Recovery Access" description="Maintain verified break-glass recovery to prevent admin lockout." checked={cfg.emergencyRecoveryEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({emergencyRecoveryEnabled: v})} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Allowed IP Addresses / CIDR</label>
            <textarea rows={2} disabled={!canEdit} value={allowedIps} onChange={(e) => setAllowedIps(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Blocked IP Addresses / CIDR</label>
            <textarea rows={2} disabled={!canEdit} value={blockedIps} onChange={(e) => setBlockedIps(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Approved VPN IP Ranges</label>
            <input disabled={!canEdit} value={vpnRanges} onChange={(e) => setVpnRanges(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>Emergency Recovery Contact Email</label>
            <input type="email" disabled={!canEdit} value={recoveryEmail} onChange={(e) => setRecoveryEmail(e.target.value)} className={inputCls} />
          </div>
        </div>
        {canEdit && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveLists}
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Save IP & Recovery Settings
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- 8. Device Management ---------------- */
function SecurityDevicesTab({canEdit}: {canEdit: boolean}) {
  const {
    securitySuiteConfig: cfg,
    updateSecuritySuiteConfig,
    securityDevices,
    updateDeviceTrustStatus,
    revokeDeviceSessions,
  } = useAts();

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <ToggleCard title="Require Device Registration" description="Require employee devices to register before full access." checked={cfg.requireDeviceRegistration} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({requireDeviceRegistration: v})} />
        <ToggleCard title="Auto-Trust First Device" description="Automatically mark a new employee's first sign-in device trusted." checked={cfg.autoTrustFirstDevice} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({autoTrustFirstDevice: v})} />
        <ToggleCard title="Block Unrecognized Devices" description="Require admin approval before unknown devices sign in." checked={cfg.blockUnrecognizedDevices} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({blockUnrecognizedDevices: v})} />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Registered Devices ({securityDevices.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee</th>
                <th className="px-4 py-2.5 font-semibold">Device</th>
                <th className="px-4 py-2.5 font-semibold">OS / Browser</th>
                <th className="px-4 py-2.5 font-semibold">IP / Location</th>
                <th className="px-4 py-2.5 font-semibold">Trust Status</th>
                <th className="px-4 py-2.5 font-semibold">Last Active</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {securityDevices.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{d.employeeName}</p>
                    <p className="text-[11px] text-slate-500">{d.employeeId}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-800">{d.deviceName}</td>
                  <td className="px-4 py-3 text-slate-600">{d.os} · {d.browser}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <p className="font-mono text-[11px]">{d.ipAddress}</p>
                    <p className="text-[10px] text-slate-400">{d.location}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                        d.trustStatus === 'Trusted'
                          ? 'emerald'
                          : d.trustStatus === 'Blocked'
                          ? 'rose'
                          : 'amber'
                      )}`}
                    >
                      {d.trustStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{d.lastActive}</td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    {canEdit && (
                      <>
                        {d.trustStatus !== 'Trusted' && (
                          <button
                            type="button"
                            onClick={() => updateDeviceTrustStatus(d.id, 'Trusted')}
                            className="px-2 py-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded"
                          >
                            Trust
                          </button>
                        )}
                        {d.trustStatus === 'Trusted' && (
                          <button
                            type="button"
                            onClick={() => updateDeviceTrustStatus(d.id, 'Untrusted')}
                            className="px-2 py-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded"
                          >
                            Revoke Trust
                          </button>
                        )}
                        {d.trustStatus !== 'Blocked' && (
                          <button
                            type="button"
                            onClick={() => updateDeviceTrustStatus(d.id, 'Blocked')}
                            className="px-2 py-1 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded"
                          >
                            Block
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => revokeDeviceSessions(d.id)}
                          className="px-2 py-1 text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded"
                        >
                          Revoke Sessions
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Main Shell ---------------- */
export function SecuritySettingsSuitePage({initialTab}: {initialTab: SecuritySuiteTabId}) {
  const {currentUser, setActiveSection} = useAts();
  const canEdit = currentUser?.id === 'admin' || currentUser?.id === 'super-admin';

  const activeMeta = SECURITY_TABS.find((t) => t.id === initialTab) || SECURITY_TABS[0];

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin Dashboard · Security Settings"
        title={activeMeta.label}
        subtitle="Control platform security, employee access, authentication, permissions, devices, sessions, API keys, and audit activities."
        action={
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
              canEdit
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {canEdit ? 'Authorized Admin Access' : 'Read-Only View'}
          </span>
        }
      />

      <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p>
          Policy controls, API key masks, and audit logs persist in local browser state for this workspace. Connect a backend API server to enforce RBAC, password hashing, IP allowlists, and token revocation server-side in production.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-1.5 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {SECURITY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.id === initialTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.sectionId)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {initialTab === 'dashboard' && <SecurityDashboardTab />}
      {initialTab === 'user-access' && <SecurityUserAccessTab canEdit={canEdit} />}
      {initialTab === 'roles' && <SecurityRolesTab canEdit={canEdit} />}
      {initialTab === 'auth' && <SecurityAuthTab canEdit={canEdit} />}
      {initialTab === 'password' && <SecurityPasswordTab canEdit={canEdit} />}
      {initialTab === 'mfa' && <SecurityMfaTab canEdit={canEdit} />}
      {initialTab === 'ip' && <SecurityIpTab canEdit={canEdit} />}
      {initialTab === 'devices' && <SecurityDevicesTab canEdit={canEdit} />}
      {initialTab === 'sessions' && <SecuritySessionsTab canEdit={canEdit} />}
      {initialTab === 'login-history' && <SecurityLoginHistoryTab canEdit={canEdit} />}
      {initialTab === 'failed-logins' && <SecurityFailedLoginsTab canEdit={canEdit} />}
      {initialTab === 'lockout' && <SecurityLockoutTab canEdit={canEdit} />}
      {initialTab === 'data-access' && <SecurityDataAccessTab canEdit={canEdit} />}
      {initialTab === 'exports' && <SecurityExportsTab canEdit={canEdit} />}
      {initialTab === 'api' && <SecurityApiTab canEdit={canEdit} />}
      {initialTab === 'alerts' && <SecurityAlertsTab canEdit={canEdit} />}
      {initialTab === 'audit' && <SecurityAuditLogsTab />}
      {initialTab === 'backup' && <SecurityBackupTab canEdit={canEdit} />}
      {initialTab === 'config' && <SecurityConfigTab canEdit={canEdit} />}
    </div>
  );
}

// Keep icon import used cleanly
export {Plus};
