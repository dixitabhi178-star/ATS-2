import React, {useMemo, useState} from 'react';
import {Eye, Search} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {JobAssignmentRecord} from '../../types/jobAssignmentWorkflow';
import {INITIAL_JOB_MANAGEMENT_STATE} from '../../data/jobManagementDefaults';
import {buildJdCatalog} from '../../utils/jdSearchCriteria';
import {EmptyState, Modal, PageHeader} from '../shared/UIPrimitives';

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
    requirements,
    launchSearchForJob,
    currentUser,
  } = useAts();
  const [viewTarget, setViewTarget] = useState<JobAssignmentRecord | null>(null);

  const jdCatalog = useMemo(
    () => buildJdCatalog(requirements, jobAssignments, INITIAL_JOB_MANAGEMENT_STATE.jobs),
    [requirements, jobAssignments]
  );

  // Each named recruiter sees their own assigned jobs; generic recruiter demo account previews Priya Singh (REC001)
  const myAssignments = useMemo(() => {
    const uName = (currentUser?.name || '').toLowerCase();
    const isGenericRecruiter =
      currentUser?.email?.toLowerCase() === 'recruiter@sages-demo.com';
    return jobAssignments.filter(
      (a) =>
        a.recruiterName.toLowerCase() === uName ||
        (isGenericRecruiter && a.recruiterId === 'rec-001')
    );
  }, [jobAssignments, currentUser]);

  const viewJd = useMemo(() => {
    if (!viewTarget) return null;
    const code = viewTarget.jobCode.toLowerCase();
    return (
      jdCatalog.find(
        (j) => j.code.toLowerCase() === code || j.id === viewTarget.jobId
      ) || null
    );
  }, [jdCatalog, viewTarget]);

  const getDisplayClient = (job: JobAssignmentRecord) => {
    if (job.clientName === 'Confidential Client') return 'Confidential Client';
    const matchedReq = requirements.find(
      (r) =>
        r.id === job.jobId ||
        r.code.toLowerCase() === (job.jobCode || '').toLowerCase()
    );
    if (matchedReq?.sendClientToRecruiter === false) return 'Confidential Client';
    return job.clientName;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Recruiter Dashboard · My Jobs"
        title="My Assigned Jobs"
        subtitle="View jobs assigned to you and launch sourcing searches."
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
                  <th className="px-4 py-2.5 font-semibold text-center">View</th>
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
                    <td className="px-4 py-3 text-slate-600">{getDisplayClient(job)}</td>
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
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setViewTarget(job)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold bg-white border border-slate-300 text-slate-700 rounded hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => launchSearchForJob(job.jobCode || job.jobId)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded"
                        >
                          <Search className="w-3 h-3" /> Search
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

      <Modal
        open={Boolean(viewTarget)}
        onClose={() => setViewTarget(null)}
        title={viewTarget ? `${viewTarget.jobCode} — ${viewTarget.jobTitle}` : ''}
        maxWidth="max-w-lg"
      >
        {viewTarget && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5 bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p><span className="font-semibold text-slate-500">Client:</span> {getDisplayClient(viewTarget)}</p>
              <p><span className="font-semibold text-slate-500">Assigned By:</span> {viewTarget.assignedBy}</p>
              <p><span className="font-semibold text-slate-500">Team Lead:</span> {viewTarget.teamLeadName}</p>
              <p><span className="font-semibold text-slate-500">Priority:</span> {viewTarget.priority}</p>
              <p><span className="font-semibold text-slate-500">Progress:</span> {viewTarget.actualSubmissions} / {viewTarget.targetSubmissions} subs</p>
              <p><span className="font-semibold text-slate-500">Target Date:</span> {viewTarget.targetDate}</p>
              {viewJd?.location && (
                <p><span className="font-semibold text-slate-500">Location:</span> {viewJd.location}</p>
              )}
              {viewJd?.workMode && (
                <p><span className="font-semibold text-slate-500">Work Mode:</span> {viewJd.workMode}</p>
              )}
              {viewJd?.employmentType && (
                <p><span className="font-semibold text-slate-500">Employment Type:</span> {viewJd.employmentType}</p>
              )}
              {(viewJd?.experience || viewJd?.experienceMin) && (
                <p>
                  <span className="font-semibold text-slate-500">Experience:</span>{' '}
                  {viewJd.experience || `${viewJd.experienceMin}+ years`}
                </p>
              )}
            </div>

            {viewJd && (viewJd.primarySkills.length > 0 || viewJd.secondarySkills.length > 0) && (
              <div className="space-y-1.5">
                <p className="font-semibold text-slate-700">Required Skills</p>
                <div className="flex flex-wrap gap-1.5">
                  {[...viewJd.primarySkills, ...viewJd.secondarySkills].map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
              <p className="font-semibold text-slate-700">Job Description &amp; Instructions</p>
              <p className="text-slate-600 leading-relaxed whitespace-pre-line">
                {viewJd?.description || viewTarget.instructions}
              </p>
            </div>

            {viewTarget.remarks && (
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg space-y-1">
                <p className="font-semibold text-indigo-800">Latest Remarks</p>
                <p className="text-indigo-700">{viewTarget.remarks}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetCode = viewTarget.jobCode || viewTarget.jobId;
                  setViewTarget(null);
                  launchSearchForJob(targetCode);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                <Search className="w-3.5 h-3.5" /> Search Candidates
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

