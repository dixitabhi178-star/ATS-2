import React, {useEffect, useMemo, useState} from 'react';
import {
  BarChart3,
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Clock,
  GitBranch,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Power,
  Send,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {JobRequirement, ManagedUser, TaskRecord, TeamAttendanceRecord, TeamMessageRecord} from '../../types/ats';
import {EmptyState, Modal, PageHeader, StatusText, statusTone} from '../shared/UIPrimitives';
import {
  filterRecruitmentCandidates,
  filterRecruitmentInterviews,
  filterRecruitmentJobs,
  filterRecruitmentOffers,
  filterRecruitmentPlacements,
  filterRecruitmentSubmissions,
  filterRecruitmentTasks,
} from '../../utils/recruitmentAccessControl';

type TeamTabId =
  | 'overview'
  | 'hierarchy'
  | 'members'
  | 'jobs'
  | 'candidates'
  | 'tasks'
  | 'performance'
  | 'attendance'
  | 'communication';

const HIERARCHY_ORDER = [
  'Recruitment Manager',
  'Assistant Recruitment Manager',
  'Recruitment Team Lead',
  'Senior Recruiter',
  'Recruiter',
  'Junior Recruiter',
  'Recruitment Trainee',
];

const TABS: {id: TeamTabId; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'overview', label: '2.1 Team Overview', icon: LayoutDashboard},
  {id: 'members', label: '2.3 Members', icon: Users},
  {id: 'jobs', label: '2.4 Job Assignment', icon: Briefcase},
  {id: 'candidates', label: '2.5 Candidates', icon: UserPlus},
  {id: 'tasks', label: '2.6 Team Tasks', icon: CheckSquare},
  {id: 'performance', label: '2.7 Performance', icon: BarChart3},
];

const todayIso = () => new Date().toISOString().slice(0, 10);
const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';

export function MyTeamWorkspace({
  initialTab,
  hideTabBar = false,
}: {
  initialTab?: TeamTabId;
  hideTabBar?: boolean;
}) {
  const {
    managedUsers: allManagedUsers,
    requirements: allRequirements,
    candidates: allCandidates,
    submissions: allSubmissions,
    interviews: allInterviews,
    offers: allOffers,
    placements: allPlacements,
    tasks: allTasks,
    teamAttendance,
    teamMessages,
    currentUser,
    accessProfile,
    addManagedUser,
    updateManagedUser,
    updateRequirement,
    updateCandidateProfile,
    addTask,
    toggleTask,
    deleteTask,
    addTeamMessage,
    updateAttendanceStatus,
  } = useAts();
  const scope = accessProfile.recruitmentScope;
  const managedUsers = useMemo(
    () =>
      allManagedUsers.filter(
        (u) =>
          u.department === 'Recruitment' &&
          (scope.tier === 'admin' ||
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

  const [tab, setTab] = useState<TeamTabId>(initialTab || 'overview');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [msgModalOpen, setMsgModalOpen] = useState(false);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    phone: '',
    designation: 'Recruiter',
    reportingManager: 'David Morales',
    status: 'Active' as ManagedUser['status'],
  });
  const [taskForm, setTaskForm] = useState({
    title: '',
    category: 'Sourcing' as TaskRecord['category'],
    owner: '',
    dueDate: todayIso(),
    priority: 'High' as TaskRecord['priority'],
  });
  const [msgForm, setMsgForm] = useState({
    type: 'Announcement' as TeamMessageRecord['type'],
    recipient: 'All Recruitment Team',
    subject: '',
    body: '',
  });
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  const teamMembers = useMemo(
    () =>
      managedUsers.filter(
        (u) => u.department === 'Recruitment' || (u.departmentName || '').toLowerCase().includes('recruit')
      ),
    [managedUsers]
  );

  const memberNames = teamMembers.map((m) => m.name);
  const onLeaveCount = teamAttendance.filter((a) => a.status === 'On Leave').length;

  const overviewStats = [
    {label: 'Total Team Members', value: teamMembers.length, accent: 'text-slate-900'},
    {label: 'Total Team Leads', value: teamMembers.filter((m) => (m.designation || '').toLowerCase().includes('team lead')).length, accent: 'text-indigo-700'},
    {label: 'Total Recruiters', value: teamMembers.filter((m) => (m.designation || m.role).toLowerCase().includes('recruiter')).length, accent: 'text-sky-700'},
    {label: 'Active Recruiters', value: teamMembers.filter((m) => m.status === 'Active' && (m.designation || m.role).toLowerCase().includes('recruiter')).length, accent: 'text-emerald-700'},
    {label: 'Inactive Recruiters', value: teamMembers.filter((m) => m.status !== 'Active').length, accent: 'text-rose-700'},
    {label: 'Recruiters on Leave', value: onLeaveCount, accent: 'text-amber-700'},
    {label: 'Total Jobs Assigned', value: requirements.length, accent: 'text-slate-900'},
    {label: 'Total Candidates Sourced', value: candidates.length, accent: 'text-sky-700'},
    {label: 'Total Candidates Submitted', value: submissions.length, accent: 'text-indigo-700'},
    {label: 'Total Interviews', value: interviews.length, accent: 'text-violet-700'},
    {label: 'Total Placements', value: placements.length, accent: 'text-emerald-700'},
  ];

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberForm.name.trim() || !memberForm.email.trim()) return;
    addManagedUser({
      id: `usr-${Date.now()}`,
      employeeCode: `EMP-${String(Date.now()).slice(-3)}`,
      name: memberForm.name.trim(),
      email: memberForm.email.trim().toLowerCase(),
      phone: memberForm.phone.trim(),
      password: 'Password@123',
      role: memberForm.designation.includes('Manager')
        ? 'Recruitment Manager'
        : memberForm.designation.includes('Lead')
        ? 'Team Lead'
        : 'Recruiter',
      roleId: memberForm.designation.includes('Lead') ? 'role-tl' : 'role-rec',
      department: 'Recruitment',
      departmentName: 'Recruitment',
      designation: memberForm.designation,
      reportingManager: memberForm.reportingManager,
      status: memberForm.status,
      createdAt: todayIso(),
    });
    setAddMemberOpen(false);
    setMemberForm({name: '', email: '', phone: '', designation: 'Recruiter', reportingManager: 'David Morales', status: 'Active'});
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    addTask({
      id: `tsk-${Date.now()}`,
      title: taskForm.title.trim(),
      category: taskForm.category,
      dueDate: taskForm.dueDate,
      priority: taskForm.priority,
      done: false,
      owner: taskForm.owner || memberNames[0] || currentUser?.name || 'Recruitment Manager',
    });
    setTaskModalOpen(false);
    setTaskForm({title: '', category: 'Sourcing', owner: '', dueDate: todayIso(), priority: 'High'});
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgForm.subject.trim()) return;
    addTeamMessage({
      id: `tm-${Date.now()}`,
      type: msgForm.type,
      recipient: msgForm.recipient,
      subject: msgForm.subject.trim(),
      body: msgForm.body.trim(),
      sender: currentUser?.name || 'Recruitment Manager',
      sentAt: `${todayIso()} ${new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}`,
    });
    setMsgModalOpen(false);
    setMsgForm({type: 'Announcement', recipient: 'All Recruitment Team', subject: '', body: ''});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Recruitment Manager · Department Operations"
        title="My Team"
        subtitle="Manage team hierarchy, assignments, candidate ownership, tasks, performance, attendance, and team communications."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setTaskModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Task
            </button>
            <button
              type="button"
              onClick={() => setMsgModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              <Send className="w-3.5 h-3.5" /> Message Team
            </button>
            <button
              type="button"
              onClick={() => setAddMemberOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Member
            </button>
          </div>
        }
      />

      {!hideTabBar && (
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      )}

      {/* 2.1 Team Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {overviewStats.map((s) => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] font-medium text-slate-500">{s.label}</div>
              <div className={`text-2xl font-bold mt-1.5 tabular-nums ${s.accent}`}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* 2.2 Team Structure & 7-Tier Reporting Hierarchy */}
      {tab === 'hierarchy' && (
        <div className="space-y-3">
          {HIERARCHY_ORDER.map((des, idx) => {
            const members = teamMembers.filter(
              (m) => (m.designation || m.role).toLowerCase() === des.toLowerCase()
            );
            return (
              <div
                key={des}
                className="bg-white border border-slate-200 rounded-xl p-4"
                style={{marginLeft: `${Math.min(idx, 5) * 16}px`}}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-indigo-100 text-indigo-800 text-[11px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{des}</span>
                  </div>
                  <span className="text-xs text-slate-500 tabular-nums">{members.length} member(s)</span>
                </div>
                {members.length === 0 ? (
                  <p className="text-xs text-slate-400">No team members currently in this designation.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {members.map((m) => (
                      <div key={m.id} className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                        <div className="font-semibold text-slate-900">{m.name}</div>
                        <div className="text-slate-500">
                          Reports to: {m.reportingManager || 'Top Management'} ·{' '}
                          <span className={m.status === 'Active' ? 'text-emerald-700' : 'text-rose-700'}>
                            {m.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 2.3 Team Member Management */}
      {tab === 'members' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[860px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
              <tr>
                <th className="py-3 px-4">Member / ID</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Reporting Manager</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teamMembers.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{m.name}</div>
                    <div className="text-slate-500">{m.employeeCode || '—'} · {m.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={m.designation || m.role}
                      onChange={(e) => updateManagedUser(m.id, {designation: e.target.value})}
                      className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
                    >
                      {HIERARCHY_ORDER.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={m.reportingManager || ''}
                      onChange={(e) => updateManagedUser(m.id, {reportingManager: e.target.value})}
                      className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
                    >
                      <option value="">Unassigned</option>
                      {memberNames.filter((n) => n !== m.name).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{m.departmentName || m.department}</td>
                  <td className="py-3 px-4"><StatusText label={m.status} tone={statusTone(m.status)} /></td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        updateManagedUser(m.id, {status: m.status === 'Active' ? 'Inactive' : 'Active'})
                      }
                      className={`p-1.5 rounded-md ${
                        m.status === 'Active'
                          ? 'text-amber-600 hover:bg-amber-50'
                          : 'text-emerald-600 hover:bg-emerald-50'
                      }`}
                      title={m.status === 'Active' ? 'Deactivate Member' : 'Activate Member'}
                    >
                      <Power className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 2.4 Team Job Assignment */}
      {tab === 'jobs' && (
        requirements.length === 0 ? (
          <EmptyState title="No jobs available" description="Add job requirements under My Jobs or Client Management – POC to assign them to your team." />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[920px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <tr>
                  <th className="py-3 px-4">Job / Client</th>
                  <th className="py-3 px-4">Team Lead</th>
                  <th className="py-3 px-4">Recruiter</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requirements.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{r.title}</div>
                      <div className="text-slate-500">{r.code} · {r.client}</div>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={r.assignedTeamLead || ''}
                        onChange={(e) => updateRequirement(r.id, {assignedTeamLead: e.target.value})}
                        className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                      >
                        <option value="">Unassigned</option>
                        {memberNames.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={r.assignedRecruiter || ''}
                        onChange={(e) => updateRequirement(r.id, {assignedRecruiter: e.target.value, assignedRecruiters: [e.target.value]})}
                        className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                      >
                        <option value="">Unassigned</option>
                        {memberNames.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={r.priority}
                        onChange={(e) => updateRequirement(r.id, {priority: e.target.value as JobRequirement['priority']})}
                        className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                      >
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Normal">Normal</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="date"
                        value={r.expectedClosureDate || ''}
                        onChange={(e) => updateRequirement(r.id, {expectedClosureDate: e.target.value})}
                        className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                      />
                    </td>
                    <td className="py-3 px-4"><StatusText label={r.status} tone={statusTone(r.status)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* 2.5 Team Candidate Management */}
      {tab === 'candidates' && (
        candidates.length === 0 ? (
          <EmptyState title="No team candidates yet" description="Source or add candidates under Candidates or Resume Search to assign and transfer ownership." />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[780px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Assigned Recruiter</th>
                  <th className="py-3 px-4">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {candidates.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-slate-500">{c.title} · {c.email}</div>
                    </td>
                    <td className="py-3 px-4"><StatusText label={c.stage} tone={statusTone(c.stage)} /></td>
                    <td className="py-3 px-4">
                      <select
                        value={c.ownerRecruiter || ''}
                        onChange={(e) => updateCandidateProfile(c.id, {ownerRecruiter: e.target.value})}
                        className="text-xs border border-slate-200 rounded px-2 py-1 bg-white"
                      >
                        <option value="">Unassigned</option>
                        {memberNames.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </td>
                    <td className="py-3 px-4 uppercase text-slate-500">{c.boardSource}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* 2.6 Team Task Management */}
      {tab === 'tasks' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[820px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
              <tr>
                <th className="py-3 px-4">Task</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Manager Remarks</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => {
                const overdue = !t.done && t.dueDate < todayIso();
                return (
                  <tr key={t.id} className={overdue ? 'bg-rose-50/40' : ''}>
                    <td className="py-3 px-4">
                      <div className={`font-semibold ${t.done ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {t.title}
                      </div>
                      <div className="text-slate-500">{t.category}{overdue ? ' · Overdue' : ''}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{t.owner}</td>
                    <td className="py-3 px-4 tabular-nums text-slate-600">{t.dueDate}</td>
                    <td className="py-3 px-4"><StatusText label={t.priority} tone={statusTone(t.priority)} /></td>
                    <td className="py-3 px-4">
                      <input
                        value={remarks[t.id] || ''}
                        onChange={(e) => setRemarks({...remarks, [t.id]: e.target.value})}
                        placeholder="Add remark..."
                        className="text-xs border border-slate-200 rounded px-2 py-1 w-44"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleTask(t.id)}
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md"
                          title={t.done ? 'Reopen' : 'Mark Completed'}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(t.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 2.7 Team Performance */}
      {tab === 'performance' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[960px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
              <tr>
                <th className="py-3 px-4">Team Member</th>
                <th className="py-3 px-3 text-center">Jobs</th>
                <th className="py-3 px-3 text-center">Closed</th>
                <th className="py-3 px-3 text-center">Sourced</th>
                <th className="py-3 px-3 text-center">Submitted</th>
                <th className="py-3 px-3 text-center">Interviews</th>
                <th className="py-3 px-3 text-center">Offers</th>
                <th className="py-3 px-3 text-center">Placements</th>
                <th className="py-3 px-3 text-right">Fulfilment</th>
                <th className="py-3 px-3 text-right">Sub→Int</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teamMembers.map((m) => {
                const jobs = requirements.filter(
                  (r) =>
                    r.assignedRecruiter === m.name ||
                    r.assignedTeamLead === m.name ||
                    r.accountManager === m.name ||
                    r.assignedRecruiters?.includes(m.name)
                );
                const closed = jobs.filter((j) => j.status === 'Closed').length;
                const sourced = candidates.filter((c) => c.ownerRecruiter === m.name).length;
                const subs = submissions.filter((s) => s.recruiter === m.name).length;
                const ivs = interviews.filter((i) => i.recruiterName === m.name).length;
                const offs = offers.filter((o) => o.status === 'Extended' || o.status === 'Accepted').length;
                const plcs = placements.filter((p) => p.recruiter === m.name || p.salesRep === m.name).length;
                const fulfilment = jobs.length > 0 ? Math.round((closed / jobs.length) * 100) : 0;
                const subToInt = subs > 0 ? Math.round((ivs / subs) * 100) : 0;
                return (
                  <tr key={m.id}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{m.name}</div>
                      <div className="text-slate-500">{m.designation || m.role}</div>
                    </td>
                    <td className="py-3 px-3 text-center tabular-nums">{jobs.length}</td>
                    <td className="py-3 px-3 text-center tabular-nums">{closed}</td>
                    <td className="py-3 px-3 text-center tabular-nums">{sourced}</td>
                    <td className="py-3 px-3 text-center tabular-nums">{subs}</td>
                    <td className="py-3 px-3 text-center tabular-nums">{ivs}</td>
                    <td className="py-3 px-3 text-center tabular-nums">{offs}</td>
                    <td className="py-3 px-3 text-center tabular-nums font-semibold text-emerald-700">{plcs}</td>
                    <td className="py-3 px-3 text-right tabular-nums text-indigo-700 font-semibold">{fulfilment}%</td>
                    <td className="py-3 px-3 text-right tabular-nums text-slate-700">{subToInt}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 2.8 Team Attendance & Availability */}
      {tab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[780px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
              <tr>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4">Check-in</th>
                <th className="py-3 px-4">Hours</th>
                <th className="py-3 px-4">Availability Status</th>
                <th className="py-3 px-4">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {teamMembers.map((m) => {
                const rec = teamAttendance.find((a) => a.memberId === m.id);
                const status = rec?.status || (m.status === 'Active' ? 'Present' : 'Absent');
                return (
                  <tr key={m.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 px-4 text-slate-600">{m.designation || m.role}</td>
                    <td className="py-3 px-4 tabular-nums text-slate-600">{rec?.checkIn || '—'}</td>
                    <td className="py-3 px-4 tabular-nums text-slate-600">{rec?.workingHours ? `${rec.workingHours}h` : '—'}</td>
                    <td className="py-3 px-4">
                      <select
                        value={status}
                        onChange={(e) =>
                          updateAttendanceStatus(
                            m.id,
                            m.name,
                            m.designation || m.role,
                            e.target.value as TeamAttendanceRecord['status']
                          )
                        }
                        className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
                      >
                        <option value="Present">Present</option>
                        <option value="Remote">Remote</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Absent">Absent</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{rec?.leaveNote || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 2.9 Team Communication */}
      {tab === 'communication' && (
        <div className="space-y-3">
          {teamMessages.length === 0 ? (
            <EmptyState
              title="No team messages yet"
              description="Send announcements, share job requirements, task reminders, or training updates with your team."
              actionLabel="Message Team"
              onAction={() => setMsgModalOpen(true)}
            />
          ) : (
            teamMessages.map((msg) => (
              <div key={msg.id} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      [{msg.type}] {msg.subject}
                    </div>
                    <div className="text-xs text-slate-500">
                      To: {msg.recipient} · From: {msg.sender}
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums">{msg.sentAt}</span>
                </div>
                <p className="text-xs text-slate-700 mt-2">{msg.body}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Modals */}
      <Modal open={addMemberOpen} onClose={() => setAddMemberOpen(false)} title="Add Recruitment Team Member" maxWidth="max-w-lg">
        <form onSubmit={handleAddMember} className="space-y-3">
          <Field label="Full Name *">
            <input required value={memberForm.name} onChange={(e) => setMemberForm({...memberForm, name: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Email *">
            <input required type="email" value={memberForm.email} onChange={(e) => setMemberForm({...memberForm, email: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Phone">
            <input value={memberForm.phone} onChange={(e) => setMemberForm({...memberForm, phone: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Designation">
            <select value={memberForm.designation} onChange={(e) => setMemberForm({...memberForm, designation: e.target.value})} className={inputCls}>
              {HIERARCHY_ORDER.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Reporting Manager">
            <select value={memberForm.reportingManager} onChange={(e) => setMemberForm({...memberForm, reportingManager: e.target.value})} className={inputCls}>
              {memberNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddMemberOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg">Add Member</button>
          </div>
        </form>
      </Modal>

      <Modal open={taskModalOpen} onClose={() => setTaskModalOpen(false)} title="Assign Team Task" maxWidth="max-w-lg">
        <form onSubmit={handleCreateTask} className="space-y-3">
          <Field label="Task Title *">
            <input required value={taskForm.title} onChange={(e) => setTaskForm({...taskForm, title: e.target.value})} className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select value={taskForm.category} onChange={(e) => setTaskForm({...taskForm, category: e.target.value as TaskRecord['category']})} className={inputCls}>
                <option value="Sourcing">Sourcing</option>
                <option value="Screening">Screening</option>
                <option value="Submittal">Submittal</option>
                <option value="Client">Client</option>
                <option value="Admin">Admin</option>
              </select>
            </Field>
            <Field label="Priority">
              <select value={taskForm.priority} onChange={(e) => setTaskForm({...taskForm, priority: e.target.value as TaskRecord['priority']})} className={inputCls}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Assign To">
              <select value={taskForm.owner} onChange={(e) => setTaskForm({...taskForm, owner: e.target.value})} className={inputCls}>
                {memberNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
            <Field label="Due Date">
              <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({...taskForm, dueDate: e.target.value})} className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTaskModalOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg">Assign Task</button>
          </div>
        </form>
      </Modal>

      <Modal open={msgModalOpen} onClose={() => setMsgModalOpen(false)} title="Send Team Communication" maxWidth="max-w-lg">
        <form onSubmit={handleSendMessage} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Message Type">
              <select value={msgForm.type} onChange={(e) => setMsgForm({...msgForm, type: e.target.value as TeamMessageRecord['type']})} className={inputCls}>
                <option value="Message">Message</option>
                <option value="Announcement">Announcement</option>
                <option value="Job Share">Job Share</option>
                <option value="Update">Update</option>
                <option value="Task Reminder">Task Reminder</option>
                <option value="Training">Training</option>
              </select>
            </Field>
            <Field label="Recipient">
              <select value={msgForm.recipient} onChange={(e) => setMsgForm({...msgForm, recipient: e.target.value})} className={inputCls}>
                <option value="All Recruitment Team">All Recruitment Team</option>
                {memberNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Subject *">
            <input required value={msgForm.subject} onChange={(e) => setMsgForm({...msgForm, subject: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Message Body">
            <textarea rows={3} value={msgForm.body} onChange={(e) => setMsgForm({...msgForm, body: e.target.value})} className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMsgModalOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg">Send</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Field({label, children}: {label: string; children: React.ReactNode}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
