import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {ClientCommunicationRecord, FollowUpRecord, ProposalAgreement} from '../../types/ats';
import {EmptyState, exportCsv, Modal, PageHeader, StatusText, statusTone} from '../shared/UIPrimitives';

const todayIso = () => new Date().toISOString().slice(0, 10);

export function ClientCommunicationView() {
  const {
    clients,
    contacts,
    clientCommunications,
    addClientCommunication,
    deleteClientCommunication,
    currentUser,
  } = useAts();
  const [channelFilter, setChannelFilter] = useState<'All' | ClientCommunicationRecord['channel']>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    clientName: clients[0]?.companyName || '',
    pocId: '',
    channel: 'Email' as ClientCommunicationRecord['channel'],
    subject: '',
    summary: '',
    meetingMinutes: '',
    date: todayIso(),
    time: '10:00',
    nextFollowUpDate: '',
    outcome: '',
  });

  const matchingPocs = contacts.filter((p) => !form.clientName || p.company === form.clientName);

  const filtered = clientCommunications.filter(
    (c) => channelFilter === 'All' || c.channel === channelFilter
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim() || !form.subject.trim()) return;
    const poc = contacts.find((p) => p.id === form.pocId);
    addClientCommunication({
      id: `comm-${Date.now()}`,
      clientName: form.clientName.trim(),
      pocId: poc?.id,
      pocName: poc?.name || 'General Client Contact',
      channel: form.channel,
      subject: form.subject.trim(),
      summary: form.summary.trim(),
      meetingMinutes: form.meetingMinutes.trim() || undefined,
      date: form.date,
      time: form.time,
      nextFollowUpDate: form.nextFollowUpDate || undefined,
      outcome: form.outcome.trim() || undefined,
      by: currentUser?.name || 'Recruitment Manager',
      createdAt: new Date().toISOString(),
    });
    setModalOpen(false);
    setForm({
      clientName: clients[0]?.companyName || '',
      pocId: '',
      channel: 'Email',
      subject: '',
      summary: '',
      meetingMinutes: '',
      date: todayIso(),
      time: '10:00',
      nextFollowUpDate: '',
      outcome: '',
    });
  };

  const iconFor = (ch: ClientCommunicationRecord['channel']) => {
    if (ch === 'Email') return Mail;
    if (ch === 'Call') return Phone;
    if (ch === 'Meeting') return Calendar;
    return MessageSquare;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Communication"
        subtitle="Log emails, client calls, meetings with minutes, notes, and maintain the full timeline."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Log Communication
          </button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(['All', 'Email', 'Call', 'Meeting', 'Note'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setChannelFilter(tab)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              channelFilter === tab
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No communication history yet"
          description="Send/log emails, record calls, schedule meetings, or add notes against any client POC."
          actionLabel="Log Communication"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((comm) => {
            const Icon = iconFor(comm.channel);
            return (
              <div key={comm.id} className="bg-white border border-slate-200 rounded-xl p-4 flex gap-3">
                <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        [{comm.channel}] {comm.subject}
                      </div>
                      <div className="text-xs text-slate-500">
                        {comm.clientName} · POC: {comm.pocName} · By {comm.by}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-slate-500 tabular-nums">
                        {comm.date} {comm.time || ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteClientCommunication(comm.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 mt-2">{comm.summary}</p>
                  {comm.meetingMinutes && (
                    <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg p-2 mt-2">
                      <span className="font-semibold">Meeting Minutes:</span> {comm.meetingMinutes}
                    </div>
                  )}
                  {(comm.outcome || comm.nextFollowUpDate) && (
                    <div className="flex flex-wrap gap-4 mt-2 text-[11px] text-slate-500">
                      {comm.outcome && <span>Outcome: {comm.outcome}</span>}
                      {comm.nextFollowUpDate && (
                        <span className="text-indigo-700 font-medium">
                          Next Follow-up: {comm.nextFollowUpDate}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Log Client Communication">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Client Company *">
              <input
                required
                list="comm-clients"
                value={form.clientName}
                onChange={(e) => setForm({...form, clientName: e.target.value, pocId: ''})}
                className={inputCls}
              />
              <datalist id="comm-clients">
                {clients.map((c) => (
                  <option key={c.id} value={c.companyName} />
                ))}
              </datalist>
            </Field>
            <Field label="POC">
              <select value={form.pocId} onChange={(e) => setForm({...form, pocId: e.target.value})} className={inputCls}>
                <option value="">Select POC</option>
                {matchingPocs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Channel">
              <select
                value={form.channel}
                onChange={(e) => setForm({...form, channel: e.target.value as ClientCommunicationRecord['channel']})}
                className={inputCls}
              >
                <option value="Email">Email</option>
                <option value="Call">Call</option>
                <option value="Meeting">Meeting</option>
                <option value="Note">Note</option>
              </select>
            </Field>
            <Field label="Date">
              <input type="date" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} className={inputCls} />
            </Field>
            <Field label="Time">
              <input type="time" value={form.time} onChange={(e) => setForm({...form, time: e.target.value})} className={inputCls} />
            </Field>
            <Field label="Next Follow-up Date">
              <input type="date" value={form.nextFollowUpDate} onChange={(e) => setForm({...form, nextFollowUpDate: e.target.value})} className={inputCls} />
            </Field>
          </div>
          <Field label="Subject / Title *">
            <input required value={form.subject} onChange={(e) => setForm({...form, subject: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Summary / Notes">
            <textarea rows={3} value={form.summary} onChange={(e) => setForm({...form, summary: e.target.value})} className={inputCls} />
          </Field>
          {form.channel === 'Meeting' && (
            <Field label="Meeting Minutes">
              <textarea rows={3} value={form.meetingMinutes} onChange={(e) => setForm({...form, meetingMinutes: e.target.value})} className={inputCls} />
            </Field>
          )}
          <Field label="Outcome">
            <input value={form.outcome} onChange={(e) => setForm({...form, outcome: e.target.value})} placeholder="e.g. Approved rate card, waiting for feedback..." className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
              Save Record
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ClientMeetingsView() {
  const {clients, contacts, clientCommunications, addClientCommunication, meetings, currentUser} = useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    clientName: clients[0]?.companyName || '',
    pocId: '',
    subject: '',
    date: todayIso(),
    time: '11:00',
    summary: '',
    meetingMinutes: '',
    nextFollowUpDate: '',
  });

  const clientMeetings = useMemo(
    () => [
      ...clientCommunications
        .filter((c) => c.channel === 'Meeting')
        .map((c) => ({
          id: c.id,
          title: c.subject,
          company: c.clientName,
          poc: c.pocName,
          date: c.date,
          time: c.time || '',
          minutes: c.meetingMinutes || c.summary,
          nextFollowUp: c.nextFollowUpDate || '—',
        })),
      ...meetings.map((m) => ({
        id: m.id,
        title: m.title,
        company: m.company,
        poc: m.contactPerson || '—',
        date: m.date,
        time: m.time,
        minutes: m.minutes || m.outcome || '',
        nextFollowUp: m.nextAction || '—',
      })),
    ],
    [clientCommunications, meetings]
  );

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.clientName.trim()) return;
    const poc = contacts.find((p) => p.id === form.pocId);
    addClientCommunication({
      id: `mtg-${Date.now()}`,
      clientName: form.clientName,
      pocId: poc?.id,
      pocName: poc?.name || 'Client Team',
      channel: 'Meeting',
      subject: form.subject.trim(),
      summary: form.summary.trim(),
      meetingMinutes: form.meetingMinutes.trim() || undefined,
      date: form.date,
      time: form.time,
      nextFollowUpDate: form.nextFollowUpDate || undefined,
      by: currentUser?.name || 'Recruitment Manager',
      createdAt: new Date().toISOString(),
    });
    setModalOpen(false);
    setForm({clientName: clients[0]?.companyName || '', pocId: '', subject: '', date: todayIso(), time: '11:00', summary: '', meetingMinutes: '', nextFollowUpDate: ''});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Meetings"
        subtitle="Schedule client meetings, record meeting minutes, and track next follow-up dates."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Schedule Meeting
          </button>
        }
      />

      {clientMeetings.length === 0 ? (
        <EmptyState
          title="No client meetings scheduled"
          description="Schedule an intake call, QBR, or hiring review meeting with a client POC."
          actionLabel="Schedule Meeting"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clientMeetings.map((m) => (
            <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{m.title}</h3>
                  <p className="text-xs text-slate-500">
                    {m.company} · POC: {m.poc}
                  </p>
                </div>
                <span className="text-xs font-medium text-indigo-700 tabular-nums shrink-0">
                  {m.date} {m.time}
                </span>
              </div>
              {m.minutes && <p className="text-xs text-slate-600">{m.minutes}</p>}
              <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                Next Step / Follow-up: <span className="font-medium text-slate-700">{m.nextFollowUp}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Client Meeting">
        <form onSubmit={handleSchedule} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Client Company *">
              <input required list="mtg-clients" value={form.clientName} onChange={(e) => setForm({...form, clientName: e.target.value, pocId: ''})} className={inputCls} />
              <datalist id="mtg-clients">
                {clients.map((c) => <option key={c.id} value={c.companyName} />)}
              </datalist>
            </Field>
            <Field label="POC">
              <select value={form.pocId} onChange={(e) => setForm({...form, pocId: e.target.value})} className={inputCls}>
                <option value="">Select POC</option>
                {contacts.filter((p) => !form.clientName || p.company === form.clientName).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Meeting Date">
              <input type="date" value={form.date} onChange={(e) => setForm({...form, date: e.target.value})} className={inputCls} />
            </Field>
            <Field label="Time">
              <input type="time" value={form.time} onChange={(e) => setForm({...form, time: e.target.value})} className={inputCls} />
            </Field>
          </div>
          <Field label="Meeting Subject *">
            <input required value={form.subject} onChange={(e) => setForm({...form, subject: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Agenda / Summary">
            <textarea rows={2} value={form.summary} onChange={(e) => setForm({...form, summary: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Meeting Minutes (optional)">
            <textarea rows={2} value={form.meetingMinutes} onChange={(e) => setForm({...form, meetingMinutes: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Next Follow-up Date">
            <input type="date" value={form.nextFollowUpDate} onChange={(e) => setForm({...form, nextFollowUpDate: e.target.value})} className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Save Meeting</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

const FOLLOW_UP_CATEGORIES = [
  'Daily POC Follow-up',
  'Pending Client Feedback',
  'Interview Feedback',
  'Candidate Submission',
  'New Job Requirement',
  'Offer Approval',
  'Contract Renewal',
  'Meeting Reminder',
];

export function ClientFollowUpsView() {
  const {followUps, contacts, clients, addFollowUp, updateFollowUp, deleteFollowUp, currentUser} = useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    category: FOLLOW_UP_CATEGORIES[0],
    person: '',
    companyOrReq: clients[0]?.companyName || '',
    dueDate: todayIso(),
    dueTime: '10:00',
    priority: 'High' as FollowUpRecord['priority'],
    channel: 'Call' as FollowUpRecord['channel'],
    notes: '',
  });

  const today = todayIso();
  const overdueCount = followUps.filter(
    (f) => f.status !== 'Completed' && f.status !== 'Cancelled' && (f.status === 'Overdue' || f.dueDate < today)
  ).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.person.trim() || !form.companyOrReq.trim()) return;
    addFollowUp({
      id: `fu-${Date.now()}`,
      followUpCode: `FU-${String(Date.now()).slice(-4)}`,
      scope: 'Recruitment',
      title: form.category,
      person: form.person.trim(),
      companyOrReq: form.companyOrReq.trim(),
      dueDate: form.dueDate,
      dueTime: form.dueTime,
      priority: form.priority,
      status: form.dueDate < today ? 'Overdue' : form.dueDate === today ? 'Due Today' : 'Pending',
      channel: form.channel,
      assignedTo: currentUser?.name || 'Recruitment Manager',
      reminderEnabled: true,
      notes: form.notes.trim(),
    });
    setModalOpen(false);
    setForm({...form, person: '', notes: ''});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Follow-ups"
        subtitle="Daily POC follow-ups, feedback reminders, offer approvals, renewals, and overdue alerts."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add Follow-up
          </button>
        }
      />

      {overdueCount > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-center gap-2.5 text-xs text-rose-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="font-semibold">{overdueCount} overdue client follow-up(s)</span> require immediate attention.
        </div>
      )}

      {followUps.length === 0 ? (
        <EmptyState
          title="No follow-ups scheduled"
          description="Create reminders for pending client feedback, submissions, offers, renewals, and meetings."
          actionLabel="Add Follow-up"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">POC / Person</th>
                <th className="py-3 px-4">Client / Ref</th>
                <th className="py-3 px-4">Due</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {followUps.map((f) => {
                const isOverdue = f.status !== 'Completed' && f.status !== 'Cancelled' && (f.status === 'Overdue' || f.dueDate < today);
                return (
                  <tr key={f.id} className={isOverdue ? 'bg-rose-50/40' : 'hover:bg-slate-50/60'}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 text-xs">{f.title}</div>
                      <div className="text-[11px] text-slate-500">{f.channel}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-800">{f.person}</td>
                    <td className="py-3 px-4 text-slate-600">{f.companyOrReq}</td>
                    <td className="py-3 px-4 text-xs tabular-nums text-slate-600">
                      {f.dueDate} {f.dueTime}
                    </td>
                    <td className="py-3 px-4"><StatusText label={f.priority} tone={statusTone(f.priority)} /></td>
                    <td className="py-3 px-4">
                      <StatusText label={isOverdue ? 'Overdue' : f.status} tone={statusTone(isOverdue ? 'Overdue' : f.status)} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        {f.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => updateFollowUp(f.id, {status: 'Completed'})}
                            className="p-1.5 rounded-md text-emerald-600 hover:bg-emerald-50"
                            title="Mark Completed"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteFollowUp(f.id)}
                          className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50"
                          title="Delete"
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Client Follow-up">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Follow-up Category">
              <select value={form.category} onChange={(e) => setForm({...form, category: e.target.value})} className={inputCls}>
                {FOLLOW_UP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Channel">
              <select value={form.channel} onChange={(e) => setForm({...form, channel: e.target.value as FollowUpRecord['channel']})} className={inputCls}>
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="LinkedIn">LinkedIn</option>
              </select>
            </Field>
            <Field label="POC Name *">
              <input required list="fu-pocs" value={form.person} onChange={(e) => setForm({...form, person: e.target.value})} className={inputCls} />
              <datalist id="fu-pocs">{contacts.map((p) => <option key={p.id} value={p.name} />)}</datalist>
            </Field>
            <Field label="Client / Job Ref *">
              <input required list="fu-clients" value={form.companyOrReq} onChange={(e) => setForm({...form, companyOrReq: e.target.value})} className={inputCls} />
              <datalist id="fu-clients">{clients.map((c) => <option key={c.id} value={c.companyName} />)}</datalist>
            </Field>
            <Field label="Due Date">
              <input type="date" value={form.dueDate} onChange={(e) => setForm({...form, dueDate: e.target.value})} className={inputCls} />
            </Field>
            <Field label="Priority">
              <select value={form.priority} onChange={(e) => setForm({...form, priority: e.target.value as FollowUpRecord['priority']})} className={inputCls}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </Field>
          </div>
          <Field label="Notes">
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Save Follow-up</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ClientDocsAgreementsView({mode}: {mode: 'documents' | 'agreements'}) {
  const {clients, proposals, addProposal, deleteProposal, updateClient, currentUser} = useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    company: clients[0]?.companyName || '',
    title: '',
    type: 'MSA' as ProposalAgreement['type'],
    validUntil: '',
    fileName: '',
    notes: '',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.title.trim()) return;
    if (mode === 'documents') {
      const target = clients.find((c) => c.companyName === form.company);
      if (target) {
        updateClient(target.id, {
          documents: [
            {
              id: `doc-${Date.now()}`,
              name: form.title.trim(),
              type: form.fileName || form.type,
              uploadedAt: todayIso(),
            },
            ...(target.documents || []),
          ],
        });
      }
    } else {
      addProposal({
        id: `agr-${Date.now()}`,
        code: `AGR-${String(Date.now()).slice(-4)}`,
        title: form.title.trim(),
        company: form.company.trim(),
        type: form.type,
        value: 0,
        status: 'Draft',
        validUntil: form.validUntil,
        fileName: form.fileName.trim() || `${form.title.trim()}.pdf`,
        updatedAt: todayIso(),
        owner: currentUser?.name || 'Recruitment Manager',
        notes: form.notes.trim(),
      });
    }
    setModalOpen(false);
    setForm({company: clients[0]?.companyName || '', title: '', type: 'MSA', validUntil: '', fileName: '', notes: ''});
  };

  const docRows = clients.flatMap((c) =>
    (c.documents || []).map((d) => ({clientId: c.id, client: c.companyName, ...d}))
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'documents' ? 'Client Documents' : 'Client Agreements'}
        subtitle={
          mode === 'documents'
            ? 'Store and organize client rate cards, company profiles, compliance files, and attachments.'
            : 'Manage MSAs, SOWs, NDAs, staffing agreements, and renewal validity.'
        }
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Upload className="w-3.5 h-3.5" /> {mode === 'documents' ? 'Add Document' : 'Add Agreement'}
          </button>
        }
      />

      {mode === 'documents' ? (
        docRows.length === 0 ? (
          <EmptyState
            title="No client documents uploaded"
            description="Attach rate cards, intake briefs, or compliance documents to any client record."
            actionLabel="Add Document"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {docRows.map((d) => (
              <div key={d.id} className="p-4 flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900 truncate">{d.name}</div>
                    <div className="text-xs text-slate-500">
                      {d.client} · {d.type} · Uploaded {d.uploadedAt}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : proposals.length === 0 ? (
        <EmptyState
          title="No client agreements yet"
          description="Track signed MSAs, NDAs, SOWs, and contract renewal dates."
          actionLabel="Add Agreement"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <th className="py-3 px-4">Code / Title</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Valid Until</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {proposals.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{p.title}</div>
                    <div className="text-xs text-slate-500">{p.code}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{p.company}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{p.type}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">{p.validUntil || '—'}</td>
                  <td className="py-3 px-4"><StatusText label={p.status} tone={statusTone(p.status)} /></td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => deleteProposal(p.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={mode === 'documents' ? 'Add Client Document' : 'Add Client Agreement'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Client Company *">
            <input required list="doc-clients" value={form.company} onChange={(e) => setForm({...form, company: e.target.value})} className={inputCls} />
            <datalist id="doc-clients">{clients.map((c) => <option key={c.id} value={c.companyName} />)}</datalist>
          </Field>
          <Field label="Title *">
            <input required value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} className={inputCls} />
          </Field>
          {mode === 'agreements' && (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Agreement Type">
                <select value={form.type} onChange={(e) => setForm({...form, type: e.target.value as ProposalAgreement['type']})} className={inputCls}>
                  <option value="MSA">MSA</option>
                  <option value="SOW">SOW</option>
                  <option value="NDA">NDA</option>
                  <option value="Rate Card">Rate Card</option>
                  <option value="Staffing Proposal">Staffing Proposal</option>
                </select>
              </Field>
              <Field label="Valid Until">
                <input type="date" value={form.validUntil} onChange={(e) => setForm({...form, validUntil: e.target.value})} className={inputCls} />
              </Field>
            </div>
          )}
          <Field label="File Reference / Name">
            <input value={form.fileName} onChange={(e) => setForm({...form, fileName: e.target.value})} placeholder="e.g. client-msa-2026.pdf" className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Save</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ClientPerformanceView() {
  const {clients, requirements, submissions, interviews, offers, placements} = useAts();

  const metrics = useMemo(() => {
    return clients.map((c) => {
      const jobs = requirements.filter((r) => r.client === c.companyName);
      const subs = submissions.filter((s) => s.client === c.companyName);
      const ivs = interviews.filter((i) => i.client === c.companyName);
      const sels = offers.filter((o) => o.client === c.companyName);
      const plcs = placements.filter((p) => p.client === c.companyName);
      const revenue = plcs.reduce((sum, p) => sum + (p.placementFee || p.totalProjectedMargin || 0), 0);
      const totalOpenings = jobs.reduce((sum, j) => sum + (j.openings || 0), 0);
      const fulfilment = totalOpenings > 0 ? Math.round((plcs.length / totalOpenings) * 100) : 0;
      return {
        id: c.id,
        company: c.companyName,
        jobs: jobs.length,
        subs: subs.length,
        ivs: ivs.length,
        sels: sels.length,
        plcs: plcs.length,
        revenue,
        fulfilment,
      };
    });
  }, [clients, requirements, submissions, interviews, offers, placements]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Performance"
        subtitle="Client-wise jobs, submissions, interviews, selections, placements, revenue, and fulfilment rate."
      />
      {metrics.length === 0 ? (
        <EmptyState
          title="No client performance data"
          description="Add clients, requirements, submissions, and placements to track live client fulfilment metrics."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4 text-center">Jobs</th>
                <th className="py-3 px-4 text-center">Submissions</th>
                <th className="py-3 px-4 text-center">Interviews</th>
                <th className="py-3 px-4 text-center">Selections</th>
                <th className="py-3 px-4 text-center">Placements</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4 text-right">Fulfilment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {metrics.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 px-4 font-semibold text-slate-900">{m.company}</td>
                  <td className="py-3 px-4 text-center tabular-nums">{m.jobs}</td>
                  <td className="py-3 px-4 text-center tabular-nums">{m.subs}</td>
                  <td className="py-3 px-4 text-center tabular-nums">{m.ivs}</td>
                  <td className="py-3 px-4 text-center tabular-nums">{m.sels}</td>
                  <td className="py-3 px-4 text-center tabular-nums font-semibold text-emerald-700">{m.plcs}</td>
                  <td className="py-3 px-4 text-right tabular-nums">${m.revenue.toLocaleString()}</td>
                  <td className="py-3 px-4 text-right tabular-nums font-semibold text-indigo-700">{m.fulfilment}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ClientReportsView() {
  const {clients, contacts, requirements, clientCommunications, clientPocSettings, recordReportExport} =
    useAts();

  const reports = [
    {
      name: 'Client Master Report',
      count: clients.length,
      onExport: () => {
        exportCsv(
          `clients-report-${todayIso()}.csv`,
          clients.map((c) => ({
            Company: c.companyName,
            Industry: c.industry,
            City: c.city || '',
            Country: c.country || '',
            Status: c.status || 'Active',
            RecruitmentManager: c.assignedRecruitmentManager || '',
            Owner: c.owner,
            GST: c.gstNumber || '',
          }))
        );
        if (clientPocSettings.trackPocExports) recordReportExport('Client Master Report', 'CSV');
      },
    },
    {
      name: 'POC Directory Report',
      count: contacts.length,
      onExport: () => {
        exportCsv(
          `poc-report-${todayIso()}.csv`,
          contacts.map((p) => ({
            Name: p.name,
            Client: p.company,
            Type: p.pocType || p.roleType,
            Priority: p.pocPriority || 'Secondary',
            Email: p.email,
            Phone: p.phone,
            Status: p.status || 'Active',
          }))
        );
        if (clientPocSettings.trackPocExports) recordReportExport('POC Directory Report', 'CSV');
      },
    },
    {
      name: 'Client Job Requirements Report',
      count: requirements.length,
      onExport: () => {
        exportCsv(
          `client-jobs-report-${todayIso()}.csv`,
          requirements.map((r) => ({
            Code: r.code,
            Title: r.title,
            Client: r.client,
            POC: r.pocName || '',
            Openings: r.openings,
            Priority: r.priority,
            Status: r.status,
          }))
        );
        if (clientPocSettings.trackPocExports) recordReportExport('Client Job Requirements Report', 'CSV');
      },
    },
    {
      name: 'Client Communication Log',
      count: clientCommunications.length,
      onExport: () => {
        exportCsv(
          `client-comms-report-${todayIso()}.csv`,
          clientCommunications.map((c) => ({
            Date: c.date,
            Channel: c.channel,
            Client: c.clientName,
            POC: c.pocName,
            Subject: c.subject,
            By: c.by,
            NextFollowUp: c.nextFollowUpDate || '',
          }))
        );
        if (clientPocSettings.trackPocExports) recordReportExport('Client Communication Log', 'CSV');
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Reports"
        subtitle="Export client, POC, job requirement, and communication reports as CSV (tracked automatically in Audit Logs)."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((r) => (
          <div key={r.name} className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{r.name}</h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{r.count} record(s) ready to export</p>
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

export function PocActivityHistoryView() {
  const {contacts, auditLogs} = useAts();

  const entries = useMemo(() => {
    const pocEntries = contacts.flatMap((p) =>
      (p.history || []).map((h) => ({
        id: h.id,
        poc: p.name,
        client: p.company,
        text: h.text,
        by: h.by,
        at: h.at,
      }))
    );
    const auditEntries = auditLogs
      .filter((a) =>
        ['POC Management', 'Client Management', 'Client Communication', 'Client POC Settings'].includes(
          a.module
        )
      )
      .map((a) => ({
        id: a.id,
        poc: a.module,
        client: a.action,
        text: a.recordLabel,
        by: a.actor,
        at: a.timestamp,
      }));
    return [...pocEntries, ...auditEntries];
  }, [contacts, auditLogs]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="POC Activity History"
        subtitle="Immutable timeline of POC creation, ownership transfers, status changes, and communications."
      />
      {entries.length === 0 ? (
        <EmptyState
          title="No POC activity recorded yet"
          description="Every POC edit, transfer, activation change, and communication will appear here automatically."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {entries.map((e) => (
            <div key={e.id} className="p-4 flex items-start justify-between gap-4 text-xs">
              <div>
                <div className="font-semibold text-slate-900">{e.text}</div>
                <div className="text-slate-500 mt-0.5">
                  {e.poc} · {e.client} · By {e.by}
                </div>
              </div>
              <span className="text-slate-400 tabular-nums shrink-0">{e.at}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ClientSettingsView() {
  const {clientPocSettings, updateClientPocSettings} = useAts();
  const roles = ['Super Admin', 'Admin', 'Recruitment Manager', 'Team Lead', 'Recruiter'];

  const toggleRole = (role: string) => {
    const exists = clientPocSettings.authorizedDeleteRoles.includes(role);
    const next = exists
      ? clientPocSettings.authorizedDeleteRoles.filter((r) => r !== role)
      : [...clientPocSettings.authorizedDeleteRoles, role];
    updateClientPocSettings({authorizedDeleteRoles: next});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Settings"
        subtitle="Configure POC security controls, contact masking, transfer permissions, and default follow-up rules."
      />
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Shield className="w-4 h-4 text-indigo-600" /> POC Security & Access Control
        </div>

        <div className="space-y-3">
          {(
            [
              {
                key: 'restrictPocByDesignation',
                label: 'Restrict POC access based on designation',
                desc: 'Only authorized recruitment roles and assigned owners can view full POC records.',
              },
              {
                key: 'requireManagerForTransfer',
                label: 'Require manager authorization for POC ownership transfers',
                desc: 'Prevents unauthorized users from reassigning client POCs.',
              },
              {
                key: 'trackPocExports',
                label: 'Track POC data exports in Audit Logs',
                desc: 'Logs every CSV download of client and POC directories.',
              },
              {
                key: 'maskContactForUnauthorized',
                label: 'Mask email & phone details for unauthorized roles',
                desc: 'Protects sensitive client contact information from unauthorized downloads or viewing.',
              },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 p-3 rounded-lg border border-slate-200 hover:bg-slate-50/60 cursor-pointer"
            >
              <div>
                <div className="text-sm font-medium text-slate-900">{item.label}</div>
                <div className="text-xs text-slate-500">{item.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={clientPocSettings[item.key]}
                onChange={(e) => updateClientPocSettings({[item.key]: e.target.checked})}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-xs font-semibold text-slate-800">
            Authorized Roles to Delete / Deactivate POCs
          </div>
          <div className="flex flex-wrap gap-2">
            {roles.map((r) => {
              const active = clientPocSettings.authorizedDeleteRoles.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleRole(r)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 max-w-xs">
          <Field label="Default Follow-up Reminder (days)">
            <input
              type="number"
              min={1}
              max={30}
              value={clientPocSettings.defaultFollowUpDays}
              onChange={(e) =>
                updateClientPocSettings({defaultFollowUpDays: Math.max(1, Number(e.target.value) || 3)})
              }
              className={inputCls}
            />
          </Field>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';

function Field({label, children}: {label: string; children: React.ReactNode}) {
  return (
    <label className="block space-y-1">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}
