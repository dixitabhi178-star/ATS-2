import React, {useMemo, useState} from 'react';
import {
  ArrowRightLeft,
  Download,
  Edit3,
  Plus,
  Power,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {ClientContact, JobRequirement, PocType} from '../../types/ats';
import {EmptyState, exportCsv, Modal, PageHeader, StatusText, statusTone} from '../shared/UIPrimitives';

export const POC_TYPES: PocType[] = [
  'HR Manager',
  'HR Recruiter',
  'Talent Acquisition Manager',
  'Recruitment Lead',
  'Technical Manager',
  'Project Manager',
  'Hiring Manager',
  'Department Head',
  'Finance Contact',
  'Director',
  'Other',
];

const todayIso = () => new Date().toISOString().slice(0, 10);

const maskEmail = (email: string) => {
  const [user, domain] = email.split('@');
  if (!domain) return '***';
  return `${user.slice(0, 2)}***@${domain}`;
};

const maskPhone = (phone: string) =>
  phone.length > 4 ? `${'*'.repeat(Math.max(4, phone.length - 4))}${phone.slice(-4)}` : '****';

export function PocManagementView({
  mode,
  onAdd,
  onEdit,
}: {
  mode: 'all' | 'primary' | 'secondary' | 'directory';
  onAdd: () => void;
  onEdit: (poc: ClientContact) => void;
}) {
  const {
    contacts,
    clients,
    managedUsers,
    clientPocSettings,
    currentUser,
    updateContact,
    deleteContact,
    recordReportExport,
  } = useAts();
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [transferTarget, setTransferTarget] = useState<ClientContact | null>(null);
  const [transferForm, setTransferForm] = useState({
    owner: '',
    assignedRecruitmentManager: '',
    assignedTeamLead: '',
    assignedRecruiter: '',
  });

  const isPrivileged =
    !currentUser ||
    currentUser.id === 'super-admin' ||
    currentUser.id === 'admin' ||
    currentUser.id === 'rec-manager' ||
    clientPocSettings.authorizedDeleteRoles.some(
      (r) => r.toLowerCase() === currentUser.role.toLowerCase()
    );

  const shouldMask = clientPocSettings.maskContactForUnauthorized && !isPrivileged;
  const activeUsers = managedUsers.filter((u) => u.status === 'Active').map((u) => u.name);

  const filtered = useMemo(() => {
    return contacts.filter((p) => {
      const priority = p.pocPriority || (p.primaryContact ? 'Primary' : 'Secondary');
      if (mode === 'primary' && priority !== 'Primary') return false;
      if (mode === 'secondary' && priority !== 'Secondary') return false;
      if (clientFilter !== 'All' && p.company !== clientFilter) return false;
      if (typeFilter !== 'All' && (p.pocType || p.roleType) !== typeFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.company.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.location || '').toLowerCase().includes(q)
      );
    });
  }, [contacts, mode, clientFilter, typeFilter, search]);

  const titleMap = {
    all: 'POC Management',
    primary: 'Primary POCs',
    secondary: 'Secondary POCs',
    directory: 'POC Directory',
  };

  const subtitleMap = {
    all: 'Manage multiple Points of Contact per client, ownership transfers, and status.',
    primary: 'Primary client decision-makers and main recruitment stakeholders.',
    secondary: 'Secondary and backup client contacts for escalations and hiring coordination.',
    directory: 'Searchable directory of all client Points of Contact across accounts.',
  };

  const handleExport = () => {
    if (filtered.length === 0) return;
    exportCsv(
      `client-pocs-${mode}-${todayIso()}.csv`,
      filtered.map((p) => ({
        Name: p.name,
        Client: p.company,
        Designation: p.title,
        Department: p.department || '',
        Type: p.pocType || p.roleType,
        Priority: p.pocPriority || (p.primaryContact ? 'Primary' : 'Secondary'),
        Email: shouldMask ? maskEmail(p.email) : p.email,
        Phone: shouldMask ? maskPhone(p.phone) : p.phone,
        Location: p.location || '',
        RecruitmentManager: p.assignedRecruitmentManager || '',
        TeamLead: p.assignedTeamLead || '',
        Recruiter: p.assignedRecruiter || '',
        Status: p.status || 'Active',
        NextFollowUp: p.nextFollowUpDate || '',
      }))
    );
    if (clientPocSettings.trackPocExports) {
      recordReportExport(`POC Directory (${mode})`, 'CSV');
    }
  };

  const openTransfer = (p: ClientContact) => {
    setTransferTarget(p);
    setTransferForm({
      owner: p.owner || '',
      assignedRecruitmentManager: p.assignedRecruitmentManager || '',
      assignedTeamLead: p.assignedTeamLead || '',
      assignedRecruiter: p.assignedRecruiter || '',
    });
  };

  const submitTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget) return;
    updateContact(transferTarget.id, {
      owner: transferForm.owner || transferTarget.owner,
      assignedRecruitmentManager: transferForm.assignedRecruitmentManager,
      assignedTeamLead: transferForm.assignedTeamLead,
      assignedRecruiter: transferForm.assignedRecruiter,
    });
    setTransferTarget(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={titleMap[mode]}
        subtitle={subtitleMap[mode]}
        action={
          <div className="flex items-center gap-2">
            {filtered.length > 0 && (
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            )}
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-3.5 h-3.5" /> Add New POC
            </button>
          </div>
        }
      />

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search POC name, company, email, designation, or location..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
        >
          <option value="All">All Clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.companyName}>
              {c.companyName}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
        >
          <option value="All">All POC Types</option>
          {POC_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={`No ${mode === 'all' ? 'POCs' : titleMap[mode].toLowerCase()} yet`}
          description="Add client Points of Contact to assign managers, track communications, and link job requirements."
          actionLabel="Add New POC"
          onAction={onAdd}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <th className="py-3 px-4">POC</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Type / Priority</th>
                <th className="py-3 px-4">Contact Details</th>
                <th className="py-3 px-4">Assigned Team</th>
                <th className="py-3 px-4">Next Follow-up</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((p) => {
                const priority = p.pocPriority || (p.primaryContact ? 'Primary' : 'Secondary');
                const st = p.status || 'Active';
                return (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="text-xs text-slate-500">
                        {p.title || '—'} {p.department ? `· ${p.department}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{p.company}</td>
                    <td className="py-3 px-4">
                      <div className="text-xs text-slate-800">{p.pocType || p.roleType}</div>
                      <div className={`text-[11px] font-semibold ${priority === 'Primary' ? 'text-indigo-700' : 'text-slate-500'}`}>
                        {priority} POC
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="text-slate-800">{shouldMask ? maskEmail(p.email) : p.email}</div>
                      <div className="text-slate-500">{shouldMask ? maskPhone(p.phone) : p.phone}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <div>RM: {p.assignedRecruitmentManager || '—'}</div>
                      <div>TL: {p.assignedTeamLead || '—'} · Rec: {p.assignedRecruiter || '—'}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">
                      {p.nextFollowUpDate || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText label={st} tone={statusTone(st)} />
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            updateContact(p.id, {
                              pocPriority: priority === 'Primary' ? 'Secondary' : 'Primary',
                              primaryContact: priority !== 'Primary',
                            })
                          }
                          title="Toggle Primary / Secondary"
                          className={`p-1.5 rounded-md ${
                            priority === 'Primary'
                              ? 'text-amber-500 hover:bg-amber-50'
                              : 'text-slate-400 hover:bg-slate-100'
                          }`}
                        >
                          <Star className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openTransfer(p)}
                          title="Transfer Ownership / Assign Team"
                          className="p-1.5 rounded-md text-indigo-600 hover:bg-indigo-50"
                        >
                          <ArrowRightLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(p)}
                          title="Edit POC"
                          className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateContact(p.id, {status: st === 'Active' ? 'Inactive' : 'Active'})
                          }
                          title={st === 'Active' ? 'Deactivate POC' : 'Activate POC'}
                          className={`p-1.5 rounded-md ${
                            st === 'Active'
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        {isPrivileged && (
                          <button
                            type="button"
                            onClick={() => deleteContact(p.id)}
                            title="Delete POC"
                            className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        title={`Transfer POC Ownership — ${transferTarget?.name || ''}`}
        subtitle="Changes are automatically logged to POC Activity History and Audit Logs."
        maxWidth="max-w-lg"
      >
        <form onSubmit={submitTransfer} className="space-y-4">
          {clientPocSettings.requireManagerForTransfer && !isPrivileged && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              Policy requires manager approval to transfer POC ownership.
            </p>
          )}
          <Field label="POC Owner">
            <input
              list="poc-transfer-users"
              value={transferForm.owner}
              onChange={(e) => setTransferForm({...transferForm, owner: e.target.value})}
              className={inputCls}
            />
          </Field>
          <Field label="Assigned Recruitment Manager">
            <input
              list="poc-transfer-users"
              value={transferForm.assignedRecruitmentManager}
              onChange={(e) =>
                setTransferForm({...transferForm, assignedRecruitmentManager: e.target.value})
              }
              className={inputCls}
            />
          </Field>
          <Field label="Assigned Team Lead">
            <input
              list="poc-transfer-users"
              value={transferForm.assignedTeamLead}
              onChange={(e) => setTransferForm({...transferForm, assignedTeamLead: e.target.value})}
              className={inputCls}
            />
          </Field>
          <Field label="Assigned Recruiter">
            <input
              list="poc-transfer-users"
              value={transferForm.assignedRecruiter}
              onChange={(e) => setTransferForm({...transferForm, assignedRecruiter: e.target.value})}
              className={inputCls}
            />
          </Field>
          <datalist id="poc-transfer-users">
            {activeUsers.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTransferTarget(null)}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={clientPocSettings.requireManagerForTransfer && !isPrivileged}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              Save Assignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function PocFormView({
  editing,
  defaultCompany,
  onSaved,
  onCancel,
}: {
  editing: ClientContact | null;
  defaultCompany?: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const {clients, managedUsers, addContact, updateContact, currentUser, clientPocSettings} = useAts();
  const defaultFollowUp = new Date(
    Date.now() + (clientPocSettings.defaultFollowUpDays || 3) * 86400000
  )
    .toISOString()
    .slice(0, 10);

  const [form, setForm] = useState({
    name: editing?.name || '',
    title: editing?.title || '',
    department: editing?.department || '',
    email: editing?.email || '',
    phone: editing?.phone || '',
    alternateNumber: editing?.alternateNumber || '',
    linkedInUrl: editing?.linkedInUrl || '',
    location: editing?.location || '',
    company: editing?.company || defaultCompany || clients[0]?.companyName || '',
    pocType: (editing?.pocType || 'Hiring Manager') as PocType,
    pocPriority: (editing?.pocPriority || (editing?.primaryContact ? 'Primary' : 'Secondary')) as
      | 'Primary'
      | 'Secondary',
    reportingManager: editing?.reportingManager || '',
    assignedRecruitmentManager: editing?.assignedRecruitmentManager || currentUser?.name || '',
    assignedTeamLead: editing?.assignedTeamLead || '',
    assignedRecruiter: editing?.assignedRecruiter || '',
    owner: editing?.owner || currentUser?.name || '',
    nextFollowUpDate: editing?.nextFollowUpDate || defaultFollowUp,
    status: (editing?.status || 'Active') as 'Active' | 'Inactive',
    notes: editing?.notes || '',
  });

  const userNames = managedUsers.filter((u) => u.status === 'Active').map((u) => u.name);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.company.trim() || !form.email.trim()) return;
    if (editing) {
      updateContact(editing.id, {
        ...form,
        roleType: form.pocType,
        primaryContact: form.pocPriority === 'Primary',
        decisionMaker: form.pocPriority === 'Primary',
      });
    } else {
      addContact({
        id: `poc-${Date.now()}`,
        contactCode: `POC-${String(Date.now()).slice(-4)}`,
        ...form,
        roleType: form.pocType,
        primaryContact: form.pocPriority === 'Primary',
        decisionMaker: form.pocPriority === 'Primary',
        lastContacted: todayIso(),
        history: [
          {
            id: `ph-${Date.now()}`,
            text: `POC created under ${form.company} (${form.pocPriority} · ${form.pocType})`,
            by: currentUser?.name || 'Recruitment Manager',
            at: todayIso(),
          },
        ],
        communicationHistory: [],
        meetingHistory: [],
      });
    }
    onSaved();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={editing ? `Edit POC — ${editing.name}` : 'Add New POC'}
        subtitle="Register client Point of Contact details, type, priority, and internal recruitment ownership."
      />
      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Field label="POC Full Name *">
            <input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Assigned Client Company *">
            <input
              required
              list="poc-client-companies"
              value={form.company}
              onChange={(e) => setForm({...form, company: e.target.value})}
              placeholder="Select or enter company"
              className={inputCls}
            />
            <datalist id="poc-client-companies">
              {clients.map((c) => (
                <option key={c.id} value={c.companyName} />
              ))}
            </datalist>
          </Field>
          <Field label="POC Type *">
            <select
              value={form.pocType}
              onChange={(e) => setForm({...form, pocType: e.target.value as PocType})}
              className={inputCls}
            >
              {POC_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Designation">
            <input value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Department">
            <input value={form.department} onChange={(e) => setForm({...form, department: e.target.value})} className={inputCls} />
          </Field>
          <Field label="POC Priority">
            <select
              value={form.pocPriority}
              onChange={(e) => setForm({...form, pocPriority: e.target.value as 'Primary' | 'Secondary'})}
              className={inputCls}
            >
              <option value="Primary">Primary POC</option>
              <option value="Secondary">Secondary POC</option>
            </select>
          </Field>
          <Field label="Official Email Address *">
            <input required type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Contact Number">
            <input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Alternate Contact Number">
            <input value={form.alternateNumber} onChange={(e) => setForm({...form, alternateNumber: e.target.value})} className={inputCls} />
          </Field>
          <Field label="LinkedIn Profile">
            <input value={form.linkedInUrl} onChange={(e) => setForm({...form, linkedInUrl: e.target.value})} placeholder="https://linkedin.com/in/..." className={inputCls} />
          </Field>
          <Field label="Location">
            <input value={form.location} onChange={(e) => setForm({...form, location: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Reporting Manager">
            <input value={form.reportingManager} onChange={(e) => setForm({...form, reportingManager: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Assigned Recruitment Manager">
            <input list="poc-team-users" value={form.assignedRecruitmentManager} onChange={(e) => setForm({...form, assignedRecruitmentManager: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Assigned Team Lead">
            <input list="poc-team-users" value={form.assignedTeamLead} onChange={(e) => setForm({...form, assignedTeamLead: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Assigned Recruiter">
            <input list="poc-team-users" value={form.assignedRecruiter} onChange={(e) => setForm({...form, assignedRecruiter: e.target.value})} className={inputCls} />
          </Field>
          <Field label="Next Follow-up Date">
            <input type="date" value={form.nextFollowUpDate} onChange={(e) => setForm({...form, nextFollowUpDate: e.target.value})} className={inputCls} />
          </Field>
          <Field label="POC Status">
            <select value={form.status} onChange={(e) => setForm({...form, status: e.target.value as 'Active' | 'Inactive'})} className={inputCls}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </Field>
        </div>
        <datalist id="poc-team-users">
          {userNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>

        <Field label="Notes">
          <textarea rows={3} value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} className={inputCls} />
        </Field>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <button type="button" onClick={onCancel} className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg">
            Cancel
          </button>
          <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
            {editing ? 'Update POC' : 'Save POC'}
          </button>
        </div>
      </form>
    </div>
  );
}

export function ClientJobRequirementsView() {
  const {requirements, clients, contacts, managedUsers, addRequirement, updateRequirement, deleteRequirement, currentUser} =
    useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    title: '',
    client: '',
    pocId: '',
    description: '',
    primarySkills: '',
    experience: '',
    location: '',
    openings: 1,
    priority: 'High' as JobRequirement['priority'],
    status: 'Open' as JobRequirement['status'],
    accountManager: currentUser?.name || '',
    assignedTeamLead: '',
    assignedRecruiters: '',
  });

  const activeUsers = managedUsers.filter((u) => u.status === 'Active').map((u) => u.name);
  const matchingPocs = contacts.filter((p) => !form.client || p.company === form.client);

  const filtered = requirements.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      r.title.toLowerCase().includes(q) ||
      r.client.toLowerCase().includes(q) ||
      (r.pocName || '').toLowerCase().includes(q) ||
      r.code.toLowerCase().includes(q)
    );
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.client.trim()) return;
    const selectedPoc = contacts.find((p) => p.id === form.pocId);
    const recList = form.assignedRecruiters
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    addRequirement({
      id: `req-${Date.now()}`,
      code: `REQ-${String(Date.now()).slice(-4)}`,
      title: form.title.trim(),
      client: form.client.trim(),
      department: 'Engineering',
      location: form.location.trim() || 'Remote',
      workMode: 'Remote',
      employmentType: 'Full-Time',
      billRate: '',
      payRate: '',
      experience: form.experience.trim(),
      openings: Number(form.openings) || 1,
      priority: form.priority,
      status: form.status,
      visaAllowed: [],
      primarySkills: form.primarySkills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      secondarySkills: [],
      description: form.description.trim(),
      assignedRecruiter: recList[0] || '',
      assignedTeamLead: form.assignedTeamLead.trim(),
      assignedRecruiters: recList,
      pocId: selectedPoc?.id,
      pocName: selectedPoc?.name || '',
      accountManager: form.accountManager.trim(),
      postedAt: todayIso(),
      slaHours: 48,
      submissionsCount: 0,
      syncedToRecruitment: true,
    });
    setModalOpen(false);
    setForm({
      title: '',
      client: '',
      pocId: '',
      description: '',
      primarySkills: '',
      experience: '',
      location: '',
      openings: 1,
      priority: 'High',
      status: 'Open',
      accountManager: currentUser?.name || '',
      assignedTeamLead: '',
      assignedRecruiters: '',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Client Job Requirements"
        subtitle="Create job requirements linked directly to clients and their Points of Contact."
        action={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add Job Requirement
          </button>
        }
      />

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search job title, code, client, or POC..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No client job requirements"
          description="Add a job requirement and link it to a client company and responsible POC."
          actionLabel="Add Job Requirement"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <th className="py-3 px-4">Job</th>
                <th className="py-3 px-4">Client / POC</th>
                <th className="py-3 px-4">Location / Exp</th>
                <th className="py-3 px-4">Openings</th>
                <th className="py-3 px-4">Assigned Team</th>
                <th className="py-3 px-4">Priority / Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{r.title}</div>
                    <div className="text-xs text-slate-500">{r.code}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-800">{r.client}</div>
                    <div className="text-xs text-indigo-700">{r.pocName || 'No POC linked'}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div>{r.location}</div>
                    <div className="text-slate-500">{r.experience || 'Any'}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold tabular-nums">{r.openings}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div>RM: {r.accountManager || '—'}</div>
                    <div>TL: {r.assignedTeamLead || '—'}</div>
                    <div>Rec: {(r.assignedRecruiters?.length ? r.assignedRecruiters.join(', ') : r.assignedRecruiter) || '—'}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-col gap-1">
                      <StatusText label={r.priority} tone={statusTone(r.priority)} />
                      <select
                        value={r.status}
                        onChange={(e) =>
                          updateRequirement(r.id, {status: e.target.value as JobRequirement['status']})
                        }
                        className="text-xs border border-slate-200 rounded px-1.5 py-1 bg-white"
                      >
                        <option value="Open">Open</option>
                        <option value="Pending Approval">Pending Approval</option>
                        <option value="On Hold">On Hold</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => deleteRequirement(r.id)}
                      className="p-1.5 rounded-md text-rose-600 hover:bg-rose-50"
                      title="Delete requirement"
                    >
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
        title="Add Client Job Requirement"
        subtitle="Link the requirement to a client, POC, and internal recruitment team."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Job Title *">
              <input required value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} className={inputCls} />
            </Field>
            <Field label="Client Company *">
              <input
                required
                list="req-clients"
                value={form.client}
                onChange={(e) => setForm({...form, client: e.target.value, pocId: ''})}
                className={inputCls}
              />
              <datalist id="req-clients">
                {clients.map((c) => (
                  <option key={c.id} value={c.companyName} />
                ))}
              </datalist>
            </Field>
            <Field label="Link to Relevant POC">
              <select
                value={form.pocId}
                onChange={(e) => setForm({...form, pocId: e.target.value})}
                className={inputCls}
              >
                <option value="">Select POC (optional)</option>
                {matchingPocs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.pocType || p.roleType}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Job Location">
              <input value={form.location} onChange={(e) => setForm({...form, location: e.target.value})} placeholder="Remote / Hybrid / City" className={inputCls} />
            </Field>
            <Field label="Experience Required">
              <input value={form.experience} onChange={(e) => setForm({...form, experience: e.target.value})} placeholder="e.g. 5–8 years" className={inputCls} />
            </Field>
            <Field label="Number of Positions">
              <input type="number" min={1} value={form.openings} onChange={(e) => setForm({...form, openings: Number(e.target.value)})} className={inputCls} />
            </Field>
            <Field label="Job Priority">
              <select value={form.priority} onChange={(e) => setForm({...form, priority: e.target.value as JobRequirement['priority']})} className={inputCls}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Normal">Normal</option>
              </select>
            </Field>
            <Field label="Assigned Recruitment Manager">
              <input list="req-users" value={form.accountManager} onChange={(e) => setForm({...form, accountManager: e.target.value})} className={inputCls} />
            </Field>
            <Field label="Assigned Team Lead">
              <input list="req-users" value={form.assignedTeamLead} onChange={(e) => setForm({...form, assignedTeamLead: e.target.value})} className={inputCls} />
            </Field>
          </div>
          <Field label="Assigned Recruiters (comma-separated)">
            <input list="req-users" value={form.assignedRecruiters} onChange={(e) => setForm({...form, assignedRecruiters: e.target.value})} placeholder="Recruiter 1, Recruiter 2" className={inputCls} />
          </Field>
          <Field label="Required Skills (comma-separated)">
            <input value={form.primarySkills} onChange={(e) => setForm({...form, primarySkills: e.target.value})} placeholder="React, TypeScript, Node.js" className={inputCls} />
          </Field>
          <Field label="Job Description">
            <textarea rows={3} value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} className={inputCls} />
          </Field>
          <datalist id="req-users">
            {activeUsers.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">
              Create Requirement
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function PocJobTrackingView() {
  const {contacts, requirements, submissions} = useAts();

  const rows = useMemo(() => {
    return contacts.map((p) => {
      const linkedJobs = requirements.filter(
        (r) => r.pocId === p.id || (r.pocName && r.pocName.toLowerCase() === p.name.toLowerCase() && r.client === p.company)
      );
      const totalJobs = linkedJobs.length;
      const activeJobs = linkedJobs.filter((r) => r.status === 'Open' || r.status === 'Pending Approval').length;
      const closedJobs = linkedJobs.filter((r) => r.status === 'Closed').length;
      const reqIds = new Set(linkedJobs.map((r) => r.id));
      const pendingFeedback = submissions.filter(
        (s) =>
          reqIds.has(s.reqId) &&
          (s.status === 'Submitted to Client' || s.status === 'Client Review')
      ).length;
      return {
        id: p.id,
        pocName: p.name,
        clientName: p.company,
        designation: p.title || p.pocType || p.roleType,
        totalJobs,
        activeJobs,
        closedJobs,
        pendingFeedback,
        lastCommunication: p.lastContacted || '—',
        nextFollowUp: p.nextFollowUpDate || '—',
      };
    });
  }, [contacts, requirements, submissions]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="POC-Wise Job Tracking"
        subtitle="Track total, active, and closed job requirements, pending client feedback, and follow-ups per POC."
      />
      {rows.length === 0 ? (
        <EmptyState
          title="No POC tracking data yet"
          description="Add client POCs and link job requirements to monitor POC-wise hiring progress."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wide">
                <th className="py-3 px-4">POC Name</th>
                <th className="py-3 px-4">Client Name</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4 text-center">Total Jobs</th>
                <th className="py-3 px-4 text-center">Active Jobs</th>
                <th className="py-3 px-4 text-center">Closed Jobs</th>
                <th className="py-3 px-4 text-center">Pending Feedback</th>
                <th className="py-3 px-4">Last Communication</th>
                <th className="py-3 px-4">Next Follow-up</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-4 font-semibold text-slate-900">{r.pocName}</td>
                  <td className="py-3 px-4 text-slate-700">{r.clientName}</td>
                  <td className="py-3 px-4 text-xs text-slate-600">{r.designation}</td>
                  <td className="py-3 px-4 text-center tabular-nums font-medium">{r.totalJobs}</td>
                  <td className="py-3 px-4 text-center tabular-nums font-semibold text-emerald-700">{r.activeJobs}</td>
                  <td className="py-3 px-4 text-center tabular-nums text-slate-600">{r.closedJobs}</td>
                  <td className="py-3 px-4 text-center tabular-nums font-semibold text-amber-700">{r.pendingFeedback}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">{r.lastCommunication}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 tabular-nums">{r.nextFollowUp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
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
