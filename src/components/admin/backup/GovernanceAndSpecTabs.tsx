import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Code2,
  Database,
  Download,
  Lock,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  BackupAuditLogEntry,
  BackupNotificationLog,
  BackupNotificationRule,
  BackupRoleKey,
  BackupSecuritySettings,
  RetentionPolicyRule,
} from '../../../types/backupRecovery';
import {
  BACKUP_API_ENDPOINTS,
  BACKUP_RBAC_MATRIX,
  BACKUP_SCHEMA_TABLES,
  DEVELOPMENT_ROADMAP_STEPS,
  RECOMMENDED_TECH_STACK,
} from '../../../data/backupRecoveryDefaults';
import {exportCsv} from '../../shared/UIPrimitives';
import {bkInputCls, StatusBadge} from './backupUiUtils';

/* =====================================================================
 * STEP 13: BACKUP NOTIFICATIONS
 * ===================================================================== */
export function BackupNotificationsTab({
  rules,
  logs,
  onToggleChannel,
  onMarkAllRead,
}: {
  rules: BackupNotificationRule[];
  logs: BackupNotificationLog[];
  onToggleChannel: (
    ruleId: string,
    channel: 'adminDashboard' | 'email' | 'sms' | 'internalSystem'
  ) => void;
  onMarkAllRead: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-600" /> Event Notification Matrix
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Configure Admin Dashboard, Email, SMS, and Internal System alerts for all 9 backup and
            recovery events.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5">Notification Event</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4 text-center">Admin Dashboard</th>
                <th className="py-3 px-4 text-center">Email</th>
                <th className="py-3 px-4 text-center">SMS</th>
                <th className="py-3 px-5 text-center">Internal System</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rules.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-semibold text-slate-900">{r.event}</td>
                  <td className="py-3 px-4">
                    <StatusBadge label={r.severity} />
                  </td>
                  {(['adminDashboard', 'email', 'sms', 'internalSystem'] as const).map((ch) => (
                    <td key={ch} className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={r[ch]}
                        onChange={() => onToggleChannel(r.id, ch)}
                        className="rounded border-slate-300"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900">
            Recent Backup Notification Log ({logs.length})
          </h3>
          {logs.some((l) => !l.read) && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {logs.map((l) => (
            <div key={l.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className={`font-bold ${l.read ? 'text-slate-600' : 'text-slate-900'}`}>
                    {l.event}
                  </span>
                  <StatusBadge label={l.severity} />
                </div>
                <p className="text-slate-600">{l.message}</p>
                <p className="text-[10px] text-slate-400">
                  Channels: {l.channels.join(', ')}
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                {l.timestamp}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 14: BACKUP SECURITY CONFIGURATION
 * ===================================================================== */
const SECURITY_REQUIREMENTS: {
  key: keyof BackupSecuritySettings;
  title: string;
  desc: string;
}[] = [
  {key: 'aes256Encryption', title: '1. AES-256 Encryption', desc: 'Encrypt all database dumps and document archives using AES-256-GCM.'},
  {key: 'tlsTransfer', title: '2. Secure Transfer (TLS 1.3)', desc: 'Enforce encrypted TLS transport for all cloud storage uploads and restores.'},
  {key: 'separateBackupAdminRole', title: '3. Separate Backup Admin Role', desc: 'Isolate backup operations from standard daily recruiter administration.'},
  {key: 'mfaRequired', title: '4. Multi-Factor Authentication (MFA)', desc: 'Require MFA verification before accessing restore, delete, or key tools.'},
  {key: 'immutableStorage', title: '5. Immutable Backup Storage (WORM)', desc: 'Enable Object Lock where supported to block ransomware tampering.'},
  {key: 'restrictedDownloadPermissions', title: '6. Restricted Download Permissions', desc: 'Limit archive downloads strictly to authorized Super Admin / IT Manager roles.'},
  {key: 'accessAuditLogs', title: '7. Backup Access Audit Logs', desc: 'Record immutable logs of every view, download, verification, and restore.'},
  {key: 'separateBackupCredentials', title: '8. Separate Backup Credentials', desc: 'Use dedicated IAM keys isolated from live application database credentials.'},
  {key: 'unauthorizedDeletionProtection', title: '9. Unauthorized Deletion Protection', desc: 'Enforce typed confirmation safeguards and retention locks on deletions.'},
  {key: 'autoIntegrityChecks', title: '10. Automatic Backup Integrity Checks', desc: 'Run 8-point SHA-256 checksum verification automatically after upload.'},
];

export function BackupSecurityTab({
  settings,
  onToggleSetting,
}: {
  settings: BackupSecuritySettings;
  onToggleSetting: (key: keyof BackupSecuritySettings) => void;
}) {
  const activeCount = Object.values(settings).filter(Boolean).length;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Backup Security Posture</h3>
            <p className="text-xs text-slate-500">
              {activeCount} of {SECURITY_REQUIREMENTS.length} mandatory backup security controls are
              currently enforced.
            </p>
          </div>
        </div>
        <div className="text-2xl font-bold text-emerald-700 tabular-nums">
          {Math.round((activeCount / SECURITY_REQUIREMENTS.length) * 100)}%
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {SECURITY_REQUIREMENTS.map((req) => (
          <label
            key={req.key}
            className={`bg-white border rounded-xl p-4 flex items-start justify-between gap-4 cursor-pointer transition-colors ${
              settings[req.key]
                ? 'border-emerald-200 hover:border-emerald-300'
                : 'border-amber-200 bg-amber-50/30'
            }`}
          >
            <div>
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Lock
                  className={`w-3.5 h-3.5 ${
                    settings[req.key] ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                />
                {req.title}
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{req.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={settings[req.key]}
              onChange={() => onToggleSetting(req.key)}
              className="mt-1 rounded border-slate-300"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 15: BACKUP RETENTION POLICY
 * ===================================================================== */
export function BackupRetentionTab({
  policies,
  onUpdatePolicy,
  onRunPurgePreview,
}: {
  policies: RetentionPolicyRule[];
  onUpdatePolicy: (id: string, patch: Partial<RetentionPolicyRule>) => void;
  onRunPurgePreview: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900">
        <div>
          <strong>Compliance Notice:</strong> Retention periods must comply with applicable
          privacy, contractual, and legal requirements. Expired backups are securely deleted only
          when auto-purge is enabled and retention locks have elapsed.
        </div>
        <button
          type="button"
          onClick={onRunPurgePreview}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-amber-300 text-amber-900 rounded-lg font-semibold hover:bg-amber-100/50 shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" /> Check Expired Backups
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5">Backup Category</th>
                <th className="py-3 px-4">Retention Duration</th>
                <th className="py-3 px-4">Auto-Purge Expired</th>
                <th className="py-3 px-4">Current Archives</th>
                <th className="py-3 px-5">Compliance Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {policies.map((pol) => (
                <tr key={pol.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-bold text-slate-900">
                    {pol.category} Backups
                  </td>
                  <td className="py-3 px-4">
                    <div className="inline-flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={pol.value}
                        onChange={(e) =>
                          onUpdatePolicy(pol.id, {value: Math.max(1, Number(e.target.value))})
                        }
                        className="w-20 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
                      />
                      <span className="text-slate-600 font-medium">{pol.unit}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pol.autoPurge}
                        onChange={(e) => onUpdatePolicy(pol.id, {autoPurge: e.target.checked})}
                      />
                      <span className="text-[11px] font-medium text-slate-700">
                        {pol.autoPurge ? 'Enabled' : 'Manual Only'}
                      </span>
                    </label>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                    {pol.backupsAffected} archive{pol.backupsAffected === 1 ? '' : 's'}
                  </td>
                  <td className="py-3 px-5 text-slate-600">{pol.complianceNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 16: BACKUP & RECOVERY AUDIT LOGS (ALL 11 FIELDS)
 * ===================================================================== */
export function BackupAuditLogsTab({logs}: {logs: BackupAuditLogEntry[]}) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('All');

  const actionTypes = useMemo(
    () => Array.from(new Set(logs.map((l) => l.actionType))),
    [logs]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== 'All' && l.actionType !== actionFilter) return false;
      if (!q) return true;
      return [
        l.id,
        l.adminUserId,
        l.adminName,
        l.actionType,
        l.backupId,
        l.recoveryId,
        l.ipAddress,
        l.description,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [logs, search, actionFilter]);

  const handleExport = () => {
    exportCsv(
      'backup-recovery-audit-logs.csv',
      filtered.map((l) => ({
        LogID: l.id,
        AdminUserID: l.adminUserId,
        AdminName: l.adminName,
        ActionType: l.actionType,
        BackupID: l.backupId,
        RecoveryID: l.recoveryId,
        PreviousStatus: l.previousStatus,
        NewStatus: l.newStatus,
        IPAddress: l.ipAddress,
        DeviceInfo: l.deviceInfo,
        Timestamp: l.timestamp,
        Description: l.description,
      }))
    );
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search log ID, user, backup ID, IP..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          >
            <option value="All">All Actions</option>
            {actionTypes.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 text-xs font-bold text-slate-900">
          Immutable Backup &amp; Recovery Audit Trail ({filtered.length} entries)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1180px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4">Log ID</th>
                <th className="py-3 px-4">Admin User</th>
                <th className="py-3 px-4">Action Type</th>
                <th className="py-3 px-4">Backup / Recovery ID</th>
                <th className="py-3 px-4">Status Transition</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Device Info</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                    {l.id}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-slate-900">{l.adminName}</div>
                    <div className="font-mono text-[10px] text-slate-500">{l.adminUserId}</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                      {l.actionType}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                    <div>B: {l.backupId}</div>
                    <div className="text-[10px] text-slate-400">R: {l.recoveryId}</div>
                  </td>
                  <td className="py-3 px-4 text-[11px] whitespace-nowrap">
                    <span className="text-slate-500">{l.previousStatus}</span> →{' '}
                    <span className="font-semibold text-slate-900">{l.newStatus}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                    {l.ipAddress}
                  </td>
                  <td className="py-3 px-4 text-[11px] text-slate-600 whitespace-nowrap">
                    {l.deviceInfo}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {l.timestamp}
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs">{l.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 17: USER ROLES & PERMISSIONS MATRIX
 * ===================================================================== */
export function BackupPermissionsTab({
  activeRolePreview,
  onChangeRolePreview,
}: {
  activeRolePreview: BackupRoleKey;
  onChangeRolePreview: (role: BackupRoleKey) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Backup &amp; Recovery Role Access Matrix
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Enforces least-privilege separation between Super Admin, Admin, and IT Manager.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Preview Effective Role:</span>
          <select
            value={activeRolePreview}
            onChange={(e) => onChangeRolePreview(e.target.value as BackupRoleKey)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg font-semibold bg-white"
          >
            <option value="Super Admin">Super Admin</option>
            <option value="Admin">Admin</option>
            <option value="IT Manager">IT Manager</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Feature</th>
                <th
                  className={`py-3.5 px-4 text-center ${
                    activeRolePreview === 'Super Admin' ? 'bg-blue-50 text-blue-800' : ''
                  }`}
                >
                  Super Admin
                </th>
                <th
                  className={`py-3.5 px-4 text-center ${
                    activeRolePreview === 'Admin' ? 'bg-blue-50 text-blue-800' : ''
                  }`}
                >
                  Admin
                </th>
                <th
                  className={`py-3.5 px-4 text-center ${
                    activeRolePreview === 'IT Manager' ? 'bg-blue-50 text-blue-800' : ''
                  }`}
                >
                  IT Manager
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {BACKUP_RBAC_MATRIX.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-semibold text-slate-900">{row.feature}</td>
                  <td
                    className={`py-3 px-4 text-center ${
                      activeRolePreview === 'Super Admin' ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <StatusBadge label={row.superAdmin} />
                  </td>
                  <td
                    className={`py-3 px-4 text-center ${
                      activeRolePreview === 'Admin' ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <StatusBadge label={row.admin} />
                  </td>
                  <td
                    className={`py-3 px-4 text-center ${
                      activeRolePreview === 'IT Manager' ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    <StatusBadge label={row.itManager} />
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

/* =====================================================================
 * STEPS 18–22: DB SCHEMA, API SPEC, WORKFLOW, TECH STACK & ROADMAP
 * ===================================================================== */
export function BackupArchitectureSpecTab() {
  const [checkedSteps, setCheckedSteps] = useState<number[]>(
    Array.from({length: 17}, (_, i) => i)
  );
  const [groupFilter, setGroupFilter] = useState('All');

  const apiGroups = ['All', 'Backup APIs', 'Schedule APIs', 'Recovery APIs', 'Storage APIs'];
  const filteredApis = BACKUP_API_ENDPOINTS.filter(
    (a) => groupFilter === 'All' || a.group === groupFilter
  );

  const methodCls = (m: string) =>
    m === 'GET'
      ? 'bg-sky-50 text-sky-700 border-sky-200'
      : m === 'POST'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : m === 'PUT'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <div className="space-y-5">
      {/* Step 20: Automated Workflow */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">
          Complete Automatic Backup Workflow
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {[
            'Backup Scheduler',
            'Database & File Backup',
            'Encryption & Cloud Upload',
            'Integrity Verification',
            'Completed',
            'History & Admin Notification',
          ].map((stage, i, arr) => (
            <React.Fragment key={stage}>
              <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 font-semibold text-slate-800">
                {stage}
              </div>
              {i < arr.length - 1 && <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Step 18: Database Tables + Step 21: Tech Stack */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-900">
            <Database className="w-4 h-4 text-blue-600" /> Backup Module Database Tables (11)
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {BACKUP_SCHEMA_TABLES.map((t) => (
              <div key={t.name} className="px-5 py-2.5 flex items-center justify-between gap-3">
                <span className="font-mono font-semibold text-slate-900">{t.name}</span>
                <span className="text-[11px] text-slate-500 text-right">{t.purpose}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-900">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Recommended Technology Stack
            (CareerBridge USA)
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {RECOMMENDED_TECH_STACK.map((row) => (
              <div key={row.component} className="px-5 py-2.5 flex items-center justify-between gap-3">
                <span className="font-semibold text-slate-900">{row.component}</span>
                <span className="text-[11px] text-slate-600 text-right">{row.technology}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Step 19: API Endpoints */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Code2 className="w-4 h-4 text-blue-600" /> Backup &amp; Recovery REST API Spec (
            {filteredApis.length})
          </div>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white"
          >
            {apiGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {filteredApis.map((api) => (
            <div
              key={`${api.method}-${api.path}`}
              className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold w-16 text-center shrink-0 ${methodCls(
                    api.method
                  )}`}
                >
                  {api.method}
                </span>
                <span className="font-mono text-[11px] text-slate-800 truncate">{api.path}</span>
              </div>
              <span className="text-[11px] text-slate-500">{api.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Step 22: 20-Step Implementation Checklist */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            20-Step Deployment Checklist
          </h3>
          <span className="text-xs font-mono font-semibold text-blue-700">
            {checkedSteps.length} / {DEVELOPMENT_ROADMAP_STEPS.length} complete
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {DEVELOPMENT_ROADMAP_STEPS.map((label, idx) => {
            const done = checkedSteps.includes(idx);
            return (
              <label
                key={label}
                className={`p-2.5 rounded-lg border flex items-start gap-2 cursor-pointer ${
                  done
                    ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() =>
                    setCheckedSteps((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    )
                  }
                  className="mt-0.5"
                />
                <span>
                  <strong className="mr-1">{idx + 1}.</strong>
                  {label}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
