import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  Download,
  Edit2,
  Eye,
  GitBranch,
  History,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {
  JobLifecycleStatus,
  JobManagementState,
  JobMgmtTabId,
  ManagedJobRecord,
} from '../../types/jobManagement';
import {
  INITIAL_JOB_MANAGEMENT_STATE,
  JOB_API_ENDPOINTS,
  JOB_DB_SCHEMA_TABLES,
  JOB_NOTIFICATION_MATRIX,
  JOB_STATUS_DEFINITIONS,
  JOBS_TABLE_CORE_FIELDS,
  SALES_EXECUTIVES,
} from '../../data/jobManagementDefaults';
import {exportCsv, Modal, PageHeader} from '../shared/UIPrimitives';
import {AddJobEntryModal} from './jobs/AddJobEntryModal';
import {
  AssignRecruiterModal,
  ChangeStatusModal,
  JobBadge,
  RejectJobModal,
  ViewJobDetailsModal,
} from './jobs/JobModals';

const STORAGE_KEY = 'careerbridge_job_mgmt_v1';

const TABS: {
  id: JobMgmtTabId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'all-jobs', label: 'All Jobs', icon: Briefcase},
  {id: 'sales-tracking', label: 'Sales-Wise Tracking', icon: Users},
  {id: 'approvals', label: 'Approvals', icon: CheckCircle2},
  {id: 'assignments', label: 'Recruiter Assignments', icon: UserPlus},
  {id: 'statuses', label: 'Status Management', icon: GitBranch},
  {id: 'performance', label: 'Sales Performance', icon: BarChart3},
  {id: 'notifications', label: 'Notifications', icon: Bell},
  {id: 'schema-api', label: 'Schema & API', icon: Code2},
];

function nowTs(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 8)}`;
}

function loadState(): JobManagementState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.jobs)) {
        return {...INITIAL_JOB_MANAGEMENT_STATE, ...parsed};
      }
    }
  } catch {
    // Use initial defaults
  }
  return INITIAL_JOB_MANAGEMENT_STATE;
}

export function JobManagementHub({
  initialTab = 'overview',
  hideTabBar = false,
}: {
  initialTab?: JobMgmtTabId;
  hideTabBar?: boolean;
} = {}) {
  const {currentUser, addRequirement, notify} = useAts();
  const isRecruiter =
    currentUser?.id === 'recruiter' ||
    currentUser?.role?.trim().toLowerCase() === 'recruiter';
  const [state, setState] = useState<JobManagementState>(loadState);
  const [activeTab, setActiveTab] = useState<JobMgmtTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<ManagedJobRecord | null>(null);
  const [viewJob, setViewJob] = useState<ManagedJobRecord | null>(null);
  const [assignJob, setAssignJob] = useState<ManagedJobRecord | null>(null);
  const [rejectJob, setRejectJob] = useState<ManagedJobRecord | null>(null);
  const [statusJob, setStatusJob] = useState<ManagedJobRecord | null>(null);
  const [salesDetailId, setSalesDetailId] = useState<string | null>(null);

  // Filters (All Jobs)
  const [search, setSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('All');
  const [assignFilter, setAssignFilter] = useState('All');

  // Filters (Sales-Wise Tracking)
  const [sExecFilter, setSExecFilter] = useState('All');
  const [sTlFilter, setSTlFilter] = useState('All');
  const [sClientFilter, setSClientFilter] = useState('');
  const [sStatusFilter, setSStatusFilter] = useState('All');
  const [sTypeFilter, setSTypeFilter] = useState('All');
  const [sFromDate, setSFromDate] = useState('');
  const [sToDate, setSToDate] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues
    }
  }, [state]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const monthPrefix = todayStr.slice(0, 7);

  const nextJobCode = useMemo(() => {
    const nums = state.jobs.map((j) => Number(j.jobCode.replace(/\D/g, '')) || 0);
    const max = nums.length ? Math.max(...nums) : 0;
    return `CBJ-${String(max + 1).padStart(3, '0')}`;
  }, [state.jobs]);

  /* ---------------- 10 KPI Dashboard Counts ---------------- */
  const kpis = useMemo(() => {
    const jobs = state.jobs;
    const total = jobs.length;
    const todayCount = jobs.filter((j) => j.createdDate === todayStr).length;
    const weekCount = jobs.filter((j) => new Date(j.createdDate).getTime() >= weekAgoMs).length;
    const monthCount = jobs.filter((j) => j.createdDate.startsWith(monthPrefix)).length;
    const active = jobs.filter(
      (j) => j.jobStatus === 'Active' || j.jobStatus === 'Assigned' || j.jobStatus === 'In Progress'
    ).length;
    const pending = jobs.filter(
      (j) => j.approvalStatus === 'Pending Approval' || j.jobStatus === 'Pending Approval'
    ).length;
    const rejected = jobs.filter((j) => j.jobStatus === 'Rejected').length;
    const closed = jobs.filter((j) => j.jobStatus === 'Closed').length;
    const assigned = jobs.filter((j) => j.assignedRecruiters.length > 0).length;
    const unassigned = jobs.filter((j) => j.assignedRecruiters.length === 0).length;
    return [
      {label: 'Total Jobs Added by Sales Team', value: total, sub: 'All requisitions logged', icon: Briefcase, tone: 'bg-blue-50 text-blue-600'},
      {label: 'Jobs Added Today', value: todayCount, sub: todayStr, icon: Clock, tone: 'bg-sky-50 text-sky-600'},
      {label: 'Jobs Added This Week', value: weekCount, sub: 'Last 7 rolling days', icon: RefreshCw, tone: 'bg-indigo-50 text-indigo-600'},
      {label: 'Jobs Added This Month', value: monthCount, sub: monthPrefix, icon: BarChart3, tone: 'bg-violet-50 text-violet-600'},
      {label: 'Active Jobs', value: active, sub: 'Active / Assigned / Sourcing', icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600'},
      {label: 'Pending Approval Jobs', value: pending, sub: 'Awaiting manager signoff', icon: Clock, tone: 'bg-amber-50 text-amber-600'},
      {label: 'Rejected Jobs', value: rejected, sub: 'Returned with remarks', icon: XCircle, tone: 'bg-rose-50 text-rose-600'},
      {label: 'Closed Jobs', value: closed, sub: 'Closed by client', icon: Briefcase, tone: 'bg-slate-100 text-slate-600'},
      {label: 'Jobs Assigned to Recruiters', value: assigned, sub: 'Active ownership set', icon: UserCheck, tone: 'bg-teal-50 text-teal-600'},
      {label: 'Jobs Without Recruiter Assignment', value: unassigned, sub: 'Needs recruiter assignment', icon: UserPlus, tone: 'bg-orange-50 text-orange-600'},
    ];
  }, [state.jobs, todayStr, weekAgoMs, monthPrefix]);

  /* ---------------- Sales-Wise Tracking Filtered ---------------- */
  const salesTrackingRows = useMemo(() => {
    const filteredForSales = state.jobs.filter((j) => {
      if (sExecFilter !== 'All' && j.salesUserId !== sExecFilter) return false;
      if (sTlFilter !== 'All' && j.salesTeamLeader !== sTlFilter) return false;
      if (sClientFilter && !j.clientName.toLowerCase().includes(sClientFilter.toLowerCase())) return false;
      if (sStatusFilter !== 'All' && j.jobStatus !== sStatusFilter) return false;
      if (sTypeFilter !== 'All' && j.employmentType !== sTypeFilter) return false;
      if (sFromDate && j.createdDate < sFromDate) return false;
      if (sToDate && j.createdDate > sToDate) return false;
      return true;
    });

    return SALES_EXECUTIVES.filter((ex) => sExecFilter === 'All' || ex.salesUserId === sExecFilter)
      .filter((ex) => sTlFilter === 'All' || ex.teamLeader === sTlFilter)
      .map((ex) => {
        const execJobs = filteredForSales.filter((j) => j.salesUserId === ex.salesUserId);
        const submitted = execJobs.filter((j) => j.jobStatus !== 'Draft');
        const approved = execJobs.filter((j) =>
          ['Approved', 'Active', 'Assigned', 'In Progress', 'On Hold', 'Filled', 'Closed'].includes(
            j.jobStatus
          ) || j.approvalStatus === 'Approved' || j.approvalStatus === 'Active'
        );
        const active = execJobs.filter((j) =>
          ['Active', 'Assigned', 'In Progress'].includes(j.jobStatus)
        );
        const pending = execJobs.filter((j) => j.jobStatus === 'Pending Approval');
        const closed = execJobs.filter((j) => j.jobStatus === 'Closed');
        const rejected = execJobs.filter((j) => j.jobStatus === 'Rejected');
        const filled = execJobs.filter((j) => j.jobStatus === 'Filled');
        const avgHoursList = execJobs
          .map((j) => j.approvalHours)
          .filter((x): x is number => typeof x === 'number');
        const avgApprovalHours = avgHoursList.length
          ? avgHoursList.reduce((a, b) => a + b, 0) / avgHoursList.length
          : 0;
        const approvalRate = submitted.length
          ? Math.round((approved.length / submitted.length) * 100)
          : 0;
        const fillRate = approved.length
          ? Math.round((filled.length / approved.length) * 100)
          : 0;
        const lastDate = execJobs
          .map((j) => j.createdDate)
          .sort()
          .pop() || '—';

        return {
          ...ex,
          jobs: execJobs,
          totalJobs: execJobs.length,
          submittedCount: submitted.length,
          approvedCount: approved.length,
          activeCount: active.length,
          pendingCount: pending.length,
          closedCount: closed.length,
          rejectedCount: rejected.length,
          filledCount: filled.length,
          avgApprovalHours,
          approvalRate,
          fillRate,
          lastJobAdded: lastDate,
        };
      });
  }, [state.jobs, sExecFilter, sTlFilter, sClientFilter, sStatusFilter, sTypeFilter, sFromDate, sToDate]);

  const allJobsFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.jobs.filter((j) => {
      if (jobStatusFilter !== 'All' && j.jobStatus !== jobStatusFilter) return false;
      if (assignFilter === 'Assigned' && j.assignedRecruiters.length === 0) return false;
      if (assignFilter === 'Unassigned' && j.assignedRecruiters.length > 0) return false;
      if (!q) return true;
      return [
        j.jobCode,
        j.jobTitle,
        j.clientName,
        j.salesExecutiveName,
        j.assignedRecruiters.join(' '),
        j.jobLocation,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [state.jobs, search, jobStatusFilter, assignFilter]);

  /* ---------------- Notifications Helper ---------------- */
  const pushJobNotif = (
    prev: JobManagementState,
    event: string,
    recipient: string,
    jobCode: string,
    message: string
  ) => [
    {
      id: `jn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      event,
      recipient,
      jobCode,
      message,
      timestamp: nowTs(),
      read: false,
    },
    ...prev.notifications.slice(0, 39),
  ];

  /* ---------------- Actions ---------------- */
  const handleSaveJob = (
    jobData: Omit<ManagedJobRecord, 'id' | 'createdAt' | 'createdDate' | 'updatedAt' | 'activityLogs'>,
    mode: 'draft' | 'submit',
    existingId?: string
  ) => {
    const ts = nowTs();
    const dateStr = ts.slice(0, 10);

    if (existingId) {
      setState((prev) => ({
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === existingId
            ? {
                ...j,
                ...jobData,
                // Preserve immutable salesUserId
                salesUserId: j.salesUserId,
                salesExecutiveName: j.salesExecutiveName,
                updatedAt: ts,
                activityLogs: [
                  {
                    id: `act-${Date.now()}`,
                    action: mode === 'submit' ? 'Resubmitted for Approval' : 'Updated',
                    by: currentUser?.name || 'Admin',
                    role: currentUser?.role || 'Admin',
                    details:
                      mode === 'submit'
                        ? 'Submitted revised requirement for manager review.'
                        : 'Updated job requirement details.',
                    previousStatus: j.jobStatus,
                    newStatus: jobData.jobStatus,
                    timestamp: ts,
                  },
                  ...j.activityLogs,
                ],
              }
            : j
        ),
        notifications:
          mode === 'submit'
            ? pushJobNotif(
                prev,
                'Job Submitted',
                'Admin',
                jobData.jobCode,
                `${jobData.jobCode} (${jobData.jobTitle}) submitted for approval.`
              )
            : prev.notifications,
      }));
      notify(`Job ${jobData.jobCode} ${mode === 'submit' ? 'submitted for approval' : 'updated'}`, 'success');
      return;
    }

    const newJob: ManagedJobRecord = {
      ...jobData,
      id: `job-${Date.now()}`,
      createdAt: ts,
      createdDate: dateStr,
      updatedAt: ts,
      activityLogs: [
        {
          id: `act-${Date.now()}`,
          action: mode === 'submit' ? 'Created & Submitted' : 'Saved as Draft',
          by: jobData.salesExecutiveName,
          role: 'Sales Executive',
          details:
            mode === 'submit'
              ? `Submitted ${jobData.jobCode} for Sales Manager / Admin approval.`
              : `Saved ${jobData.jobCode} as draft.`,
          newStatus: mode === 'submit' ? 'Pending Approval' : 'Draft',
          timestamp: ts,
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      jobs: [newJob, ...prev.jobs],
      notifications:
        mode === 'submit'
          ? pushJobNotif(
              prev,
              'Job Submitted',
              'Admin',
              newJob.jobCode,
              `${newJob.salesExecutiveName} submitted ${newJob.jobTitle} (${newJob.clientName}) for approval.`
            )
          : pushJobNotif(
              prev,
              'New Job Added',
              'Sales Manager',
              newJob.jobCode,
              `${newJob.salesExecutiveName} created draft ${newJob.jobTitle} (${newJob.clientName}).`
            ),
    }));

    // Also keep existing ATS requirements list synced when submitted
    if (mode === 'submit') {
      addRequirement({
        id: newJob.id,
        code: newJob.jobCode,
        title: newJob.jobTitle,
        client: newJob.clientName,
        department: newJob.jobCategory,
        location: newJob.jobLocation,
        workMode: newJob.workMode,
        employmentType:
          newJob.employmentType === 'Contract-to-Hire' ? 'Contract (W2)' : newJob.employmentType,
        billRate: newJob.clientBillRate || '$80/hr',
        payRate: `$${Math.round(newJob.salaryMin / 2080)}/hr`,
        experience: `${newJob.experienceMin}-${newJob.experienceMax} years`,
        openings: newJob.openings,
        priority: newJob.priority === 'Low' ? 'Normal' : newJob.priority,
        status: 'Pending Approval',
        visaAllowed: [newJob.visaRequirements],
        primarySkills: newJob.requiredSkills,
        secondarySkills: [],
        description: newJob.jobDescription,
        assignedRecruiter: 'Unassigned',
        accountManager: newJob.salesExecutiveName,
        postedAt: newJob.createdDate,
        slaHours: 24,
        submissionsCount: 0,
        syncedToRecruitment: false,
      });
    }

    notify(
      mode === 'submit'
        ? `Job ${newJob.jobCode} submitted for approval`
        : `Job ${newJob.jobCode} saved as draft`,
      'success'
    );
  };

  const handleApproveJob = (job: ManagedJobRecord) => {
    const ts = nowTs();
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === job.id
          ? {
              ...j,
              approvalStatus: 'Active',
              jobStatus: 'Active',
              approvedBy: currentUser?.name || 'Admin',
              approvedAt: ts,
              approvalHours: j.approvalHours ?? 2.0,
              updatedAt: ts,
              activityLogs: [
                {
                  id: `act-${Date.now()}`,
                  action: 'Approved',
                  by: currentUser?.name || 'Admin',
                  role: currentUser?.role || 'Admin',
                  details: 'Approved requirement and opened for recruitment.',
                  previousStatus: j.jobStatus,
                  newStatus: 'Active',
                  timestamp: ts,
                },
                ...j.activityLogs,
              ],
            }
          : j
      ),
      notifications: pushJobNotif(
        prev,
        'Job Approved',
        job.salesExecutiveName,
        job.jobCode,
        `${job.jobCode} (${job.jobTitle}) approved and is now Active.`
      ),
    }));
    notify(`Approved ${job.jobCode} — now Active for recruitment`, 'success');
  };

  const handleRejectJob = (job: ManagedJobRecord, remarks: string) => {
    const ts = nowTs();
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === job.id
          ? {
              ...j,
              approvalStatus: 'Rejected',
              jobStatus: 'Rejected',
              approvalRemarks: remarks,
              updatedAt: ts,
              activityLogs: [
                {
                  id: `act-${Date.now()}`,
                  action: 'Rejected',
                  by: currentUser?.name || 'Admin',
                  role: currentUser?.role || 'Admin',
                  details: `Rejected: ${remarks}`,
                  previousStatus: j.jobStatus,
                  newStatus: 'Rejected',
                  timestamp: ts,
                },
                ...j.activityLogs,
              ],
            }
          : j
      ),
      notifications: pushJobNotif(
        prev,
        'Job Rejected',
        job.salesExecutiveName,
        job.jobCode,
        `${job.jobCode} returned to ${job.salesExecutiveName}: ${remarks}`
      ),
    }));
    notify(`Rejected ${job.jobCode} and notified ${job.salesExecutiveName}`, 'warning');
  };

  const handleSaveAssignment = (
    job: ManagedJobRecord,
    recruiters: string[],
    teamLeader: string,
    targetDate: string
  ) => {
    const ts = nowTs();
    const hadRecruiters = job.assignedRecruiters.length > 0;
    const isChange =
      hadRecruiters &&
      recruiters.length > 0 &&
      job.assignedRecruiters.join(',') !== recruiters.join(',');
    const event = isChange ? 'Recruiter Changed' : 'Job Assigned';
    const recipient = isChange
      ? `Old (${job.assignedRecruiters.join(', ')}) & New (${recruiters.join(', ')})`
      : recruiters.join(', ') || 'Recruitment Manager';

    const nextStatus: JobLifecycleStatus =
      recruiters.length === 0
        ? job.jobStatus === 'Assigned'
          ? 'Active'
          : job.jobStatus
        : ['Active', 'Approved'].includes(job.jobStatus)
        ? 'Assigned'
        : job.jobStatus;

    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === job.id
          ? {
              ...j,
              assignedRecruiters: recruiters,
              recruitmentTeamLeader: teamLeader,
              assignmentDate: recruiters.length ? ts.slice(0, 10) : undefined,
              targetSubmissionDate: targetDate,
              jobStatus: nextStatus,
              updatedAt: ts,
              activityLogs: [
                {
                  id: `act-${Date.now()}`,
                  action: recruiters.length === 0 ? 'Assignment Removed' : event,
                  by: currentUser?.name || 'Admin',
                  role: currentUser?.role || 'Admin',
                  details:
                    recruiters.length === 0
                      ? 'Removed recruiter assignment.'
                      : `Assigned to ${recruiters.join(', ')} (TL: ${teamLeader}).`,
                  previousStatus: j.jobStatus,
                  newStatus: nextStatus,
                  timestamp: ts,
                },
                ...j.activityLogs,
              ],
            }
          : j
      ),
      notifications: pushJobNotif(
        prev,
        event,
        recipient,
        job.jobCode,
        recruiters.length === 0
          ? `Removed recruiter assignment on ${job.jobCode}.`
          : `${job.jobCode} (${job.jobTitle}) ${
              isChange ? 'reassigned to' : 'assigned to'
            } ${recruiters.join(', ')}.`
      ),
    }));
    notify(
      recruiters.length === 0
        ? `Cleared assignment for ${job.jobCode}`
        : `Updated assignment for ${job.jobCode}`,
      'success'
    );
  };

  const handleChangeStatus = (
    job: ManagedJobRecord,
    newStatus: JobLifecycleStatus,
    note: string
  ) => {
    const ts = nowTs();
    const notifEvent =
      newStatus === 'On Hold'
        ? {ev: 'Job On Hold', rec: 'Recruiter & Sales'}
        : newStatus === 'Filled'
        ? {ev: 'Job Filled', rec: 'Sales & Recruiter'}
        : newStatus === 'Closed'
        ? {ev: 'Job Closed', rec: 'Sales & Recruitment Manager'}
        : null;

    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.id === job.id
          ? {
              ...j,
              jobStatus: newStatus,
              updatedAt: ts,
              activityLogs: [
                {
                  id: `act-${Date.now()}`,
                  action: 'Status Changed',
                  by: currentUser?.name || 'Admin',
                  role: currentUser?.role || 'Admin',
                  details: note || `Lifecycle status updated to ${newStatus}.`,
                  previousStatus: j.jobStatus,
                  newStatus,
                  timestamp: ts,
                },
                ...j.activityLogs,
              ],
            }
          : j
      ),
      notifications: notifEvent
        ? pushJobNotif(
            prev,
            notifEvent.ev,
            notifEvent.rec,
            job.jobCode,
            `${job.jobCode} (${job.jobTitle}) marked as ${newStatus}.`
          )
        : prev.notifications,
    }));
    notify(`${job.jobCode} moved to ${newStatus}`, 'success');
  };

  const maxSalesCount = Math.max(1, ...salesTrackingRows.map((r) => r.totalJobs));
  const selectedSalesDetail = salesDetailId
    ? salesTrackingRows.find((r) => r.salesUserId === salesDetailId) || null
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin Console · Sales Intake, Approval & Recruiter Dispatch"
        title="Job Management Dashboard"
        subtitle="Track total jobs added by Sales Executives, manage approvals, assign recruiters, monitor lifecycle status, and review sales conversion metrics."
        action={
          <button
            type="button"
            onClick={() => {
              setEditingJob(null);
              setAddModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add New Job
          </button>
        }
      />

      {!hideTabBar && (
        <div className="bg-white border border-slate-200 rounded-xl px-2 pt-2 overflow-x-auto">
          <div className="flex items-center justify-center gap-1 min-w-max mx-auto">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= STEP 1: OVERVIEW ================= */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* 10 Dashboard Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {kpis.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500 leading-tight">
                      {card.label}
                    </p>
                    <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                      {card.value}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate">{card.sub}</p>
                  </div>
                  <div className={`p-2 rounded-lg shrink-0 ${card.tone}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sales Performance Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Sales Performance Overview
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('sales-tracking')}
                  className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  Full Report <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-5">Sales Executive</th>
                    <th className="py-3 px-4 text-right">Active</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 px-5 text-right">Total Jobs Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salesTrackingRows.map((row) => (
                    <tr key={row.salesUserId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5 font-semibold text-slate-900">
                        {row.name}
                        <span className="ml-2 text-[10px] font-mono text-slate-400">
                          {row.salesUserId}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-emerald-700 font-medium">
                        {row.activeCount}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-amber-700 font-medium">
                        {row.pendingCount}
                      </td>
                      <td className="py-3 px-5 text-right tabular-nums font-bold text-slate-900">
                        {row.totalJobs}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold text-slate-900">
                    <td className="py-3 px-5">Total</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {salesTrackingRows.reduce((a, r) => a + r.activeCount, 0)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {salesTrackingRows.reduce((a, r) => a + r.pendingCount, 0)}
                    </td>
                    <td className="py-3 px-5 text-right tabular-nums">
                      {salesTrackingRows.reduce((a, r) => a + r.totalJobs, 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Jobs Added by Sales Executive</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Live distribution based on immutable creator ID (sales_user_id)
                </p>
              </div>
              <div className="space-y-3.5">
                {salesTrackingRows.map((row) => (
                  <div key={row.salesUserId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{row.name}</span>
                      <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                        {row.totalJobs} jobs ({row.approvalRate}% approval)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all"
                        style={{width: `${Math.round((row.totalJobs / maxSalesCount) * 100)}%`}}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveTab('approvals')}
                  className="px-3 py-1.5 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-lg hover:bg-amber-100"
                >
                  Review Pending Queue
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('assignments')}
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100"
                >
                  Assign Recruiters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 8: ALL JOBS ADMIN TABLE ================= */}
      {activeTab === 'all-jobs' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Job ID, title, client, sales..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <select
                value={jobStatusFilter}
                onChange={(e) => setJobStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="All">All Statuses</option>
                {JOB_STATUS_DEFINITIONS.map((s) => (
                  <option key={s.status} value={s.status}>
                    {s.status}
                  </option>
                ))}
              </select>
              <select
                value={assignFilter}
                onChange={(e) => setAssignFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="All">All Assignments</option>
                <option value="Assigned">Assigned</option>
                <option value="Unassigned">Not Assigned</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                exportCsv(
                  'admin-jobs-list.csv',
                  allJobsFiltered.map((j) => ({
                    JobID: j.jobCode,
                    Title: j.jobTitle,
                    Client: j.clientName,
                    SalesExecutive: j.salesExecutiveName,
                    Recruiter: j.assignedRecruiters.join('; ') || 'Not Assigned',
                    Priority: j.priority,
                    Status: j.jobStatus,
                    Created: j.createdDate,
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1000px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Job ID</th>
                    <th className="py-3 px-4">Job Title</th>
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Sales Executive</th>
                    <th className="py-3 px-4">Recruiter</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allJobsFiltered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No jobs match the current filters.
                      </td>
                    </tr>
                  ) : (
                    allJobsFiltered.map((j) => (
                      <tr key={j.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-[11px] font-bold text-blue-700 whitespace-nowrap">
                          {j.jobCode}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{j.jobTitle}</div>
                          <div className="text-[11px] text-slate-500">
                            {j.jobLocation} · {j.openings} opening(s)
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-700">{j.clientName}</td>
                        <td className="py-3 px-4 text-slate-700">{j.salesExecutiveName}</td>
                        <td className="py-3 px-4 text-slate-700">
                          {j.assignedRecruiters.length ? (
                            j.assignedRecruiters.join(', ')
                          ) : (
                            <span className="text-slate-400 italic">Not Assigned</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <JobBadge label={j.jobStatus} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewJob(j)}
                              title="View Job & Activity History"
                              className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-100 text-slate-700"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingJob(j);
                                setAddModalOpen(true);
                              }}
                              title="Edit Job"
                              className="p-1.5 border border-slate-200 rounded-md hover:bg-slate-100 text-slate-700"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {j.approvalStatus === 'Pending Approval' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleApproveJob(j)}
                                  title="Approve Job"
                                  className="px-2 py-1 text-[10px] font-semibold bg-emerald-600 text-white rounded-md hover:bg-emerald-700"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRejectJob(j)}
                                  title="Reject Job"
                                  className="px-2 py-1 text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-md hover:bg-rose-100"
                                >
                                  Reject
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setAssignJob(j)}
                              title="Assign / Reassign Recruiter"
                              className="px-2 py-1 text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-md hover:bg-blue-100"
                            >
                              {j.assignedRecruiters.length ? 'Reassign' : 'Assign'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatusJob(j)}
                              title="Change Status"
                              className="px-2 py-1 text-[10px] font-semibold border border-slate-200 text-slate-700 rounded-md hover:bg-slate-50"
                            >
                              Status
                            </button>
                            {j.jobStatus !== 'Closed' && (
                              <button
                                type="button"
                                onClick={() => handleChangeStatus(j, 'Closed', 'Closed by Admin')}
                                title="Close Job"
                                className="px-2 py-1 text-[10px] font-semibold border border-slate-300 text-slate-600 rounded-md hover:bg-slate-100"
                              >
                                Close
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 2: SALES-WISE JOB TRACKING ================= */}
      {activeTab === 'sales-tracking' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
            <select
              value={sExecFilter}
              onChange={(e) => setSExecFilter(e.target.value)}
              className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Sales Execs</option>
              {SALES_EXECUTIVES.map((e) => (
                <option key={e.salesUserId} value={e.salesUserId}>
                  {e.name}
                </option>
              ))}
            </select>
            <select
              value={sTlFilter}
              onChange={(e) => setSTlFilter(e.target.value)}
              className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Team Leaders</option>
              <option value="Sales Manager">Sales Manager</option>
              <option value="Sales Team Lead">Sales Team Lead</option>
            </select>
            <input
              value={sClientFilter}
              onChange={(e) => setSClientFilter(e.target.value)}
              placeholder="Filter Client Name"
              className="px-2.5 py-2 border border-slate-200 rounded-lg"
            />
            <select
              value={sStatusFilter}
              onChange={(e) => setSStatusFilter(e.target.value)}
              className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Statuses</option>
              {JOB_STATUS_DEFINITIONS.map((s) => (
                <option key={s.status} value={s.status}>
                  {s.status}
                </option>
              ))}
            </select>
            <select
              value={sTypeFilter}
              onChange={(e) => setSTypeFilter(e.target.value)}
              className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Job Types</option>
              <option value="Full-Time">Full-Time</option>
              <option value="Contract (C2C)">Contract (C2C)</option>
              <option value="Contract (W2)">Contract (W2)</option>
              <option value="Contract-to-Hire">Contract-to-Hire</option>
            </select>
            <div className="flex gap-1">
              <input
                type="date"
                value={sFromDate}
                onChange={(e) => setSFromDate(e.target.value)}
                className="w-1/2 px-2 py-2 border border-slate-200 rounded-lg text-[10px]"
              />
              <input
                type="date"
                value={sToDate}
                onChange={(e) => setSToDate(e.target.value)}
                className="w-1/2 px-2 py-2 border border-slate-200 rounded-lg text-[10px]"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[960px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Sales ID</th>
                    <th className="py-3 px-4">Sales Name</th>
                    <th className="py-3 px-4">Team Leader</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Active</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                    <th className="py-3 px-4 text-right">Closed</th>
                    <th className="py-3 px-4 text-right">Rejected</th>
                    <th className="py-3 px-4">Last Job Added</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salesTrackingRows.map((r) => (
                    <tr key={r.salesUserId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-700">{r.salesUserId}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{r.name}</td>
                      <td className="py-3 px-4 text-slate-600">{r.teamLeader}</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{r.totalJobs}</td>
                      <td className="py-3 px-4 text-right text-emerald-700 font-semibold tabular-nums">{r.activeCount}</td>
                      <td className="py-3 px-4 text-right text-amber-700 font-semibold tabular-nums">{r.pendingCount}</td>
                      <td className="py-3 px-4 text-right text-slate-600 tabular-nums">{r.closedCount}</td>
                      <td className="py-3 px-4 text-right text-rose-700 tabular-nums">{r.rejectedCount}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{r.lastJobAdded}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSalesDetailId(r.salesUserId)}
                          className="px-2.5 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-md hover:bg-blue-100"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 4: JOB APPROVAL WORKFLOW ================= */}
      {activeTab === 'approvals' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">7-Step Approval Workflow</h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {[
                '1. Sales Creates Job',
                '2. Pending Approval',
                '3. Manager Notified',
                '4. Review Details',
                '5. Approve / Reject',
                '6. Approved → Active',
                '7. Rejected → Remarks',
              ].map((st, idx, arr) => (
                <React.Fragment key={st}>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-800">
                    {st}
                  </span>
                  {idx < arr.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold text-slate-900">
              Approval Queue &amp; Status ({state.jobs.filter((j) => j.approvalStatus === 'Pending Approval').length} Pending)
            </div>
            <div className="divide-y divide-slate-100">
              {state.jobs
                .filter((j) =>
                  ['Pending Approval', 'Rejected', 'Draft'].includes(j.approvalStatus)
                )
                .map((j) => (
                  <div
                    key={j.id}
                    className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-blue-700">{j.jobCode}</span>
                        <span className="font-bold text-slate-900">{j.jobTitle}</span>
                        <JobBadge label={j.approvalStatus} />
                        <JobBadge label={j.priority} />
                      </div>
                      <p className="text-slate-600">
                        {j.clientName} · Submitted by {j.salesExecutiveName} ({j.salesUserId})
                        {!isRecruiter && j.clientBillRate ? ` · ${j.clientBillRate}` : ''}
                      </p>
                      {j.approvalRemarks && (
                        <p className="text-rose-700 text-[11px]">
                          <strong>Remarks:</strong> {j.approvalRemarks}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setViewJob(j)}
                        className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Review Details
                      </button>
                      {j.approvalStatus === 'Pending Approval' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleApproveJob(j)}
                            className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
                          >
                            Approve → Active
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectJob(j)}
                            className="px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg font-semibold hover:bg-rose-100"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {j.approvalStatus === 'Draft' && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingJob(j);
                            setAddModalOpen(true);
                          }}
                          className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
                        >
                          Edit &amp; Submit
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 5: RECRUITER ASSIGNMENT ================= */}
      {activeTab === 'assignments' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recruiter Assignment Queue</h3>
              <p className="text-[11px] text-slate-500">
                Assign single or multiple recruiters, change owners, remove assignments, and track
                target submission dates.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1040px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-4">Job ID &amp; Title</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Skills &amp; Experience</th>
                  <th className="py-3 px-4 text-center">Openings</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Assigned Recruiter(s)</th>
                  <th className="py-3 px-4">Team Leader</th>
                  <th className="py-3 px-4">Assigned / Target</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono text-[11px] font-bold text-blue-700">{j.jobCode}</div>
                      <div className="font-semibold text-slate-900">{j.jobTitle}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{j.clientName}</td>
                    <td className="py-3 px-4 text-[11px] text-slate-600 max-w-[200px] truncate">
                      {j.requiredSkills.slice(0, 3).join(', ')} · {j.experienceMin}–{j.experienceMax}y
                    </td>
                    <td className="py-3 px-4 text-center font-bold tabular-nums">{j.openings}</td>
                    <td className="py-3 px-4">
                      <JobBadge label={j.priority} />
                    </td>
                    <td className="py-3 px-4">
                      {j.assignedRecruiters.length ? (
                        <span className="font-semibold text-slate-900">
                          {j.assignedRecruiters.join(', ')}
                        </span>
                      ) : (
                        <span className="text-orange-600 font-semibold">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{j.recruitmentTeamLeader}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      <div>A: {j.assignmentDate || '—'}</div>
                      <div className="text-slate-400">T: {j.targetSubmissionDate || '—'}</div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setAssignJob(j)}
                        className="px-3 py-1.5 text-[11px] font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        {j.assignedRecruiters.length ? 'Reassign / Edit' : 'Assign Recruiter'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= STEP 6: STATUS GUIDE ================= */}
      {activeTab === 'statuses' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 text-sm font-bold text-slate-900">
            Job Lifecycle Status Guide (11 Statuses)
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-5">Job Status</th>
                  <th className="py-3 px-4">Meaning</th>
                  <th className="py-3 px-5 text-right">Live Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {JOB_STATUS_DEFINITIONS.map((def) => {
                  const count = state.jobs.filter((j) => j.jobStatus === def.status).length;
                  return (
                    <tr key={def.status} className="hover:bg-slate-50/70">
                      <td className="py-3 px-5">
                        <JobBadge label={def.status} />
                      </td>
                      <td className="py-3 px-4 text-slate-700">{def.meaning}</td>
                      <td className="py-3 px-5 text-right font-mono font-bold tabular-nums text-slate-900">
                        {count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= STEP 7: SALES TEAM PERFORMANCE REPORT ================= */}
      {activeTab === 'performance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs">
              <div className="font-bold text-slate-900">Job Approval Rate Formula</div>
              <div className="font-mono text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 mt-2">
                (Approved Jobs ÷ Total Submitted Jobs) × 100
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs">
              <div className="font-bold text-slate-900">Job Fill Rate Formula</div>
              <div className="font-mono text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 mt-2">
                (Filled Jobs ÷ Approved Jobs) × 100
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Sales Job Performance Report</h3>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'sales-job-performance.csv',
                    salesTrackingRows.map((r) => ({
                      SalesID: r.salesUserId,
                      SalesExecutive: r.name,
                      TotalAdded: r.totalJobs,
                      Approved: r.approvedCount,
                      Rejected: r.rejectedCount,
                      Active: r.activeCount,
                      Filled: r.filledCount,
                      Closed: r.closedCount,
                      AvgApprovalHours: r.avgApprovalHours.toFixed(1),
                      ApprovalRatePct: `${r.approvalRate}%`,
                      FillRatePct: `${r.fillRate}%`,
                    }))
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[960px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Sales Executive</th>
                    <th className="py-3 px-4 text-right">Total Added</th>
                    <th className="py-3 px-4 text-right">Approved</th>
                    <th className="py-3 px-4 text-right">Rejected</th>
                    <th className="py-3 px-4 text-right">Active</th>
                    <th className="py-3 px-4 text-right">Filled</th>
                    <th className="py-3 px-4 text-right">Closed</th>
                    <th className="py-3 px-4 text-right">Avg Approval</th>
                    <th className="py-3 px-4 text-right">Approval Rate</th>
                    <th className="py-3 px-4 text-right">Fill Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salesTrackingRows.map((r) => (
                    <tr key={r.salesUserId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {r.name}
                        <div className="text-[10px] font-mono text-slate-400">{r.salesUserId}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">{r.totalJobs}</td>
                      <td className="py-3 px-4 text-right text-emerald-700 font-semibold tabular-nums">{r.approvedCount}</td>
                      <td className="py-3 px-4 text-right text-rose-700 tabular-nums">{r.rejectedCount}</td>
                      <td className="py-3 px-4 text-right tabular-nums">{r.activeCount}</td>
                      <td className="py-3 px-4 text-right text-teal-700 font-semibold tabular-nums">{r.filledCount}</td>
                      <td className="py-3 px-4 text-right tabular-nums">{r.closedCount}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {r.avgApprovalHours > 0 ? `${r.avgApprovalHours.toFixed(1)}h` : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-blue-700 tabular-nums">
                        {r.approvalRate}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">
                        {r.fillRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= STEP 9: AUTOMATIC NOTIFICATIONS ================= */}
      {activeTab === 'notifications' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 text-sm font-bold text-slate-900">
              Automatic Notification Routing Rules (9 Events)
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-3 px-5">Event</th>
                  <th className="py-3 px-4">Notification Recipient</th>
                  <th className="py-3 px-5">Trigger Condition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {JOB_NOTIFICATION_MATRIX.map((m) => (
                  <tr key={m.event}>
                    <td className="py-2.5 px-5 font-semibold text-slate-900">{m.event}</td>
                    <td className="py-2.5 px-4 font-semibold text-blue-700">{m.recipient}</td>
                    <td className="py-2.5 px-5 text-slate-600">{m.trigger}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between text-xs font-bold text-slate-900">
              <span>Dispatched Notifications Feed ({state.notifications.length})</span>
              <button
                type="button"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    notifications: prev.notifications.map((n) => ({...n, read: true})),
                  }))
                }
                className="text-blue-600 font-semibold hover:underline"
              >
                Mark all read
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {state.notifications.map((n) => (
                <div key={n.id} className="px-5 py-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {n.event}{' '}
                      <span className="font-mono text-[10px] text-blue-700">({n.jobCode})</span>
                    </div>
                    <div className="text-slate-600">{n.message}</div>
                    <div className="text-[10px] text-slate-400">Recipient: {n.recipient}</div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">
                    {n.timestamp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================= STEPS 10 & 11: SCHEMA & API SPEC ================= */}
      {activeTab === 'schema-api' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-900">
                <Database className="w-4 h-4 text-blue-600" /> Required Database Tables (9)
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {JOB_DB_SCHEMA_TABLES.map((t) => (
                  <div key={t.name} className="px-5 py-2.5 flex items-center justify-between gap-3">
                    <span className="font-mono font-semibold text-slate-900">{t.name}</span>
                    <span className="text-[11px] text-slate-500 text-right">{t.purpose}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-900">
                <History className="w-4 h-4 text-emerald-600" /> Core Columns in `jobs` Table (19)
              </div>
              <div className="divide-y divide-slate-100 text-xs max-h-96 overflow-y-auto">
                {JOBS_TABLE_CORE_FIELDS.map((f) => (
                  <div key={f.field} className="px-5 py-2 flex items-center justify-between gap-3">
                    <span className="font-mono font-semibold text-slate-900">{f.field}</span>
                    <span className="text-[11px] text-slate-500 text-right">{f.note}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2 text-xs font-bold text-slate-900">
              <Code2 className="w-4 h-4 text-blue-600" /> Job Management REST APIs (13 Endpoints)
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {JOB_API_ENDPOINTS.map((api) => (
                <div
                  key={`${api.method}-${api.path}`}
                  className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold w-14 text-center shrink-0 ${
                        api.method === 'GET'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : api.method === 'POST'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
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
        </div>
      )}

      {/* Sales Executive Details Modal */}
      <Modal
        open={Boolean(selectedSalesDetail)}
        onClose={() => setSalesDetailId(null)}
        title={
          selectedSalesDetail
            ? `${selectedSalesDetail.name} (${selectedSalesDetail.salesUserId})`
            : ''
        }
        subtitle={
          selectedSalesDetail
            ? `${selectedSalesDetail.teamLeader} · Territory: ${selectedSalesDetail.territory}`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        {selectedSalesDetail && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
              <div>
                <div className="text-[10px] text-slate-500">Total Jobs</div>
                <div className="text-lg font-bold text-slate-900">
                  {selectedSalesDetail.totalJobs}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Approval Rate</div>
                <div className="text-lg font-bold text-blue-700">
                  {selectedSalesDetail.approvalRate}%
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Fill Rate</div>
                <div className="text-lg font-bold text-emerald-700">
                  {selectedSalesDetail.fillRate}%
                </div>
              </div>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {selectedSalesDetail.jobs.length === 0 ? (
                <div className="py-8 text-center text-slate-400">No jobs recorded for this executive.</div>
              ) : (
                selectedSalesDetail.jobs.map((j) => (
                  <div key={j.id} className="px-4 py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-blue-700 mr-2">{j.jobCode}</span>
                      <span className="font-semibold text-slate-900">{j.jobTitle}</span>
                      <div className="text-[11px] text-slate-500">
                        {j.clientName} · {j.createdDate}
                      </div>
                    </div>
                    <JobBadge label={j.jobStatus} />
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Modals */}
      <AddJobEntryModal
        open={addModalOpen}
        onClose={() => {
          setAddModalOpen(false);
          setEditingJob(null);
        }}
        nextJobCode={nextJobCode}
        editingJob={editingJob}
        defaultSalesUserId="SLS-101"
        onSave={handleSaveJob}
      />

      <ViewJobDetailsModal
        job={viewJob}
        onClose={() => setViewJob(null)}
        onApprove={handleApproveJob}
        onOpenReject={(j) => setRejectJob(j)}
        onOpenAssign={(j) => setAssignJob(j)}
        onOpenEdit={(j) => {
          setEditingJob(j);
          setAddModalOpen(true);
        }}
      />

      <AssignRecruiterModal
        job={assignJob}
        onClose={() => setAssignJob(null)}
        onSaveAssignment={handleSaveAssignment}
      />

      <RejectJobModal
        job={rejectJob}
        onClose={() => setRejectJob(null)}
        onConfirmReject={handleRejectJob}
      />

      <ChangeStatusModal
        job={statusJob}
        onClose={() => setStatusJob(null)}
        onChangeStatus={handleChangeStatus}
      />
    </div>
  );
}
