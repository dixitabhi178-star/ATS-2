import React, {useMemo, useState} from 'react';
import {
  Briefcase,
  CheckCircle2,
  CheckSquare,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Send,
  Users,
  XCircle,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {TaskRecord, TeamMessageRecord} from '../../types/ats';
import {EmptyState, Modal, PageHeader, StatusText, statusTone} from '../shared/UIPrimitives';
import {
  filterRecruitmentJobs,
  filterRecruitmentSubmissions,
  filterRecruitmentTasks,
} from '../../utils/recruitmentAccessControl';

const todayIso = () => new Date().toISOString().slice(0, 10);
const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';

export function TeamLeadTeamPage() {
  const {
    managedUsers,
    requirements: allRequirements,
    submissions: allSubmissions,
    tasks: allTasks,
    teamAttendance,
    teamMessages,
    currentUser,
    accessProfile,
    updateRequirement,
    updateSubmissionStatus,
    addTask,
    addTeamMessage,
  } = useAts();
  const scope = accessProfile.recruitmentScope;
  const requirements = useMemo(
    () => filterRecruitmentJobs(allRequirements, scope),
    [allRequirements, scope]
  );
  const submissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, scope, requirements),
    [allSubmissions, scope, requirements]
  );
  const tasks = useMemo(
    () => filterRecruitmentTasks(allTasks, scope),
    [allTasks, scope]
  );

  const [tab, setTab] = useState<'recruiters' | 'workload' | 'submissions' | 'updates'>('recruiters');
  const [taskModal, setTaskModal] = useState(false);
  const [msgModal, setMsgModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    owner: '',
    dueDate: todayIso(),
    priority: 'High' as TaskRecord['priority'],
    category: 'Sourcing' as TaskRecord['category'],
  });
  const [msgForm, setMsgForm] = useState({
    type: 'Announcement' as TeamMessageRecord['type'],
    recipient: 'Assigned Recruiters',
    subject: '',
    body: '',
  });

  const recruiters = useMemo(
    () =>
      managedUsers.filter(
        (u) =>
          (u.department === 'Recruitment' || (u.departmentName || '').toLowerCase().includes('recruit')) &&
          `${u.designation || ''} ${u.role}`.toLowerCase().includes('recruiter') &&
          (scope.tier === 'admin' ||
            scope.isGenericDemoLead ||
            scope.isGenericDemoManager ||
            scope.authorizedUserNames.has(u.name.trim().toLowerCase()) ||
            scope.authorizedUserIds.has(u.id))
      ),
    [managedUsers, scope]
  );

  const recruiterNames = recruiters.map((r) => r.name);

  const handleAssignTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    addTask({
      id: `tsk-${Date.now()}`,
      title: taskForm.title.trim(),
      category: taskForm.category,
      dueDate: taskForm.dueDate,
      priority: taskForm.priority,
      done: false,
      owner: taskForm.owner || recruiterNames[0] || 'Recruiter',
    });
    setTaskModal(false);
    setTaskForm({title: '', owner: '', dueDate: todayIso(), priority: 'High', category: 'Sourcing'});
  };

  const handleSendUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgForm.subject.trim()) return;
    addTeamMessage({
      id: `tm-${Date.now()}`,
      type: msgForm.type,
      recipient: msgForm.recipient,
      subject: msgForm.subject.trim(),
      body: msgForm.body.trim(),
      sender: currentUser?.name || 'Team Lead',
      sentAt: `${todayIso()} ${new Date().toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'})}`,
    });
    setMsgModal(false);
    setMsgForm({type: 'Announcement', recipient: 'Assigned Recruiters', subject: '', body: ''});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Team Lead · Team Operations"
        title="My Team"
        subtitle="Monitor assigned recruiters, availability, workload, job assignments, task deadlines, submission reviews, and team updates."
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setTaskModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Task
            </button>
            <button
              type="button"
              onClick={() => setMsgModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Send className="w-3.5 h-3.5" /> Team Update
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {[
          {id: 'recruiters' as const, label: 'Assigned Recruiters', icon: Users},
          {id: 'workload' as const, label: 'Job Assignment & Workload', icon: Briefcase},
          {id: 'submissions' as const, label: 'Review Submissions', icon: CheckSquare},
          {id: 'updates' as const, label: 'Announcements & Updates', icon: MessageSquare},
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                tab === t.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'recruiters' && (
        recruiters.length === 0 ? (
          <EmptyState title="No recruiters assigned" description="Recruiters reporting to you will appear here." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recruiters.map((r) => {
              const att = teamAttendance.find((a) => a.memberId === r.id);
              const assignedTasks = tasks.filter((t) => t.owner === r.name && !t.done).length;
              return (
                <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.designation || r.role} · {r.employeeCode || '—'}</div>
                    </div>
                    <StatusText label={att?.status || r.status} tone={statusTone(att?.status || r.status)} />
                  </div>
                  <div className="space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-slate-400" /> {r.email}</div>
                    <div className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-slate-400" /> {r.phone || '—'}</div>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Pending Tasks</span>
                    <span className="font-semibold tabular-nums text-indigo-700">{assignedTasks}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === 'workload' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[780px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
              <tr>
                <th className="py-3 px-4">Job</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Openings</th>
                <th className="py-3 px-4">Assign / Reassign Recruiter</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requirements.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{r.title}</div>
                    <div className="text-slate-500">{r.code}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{r.client}</td>
                  <td className="py-3 px-4 tabular-nums font-semibold">{r.openings}</td>
                  <td className="py-3 px-4">
                    <select
                      value={r.assignedRecruiter || ''}
                      onChange={(e) =>
                        updateRequirement(r.id, {
                          assignedRecruiter: e.target.value,
                          assignedRecruiters: e.target.value ? [e.target.value] : [],
                        })
                      }
                      className="text-xs border border-slate-200 rounded-lg px-2 py-1 bg-white"
                    >
                      <option value="">Unassigned</option>
                      {recruiterNames.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </td>
                  <td className="py-3 px-4"><StatusText label={r.status} tone={statusTone(r.status)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'submissions' && (
        submissions.length === 0 ? (
          <EmptyState title="No submissions to review" description="Recruiter submissions will appear here for Team Lead verification and approval." />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[820px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Job / Client</th>
                  <th className="py-3 px-4">Recruiter</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{s.candidateName}</td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800">{s.reqCode} · {s.reqTitle}</div>
                      <div className="text-slate-500">{s.client}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{s.recruiter}</td>
                    <td className="py-3 px-4"><StatusText label={s.status} tone={statusTone(s.status)} /></td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateSubmissionStatus(
                              s.id,
                              'Submitted to Sales',
                              'Approved by Team Lead — forwarded to Sales Dashboard'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSubmissionStatus(s.id, 'Rejected', 'Returned for correction')}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-rose-700 bg-rose-50 rounded-md hover:bg-rose-100"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Return
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {tab === 'updates' && (
        <div className="space-y-3">
          {teamMessages.length === 0 ? (
            <EmptyState title="No announcements yet" description="Post updates, reminders, or job priorities for your assigned recruiters." />
          ) : (
            teamMessages.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">[{m.type}] {m.subject}</div>
                    <div className="text-xs text-slate-500">To: {m.recipient} · From: {m.sender}</div>
                  </div>
                  <span className="text-[11px] text-slate-400 tabular-nums">{m.sentAt}</span>
                </div>
                <p className="text-xs text-slate-700 mt-2">{m.body}</p>
              </div>
            ))
          )}
        </div>
      )}

      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Assign Task to Recruiter" maxWidth="max-w-lg">
        <form onSubmit={handleAssignTask} className="space-y-3">
          <Field label="Task Title *">
            <input required value={taskForm.title} onChange={(e) => setTaskForm({...taskForm, title: e.target.value})} className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Recruiter">
              <select value={taskForm.owner} onChange={(e) => setTaskForm({...taskForm, owner: e.target.value})} className={inputCls}>
                {recruiterNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
            <Field label="Due Date">
              <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({...taskForm, dueDate: e.target.value})} className={inputCls} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Priority">
              <select value={taskForm.priority} onChange={(e) => setTaskForm({...taskForm, priority: e.target.value as TaskRecord['priority']})} className={inputCls}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </Field>
            <Field label="Category">
              <select value={taskForm.category} onChange={(e) => setTaskForm({...taskForm, category: e.target.value as TaskRecord['category']})} className={inputCls}>
                <option value="Sourcing">Sourcing</option>
                <option value="Screening">Screening</option>
                <option value="Submittal">Submittal</option>
                <option value="Client">Client</option>
                <option value="Admin">Admin</option>
              </select>
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTaskModal(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg">Assign Task</button>
          </div>
        </form>
      </Modal>

      <Modal open={msgModal} onClose={() => setMsgModal(false)} title="Send Team Announcement / Update" maxWidth="max-w-lg">
        <form onSubmit={handleSendUpdate} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select value={msgForm.type} onChange={(e) => setMsgForm({...msgForm, type: e.target.value as TeamMessageRecord['type']})} className={inputCls}>
                <option value="Announcement">Announcement</option>
                <option value="Update">Update</option>
                <option value="Job Share">Job Share</option>
                <option value="Task Reminder">Task Reminder</option>
              </select>
            </Field>
            <Field label="Recipient">
              <select value={msgForm.recipient} onChange={(e) => setMsgForm({...msgForm, recipient: e.target.value})} className={inputCls}>
                <option value="Assigned Recruiters">Assigned Recruiters</option>
                <option value="Recruitment Manager">Recruitment Manager</option>
                {recruiterNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Subject *">
            <input required value={msgForm.subject} onChange={(e) => setMsgForm({...msgForm, subject: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Message">
            <textarea rows={3} value={msgForm.body} onChange={(e) => setMsgForm({...msgForm, body: e.target.value})} className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setMsgModal(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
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
