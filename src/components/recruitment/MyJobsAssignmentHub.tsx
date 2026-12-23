import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Download,
  History,
  Layers,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {JobRequirement} from '../../types/ats';
import {
  ROSTER_RECRUITERS,
  ROSTER_TEAM_LEADS,
} from '../../data/jobAssignmentDefaults';
import {EmptyState, exportCsv, Modal, PageHeader} from '../shared/UIPrimitives';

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

type ManagerTab =
  | 'all'
  | 'assigned'
  | 'unassigned'
  | 'assign-tl'
  | 'assign-rec'
  | 'reassign'
  | 'history'
  | 'progress';

type TeamLeadTab =
  | 'team-jobs'
  | 'assigned'
  | 'unassigned'
  | 'assign-rec'
  | 'reassign'
  | 'workload'
  | 'progress'
  | 'history';

export function MyJobsAssignmentHub({
  mode,
  onOpenLegacyList,
  initialTab,
  hideTabBar = false,
}: {
  mode: 'manager' | 'team-lead';
  onOpenLegacyList?: () => void;
  initialTab?: string;
  hideTabBar?: boolean;
}) {
  const {
    requirements,
    jobAssignments,
    jobAssignmentHistory,
    assignJobToTeamLead,
    assignJobToRecruiters,
    reassignJobAssignment,
    currentUser,
    recordReportExport,
  } = useAts();

  const isManager = mode === 'manager';

  const currentTeamLead = useMemo(() => {
    const matched = ROSTER_TEAM_LEADS.find(
      (tl) =>
        tl.name.toLowerCase() === (currentUser?.name || '').toLowerCase() ||
        tl.email.toLowerCase() === (currentUser?.email || '').toLowerCase()
    );
    return matched || ROSTER_TEAM_LEADS[0]; // Default demo TL = Rahul Sharma (TL001)
  }, [currentUser]);

  const [tab, setTab] = useState<string>(initialTab || (isManager ? 'all' : 'team-jobs'));

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [selectedJobId, setSelectedJobId] = useState<string>(requirements[0]?.id || '');
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  // Assignment form state
  const [formTlId, setFormTlId] = useState<string>(
    isManager ? ROSTER_TEAM_LEADS[0].id : currentTeamLead.id
  );
  const [formRecruiterIds, setFormRecruiterIds] = useState<string[]>([]);
  const [formPriority, setFormPriority] = useState<'High' | 'Medium' | 'Low'>('High');
  const [formTargetSubs, setFormTargetSubs] = useState<number>(4);
  const [formTargetDate, setFormTargetDate] = useState<string>('2027-01-10');
  const [formInstructions, setFormInstructions] = useState<string>('');

  // Reassign state
  const [reassignId, setReassignId] = useState<string>(jobAssignments[0]?.id || '');
  const [reassignTlId, setReassignTlId] = useState<string>(
    isManager ? ROSTER_TEAM_LEADS[0].id : currentTeamLead.id
  );
  const [reassignRecId, setReassignRecId] = useState<string>('');
  const [reassignReason, setReassignReason] = useState<string>('');

  // Workload calculator per recruiter
  const workloadByRecId = useMemo(() => {
    const map: Record<string, number> = {};
    jobAssignments.forEach((a) => {
      if (a.status !== 'Completed') {
        map[a.recruiterId] = (map[a.recruiterId] || 0) + 1;
      }
    });
    return map;
  }, [jobAssignments]);

  const visibleJobs = useMemo(() => {
    if (isManager) return requirements;
    return requirements.filter(
      (r) =>
        !r.assignedTeamLead ||
        r.assignedTeamLead.toLowerCase() === currentTeamLead.name.toLowerCase() ||
        jobAssignments.some(
          (a) => a.jobId === r.id && a.teamLeadId === currentTeamLead.id
        )
    );
  }, [requirements, isManager, currentTeamLead, jobAssignments]);

  const visibleAssignments = useMemo(() => {
    if (isManager) return jobAssignments;
    return jobAssignments.filter((a) => a.teamLeadId === currentTeamLead.id);
  }, [jobAssignments, isManager, currentTeamLead]);

  const assignedJobIds = useMemo(
    () => new Set(visibleAssignments.map((a) => a.jobId)),
    [visibleAssignments]
  );

  const assignedJobs = useMemo(
    () => visibleJobs.filter((j) => assignedJobIds.has(j.id)),
    [visibleJobs, assignedJobIds]
  );
  const unassignedJobs = useMemo(
    () => visibleJobs.filter((j) => !assignedJobIds.has(j.id)),
    [visibleJobs, assignedJobIds]
  );

  const availableRecruitersForTl = useMemo(() => {
    const tlId = isManager ? formTlId : currentTeamLead.id;
    return ROSTER_RECRUITERS.filter(
      (r) => r.status === 'Active' && r.teamLeadId === tlId
    );
  }, [isManager, formTlId, currentTeamLead]);

  const reassignRecruiters = useMemo(() => {
    const tlId = isManager ? reassignTlId : currentTeamLead.id;
    return ROSTER_RECRUITERS.filter(
      (r) => r.status === 'Active' && r.teamLeadId === tlId
    );
  }, [isManager, reassignTlId, currentTeamLead]);

  const selectedJob: JobRequirement | undefined =
    visibleJobs.find((j) => j.id === selectedJobId) || visibleJobs[0];

  const openAssignModal = (job: JobRequirement) => {
    setSelectedJobId(job.id);
    setFormTlId(isManager ? formTlId : currentTeamLead.id);
    setFormPriority(job.priority === 'Normal' ? 'Low' : job.priority);
    setFormTargetDate(job.expectedClosureDate || '2027-01-10');
    setFormRecruiterIds([]);
    setAssignModalOpen(true);
  };

  const toggleRecruiterSelection = (id: string) => {
    setFormRecruiterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmTeamLeadAssign = () => {
    if (!selectedJob) return;
    const ok = assignJobToTeamLead(
      selectedJob.id,
      formTlId,
      formPriority,
      formTargetDate,
      formInstructions
    );
    if (ok) {
      setFormInstructions('');
      setTab('all');
    }
  };

  const handleConfirmRecruiterAssign = () => {
    if (!selectedJob) return;
    const ok = assignJobToRecruiters({
      jobId: selectedJob.id,
      teamLeadId: isManager ? formTlId : currentTeamLead.id,
      recruiterIds: formRecruiterIds,
      priority: formPriority,
      targetSubmissions: formTargetSubs,
      targetDate: formTargetDate,
      instructions: formInstructions,
    });
    if (ok) {
      setAssignModalOpen(false);
      setFormRecruiterIds([]);
      setFormInstructions('');
    }
  };

  const handleReassign = () => {
    const target = visibleAssignments.find((a) => a.id === reassignId) || visibleAssignments[0];
    if (!target || !reassignRecId) return;
    const ok = reassignJobAssignment(
      target.id,
      isManager ? reassignTlId : currentTeamLead.id,
      reassignRecId,
      reassignReason
    );
    if (ok) setReassignReason('');
  };

  const exportProgressCsv = () => {
    exportCsv(
      'job-assignment-report.csv',
      visibleAssignments.map((a) => ({
        'Job ID': a.jobCode,
        'Client Name': a.clientName,
        'Job Title': a.jobTitle,
        'Recruitment Manager': a.recruitmentManager,
        'Team Lead': a.teamLeadName,
        Recruiter: `${a.recruiterName} (${a.recruiterCode})`,
        'Assignment Date': a.assignmentDate,
        'Target Submissions': a.targetSubmissions,
        'Actual Submissions': a.actualSubmissions,
        'Target Date': a.targetDate,
        Status: a.status,
      }))
    );
    recordReportExport('Job Assignment Progress Report', 'CSV');
  };

  const managerTabs: {id: ManagerTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
    {id: 'all', label: 'All Jobs', icon: Briefcase},
    {id: 'assigned', label: 'My Assigned Jobs', icon: UserCheck},
    {id: 'unassigned', label: 'Unassigned Jobs', icon: Layers},
    {id: 'assign-tl', label: 'Assign Job to Team Lead', icon: Users},
    {id: 'assign-rec', label: 'Assign Job to Recruiter', icon: UserPlus},
    {id: 'reassign', label: 'Reassign Job', icon: ArrowLeftRight},
    {id: 'history', label: 'Job Assignment History', icon: History},
    {id: 'progress', label: 'Job Progress Tracking', icon: BarChart3},
  ];

  const tlTabs: {id: TeamLeadTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
    {id: 'team-jobs', label: 'My Team Jobs', icon: Briefcase},
    {id: 'assigned', label: 'All Assigned Jobs', icon: UserCheck},
    {id: 'unassigned', label: 'Unassigned Team Jobs', icon: Layers},
    {id: 'assign-rec', label: 'Assign Job to Recruiter', icon: UserPlus},
    {id: 'reassign', label: 'Reassign Job', icon: ArrowLeftRight},
    {id: 'workload', label: 'Recruiter Workload', icon: ClipboardList},
    {id: 'progress', label: 'Job Progress Tracking', icon: BarChart3},
    {id: 'history', label: 'Job Assignment History', icon: History},
  ];

  const activeTabs = isManager ? managerTabs : tlTabs;

  const renderJobTable = (jobs: JobRequirement[], heading: string) => (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-900">
          {heading} ({jobs.length})
        </h3>
      </div>
      {jobs.length === 0 ? (
        <div className="p-6">
          <EmptyState title="No jobs in this view" description="All matching job requirements will appear here." />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Job ID</th>
                <th className="px-4 py-2.5 font-semibold">Job Title</th>
                <th className="px-4 py-2.5 font-semibold">Client</th>
                <th className="px-4 py-2.5 font-semibold">Team Lead</th>
                <th className="px-4 py-2.5 font-semibold">Assigned Recruiters</th>
                <th className="px-4 py-2.5 font-semibold">Priority</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobs.map((job) => {
                const jobRecs = jobAssignments.filter((a) => a.jobId === job.id);
                return (
                  <tr key={job.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-semibold text-indigo-700">{job.code}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{job.title}</td>
                    <td className="px-4 py-3 text-slate-600">{job.client}</td>
                    <td className="px-4 py-3 text-slate-700">{job.assignedTeamLead || 'Unassigned'}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {jobRecs.length > 0
                        ? jobRecs.map((a) => a.recruiterName).join(', ')
                        : 'Unassigned'}
                    </td>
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
                        {job.priority === 'Normal' ? 'Low' : job.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                          job.status === 'Open' ? 'emerald' : 'amber'
                        )}`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openAssignModal(job)}
                        className="px-3 py-1.5 text-[11px] font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                      >
                        Assign Job
                      </button>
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

  const renderAssignRecruiterForm = (inModal = false) => (
    <div className={inModal ? 'space-y-4' : 'bg-white border border-slate-200 rounded-xl p-5 max-w-3xl space-y-4'}>
      {!inModal && (
        <div>
          <h3 className="text-sm font-bold text-slate-900">Assign Job to Recruiter</h3>
          <p className="text-xs text-slate-500">
            Select a job, review recruiter workload, and assign one or multiple recruiters.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-3">
          <label className={labelCls}>Select Job Requirement</label>
          <select
            value={selectedJob?.id || ''}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className={inputCls}
          >
            {visibleJobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.code} — {j.title} ({j.client})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Job ID</label>
          <input readOnly value={selectedJob?.code || ''} className={`${inputCls} bg-slate-50`} />
        </div>
        <div>
          <label className={labelCls}>Job Title</label>
          <input readOnly value={selectedJob?.title || ''} className={`${inputCls} bg-slate-50`} />
        </div>
        <div>
          <label className={labelCls}>Client Name</label>
          <input readOnly value={selectedJob?.client || ''} className={`${inputCls} bg-slate-50`} />
        </div>
      </div>

      {isManager ? (
        <div>
          <label className={labelCls}>Select Recruitment Team Lead</label>
          <select
            value={formTlId}
            onChange={(e) => {
              setFormTlId(e.target.value);
              setFormRecruiterIds([]);
            }}
            className={inputCls}
          >
            {ROSTER_TEAM_LEADS.map((tl) => (
              <option key={tl.id} value={tl.id}>
                {tl.name} ({tl.code}) — {tl.teamName}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
          Authorized Team: <strong>{currentTeamLead.name} ({currentTeamLead.code})</strong> — {currentTeamLead.teamName}
        </div>
      )}

      <div>
        <label className={labelCls}>
          Select Recruiter(s) — Check active workload before assigning
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {availableRecruitersForTl.map((rec) => {
            const activeCount = workloadByRecId[rec.id] || 0;
            const full = activeCount >= rec.maxCapacity;
            const checked = formRecruiterIds.includes(rec.id);
            return (
              <label
                key={rec.id}
                className={`flex items-center justify-between gap-2 p-3 rounded-lg border cursor-pointer ${
                  checked
                    ? 'bg-indigo-50 border-indigo-400'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRecruiterSelection(rec.id)}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {rec.name} ({rec.code})
                    </p>
                    <p className="text-[10px] text-slate-500">{rec.focusArea}</p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${badgeCls(
                    full ? 'rose' : activeCount >= rec.maxCapacity - 1 ? 'amber' : 'emerald'
                  )}`}
                >
                  {activeCount} / {rec.maxCapacity} jobs
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className={labelCls}>Priority</label>
          <select
            value={formPriority}
            onChange={(e) => setFormPriority(e.target.value as 'High' | 'Medium' | 'Low')}
            className={inputCls}
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Target Submissions</label>
          <input
            type="number"
            min={1}
            max={50}
            value={formTargetSubs}
            onChange={(e) => setFormTargetSubs(Number(e.target.value) || 3)}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Target Completion Date</label>
          <input
            type="date"
            value={formTargetDate}
            onChange={(e) => setFormTargetDate(e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Instructions / Remarks</label>
        <textarea
          rows={2}
          value={formInstructions}
          onChange={(e) => setFormInstructions(e.target.value)}
          placeholder="Add sourcing notes, rate guidelines, or client expectations..."
          className={inputCls}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        {inModal && (
          <button
            type="button"
            onClick={() => setAssignModalOpen(false)}
            className="px-3 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={handleConfirmRecruiterAssign}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          <CheckCircle2 className="w-3.5 h-3.5" /> Confirm & Assign Job
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        meta={isManager ? 'Recruitment Manager · My Jobs' : `Team Lead (${currentTeamLead.name}) · My Jobs`}
        title="My Jobs & Recruiter Assignments"
        subtitle={
          isManager
            ? 'Assign jobs to Team Leads and recruiters across teams, monitor workload, and track submission targets.'
            : `Assign jobs to active recruiters inside ${currentTeamLead.teamName} and track delivery progress.`
        }
        action={
          onOpenLegacyList && (
            <button
              type="button"
              onClick={onOpenLegacyList}
              className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Open Full Requirements List / Add JD
            </button>
          )
        }
      />

      {!hideTabBar && (
        <div className="bg-white border border-slate-200 rounded-xl p-1.5 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {activeTabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {(tab === 'all' || tab === 'team-jobs') &&
        renderJobTable(visibleJobs, isManager ? 'All Jobs' : 'My Team Jobs')}
      {tab === 'assigned' &&
        renderJobTable(assignedJobs, isManager ? 'My Assigned Jobs' : 'All Assigned Jobs')}
      {tab === 'unassigned' &&
        renderJobTable(unassignedJobs, isManager ? 'Unassigned Jobs' : 'Unassigned Team Jobs')}

      {tab === 'assign-tl' && isManager && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 max-w-2xl space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Assign Job to Team Lead</h3>
          <div>
            <label className={labelCls}>Select Job</label>
            <select
              value={selectedJob?.id || ''}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className={inputCls}
            >
              {visibleJobs.map((j) => (
                <option key={j.id} value={j.id}>{j.code} — {j.title} ({j.client})</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Select Team Lead</label>
            <select value={formTlId} onChange={(e) => setFormTlId(e.target.value)} className={inputCls}>
              {ROSTER_TEAM_LEADS.map((tl) => (
                <option key={tl.id} value={tl.id}>{tl.name} ({tl.code}) — {tl.teamName}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Priority</label>
              <select value={formPriority} onChange={(e) => setFormPriority(e.target.value as 'High' | 'Medium' | 'Low')} className={inputCls}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Target Date</label>
              <input type="date" value={formTargetDate} onChange={(e) => setFormTargetDate(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Manager Instructions</label>
            <textarea rows={2} value={formInstructions} onChange={(e) => setFormInstructions(e.target.value)} className={inputCls} />
          </div>
          <button
            type="button"
            onClick={handleConfirmTeamLeadAssign}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Confirm Team Lead Assignment
          </button>
        </div>
      )}

      {tab === 'assign-rec' && renderAssignRecruiterForm(false)}

      {tab === 'reassign' && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 max-w-2xl space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            {isManager ? 'Reassign Job (Across Teams or Recruiters)' : 'Reassign Job (Within Your Team)'}
          </h3>
          {visibleAssignments.length === 0 ? (
            <EmptyState title="No assigned jobs to reassign" description="Assign a job to a recruiter first." />
          ) : (
            <>
              <div>
                <label className={labelCls}>Select Existing Assignment</label>
                <select value={reassignId} onChange={(e) => setReassignId(e.target.value)} className={inputCls}>
                  {visibleAssignments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.jobCode} — {a.jobTitle} (Currently: {a.recruiterName} · TL: {a.teamLeadName})
                    </option>
                  ))}
                </select>
              </div>
              {isManager && (
                <div>
                  <label className={labelCls}>New Team Lead</label>
                  <select
                    value={reassignTlId}
                    onChange={(e) => {
                      setReassignTlId(e.target.value);
                      setReassignRecId('');
                    }}
                    className={inputCls}
                  >
                    {ROSTER_TEAM_LEADS.map((tl) => (
                      <option key={tl.id} value={tl.id}>{tl.name} ({tl.code})</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className={labelCls}>New Recruiter</label>
                <select value={reassignRecId} onChange={(e) => setReassignRecId(e.target.value)} className={inputCls}>
                  <option value="">Select Recruiter</option>
                  {reassignRecruiters.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.code}) — {workloadByRecId[r.id] || 0}/{r.maxCapacity} active
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Reason for Reassignment</label>
                <input value={reassignReason} onChange={(e) => setReassignReason(e.target.value)} placeholder="e.g., Balancing sourcing workload" className={inputCls} />
              </div>
              <button
                type="button"
                onClick={handleReassign}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Confirm Reassignment
              </button>
            </>
          )}
        </div>
      )}

      {tab === 'workload' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ROSTER_RECRUITERS.filter((r) => isManager || r.teamLeadId === currentTeamLead.id).map((rec) => {
            const count = workloadByRecId[rec.id] || 0;
            const pct = Math.min(100, Math.round((count / rec.maxCapacity) * 100));
            return (
              <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{rec.name}</p>
                    <p className="text-[11px] text-slate-500">{rec.code} · {rec.focusArea}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(pct >= 100 ? 'rose' : pct >= 70 ? 'amber' : 'emerald')}`}>
                    {pct >= 100 ? 'Full' : 'Available'}
                  </span>
                </div>
                <div className="text-xs font-semibold text-slate-700 tabular-nums">
                  {count} / {rec.maxCapacity} Active Jobs
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${pct >= 100 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{width: `${pct}%`}}
                  />
                </div>
                <p className="text-[10px] text-slate-400">Team Lead: {rec.teamLeadName}</p>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'progress' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Job Progress & Manager Report ({visibleAssignments.length})</h3>
            <button
              type="button"
              onClick={exportProgressCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Job ID</th>
                  <th className="px-3 py-2.5 font-semibold">Client Name</th>
                  <th className="px-3 py-2.5 font-semibold">Job Title</th>
                  <th className="px-3 py-2.5 font-semibold">Manager</th>
                  <th className="px-3 py-2.5 font-semibold">Team Lead</th>
                  <th className="px-3 py-2.5 font-semibold">Recruiter</th>
                  <th className="px-3 py-2.5 font-semibold">Assigned</th>
                  <th className="px-3 py-2.5 font-semibold">Target</th>
                  <th className="px-3 py-2.5 font-semibold">Actual</th>
                  <th className="px-3 py-2.5 font-semibold">Deadline</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-3 py-2.5 font-semibold">Performance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleAssignments.map((a) => {
                  const pct = a.targetSubmissions > 0 ? Math.min(100, Math.round((a.actualSubmissions / a.targetSubmissions) * 100)) : 0;
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-2.5 font-mono font-semibold text-indigo-700">{a.jobCode}</td>
                      <td className="px-3 py-2.5 text-slate-600">{a.clientName}</td>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">{a.jobTitle}</td>
                      <td className="px-3 py-2.5 text-slate-600">{a.recruitmentManager}</td>
                      <td className="px-3 py-2.5 text-slate-600">{a.teamLeadName}</td>
                      <td className="px-3 py-2.5 text-slate-800 whitespace-nowrap">{a.recruiterName} ({a.recruiterCode})</td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{a.assignmentDate}</td>
                      <td className="px-3 py-2.5 tabular-nums font-semibold">{a.targetSubmissions}</td>
                      <td className="px-3 py-2.5 tabular-nums font-semibold text-emerald-700">{a.actualSubmissions}</td>
                      <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{a.targetDate}</td>
                      <td className="px-3 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(a.status === 'Completed' ? 'emerald' : a.status === 'On Hold' ? 'amber' : 'indigo')}`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 min-w-[110px]">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div className="h-full bg-indigo-600 rounded-full" style={{width: `${pct}%`}} />
                          </div>
                          <span className="text-[10px] font-semibold text-slate-600">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">Job Assignment History ({jobAssignmentHistory.length})</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Job</th>
                  <th className="px-4 py-2.5 font-semibold">Action</th>
                  <th className="px-4 py-2.5 font-semibold">Previous</th>
                  <th className="px-4 py-2.5 font-semibold">New</th>
                  <th className="px-4 py-2.5 font-semibold">Team Lead</th>
                  <th className="px-4 py-2.5 font-semibold">Assigned By</th>
                  <th className="px-4 py-2.5 font-semibold">Date & Time</th>
                  <th className="px-4 py-2.5 font-semibold">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobAssignmentHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{h.jobCode} · {h.jobTitle}</td>
                    <td className="px-4 py-2.5 text-indigo-700 font-semibold">{h.action}</td>
                    <td className="px-4 py-2.5 text-slate-500">{h.previousRecruiter}</td>
                    <td className="px-4 py-2.5 text-slate-800">{h.newRecruiter}</td>
                    <td className="px-4 py-2.5 text-slate-600">{h.teamLeadName}</td>
                    <td className="px-4 py-2.5 text-slate-600">{h.assignedBy}</td>
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">{h.timestamp}</td>
                    <td className="px-4 py-2.5 text-slate-600">{h.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={`Assign Job — ${selectedJob?.code || ''}`}
        subtitle="Select Team Lead and one or more active recruiters to assign this requirement."
        maxWidth="max-w-2xl"
      >
        {renderAssignRecruiterForm(true)}
      </Modal>
    </div>
  );
}
