import React, {useMemo, useState} from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  Database,
  Download,
  History,
  Lock,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  APPROVAL_WORKFLOW_MATRIX,
  ENTERPRISE_SECURITY_CONTROLS,
  SYSTEM_RULES,
} from '../../data/adminDefaults';
import {useAts} from '../../context/AtsContext';
import {exportCsv, Modal, PageHeader} from '../shared/UIPrimitives';

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

/* =====================================================================
 * 1. APPROVAL & AUTHORIZATION WORKFLOW
 * ===================================================================== */
export function AdminApprovalsPage() {
  const {approvals, addApprovalRequest, decideApprovalRequest, currentUser} = useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    activity: APPROVAL_WORKFLOW_MATRIX[0].activity,
    targetLabel: '',
    details: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.targetLabel.trim()) return;
    const rule = APPROVAL_WORKFLOW_MATRIX.find((m) => m.activity === form.activity);
    addApprovalRequest({
      activity: form.activity,
      authority: rule?.authority || 'Super Admin',
      requestedBy: currentUser?.name || 'Admin',
      targetLabel: form.targetLabel.trim(),
      details: form.details.trim(),
    });
    setForm({activity: APPROVAL_WORKFLOW_MATRIX[0].activity, targetLabel: '', details: ''});
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Governance"
        title="Approval & Authorization Workflow"
        subtitle="Review pending approvals and enforce multi-level authorization across HR, Finance, Recruitment, and Security."
        action={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700">
            <Plus className="w-3.5 h-3.5" /> New Request
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold text-slate-800">
          Approval Queue ({approvals.filter((a) => a.status === 'Pending').length} Pending)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3 px-5">Activity</th><th className="py-3 px-4">Target</th><th className="py-3 px-4">Authority</th><th className="py-3 px-4">Status</th><th className="py-3 px-5 text-right">Decision</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {approvals.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-400">No approval requests queued yet.</td></tr>
              ) : (
                approvals.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-5"><div className="font-bold text-slate-900">{a.activity}</div><div className="text-[11px] text-slate-400">By {a.requestedBy} · {a.createdAt}</div></td>
                    <td className="py-3 px-4 text-slate-700">{a.targetLabel}</td>
                    <td className="py-3 px-4 text-slate-600">{a.authority}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${a.status === 'Approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : a.status === 'Rejected' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      {a.status === 'Pending' ? (
                        <div className="inline-flex gap-1.5">
                          <button type="button" onClick={() => decideApprovalRequest(a.id, 'Approved')} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-lg"><CheckCircle2 className="w-3 h-3" /> Approve</button>
                          <button type="button" onClick={() => decideApprovalRequest(a.id, 'Rejected')} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg"><XCircle className="w-3 h-3" /> Reject</button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">{a.decidedBy} · {a.decidedAt}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold text-slate-800">
          Configured Authorization Policy Matrix (12 Rules)
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-slate-100">
          {APPROVAL_WORKFLOW_MATRIX.map((rule) => (
            <div key={rule.activity} className="bg-white p-4 space-y-1">
              <div className="text-xs font-bold text-slate-900">{rule.activity}</div>
              <div className="text-[11px] text-indigo-700 font-medium">Authority: {rule.authority}</div>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Approval Request" maxWidth="max-w-md">
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className={labelCls}>Activity Type</label>
            <select value={form.activity} onChange={(e) => setForm({...form, activity: e.target.value})} className={inputCls}>
              {APPROVAL_WORKFLOW_MATRIX.map((m) => <option key={m.activity} value={m.activity}>{m.activity}</option>)}
            </select>
          </div>
          <div><label className={labelCls}>Record / Target *</label><input required value={form.targetLabel} onChange={(e) => setForm({...form, targetLabel: e.target.value})} placeholder="e.g. EMP-0102 Salary Revision" className={inputCls} /></div>
          <div><label className={labelCls}>Justification / Details</label><input value={form.details} onChange={(e) => setForm({...form, details: e.target.value})} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg">Submit</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * 2. SECURITY SETTINGS — ALL 20 CONTROLS
 * ===================================================================== */
const SECURITY_TOGGLES: {key: keyof NonNullable<ReturnType<typeof useAts>['platformSettings']['security']>; label: string; desc: string}[] = [
  {key: 'requireTwoFactor', label: 'Multi-Factor Authentication (MFA)', desc: 'Require 6-digit MFA code during credential sign-in (demo code: 123456).'},
  {key: 'enforceRbac', label: 'Role-Based Access Control (RBAC)', desc: 'Enforce system role permissions across all modules.'},
  {key: 'enforceDesignationAccess', label: 'Designation-Based Access', desc: 'Restrict actions using the designation permission matrix.'},
  {key: 'enforceDepartmentIsolation', label: 'Department-Based Data Isolation', desc: 'Prevent cross-department access to confidential records.'},
  {key: 'enforceReportingHierarchy', label: 'Reporting Hierarchy Controls', desc: 'Scope team visibility strictly to reporting lines.'},
  {key: 'restrictDataExports', label: 'Restrict Unauthorized Data Exports', desc: 'Log every CSV/JSON export and restrict bulk downloads.'},
  {key: 'suspiciousLoginDetection', label: 'Suspicious Login Detection', desc: 'Flag repeated failed attempts and invalid MFA codes.'},
  {key: 'unauthorizedAccessAlerts', label: 'Unauthorized Access Alerts', desc: 'Notify admins when restricted resources are accessed.'},
  {key: 'apiAccessControl', label: 'API Access Control & Auth', desc: 'Require authenticated session tokens for API requests.'},
  {key: 'encryptedBackups', label: 'Encrypted Backup Flag', desc: 'Mark generated snapshots as encrypted backups.'},
  {key: 'encryptionAtRest', label: 'Sensitive Data Protection Policy', desc: 'Apply masking and confidentiality rules to HR/salary fields.'},
  {key: 'csrfProtection', label: 'CSRF Request Protection', desc: 'Enforce anti-CSRF request verification policy.'},
  {key: 'xssProtection', label: 'XSS Output Protection', desc: 'Enforce strict safe-binding template policies.'},
  {key: 'sqlInjectionProtection', label: 'Query Parameterization Policy', desc: 'Require parameterized data queries across services.'},
  {key: 'rateLimiting', label: 'Request Rate Limiting Policy', desc: 'Limit burst authentication and export requests.'},
];

export function AdminSecuritySettingsPage() {
  const {platformSettings, updatePlatformSettings} = useAts();
  const [sec, setSec] = useState(platformSettings.security);

  const handleSave = () => {
    updatePlatformSettings({security: sec});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Access & Policy"
        title="Security Settings"
        subtitle="Configure password policies, MFA, account lockout, session timeout, IP allowlist, and all 20 enterprise security controls."
        action={
          <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700">
            <ShieldCheck className="w-3.5 h-3.5" /> Save Security Policy
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
        <div>
          <label className={labelCls}>Min Password Length</label>
          <input type="number" min={6} max={32} value={sec.minPasswordLength} onChange={(e) => setSec({...sec, minPasswordLength: Number(e.target.value)})} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Password Expiry (days)</label>
          <input type="number" min={15} max={365} value={sec.passwordExpiryDays ?? 90} onChange={(e) => setSec({...sec, passwordExpiryDays: Number(e.target.value)})} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Session Timeout (min)</label>
          <input type="number" min={5} max={480} value={sec.sessionTimeoutMinutes} onChange={(e) => setSec({...sec, sessionTimeoutMinutes: Number(e.target.value)})} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Max Failed Logins</label>
          <input type="number" min={2} max={10} value={sec.maxLoginAttempts} onChange={(e) => setSec({...sec, maxLoginAttempts: Number(e.target.value)})} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Data Retention (days)</label>
          <input type="number" min={30} max={3650} value={sec.dataRetentionDays ?? 365} onChange={(e) => setSec({...sec, dataRetentionDays: Number(e.target.value)})} className={inputCls} />
        </div>
        <div className="sm:col-span-2 lg:col-span-5">
          <label className={labelCls}>IP Allowlist (comma-separated CIDR or IPv4 addresses)</label>
          <input value={sec.ipAllowlist} onChange={(e) => setSec({...sec, ipAllowlist: e.target.value})} placeholder="e.g. 10.0.0.0/8, 192.168.1.10" className={`${inputCls} font-mono`} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {SECURITY_TOGGLES.map((item) => {
          const checked = Boolean(sec[item.key]);
          return (
            <label key={item.key} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-start justify-between gap-3 cursor-pointer hover:border-indigo-300">
              <div>
                <div className="text-xs font-bold text-slate-900">{item.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => setSec({...sec, [item.key]: !checked})}
                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/30"
              />
            </label>
          );
        })}
      </div>
    </div>
  );
}

/* =====================================================================
 * 3. USER ACCESS MANAGEMENT
 * ===================================================================== */
export function AdminUserAccessPage() {
  const {managedUsers, updateManagedUser, unlockManagedUser, addApprovalRequest} = useAts();
  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Access Control"
        title="User Access Management"
        subtitle="Unlock locked accounts, revoke access immediately, toggle MFA per user, and review permission status."
      />
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3.5 px-5">User</th><th className="py-3.5 px-4">Role &amp; Designation</th><th className="py-3.5 px-4">Status</th><th className="py-3.5 px-4">Failed Attempts</th><th className="py-3.5 px-4">MFA</th><th className="py-3.5 px-5 text-right">Controls</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {managedUsers.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400">No managed user accounts yet. Add employees first.</td></tr>
              ) : (
                managedUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3.5 px-5"><div className="font-bold text-slate-900">{u.name}</div><div className="text-[11px] font-mono text-slate-500">{u.email}</div></td>
                    <td className="py-3.5 px-4">{u.role}<div className="text-[11px] text-slate-400">{u.designation || u.department}</div></td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${u.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : u.status === 'Locked' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums">{u.failedAttempts || 0}</td>
                    <td className="py-3.5 px-4">
                      <input type="checkbox" checked={Boolean(u.mfaEnabled)} onChange={() => updateManagedUser(u.id, {mfaEnabled: !u.mfaEnabled})} className="rounded border-slate-300" />
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-1.5">
                      {u.status === 'Locked' && (
                        <button type="button" onClick={() => unlockManagedUser(u.id)} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-lg"><Unlock className="w-3 h-3" /> Unlock</button>
                      )}
                      {u.status === 'Active' ? (
                        <button
                          type="button"
                          onClick={() => {
                            updateManagedUser(u.id, {status: 'Inactive'});
                            addApprovalRequest({
                              activity: 'User Permission Change',
                              authority: 'Super Admin',
                              requestedBy: 'Admin',
                              targetLabel: `Deactivated ${u.name} (${u.email})`,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg"
                        >
                          <Lock className="w-3 h-3" /> Revoke
                        </button>
                      ) : (
                        <button type="button" onClick={() => updateManagedUser(u.id, {status: 'Active', failedAttempts: 0})} className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg">
                          Restore
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * 4. IMMUTABLE AUDIT LOGS
 * ===================================================================== */
export function AdminAuditLogsPage() {
  const {auditLogs, recordReportExport, notify} = useAts();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter((l) =>
      [l.module, l.action, l.recordLabel, l.actor, l.timestamp].join(' ').toLowerCase().includes(q)
    );
  }, [auditLogs, search]);

  const handleExport = () => {
    exportCsv(
      'audit-logs.csv',
      filtered.map((l) => ({Time: l.timestamp, Actor: l.actor, Module: l.module, Action: l.action, Record: l.recordLabel}))
    );
    recordReportExport('Immutable Audit Logs', 'CSV');
    notify('Audit logs exported to CSV', 'success');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Read-Only Compliance Trail"
        title="Audit Logs"
        subtitle="Immutable record of administrative actions, security changes, approvals, and user operations."
        action={
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search module, actor, action..." className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl" />
        </div>
        <span className="text-[11px] font-semibold text-slate-500">Read-Only · {filtered.length} entries</span>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[740px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3 px-5">Timestamp</th><th className="py-3 px-4">Actor</th><th className="py-3 px-4">Module</th><th className="py-3 px-4">Action</th><th className="py-3 px-5">Record / Detail</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={5} className="py-12 text-center text-slate-400">No audit entries recorded yet.</td></tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 px-5 text-slate-500 tabular-nums whitespace-nowrap">{l.timestamp}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{l.actor}</td>
                    <td className="py-3 px-4 text-slate-700">{l.module}</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">{l.action}</span></td>
                    <td className="py-3 px-5 text-slate-700">{l.recordLabel}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * 5. LOGIN & SESSION MANAGEMENT
 * ===================================================================== */
export function AdminSessionsPage() {
  const {loginHistory, activeSessions, terminateSession, clearLoginHistory} = useAts();
  const activeCount = activeSessions.filter((s) => s.active).length;

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Authentication Monitoring"
        title="Login & Session Management"
        subtitle="Inspect active sessions, force logout devices, and audit login, logout, failed, and locked attempts."
        action={
          <button type="button" onClick={clearLoginHistory} className="px-3.5 py-2 text-xs font-semibold border border-slate-200 bg-white rounded-xl hover:bg-slate-50">
            Clear History
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-800">
          <span className="inline-flex items-center gap-1.5"><Activity className="w-4 h-4 text-emerald-600" /> Active Sessions ({activeCount})</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3 px-5">User</th><th className="py-3 px-4">Role</th><th className="py-3 px-4">Device</th><th className="py-3 px-4">Started</th><th className="py-3 px-5 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeSessions.filter((s) => s.active).length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">No active sessions recorded.</td></tr>
              ) : (
                activeSessions.filter((s) => s.active).map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-5"><div className="font-bold text-slate-900">{s.userName}</div><div className="text-[11px] font-mono text-slate-500">{s.userEmail}</div></td>
                    <td className="py-3 px-4">{s.role}</td>
                    <td className="py-3 px-4 text-slate-600">{s.device}</td>
                    <td className="py-3 px-4 tabular-nums">{s.startedAt}</td>
                    <td className="py-3 px-5 text-right">
                      <button type="button" onClick={() => terminateSession(s.id)} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">
                        <LogOut className="w-3 h-3" /> Force Logout
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
          <History className="w-4 h-4 text-indigo-600" /> Login &amp; Logout History ({loginHistory.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[740px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3 px-5">User / Email</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Device</th><th className="py-3 px-4">Reason</th><th className="py-3 px-5">Time</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loginHistory.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">No login events recorded yet.</td></tr>
              ) : (
                loginHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 px-5"><div className="font-semibold">{h.userName}</div><div className="text-[11px] font-mono text-slate-500">{h.email}</div></td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${h.status === 'Success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : h.status === 'Logout' ? 'bg-slate-100 text-slate-700 border-slate-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                        {h.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{h.device}</td>
                    <td className="py-3 px-4 text-slate-500">{h.reason || '—'}</td>
                    <td className="py-3 px-5 text-slate-500 tabular-nums">{h.timestamp}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * 6. NOTIFICATION MANAGEMENT
 * ===================================================================== */
export function AdminNotificationsPage() {
  const {notifications, platformSettings, updatePlatformSettings, markAllNotificationsRead, markNotificationRead} = useAts();
  const [notifPrefs, setNotifPrefs] = useState(platformSettings.notifications);

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Alerts"
        title="Notification Management"
        subtitle="Configure platform alert rules and review security and operational notifications."
        action={
          <button type="button" onClick={() => updatePlatformSettings({notifications: notifPrefs})} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl">
            <Bell className="w-3.5 h-3.5" /> Save Alert Rules
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {Object.entries(notifPrefs).map(([key, val]) => (
          <label key={key} className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between text-xs cursor-pointer">
            <span className="font-semibold text-slate-800 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
            <input type="checkbox" checked={Boolean(val)} onChange={() => setNotifPrefs({...notifPrefs, [key]: !val})} className="rounded border-slate-300" />
          </label>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">Notification Feed ({notifications.length})</span>
          {notifications.length > 0 && (
            <button type="button" onClick={markAllNotificationsRead} className="text-xs font-semibold text-indigo-600 hover:underline">Mark all read</button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {notifications.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">No notifications yet.</div>
          ) : (
            notifications.slice(0, 20).map((n) => (
              <div key={n.id} className="px-5 py-3 flex items-start justify-between gap-3">
                <div>
                  <div className={`text-xs font-semibold ${n.read ? 'text-slate-600' : 'text-slate-900'}`}>{n.title}</div>
                  <div className="text-[11px] text-slate-500">{n.message}</div>
                </div>
                {!n.read && (
                  <button type="button" onClick={() => markNotificationRead(n.id)} className="text-[11px] font-semibold text-indigo-600 hover:underline shrink-0">Read</button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * 7. SYSTEM CONFIGURATION (GENERAL, CHECKLIST & GOVERNANCE RULES)
 * ===================================================================== */
export function AdminSystemConfigPage() {
  const {platformSettings, updatePlatformSettings} = useAts();
  const [general, setGeneral] = useState(platformSettings.general);
  const [payment, setPayment] = useState(platformSettings.payment);

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Platform Settings"
        title="System Configuration"
        subtitle="Manage platform defaults, billing preferences, enterprise security standards, and governance rules."
        action={
          <button type="button" onClick={() => updatePlatformSettings({general, payment})} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl">
            <Settings className="w-3.5 h-3.5" /> Save Configuration
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div><label className={labelCls}>Platform Name</label><input value={general.platformName} onChange={(e) => setGeneral({...general, platformName: e.target.value})} className={inputCls} /></div>
        <div><label className={labelCls}>Support Email</label><input value={general.supportEmail} onChange={(e) => setGeneral({...general, supportEmail: e.target.value})} className={inputCls} /></div>
        <div><label className={labelCls}>Default Time Zone</label><input value={general.defaultTimeZone} onChange={(e) => setGeneral({...general, defaultTimeZone: e.target.value})} className={inputCls} /></div>
        <div><label className={labelCls}>Invoice Prefix</label><input value={payment.invoicePrefix} onChange={(e) => setPayment({...payment, invoicePrefix: e.target.value})} className={`${inputCls} font-mono`} /></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><ShieldAlert className="w-4 h-4 text-indigo-600" /> Enterprise Security Checklist</h3>
          <div className="divide-y divide-slate-100">
            {ENTERPRISE_SECURITY_CONTROLS.map((c) => (
              <div key={c.feature} className="py-2 flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-slate-800">{c.feature}</span>
                <span className="text-[11px] text-slate-500 text-right">{c.requirement}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-600" /> Mandatory System Rules</h3>
          <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4">
            {SYSTEM_RULES.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * 8. BACKUP & RECOVERY
 * ===================================================================== */
export function AdminBackupPage() {
  const {backups, createBackupSnapshot, restoreBackupSnapshot, notify} = useAts();
  const [label, setLabel] = useState('');
  const [restoreMsg, setRestoreMsg] = useState('');

  const handleDownloadSnapshot = () => {
    const json = createBackupSnapshot(label);
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sages-ats-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setLabel('');
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = restoreBackupSnapshot(String(reader.result || ''));
      if (res.ok) setRestoreMsg(`Restored successfully from ${file.name}.`);
      else {
        setRestoreMsg(res.error || 'Failed to restore backup.');
        notify(res.error || 'Restore failed', 'warning');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Disaster Recovery"
        title="Backup & Recovery"
        subtitle="Create JSON workspace snapshots, download backups, and restore system state when required."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Database className="w-4 h-4 text-indigo-600" /> Create Backup Snapshot</h3>
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Optional snapshot label (e.g. Pre-Q1 Review)" className={inputCls} />
          <button type="button" onClick={handleDownloadSnapshot} className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700">
            <Download className="w-3.5 h-3.5" /> Create &amp; Download JSON Backup
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Upload className="w-4 h-4 text-emerald-600" /> Restore from Backup</h3>
          <p className="text-slate-500">Upload a previously downloaded SAGES ATS JSON backup file to restore records.</p>
          <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white font-semibold rounded-xl hover:bg-emerald-700 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Upload Backup JSON
            <input type="file" accept=".json,application/json" onChange={handleRestoreFile} className="hidden" />
          </label>
          {restoreMsg && <p className="text-[11px] font-medium text-indigo-700">{restoreMsg}</p>}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold text-slate-800">Backup History ({backups.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3 px-5">Label</th><th className="py-3 px-4">Size</th><th className="py-3 px-4">Created By</th><th className="py-3 px-5">Created At</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {backups.length === 0 ? (
                <tr><td colSpan={4} className="py-10 text-center text-slate-400">No backup snapshots created yet.</td></tr>
              ) : (
                backups.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-5 font-semibold text-slate-900">{b.label}</td>
                    <td className="py-3 px-4 font-mono">{b.sizeKb} KB</td>
                    <td className="py-3 px-4">{b.createdBy}</td>
                    <td className="py-3 px-5 text-slate-500 tabular-nums">{b.createdAt}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
