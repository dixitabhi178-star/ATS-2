import React, {useMemo} from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  CheckSquare,
  Clock,
  FileCheck2,
  GitBranch,
  Plus,
  Send,
  UserCheck,
  UserPlus,
  Users,
  Video,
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

export function RecManagerDashboard() {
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
    teamAttendance,
    setActiveSection,
  } = useAts();

  const recScope = accessProfile.recruitmentScope;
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
    const recTeam = managedUsers.filter(
      (u) =>
        (u.department === 'Recruitment' || (u.departmentName || '').toLowerCase().includes('recruit')) &&
        (recScope.tier === 'admin' ||
          recScope.isGenericDemoManager ||
          recScope.authorizedUserIds.has(u.id) ||
          recScope.authorizedUserNames.has(u.name.trim().toLowerCase()))
    );
    const totalTeam = recTeam.length;
    const totalTeamLeads = recTeam.filter((u) =>
      `${u.designation || ''} ${u.role}`.toLowerCase().includes('team lead')
    ).length;
    const totalSeniorRecruiters = recTeam.filter((u) =>
      (u.designation || '').toLowerCase().includes('senior recruiter')
    ).length;
    const totalRecruiters = recTeam.filter((u) =>
      `${u.designation || ''} ${u.role}`.toLowerCase().includes('recruiter')
    ).length;
    const activeTeam = recTeam.filter((u) => u.status === 'Active').length;
    const totalAssignedJobs = scopedJobs.filter(
      (r) => Boolean(r.assignedRecruiter || r.assignedTeamLead || r.assignedRecruiters?.length)
    ).length;
    const totalActiveJobs = scopedJobs.filter(
      (r) => r.status === 'Open' || r.status === 'Pending Approval'
    ).length;
    const pendingFollowUps = scopedFollowUps.filter(
      (f) => f.status !== 'Completed' && f.status !== 'Cancelled'
    ).length;
    const pendingTasks = scopedTasks.filter((t) => !t.done).length;

    return {
      totalTeam,
      totalTeamLeads,
      totalSeniorRecruiters,
      totalRecruiters,
      activeTeam,
      totalAssignedJobs,
      totalActiveJobs,
      totalCandidates: scopedCandidates.length,
      totalSubmissions: scopedSubmissions.length,
      totalInterviews: scopedInterviews.length,
      totalOffers: scopedOffers.length,
      totalPlacements: scopedPlacements.length,
      pendingFollowUps,
      pendingTasks,
    };
  }, [
    managedUsers,
    recScope,
    scopedJobs,
    scopedCandidates,
    scopedSubmissions,
    scopedInterviews,
    scopedOffers,
    scopedPlacements,
    scopedFollowUps,
    scopedTasks,
  ]);

  const kpis: {
    label: string;
    value: number;
    target: AnySectionId;
    accent: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {label: 'Total Team Members', value: stats.totalTeam, target: 'rm-team', accent: 'text-slate-900', icon: Users},
    {label: 'Total Team Leads', value: stats.totalTeamLeads, target: 'rm-team', accent: 'text-indigo-700', icon: UserCheck},
    {label: 'Total Senior Recruiters', value: stats.totalSeniorRecruiters, target: 'rm-team', accent: 'text-violet-700', icon: Users},
    {label: 'Total Recruiters', value: stats.totalRecruiters, target: 'rm-team', accent: 'text-sky-700', icon: UserPlus},
    {label: 'Active Team Members', value: stats.activeTeam, target: 'rm-team', accent: 'text-emerald-700', icon: UserCheck},
    {label: 'Total Assigned Jobs', value: stats.totalAssignedJobs, target: 'my-requirements', accent: 'text-slate-900', icon: Briefcase},
    {label: 'Total Active Jobs', value: stats.totalActiveJobs, target: 'my-requirements', accent: 'text-indigo-700', icon: Briefcase},
    {label: 'Total Candidates', value: stats.totalCandidates, target: 'my-candidates', accent: 'text-sky-700', icon: Users},
    {label: 'Total Submissions', value: stats.totalSubmissions, target: 'my-submissions', accent: 'text-indigo-700', icon: Send},
    {label: 'Total Interviews', value: stats.totalInterviews, target: 'interview-management', accent: 'text-violet-700', icon: Video},
    {label: 'Total Offers', value: stats.totalOffers, target: 'offered-candidates', accent: 'text-amber-700', icon: FileCheck2},
    {label: 'Total Placements', value: stats.totalPlacements, target: 'my-placements', accent: 'text-emerald-700', icon: UserCheck},
    {label: 'Pending Follow-ups', value: stats.pendingFollowUps, target: 'follow-ups', accent: 'text-rose-700', icon: Clock},
    {label: 'Pending Tasks', value: stats.pendingTasks, target: 'my-tasks', accent: 'text-amber-700', icon: CheckSquare},
  ];

  const openTasks = scopedTasks.filter((t) => !t.done).slice(0, 5);
  const activeFollowUps = scopedFollowUps
    .filter((f) => f.status !== 'Completed' && f.status !== 'Cancelled')
    .slice(0, 5);
  const presentCount = teamAttendance.filter(
    (a) => a.status === 'Present' || a.status === 'Remote'
  ).length;
  const leaveCount = teamAttendance.filter((a) => a.status === 'On Leave').length;

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Recruitment Department · Command Center"
        title="Recruitment Manager Dashboard"
        subtitle="Oversee your recruitment team hierarchy, job assignments, candidates, submissions, interviews, offers, placements, and department performance."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSection('rm-team')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              <Users className="w-3.5 h-3.5" /> Manage Team
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('my-requirements')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Jobs
            </button>
          </div>
        }
      />

      {/* 16 Real-Time Company Recruitment KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => setActiveSection(k.target)}
              className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-indigo-300 hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-medium text-slate-500 leading-tight">{k.label}</span>
                <Icon className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
              <div className={`text-2xl font-bold tabular-nums ${k.accent}`}>{k.value}</div>
            </button>
          );
        })}
      </div>

      {/* Team Snapshot + Active Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Today&rsquo;s Team Availability</h2>
            <button
              type="button"
              onClick={() => setActiveSection('rm-team')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              Open My Team
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100">
              <div className="text-xl font-bold text-emerald-700 tabular-nums">{presentCount}</div>
              <div className="text-[11px] text-emerald-700/80">Present / Remote</div>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-100">
              <div className="text-xl font-bold text-amber-700 tabular-nums">{leaveCount}</div>
              <div className="text-[11px] text-amber-700/80">On Leave</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xl font-bold text-slate-800 tabular-nums">{stats.totalTeam}</div>
              <div className="text-[11px] text-slate-500">Total Staff</div>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5"><GitBranch className="w-3.5 h-3.5 text-indigo-500" /> Pipeline Stages</span>
              <button
                type="button"
                onClick={() => setActiveSection('candidate-pipeline')}
                className="font-semibold text-indigo-600 hover:text-indigo-800"
              >
                View Board
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5 text-violet-500" /> Upcoming Interviews</span>
              <span className="font-semibold tabular-nums text-slate-900">{stats.totalInterviews}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Pending Tasks</h2>
            <button
              type="button"
              onClick={() => setActiveSection('my-tasks')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              View All
            </button>
          </div>
          {openTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-5 text-center">No pending tasks right now.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {openTasks.map((t) => (
                <div key={t.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">{t.title}</div>
                    <div className="text-slate-500">{t.owner} · Due {t.dueDate}</div>
                  </div>
                  <StatusText label={t.priority} tone={statusTone(t.priority)} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">Upcoming Follow-ups</h2>
            <button
              type="button"
              onClick={() => setActiveSection('follow-ups')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              View All
            </button>
          </div>
          {activeFollowUps.length === 0 ? (
            <p className="text-xs text-slate-500 py-5 text-center">No pending follow-ups.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeFollowUps.map((f) => (
                <div key={f.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 truncate">{f.title} — {f.person}</div>
                    <div className="text-slate-500">{f.companyOrReq} · {f.dueDate}</div>
                  </div>
                  <StatusText label={f.status} tone={statusTone(f.status)} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Active Jobs Snapshot */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">Active Job Requirements &amp; Team Ownership</h2>
          <button
            type="button"
            onClick={() => setActiveSection('my-requirements')}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
          >
            Manage Jobs
          </button>
        </div>
        {scopedJobs.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No job requirements assigned yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[700px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <tr>
                  <th className="py-2.5 px-3">Job</th>
                  <th className="py-2.5 px-3">Client / POC</th>
                  <th className="py-2.5 px-3">Team Lead</th>
                  <th className="py-2.5 px-3">Recruiter(s)</th>
                  <th className="py-2.5 px-3 text-center">Openings</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scopedJobs.slice(0, 6).map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{r.title}</div>
                      <div className="text-slate-500">{r.code}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-slate-800 font-medium">{r.client}</div>
                      <div className="text-indigo-600">{r.pocName || '—'}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{r.assignedTeamLead || '—'}</td>
                    <td className="py-2.5 px-3 text-slate-700">
                      {(r.assignedRecruiters?.length ? r.assignedRecruiters.join(', ') : r.assignedRecruiter) || 'Unassigned'}
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold tabular-nums">{r.openings}</td>
                    <td className="py-2.5 px-3">
                      <StatusText label={r.status} tone={statusTone(r.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Department Dice Credit Usage (Read-Only unless Admin grants permission) */}
      <TeamDiceCreditOverviewCard title="Recruitment Team Dice Credit Usage" />
    </div>
  );
}
