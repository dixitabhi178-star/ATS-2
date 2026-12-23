import React, {useEffect, useState} from 'react';
import {FileText, History, Users, XCircle} from 'lucide-react';
import {
  JobLifecycleStatus,
  ManagedJobRecord,
} from '../../../types/jobManagement';
import {
  JOB_STATUS_DEFINITIONS,
  RECRUITERS_DIRECTORY,
  RECRUITMENT_TEAM_LEADERS,
} from '../../../data/jobManagementDefaults';
import {Modal} from '../../shared/UIPrimitives';
import {useAts} from '../../../context/AtsContext';

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

export function jobStatusBadgeCls(status: string): string {
  const found = JOB_STATUS_DEFINITIONS.find((s) => s.status === status);
  if (found) return found.tone;
  if (status === 'High') return 'bg-rose-50 text-rose-700 border-rose-200';
  if (status === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-200';
  if (status === 'Low') return 'bg-slate-100 text-slate-600 border-slate-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

export function JobBadge({label}: {label: string}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${jobStatusBadgeCls(
        label
      )}`}
    >
      {label}
    </span>
  );
}

/* =====================================================================
 * VIEW JOB DETAILS & ACTIVITY HISTORY MODAL
 * ===================================================================== */
export function ViewJobDetailsModal({
  job,
  onClose,
  onApprove,
  onOpenReject,
  onOpenAssign,
  onOpenEdit,
}: {
  job: ManagedJobRecord | null;
  onClose: () => void;
  onApprove: (job: ManagedJobRecord) => void;
  onOpenReject: (job: ManagedJobRecord) => void;
  onOpenAssign: (job: ManagedJobRecord) => void;
  onOpenEdit: (job: ManagedJobRecord) => void;
}) {
  const {currentUser} = useAts();
  const isRecruiter =
    currentUser?.id === 'recruiter' ||
    currentUser?.role?.trim().toLowerCase() === 'recruiter';
  if (!job) return null;
  return (
    <Modal
      open={Boolean(job)}
      onClose={onClose}
      title={`${job.jobCode} · ${job.jobTitle}`}
      subtitle={`${job.clientName} · ${job.jobLocation} · ${job.employmentType} (${job.workMode})`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <JobBadge label={job.jobStatus} />
          <JobBadge label={`Approval: ${job.approvalStatus}`} />
          <JobBadge label={job.priority} />
          <span className="text-[11px] font-mono text-slate-500 ml-auto">
            sales_user_id: {job.salesUserId}
          </span>
        </div>

        {job.approvalRemarks && (
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-rose-900">
            <strong>Manager Remarks:</strong> {job.approvalRemarks}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <h4 className="font-bold text-slate-900">Client &amp; Sales Info</h4>
            <p><span className="text-slate-500">Client:</span> {job.clientName} ({job.companyName})</p>
            <p><span className="text-slate-500">Contact:</span> {job.clientContactPerson || '—'} · {job.clientEmail || '—'}</p>
            <p><span className="text-slate-500">Sales Executive:</span> {job.salesExecutiveName} ({job.salesUserId})</p>
            <p><span className="text-slate-500">Sales Team Leader:</span> {job.salesTeamLeader}</p>
            <p><span className="text-slate-500">Source:</span> {job.jobSource}</p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <h4 className="font-bold text-slate-900">Requirement &amp; Compensation</h4>
            <p><span className="text-slate-500">Experience:</span> {job.experienceMin}–{job.experienceMax} years · {job.openings} opening(s)</p>
            <p><span className="text-slate-500">Salary Band:</span> ${job.salaryMin.toLocaleString()}–${job.salaryMax.toLocaleString()}</p>
            {!isRecruiter && (
              <p><span className="text-slate-500">Bill Rate / Budget:</span> {job.clientBillRate || '—'}</p>
            )}
            <p><span className="text-slate-500">Visa:</span> {job.visaRequirements || '—'}</p>
            <p><span className="text-slate-500">Recruiter(s):</span> {job.assignedRecruiters.length ? job.assignedRecruiters.join(', ') : 'Not Assigned'}</p>
          </div>
        </div>

        <div className="space-y-1">
          <h4 className="font-bold text-slate-900">Job Description &amp; Skills</h4>
          <p className="text-slate-700 leading-relaxed">{job.jobDescription || 'No description entered.'}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {job.requiredSkills.map((sk) => (
              <span key={sk} className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                {sk}
              </span>
            ))}
          </div>
        </div>

        {job.documents.length > 0 && (
          <div className="space-y-1.5">
            <h4 className="font-bold text-slate-900">Uploaded Documents ({job.documents.length})</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {job.documents.map((d) => (
                <div key={d.id} className="border border-slate-200 rounded-lg px-3 py-2 flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{d.fileName}</div>
                    <div className="text-[10px] text-slate-500">{d.category} · {d.sizeKb} KB</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-blue-600" /> Activity History ({job.activityLogs.length})
          </h4>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {job.activityLogs.map((a) => (
              <div key={a.id} className="px-3.5 py-2.5 flex items-start justify-between gap-3 bg-white">
                <div>
                  <div className="font-semibold text-slate-900">
                    {a.action}{' '}
                    {a.newStatus && (
                      <span className="text-[10px] font-normal text-slate-500">
                        ({a.previousStatus ? `${a.previousStatus} → ` : ''}
                        {a.newStatus})
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-600">{a.details}</div>
                  <div className="text-[10px] text-slate-400">By {a.by} ({a.role})</div>
                </div>
                <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
                  {a.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
          <button type="button" onClick={() => {onClose(); onOpenEdit(job);}} className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50">
            Edit Job
          </button>
          {job.approvalStatus === 'Pending Approval' && (
            <>
              <button type="button" onClick={() => {onClose(); onOpenReject(job);}} className="px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg font-semibold hover:bg-rose-100">
                Reject Job
              </button>
              <button type="button" onClick={() => {onApprove(job); onClose();}} className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700">
                Approve &amp; Activate
              </button>
            </>
          )}
          <button type="button" onClick={() => {onClose(); onOpenAssign(job);}} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700">
            Assign / Reassign Recruiter
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* =====================================================================
 * ASSIGN / MULTI-ASSIGN / REASSIGN RECRUITER MODAL
 * ===================================================================== */
export function AssignRecruiterModal({
  job,
  onClose,
  onSaveAssignment,
}: {
  job: ManagedJobRecord | null;
  onClose: () => void;
  onSaveAssignment: (
    job: ManagedJobRecord,
    recruiters: string[],
    teamLeader: string,
    targetDate: string
  ) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [teamLeader, setTeamLeader] = useState('Team Lead');
  const [targetDate, setTargetDate] = useState('');

  useEffect(() => {
    if (job) {
      setSelected(job.assignedRecruiters || []);
      setTeamLeader(job.recruitmentTeamLeader || 'Team Lead');
      setTargetDate(job.targetSubmissionDate || new Date().toISOString().slice(0, 10));
    }
  }, [job]);

  if (!job) return null;

  const toggle = (name: string) =>
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );

  return (
    <Modal
      open={Boolean(job)}
      onClose={onClose}
      title={`Assign Recruiters · ${job.jobCode}`}
      subtitle={`${job.jobTitle} · ${job.clientName} · ${job.openings} opening(s)`}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4 text-xs">
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
          <div><strong>Required Skills:</strong> {job.requiredSkills.join(', ') || '—'}</div>
          <div><strong>Experience:</strong> {job.experienceMin}–{job.experienceMax} years · <strong>Priority:</strong> {job.priority}</div>
        </div>

        <div>
          <label className={labelCls}>
            <Users className="w-3 h-3 inline mr-1" />
            Select One or Multiple Recruiters ({selected.length} selected)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {RECRUITERS_DIRECTORY.map((rec) => (
              <label
                key={rec}
                className={`p-2.5 rounded-lg border flex items-center gap-2 cursor-pointer ${
                  selected.includes(rec)
                    ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selected.includes(rec)}
                  onChange={() => toggle(rec)}
                />
                {rec}
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Recruitment Team Leader</label>
            <select
              value={teamLeader}
              onChange={(e) => setTeamLeader(e.target.value)}
              className={inputCls}
            >
              {RECRUITMENT_TEAM_LEADERS.map((tl) => (
                <option key={tl}>{tl}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Target Submission Date</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              onSaveAssignment(job, [], teamLeader, targetDate);
              onClose();
            }}
            className="px-3 py-2 text-rose-700 bg-rose-50 border border-rose-200 rounded-lg font-semibold hover:bg-rose-100"
          >
            Remove Assignment
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSaveAssignment(job, selected, teamLeader, targetDate);
                onClose();
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
            >
              Save Assignment
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* =====================================================================
 * REJECT JOB MODAL
 * ===================================================================== */
export function RejectJobModal({
  job,
  onClose,
  onConfirmReject,
}: {
  job: ManagedJobRecord | null;
  onClose: () => void;
  onConfirmReject: (job: ManagedJobRecord, remarks: string) => void;
}) {
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    setRemarks('');
  }, [job]);

  if (!job) return null;

  return (
    <Modal
      open={Boolean(job)}
      onClose={onClose}
      title={`Reject Job · ${job.jobCode}`}
      subtitle={`Return "${job.jobTitle}" to ${job.salesExecutiveName} with remarks.`}
      maxWidth="max-w-md"
    >
      <div className="space-y-3 text-xs">
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-rose-800 flex items-start gap-2">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Rejection notifies {job.salesExecutiveName} immediately so they can revise and resubmit.</span>
        </div>
        <div>
          <label className={labelCls}>Rejection Remarks *</label>
          <textarea
            rows={3}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="e.g. Bill rate below target margin, please confirm client budget..."
            className={inputCls}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700">
            Cancel
          </button>
          <button
            type="button"
            disabled={!remarks.trim()}
            onClick={() => {
              onConfirmReject(job, remarks.trim());
              onClose();
            }}
            className="px-4 py-2 bg-rose-600 text-white rounded-lg font-semibold hover:bg-rose-700 disabled:opacity-40"
          >
            Confirm Rejection
          </button>
        </div>
      </div>
    </Modal>
  );
}

/* =====================================================================
 * CHANGE STATUS MODAL
 * ===================================================================== */
export function ChangeStatusModal({
  job,
  onClose,
  onChangeStatus,
}: {
  job: ManagedJobRecord | null;
  onClose: () => void;
  onChangeStatus: (job: ManagedJobRecord, status: JobLifecycleStatus, note: string) => void;
}) {
  const [status, setStatus] = useState<JobLifecycleStatus>('Active');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (job) {
      setStatus(job.jobStatus);
      setNote('');
    }
  }, [job]);

  if (!job) return null;

  return (
    <Modal
      open={Boolean(job)}
      onClose={onClose}
      title={`Change Job Status · ${job.jobCode}`}
      subtitle={job.jobTitle}
      maxWidth="max-w-md"
    >
      <div className="space-y-3 text-xs">
        <div>
          <label className={labelCls}>New Lifecycle Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as JobLifecycleStatus)}
            className={inputCls}
          >
            {JOB_STATUS_DEFINITIONS.map((def) => (
              <option key={def.status} value={def.status}>
                {def.status} — {def.meaning}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Transition Note</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional context for status history"
            className={inputCls}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeStatus(job, status, note.trim());
              onClose();
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
          >
            Update Status
          </button>
        </div>
      </div>
    </Modal>
  );
}
