import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Database,
  Download,
  FileWarning,
  KeyRound,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {SecurityAlertRecord, SecurityApiKeyRecord} from '../../types/securitySuite';
import {
  FINAL_SECURITY_REQUIREMENTS,
  SECURITY_APPROVAL_RULES,
} from '../../data/securitySuiteDefaults';
import {EmptyState, exportCsv, Modal} from '../shared/UIPrimitives';
import {AdminBackupPage} from './AdminSecuritySuite';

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

function PolicyToggle({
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

/* ---------------- 9. Session Management ---------------- */
export function SecuritySessionsTab({canEdit}: {canEdit: boolean}) {
  const {
    securitySuiteConfig: cfg,
    updateSecuritySuiteConfig,
    activeSessions,
    terminateSession,
    terminateAllActiveSessions,
    revokeAllSessionsForUser,
  } = useAts();

  const liveSessions = activeSessions.filter((s) => s.active);
  const pastSessions = activeSessions.filter((s) => !s.active);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Session Timeout & Limits</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
          <div>
            <label className={labelCls}>Idle Session Timeout (minutes)</label>
            <input
              type="number"
              min={5}
              max={240}
              disabled={!canEdit}
              value={cfg.idleSessionTimeoutMinutes}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  idleSessionTimeoutMinutes: Math.max(5, Math.min(240, Number(e.target.value) || 20)),
                })
              }
              className={inputCls}
            />
            <p className="text-[10px] text-slate-500 mt-1">Recommended: 15–30 minutes</p>
          </div>
          <div>
            <label className={labelCls}>Maximum Session Duration (hours)</label>
            <input
              type="number"
              min={1}
              max={168}
              disabled={!canEdit}
              value={cfg.maxSessionDurationHours}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  maxSessionDurationHours: Math.max(1, Math.min(168, Number(e.target.value) || 12)),
                })
              }
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <PolicyToggle
            title="Immediate Session Revocation"
            description="Invalidate sessions immediately upon revocation."
            checked={cfg.immediateSessionRevocation}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({immediateSessionRevocation: v})}
          />
          <PolicyToggle
            title="Auto Logout on Password Reset"
            description="End all open sessions when a password is reset."
            checked={cfg.logoutOnPasswordReset}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({logoutOnPasswordReset: v})}
          />
          <PolicyToggle
            title="Auto Logout on Account Suspension"
            description="Force sign-out when an account is suspended."
            checked={cfg.logoutOnAccountSuspension}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({logoutOnAccountSuspension: v})}
          />
        </div>
        <h4 className="text-xs font-bold text-slate-700 mb-2">Max Concurrent Sessions per Role</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(cfg.maxConcurrentSessionsPerRole).map(([role, maxCount]) => (
            <div key={role} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <p className="text-[11px] font-semibold text-slate-700 truncate">{role}</p>
              <input
                type="number"
                min={1}
                max={10}
                disabled={!canEdit}
                value={maxCount}
                onChange={(e) =>
                  updateSecuritySuiteConfig({
                    maxConcurrentSessionsPerRole: {
                      ...cfg.maxConcurrentSessionsPerRole,
                      [role]: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                    },
                  })
                }
                className={`${inputCls} mt-1.5`}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Active User Sessions ({liveSessions.length})
            </h3>
            <p className="text-xs text-slate-500">Monitor and force-terminate live sessions.</p>
          </div>
          {canEdit && liveSessions.length > 0 && (
            <button
              type="button"
              onClick={terminateAllActiveSessions}
              className="px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-colors"
            >
              Terminate All Sessions
            </button>
          )}
        </div>
        {liveSessions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No active sessions"
              description="Live authenticated sessions will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">User</th>
                  <th className="px-4 py-2.5 font-semibold">Role</th>
                  <th className="px-4 py-2.5 font-semibold">Device</th>
                  <th className="px-4 py-2.5 font-semibold">IP Address</th>
                  <th className="px-4 py-2.5 font-semibold">Started</th>
                  <th className="px-4 py-2.5 font-semibold">Last Active</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {liveSessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{s.userName}</p>
                      <p className="text-[11px] text-slate-500">{s.userEmail}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{s.role}</td>
                    <td className="px-4 py-3 text-slate-600">{s.device}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{s.ipAddress}</td>
                    <td className="px-4 py-3 text-slate-600">{s.startedAt}</td>
                    <td className="px-4 py-3 text-slate-600">{s.lastActiveAt}</td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {canEdit && (
                        <>
                          <button
                            type="button"
                            onClick={() => revokeAllSessionsForUser(s.userEmail)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100"
                          >
                            Logout User
                          </button>
                          <button
                            type="button"
                            onClick={() => terminateSession(s.id)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-md hover:bg-rose-100"
                          >
                            End
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pastSessions.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200">
            <h3 className="text-xs font-bold text-slate-700">
              Session History ({pastSessions.length} ended)
            </h3>
          </div>
          <div className="overflow-x-auto max-h-56 overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 font-semibold">User</th>
                  <th className="px-4 py-2 font-semibold">Role</th>
                  <th className="px-4 py-2 font-semibold">Device</th>
                  <th className="px-4 py-2 font-semibold">IP</th>
                  <th className="px-4 py-2 font-semibold">Started</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pastSessions.slice(0, 20).map((s) => (
                  <tr key={s.id} className="text-slate-500">
                    <td className="px-4 py-2">{s.userName} ({s.userEmail})</td>
                    <td className="px-4 py-2">{s.role}</td>
                    <td className="px-4 py-2">{s.device}</td>
                    <td className="px-4 py-2 font-mono text-[11px]">{s.ipAddress}</td>
                    <td className="px-4 py-2">{s.startedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- 10. Login History ---------------- */
export function SecurityLoginHistoryTab({canEdit}: {canEdit: boolean}) {
  const {loginHistory, clearLoginHistory, recordReportExport} = useAts();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return loginHistory.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.userName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.ipAddress.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q)
      );
    });
  }, [loginHistory, query, statusFilter]);

  const handleExport = () => {
    exportCsv(
      'login-history.csv',
      rows.map((r) => ({
        User: r.userName,
        Email: r.email,
        Role: r.role,
        Status: r.status,
        IP: r.ipAddress,
        Device: r.device,
        Reason: r.reason || '',
        Timestamp: r.timestamp,
      }))
    );
    recordReportExport('Login History', 'CSV');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search user, email, IP..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
          >
            {['All', 'Success', 'Failed', 'Locked', 'Suspicious', 'Logout'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={clearLoginHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No login events found"
            description="Sign-in, logout, failed, and suspicious events will be logged here."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">User</th>
                <th className="px-4 py-2.5 font-semibold">Role</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">IP Address</th>
                <th className="px-4 py-2.5 font-semibold">Device</th>
                <th className="px-4 py-2.5 font-semibold">Details</th>
                <th className="px-4 py-2.5 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{r.userName}</p>
                    <p className="text-[11px] text-slate-500">{r.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{r.role}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                        r.status === 'Success'
                          ? 'emerald'
                          : r.status === 'Logout'
                          ? 'slate'
                          : r.status === 'Locked' || r.status === 'Suspicious'
                          ? 'amber'
                          : 'rose'
                      )}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{r.ipAddress}</td>
                  <td className="px-4 py-3 text-slate-600">{r.device}</td>
                  <td className="px-4 py-3 text-slate-500">{r.reason || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{r.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ---------------- 11. Failed Login Attempts ---------------- */
export function SecurityFailedLoginsTab({canEdit}: {canEdit: boolean}) {
  const {loginHistory, managedUsers, unlockManagedUser} = useAts();

  const failedRows = useMemo(
    () =>
      loginHistory.filter(
        (e) => e.status === 'Failed' || e.status === 'Locked' || e.status === 'Suspicious'
      ),
    [loginHistory]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Failed & Suspicious Login Attempts ({failedRows.length})
          </h3>
          <p className="text-xs text-slate-500">
            Review authentication failures, locked attempts, and suspicious sign-ins.
          </p>
        </div>
      </div>
      {failedRows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No failed login attempts"
            description="No failed, locked, or suspicious login events have been recorded."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Account</th>
                <th className="px-4 py-2.5 font-semibold">Event</th>
                <th className="px-4 py-2.5 font-semibold">Reason</th>
                <th className="px-4 py-2.5 font-semibold">IP Address</th>
                <th className="px-4 py-2.5 font-semibold">Device</th>
                <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {failedRows.map((entry) => {
                const matched = managedUsers.find(
                  (u) => u.email.toLowerCase() === entry.email.toLowerCase()
                );
                return (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{entry.userName}</p>
                      <p className="text-[11px] text-slate-500">{entry.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                          entry.status === 'Failed' ? 'rose' : 'amber'
                        )}`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{entry.reason || 'Invalid credentials'}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{entry.ipAddress}</td>
                    <td className="px-4 py-3 text-slate-600">{entry.device}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{entry.timestamp}</td>
                    <td className="px-4 py-3 text-right">
                      {canEdit && matched?.status === 'Locked' ? (
                        <button
                          type="button"
                          onClick={() => unlockManagedUser(matched.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                        >
                          <Unlock className="w-3 h-3" /> Unlock
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">—</span>
                      )}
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

/* ---------------- 12. Account Lockout Policy ---------------- */
export function SecurityLockoutTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig, managedUsers, unlockManagedUser} = useAts();
  const lockedUsers = managedUsers.filter((u) => u.status === 'Locked');

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Brute-Force & Lockout Rules</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className={labelCls}>Max Failed Login Attempts</label>
            <input
              type="number"
              min={3}
              max={20}
              disabled={!canEdit}
              value={cfg.maxFailedLoginAttempts}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  maxFailedLoginAttempts: Math.max(3, Math.min(20, Number(e.target.value) || 5)),
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Lockout Duration (minutes)</label>
            <input
              type="number"
              min={5}
              max={1440}
              disabled={!canEdit}
              value={cfg.lockoutDurationMinutes}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  lockoutDurationMinutes: Math.max(5, Math.min(1440, Number(e.target.value) || 30)),
                })
              }
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <PolicyToggle
            title="Progressive Lockout"
            description="Double lockout duration on repeat offenses."
            checked={cfg.progressiveLockout}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({progressiveLockout: v})}
          />
          <PolicyToggle
            title="Notify Admin on Lockout"
            description="Send an immediate alert when any user locks out."
            checked={cfg.notifyAdminOnLockout}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({notifyAdminOnLockout: v})}
          />
          <PolicyToggle
            title="Auto-Unlock After Duration"
            description="Automatically restore access once lockout timer expires."
            checked={cfg.autoUnlockAfterDuration}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({autoUnlockAfterDuration: v})}
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Locked Accounts ({lockedUsers.length})</h3>
        </div>
        {lockedUsers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No locked accounts"
              description="All employee accounts are currently unlocked."
            />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {lockedUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">{u.name} ({u.employeeCode || u.id})</p>
                  <p className="text-[11px] text-slate-500">{u.email} · {u.role} · {u.failedAttempts || 0} failed attempts</p>
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => unlockManagedUser(u.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                  >
                    <Unlock className="w-3.5 h-3.5" /> Unlock Account
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- 13. Data Access Control ---------------- */
export function SecurityDataAccessTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig} = useAts();

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-1">Data Isolation & Privacy Guardrails</h3>
        <p className="text-xs text-slate-500 mb-4">
          Control how candidate profiles, client contacts, and employee records are scoped across departments and teams.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <PolicyToggle
            title="Role-Based Access Control (RBAC)"
            description="Restrict every module and action strictly by assigned role."
            checked={cfg.enforceRbac}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({enforceRbac: v})}
          />
          <PolicyToggle
            title="Record-Level Ownership"
            description="Recruiters and sales reps see only their own and assigned records."
            checked={cfg.enforceRecordLevelOwnership}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({enforceRecordLevelOwnership: v})}
          />
          <PolicyToggle
            title="Department Isolation"
            description="Prevent cross-department access between Recruitment and Sales."
            checked={cfg.enforceDepartmentIsolation}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({enforceDepartmentIsolation: v})}
          />
          <PolicyToggle
            title="Team Scope Isolation"
            description="Restrict Team Leads to members assigned directly to their team."
            checked={cfg.enforceTeamScopeIsolation}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({enforceTeamScopeIsolation: v})}
          />
          <PolicyToggle
            title="Mask Sensitive Candidate PII"
            description="Mask SSN, DOB, and full contact details unless authorized."
            checked={cfg.maskSensitiveCandidatePii}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({maskSensitiveCandidatePii: v})}
          />
          <PolicyToggle
            title="Mask Client Contact Fields"
            description="Hide direct client phone/email from non-owning recruiters."
            checked={cfg.maskClientContactFields}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({maskClientContactFields: v})}
          />
          <PolicyToggle
            title="Auto-Revoke Access on Deactivation"
            description="Immediately terminate sessions and access when an employee exits."
            checked={cfg.autoRevokeOnDeactivation}
            disabled={!canEdit}
            onChange={(v) => updateSecuritySuiteConfig({autoRevokeOnDeactivation: v})}
          />
        </div>
      </div>
    </div>
  );
}

/* ---------------- 14. Download & Export Restrictions ---------------- */
export function SecurityExportsTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig, reportExportLogs} = useAts();

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Download & Export Controls</h3>
            <p className="text-xs text-slate-500">Restrict bulk data extraction, apply watermarks, and enforce daily limits.</p>
          </div>
          <div className="w-44">
            <label className={labelCls}>Daily Download Limit / User</label>
            <input
              type="number"
              min={1}
              max={1000}
              disabled={!canEdit}
              value={cfg.dailyDownloadLimitPerUser}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  dailyDownloadLimitPerUser: Math.max(1, Math.min(1000, Number(e.target.value) || 50)),
                })
              }
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <PolicyToggle title="Resume Downloads" description="Allow individual resume downloads." checked={cfg.allowResumeDownloads} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({allowResumeDownloads: v})} />
          <PolicyToggle title="Candidate Database Exports" description="Permit exporting candidate tables to CSV/Excel." checked={cfg.allowCandidateExports} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({allowCandidateExports: v})} />
          <PolicyToggle title="Client Exports" description="Permit exporting client accounts and contacts." checked={cfg.allowClientExports} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({allowClientExports: v})} />
          <PolicyToggle title="Employee Exports" description="Permit exporting staff roster data." checked={cfg.allowEmployeeExports} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({allowEmployeeExports: v})} />
          <PolicyToggle title="Financial Report Exports" description="Permit exporting invoices and revenue reports." checked={cfg.allowFinancialExports} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({allowFinancialExports: v})} />
          <PolicyToggle title="Bulk Downloads" description="Allow multi-resume ZIP/bulk extraction." checked={cfg.allowBulkDownloads} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({allowBulkDownloads: v})} />
          <PolicyToggle title="Print Permissions" description="Allow printable views of reports and profiles." checked={cfg.allowPrintPermissions} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({allowPrintPermissions: v})} />
          <PolicyToggle title="Require Approval Workflow" description="Require manager approval for bulk exports." checked={cfg.requireExportApproval} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({requireExportApproval: v})} />
          <PolicyToggle title="Log Export Activity" description="Record every download/export inside the audit trail." checked={cfg.logExportActivity} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({logExportActivity: v})} />
          <PolicyToggle title="Watermark Exported Files" description="Stamp user name & date onto exported documents." checked={cfg.watermarkExportedFiles} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({watermarkExportedFiles: v})} />
          <PolicyToggle title="Mask Sensitive Data in Exports" description="Redact sensitive PII before generating files." checked={cfg.maskSensitiveDataInExports} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({maskSensitiveDataInExports: v})} />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Recent Export Log ({reportExportLogs.length})</h3>
        </div>
        {reportExportLogs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No exports recorded yet"
              description="Every report export performed in the app is logged here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Report</th>
                  <th className="px-4 py-2.5 font-semibold">Format</th>
                  <th className="px-4 py-2.5 font-semibold">Exported By</th>
                  <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportExportLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{log.reportName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{log.format}</td>
                    <td className="px-4 py-2.5 text-slate-700">{log.exportedBy}</td>
                    <td className="px-4 py-2.5 text-slate-500">{log.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- 15. API Security ---------------- */
export function SecurityApiTab({canEdit}: {canEdit: boolean}) {
  const {
    securitySuiteConfig: cfg,
    updateSecuritySuiteConfig,
    securityApiKeys,
    apiAccessLogs,
    createSecurityApiKey,
    revokeSecurityApiKey,
    rotateSecurityApiKey,
    notify,
  } = useAts();

  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyScope, setKeyScope] = useState<SecurityApiKeyRecord['scope']>('Read-Only');
  const [keyDays, setKeyDays] = useState(90);
  const [oneTimeSecret, setOneTimeSecret] = useState<string | null>(null);

  const handleCreate = () => {
    const token = createSecurityApiKey(keyName, keyScope, keyDays);
    if (token) {
      setOneTimeSecret(token);
      setKeyName('');
      setCreateOpen(false);
    }
  };

  const handleRotate = (id: string) => {
    const token = rotateSecurityApiKey(id);
    if (token) setOneTimeSecret(token);
  };

  const copySecret = () => {
    if (!oneTimeSecret) return;
    navigator.clipboard?.writeText(oneTimeSecret);
    notify('API key copied to clipboard', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">API Security Controls</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          <div>
            <label className={labelCls}>Token Expiry (minutes)</label>
            <input
              type="number"
              min={5}
              max={1440}
              disabled={!canEdit}
              value={cfg.apiTokenExpiryMinutes}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  apiTokenExpiryMinutes: Math.max(5, Math.min(1440, Number(e.target.value) || 60)),
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Auto Key Rotation (days)</label>
            <input
              type="number"
              min={7}
              max={365}
              disabled={!canEdit}
              value={cfg.apiAutoKeyRotationDays}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  apiAutoKeyRotationDays: Math.max(7, Math.min(365, Number(e.target.value) || 90)),
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Rate Limit (req / min)</label>
            <input
              type="number"
              min={10}
              max={5000}
              disabled={!canEdit}
              value={cfg.apiRateLimitPerMinute}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  apiRateLimitPerMinute: Math.max(10, Math.min(5000, Number(e.target.value) || 120)),
                })
              }
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <PolicyToggle title="API Authentication Required" description="Require valid bearer credentials for all API routes." checked={cfg.apiAuthRequired} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({apiAuthRequired: v})} />
          <PolicyToggle title="OAuth 2.0 / OIDC Support" description="Use short-lived signed tokens for integrations." checked={cfg.oauthOidcEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({oauthOidcEnabled: v})} />
          <PolicyToggle title="Request Validation" description="Reject malformed or oversized payloads." checked={cfg.apiRequestValidation} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({apiRequestValidation: v})} />
          <PolicyToggle title="API IP Restrictions" description="Allow API traffic only from approved IP ranges." checked={cfg.apiIpRestriction} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({apiIpRestriction: v})} />
          <PolicyToggle title="API Access Logging" description="Log endpoint, method, actor, IP, and status code." checked={cfg.apiAccessLogging} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({apiAccessLogging: v})} />
          <PolicyToggle title="Webhook Signature Verification" description="Verify HMAC signatures on inbound webhooks." checked={cfg.webhookSignatureVerification} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({webhookSignatureVerification: v})} />
          <PolicyToggle title="Secrets in Server Env Only" description="Never expose private API keys or secrets in client bundles." checked={cfg.secretsInServerEnvOnly} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({secretsInServerEnvOnly: v})} />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-bold text-slate-900">API Keys ({securityApiKeys.length})</h3>
            <p className="text-xs text-slate-500">Only masked prefixes are stored after creation.</p>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <KeyRound className="w-3.5 h-3.5" /> Create API Key
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Name</th>
                <th className="px-4 py-2.5 font-semibold">Key Prefix</th>
                <th className="px-4 py-2.5 font-semibold">Scope</th>
                <th className="px-4 py-2.5 font-semibold">Expires</th>
                <th className="px-4 py-2.5 font-semibold">Last Used</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {securityApiKeys.map((k) => (
                <tr key={k.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-900">{k.name}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-700">{k.keyPrefix}</td>
                  <td className="px-4 py-3 text-slate-600">{k.scope}</td>
                  <td className="px-4 py-3 text-slate-600">{k.expiresAt}</td>
                  <td className="px-4 py-3 text-slate-500">{k.lastUsedAt}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                        k.status === 'Active' ? 'emerald' : 'rose'
                      )}`}
                    >
                      {k.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    {canEdit && k.status === 'Active' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleRotate(k.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100"
                        >
                          <RefreshCw className="w-3 h-3" /> Rotate
                        </button>
                        <button
                          type="button"
                          onClick={() => revokeSecurityApiKey(k.id)}
                          className="px-2 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-md hover:bg-rose-100"
                        >
                          Revoke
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

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">API Access Logs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Method</th>
                <th className="px-4 py-2.5 font-semibold">Endpoint</th>
                <th className="px-4 py-2.5 font-semibold">Actor</th>
                <th className="px-4 py-2.5 font-semibold">IP</th>
                <th className="px-4 py-2.5 font-semibold">Code</th>
                <th className="px-4 py-2.5 font-semibold">Result</th>
                <th className="px-4 py-2.5 font-semibold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {apiAccessLogs.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-2.5 font-mono font-bold text-slate-700">{l.method}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700">{l.endpoint}</td>
                  <td className="px-4 py-2.5 text-slate-700">{l.actor}</td>
                  <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">{l.ipAddress}</td>
                  <td className="px-4 py-2.5 text-slate-600">{l.statusCode}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                        l.result === 'Success' ? 'emerald' : l.result === 'Rate Limited' ? 'amber' : 'rose'
                      )}`}
                    >
                      {l.result}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">{l.timestamp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create API Key"
        subtitle="A random key will be generated once. Store it securely in server environment variables."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Integration Name</label>
            <input
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              placeholder="e.g., Greenhouse Sync"
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Scope</label>
              <select
                value={keyScope}
                onChange={(e) => setKeyScope(e.target.value as SecurityApiKeyRecord['scope'])}
                className={inputCls}
              >
                <option value="Read-Only">Read-Only</option>
                <option value="Recruitment">Recruitment</option>
                <option value="Sales">Sales</option>
                <option value="Full Admin">Full Admin</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Valid For (days)</label>
              <input
                type="number"
                min={1}
                max={365}
                value={keyDays}
                onChange={(e) => setKeyDays(Number(e.target.value) || 90)}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Generate Key
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(oneTimeSecret)}
        onClose={() => setOneTimeSecret(null)}
        title="Copy Your New API Key"
        subtitle="For security, only the masked prefix is stored. You will not see the full token again."
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <div className="p-3 bg-slate-900 text-emerald-300 font-mono text-xs rounded-lg break-all select-all">
            {oneTimeSecret}
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={copySecret}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Key
            </button>
            <button
              type="button"
              onClick={() => setOneTimeSecret(null)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- 16. Security Alerts ---------------- */
export function SecurityAlertsTab({canEdit}: {canEdit: boolean}) {
  const {securityAlerts, updateSecurityAlertStatus, addSecurityAlert} = useAts();
  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const rows = useMemo(
    () =>
      securityAlerts.filter((a) => {
        if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
        if (statusFilter !== 'All' && a.status !== statusFilter) return false;
        return true;
      }),
    [securityAlerts, severityFilter, statusFilter]
  );

  const handleTestAlert = () => {
    addSecurityAlert({
      severity: 'Medium',
      category: 'Suspicious Login',
      title: 'Test security alert notification',
      description: 'Simulated suspicious login notification triggered by administrator to verify alerting.',
      userOrIp: '198.51.100.77',
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
          >
            {['All', 'Critical', 'High', 'Medium', 'Low'].map((s) => (
              <option key={s} value={s}>Severity: {s}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
          >
            {['All', 'Open', 'Acknowledged', 'Resolved'].map((s) => (
              <option key={s} value={s}>Status: {s}</option>
            ))}
          </select>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={handleTestAlert}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100"
          >
            <ShieldAlert className="w-3.5 h-3.5" /> Trigger Test Alert
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="p-6">
          <EmptyState title="No matching alerts" description="No security alerts match the selected filters." />
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {rows.map((alert: SecurityAlertRecord) => (
            <div key={alert.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                      alert.severity === 'Critical' || alert.severity === 'High'
                        ? 'rose'
                        : alert.severity === 'Medium'
                        ? 'amber'
                        : 'indigo'
                    )}`}
                  >
                    {alert.severity}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">{alert.category}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                      alert.status === 'Resolved' ? 'emerald' : alert.status === 'Acknowledged' ? 'indigo' : 'amber'
                    )}`}
                  >
                    {alert.status}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900">{alert.title}</p>
                <p className="text-[11px] text-slate-600 mt-0.5">{alert.description}</p>
                <p className="text-[10px] text-slate-400 mt-1">{alert.userOrIp} · {alert.timestamp}</p>
              </div>
              {canEdit && (
                <div className="flex items-center gap-2 shrink-0">
                  {alert.status === 'Open' && (
                    <button
                      type="button"
                      onClick={() => updateSecurityAlertStatus(alert.id, 'Acknowledged')}
                      className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100"
                    >
                      Acknowledge
                    </button>
                  )}
                  {alert.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => updateSecurityAlertStatus(alert.id, 'Resolved')}
                      className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- 17. Audit Logs ---------------- */
export function SecurityAuditLogsTab() {
  const {auditLogs, securitySuiteConfig: cfg, recordReportExport} = useAts();
  const [query, setQuery] = useState('');
  const [moduleFilter, setModuleFilter] = useState('All');

  const modules = useMemo(
    () => ['All', ...Array.from(new Set(auditLogs.map((l) => l.module)))],
    [auditLogs]
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (moduleFilter !== 'All' && l.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        l.actor.toLowerCase().includes(q) ||
        l.recordLabel.toLowerCase().includes(q) ||
        l.module.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, query, moduleFilter]);

  const handleExport = () => {
    exportCsv(
      'security-audit-logs.csv',
      rows.map((l) => ({
        'Log ID': l.id,
        'User ID': l.userId || 'system',
        'User Name': l.actor,
        Role: l.role || 'System',
        Action: l.action,
        Module: l.module,
        'Previous Value': l.previousValue || '',
        'New Value': l.newValue || l.recordLabel,
        'IP Address': l.ipAddress || '192.168.10.14',
        Device: l.device || 'Web Browser',
        'Date & Time': l.timestamp,
        Result: l.result || 'Success',
      }))
    );
    recordReportExport('Security Audit Logs', 'CSV');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search user, action, module..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
          >
            {modules.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-semibold text-slate-700">
            <Lock className="w-3 h-3" /> Read-only · {cfg.auditRetentionDays}-day retention
          </span>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5" /> Export Audit CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2.5 font-semibold">Log ID</th>
              <th className="px-3 py-2.5 font-semibold">User ID</th>
              <th className="px-3 py-2.5 font-semibold">User Name</th>
              <th className="px-3 py-2.5 font-semibold">Role</th>
              <th className="px-3 py-2.5 font-semibold">Action</th>
              <th className="px-3 py-2.5 font-semibold">Module</th>
              <th className="px-3 py-2.5 font-semibold">Previous Value</th>
              <th className="px-3 py-2.5 font-semibold">New Value</th>
              <th className="px-3 py-2.5 font-semibold">IP Address</th>
              <th className="px-3 py-2.5 font-semibold">Device</th>
              <th className="px-3 py-2.5 font-semibold">Date & Time</th>
              <th className="px-3 py-2.5 font-semibold">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50/70">
                <td className="px-3 py-2.5 font-mono text-[10px] text-slate-500">{l.id.slice(0, 12)}</td>
                <td className="px-3 py-2.5 font-mono text-[10px] text-slate-600">{l.userId || 'system'}</td>
                <td className="px-3 py-2.5 font-semibold text-slate-900 whitespace-nowrap">{l.actor}</td>
                <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{l.role || 'System'}</td>
                <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">{l.action}</td>
                <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{l.module}</td>
                <td className="px-3 py-2.5 text-slate-500 max-w-[140px] truncate">{l.previousValue || '—'}</td>
                <td className="px-3 py-2.5 text-slate-700 max-w-[180px] truncate">{l.newValue || l.recordLabel}</td>
                <td className="px-3 py-2.5 font-mono text-[10px] text-slate-600">{l.ipAddress || '192.168.10.14'}</td>
                <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{l.device || 'Web Browser'}</td>
                <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{l.timestamp}</td>
                <td className="px-3 py-2.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                      (l.result || 'Success') === 'Success' ? 'emerald' : 'rose'
                    )}`}
                  >
                    {l.result || 'Success'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- 18. Backup & Recovery ---------------- */
export function SecurityBackupTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig} = useAts();

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Database className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Encryption & Automated Backup Policy</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
          <PolicyToggle title="Encryption in Transit (TLS)" description="Enforce HTTPS/TLS for all API and client traffic." checked={cfg.encryptionInTransitTls} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({encryptionInTransitTls: v})} />
          <PolicyToggle title="Encryption at Rest" description="Encrypt stored database records and documents." checked={cfg.encryptionAtRestEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({encryptionAtRestEnabled: v})} />
          <PolicyToggle title="Encrypted Backups" description="Protect snapshot archives with encryption keys." checked={cfg.encryptedBackupsEnabled} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({encryptedBackupsEnabled: v})} />
          <div className="p-3.5 rounded-xl border border-slate-200 bg-white">
            <label className={labelCls}>Automated Backup Schedule</label>
            <select
              disabled={!canEdit}
              value={cfg.automatedBackupSchedule}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  automatedBackupSchedule: e.target.value as 'Hourly' | 'Daily' | 'Weekly',
                })
              }
              className={inputCls}
            >
              <option value="Hourly">Hourly</option>
              <option value="Daily">Daily</option>
              <option value="Weekly">Weekly</option>
            </select>
          </div>
        </div>
      </div>

      <AdminBackupPage />
    </div>
  );
}

/* ---------------- 19. Security Configuration ---------------- */
export function SecurityConfigTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig} = useAts();

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Application & Infrastructure Hardening</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <PolicyToggle title="CSRF Protection" description="Protect state-changing requests against cross-site forgery." checked={cfg.csrfProtection} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({csrfProtection: v})} />
          <PolicyToggle title="XSS Protection" description="Enforce safe rendering and strict Content Security Policy." checked={cfg.xssProtection} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({xssProtection: v})} />
          <PolicyToggle title="SQL Injection Protection" description="Use parameterized queries and strict server-side input validation." checked={cfg.sqlInjectionProtection} disabled={!canEdit} onChange={(v) => updateSecuritySuiteConfig({sqlInjectionProtection: v})} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Audit Log Retention (days)</label>
            <input
              type="number"
              min={30}
              max={2555}
              disabled={!canEdit}
              value={cfg.auditRetentionDays}
              onChange={(e) =>
                updateSecuritySuiteConfig({
                  auditRetentionDays: Math.max(30, Math.min(2555, Number(e.target.value) || 365)),
                })
              }
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Penetration Testing & Assessment Schedule</label>
            <select
              disabled={!canEdit}
              value={cfg.penTestSchedule}
              onChange={(e) => updateSecuritySuiteConfig({penTestSchedule: e.target.value})}
              className={inputCls}
            >
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Semi-Annual">Semi-Annual</option>
              <option value="Annual">Annual</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Security Settings – Approval Workflow</h3>
          <p className="text-xs text-slate-500">Required approval authority before sensitive policy changes take effect.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Action</th>
                <th className="px-5 py-2.5 font-semibold">Required Approval</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SECURITY_APPROVAL_RULES.map((rule) => (
                <tr key={rule.action}>
                  <td className="px-5 py-2.5 font-medium text-slate-900">{rule.action}</td>
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      <ShieldCheck className="w-3 h-3" /> {rule.approval}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Final Security Requirements Checklist</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {FINAL_SECURITY_REQUIREMENTS.map((req) => (
            <div key={req} className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/70">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-800">{req}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Re-export icons unused lint guard avoided cleanly
export {AlertTriangle, FileWarning, RotateCcw};
