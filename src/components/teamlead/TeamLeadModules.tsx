import React, {useMemo, useState} from 'react';
import {Download, LogOut, Shield, ShieldCheck} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {EmptyState, exportCsv, PageHeader, StatusText} from '../shared/UIPrimitives';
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

export function TeamLeadPerformancePage() {
  const {
    managedUsers,
    requirements: allRequirements,
    candidates: allCandidates,
    submissions: allSubmissions,
    interviews: allInterviews,
    offers: allOffers,
    placements: allPlacements,
    followUps: allFollowUps,
    accessProfile,
  } = useAts();

  const requirements = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, requirements),
    [allCandidates, accessProfile.recruitmentScope, requirements]
  );
  const submissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, requirements),
    [allSubmissions, accessProfile.recruitmentScope, requirements]
  );
  const interviews = useMemo(
    () => filterRecruitmentInterviews(allInterviews, accessProfile.recruitmentScope, submissions),
    [allInterviews, accessProfile.recruitmentScope, submissions]
  );
  const offers = useMemo(
    () => filterRecruitmentOffers(allOffers, accessProfile.recruitmentScope, submissions),
    [allOffers, accessProfile.recruitmentScope, submissions]
  );
  const placements = useMemo(
    () => filterRecruitmentPlacements(allPlacements, accessProfile.recruitmentScope, submissions),
    [allPlacements, accessProfile.recruitmentScope, submissions]
  );
  const followUps = useMemo(
    () => filterRecruitmentFollowUps(allFollowUps, accessProfile.recruitmentScope),
    [allFollowUps, accessProfile.recruitmentScope]
  );

  const rows = useMemo(() => {
    const scope = accessProfile.recruitmentScope;
    const recruiters = managedUsers.filter(
      (u) =>
        (u.department === 'Recruitment' || (u.departmentName || '').toLowerCase().includes('recruit')) &&
        `${u.designation || ''} ${u.role}`.toLowerCase().includes('recruiter') &&
        (scope.tier === 'admin' ||
          scope.isGenericDemoLead ||
          scope.isGenericDemoManager ||
          scope.authorizedUserNames.has(u.name.trim().toLowerCase()) ||
          scope.authorizedUserIds.has(u.id))
    );
    return recruiters.map((r) => {
      const assigned = requirements.filter(
        (j) => j.assignedRecruiter === r.name || j.assignedRecruiters?.includes(r.name)
      );
      const completed = assigned.filter((j) => j.status === 'Closed').length;
      const sourced = candidates.filter((c) => c.ownerRecruiter === r.name).length;
      const shortlisted = candidates.filter((c) => c.ownerRecruiter === r.name && (c.shortlisted || c.stage === 'Shortlisted')).length;
      const submitted = submissions.filter((s) => s.recruiter === r.name).length;
      const ivs = interviews.filter((i) => i.recruiterName === r.name).length;
      const selected = offers.filter((o) => o.candidateResponse === 'Accepted' || o.status === 'Accepted').length;
      const offsReleased = offers.length;
      const offsAccepted = offers.filter((o) => o.status === 'Accepted').length;
      const plcs = placements.filter((p) => p.recruiter === r.name).length;
      const fusDone = followUps.filter((f) => f.assignedTo === r.name && f.status === 'Completed').length;
      const target = assigned.length > 0 ? Math.min(100, Math.round(((submitted + plcs * 2) / (assigned.length * 2)) * 100)) : 0;
      return {
        id: r.id,
        name: r.name,
        designation: r.designation || r.role,
        assigned: assigned.length,
        completed,
        sourced,
        shortlisted,
        submitted,
        ivs,
        selected,
        offsReleased,
        offsAccepted,
        plcs,
        fusDone,
        target,
      };
    });
  }, [managedUsers, requirements, candidates, submissions, interviews, offers, placements, followUps]);

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Team Lead · Analytics"
        title="Team Performance"
        subtitle="Track recruiter-wise jobs, sourcing, shortlists, submissions, interviews, offers, placements, follow-ups, and target achievement."
      />
      {rows.length === 0 ? (
        <EmptyState title="No recruiter metrics yet" description="Assign recruiters and track recruitment activities to see performance here." />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1040px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">Recruiter</th>
                <th className="py-3 px-2.5 text-center">Jobs (Done)</th>
                <th className="py-3 px-2.5 text-center">Sourced</th>
                <th className="py-3 px-2.5 text-center">Shortlisted</th>
                <th className="py-3 px-2.5 text-center">Submitted</th>
                <th className="py-3 px-2.5 text-center">Interviews</th>
                <th className="py-3 px-2.5 text-center">Offers (Acc)</th>
                <th className="py-3 px-2.5 text-center">Placements</th>
                <th className="py-3 px-2.5 text-center">Follow-ups</th>
                <th className="py-3 px-4 text-right">Target %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{r.name}</div>
                    <div className="text-slate-500">{r.designation}</div>
                  </td>
                  <td className="py-3 px-2.5 text-center tabular-nums">{r.assigned} ({r.completed})</td>
                  <td className="py-3 px-2.5 text-center tabular-nums">{r.sourced}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums">{r.shortlisted}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums">{r.submitted}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums">{r.ivs}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums">{r.offsReleased} ({r.offsAccepted})</td>
                  <td className="py-3 px-2.5 text-center tabular-nums font-semibold text-emerald-700">{r.plcs}</td>
                  <td className="py-3 px-2.5 text-center tabular-nums">{r.fusDone}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold text-indigo-700">{r.target}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function TeamLeadReportsPage() {
  const {
    managedUsers: allManagedUsers,
    requirements: allRequirements,
    candidates: allCandidates,
    submissions: allSubmissions,
    interviews: allInterviews,
    offers: allOffers,
    placements: allPlacements,
    tasks: allTasks,
    accessProfile,
    recordReportExport,
  } = useAts();

  const scope = accessProfile.recruitmentScope;
  const managedUsers = useMemo(
    () =>
      allManagedUsers.filter(
        (u) =>
          (u.department === 'Recruitment' || (u.departmentName || '').toLowerCase().includes('recruit')) &&
          (scope.tier === 'admin' ||
            scope.isGenericDemoLead ||
            scope.isGenericDemoManager ||
            scope.authorizedUserNames.has(u.name.trim().toLowerCase()) ||
            scope.authorizedUserIds.has(u.id))
      ),
    [allManagedUsers, scope]
  );
  const requirements = useMemo(
    () => filterRecruitmentJobs(allRequirements, scope),
    [allRequirements, scope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, scope, requirements),
    [allCandidates, scope, requirements]
  );
  const submissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, scope, requirements),
    [allSubmissions, scope, requirements]
  );
  const interviews = useMemo(
    () => filterRecruitmentInterviews(allInterviews, scope, submissions),
    [allInterviews, scope, submissions]
  );
  const offers = useMemo(
    () => filterRecruitmentOffers(allOffers, scope, submissions),
    [allOffers, scope, submissions]
  );
  const placements = useMemo(
    () => filterRecruitmentPlacements(allPlacements, scope, submissions),
    [allPlacements, scope, submissions]
  );
  const tasks = useMemo(
    () => filterRecruitmentTasks(allTasks, scope),
    [allTasks, scope]
  );

  const reports = [
    {name: 'Team Performance Report', count: managedUsers.length, onExport: () => { exportCsv(`tl-team-performance-${todayIso()}.csv`, managedUsers.map((u) => ({Name: u.name, Designation: u.designation || u.role, Status: u.status}))); recordReportExport('TL Team Performance Report', 'CSV'); }},
    {name: 'Recruiter-Wise Performance Report', count: submissions.length, onExport: () => { exportCsv(`tl-recruiter-performance-${todayIso()}.csv`, submissions.map((s) => ({Recruiter: s.recruiter, Candidate: s.candidateName, Job: s.reqCode, Status: s.status}))); recordReportExport('TL Recruiter Performance Report', 'CSV'); }},
    {name: 'Job-Wise Recruitment Report', count: requirements.length, onExport: () => { exportCsv(`tl-job-report-${todayIso()}.csv`, requirements.map((r) => ({Code: r.code, Title: r.title, Openings: r.openings, Status: r.status}))); recordReportExport('TL Job Recruitment Report', 'CSV'); }},
    {name: 'Candidate Pipeline Report', count: candidates.length, onExport: () => { exportCsv(`tl-pipeline-report-${todayIso()}.csv`, candidates.map((c) => ({Candidate: c.name, Title: c.title, Stage: c.stage, Owner: c.ownerRecruiter}))); recordReportExport('TL Candidate Pipeline Report', 'CSV'); }},
    {name: 'Submission Report', count: submissions.length, onExport: () => { exportCsv(`tl-submissions-${todayIso()}.csv`, submissions.map((s) => ({Candidate: s.candidateName, Job: s.reqCode, Recruiter: s.recruiter, Status: s.status}))); recordReportExport('TL Submission Report', 'CSV'); }},
    {name: 'Interview Report', count: interviews.length, onExport: () => { exportCsv(`tl-interviews-${todayIso()}.csv`, interviews.map((i) => ({Candidate: i.candidateName, Round: i.round, Date: i.date, Status: i.status, Outcome: i.outcome}))); recordReportExport('TL Interview Report', 'CSV'); }},
    {name: 'Offer Report', count: offers.length, onExport: () => { exportCsv(`tl-offers-${todayIso()}.csv`, offers.map((o) => ({Candidate: o.candidateName, Status: o.status, StartDate: o.startDate}))); recordReportExport('TL Offer Report', 'CSV'); }},
    {name: 'Placement Report', count: placements.length, onExport: () => { exportCsv(`tl-placements-${todayIso()}.csv`, placements.map((p) => ({Candidate: p.candidateName, Recruiter: p.recruiter, StartDate: p.startDate, Status: p.placementStatus || 'Active'}))); recordReportExport('TL Placement Report', 'CSV'); }},
    {name: 'Pending Task Report', count: tasks.filter((t) => !t.done).length, onExport: () => { exportCsv(`tl-pending-tasks-${todayIso()}.csv`, tasks.filter((t) => !t.done).map((t) => ({Task: t.title, Owner: t.owner, DueDate: t.dueDate, Priority: t.priority}))); recordReportExport('TL Pending Task Report', 'CSV'); }},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Team Lead · Reporting"
        title="Reports"
        subtitle="Export authorized team, recruiter, job, pipeline, submission, interview, offer, placement, and task CSV reports."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((r) => (
          <div key={r.name} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-900">{r.name}</div>
              <div className="text-xs text-slate-500 tabular-nums mt-0.5">{r.count} record(s)</div>
            </div>
            <button
              type="button"
              disabled={r.count === 0}
              onClick={r.onExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TeamLeadSettingsPage() {
  const {currentUser, loginHistory, activeSessions, logout, notify} = useAts();
  const [mfaEnabled, setMfaEnabled] = useState(true);
  const [prefs, setPrefs] = useState({
    jobAlerts: true,
    submissionAlerts: true,
    interviewAlerts: true,
    overdueReminders: true,
  });
  const [pw, setPw] = useState({current: '', next: ''});

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pw.next || pw.next.length < 6) {
      notify('New password must be at least 6 characters.', 'warning');
      return;
    }
    notify('Password updated successfully.', 'success');
    setPw({current: '', next: ''});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Account & Security"
        title="Team Lead Settings & Security"
        subtitle="Manage your profile, password, MFA, notification preferences, login history, and active sessions."
        action={
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
          >
            <LogOut className="w-3.5 h-3.5" /> Log Out
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Personal Profile</h3>
          <div className="text-xs space-y-2 text-slate-700">
            <div><span className="text-slate-500">Name:</span> <strong>{currentUser?.name}</strong></div>
            <div><span className="text-slate-500">Role:</span> {currentUser?.role}</div>
            <div><span className="text-slate-500">Email:</span> {currentUser?.email}</div>
            <div><span className="text-slate-500">Team:</span> {currentUser?.team}</div>
          </div>
          <form onSubmit={handlePasswordChange} className="pt-3 border-t border-slate-100 space-y-2.5">
            <div className="text-xs font-semibold text-slate-800">Change Password</div>
            <input type="password" placeholder="Current password" value={pw.current} onChange={(e) => setPw({...pw, current: e.target.value})} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            <input type="password" placeholder="New password" value={pw.next} onChange={(e) => setPw({...pw, next: e.target.value})} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
            <button type="submit" className="px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              Update Password
            </button>
          </form>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Multi-Factor Authentication
            </div>
            <input type="checkbox" checked={mfaEnabled} onChange={(e) => setMfaEnabled(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
          </div>
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="text-xs font-semibold text-slate-800">Notification Preferences</div>
            {([
              ['jobAlerts', 'Job assignment alerts'],
              ['submissionAlerts', 'Candidate submission alerts'],
              ['interviewAlerts', 'Interview schedule alerts'],
              ['overdueReminders', 'Overdue task reminders'],
            ] as const).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between text-xs text-slate-700">
                <span>{label}</span>
                <input type="checkbox" checked={prefs[k]} onChange={(e) => setPrefs({...prefs, [k]: e.target.checked})} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600" /> Active Sessions
          </h3>
          {activeSessions.filter((s) => s.active).length === 0 ? (
            <p className="text-xs text-slate-500">Only this current browser session is active.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {activeSessions.filter((s) => s.active).map((s) => (
                <div key={s.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{s.device}</div>
                    <div className="text-slate-500">{s.ipAddress} · {s.startedAt}</div>
                  </div>
                  <StatusText label="Active" tone="positive" />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Login History</h3>
          {loginHistory.length === 0 ? (
            <p className="text-xs text-slate-500">No login history recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs max-h-56 overflow-y-auto">
              {loginHistory.slice(0, 10).map((h) => (
                <div key={h.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-medium text-slate-900">{h.status} · {h.device}</div>
                    <div className="text-slate-500">{h.ipAddress}</div>
                  </div>
                  <span className="text-slate-400 tabular-nums">{h.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
