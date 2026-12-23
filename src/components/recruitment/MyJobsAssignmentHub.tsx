import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Download,
  History,
  Layers,
  Search,
  Trash2,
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
    clients,
    jobAssignments,
    jobAssignmentHistory,
    assignJobToTeamLead,
    assignJobToRecruiters,
    reassignJobAssignment,
    removeJobAssignment,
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
    return matched || ROSTER_TEAM_LEADS[0]; // Default demo TL = Amit Verma (TL004)
  }, [currentUser]);

  const [tab, setTab] = useState<string>(initialTab || (isManager ? 'all' : 'team-jobs'));

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [selectedJobId, setSelectedJobId] = useState<string>(requirements[0]?.id || '');
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Assignment form state
  const [formTlId, setFormTlId] = useState<string>(
    isManager ? ROSTER_TEAM_LEADS[0].id : currentTeamLead.id
  );
  const [formClientName, setFormClientName] = useState<string>('');
  const [formStatus, setFormStatus] = useState<'Active' | 'On Hold' | 'Closed'>('Active');
  const [recruiterSearch, setRecruiterSearch] = useState<string>('');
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

  useEffect(() => {
    if (selectedJob) {
      setFormClientName(selectedJob.client || '');
    }
  }, [selectedJob?.id, selectedJob?.client]);

  const selectedTl = useMemo(() => {
    const tlId = isManager ? formTlId : currentTeamLead.id;
    return ROSTER_TEAM_LEADS.find((tl) => tl.id === tlId) || ROSTER_TEAM_LEADS[0];
  }, [isManager, formTlId, currentTeamLead]);

  const clientOptions = useMemo(() => {
    const names = new Set<string>();
    if (selectedJob?.client) names.add(selectedJob.client);
    clients.forEach((c) => {
      if (c.companyName) names.add(c.companyName);
    });
    return Array.from(names);
  }, [clients, selectedJob?.client]);

  const existingAssignmentsForJob = useMemo(() => {
    if (!selectedJob) return [];
    return jobAssignments.filter((a) => a.jobId === selectedJob.id);
  }, [jobAssignments, selectedJob]);

  const assignedAssignmentByRecId = useMemo(() => {
    const map = new Map<string, (typeof jobAssignments)[number]>();
    existingAssignmentsForJob.forEach((a) => map.set(a.recruiterId, a));
    return map;
  }, [existingAssignmentsForJob]);

  const filteredRecruitersForTl = useMemo(() => {
    const q = recruiterSearch.trim().toLowerCase();
    if (!q) return availableRecruitersForTl;
    return availableRecruitersForTl.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        (r.designation || '').toLowerCase().includes(q) ||
        r.focusArea.toLowerCase().includes(q)
    );
  }, [availableRecruitersForTl, recruiterSearch]);

  const openAssignModal = (job: JobRequirement) => {
    setSelectedJobId(job.id);
    setFormTlId(isManager ? formTlId : currentTeamLead.id);
    setFormClientName(job.client || '');
    setFormStatus(
      job.status === 'Closed' ? 'Closed' : job.status === 'On Hold' ? 'On Hold' : 'Active'
    );
    setFormPriority(job.priority === 'Normal' ? 'Low' : job.priority);
    setFormTargetDate(job.expectedClosureDate || '2027-01-10');
    setFormRecruiterIds([]);
    setRecruiterSearch('');
    setAssignModalOpen(true);
  };

  const toggleRecruiterSelection = (id: string) => {
    if (assignedAssignmentByRecId.has(id)) return;
    setFormRecruiterIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectAllRecruiters = () => {
    const unassignedIds = filteredRecruitersForTl
      .filter((r) => !assignedAssignmentByRecId.has(r.id))
      .map((r) => r.id);
    setFormRecruiterIds((prev) => Array.from(new Set([...prev, ...unassignedIds])));
  };

  const handleDeselectAllRecruiters = () => {
    setFormRecruiterIds([]);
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

  const handleAssignToTeamLeadInForm = () => {
    if (!selectedJob) return;
    assignJobToTeamLead(
      selectedJob.id,
      isManager ? formTlId : currentTeamLead.id,
      formPriority,
      formTargetDate,
      formInstructions
    );
  };

  const handleAssignSelectedRecruiters = (closeModalAfter: boolean) => {
    if (!selectedJob) return;
    const ok = assignJobToRecruiters({
      jobId: selectedJob.id,
      teamLeadId: isManager ? formTlId : currentTeamLead.id,
      recruiterIds: formRecruiterIds,
      priority: formPriority,
      targetSubmissions: formTargetSubs,
      targetDate: formTargetDate,
      instructions: formInstructions,
      clientName: formClientName,
    });
    if (ok) {
      setFormRecruiterIds([]);
      setFormInstructions('');
      if (closeModalAfter) setAssignModalOpen(false);
    }
  };

  const handleConfirmAndSubmit = () => {
    if (!selectedJob) return;
    if (formRecruiterIds.length > 0) {
      handleAssignSelectedRecruiters(true);
      return;
    }
    if (isManager) {
      const ok = assignJobToTeamLead(
        selectedJob.id,
        formTlId,
        formPriority,
        formTargetDate,
        formInstructions
      );
      if (ok) {
        setFormInstructions('');
        setAssignModalOpen(false);
      }
      return;
    }
    handleAssignSelectedRecruiters(true);
  };

  const handleRemoveAssignment = (assignmentId: string) => {
    removeJobAssignment(assignmentId, 'Removed via Assign Job workflow.');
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

  const renderAssignRecruiterForm = (inModal = false) => {
    const assignableCount = filteredRecruitersForTl.filter(
      (r) => !assignedAssignmentByRecId.has(r.id)
    ).length;
    const assignerLabel = currentUser?.name
      ? `${currentUser.name}`
      : 'Admin / Recruitment Manager';

    return (
      <div
        className={
          inModal
            ? 'space-y-5'
            : 'bg-white border border-slate-200 rounded-xl p-5 max-w-4xl space-y-5'
        }
      >
        {!inModal && (
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Assign Job — {selectedJob?.code || 'JOB-0001'}
            </h3>
            <p className="text-xs text-slate-500">
              Assign this requirement to a Recruitment Team Lead and multiple recruiters with full assignment history.
            </p>
          </div>
        )}

        {/* 1. Job Assignment Details */}
        <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-800">1. Job Assignment Details</h4>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(formStatus === 'Active' ? 'emerald' : formStatus === 'On Hold' ? 'amber' : 'slate')}`}>
              {formStatus}
            </span>
          </div>

          {!inModal && (
            <div>
              <label className={labelCls}>Select Job Requirement</label>
              <select
                value={selectedJob?.id || ''}
                onChange={(e) => {
                  setSelectedJobId(e.target.value);
                  setFormRecruiterIds([]);
                }}
                className={inputCls}
              >
                {visibleJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.code} — {j.title} ({j.client})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Job ID</label>
              <input
                readOnly
                value={selectedJob?.code || ''}
                className={`${inputCls} bg-white font-mono font-semibold text-indigo-700`}
              />
            </div>
            <div>
              <label className={labelCls}>Job Title</label>
              <input
                readOnly
                value={selectedJob?.title || ''}
                className={`${inputCls} bg-white font-medium text-slate-900`}
              />
            </div>
            <div>
              <label className={labelCls}>Client</label>
              <select
                value={formClientName}
                onChange={(e) => setFormClientName(e.target.value)}
                className={inputCls}
              >
                {clientOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Assigned By</label>
              <input
                readOnly
                value={assignerLabel}
                className={`${inputCls} bg-white text-slate-700`}
              />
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
              <label className={labelCls}>Assignment Date</label>
              <input
                readOnly
                value={todayIso}
                className={`${inputCls} bg-white tabular-nums text-slate-700`}
              />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as 'Active' | 'On Hold' | 'Closed')}
                className={inputCls}
              >
                <option value="Active">Active</option>
                <option value="On Hold">On Hold</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
          </div>
        </div>

        {/* 2. Select Team Lead Recruiter */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-slate-800">2. Select Team Lead Recruiter</h4>
          {isManager ? (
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
          ) : (
            <div className="p-3 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-800">
              Team Lead: <strong>{currentTeamLead.name} ({currentTeamLead.code})</strong> — {currentTeamLead.teamName}
            </div>
          )}
        </div>

        {/* 3. Assign Recruiters */}
        <div className="space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-slate-800">3. Assign Recruiters</h4>
              <p className="text-[11px] text-slate-500">
                {formRecruiterIds.length} newly selected · {existingAssignmentsForJob.length} already assigned to {selectedJob?.code || 'this job'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSelectAllRecruiters}
                disabled={assignableCount === 0}
                className="px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50"
              >
                Select All Recruiters
              </button>
              <button
                type="button"
                onClick={handleDeselectAllRecruiters}
                disabled={formRecruiterIds.length === 0}
                className="px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 disabled:opacity-50"
              >
                Deselect All
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={recruiterSearch}
              onChange={(e) => setRecruiterSearch(e.target.value)}
              placeholder="Search recruiters by name, designation, or specialty..."
              className={`${inputCls} pl-8`}
            />
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-3 py-2 font-semibold w-12 text-center">Select</th>
                    <th className="px-3 py-2 font-semibold">Recruiter Name</th>
                    <th className="px-3 py-2 font-semibold">Designation</th>
                    <th className="px-3 py-2 font-semibold">Workload</th>
                    <th className="px-3 py-2 font-semibold text-right">Status / Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredRecruitersForTl.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                        No active recruiters match your search for this Team Lead.
                      </td>
                    </tr>
                  ) : (
                    filteredRecruitersForTl.map((rec) => {
                      const activeCount = workloadByRecId[rec.id] || 0;
                      const full = activeCount >= rec.maxCapacity;
                      const existing = assignedAssignmentByRecId.get(rec.id);
                      const checked = Boolean(existing) || formRecruiterIds.includes(rec.id);
                      return (
                        <tr
                          key={rec.id}
                          onClick={() => !existing && toggleRecruiterSelection(rec.id)}
                          className={`${
                            existing
                              ? 'bg-emerald-50/40'
                              : checked
                              ? 'bg-indigo-50/60 cursor-pointer'
                              : 'hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          <td
                            className="px-3 py-2.5 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={Boolean(existing)}
                              onChange={() => toggleRecruiterSelection(rec.id)}
                              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 disabled:opacity-60"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold text-slate-900">
                              {rec.name}{' '}
                              <span className="font-mono text-[10px] font-normal text-slate-500">
                                ({rec.code})
                              </span>
                            </p>
                            <p className="text-[10px] text-slate-500">{rec.focusArea}</p>
                          </td>
                          <td className="px-3 py-2.5 text-slate-700">
                            {rec.designation || 'Technical Recruiter'}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap ${badgeCls(
                                full ? 'rose' : activeCount >= rec.maxCapacity - 1 ? 'amber' : 'emerald'
                              )}`}
                            >
                              {activeCount} / {rec.maxCapacity} jobs
                            </span>
                          </td>
                          <td
                            className="px-3 py-2.5 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {existing ? (
                              <div className="inline-flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls('emerald')}`}
                                >
                                  Already Assigned
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveAssignment(existing.id)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-md hover:bg-rose-100"
                                >
                                  <Trash2 className="w-3 h-3" /> Remove
                                </button>
                              </div>
                            ) : checked ? (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls('indigo')}`}
                              >
                                Selected
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">Available</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Target & Instructions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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

        {/* 5. Assignment Workflow */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
          <h4 className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
            Assignment Workflow
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-stretch">
            {[
              {
                title: 'Admin / Manager',
                desc: `Creates & assigns ${selectedJob?.code || 'JOB-0001'}`,
              },
              {
                title: `Team Lead – ${selectedTl.name}`,
                desc: 'Manages recruiter allocation',
              },
              {
                title: 'Selected Recruiters',
                desc: 'Receive job in My Jobs',
              },
              {
                title: 'Sourcing & Submission',
                desc: 'Submit matched candidates',
              },
            ].map((step, idx, arr) => (
              <div key={step.title} className="relative flex items-center gap-2">
                <div className="flex-1 h-full bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                  <p className="text-[11px] font-bold text-slate-900 leading-tight">{step.title}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{step.desc}</p>
                </div>
                {idx < arr.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* 4. Assignment Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
          <div className="flex items-center gap-2">
            {isManager && (
              <button
                type="button"
                onClick={handleAssignToTeamLeadInForm}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-indigo-300 text-indigo-700 rounded-lg hover:bg-indigo-50"
              >
                <Users className="w-3.5 h-3.5" /> Assign to Team Lead
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {inModal && (
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="px-3 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={() => handleAssignSelectedRecruiters(false)}
              disabled={formRecruiterIds.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <UserPlus className="w-3.5 h-3.5" /> Assign to Selected Recruiters
            </button>
            <button
              type="button"
              onClick={handleConfirmAndSubmit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Confirm & Submit
            </button>
          </div>
        </div>
      </div>
    );
  };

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
                  <th className="px-3 py-2.5 font-semibold text-right">Actions</th>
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
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRemoveAssignment(a.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-md hover:bg-rose-100"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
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
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls(
                          h.action === 'Removed'
                            ? 'rose'
                            : h.action === 'Reassigned'
                            ? 'amber'
                            : 'indigo'
                        )}`}
                      >
                        {h.action}
                      </span>
                    </td>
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
        maxWidth="max-w-4xl"
      >
        {renderAssignRecruiterForm(true)}
      </Modal>
    </div>
  );
}
