import React, {useMemo, useRef, useState} from 'react';
import {
  Briefcase,
  CheckCircle2,
  FileUp,
  HelpCircle,
  MessageSquare,
  Play,
  Search,
  Send,
  UserPlus,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {JobAssignmentRecord, JobAssignmentStatus} from '../../types/jobAssignmentWorkflow';
import {EmptyState, Modal, PageHeader} from '../shared/UIPrimitives';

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

export function RecruiterMyJobsPage() {
  const {
    jobAssignments,
    updateJobAssignmentProgress,
    setActiveSection,
    currentUser,
    notify,
  } = useAts();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadTargetId, setUploadTargetId] = useState<string | null>(null);
  const [viewTarget, setViewTarget] = useState<JobAssignmentRecord | null>(null);
  const [progressTarget, setProgressTarget] = useState<JobAssignmentRecord | null>(null);
  const [remarkTarget, setRemarkTarget] = useState<JobAssignmentRecord | null>(null);
  const [clarifyTarget, setClarifyTarget] = useState<JobAssignmentRecord | null>(null);

  const [statusVal, setStatusVal] = useState<JobAssignmentStatus>('In Progress');
  const [actualSubs, setActualSubs] = useState<number>(0);
  const [remarkText, setRemarkText] = useState('');
  const [clarifyText, setClarifyText] = useState('');

  // Generic demo recruiter login displays Priya Singh (REC001) + exact user-name matches
  const myAssignments = useMemo(() => {
    const uName = (currentUser?.name || '').toLowerCase();
    return jobAssignments.filter(
      (a) =>
        a.recruiterName.toLowerCase() === uName ||
        (currentUser?.id === 'recruiter' && a.recruiterId === 'rec-001')
    );
  }, [jobAssignments, currentUser]);

  const handleFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadTargetId) return;
    updateJobAssignmentProgress(uploadTargetId, {
      remarks: `Uploaded candidate resume: ${file.name}`,
    });
    notify(`Resume attached: ${file.name}`, 'success');
    e.target.value = '';
    setUploadTargetId(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Recruiter Dashboard · My Jobs"
        title="My Assigned Jobs"
        subtitle="View jobs assigned to you, accept assignments, start sourcing, update progress, and request clarifications."
      />

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx"
        onChange={handleFileChosen}
        className="hidden"
      />

      {myAssignments.length === 0 ? (
        <EmptyState
          title="No jobs assigned yet"
          description="Jobs assigned to you by your Recruitment Manager or Team Lead will appear here automatically."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Job ID</th>
                  <th className="px-4 py-2.5 font-semibold">Job Title</th>
                  <th className="px-4 py-2.5 font-semibold">Client</th>
                  <th className="px-4 py-2.5 font-semibold">Assigned By</th>
                  <th className="px-4 py-2.5 font-semibold">Priority</th>
                  <th className="px-4 py-2.5 font-semibold">Progress</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Recruiter Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myAssignments.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70 align-top">
                    <td className="px-4 py-3 font-mono font-semibold text-indigo-700">{job.jobCode}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{job.jobTitle}</p>
                      <p className="text-[10px] text-slate-400">Due {job.targetDate}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{job.clientName}</td>
                    <td className="px-4 py-3 text-slate-600">{job.assignedBy}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                          job.priority === 'High'
                            ? 'rose'
                            : job.priority === 'Medium'
                            ? 'amber'
                            : 'slate'
                        )}`}
                      >
                        {job.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-700">
                      {job.actualSubmissions} / {job.targetSubmissions} subs
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${badgeCls(
                          job.status === 'Completed'
                            ? 'emerald'
                            : job.status === 'In Progress' || job.status === 'Accepted'
                            ? 'indigo'
                            : 'amber'
                        )}`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right min-w-[300px]">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewTarget(job)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-white border border-slate-300 rounded"
                        >
                          <Briefcase className="w-3 h-3" /> Details
                        </button>
                        {job.status === 'Assigned' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateJobAssignmentProgress(job.id, {status: 'Accepted'})
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-emerald-600 text-white rounded"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Accept
                          </button>
                        )}
                        {(job.status === 'Assigned' || job.status === 'Accepted') && (
                          <button
                            type="button"
                            onClick={() =>
                              updateJobAssignmentProgress(job.id, {status: 'In Progress'})
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-indigo-600 text-white rounded"
                          >
                            <Play className="w-3 h-3" /> Start
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveSection('dice-search')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded"
                        >
                          <Search className="w-3 h-3" /> Search
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setUploadTargetId(job.id);
                            fileInputRef.current?.click();
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-white border border-slate-300 rounded"
                        >
                          <FileUp className="w-3 h-3" /> Resume
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSection('add-candidate')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-white border border-slate-300 rounded"
                        >
                          <UserPlus className="w-3 h-3" /> Add Candidate
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSection('my-submissions')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 rounded"
                        >
                          <Send className="w-3 h-3" /> Submit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProgressTarget(job);
                            setStatusVal(job.status);
                            setActualSubs(job.actualSubmissions);
                          }}
                          className="px-2 py-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded"
                        >
                          Update Progress
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRemarkTarget(job);
                            setRemarkText(job.remarks);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-white border border-slate-300 rounded"
                        >
                          <MessageSquare className="w-3 h-3" /> Remarks
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setClarifyTarget(job);
                            setClarifyText('');
                          }}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded"
                        >
                          <HelpCircle className="w-3 h-3" /> Clarify
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={Boolean(viewTarget)} onClose={() => setViewTarget(null)} title={`${viewTarget?.jobCode || ''} — ${viewTarget?.jobTitle || ''}`} maxWidth="max-w-lg">
        {viewTarget && (
          <div className="space-y-2.5 text-xs">
            <p><span className="font-semibold text-slate-600">Client:</span> {viewTarget.clientName}</p>
            <p><span className="font-semibold text-slate-600">Assigned By:</span> {viewTarget.assignedBy}</p>
            <p><span className="font-semibold text-slate-600">Team Lead:</span> {viewTarget.teamLeadName}</p>
            <p><span className="font-semibold text-slate-600">Target Submissions:</span> {viewTarget.targetSubmissions} (Actual: {viewTarget.actualSubmissions})</p>
            <p><span className="font-semibold text-slate-600">Target Date:</span> {viewTarget.targetDate}</p>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <p className="font-semibold text-slate-700 mb-1">Instructions</p>
              <p className="text-slate-600">{viewTarget.instructions}</p>
            </div>
            {viewTarget.remarks && (
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
                <p className="font-semibold text-indigo-800 mb-1">Latest Remarks</p>
                <p className="text-indigo-700">{viewTarget.remarks}</p>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={Boolean(progressTarget)} onClose={() => setProgressTarget(null)} title={`Update Progress — ${progressTarget?.jobCode || ''}`} maxWidth="max-w-sm">
        <div className="space-y-4">
          <div>
            <label className={labelCls}>Job Status</label>
            <select value={statusVal} onChange={(e) => setStatusVal(e.target.value as JobAssignmentStatus)} className={inputCls}>
              <option value="Assigned">Assigned</option>
              <option value="Accepted">Accepted</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Actual Submissions Completed</label>
            <input type="number" min={0} max={50} value={actualSubs} onChange={(e) => setActualSubs(Number(e.target.value) || 0)} className={inputCls} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setProgressTarget(null)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!progressTarget) return;
                updateJobAssignmentProgress(progressTarget.id, {
                  status: statusVal,
                  actualSubmissions: actualSubs,
                });
                setProgressTarget(null);
              }}
              className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg"
            >
              Save Progress
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(remarkTarget)} onClose={() => setRemarkTarget(null)} title={`Add Remarks — ${remarkTarget?.jobCode || ''}`} maxWidth="max-w-md">
        <div className="space-y-4">
          <textarea rows={3} value={remarkText} onChange={(e) => setRemarkText(e.target.value)} placeholder="Add sourcing updates or candidate feedback..." className={inputCls} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRemarkTarget(null)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!remarkTarget) return;
                updateJobAssignmentProgress(remarkTarget.id, {remarks: remarkText});
                setRemarkTarget(null);
              }}
              className="px-4 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg"
            >
              Save Remarks
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(clarifyTarget)} onClose={() => setClarifyTarget(null)} title={`Request Clarification — ${clarifyTarget?.jobCode || ''}`} maxWidth="max-w-md">
        <div className="space-y-4">
          <textarea rows={3} value={clarifyText} onChange={(e) => setClarifyText(e.target.value)} placeholder="Ask your Team Lead or Manager about skills, bill rate, or location..." className={inputCls} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setClarifyTarget(null)} className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!clarifyTarget || !clarifyText.trim()) return;
                updateJobAssignmentProgress(clarifyTarget.id, {
                  clarificationNote: clarifyText.trim(),
                });
                setClarifyTarget(null);
              }}
              className="px-4 py-1.5 text-xs font-semibold bg-amber-600 text-white rounded-lg"
            >
              Send Clarification
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
