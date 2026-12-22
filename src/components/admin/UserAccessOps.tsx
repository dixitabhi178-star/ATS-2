import React, {useMemo, useState} from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  Download,
  FileText,
  Globe,
  History,
  Laptop,
  Lock,
  Shield,
  ShieldCheck,
  UserCog,
  Users,
  UserX,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {
  UAM_RBAC_OVERVIEW,
  UAM_RECRUITMENT_MODULES,
  UAM_SALES_MODULES,
  UAM_SECURITY_RULES,
} from '../../data/userAccessDefaults';
import {EmptyState, exportCsv, Modal} from '../shared/UIPrimitives';
import {generateAdminLetterheadPdf} from '../../utils/pdfReport';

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

/* ---------------- 9. IP Address Restrictions ---------------- */
export function UamIpTab({canEdit}: {canEdit: boolean}) {
  const {securitySuiteConfig: cfg, updateSecuritySuiteConfig, notify} = useAts();
  const [allowedIps, setAllowedIps] = useState(cfg.allowedIps);
  const [blockedIps, setBlockedIps] = useState(cfg.blockedIps);
  const [vpnRanges, setVpnRanges] = useState(cfg.approvedVpnRanges);

  const isValid = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return true;
    const re = /^(\d{1,3}\.){3}\d{1,3}(\/([0-9]|[1-2][0-9]|3[0-2]))?$/;
    return trimmed.split(',').every((item) => {
      const t = item.trim();
      if (!t) return true;
      if (!re.test(t)) return false;
      return t.split('/')[0].split('.').map(Number).every((n) => n >= 0 && n <= 255);
    });
  };

  const handleSave = () => {
    if (!isValid(allowedIps) || !isValid(blockedIps) || !isValid(vpnRanges)) {
      notify('Enter valid comma-separated IPv4 or CIDR ranges (e.g., 192.168.10.0/24).', 'warning');
      return;
    }
    updateSecuritySuiteConfig({
      allowedIps: allowedIps.trim(),
      blockedIps: blockedIps.trim(),
      approvedVpnRanges: vpnRanges.trim(),
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">IP Address Restrictions for User Logins</h3>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={cfg.ipRestrictionEnabled}
            disabled={!canEdit}
            onChange={(e) => updateSecuritySuiteConfig({ipRestrictionEnabled: e.target.checked})}
          />
          Enforce IP Allowlist
        </label>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>Allowed IP / CIDR Ranges</label>
          <textarea rows={2} disabled={!canEdit} value={allowedIps} onChange={(e) => setAllowedIps(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Blocked IP Addresses</label>
          <textarea rows={2} disabled={!canEdit} value={blockedIps} onChange={(e) => setBlockedIps(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Approved VPN Subnets</label>
          <textarea rows={2} disabled={!canEdit} value={vpnRanges} onChange={(e) => setVpnRanges(e.target.value)} className={inputCls} />
        </div>
      </div>
      {canEdit && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Save IP Rules
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------- 10. Device Management ---------------- */
export function UamDevicesTab({canEdit}: {canEdit: boolean}) {
  const {securityDevices, updateDeviceTrustStatus, revokeDeviceSessions} = useAts();

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
        <Laptop className="w-4 h-4 text-indigo-600" />
        <h3 className="text-sm font-bold text-slate-900">Employee Devices ({securityDevices.length})</h3>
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
                  <span className="font-mono text-[11px]">{d.ipAddress}</span>
                  <span className="block text-[10px] text-slate-400">{d.location}</span>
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
                        <button type="button" onClick={() => updateDeviceTrustStatus(d.id, 'Trusted')} className="px-2 py-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded">
                          Trust
                        </button>
                      )}
                      {d.trustStatus !== 'Blocked' && (
                        <button type="button" onClick={() => updateDeviceTrustStatus(d.id, 'Blocked')} className="px-2 py-1 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded">
                          Block
                        </button>
                      )}
                      <button type="button" onClick={() => revokeDeviceSessions(d.id)} className="px-2 py-1 text-[10px] font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded">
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
  );
}

/* ---------------- 11. Active Sessions ---------------- */
export function UamSessionsTab({canEdit}: {canEdit: boolean}) {
  const {activeSessions, terminateSession, revokeAllSessionsForUser, terminateAllActiveSessions} = useAts();
  const live = activeSessions.filter((s) => s.active);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Active Login Sessions ({live.length})</h3>
        </div>
        {canEdit && live.length > 0 && (
          <button
            type="button"
            onClick={terminateAllActiveSessions}
            className="px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
          >
            Revoke All Sessions
          </button>
        )}
      </div>
      {live.length === 0 ? (
        <div className="p-6">
          <EmptyState title="No active sessions" description="Currently signed-in employee sessions will appear here." />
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
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {live.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{s.userName}</p>
                    <p className="text-[11px] text-slate-500">{s.userEmail}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{s.role}</td>
                  <td className="px-4 py-3 text-slate-600">{s.device}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{s.ipAddress}</td>
                  <td className="px-4 py-3 text-slate-500">{s.startedAt}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {canEdit && (
                      <>
                        <button type="button" onClick={() => revokeAllSessionsForUser(s.userEmail)} className="px-2.5 py-1 text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded">
                          Revoke All
                        </button>
                        <button type="button" onClick={() => terminateSession(s.id)} className="px-2.5 py-1 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded">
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
  );
}

/* ---------------- 12. User Access Requests ---------------- */
export function UamRequestsTab({canEdit}: {canEdit: boolean}) {
  const {userAccessRequests, submitUserAccessRequest, reviewUserAccessRequest, managedUsers, currentUser, notify} = useAts();
  const [openModal, setOpenModal] = useState(false);
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  const allModules = useMemo(
    () => Array.from(new Set([...UAM_RECRUITMENT_MODULES, ...UAM_SALES_MODULES])),
    []
  );

  const [form, setForm] = useState({
    employeeId: 'REC001',
    employeeName: currentUser?.name || 'Rahul Sharma',
    email: currentUser?.email || 'rahul.sharma@sages-demo.com',
    currentRole: currentUser?.role || 'Recruiter',
    requestedModule: 'Reports',
    requestedPermission: 'Export',
    reason: '',
    requiredUntil: '2027-03-31',
  });

  const handleSubmit = () => {
    if (!form.reason.trim()) {
      notify('Enter a reason for the access request.', 'warning');
      return;
    }
    submitUserAccessRequest(form);
    setOpenModal(false);
    setForm({...form, reason: ''});
  };

  return (
    <div className="space-y-4">
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-[11px] text-slate-700 flex flex-wrap items-center gap-2 justify-between">
        <div>
          <span className="font-bold text-slate-900">Approval Workflow:</span>{' '}
          Employee → Request Additional Access → Reporting Manager Review → Admin / Authorized Approver → Approve or Reject → Permission Updated → Employee Notification
        </div>
        <button
          type="button"
          onClick={() => setOpenModal(true)}
          className="px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          New Access Request
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee</th>
                <th className="px-4 py-2.5 font-semibold">Current Role</th>
                <th className="px-4 py-2.5 font-semibold">Requested Access</th>
                <th className="px-4 py-2.5 font-semibold">Reason</th>
                <th className="px-4 py-2.5 font-semibold">Required Until</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Manager Remarks / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {userAccessRequests.map((req) => (
                <tr key={req.id} className="align-top hover:bg-slate-50/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{req.employeeName}</p>
                    <p className="text-[11px] text-slate-500">{req.employeeId}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{req.currentRole}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-indigo-700">{req.requestedModule}</p>
                    <p className="text-[11px] text-slate-600">Permission: {req.requestedPermission}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600 max-w-[200px]">{req.reason}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{req.requiredUntil}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${badgeCls(
                        req.status === 'Approved'
                          ? 'emerald'
                          : req.status === 'Rejected'
                          ? 'rose'
                          : req.status === 'Pending Admin'
                          ? 'indigo'
                          : 'amber'
                      )}`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 space-y-1.5 min-w-[210px]">
                    {req.status === 'Pending Manager' || req.status === 'Pending Admin' ? (
                      <>
                        <input
                          value={remarksMap[req.id] ?? req.managerRemarks}
                          onChange={(e) => setRemarksMap({...remarksMap, [req.id]: e.target.value})}
                          placeholder="Add review remarks..."
                          className="w-full px-2 py-1 text-[11px] border border-slate-300 rounded"
                        />
                        <div className="flex flex-wrap gap-1">
                          {req.status === 'Pending Manager' && (
                            <button
                              type="button"
                              onClick={() =>
                                reviewUserAccessRequest(req.id, 'ForwardToAdmin', remarksMap[req.id] || 'Reviewed by Manager')
                              }
                              className="px-2 py-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded"
                            >
                              Manager Approve
                            </button>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                reviewUserAccessRequest(req.id, 'Approve', remarksMap[req.id] || 'Approved by Admin')
                              }
                              className="px-2 py-1 text-[10px] font-semibold bg-emerald-600 text-white rounded"
                            >
                              Grant Access
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              reviewUserAccessRequest(req.id, 'Reject', remarksMap[req.id] || 'Rejected')
                            }
                            className="px-2 py-1 text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded"
                          >
                            Reject
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-[11px] text-slate-500">{req.managerRemarks || '—'}</p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={openModal} onClose={() => setOpenModal(false)} title="Request Additional Access" maxWidth="max-w-lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className={labelCls}>Select Employee</label>
            <select
              value={form.employeeId}
              onChange={(e) => {
                const u = managedUsers.find((m) => (m.employeeCode || m.id) === e.target.value);
                if (u) {
                  setForm({
                    ...form,
                    employeeId: u.employeeCode || u.id,
                    employeeName: u.name,
                    email: u.email,
                    currentRole: u.role,
                  });
                }
              }}
              className={inputCls}
            >
              {managedUsers.map((u) => (
                <option key={u.id} value={u.employeeCode || u.id}>
                  {u.name} ({u.employeeCode || u.id}) — {u.role}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Requested Module</label>
            <select value={form.requestedModule} onChange={(e) => setForm({...form, requestedModule: e.target.value})} className={inputCls}>
              {allModules.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Requested Permission</label>
            <select value={form.requestedPermission} onChange={(e) => setForm({...form, requestedPermission: e.target.value})} className={inputCls}>
              {['View', 'Create', 'Edit', 'Delete', 'Assign', 'Approve', 'Download', 'Export', 'Manage'].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Required Until Date</label>
            <input type="date" value={form.requiredUntil} onChange={(e) => setForm({...form, requiredUntil: e.target.value})} className={inputCls} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Reason for Access *</label>
            <textarea rows={3} value={form.reason} onChange={(e) => setForm({...form, reason: e.target.value})} placeholder="Explain business justification..." className={inputCls} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenModal(false)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
            <button type="button" onClick={handleSubmit} className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Submit Request</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ---------------- 13. Pending Approvals ---------------- */
export function UamApprovalsTab({canEdit}: {canEdit: boolean}) {
  const {approvals, decideApprovalRequest, userAccessRequests, reviewUserAccessRequest} = useAts();
  const pendingPriv = approvals.filter((a) => a.status === 'Pending');
  const pendingReqs = userAccessRequests.filter((r) => r.status === 'Pending Manager' || r.status === 'Pending Admin');

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Privileged Role & Account Approvals ({pendingPriv.length})</h3>
        </div>
        {pendingPriv.length === 0 ? (
          <div className="p-6"><EmptyState title="No pending privileged approvals" description="Privileged role changes and account onboarding approvals appear here." /></div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingPriv.map((a) => (
              <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-900">{a.activity}: {a.targetLabel}</p>
                  <p className="text-[11px] text-slate-500">Requested by {a.requestedBy} · Authority: {a.authority} · {a.createdAt}</p>
                </div>
                {canEdit && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => decideApprovalRequest(a.id, 'Approved')} className="px-3 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg">Approve</button>
                    <button type="button" onClick={() => decideApprovalRequest(a.id, 'Rejected')} className="px-3 py-1 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Pending User Access Requests ({pendingReqs.length})</h3>
        </div>
        {pendingReqs.length === 0 ? (
          <div className="p-6"><EmptyState title="All access requests reviewed" description="There are no pending module or permission requests." /></div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingReqs.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-slate-900">{r.employeeName} — {r.requestedPermission} on {r.requestedModule}</p>
                  <p className="text-[11px] text-slate-500">{r.status} · Until {r.requiredUntil} · {r.reason}</p>
                </div>
                {canEdit && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => reviewUserAccessRequest(r.id, 'Approve', 'Approved in Pending Approvals')} className="px-3 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg">Grant</button>
                    <button type="button" onClick={() => reviewUserAccessRequest(r.id, 'Reject', 'Denied in Pending Approvals')} className="px-3 py-1 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- 14 & 15. Suspended / Inactive Users ---------------- */
export function UamStatusUsersTab({mode, canEdit}: {mode: 'suspended' | 'inactive'; canEdit: boolean}) {
  const {managedUsers, updateManagedUser, terminateAndRevokeUser, unlockManagedUser} = useAts();
  const rows = managedUsers.filter((u) =>
    mode === 'suspended' ? u.status === 'Suspended' || u.status === 'Locked' : u.status === 'Inactive' || u.status === 'Terminated'
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
        {mode === 'suspended' ? <Lock className="w-4 h-4 text-amber-600" /> : <UserX className="w-4 h-4 text-rose-600" />}
        <h3 className="text-sm font-bold text-slate-900">
          {mode === 'suspended' ? `Suspended & Locked Users (${rows.length})` : `Inactive & Terminated Users (${rows.length})`}
        </h3>
      </div>
      {rows.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={mode === 'suspended' ? 'No suspended accounts' : 'No inactive accounts'}
            description={mode === 'suspended' ? 'Temporarily blocked or locked accounts appear here.' : 'Deactivated or terminated accounts appear here.'}
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Employee</th>
                <th className="px-4 py-2.5 font-semibold">Department / Role</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold">Last Login</th>
                <th className="px-4 py-2.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{u.name} ({u.employeeCode || u.id.slice(0, 6)})</p>
                    <p className="text-[11px] text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.departmentName || u.department} · {u.role}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(u.status === 'Terminated' ? 'rose' : 'amber')}`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{u.lastLogin || 'Never'}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {canEdit && (
                      <>
                        {u.status === 'Locked' ? (
                          <button type="button" onClick={() => unlockManagedUser(u.id)} className="px-2.5 py-1 text-[10px] font-semibold bg-emerald-600 text-white rounded">Unlock</button>
                        ) : (
                          u.status !== 'Terminated' && (
                            <button type="button" onClick={() => updateManagedUser(u.id, {status: 'Active', loginRestricted: false})} className="px-2.5 py-1 text-[10px] font-semibold bg-emerald-600 text-white rounded">
                              Reactivate
                            </button>
                          )
                        )}
                        {u.status !== 'Terminated' && (
                          <button type="button" onClick={() => terminateAndRevokeUser(u.id)} className="px-2.5 py-1 text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded">
                            Terminate & Revoke
                          </button>
                        )}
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
  );
}

/* ---------------- 16. Access History ---------------- */
export function UamHistoryTab() {
  const {uamAccessHistory, recordReportExport} = useAts();
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return uamAccessHistory;
    return uamAccessHistory.filter(
      (h) =>
        h.employeeName.toLowerCase().includes(q) ||
        h.userId.toLowerCase().includes(q) ||
        h.action.toLowerCase().includes(q) ||
        h.changedBy.toLowerCase().includes(q)
    );
  }, [uamAccessHistory, query]);

  const handleExport = () => {
    exportCsv(
      'user-access-history.csv',
      rows.map((h) => ({
        'User ID': h.userId,
        'Employee Name': h.employeeName,
        Action: h.action,
        'Previous Access': h.previousAccess,
        'New Access': h.newAccess,
        'Changed By': h.changedBy,
        'Approved By': h.approvedBy,
        'Date & Time': h.timestamp,
        'IP Address': h.ipAddress,
        Remarks: h.remarks,
      }))
    );
    recordReportExport('User Access History', 'CSV');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-indigo-600" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by employee, action, admin..."
            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[11px] text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3 py-2.5 font-semibold">User ID</th>
              <th className="px-3 py-2.5 font-semibold">Employee Name</th>
              <th className="px-3 py-2.5 font-semibold">Action</th>
              <th className="px-3 py-2.5 font-semibold">Previous Access</th>
              <th className="px-3 py-2.5 font-semibold">New Access</th>
              <th className="px-3 py-2.5 font-semibold">Changed By</th>
              <th className="px-3 py-2.5 font-semibold">Approved By</th>
              <th className="px-3 py-2.5 font-semibold">Date & Time</th>
              <th className="px-3 py-2.5 font-semibold">IP Address</th>
              <th className="px-3 py-2.5 font-semibold">Remarks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((h) => (
              <tr key={h.id} className="hover:bg-slate-50/70">
                <td className="px-3 py-2.5 font-mono text-slate-600">{h.userId}</td>
                <td className="px-3 py-2.5 font-semibold text-slate-900 whitespace-nowrap">{h.employeeName}</td>
                <td className="px-3 py-2.5 text-indigo-700 whitespace-nowrap">{h.action}</td>
                <td className="px-3 py-2.5 text-slate-500">{h.previousAccess}</td>
                <td className="px-3 py-2.5 text-slate-800">{h.newAccess}</td>
                <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{h.changedBy}</td>
                <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{h.approvedBy}</td>
                <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{h.timestamp}</td>
                <td className="px-3 py-2.5 font-mono text-slate-600">{h.ipAddress}</td>
                <td className="px-3 py-2.5 text-slate-500">{h.remarks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- 17. User Access Reports ---------------- */
export function UamReportsTab() {
  const {managedUsers, uamAccessHistory, userAccessRequests, recordReportExport, notify} = useAts();

  const exportRosterCsv = () => {
    exportCsv(
      'user-access-roster-report.csv',
      managedUsers.map((u) => ({
        'User ID': u.id,
        'Employee ID': u.employeeCode || '',
        Name: u.name,
        Email: u.email,
        Department: u.departmentName || u.department,
        Designation: u.designation || '',
        Role: u.role,
        Status: u.status,
        MFA: u.mfaEnabled ? 'Enabled' : 'Disabled',
        'Last Login': u.lastLogin || 'Never',
      }))
    );
    recordReportExport('User Access Roster Report', 'CSV');
  };

  const exportPdfReport = () => {
    generateAdminLetterheadPdf({
      reportTitle: 'User Access Management Report',
      reportSubtitle: 'Employee Access Roster, RBAC Scope & Governance Summary',
      reportRef: `UAM-${Date.now().toString().slice(-6)}`,
      preparedBy: 'Admin',
      preparedByRole: 'Administrator',
      letterhead: {
        companyName: 'Sages ATS Enterprise',
        tagline: 'Identity & Access Governance',
        email: 'admin@sages-demo.com',
        phone: '+1 (555) 010-2000',
        address: 'Houston, TX',
        website: 'https://sages-ats.local',
        confidential: true,
        includeSignOff: true,
      },
      kpis: [
        {label: 'Total Users', value: String(managedUsers.length)},
        {label: 'Active Users', value: String(managedUsers.filter((u) => u.status === 'Active').length)},
        {label: 'Access Changes', value: String(uamAccessHistory.length)},
        {label: 'Access Requests', value: String(userAccessRequests.length)},
      ],
      sections: [
        {
          title: 'Employee Access Roster',
          columns: ['Emp ID', 'Name', 'Department', 'Role', 'Status', 'MFA'],
          rows: managedUsers.map((u) => [
            u.employeeCode || u.id.slice(0, 8),
            u.name,
            u.departmentName || u.department,
            u.role,
            u.status,
            u.mfaEnabled ? 'Enabled' : 'Disabled',
          ]),
        },
      ],
      fileName: 'user-access-report.pdf',
    });
    recordReportExport('User Access Management Report', 'PDF');
    notify('PDF report generated.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Export User Access Compliance Reports</h3>
            <p className="text-xs text-slate-500">Download full employee roster, role assignments, and access history.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={exportRosterCsv} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50">
            <Download className="w-3.5 h-3.5" /> Export Roster CSV
          </button>
          <button type="button" onClick={exportPdfReport} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
            <FileText className="w-3.5 h-3.5" /> Download Letterhead PDF
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <UserCog className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900">Role-Based Access Control Reference</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Role</th>
                <th className="px-5 py-2.5 font-semibold">Authorized User Access Scope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {UAM_RBAC_OVERVIEW.map((row) => (
                <tr key={row.role}>
                  <td className="px-5 py-2.5 font-semibold text-slate-900">{row.role}</td>
                  <td className="px-5 py-2.5 text-slate-600">{row.access}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900">Important User Access Security Rules</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {UAM_SECURITY_RULES.map((rule) => (
            <div key={rule} className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50/60 border border-emerald-200/70">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-800">{rule}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export {Shield, Users};
