import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  FileCheck2,
  MessageSquare,
  Send,
  UserCheck,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {AnySectionId, JobRequirement} from '../../types/ats';
import {Modal, PageHeader, StatusText, statusTone} from '../shared/UIPrimitives';
import {RecruiterDiceCreditCard} from '../recruitment/DiceCreditWidgets';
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

export function RecruiterDashboard() {
  const {
    currentUser,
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
    addTeamMessage,
    notify,
  } = useAts();

  const [clarifyJob, setClarifyJob] = useState<JobRequirement | null>(null);
  const [clarifyMsg, setClarifyMsg] = useState('');

  const recScope = accessProfile.recruitmentScope;
  const assignedJobs = useMemo(
    () => filterRecruitmentJobs(requirements, recScope),
    [requirements, recScope]
  );
  const myCandidates = useMemo(
    () => filterRecruitmentCandidates(candidates, recScope, assignedJobs),
    [candidates, recScope, assignedJobs]
  );
  const mySubmissions = useMemo(
    () => filterRecruitmentSubmissions(submissions, recScope, assignedJobs),
    [submissions, recScope, assignedJobs]
  );
  const myInterviews = useMemo(
    () => filterRecruitmentInterviews(interviews, recScope, mySubmissions),
    [interviews, recScope, mySubmissions]
  );
  const myOffers = useMemo(
    () => filterRecruitmentOffers(offers, recScope, mySubmissions),
    [offers, recScope, mySubmissions]
  );
  const myPlacements = useMemo(
    () => filterRecruitmentPlacements(placements, recScope, mySubmissions),
    [placements, recScope, mySubmissions]
  );
  const myFollowUps = useMemo(
    () => filterRecruitmentFollowUps(followUps, recScope),
    [followUps, recScope]
  );
  const myTasks = useMemo(
    () => filterRecruitmentTasks(tasks, recScope),
    [tasks, recScope]
  );

  const stats = useMemo(() => {
    const today = todayIso();
    const myJobs = assignedJobs;
    const activeJobs = assignedJobs.filter(
      (r) => r.status === 'Open' || r.status === 'Pending Approval'
    ).length;
    const sourced = myCandidates.length;
    const shortlisted = myCandidates.filter(
      (c) => c.shortlisted || c.stage === 'Shortlisted'
    ).length;
    const contacted = myCandidates.filter(
      (c) => (c.communications || []).length > 0 || c.stage !== 'Sourced'
    ).length;
    const submitted = mySubmissions.length;
    const interviewsScheduled = myInterviews.filter(
      (i) => i.status === 'Scheduled' || i.status === 'Rescheduled'
    ).length;
    const interviewsCompleted = myInterviews.filter(
      (i) => i.status === 'Completed'
    ).length;
    const selected =
      myCandidates.filter((c) => c.stage === 'Offer' || c.stage === 'Placed').length +
      myOffers.length;
    const offersReleased = myOffers.length;
    const offersAccepted = myOffers.filter(
      (o) => o.status === 'Accepted' || o.candidateResponse === 'Accepted'
    ).length;
    const joined = myPlacements.filter(
      (p) => p.onboardingStatus === 'Completed' || p.onboardingStatus === 'Started'
    ).length;
    const pendingFollowUps = myFollowUps.filter(
      (f) => f.status !== 'Completed' && f.status !== 'Cancelled'
    ).length;
    const pendingTasks = myTasks.filter((t) => !t.done).length;
    const overdueTasks = myTasks.filter((t) => !t.done && t.dueDate < today).length;

    const subToInt = submitted > 0 ? Math.round((myInterviews.length / submitted) * 100) : 0;
    const intToSel = myInterviews.length > 0 ? Math.round((selected / myInterviews.length) * 100) : 0;
    const offerAccRate =
      offersReleased > 0 ? Math.round((offersAccepted / offersReleased) * 100) : 0;

    return {
      assignedJobs: myJobs.length,
      activeJobs,
      sourced,
      shortlisted,
      contacted,
      submitted,
      interviewsScheduled,
      interviewsCompleted,
      selected,
      offersReleased,
      offersAccepted,
      joined,
      placements: myPlacements.length,
      pendingFollowUps,
      pendingTasks,
      overdueTasks,
      subToInt,
      intToSel,
      offerAccRate,
    };
  }, [assignedJobs, myCandidates, mySubmissions, myInterviews, myOffers, myPlacements, myFollowUps, myTasks]);

  const kpis: {
    label: string;
    value: number;
    target: AnySectionId;
    accent: string;
    icon: React.ComponentType<{className?: string}>;
  }[] = [
    {label: 'My Assigned Jobs', value: stats.assignedJobs, target: 'my-requirements', accent: 'text-slate-900', icon: Briefcase},
    {label: 'Active Jobs', value: stats.activeJobs, target: 'my-requirements', accent: 'text-indigo-700', icon: Briefcase},
    {label: 'Candidates Sourced', value: stats.sourced, target: 'my-candidates', accent: 'text-sky-700', icon: Users},
    {label: 'Candidates Shortlisted', value: stats.shortlisted, target: 'candidate-pipeline', accent: 'text-indigo-700', icon: UserCheck},
    {label: 'Candidates Contacted', value: stats.contacted, target: 'my-candidates', accent: 'text-slate-900', icon: MessageSquare},
    {label: 'Candidates Submitted', value: stats.submitted, target: 'my-submissions', accent: 'text-violet-700', icon: Send},
    {label: 'Interviews Scheduled', value: stats.interviewsScheduled, target: 'interview-management', accent: 'text-indigo-700', icon: Video},
    {label: 'Interviews Completed', value: stats.interviewsCompleted, target: 'interview-management', accent: 'text-emerald-700', icon: CheckCircle2},
    {label: 'Candidates Selected', value: stats.selected, target: 'offered-candidates', accent: 'text-emerald-700', icon: UserCheck},
    {label: 'Offers Released', value: stats.offersReleased, target: 'offered-candidates', accent: 'text-amber-700', icon: FileCheck2},
    {label: 'Offers Accepted', value: stats.offersAccepted, target: 'offered-candidates', accent: 'text-emerald-700', icon: CheckCircle2},
    {label: 'Candidates Joined', value: stats.joined, target: 'my-placements', accent: 'text-emerald-700', icon: UserPlus},
    {label: 'Total Placements', value: stats.placements, target: 'my-placements', accent: 'text-emerald-700', icon: UserCheck},
    {label: 'Pending Follow-ups', value: stats.pendingFollowUps, target: 'follow-ups', accent: 'text-rose-700', icon: Clock},
    {label: 'Pending Tasks', value: stats.pendingTasks, target: 'my-tasks', accent: 'text-amber-700', icon: CheckSquare},
    {label: 'Overdue Tasks', value: stats.overdueTasks, target: 'my-tasks', accent: 'text-rose-700', icon: AlertTriangle},
  ];

  const handleClarification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clarifyJob || !clarifyMsg.trim()) return;
    addTeamMessage({
      id: `tm-clar-${Date.now()}`,
      type: 'Message',
      recipient: clarifyJob.assignedTeamLead || 'Team Lead',
      subject: `Clarification needed: ${clarifyJob.code} — ${clarifyJob.title}`,
      body: clarifyMsg.trim(),
      sender: currentUser?.name || 'Recruiter',
      sentAt: `${todayIso()} ${new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}`,
    });
    notify('Clarification request sent to Team Lead', 'success');
    setClarifyJob(null);
    setClarifyMsg('');
  };

  const upcomingInterviews = myInterviews
    .filter((i) => i.status === 'Scheduled' || i.status === 'Rescheduled')
    .slice(0, 5);
  const dueFollowUps = myFollowUps
    .filter((f) => f.status !== 'Completed' && f.status !== 'Cancelled')
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Recruiter Workspace · Daily Execution"
        title="Recruiter Dashboard"
        subtitle="Track your assigned jobs, sourcing pipeline, submissions, interviews, offers, placements, and daily tasks."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSection('dice-search')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              Resume Search
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('add-candidate')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add / Parse Candidate
            </button>
          </div>
        }
      />

      {/* Dice Credit Balance Summary */}
      <RecruiterDiceCreditCard />

      {/* 16 Personal Recruitment KPIs */}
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

      {/* Overdue Alert */}
      {stats.overdueTasks > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-center justify-between gap-3 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              You have <strong>{stats.overdueTasks} overdue task(s)</strong> requiring action today.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('my-tasks')}
            className="font-semibold text-rose-800 underline shrink-0"
          >
            Open Tasks
          </button>
        </div>
      )}

      {/* Personal Conversion Ratios */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Submission → Interview</div>
            <div className="text-xl font-bold text-indigo-700 tabular-nums mt-0.5">{stats.subToInt}%</div>
          </div>
          <Send className="w-5 h-5 text-indigo-400" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Interview → Selection</div>
            <div className="text-xl font-bold text-violet-700 tabular-nums mt-0.5">{stats.intToSel}%</div>
          </div>
          <Video className="w-5 h-5 text-violet-400" />
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500">Offer Acceptance Rate</div>
            <div className="text-xl font-bold text-emerald-700 tabular-nums mt-0.5">{stats.offerAccRate}%</div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
        </div>
      </div>

      {/* Assigned Jobs + Today's Interviews / Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-900">My Assigned Jobs</h2>
            <button
              type="button"
              onClick={() => setActiveSection('my-requirements')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-800"
            >
              View All
            </button>
          </div>
          {assignedJobs.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No jobs assigned to you yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
                  <tr>
                    <th className="py-2.5 px-3">Job</th>
                    <th className="py-2.5 px-3">Client</th>
                    <th className="py-2.5 px-3 text-center">Openings</th>
                    <th className="py-2.5 px-3">Priority</th>
                    <th className="py-2.5 px-3 text-right">Team Lead</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {assignedJobs.slice(0, 6).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{r.title}</div>
                        <div className="text-slate-500">{r.code} · {r.location}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700">{r.client}</td>
                      <td className="py-2.5 px-3 text-center font-semibold tabular-nums">{r.openings}</td>
                      <td className="py-2.5 px-3">
                        <StatusText label={r.priority} tone={statusTone(r.priority)} />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setClarifyJob(r)}
                          className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          Ask TL
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-500" /> Upcoming Interviews
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('interview-management')}
                className="text-xs font-medium text-indigo-600"
              >
                All
              </button>
            </div>
            {upcomingInterviews.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No upcoming interviews scheduled.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {upcomingInterviews.map((iv) => (
                  <div key={iv.id} className="py-2">
                    <div className="font-semibold text-slate-900">{iv.candidateName}</div>
                    <div className="text-slate-500">{iv.round} · {iv.date} {iv.time}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-rose-500" /> Pending Follow-ups
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('follow-ups')}
                className="text-xs font-medium text-indigo-600"
              >
                All
              </button>
            </div>
            {dueFollowUps.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No pending follow-ups.</p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {dueFollowUps.map((f) => (
                  <div key={f.id} className="py-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">{f.person}</div>
                      <div className="text-slate-500 truncate">{f.title} · {f.dueDate}</div>
                    </div>
                    <StatusText label={f.status} tone={statusTone(f.status)} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(clarifyJob)}
        onClose={() => setClarifyJob(null)}
        title={`Request Clarification — ${clarifyJob?.code || ''}`}
        subtitle={`Send a quick question to your Team Lead regarding ${clarifyJob?.title || ''}.`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleClarification} className="space-y-3">
          <textarea
            required
            rows={4}
            value={clarifyMsg}
            onChange={(e) => setClarifyMsg(e.target.value)}
            placeholder="Ask about must-have skills, work mode flexibility, rate cap, or interview feedback..."
            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setClarifyJob(null)}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
            >
              Send to Team Lead
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
