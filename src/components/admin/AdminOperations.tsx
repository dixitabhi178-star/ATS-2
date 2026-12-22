import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  DollarSign,
  Download,
  Edit2,
  FileText,
  FileUp,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Candidate,
  ClientAccount,
  InvoiceRecord,
  JobRequirement,
  SalesLead,
} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {exportCsv, Modal, PageHeader} from '../shared/UIPrimitives';
import {AddRequirementModal} from '../shared/AddRequirementModal';
import {
  generateAdminLetterheadPdf,
  PdfKpiItem,
  PdfSectionTable,
} from '../../utils/pdfReport';

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;
const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

/* =====================================================================
 * JOB MANAGEMENT
 * ===================================================================== */
export function AdminJobsPage() {
  const {requirements, managedUsers, updateRequirement, deleteRequirement, addApprovalRequest} = useAts();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [jobModalOpen, setJobModalOpen] = useState(false);

  const assignees = managedUsers.filter(
    (u) =>
      u.department === 'Recruitment' ||
      u.role.includes('Recruitment') ||
      u.role === 'Team Lead' ||
      u.role === 'Recruiter'
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requirements.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (!q) return true;
      return [r.code, r.title, r.client, r.location, r.assignedRecruiter].join(' ').toLowerCase().includes(q);
    });
  }, [requirements, search, statusFilter]);

  const handleCloseJob = (job: JobRequirement) => {
    updateRequirement(job.id, {status: 'Closed'});
    addApprovalRequest({
      activity: 'Job Closure',
      authority: 'Recruitment Manager',
      requestedBy: 'Admin',
      targetLabel: `${job.code} — ${job.title}`,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Recruitment Operations"
        title="Job Management"
        subtitle="Create jobs, set priority, assign to Recruitment Managers, Team Leads, or Recruiters, and track closure approvals."
        action={
          <button
            type="button"
            onClick={() => setJobModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
          >
            <Plus className="w-3.5 h-3.5" /> Create Job
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search code, title, client..." className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl" />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white">
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="On Hold">On Hold</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[900px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Job Code &amp; Title</th>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Assigned Owner</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400">No jobs found. Click &ldquo;Create Job&rdquo; to add one.</td></tr>
              ) : (
                filtered.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{job.title}</div>
                      <div className="text-[11px] font-mono text-indigo-600">{job.code} · {job.location}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{job.client}</td>
                    <td className="py-3.5 px-4">
                      <select
                        value={job.priority}
                        onChange={(e) => updateRequirement(job.id, {priority: e.target.value as JobRequirement['priority']})}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                      >
                        <option>High</option>
                        <option>Medium</option>
                        <option>Normal</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={job.status}
                        onChange={(e) => {
                          const val = e.target.value as JobRequirement['status'];
                          if (val === 'Closed') handleCloseJob(job);
                          else updateRequirement(job.id, {status: val});
                        }}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                      >
                        <option>Open</option>
                        <option>Pending Approval</option>
                        <option>On Hold</option>
                        <option>Closed</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={job.assignedRecruiter || ''}
                        onChange={(e) => updateRequirement(job.id, {assignedRecruiter: e.target.value})}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="">Unassigned</option>
                        <option value="Recruitment Manager">Recruitment Manager</option>
                        <option value="Team Lead">Team Lead</option>
                        {assignees.map((u) => (
                          <option key={u.id} value={u.name}>{u.name} ({u.role})</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button type="button" onClick={() => deleteRequirement(job.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Delete Job">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <AddRequirementModal open={jobModalOpen} onClose={() => setJobModalOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * CANDIDATE MANAGEMENT (WITH DUPLICATE DETECTION & ACCESS AUDIT)
 * ===================================================================== */
export function AdminCandidatesPage() {
  const {candidates, managedUsers, addCandidate, updateCandidateProfile, currentUser} = useAts();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({name: '', title: '', email: '', phone: '', location: '', ownerRecruiter: ''});

  const duplicateEmails = useMemo(() => {
    const counts = new Map<string, number>();
    candidates.forEach((c) => {
      const k = c.email.trim().toLowerCase();
      if (k) counts.set(k, (counts.get(k) || 0) + 1);
    });
    return new Set([...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k));
  }, [candidates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) =>
      [c.name, c.title, c.email, c.phone, c.location, c.ownerRecruiter].join(' ').toLowerCase().includes(q)
    );
  }, [candidates, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) return;
    const initials = form.name.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
    const item: Candidate = {
      id: `can-${Date.now()}`,
      name: form.name.trim(),
      initials: initials || 'CN',
      title: form.title.trim() || 'Candidate',
      location: form.location.trim() || 'Remote',
      timeZone: 'ET',
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      linkedInUrl: '',
      boardSource: 'linkedin',
      stage: 'Sourced',
      onlineStatus: 'Offline',
      lastActive: 'Just added',
      profileUpdated: new Date().toISOString().slice(0, 10),
      experienceYears: 0,
      educationLevel: '',
      workAuthorization: 'US Citizen',
      availability: 'Immediate',
      expectedRate: '',
      currentSalary: '',
      relocation: 'Open',
      matchPercent: 0,
      shortlisted: false,
      viewed: false,
      summary: '',
      primarySkills: [],
      secondarySkills: [],
      preferredSkills: [],
      certifications: [],
      employmentHistory: [],
      education: [],
      resumeVersions: [],
      profileChanges: [],
      notes: [],
      communications: [],
      ownerRecruiter: form.ownerRecruiter || currentUser?.name || 'Admin',
    };
    addCandidate(item);
    setForm({name: '', title: '', email: '', phone: '', location: '', ownerRecruiter: ''});
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Candidate Database"
        title="Candidate Management"
        subtitle="Manage candidate profiles, recruiter ownership, and duplicate record detection."
        action={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700">
            <UserPlus className="w-3.5 h-3.5" /> Add Candidate
          </button>
        }
      />

      {duplicateEmails.size > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2 text-xs font-medium text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Duplicate candidate email detected ({duplicateEmails.size} email{duplicateEmails.size > 1 ? 's' : ''}). Review highlighted rows below.
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search candidate, email, recruiter..." className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl" />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Candidate</th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Stage</th>
                <th className="py-3.5 px-5">Assigned Recruiter</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={4} className="py-12 text-center text-slate-400">No candidates in the database yet.</td></tr>
              ) : (
                filtered.map((c) => {
                  const isDup = duplicateEmails.has(c.email.trim().toLowerCase());
                  return (
                    <tr key={c.id} className={isDup ? 'bg-amber-50/40' : 'hover:bg-slate-50/60'}>
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          {c.name}
                          {isDup && <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-800">Duplicate</span>}
                        </div>
                        <div className="text-[11px] text-slate-500">{c.title} · {c.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">{c.location}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700">{c.stage}</span>
                      </td>
                      <td className="py-3.5 px-5">
                        <select
                          value={c.ownerRecruiter}
                          onChange={(e) => updateCandidateProfile(c.id, {ownerRecruiter: e.target.value})}
                          className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                        >
                          <option value={c.ownerRecruiter}>{c.ownerRecruiter}</option>
                          {managedUsers.filter((u) => u.department === 'Recruitment').map((u) => (
                            <option key={u.id} value={u.name}>{u.name}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Candidate" maxWidth="max-w-md">
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div><label className={labelCls}>Full Name *</label><input required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Title</label><input value={form.title} onChange={(e) => setForm({...form, title: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Email *</label><input required type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Phone</label><input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Location</label><input value={form.location} onChange={(e) => setForm({...form, location: e.target.value})} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white font-semibold rounded-lg">Add Candidate</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * INTERVIEW MANAGEMENT & OFFER APPROVALS
 * ===================================================================== */
export function AdminInterviewsPage() {
  const {interviews, offers, updateOffer} = useAts();
  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Interviews & Offers"
        title="Interview Management"
        subtitle="Track scheduled interviews, feedback outcomes, and offer approvals."
      />
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-xs text-slate-800">Interviews ({interviews.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3 px-5">Candidate</th><th className="py-3 px-4">Job &amp; Client</th><th className="py-3 px-4">Round</th><th className="py-3 px-4">Date &amp; Time</th><th className="py-3 px-5">Outcome</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {interviews.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-400">No interviews scheduled yet.</td></tr>
              ) : (
                interviews.map((i) => (
                  <tr key={i.id}>
                    <td className="py-3 px-5 font-semibold">{i.candidateName}</td>
                    <td className="py-3 px-4">{i.reqTitle} · {i.client}</td>
                    <td className="py-3 px-4">{i.round}</td>
                    <td className="py-3 px-4 tabular-nums">{i.date} · {i.time}</td>
                    <td className="py-3 px-5">{i.selectionStatus || i.outcome}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-xs text-slate-800">Offer Approvals ({offers.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
              <tr><th className="py-3 px-5">Candidate</th><th className="py-3 px-4">Client &amp; Role</th><th className="py-3 px-4">Offered Rate</th><th className="py-3 px-4">Approval</th><th className="py-3 px-5 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {offers.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-slate-400">No offers pending approval.</td></tr>
              ) : (
                offers.map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 px-5 font-semibold">{o.candidateName}</td>
                    <td className="py-3 px-4">{o.client} · {o.reqTitle}</td>
                    <td className="py-3 px-4 font-mono">{o.offeredPayRate}</td>
                    <td className="py-3 px-4">{o.approvalStatus || 'Pending Approval'}</td>
                    <td className="py-3 px-5 text-right">
                      {o.approvalStatus !== 'Approved' && (
                        <button
                          type="button"
                          onClick={() => updateOffer(o.id, {approvalStatus: 'Approved'})}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-lg"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * PLACEMENT MANAGEMENT
 * ===================================================================== */
export function AdminPlacementsPage() {
  const {placements, updatePlacement, addApprovalRequest} = useAts();
  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Joining & Revenue"
        title="Placement Management"
        subtitle="Track candidate joining, onboarding, billing status, and placement approvals."
      />
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Candidate &amp; Code</th>
                <th className="py-3.5 px-4">Client &amp; Role</th>
                <th className="py-3.5 px-4">Start Date</th>
                <th className="py-3.5 px-4">Margin</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {placements.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400">No placements recorded yet.</td></tr>
              ) : (
                placements.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{p.candidateName}</div>
                      <div className="text-[11px] font-mono text-slate-500">{p.placementCode || p.id}</div>
                    </td>
                    <td className="py-3.5 px-4">{p.client} · {p.reqTitle}</td>
                    <td className="py-3.5 px-4 tabular-nums">{p.startDate}</td>
                    <td className="py-3.5 px-4 font-mono text-emerald-700 font-semibold">{moneyFmt(p.totalProjectedMargin)}</td>
                    <td className="py-3.5 px-4">
                      <select
                        value={p.placementStatus || 'Active'}
                        onChange={(e) => updatePlacement(p.id, {placementStatus: e.target.value as typeof p.placementStatus})}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="Active">Active</option>
                        <option value="Completed">Completed</option>
                        <option value="Replaced">Replaced</option>
                        <option value="Backed Out">Backed Out</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          addApprovalRequest({
                            activity: 'Placement Approval',
                            authority: 'Recruitment Manager',
                            requestedBy: 'Admin',
                            targetLabel: `${p.candidateName} — ${p.client}`,
                          })
                        }
                        className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100"
                      >
                        Request Approval
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * CLIENT MANAGEMENT (ENHANCED WITH CRM, DOCS, BILLING & DELETE)
 * ===================================================================== */
export function AdminClientsPage() {
  const {clients, contacts, requirements, currentUser, addClient, updateClient, deleteClient, addContact, addApprovalRequest} = useAts();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClientAccount | null>(null);
  const [contactTarget, setContactTarget] = useState<ClientAccount | null>(null);

  const [form, setForm] = useState({
    companyName: '',
    industry: 'Technology',
    tier: 'Mid-Market' as ClientAccount['tier'],
    city: '',
    state: '',
    primaryContact: '',
    email: '',
    owner: '',
    paymentTerms: 'Net 30',
    msaStatus: 'Signed' as ClientAccount['msaStatus'],
    status: 'Active' as NonNullable<ClientAccount['status']>,
    documents: [] as {id: string; name: string; type: string; uploadedAt: string}[],
  });

  const [contactForm, setContactForm] = useState({name: '', title: 'Hiring Manager', email: '', phone: ''});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [c.companyName, c.industry, c.primaryContact, c.owner, c.city, c.state].join(' ').toLowerCase().includes(q)
    );
  }, [clients, search]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      companyName: '', industry: 'Technology', tier: 'Mid-Market', city: '', state: '',
      primaryContact: '', email: '', owner: currentUser?.name || 'Admin', paymentTerms: 'Net 30',
      msaStatus: 'Signed', status: 'Active', documents: [],
    });
    setModalOpen(true);
  };

  const openEdit = (cl: ClientAccount) => {
    setEditing(cl);
    setForm({
      companyName: cl.companyName, industry: cl.industry, tier: cl.tier, city: cl.city || '', state: cl.state || '',
      primaryContact: cl.primaryContact, email: cl.email || '', owner: cl.owner, paymentTerms: cl.paymentTerms || 'Net 30',
      msaStatus: cl.msaStatus, status: cl.status || 'Active', documents: cl.documents || [],
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) return;
    if (editing) {
      updateClient(editing.id, form);
    } else {
      addClient({
        id: `cl-${Date.now()}`,
        ...form,
        activeReqs: 0,
        totalRevenueYtd: 0,
        msaFile: form.documents[0]?.name || '',
      });
      addApprovalRequest({
        activity: 'Client Contract Approval',
        authority: 'Director / Authorized Manager',
        requestedBy: currentUser?.name || 'Admin',
        targetLabel: `${form.companyName} (${form.msaStatus})`,
      });
    }
    setModalOpen(false);
  };

  const handleDocAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setForm((prev) => ({
      ...prev,
      documents: [...prev.documents, {id: `cdoc-${Date.now()}`, name: file.name, type: 'Contract', uploadedAt: new Date().toISOString().slice(0, 10)}],
    }));
    e.target.value = '';
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactTarget || !contactForm.name.trim()) return;
    addContact({
      id: `ct-${Date.now()}`,
      name: contactForm.name.trim(),
      title: contactForm.title.trim(),
      company: contactTarget.companyName,
      email: contactForm.email.trim(),
      phone: contactForm.phone.trim(),
      roleType: 'Hiring Manager',
      decisionMaker: true,
      lastContacted: 'Just now',
      owner: currentUser?.name || 'Admin',
    });
    setContactForm({name: '', title: 'Hiring Manager', email: '', phone: ''});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Accounts & Contracts"
        title="Client Management"
        subtitle="Manage clients, CRM ownership, contacts, agreements, documents, billing terms, and status."
        action={
          <button type="button" onClick={openAdd} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700">
            <Plus className="w-3.5 h-3.5" /> Add Client
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search clients, industry, contact..." className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl" />
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[840px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Client</th>
                <th className="py-3.5 px-4">Relationship Mgr</th>
                <th className="py-3.5 px-4">Contacts &amp; Reqs</th>
                <th className="py-3.5 px-4">Billing / MSA</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400">No clients added yet.</td></tr>
              ) : (
                filtered.map((cl) => {
                  const clientContacts = contacts.filter((c) => c.company === cl.companyName);
                  const clientReqs = requirements.filter((r) => r.client === cl.companyName);
                  return (
                    <tr key={cl.id} className="hover:bg-slate-50/60">
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">{cl.companyName}</div>
                        <div className="text-[11px] text-slate-500">{cl.industry} · {cl.city ? `${cl.city}, ${cl.state}` : cl.tier}</div>
                      </td>
                      <td className="py-4 px-4 text-slate-700">{cl.owner}</td>
                      <td className="py-4 px-4 space-x-2">
                        <button type="button" onClick={() => setContactTarget(cl)} className="text-xs font-semibold text-indigo-600 hover:underline">
                          {clientContacts.length} Contacts
                        </button>
                        <span className="text-slate-400">·</span>
                        <span className="tabular-nums text-slate-700">{clientReqs.length} Reqs</span>
                      </td>
                      <td className="py-4 px-4 text-[11px] text-slate-600">
                        <div>{cl.paymentTerms || 'Net 30'}</div>
                        <div className="text-slate-400">MSA: {cl.msaStatus} · {(cl.documents || []).length} docs</div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${(cl.status || 'Active') === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {cl.status || 'Active'}
                        </span>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEdit(cl)} className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg" title="Edit Client"><Edit2 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => deleteClient(cl.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg" title="Delete Client"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Client Information' : 'Add Client'} maxWidth="max-w-lg">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div className="sm:col-span-2"><label className={labelCls}>Company Name *</label><input required value={form.companyName} onChange={(e) => setForm({...form, companyName: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Industry</label><input value={form.industry} onChange={(e) => setForm({...form, industry: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Client Tier</label><select value={form.tier} onChange={(e) => setForm({...form, tier: e.target.value as ClientAccount['tier']})} className={inputCls}><option>Enterprise</option><option>Mid-Market</option><option>Strategic MSP</option></select></div>
          <div><label className={labelCls}>Primary Contact</label><input value={form.primaryContact} onChange={(e) => setForm({...form, primaryContact: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Contact Email</label><input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Relationship Manager</label><input value={form.owner} onChange={(e) => setForm({...form, owner: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Payment Terms</label><input value={form.paymentTerms} onChange={(e) => setForm({...form, paymentTerms: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>MSA Status</label><select value={form.msaStatus} onChange={(e) => setForm({...form, msaStatus: e.target.value as ClientAccount['msaStatus']})} className={inputCls}><option>Signed</option><option>In Review</option><option>Draft</option></select></div>
          <div><label className={labelCls}>Status</label><select value={form.status} onChange={(e) => setForm({...form, status: e.target.value as NonNullable<ClientAccount['status']>})} className={inputCls}><option>Active</option><option>Onboarding</option><option>Inactive</option></select></div>
          <div className="sm:col-span-2 border border-dashed border-slate-300 rounded-xl p-3 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-600">Client Agreements / Documents ({form.documents.length})</span>
            <label className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 rounded-lg cursor-pointer hover:bg-slate-200">
              <FileUp className="w-3 h-3" /> Attach File
              <input type="file" onChange={handleDocAttach} className="hidden" />
            </label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">{editing ? 'Save Changes' : 'Add Client'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!contactTarget} onClose={() => setContactTarget(null)} title={`Contacts — ${contactTarget?.companyName || ''}`} maxWidth="max-w-lg">
        <div className="space-y-4 text-xs">
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {contacts.filter((c) => c.company === contactTarget?.companyName).length === 0 ? (
              <div className="py-6 text-center text-slate-400">No contacts added yet.</div>
            ) : (
              contacts.filter((c) => c.company === contactTarget?.companyName).map((ct) => (
                <div key={ct.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900">{ct.name}</div>
                    <div className="text-[11px] text-slate-500">{ct.title} · {ct.email}</div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">{ct.phone}</span>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <input required placeholder="Contact Name *" value={contactForm.name} onChange={(e) => setContactForm({...contactForm, name: e.target.value})} className={inputCls} />
            <input placeholder="Title" value={contactForm.title} onChange={(e) => setContactForm({...contactForm, title: e.target.value})} className={inputCls} />
            <input type="email" placeholder="Email" value={contactForm.email} onChange={(e) => setContactForm({...contactForm, email: e.target.value})} className={inputCls} />
            <input placeholder="Phone" value={contactForm.phone} onChange={(e) => setContactForm({...contactForm, phone: e.target.value})} className={inputCls} />
            <button type="submit" className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              <UserPlus className="w-3.5 h-3.5" /> Add Contact
            </button>
          </form>
        </div>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * LEAD MANAGEMENT (ASSIGN, TRANSFER OWNERSHIP, CONVERT TO CLIENT)
 * ===================================================================== */
export function AdminLeadsPage() {
  const {leads, managedUsers, addLead, updateLead, deleteLead, convertLeadToClient, currentUser} = useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({companyName: '', contactName: '', email: '', phone: '', estimatedValue: 0, owner: ''});

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) return;
    const item: SalesLead = {
      id: `ld-${Date.now()}`,
      leadCode: `LD-${Date.now().toString().slice(-4)}`,
      companyName: form.companyName.trim(),
      industry: 'Technology',
      contactName: form.contactName.trim(),
      contactTitle: 'Hiring Manager',
      email: form.email.trim(),
      phone: form.phone.trim(),
      source: 'Inbound Web',
      stage: 'New',
      estimatedValue: Number(form.estimatedValue) || 0,
      owner: form.owner || currentUser?.name || 'Admin',
      nextFollowUp: new Date().toISOString().slice(0, 10),
      notes: '',
    };
    addLead(item);
    setForm({companyName: '', contactName: '', email: '', phone: '', estimatedValue: 0, owner: ''});
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Sales Pipeline"
        title="Lead Management"
        subtitle="Add leads, assign sales owners, transfer ownership, and convert qualified leads into clients."
        action={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700">
            <Plus className="w-3.5 h-3.5" /> Add Lead
          </button>
        }
      />

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr><th className="py-3.5 px-5">Company &amp; Contact</th><th className="py-3.5 px-4">Est. Value</th><th className="py-3.5 px-4">Stage</th><th className="py-3.5 px-4">Assigned Owner</th><th className="py-3.5 px-5 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.length === 0 ? (
                <tr><td colSpan={5} className="py-12 text-center text-slate-400">No leads created yet.</td></tr>
              ) : (
                leads.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3.5 px-5"><div className="font-bold text-slate-900">{l.companyName}</div><div className="text-[11px] text-slate-500">{l.contactName} · {l.email}</div></td>
                    <td className="py-3.5 px-4 font-mono">{moneyFmt(l.estimatedValue)}</td>
                    <td className="py-3.5 px-4">{l.stage}</td>
                    <td className="py-3.5 px-4">
                      <select
                        value={l.owner}
                        onChange={(e) => updateLead(l.id, {owner: e.target.value})}
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                      >
                        <option value={l.owner}>{l.owner}</option>
                        {managedUsers.filter((u) => u.department === 'Sales').map((u) => (
                          <option key={u.id} value={u.name}>{u.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-1.5 whitespace-nowrap">
                      {l.stage !== 'Converted' && (
                        <button type="button" onClick={() => convertLeadToClient(l.id)} className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100">
                          Convert to Client
                        </button>
                      )}
                      <button type="button" onClick={() => deleteLead(l.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Lead" maxWidth="max-w-md">
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div><label className={labelCls}>Company Name *</label><input required value={form.companyName} onChange={(e) => setForm({...form, companyName: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Contact Name</label><input value={form.contactName} onChange={(e) => setForm({...form, contactName: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Email</label><input type="email" value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Phone</label><input value={form.phone} onChange={(e) => setForm({...form, phone: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Estimated Value ($)</label><input type="number" value={form.estimatedValue} onChange={(e) => setForm({...form, estimatedValue: Number(e.target.value)})} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded-lg">Add Lead</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * FINANCE & REVENUE MANAGEMENT
 * ===================================================================== */
export function AdminFinancePage() {
  const {invoices, addInvoice, markInvoicePaid, deleteInvoice, addApprovalRequest} = useAts();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({client: '', period: 'Monthly', amount: 0, dueDate: new Date().toISOString().slice(0, 10)});

  const collected = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
  const pending = invoices.filter((i) => i.status !== 'Paid').reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.client.trim() || Number(form.amount) <= 0) return;
    const inv: InvoiceRecord = {
      id: `inv-${Date.now()}`,
      invoiceNo: `INV-${Date.now().toString().slice(-5)}`,
      client: form.client.trim(),
      period: form.period,
      amount: Number(form.amount),
      totalPayable: Number(form.amount),
      marginAmount: Math.round(Number(form.amount) * 0.2),
      dueDate: form.dueDate,
      status: 'Pending',
    };
    addInvoice(inv);
    addApprovalRequest({
      activity: 'Financial Approval',
      authority: 'Finance Manager / Director',
      requestedBy: 'Admin',
      targetLabel: `${inv.invoiceNo} — ${inv.client} (${moneyFmt(inv.amount)})`,
    });
    setForm({client: '', period: 'Monthly', amount: 0, dueDate: new Date().toISOString().slice(0, 10)});
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Finance & Billing"
        title="Finance & Revenue"
        subtitle="Track invoices, collected and pending revenue, and submit financial authorization requests."
        action={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700">
            <Plus className="w-3.5 h-3.5" /> Create Invoice
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-[11px] text-slate-500">Collected Revenue</div><div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{moneyFmt(collected)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-[11px] text-slate-500">Pending Receivables</div><div className="text-2xl font-bold tabular-nums text-rose-700 mt-1">{moneyFmt(pending)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-[11px] text-slate-500">Total Invoices</div><div className="text-2xl font-bold tabular-nums mt-1">{invoices.length}</div></div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[740px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr><th className="py-3.5 px-5">Invoice #</th><th className="py-3.5 px-4">Client</th><th className="py-3.5 px-4">Amount</th><th className="py-3.5 px-4">Due Date</th><th className="py-3.5 px-4">Status</th><th className="py-3.5 px-5 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400">No invoices created yet.</td></tr>
              ) : (
                invoices.map((i) => (
                  <tr key={i.id}>
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900">{i.invoiceNo}</td>
                    <td className="py-3.5 px-4">{i.client}</td>
                    <td className="py-3.5 px-4 font-mono">{moneyFmt(i.totalPayable || i.amount)}</td>
                    <td className="py-3.5 px-4 tabular-nums">{i.dueDate}</td>
                    <td className="py-3.5 px-4">{i.status}</td>
                    <td className="py-3.5 px-5 text-right space-x-1.5">
                      {i.status !== 'Paid' && (
                        <button type="button" onClick={() => markInvoicePaid(i.id)} className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-lg">Mark Paid</button>
                      )}
                      <button type="button" onClick={() => deleteInvoice(i.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Invoice" maxWidth="max-w-md">
        <form onSubmit={handleAdd} className="space-y-3 text-xs">
          <div><label className={labelCls}>Client *</label><input required value={form.client} onChange={(e) => setForm({...form, client: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Period</label><input value={form.period} onChange={(e) => setForm({...form, period: e.target.value})} className={inputCls} /></div>
          <div><label className={labelCls}>Amount ($) *</label><input required type="number" min={1} value={form.amount} onChange={(e) => setForm({...form, amount: Number(e.target.value)})} className={inputCls} /></div>
          <div><label className={labelCls}>Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm({...form, dueDate: e.target.value})} className={inputCls} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-3 py-1.5 border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded-lg">Issue Invoice</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* =====================================================================
 * SALES MANAGEMENT
 * ===================================================================== */
export function AdminSalesPage() {
  const {leads, meetings, clients, deals, invoices} = useAts();
  const [tab, setTab] = useState<'leads' | 'activities' | 'clients' | 'revenue' | 'deals'>('leads');

  const collected = invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
  const pending = invoices.filter((i) => i.status !== 'Paid').reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
  const wonDeals = deals.filter((d) => d.stage === 'Won Deals' || d.stage === 'Closed Won').length;
  const conversionRate = deals.length ? `${Math.round((wonDeals / deals.length) * 100)}%` : '0%';

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Revenue & Pipeline"
        title="Sales Management"
        subtitle="Monitor leads, sales activities, new clients, revenue, deals, targets, and conversions."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-[11px] text-slate-500">Total Leads</div><div className="text-2xl font-bold tabular-nums mt-1">{leads.length}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-[11px] text-slate-500">Collected Revenue</div><div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{moneyFmt(collected)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-[11px] text-slate-500">Pending Revenue</div><div className="text-2xl font-bold tabular-nums text-rose-700 mt-1">{moneyFmt(pending)}</div></div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="text-[11px] text-slate-500">Deal Conversion Rate</div><div className="text-2xl font-bold tabular-nums text-indigo-700 mt-1">{conversionRate}</div></div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            {id: 'leads', label: 'Leads', icon: Users},
            {id: 'activities', label: 'Sales Activities', icon: Calendar},
            {id: 'clients', label: 'New Clients', icon: Building2},
            {id: 'revenue', label: 'Revenue', icon: DollarSign},
            {id: 'deals', label: 'Deals & Conversions', icon: TrendingUp},
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border ${tab === t.id ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {tab === 'leads' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500"><tr><th className="py-3 px-5">Company</th><th className="py-3 px-4">Contact</th><th className="py-3 px-4">Owner</th><th className="py-3 px-5">Stage</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {leads.length === 0 ? <tr><td colSpan={4} className="py-10 text-center text-slate-400">No leads logged yet.</td></tr> : leads.map((l) => <tr key={l.id}><td className="py-3 px-5 font-semibold">{l.companyName}</td><td className="py-3 px-4">{l.contactName}</td><td className="py-3 px-4">{l.owner}</td><td className="py-3 px-5">{l.stage}</td></tr>)}
            </tbody>
          </table>
        )}
        {tab === 'activities' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500"><tr><th className="py-3 px-5">Title</th><th className="py-3 px-4">Company</th><th className="py-3 px-4">Date</th><th className="py-3 px-5">Owner</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {meetings.length === 0 ? <tr><td colSpan={4} className="py-10 text-center text-slate-400">No sales activities recorded yet.</td></tr> : meetings.map((m) => <tr key={m.id}><td className="py-3 px-5 font-semibold">{m.title}</td><td className="py-3 px-4">{m.company}</td><td className="py-3 px-4 tabular-nums">{m.date} · {m.time}</td><td className="py-3 px-5">{m.owner}</td></tr>)}
            </tbody>
          </table>
        )}
        {tab === 'clients' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500"><tr><th className="py-3 px-5">Client</th><th className="py-3 px-4">Industry</th><th className="py-3 px-4">Owner</th><th className="py-3 px-5">MSA</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {clients.length === 0 ? <tr><td colSpan={4} className="py-10 text-center text-slate-400">No clients added yet.</td></tr> : clients.map((c) => <tr key={c.id}><td className="py-3 px-5 font-semibold">{c.companyName}</td><td className="py-3 px-4">{c.industry}</td><td className="py-3 px-4">{c.owner}</td><td className="py-3 px-5">{c.msaStatus}</td></tr>)}
            </tbody>
          </table>
        )}
        {tab === 'revenue' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500"><tr><th className="py-3 px-5">Invoice</th><th className="py-3 px-4">Client</th><th className="py-3 px-4">Amount</th><th className="py-3 px-5">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.length === 0 ? <tr><td colSpan={4} className="py-10 text-center text-slate-400">No invoices recorded yet.</td></tr> : invoices.map((i) => <tr key={i.id}><td className="py-3 px-5 font-mono font-semibold">{i.invoiceNo}</td><td className="py-3 px-4">{i.client}</td><td className="py-3 px-4 tabular-nums">{moneyFmt(i.totalPayable || i.amount)}</td><td className="py-3 px-5">{i.status}</td></tr>)}
            </tbody>
          </table>
        )}
        {tab === 'deals' && (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500"><tr><th className="py-3 px-5">Deal</th><th className="py-3 px-4">Client</th><th className="py-3 px-4">Value</th><th className="py-3 px-5">Stage</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {deals.length === 0 ? <tr><td colSpan={4} className="py-10 text-center text-slate-400">No deals created yet.</td></tr> : deals.map((d) => <tr key={d.id}><td className="py-3 px-5 font-semibold">{d.title}</td><td className="py-3 px-4">{d.company}</td><td className="py-3 px-4 tabular-nums">{moneyFmt(d.value)}</td><td className="py-3 px-5">{d.stage}</td></tr>)}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
 * REPORTS & ANALYTICS (WITH EXPORT AUDIT LOGGING)
 * ===================================================================== */
const ADMIN_REPORT_TABS = [
  'Employee Performance',
  'Recruiter Performance',
  'Team Performance',
  'Recruitment Reports',
  'Sales Reports',
  'Client Reports',
  'Placement Reports',
] as const;

export function AdminReportsPage() {
  const {
    managedUsers,
    requirements,
    candidates,
    submissions,
    interviews,
    placements,
    leads,
    clients,
    deals,
    invoices,
    approvals,
    reportExportLogs,
    platformSettings,
    currentUser,
    recordReportExport,
    notify,
  } = useAts();

  const [tab, setTab] = useState<(typeof ADMIN_REPORT_TABS)[number]>('Employee Performance');
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfScope, setPdfScope] = useState<'tab' | 'full'>('full');
  const [letterhead, setLetterhead] = useState({
    companyName: platformSettings.general.platformName || 'SAGES ATS',
    tagline: 'Administrative Operations & Talent Intelligence',
    email: platformSettings.general.supportEmail || 'support@sages-ats.com',
    phone: '',
    address: '',
    website: '',
    notes: '',
    confidential: true,
    includeSignOff: true,
  });

  const handleExport = () => {
    const rows =
      tab === 'Employee Performance'
        ? managedUsers.map((u) => ({Name: u.name, ID: u.employeeCode || '', Role: u.role, Dept: u.departmentName || u.department, Status: u.status}))
        : tab === 'Client Reports'
        ? clients.map((c) => ({Client: c.companyName, Industry: c.industry, Status: c.status || 'Active', Revenue: c.totalRevenueYtd}))
        : tab === 'Placement Reports'
        ? placements.map((p) => ({Candidate: p.candidateName, Client: p.client, Role: p.reqTitle, Start: p.startDate, Margin: p.totalProjectedMargin}))
        : requirements.map((r) => ({Code: r.code, Title: r.title, Client: r.client, Status: r.status}));
    exportCsv(`admin-${tab.toLowerCase().replace(/\s+/g, '-')}.csv`, rows);
    recordReportExport(tab, 'CSV');
    notify(`${tab} exported & logged`, 'success');
  };

  const openPdfModal = () => {
    setLetterhead((prev) => ({
      ...prev,
      companyName: prev.companyName || platformSettings.general.platformName || 'SAGES ATS',
      email: prev.email || platformSettings.general.supportEmail || '',
    }));
    setPdfModalOpen(true);
  };

  const handleExportPdf = (e: React.FormEvent) => {
    e.preventDefault();
    const collectedRev = invoices
      .filter((i) => i.status === 'Paid')
      .reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
    const pendingRev = invoices
      .filter((i) => i.status !== 'Paid')
      .reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
    const totalMargin = placements.reduce((s, p) => s + (p.totalProjectedMargin || 0), 0);

    const empSection: PdfSectionTable = {
      title: 'Employees & Team Overview',
      columns: ['ID', 'Name', 'Department', 'Designation', 'Role', 'Status'],
      rows: managedUsers.map((u) => [
        u.employeeCode || '—',
        u.name,
        u.departmentName || u.department,
        u.designation || '—',
        u.role,
        u.status,
      ]),
      emptyMessage: 'No employee records added yet.',
    };

    const jobsSection: PdfSectionTable = {
      title: 'Job Requirements & Recruitment',
      columns: ['Code', 'Title', 'Client', 'Priority', 'Status', 'Assigned'],
      rows: requirements.map((r) => [
        r.code,
        r.title,
        r.client,
        r.priority,
        r.status,
        r.assignedRecruiter || 'Unassigned',
      ]),
      emptyMessage: 'No job requirements created yet.',
    };

    const clientsSection: PdfSectionTable = {
      title: 'Client Accounts',
      columns: ['Company', 'Industry', 'Tier', 'Owner', 'MSA', 'Status'],
      rows: clients.map((c) => [
        c.companyName,
        c.industry,
        c.tier,
        c.owner,
        c.msaStatus,
        c.status || 'Active',
      ]),
      emptyMessage: 'No client accounts recorded yet.',
    };

    const salesSection: PdfSectionTable = {
      title: 'Sales Leads & Revenue Invoices',
      columns: ['Invoice #', 'Client', 'Period', 'Amount', 'Due Date', 'Status'],
      rows: invoices.map((i) => [
        i.invoiceNo,
        i.client,
        i.period,
        moneyFmt(i.totalPayable || i.amount),
        i.dueDate,
        i.status,
      ]),
      emptyMessage: 'No invoices recorded yet.',
    };

    const placementsSection: PdfSectionTable = {
      title: 'Placements Summary',
      columns: ['Candidate', 'Client', 'Role', 'Start Date', 'Margin', 'Status'],
      rows: placements.map((p) => [
        p.candidateName,
        p.client,
        p.reqTitle,
        p.startDate,
        moneyFmt(p.totalProjectedMargin),
        p.placementStatus || 'Active',
      ]),
      emptyMessage: 'No placements recorded yet.',
    };

    let reportTitle = 'Administrative Executive Summary Report';
    let reportSubtitle = 'Comprehensive operational overview across workforce, recruitment, clients, sales, and placements.';
    let kpis: PdfKpiItem[] = [
      {label: 'Total Employees', value: String(managedUsers.length)},
      {label: 'Active Jobs', value: String(requirements.filter((r) => r.status === 'Open').length)},
      {label: 'Total Candidates', value: String(candidates.length)},
      {label: 'Total Interviews', value: String(interviews.length)},
      {label: 'Total Placements', value: String(placements.length)},
      {label: 'Active Clients', value: String(clients.filter((c) => (c.status || 'Active') === 'Active').length)},
      {label: 'Collected Revenue', value: moneyFmt(collectedRev)},
      {label: 'Pending Approvals', value: String(approvals.filter((a) => a.status === 'Pending').length)},
    ];
    let sections: PdfSectionTable[] = [
      empSection,
      jobsSection,
      clientsSection,
      salesSection,
      placementsSection,
    ];

    if (pdfScope === 'tab') {
      reportTitle = `${tab} Report`;
      reportSubtitle = `Official administrative summary export for ${tab}.`;
      if (tab === 'Employee Performance' || tab === 'Team Performance') {
        kpis = [
          {label: 'Total Employees', value: String(managedUsers.length)},
          {label: 'Recruitment Team', value: String(managedUsers.filter((u) => u.department === 'Recruitment').length)},
          {label: 'Sales Team', value: String(managedUsers.filter((u) => u.department === 'Sales').length)},
          {label: 'Active Staff', value: String(managedUsers.filter((u) => u.status === 'Active').length)},
        ];
        sections = [empSection];
      } else if (tab === 'Recruiter Performance' || tab === 'Recruitment Reports') {
        kpis = [
          {label: 'Active Jobs', value: String(requirements.filter((r) => r.status === 'Open').length)},
          {label: 'Candidates', value: String(candidates.length)},
          {label: 'Submissions', value: String(submissions.length)},
          {label: 'Interviews', value: String(interviews.length)},
        ];
        sections = [jobsSection];
      } else if (tab === 'Sales Reports') {
        kpis = [
          {label: 'Total Leads', value: String(leads.length)},
          {label: 'Total Deals', value: String(deals.length)},
          {label: 'Collected Revenue', value: moneyFmt(collectedRev)},
          {label: 'Pending Receivables', value: moneyFmt(pendingRev)},
        ];
        sections = [salesSection];
      } else if (tab === 'Client Reports') {
        kpis = [
          {label: 'Total Clients', value: String(clients.length)},
          {label: 'Active Clients', value: String(clients.filter((c) => (c.status || 'Active') === 'Active').length)},
          {label: 'Open Reqs', value: String(requirements.filter((r) => r.status === 'Open').length)},
          {label: 'Collected Revenue', value: moneyFmt(collectedRev)},
        ];
        sections = [clientsSection];
      } else {
        kpis = [
          {label: 'Total Placements', value: String(placements.length)},
          {label: 'Active Placements', value: String(placements.filter((p) => (p.placementStatus || 'Active') === 'Active').length)},
          {label: 'Projected Margin', value: moneyFmt(totalMargin)},
          {label: 'Clients Served', value: String(clients.length)},
        ];
        sections = [placementsSection];
      }
    }

    const slug = (pdfScope === 'full' ? 'executive-summary' : tab).toLowerCase().replace(/\s+/g, '-');
    const dateStamp = new Date().toISOString().slice(0, 10);
    const refCode = `RPT-${dateStamp.replace(/-/g, '')}-${String(reportExportLogs.length + 1).padStart(3, '0')}`;

    generateAdminLetterheadPdf({
      reportTitle,
      reportSubtitle,
      reportRef: refCode,
      preparedBy: currentUser?.name || 'Admin',
      preparedByRole: currentUser?.role || 'Administrator',
      letterhead,
      kpis,
      sections,
      fileName: `${slug}-${dateStamp}.pdf`,
    });

    const logName = pdfScope === 'full' ? 'Executive Summary (Letterhead)' : `${tab} (Letterhead)`;
    recordReportExport(logName, 'PDF');
    notify(`${logName} downloaded as PDF`, 'success');
    setPdfModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Insights & Export Governance"
        title="Reports & Analytics"
        subtitle="Role-scoped operational reports with CSV and company letterhead PDF export tracking."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={openPdfModal} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700">
              <FileText className="w-3.5 h-3.5" /> Export PDF (Letterhead)
            </button>
            <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {ADMIN_REPORT_TABS.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`px-3.5 py-2 text-xs font-semibold rounded-xl border ${tab === t ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-indigo-600" /> {tab}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {(tab === 'Employee Performance' || tab === 'Team Performance') && (
            <>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Total Employees</div><div className="text-2xl font-bold tabular-nums mt-1">{managedUsers.length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Recruitment Team</div><div className="text-2xl font-bold tabular-nums text-indigo-700 mt-1">{managedUsers.filter((u) => u.department === 'Recruitment').length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Sales Team</div><div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{managedUsers.filter((u) => u.department === 'Sales').length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Active Staff</div><div className="text-2xl font-bold tabular-nums mt-1">{managedUsers.filter((u) => u.status === 'Active').length}</div></div>
            </>
          )}
          {(tab === 'Recruiter Performance' || tab === 'Recruitment Reports') && (
            <>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Active Jobs</div><div className="text-2xl font-bold tabular-nums mt-1">{requirements.filter((r) => r.status === 'Open').length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Candidates</div><div className="text-2xl font-bold tabular-nums mt-1">{candidates.length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Submissions</div><div className="text-2xl font-bold tabular-nums text-indigo-700 mt-1">{submissions.length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Interviews</div><div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{interviews.length}</div></div>
            </>
          )}
          {tab === 'Sales Reports' && (
            <>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Leads</div><div className="text-2xl font-bold tabular-nums mt-1">{leads.length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Deals</div><div className="text-2xl font-bold tabular-nums mt-1">{deals.length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Collected</div><div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{moneyFmt(invoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0))}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Pending Inv</div><div className="text-2xl font-bold tabular-nums text-rose-700 mt-1">{invoices.filter((i) => i.status !== 'Paid').length}</div></div>
            </>
          )}
          {(tab === 'Client Reports' || tab === 'Placement Reports') && (
            <>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Clients</div><div className="text-2xl font-bold tabular-nums mt-1">{clients.length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Placements</div><div className="text-2xl font-bold tabular-nums text-emerald-700 mt-1">{placements.length}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Total Margin</div><div className="text-2xl font-bold tabular-nums mt-1">{moneyFmt(placements.reduce((s, p) => s + p.totalProjectedMargin, 0))}</div></div>
              <div className="border border-slate-200 rounded-xl p-4"><div className="text-[11px] text-slate-500">Reports Exported</div><div className="text-2xl font-bold tabular-nums text-indigo-700 mt-1">{reportExportLogs.length}</div></div>
            </>
          )}
        </div>
      </div>

      {/* Export History Audit Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold text-slate-800">Report Export History ({reportExportLogs.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500"><tr><th className="py-2.5 px-5">Report</th><th className="py-2.5 px-4">Format</th><th className="py-2.5 px-4">Exported By</th><th className="py-2.5 px-5">Timestamp</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {reportExportLogs.length === 0 ? (
                <tr><td colSpan={4} className="py-8 text-center text-slate-400">No reports exported yet.</td></tr>
              ) : (
                reportExportLogs.slice(0, 15).map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5 px-5 font-semibold">{e.reportName}</td>
                    <td className="py-2.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${e.format === 'PDF' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        {e.format}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">{e.exportedBy}</td>
                    <td className="py-2.5 px-5 text-slate-500">{e.timestamp}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PDF Letterhead Export Modal */}
      <Modal open={pdfModalOpen} onClose={() => setPdfModalOpen(false)} title="Export PDF Report with Company Letterhead" maxWidth="max-w-xl">
        <form onSubmit={handleExportPdf} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>Report Scope</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPdfScope('full')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${pdfScope === 'full' ? 'bg-indigo-50 border-indigo-500 text-indigo-800' : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  Full Executive Summary
                  <div className="text-[10px] font-normal opacity-80">All 5 operational sections</div>
                </button>
                <button
                  type="button"
                  onClick={() => setPdfScope('tab')}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors ${pdfScope === 'tab' ? 'bg-indigo-50 border-indigo-500 text-indigo-800' : 'bg-white border-slate-200 text-slate-600'}`}
                >
                  Current Tab Only
                  <div className="text-[10px] font-normal opacity-80 truncate">{tab}</div>
                </button>
              </div>
            </div>

            <div>
              <label className={labelCls}>Company Name *</label>
              <input required value={letterhead.companyName} onChange={(e) => setLetterhead({...letterhead, companyName: e.target.value})} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Header Tagline</label>
              <input value={letterhead.tagline} onChange={(e) => setLetterhead({...letterhead, tagline: e.target.value})} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Contact Email</label>
              <input type="email" value={letterhead.email} onChange={(e) => setLetterhead({...letterhead, email: e.target.value})} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Phone Number</label>
              <input value={letterhead.phone} onChange={(e) => setLetterhead({...letterhead, phone: e.target.value})} placeholder="+1 (555) 000-0000" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Website</label>
              <input value={letterhead.website} onChange={(e) => setLetterhead({...letterhead, website: e.target.value})} placeholder="www.company.com" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Office Address</label>
              <input value={letterhead.address} onChange={(e) => setLetterhead({...letterhead, address: e.target.value})} placeholder="City, State, Country" className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Executive Summary Notes (optional)</label>
              <textarea
                rows={2}
                value={letterhead.notes}
                onChange={(e) => setLetterhead({...letterhead, notes: e.target.value})}
                placeholder="Add commentary or highlights to appear on the PDF..."
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={letterhead.confidential} onChange={(e) => setLetterhead({...letterhead, confidential: e.target.checked})} className="rounded border-slate-300" />
              Mark as Confidential
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input type="checkbox" checked={letterhead.includeSignOff} onChange={(e) => setLetterhead({...letterhead, includeSignOff: e.target.checked})} className="rounded border-slate-300" />
              Include Authorization Sign-Off
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setPdfModalOpen(false)} className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg">
              Cancel
            </button>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">
              <FileText className="w-3.5 h-3.5" /> Download PDF
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
