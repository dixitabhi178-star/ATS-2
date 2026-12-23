import React, {useMemo} from 'react';
import {
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileCheck2,
  Send,
  UserCheck,
  UserPlus,
  Users,
  Video,
  XCircle,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {AnySectionId} from '../../types/ats';
import {PageHeader, StatusText, statusTone} from '../shared/UIPrimitives';
import {TeamDiceCreditOverviewCard} from '../recruitment/DiceCreditWidgets';
import {
  filterRecruitmentCandidates,
  filterRecruitmentFollowUps,
  filterRecruitmentInterviews,
  filterRecruitmentJobs,
  filterRecruitmentOffers,
  filterRecruitmentPlacements,
  filterRecruitmentSubmissions,
  filterRecruitmentTasks,
} from '../../utils/recruitmentAccessControl';

const todayIso = () => new Date().toISOString().slice(0, 10);

export function TeamLeadDashboard() {
  const {
    managedUsers,
    accessProfile,
    requirements,
    candidates,
    submissions,
    interviews,
    offers,
    placements,
    followUps,
    tasks,
    setActiveSection,
    updateSubmissionStatus,
    addTeamMessage,
    currentUser,
  } = useAts();

  const recScope = accessProfile.recruitmentScope;

  const teamRecruiters = useMemo(
    () =>
      managedUsers.filter(
        (u) =>
          (u.department === 'Recruitment' || (u.departmentName || '').toLowerCase().includes('recruit')) &&
          `${u.designation || ''} ${u.role}`.toLowerCase().includes('recruiter') &&
          (recScope.tier === 'admin' ||
            recScope.isGenericDemoLead ||
            recScope.authorizedUserIds.has(u.id) ||
            recScope.authorizedUserNames.has(u.name.trim().toLowerCase()))
      ),
    [managedUsers, recScope]
  );

  const scopedJobs = useMemo(
    () => filterRecruitmentJobs(requirements, recScope),
    [requirements, recScope]
  );
  const scopedCandidates = useMemo(
    () => filterRecruitmentCandidates(candidates, recScope, scopedJobs),
    [candidates, recScope, scopedJobs]
  );
  const scopedSubmissions = useMemo(
    () => filterRecruitmentSubmissions(submissions, recScope, scopedJobs),
    [submissions, recScope, scopedJobs]
  );
  const scopedInterviews = useMemo(
    () => filterRecruitmentInterviews(interviews, recScope, scopedSubmissions),
    [interviews, recScope, scopedSubmissions]
  );
  const scopedOffers = useMemo(
    () => filterRecruitmentOffers(offers, recScope, scopedSubmissions),
    [offers, recScope, scopedSubmissions]
  );
  const scopedPlacements = useMemo(
    () => filterRecruitmentPlacements(placements, recScope, scopedSubmissions),
    [placements, recScope, scopedSubmissions]
  );
  const scopedFollowUps = useMemo(
    () => filterRecruitmentFollowUps(followUps, recScope),
    [followUps, recScope]
  );
  const scopedTasks = useMemo(
    () => filterRecruitmentTasks(tasks, recScope),
    [tasks, recScope]
  );

  const stats = useMemo(() => {
    const today = todayIso();
    const activeRecruiters = teamRecruiters.filter((r) => r.status === 'Active').length;
    const inactiveRecruiters = teamRecruiters.length - activeRecruiters;
    const activeJobs = scopedJobs.filter((r) => r.status === 'Open' || r.status === 'Pending Approval').length;
    const shortlisted = scopedCandidates.filter((c) => c.shortlisted || c.stage === 'Shortlisted').length;
    const selected = scopedCandidates.filter((c) => c.stage === 'Offer' || c.stage === 'Placed').length + scopedOffers.length;
    const offersReleased = scopedOffers.length;
    const offersAccepted = scopedOffers.filter((o) => o.status === 'Accepted' || o.candidateResponse === 'Accepted').length;
    const pendingFollowUps = scopedFollowUps.filter((f) => f.status !== 'Completed' && f.status !== 'Cancelled').length;
    const pendingTasks = scopedTasks.filter((t) => !t.done).length;
    const overdueTasks = scopedTasks.filter((t) => !t.done && t.dueDate < today).length;

    return {
      totalRecruiters: teamRecruiters.length,
      activeRecruiters,
      inactiveRecruiters,
      assignedJobs: scopedJobs.length,
      activeJobs,
      totalCandidates: scopedCandidates.length,
      shortlisted,
      submitted: scopedSubmissions.length,
      interviews: scopedInterviews.length,
      selected,
      offersReleased,
      offersAccepted,
      placements: scopedPlacements.length,
      pendingFollowUps,
      pendingTasks,
      overdueTasks,
    };
  }, [teamRecruiters, scopedJobs, scopedCandidates, scopedSubmissions, scopedInterviews, scopedOffers, scopedPlacements, scopedFollowUps, scopedTasks]);

  const kpis: {
    label: string;
    value: string | number;
    target: AnySectionId;
    accent: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {label: 'Total Recruiters', value: stats.totalRecruiters, target: 'tl-team', accent: 'text-slate-900', icon: Users},
    {label: 'Active / Inactive', value: `${stats.activeRecruiters} / ${stats.inactiveRecruiters}`, target: 'tl-team', accent: 'text-emerald-700', icon: UserCheck},
    {label: 'Assigned Jobs', value: stats.assignedJobs, target: 'my-requirements', accent: 'text-slate-900', icon: Briefcase},
    {label: 'Active Job Requirements', value: stats.activeJobs, target: 'my-requirements', accent: 'text-indigo-700', icon: Briefcase},
    {label: 'Total Candidates Sourced', value: stats.totalCandidates, target: 'my-candidates', accent: 'text-sky-700', icon: UserPlus},
    {label: 'Shortlisted Candidates', value: stats.shortlisted, target: 'candidate-pipeline', accent: 'text-indigo-700', icon: UserCheck},
    {label: 'Submitted to Clients', value: stats.submitted, target: 'my-submissions', accent: 'text-violet-700', icon: Send},
    {label: 'Interviews Scheduled', value: stats.interviews, target: 'interview-management', accent: 'text-indigo-700', icon: Video},
    {label: 'Candidates Selected', value: stats.selected, target: 'offered-candidates', accent: 'text-emerald-700', icon: CheckCircle2},
    {label: 'Offers Released', value: stats.offersReleased, target: 'offered-candidates', accent: 'text-amber-700', icon: FileCheck2},
    {label: 'Offers Accepted', value: stats.offersAccepted, target: 'offered-candidates', accent: 'text-emerald-700', icon: CheckCircle2},
    {label: 'Total Placements', value: stats.placements, target: 'my-placements', accent: 'text-emerald-700', icon: UserCheck},
    {label: 'Pending Follow-ups', value: stats.pendingFollowUps, target: 'follow-ups', accent: 'text-rose-700', icon: Clock},
    {label: 'Pending / Overdue Tasks', value: `${stats.pendingTasks} / ${stats.overdueTasks}`, target: 'my-tasks', accent: 'text-amber-700', icon: CheckSquare},
  ];

  const pendingSubmissions = scopedSubmissions.filter(
    (s) => s.status === 'Pending TL Approval' || s.status === 'Pending Sales Review'
  );
  const overdueTaskItems = scopedTasks.filter((t) => !t.done && t.dueDate < todayIso());

  const escalateOverdue = (taskTitle: string, owner: string) => {
    addTeamMessage({
      id: `tm-esc-${Date.now()}`,
      type: 'Task Reminder',
      recipient: 'Recruitment Manager',
      subject: `Escalation: Overdue task — ${taskTitle}`,
      body: `Escalated by Team Lead. Task "${taskTitle}" assigned to ${owner} is overdue and needs manager attention.`,
      sender: currentUser?.name || 'Team Lead',
      sentAt: `${todayIso()} ${new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}`,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Recruitment Team Lead · Delivery Console"
        title="Team Lead Dashboard"
        subtitle="Monitor your assigned recruiters, active job progress, candidate submissions, interviews, offers, placements, and overdue tasks."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSection('tl-team')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              <Users className="w-3.5 h-3.5" /> My Team
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('tl-reports')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Team Reports
            </button>
          </div>
        }
      />

      {/* 14 Real-Time KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => setActiveSection(k.target)}
              className="text-left bg-white border border-slate-200 rounded-xl p-3.5 hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between gap-1.5 mb-2">
                <span className="text-[11px] font-medium text-slate-500 leading-tight">{k.label}</span>
                <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
              <div className={`text-xl font-bold tabular-nums ${k.accent}`}>{k.value}</div>
            </button>
          );
        })}
      </div>

      {/* Overdue Alert Banner */}
      {overdueTaskItems.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>{overdueTaskItems.length} overdue team task(s)</strong> require follow-up or escalation to the Recruitment Manager.
            </span>
          </div>
          <button
            type="button"
            onClick={() => escalateOverdue(overdueTaskItems[0].title, overdueTaskItems[0].owner)}
            className="px-3 py-1.5 text-xs font-semibold bg-rose-700 text-white rounded-lg hover:bg-rose-800 shrink-0"
          >
            Escalate Top Task
          </button>
        </div>
      )}

      {/* Submission Review Queue + Recruiter Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Submission Review Queue</h2>
            <button
              type="button"
              onClick={() => setActiveSection('my-submissions')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              View All
            </button>
          </div>
          {pendingSubmissions.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No submissions awaiting review.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingSubmissions.slice(0, 5).map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{s.candidateName} → {s.reqCode}</div>
                    <div className="text-slate-500 truncate">{s.client} · By {s.recruiter}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateSubmissionStatus(
                          s.id,
                          'Submitted to Sales',
                          'Approved by Team Lead — forwarded to Sales Dashboard'
                        )
                      }
                      title="Approve & forward to Sales"
                      className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSubmissionStatus(s.id, 'Rejected', 'Returned for correction by Team Lead')}
                      title="Return / Reject"
                      className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Assigned Recruiter Workload</h2>
            <button
              type="button"
              onClick={() => setActiveSection('tl-performance')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Performance
            </button>
          </div>
          {teamRecruiters.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No recruiters assigned yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {teamRecruiters.slice(0, 6).map((r) => {
                const jobsCount = scopedJobs.filter(
                  (j) => j.assignedRecruiter === r.name || j.assignedRecruiters?.includes(r.name)
                ).length;
                const subsCount = scopedSubmissions.filter((s) => s.recruiter === r.name).length;
                return (
                  <div key={r.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{r.name}</div>
                      <div className="text-slate-500">{r.designation || r.role}</div>
                    </div>
                    <div className="flex items-center gap-4 tabular-nums">
                      <span className="text-slate-600">{jobsCount} jobs</span>
                      <span className="text-indigo-700 font-semibold">{subsCount} subs</span>
                      <StatusText label={r.status} tone={statusTone(r.status)} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Team Dice Credit Usage (Read-Only unless Admin grants permission) */}
      <TeamDiceCreditOverviewCard title="Team Dice Credit Usage" />
    </div>
  );
}
