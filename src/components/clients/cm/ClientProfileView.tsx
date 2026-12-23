import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Building2,
  Edit3,
  ExternalLink,
  Mail,
  Phone,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ClientAccount,
  ClientActivityRecord,
  ClientActivityType,
  ClientContact,
  ClientNoteRecord,
  CrmAttachment,
  InterviewRecord,
  SubmissionRecord,
} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {canReassignClient} from '../../../utils/clientAccessControl';
import {Modal} from '../../shared/UIPrimitives';
import {
  CLIENT_ACTIVITY_TYPES,
  CLIENT_DOCUMENT_CATEGORIES,
  CLIENT_SUBMISSION_STATUSES,
  clientMatchesContact,
  ClientPermissions,
  CM_TOKENS,
  generateNextCode,
  SALES_EXECUTIVES,
  statusColorClass,
  todayIso,
} from './cmTheme';
import {ClientContactModal} from './ClientContactModal';
import {ClientJobOrderModal} from './ClientJobOrderModal';

export type ClientProfileTab =
  | 'overview'
  | 'company'
  | 'contacts'
  | 'jobs'
  | 'submissions'
  | 'interviews'
  | 'offers'
  | 'placements'
  | 'activities'
  | 'notes'
  | 'documents'
  | 'communication';

const PROFILE_TABS: {id: ClientProfileTab; label: string}[] = [
  {id: 'overview', label: 'Overview'},
  {id: 'company', label: 'Company Info'},
  {id: 'contacts', label: 'Client Contacts'},
  {id: 'jobs', label: 'Job Orders'},
  {id: 'submissions', label: 'Submissions'},
  {id: 'interviews', label: 'Interviews'},
  {id: 'offers', label: 'Offers'},
  {id: 'placements', label: 'Placements'},
  {id: 'activities', label: 'Activities & Follow-ups'},
  {id: 'notes', label: 'Notes'},
  {id: 'documents', label: 'Documents'},
  {id: 'communication', label: 'Communication'},
];

interface ClientProfileViewProps {
  client: ClientAccount;
  clients: ClientAccount[];
  perms: ClientPermissions;
  initialTab?: ClientProfileTab;
  onBack: () => void;
  onEditClient: () => void;
  onDeleted: () => void;
}

export function ClientProfileView({
  client,
  clients,
  perms,
  initialTab = 'overview',
  onBack,
  onEditClient,
  onDeleted,
}: ClientProfileViewProps) {
  const {
    contacts,
    requirements,
    submissions,
    interviews,
    offers,
    placements,
    candidates,
    auditLogs,
    managedUsers,
    updateClient,
    deleteClient,
    reassignClient,
    deleteContact,
    updateRequirement,
    addSubmission,
    updateSubmissionStatus,
    addInterview,
    updateInterview,
    updateOfferStatus,
    currentUser,
    notify,
  } = useAts();

  const allowReassign = useMemo(
    () => canReassignClient(client, currentUser, managedUsers),
    [client, currentUser, managedUsers]
  );

  const salesOwnerOptions = useMemo(() => {
    const dynamic = managedUsers
      .filter((u) => u.status === 'Active' && u.department === 'Sales')
      .map((u) => u.name);
    return Array.from(new Set([...dynamic, ...SALES_EXECUTIVES]));
  }, [managedUsers]);

  const [tab, setTab] = useState<ClientProfileTab>(initialTab);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ClientContact | null>(null);
  const [jobModalOpen, setJobModalOpen] = useState(false);

  // Submission quick add state
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [subCandId, setSubCandId] = useState(candidates[0]?.id || '');
  const [subReqId, setSubReqId] = useState('');
  const [subPocName, setSubPocName] = useState('');
  const [subStatus, setSubStatus] = useState<string>('Submitted to Client');
  const [subError, setSubError] = useState('');

  // Interview quick add/edit state
  const [intModalOpen, setIntModalOpen] = useState(false);
  const [editingInt, setEditingInt] = useState<InterviewRecord | null>(null);
  const [intForm, setIntForm] = useState({
    candidateId: candidates[0]?.id || '',
    reqId: '',
    contactPerson: '',
    round: 'Technical' as InterviewRecord['round'],
    date: todayIso(),
    time: '11:00 AM',
    format: 'Zoom' as InterviewRecord['format'],
    meetingLink: '',
    interviewerName: '',
    feedback: '',
    status: 'Scheduled' as InterviewRecord['status'],
    nextRound: '',
  });

  // Activity form state
  const [actForm, setActForm] = useState({
    contactPerson: '',
    activityType: 'Follow-up' as ClientActivityType,
    activityDate: todayIso(),
    description: '',
    assignedEmployee: client.assignedSalesExecutive || currentUser?.name || SALES_EXECUTIVES[0],
    nextFollowUpDate: '',
    reminder: true,
    status: 'Open' as ClientActivityRecord['status'],
  });

  // Notes form state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  // Document form state
  const [docCategory, setDocCategory] = useState<NonNullable<CrmAttachment['category']>>('MSA');
  const [docExpiry, setDocExpiry] = useState(client.contractEndDate || '');
  const [docNote, setDocNote] = useState('');
  const [versionDocId, setVersionDocId] = useState<string | null>(null);

  // Reassign client owner modal state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignExec, setAssignExec] = useState(
    client.assignedSalesExecutive || client.owner || salesOwnerOptions[0] || SALES_EXECUTIVES[0]
  );
  const [reassignReason, setReassignReason] = useState('');

  const matchClientName = (val?: string) => {
    const c = client.companyName.trim().toLowerCase();
    const v = (val || '').trim().toLowerCase();
    return Boolean(c && v && (v === c || v.includes(c) || c.includes(v)));
  };

  const clientContacts = useMemo(
    () => contacts.filter((ct) => !ct.isCompanyRecord && !ct.archived && clientMatchesContact(client, ct)),
    [contacts, client]
  );
  const primaryPoc = clientContacts.find((p) => p.primaryContact) || clientContacts[0] || null;

  const clientJobs = useMemo(
    () => requirements.filter((r) => matchClientName(r.client)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [requirements, client.companyName]
  );
  const clientSubs = useMemo(
    () => submissions.filter((s) => matchClientName(s.client)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [submissions, client.companyName]
  );
  const clientInts = useMemo(
    () => interviews.filter((i) => matchClientName(i.client)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [interviews, client.companyName]
  );
  const clientOffers = useMemo(
    () => offers.filter((o) => matchClientName(o.client)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [offers, client.companyName]
  );
  const clientPlacements = useMemo(
    () => placements.filter((p) => matchClientName(p.client)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [placements, client.companyName]
  );

  const clientActivities = client.clientActivities || [];
  const clientNotes = client.clientNotes || [];
  const clientDocs = client.documents || [];
  const pendingFollowUps = clientActivities.filter(
    (a) => (a.status === 'Open' || a.status === 'Scheduled' || a.status === 'Overdue') && a.nextFollowUpDate
  ).length;
  const upcomingMeetings = clientActivities.filter(
    (a) => a.activityType === 'Meeting' && a.status !== 'Completed'
  );
  const commsHistory = clientActivities.filter((a) =>
    ['Email', 'Phone Call', 'Meeting', 'LinkedIn Message'].includes(a.activityType)
  );
  const clientAudits = auditLogs.filter((l) =>
    l.recordLabel.toLowerCase().includes(client.companyName.toLowerCase()) ||
    (client.clientCode && l.recordLabel.toLowerCase().includes(client.clientCode.toLowerCase()))
  );

  const appendHistory = (text: string) => ({
    id: `ch-${Date.now()}`,
    text,
    by: currentUser?.name || 'Admin',
    at: todayIso(),
  });

  const handleCreateSubmission = () => {
    const req = clientJobs.find((j) => j.id === subReqId) || clientJobs[0];
    const cand = candidates.find((c) => c.id === subCandId);
    if (!req || !cand) {
      setSubError('Please create a Job Order and select a Candidate first.');
      return;
    }
    const isDuplicate = clientSubs.some(
      (s) => s.candidateId === cand.id && (s.reqId === req.id || s.reqCode === req.code)
    );
    if (isDuplicate) {
      setSubError(`${cand.name} has already been submitted to ${req.code} (${req.title}).`);
      return;
    }
    setSubError('');
    const code = generateNextCode('SUB', submissions.length);
    const newSub: SubmissionRecord = {
      id: `sub-${Date.now()}`,
      submissionCode: code,
      candidateId: cand.id,
      candidateName: cand.name,
      reqId: req.id,
      reqCode: req.code,
      reqTitle: req.title,
      client: client.companyName,
      recruiter: currentUser?.name || 'Recruiter',
      submittedAt: todayIso(),
      billRate: req.billRate,
      payRate: req.payRate,
      status: subStatus as SubmissionRecord['status'],
      visa: cand.workAuthorization || 'Unknown',
      feedback: '',
      rtrSigned: true,
      clientFeedbackDate: todayIso(),
      clientPocName: subPocName || req.pocName || client.primaryContact,
      activityHistory: [appendHistory(`Submitted to ${client.companyName} (${subStatus})`)],
    };
    addSubmission(newSub);
    updateClient(client.id, {
      activityHistory: [appendHistory(`Candidate ${cand.name} submitted for ${req.code}`), ...(client.activityHistory || [])],
    });
    notify(`Submission ${code} created`, 'success');
    setSubModalOpen(false);
  };

  const handleSaveInterview = () => {
    const cand = candidates.find((c) => c.id === intForm.candidateId);
    const req = clientJobs.find((j) => j.id === intForm.reqId) || clientJobs[0];
    if (editingInt) {
      updateInterview(editingInt.id, {
        round: intForm.round,
        date: intForm.date,
        time: intForm.time,
        format: intForm.format,
        meetingLink: intForm.meetingLink,
        interviewer: intForm.interviewerName,
        feedback: intForm.feedback,
        status: intForm.status,
      });
      notify(`Interview updated for ${editingInt.candidateName}`, 'success');
    } else {
      if (!cand) return;
      const newInt: InterviewRecord = {
        id: `int-${Date.now()}`,
        interviewCode: generateNextCode('INT', interviews.length),
        candidateId: cand.id,
        candidateName: cand.name,
        reqCode: req?.code || 'JOB-0001',
        reqTitle: req?.title || 'Open Role',
        client: client.companyName,
        round: intForm.round,
        date: intForm.date,
        time: intForm.time,
        format: intForm.format,
        meetingLink: intForm.meetingLink,
        interviewer: intForm.interviewerName || intForm.contactPerson || client.primaryContact,
        feedback: intForm.feedback,
        status: intForm.status,
        outcome: 'Pending',
      };
      addInterview(newInt);
      updateClient(client.id, {
        activityHistory: [
          appendHistory(`Interview scheduled for ${cand.name} (${intForm.round})`),
          ...(client.activityHistory || []),
        ],
      });
      notify(`Interview scheduled for ${cand.name}`, 'success');
    }
    setEditingInt(null);
    setIntModalOpen(false);
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actForm.description.trim()) return;
    const entry: ClientActivityRecord = {
      id: `act-${Date.now()}`,
      clientId: client.id,
      clientName: client.companyName,
      contactPerson: actForm.contactPerson || primaryPoc?.name || client.primaryContact,
      activityType: actForm.activityType,
      activityDate: actForm.activityDate,
      description: actForm.description.trim(),
      assignedEmployee: actForm.assignedEmployee,
      nextFollowUpDate: actForm.nextFollowUpDate || undefined,
      reminder: actForm.reminder,
      status: actForm.status,
      createdAt: todayIso(),
    };
    updateClient(client.id, {
      clientActivities: [entry, ...clientActivities],
      nextFollowUpDate: entry.nextFollowUpDate || client.nextFollowUpDate,
      activityHistory: [
        appendHistory(`${entry.activityType}: ${entry.description.slice(0, 60)}`),
        ...(client.activityHistory || []),
      ],
    });
    setActForm((p) => ({...p, description: '', nextFollowUpDate: ''}));
    notify('Activity logged', 'success');
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    const note: ClientNoteRecord = {
      id: `note-${Date.now()}`,
      clientId: client.id,
      clientName: client.companyName,
      title: noteTitle.trim() || 'Client Note',
      content: noteContent.trim(),
      author: currentUser?.name || 'Admin',
      createdAt: todayIso(),
    };
    updateClient(client.id, {
      clientNotes: [note, ...clientNotes],
      activityHistory: [appendHistory(`Note added: ${note.title}`), ...(client.activityHistory || [])],
    });
    setNoteTitle('');
    setNoteContent('');
    notify('Note saved', 'success');
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const now = todayIso();
    if (versionDocId) {
      const updated = clientDocs.map((d) => {
        if (d.id !== versionDocId) return d;
        const nextVerNum = (d.versions?.length || 1) + 1;
        const nextVer = `v${nextVerNum}.0`;
        return {
          ...d,
          name: file.name,
          uploadedAt: now,
          uploadedBy: currentUser?.name || 'Admin',
          expiryDate: docExpiry || d.expiryDate,
          version: nextVer,
          versions: [
            {
              version: nextVer,
              fileName: file.name,
              uploadedBy: currentUser?.name || 'Admin',
              uploadedAt: now,
              note: docNote.trim() || 'Updated document version',
            },
            ...(d.versions || []),
          ],
        };
      });
      updateClient(client.id, {documents: updated});
      setVersionDocId(null);
      setDocNote('');
      notify(`Uploaded new version: ${file.name}`, 'success');
    } else {
      const newDoc: CrmAttachment = {
        id: `doc-${Date.now()}`,
        name: file.name,
        type: file.type || 'Document',
        category: docCategory,
        status: 'Signed',
        uploadedBy: currentUser?.name || 'Admin',
        uploadedAt: now,
        expiryDate: docExpiry || undefined,
        version: 'v1.0',
        versions: [
          {
            version: 'v1.0',
            fileName: file.name,
            uploadedBy: currentUser?.name || 'Admin',
            uploadedAt: now,
            note: docNote.trim() || 'Initial upload',
          },
        ],
      };
      updateClient(client.id, {
        documents: [newDoc, ...clientDocs],
        activityHistory: [
          appendHistory(`Document uploaded: ${file.name} (${docCategory})`),
          ...(client.activityHistory || []),
        ],
      });
      setDocNote('');
      notify(`Document ${file.name} uploaded`, 'success');
    }
    e.target.value = '';
  };

  const handleSaveAssignment = () => {
    const ok = reassignClient(
      client.id,
      assignExec,
      reassignReason.trim() || 'Reassigned from Client Profile'
    );
    if (ok) {
      setAssignModalOpen(false);
      setReassignReason('');
      if (!canReassignClient(client, currentUser, managedUsers)) {
        onBack();
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className={`${CM_TOKENS.card} p-5 flex flex-wrap items-start justify-between gap-4`}>
        <div className="flex items-start gap-4 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className={CM_TOKENS.btnSecondary}
            aria-label="Back to All Clients"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="w-12 h-12 rounded-xl border border-[#E6E0D4] bg-[#F8F6F1] flex items-center justify-center overflow-hidden shrink-0">
            {client.companyLogoUrl ? (
              <img
                src={client.companyLogoUrl}
                alt={client.companyName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Building2 className="w-5 h-5 text-[#9A762B]" />
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#686051]">
              <span className="font-mono font-semibold text-[#9A762B]">{client.clientCode || 'CL-0001'}</span>
              <span aria-hidden="true">·</span>
              <span>{client.industry}</span>
              <span aria-hidden="true">·</span>
              <span>{client.clientType || 'Direct Client'}</span>
              <span aria-hidden="true">·</span>
              <span className={statusColorClass(client.status || 'Active')}>{client.status || 'Active'}</span>
            </div>
            <h1 className="text-xl font-bold text-[#161922] tracking-tight truncate">
              {client.companyName}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#686051]">
              <span>Primary POC: <strong className="text-[#161922]">{primaryPoc?.name || client.primaryContact || 'Unassigned'}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Sales: <strong className="text-[#161922]">{client.assignedSalesExecutive || client.owner}</strong></span>
              {(client.tags || []).length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{(client.tags || []).join(', ')}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowReassign && (
            <button
              type="button"
              onClick={() => {
                const currentOwner = client.assignedSalesExecutive || client.owner || '';
                setAssignExec(
                  salesOwnerOptions.find((n) => n !== currentOwner) ||
                    salesOwnerOptions[0] ||
                    currentOwner
                );
                setReassignReason('');
                setAssignModalOpen(true);
              }}
              className={CM_TOKENS.btnSecondary}
            >
              Reassign Client
            </button>
          )}
          {perms.canCreateJobs && (
            <button type="button" onClick={() => setJobModalOpen(true)} className={CM_TOKENS.btnGold}>
              <Plus className="w-3.5 h-3.5" /> Create Job Order
            </button>
          )}
          {perms.canEditClient && (
            <button type="button" onClick={onEditClient} className={CM_TOKENS.btnPrimary}>
              <Edit3 className="w-3.5 h-3.5 text-[#D4B475]" /> Edit Client
            </button>
          )}
          {perms.canDeleteClient && (
            <button
              type="button"
              onClick={() => {
                deleteClient(client.id);
                onDeleted();
              }}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] hover:bg-[#FEE2E2] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          )}
        </div>
      </div>

      {/* 12-Tab Strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#E6E0D4]" role="tablist">
        {PROFILE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 rounded-t-lg transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[#161922] text-[#F8F6F1] border-b-2 border-[#C4A052]'
                : 'text-[#686051] hover:text-[#161922] hover:bg-[#EFEAE0]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {label: 'Total Jobs', value: clientJobs.length},
              {label: 'Active Jobs', value: clientJobs.filter((j) => j.status === 'Open').length},
              {label: 'Closed Jobs', value: clientJobs.filter((j) => j.status === 'Closed').length},
              {label: 'Total Submissions', value: clientSubs.length},
              {label: 'Interviews Scheduled', value: clientInts.filter((i) => i.status === 'Scheduled').length},
              {label: 'Offers Released', value: clientOffers.length},
              {label: 'Total Placements', value: clientPlacements.length},
              {label: 'Pending Follow-ups', value: pendingFollowUps},
            ].map((k) => (
              <div key={k.label} className={`${CM_TOKENS.card} p-4 space-y-1`}>
                <div className="text-[11px] font-medium text-[#686051]">{k.label}</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-[#161922]">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className={`${CM_TOKENS.card} p-5 space-y-2.5 text-xs`}>
              <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">Company Details</h3>
              <p><span className="text-[#686051]">Website:</span> {client.website || '—'}</p>
              <p><span className="text-[#686051]">Email:</span> {client.email || '—'}</p>
              <p><span className="text-[#686051]">Phone:</span> {client.companyPhone || '—'}</p>
              <p><span className="text-[#686051]">Location:</span> {[client.city, client.state, client.country].filter(Boolean).join(', ') || '—'}</p>
              <p><span className="text-[#686051]">Payment Terms:</span> {client.paymentTerms} · {client.billingCurrency || 'USD'}</p>
              <p><span className="text-[#686051]">Contract End:</span> <span className="font-mono">{client.contractEndDate || '—'}</span></p>
            </div>

            <div className={`${CM_TOKENS.card} p-5 space-y-2.5 text-xs`}>
              <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">Primary POC</h3>
              {primaryPoc ? (
                <>
                  <p className="font-semibold text-[#161922]">{primaryPoc.name}</p>
                  <p className="text-[#686051]">{primaryPoc.title} · {primaryPoc.contactRole || primaryPoc.roleType}</p>
                  <p>{primaryPoc.email}</p>
                  <p className="font-mono">{primaryPoc.phone}</p>
                </>
              ) : (
                <p className="text-[#686051]">No POC added yet.</p>
              )}
              {perms.canManageContacts && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingContact(null);
                    setContactModalOpen(true);
                  }}
                  className={`${CM_TOKENS.btnSecondary} mt-2`}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Contact
                </button>
              )}
            </div>

            <div className={`${CM_TOKENS.card} p-5 space-y-2.5 text-xs`}>
              <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">Client Ownership &amp; Team</h3>
              <p><span className="text-[#686051]">Client Owner:</span> <strong className="text-[#161922]">{client.assignedSalesExecutive || client.owner || '—'}</strong></p>
              <p><span className="text-[#686051]">Created By:</span> {client.createdBy || client.owner || '—'}</p>
              <p><span className="text-[#686051]">Sales Manager:</span> {client.assignedSalesManager || '—'}</p>
              <p><span className="text-[#686051]">Sales Team Lead:</span> {client.assignedSalesTeamLead || '—'}</p>
              <p><span className="text-[#686051]">Created Date:</span> <span className="font-mono">{client.createdAt || '—'}</span></p>
              <p><span className="text-[#686051]">Relationship:</span> {client.relationshipType || 'New'} · Priority: {client.accountPriority || 'High'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className={`${CM_TOKENS.card} p-5 space-y-3`}>
              <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-2">
                <h3 className="text-sm font-bold text-[#161922]">Latest Job Requirements</h3>
                <button type="button" onClick={() => setTab('jobs')} className="text-xs font-semibold text-[#9A762B] hover:underline">View all</button>
              </div>
              {clientJobs.length === 0 ? (
                <p className="text-xs text-[#686051]">No job orders created for this client yet.</p>
              ) : (
                <div className="divide-y divide-[#EFEAE0] text-xs">
                  {clientJobs.slice(0, 4).map((j) => (
                    <div key={j.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-[#9A762B] font-semibold mr-2">{j.code}</span>
                        <span className="font-semibold text-[#161922]">{j.title}</span>
                      </div>
                      <span className={statusColorClass(j.status)}>{j.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`${CM_TOKENS.card} p-5 space-y-3`}>
              <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-2">
                <h3 className="text-sm font-bold text-[#161922]">Latest Candidate Submissions</h3>
                <button type="button" onClick={() => setTab('submissions')} className="text-xs font-semibold text-[#9A762B] hover:underline">View all</button>
              </div>
              {clientSubs.length === 0 ? (
                <p className="text-xs text-[#686051]">No submissions recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#EFEAE0] text-xs">
                  {clientSubs.slice(0, 4).map((s) => (
                    <div key={s.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#161922]">{s.candidateName}</span>
                        <span className="text-[#686051]"> · {s.reqTitle}</span>
                      </div>
                      <span className={statusColorClass(s.status)}>{s.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`${CM_TOKENS.card} p-5 space-y-3`}>
              <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">Recent Activities</h3>
              {clientActivities.length === 0 && (client.activityHistory || []).length === 0 ? (
                <p className="text-xs text-[#686051]">No activities logged yet.</p>
              ) : (
                <div className="divide-y divide-[#EFEAE0] text-xs">
                  {(clientActivities.length > 0
                    ? clientActivities.slice(0, 4).map((a) => ({id: a.id, text: `${a.activityType} · ${a.description}`, at: a.activityDate}))
                    : (client.activityHistory || []).slice(0, 4).map((h) => ({id: h.id, text: h.text, at: h.at}))
                  ).map((item) => (
                    <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#161922] truncate">{item.text}</span>
                      <span className="font-mono text-[#8A8273] whitespace-nowrap">{item.at}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className={`${CM_TOKENS.card} p-5 space-y-3`}>
              <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">Upcoming Meetings</h3>
              {upcomingMeetings.length === 0 ? (
                <p className="text-xs text-[#686051]">No upcoming meetings scheduled.</p>
              ) : (
                <div className="divide-y divide-[#EFEAE0] text-xs">
                  {upcomingMeetings.slice(0, 4).map((m) => (
                    <div key={m.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#161922]">{m.description} · {m.contactPerson}</span>
                      <span className="font-mono text-[#9A762B]">{m.activityDate}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Company Information */}
      {tab === 'company' && (
        <div className={`${CM_TOKENS.card} p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs`}>
          {[
            ['Client ID', client.clientCode || client.id],
            ['Company Name', client.companyName],
            ['Industry', client.industry],
            ['Client Type', client.clientType],
            ['Company Category', client.companyCategory],
            ['Company Size', client.companySize],
            ['Annual Revenue', client.annualRevenue],
            ['Website', client.website],
            ['LinkedIn', client.companyLinkedIn],
            ['Official Email', client.email],
            ['Company Phone', client.companyPhone],
            ['Alternate Phone', client.alternatePhone],
            ['Address', [client.address, client.city, client.state, client.postalCode, client.country].filter(Boolean).join(', ')],
            ['Client Source', client.clientSource],
            ['Relationship Type', client.relationshipType],
            ['Acquisition Date', client.dateOfAcquisition],
            ['Contract Start', client.contractStartDate],
            ['Contract End', client.contractEndDate],
            ['Agreement Status', client.msaStatus],
            ['Payment Terms', client.paymentTerms],
            ['Billing Currency', client.billingCurrency || 'USD'],
            ['Hiring Type', client.hiringType],
            ['Hiring Locations', client.hiringLocations],
            ['Required Job Categories', client.requiredJobCategories],
            ['Preferred Skills', client.preferredSkills],
            ['Expected Monthly Reqs', client.expectedMonthlyRequirements],
            ['Average Salary Range', client.averageSalaryRange],
            ['Contract Rate', perms.canSeeBillRate ? client.contractRate : 'Restricted'],
            ['GST Number', client.gstNumber],
            ['PAN Number', client.panNumber],
            ['Registration No.', client.registrationNumber],
            ['Tags', (client.tags || []).join(', ')],
          ].map(([label, val]) => (
            <div key={String(label)} className="space-y-0.5">
              <div className="text-[11px] font-medium text-[#686051]">{label}</div>
              <div className="text-[#161922] font-medium">{val || '—'}</div>
            </div>
          ))}
          <div className="md:col-span-2 lg:col-span-3 space-y-1 pt-2 border-t border-[#E6E0D4]">
            <div className="text-[11px] font-medium text-[#686051]">Company Description</div>
            <div className="text-[#161922]">{client.description || '—'}</div>
          </div>
          <div className="md:col-span-2 lg:col-span-3 space-y-1">
            <div className="text-[11px] font-medium text-[#686051]">Hiring / Interview / Submission Instructions</div>
            <div className="text-[#161922]">
              {[client.clientHiringProcess, client.interviewProcess, client.submissionRequirements, client.specialInstructions]
                .filter(Boolean)
                .join(' · ') || '—'}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Client Contacts */}
      {tab === 'contacts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#161922]">
              Client Contacts / POCs ({clientContacts.length})
            </h3>
            {perms.canManageContacts && (
              <button
                type="button"
                onClick={() => {
                  setEditingContact(null);
                  setContactModalOpen(true);
                }}
                className={CM_TOKENS.btnPrimary}
              >
                <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Add Contact
              </button>
            )}
          </div>
          <div className={`${CM_TOKENS.card} overflow-x-auto`}>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={CM_TOKENS.th}>Contact ID</th>
                  <th className={CM_TOKENS.th}>Name &amp; Designation</th>
                  <th className={CM_TOKENS.th}>Classification</th>
                  <th className={CM_TOKENS.th}>Email &amp; Phone</th>
                  <th className={CM_TOKENS.th}>Status</th>
                  <th className={`${CM_TOKENS.th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clientContacts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-[#686051]">
                      No contacts added for this client yet.
                    </td>
                  </tr>
                ) : (
                  clientContacts.map((ct) => (
                    <tr key={ct.id} className="hover:bg-[#FDFBF7]">
                      <td className={`${CM_TOKENS.td} font-mono text-[#9A762B]`}>{ct.contactCode || 'CNT'}</td>
                      <td className={CM_TOKENS.td}>
                        <div className="font-semibold text-[#161922]">
                          {ct.name} {ct.primaryContact && <span className="text-[#9A762B] text-[11px] font-semibold">· Primary</span>}
                        </div>
                        <div className="text-[11px] text-[#686051]">{ct.title} · {ct.department || '—'}</div>
                      </td>
                      <td className={CM_TOKENS.td}>
                        <div>{ct.contactRole || 'Secondary POC'}</div>
                        <div className="text-[11px] text-[#686051]">{ct.roleType}</div>
                      </td>
                      <td className={CM_TOKENS.td}>
                        <div>{ct.email}</div>
                        <div className="font-mono text-[11px] text-[#686051]">{ct.phone || ct.mobileNumber || '—'}</div>
                      </td>
                      <td className={CM_TOKENS.td}>
                        <span className={statusColorClass(ct.status || 'Active')}>{ct.status || 'Active'}</span>
                      </td>
                      <td className={`${CM_TOKENS.td} text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center gap-1">
                          {ct.email && (
                            <a href={`mailto:${ct.email}`} className={CM_TOKENS.btnGhost} title="Email">
                              <Mail className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {ct.phone && (
                            <a href={`tel:${ct.phone}`} className={CM_TOKENS.btnGhost} title="Call">
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {ct.linkedInUrl && (
                            <a href={ct.linkedInUrl} target="_blank" rel="noreferrer" className={CM_TOKENS.btnGhost} title="LinkedIn">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {perms.canManageContacts && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingContact(ct);
                                  setContactModalOpen(true);
                                }}
                                className={CM_TOKENS.btnGhost}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteContact(ct.id)}
                                className="px-2 py-1 text-xs text-[#991B1B] hover:underline"
                              >
                                Remove
                              </button>
                            </>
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
      )}

      {/* Tab 4: Job Orders */}
      {tab === 'jobs' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#161922]">Job Orders ({clientJobs.length})</h3>
            {perms.canCreateJobs && (
              <button type="button" onClick={() => setJobModalOpen(true)} className={CM_TOKENS.btnPrimary}>
                <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Create Job Order
              </button>
            )}
          </div>
          <div className={`${CM_TOKENS.card} overflow-x-auto`}>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={CM_TOKENS.th}>Job ID</th>
                  <th className={CM_TOKENS.th}>Title &amp; POC</th>
                  <th className={CM_TOKENS.th}>Location / Mode</th>
                  <th className={CM_TOKENS.th}>Rate</th>
                  <th className={CM_TOKENS.th}>Recruiter</th>
                  <th className={CM_TOKENS.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {clientJobs.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-xs text-[#686051]">No job orders for this client yet.</td></tr>
                ) : (
                  clientJobs.map((j) => (
                    <tr key={j.id} className="hover:bg-[#FDFBF7]">
                      <td className={`${CM_TOKENS.td} font-mono text-[#9A762B] font-semibold`}>{j.code}</td>
                      <td className={CM_TOKENS.td}>
                        <div className="font-semibold text-[#161922]">{j.title}</div>
                        <div className="text-[11px] text-[#686051]">POC: {j.pocName || client.primaryContact}</div>
                      </td>
                      <td className={CM_TOKENS.td}>{j.location} · {j.workMode}</td>
                      <td className={`${CM_TOKENS.td} font-mono`}>
                        {perms.canSeeBillRate ? `${j.billRate} / ${j.payRate}` : j.payRate}
                      </td>
                      <td className={CM_TOKENS.td}>{j.assignedRecruiter}</td>
                      <td className={CM_TOKENS.td}>
                        <select
                          value={j.status}
                          onChange={(e) => updateRequirement(j.id, {status: e.target.value as typeof j.status})}
                          className="px-2 py-1 text-xs border border-[#D8D0C0] rounded bg-[#FFFFFF]"
                        >
                          <option value="Open">Open</option>
                          <option value="On Hold">On Hold</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 5: Submissions */}
      {tab === 'submissions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#161922]">Candidate Submissions ({clientSubs.length})</h3>
            <button type="button" onClick={() => setSubModalOpen(true)} className={CM_TOKENS.btnPrimary}>
              <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Add Submission
            </button>
          </div>
          <div className={`${CM_TOKENS.card} overflow-x-auto`}>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={CM_TOKENS.th}>Submission ID</th>
                  <th className={CM_TOKENS.th}>Candidate</th>
                  <th className={CM_TOKENS.th}>Job Title</th>
                  <th className={CM_TOKENS.th}>Client POC</th>
                  <th className={CM_TOKENS.th}>Submitted Date</th>
                  <th className={CM_TOKENS.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {clientSubs.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-xs text-[#686051]">No candidate submissions yet.</td></tr>
                ) : (
                  clientSubs.map((s) => (
                    <tr key={s.id} className="hover:bg-[#FDFBF7]">
                      <td className={`${CM_TOKENS.td} font-mono text-[#9A762B]`}>{s.submissionCode || s.id}</td>
                      <td className={`${CM_TOKENS.td} font-semibold`}>{s.candidateName}</td>
                      <td className={CM_TOKENS.td}>{s.reqTitle}</td>
                      <td className={CM_TOKENS.td}>{client.primaryContact}</td>
                      <td className={`${CM_TOKENS.td} font-mono`}>{s.submittedAt}</td>
                      <td className={CM_TOKENS.td}>
                        <select
                          value={s.status}
                          onChange={(e) => updateSubmissionStatus(s.id, e.target.value as SubmissionRecord['status'])}
                          className="px-2 py-1 text-xs border border-[#D8D0C0] rounded bg-[#FFFFFF]"
                        >
                          {CLIENT_SUBMISSION_STATUSES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 6: Interviews */}
      {tab === 'interviews' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#161922]">Interview Management ({clientInts.length})</h3>
            <button
              type="button"
              onClick={() => {
                setEditingInt(null);
                setIntModalOpen(true);
              }}
              className={CM_TOKENS.btnPrimary}
            >
              <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Schedule Interview
            </button>
          </div>
          <div className={`${CM_TOKENS.card} overflow-x-auto`}>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={CM_TOKENS.th}>Interview ID</th>
                  <th className={CM_TOKENS.th}>Candidate</th>
                  <th className={CM_TOKENS.th}>Job / Round</th>
                  <th className={CM_TOKENS.th}>Date &amp; Time</th>
                  <th className={CM_TOKENS.th}>Interviewer / Mode</th>
                  <th className={CM_TOKENS.th}>Feedback</th>
                  <th className={CM_TOKENS.th}>Status</th>
                  <th className={`${CM_TOKENS.th} text-right`}>Action</th>
                </tr>
              </thead>
              <tbody>
                {clientInts.length === 0 ? (
                  <tr><td colSpan={8} className="py-10 text-center text-xs text-[#686051]">No interviews scheduled for this client yet.</td></tr>
                ) : (
                  clientInts.map((i) => (
                    <tr key={i.id} className="hover:bg-[#FDFBF7]">
                      <td className={`${CM_TOKENS.td} font-mono text-[#9A762B]`}>{i.interviewCode || i.id}</td>
                      <td className={`${CM_TOKENS.td} font-semibold`}>{i.candidateName}</td>
                      <td className={CM_TOKENS.td}>{i.reqTitle} · {i.round}</td>
                      <td className={`${CM_TOKENS.td} font-mono whitespace-nowrap`}>{i.date} · {i.time}</td>
                      <td className={CM_TOKENS.td}>{i.interviewer} · {i.format}</td>
                      <td className={`${CM_TOKENS.td} max-w-[200px] truncate`}>{i.feedback || '—'}</td>
                      <td className={CM_TOKENS.td}><span className={statusColorClass(i.status)}>{i.status}</span></td>
                      <td className={`${CM_TOKENS.td} text-right`}>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingInt(i);
                            setIntForm({
                              candidateId: i.candidateId,
                              reqId: '',
                              contactPerson: i.interviewer,
                              round: i.round,
                              date: i.date,
                              time: i.time,
                              format: i.format,
                              meetingLink: i.meetingLink || '',
                              interviewerName: i.interviewer,
                              feedback: i.feedback || '',
                              status: i.status,
                              nextRound: '',
                            });
                            setIntModalOpen(true);
                          }}
                          className={CM_TOKENS.btnGhost}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 7: Offers */}
      {tab === 'offers' && (
        <div className={`${CM_TOKENS.card} overflow-x-auto`}>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={CM_TOKENS.th}>Candidate</th>
                <th className={CM_TOKENS.th}>Job Title</th>
                <th className={CM_TOKENS.th}>{perms.canSeeBillRate ? 'Bill / Pay' : 'Pay Rate'}</th>
                <th className={CM_TOKENS.th}>Start Date</th>
                <th className={CM_TOKENS.th}>Status</th>
                <th className={`${CM_TOKENS.th} text-right`}>Action</th>
              </tr>
            </thead>
            <tbody>
              {clientOffers.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-xs text-[#686051]">No offers released for this client yet.</td></tr>
              ) : (
                clientOffers.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FDFBF7]">
                    <td className={`${CM_TOKENS.td} font-semibold`}>{o.candidateName}</td>
                    <td className={CM_TOKENS.td}>{o.reqTitle}</td>
                    <td className={`${CM_TOKENS.td} font-mono`}>
                      {perms.canSeeBillRate ? `${o.billRate} / ${o.offeredPayRate}` : o.offeredPayRate}
                    </td>
                    <td className={`${CM_TOKENS.td} font-mono`}>{o.startDate}</td>
                    <td className={CM_TOKENS.td}><span className={statusColorClass(o.status)}>{o.status}</span></td>
                    <td className={`${CM_TOKENS.td} text-right`}>
                      <select
                        value={o.status}
                        onChange={(e) => updateOfferStatus(o.id, e.target.value as typeof o.status)}
                        className="px-2 py-1 text-xs border border-[#D8D0C0] rounded bg-[#FFFFFF]"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Released">Released</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Declined">Declined</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 8: Placements */}
      {tab === 'placements' && (
        <div className={`${CM_TOKENS.card} overflow-x-auto`}>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={CM_TOKENS.th}>Candidate</th>
                <th className={CM_TOKENS.th}>Role</th>
                <th className={CM_TOKENS.th}>Start Date</th>
                <th className={CM_TOKENS.th}>{perms.canSeeBillRate ? 'Bill Rate' : 'Contract'}</th>
                <th className={CM_TOKENS.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {clientPlacements.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-xs text-[#686051]">No placements completed for this client yet.</td></tr>
              ) : (
                clientPlacements.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FDFBF7]">
                    <td className={`${CM_TOKENS.td} font-semibold`}>{p.candidateName}</td>
                    <td className={CM_TOKENS.td}>{p.reqTitle}</td>
                    <td className={`${CM_TOKENS.td} font-mono`}>{p.startDate}</td>
                    <td className={`${CM_TOKENS.td} font-mono`}>
                      {perms.canSeeBillRate ? `$${p.billRate}/hr` : `${p.contractMonths} mos`}
                    </td>
                    <td className={CM_TOKENS.td}><span className={statusColorClass(p.invoiceStatus)}>{p.invoiceStatus}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 9: Activities & Follow-ups */}
      {tab === 'activities' && (
        <div className="space-y-5">
          <form onSubmit={handleAddActivity} className={`${CM_TOKENS.card} p-5 space-y-3`}>
            <h3 className="text-sm font-bold text-[#161922]">Log Client Activity / Follow-up</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className={CM_TOKENS.label}>Activity Type</label>
                <select
                  value={actForm.activityType}
                  onChange={(e) => setActForm((p) => ({...p, activityType: e.target.value as ClientActivityType}))}
                  className={CM_TOKENS.select}
                >
                  {CLIENT_ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className={CM_TOKENS.label}>Contact Person</label>
                <select
                  value={actForm.contactPerson}
                  onChange={(e) => setActForm((p) => ({...p, contactPerson: e.target.value}))}
                  className={CM_TOKENS.select}
                >
                  <option value="">{primaryPoc?.name || client.primaryContact || 'Select Contact'}</option>
                  {clientContacts.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className={CM_TOKENS.label}>Activity Date</label>
                <input
                  type="date"
                  value={actForm.activityDate}
                  onChange={(e) => setActForm((p) => ({...p, activityDate: e.target.value}))}
                  className={`${CM_TOKENS.input} font-mono`}
                />
              </div>
              <div>
                <label className={CM_TOKENS.label}>Next Follow-up Date</label>
                <input
                  type="date"
                  value={actForm.nextFollowUpDate}
                  onChange={(e) => setActForm((p) => ({...p, nextFollowUpDate: e.target.value}))}
                  className={`${CM_TOKENS.input} font-mono`}
                />
              </div>
              <div>
                <label className={CM_TOKENS.label}>Assigned Employee</label>
                <input
                  value={actForm.assignedEmployee}
                  onChange={(e) => setActForm((p) => ({...p, assignedEmployee: e.target.value}))}
                  className={CM_TOKENS.input}
                />
              </div>
              <div>
                <label className={CM_TOKENS.label}>Status</label>
                <select
                  value={actForm.status}
                  onChange={(e) => setActForm((p) => ({...p, status: e.target.value as ClientActivityRecord['status']}))}
                  className={CM_TOKENS.select}
                >
                  <option value="Open">Open</option>
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex items-end gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#4A453B] pb-2">
                  <input
                    type="checkbox"
                    checked={actForm.reminder}
                    onChange={(e) => setActForm((p) => ({...p, reminder: e.target.checked}))}
                  />
                  Enable reminder
                </label>
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className={CM_TOKENS.label}>Activity Description *</label>
                <textarea
                  rows={2}
                  value={actForm.description}
                  onChange={(e) => setActForm((p) => ({...p, description: e.target.value}))}
                  placeholder="Summary of call, meeting notes, contract update, or follow-up plan..."
                  className={CM_TOKENS.input}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className={CM_TOKENS.btnPrimary}>Save Activity</button>
            </div>
          </form>

          <div className={`${CM_TOKENS.card} p-5 space-y-3`}>
            <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">
              Chronological Timeline ({clientActivities.length})
            </h3>
            {clientActivities.length === 0 ? (
              <p className="text-xs text-[#686051]">No activities logged for this client yet.</p>
            ) : (
              <div className="divide-y divide-[#EFEAE0]">
                {clientActivities.map((a) => (
                  <div key={a.id} className="py-3 flex flex-wrap items-start justify-between gap-2 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[#161922]">
                        {a.activityType} <span className="font-normal text-[#686051]">· {a.contactPerson} · {a.assignedEmployee}</span>
                      </div>
                      <p className="text-[#4A453B]">{a.description}</p>
                      {a.nextFollowUpDate && (
                        <p className="text-[11px] text-[#9A762B] font-mono">
                          Next Follow-up: {a.nextFollowUpDate} {a.reminder ? '· Reminder on' : ''}
                        </p>
                      )}
                    </div>
                    <div className="text-right space-y-0.5">
                      <div className="font-mono text-[#686051]">{a.activityDate}</div>
                      <div className={statusColorClass(a.status)}>{a.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 10: Notes */}
      {tab === 'notes' && (
        <div className="space-y-4">
          <form onSubmit={handleAddNote} className={`${CM_TOKENS.card} p-5 space-y-3`}>
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title (optional)"
              className={CM_TOKENS.input}
            />
            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Add internal account note, hiring preference, or negotiation detail..."
              className={CM_TOKENS.input}
            />
            <div className="flex justify-end">
              <button type="submit" className={CM_TOKENS.btnPrimary}>Add Note</button>
            </div>
          </form>
          <div className="space-y-3">
            {clientNotes.length === 0 ? (
              <div className={`${CM_TOKENS.card} p-8 text-center text-xs text-[#686051]`}>
                No notes recorded for this client yet.
              </div>
            ) : (
              clientNotes.map((n) => (
                <div key={n.id} className={`${CM_TOKENS.card} p-4 space-y-1.5 text-xs`}>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#161922]">{n.title || 'Client Note'}</span>
                    <div className="flex items-center gap-3 text-[#686051] font-mono">
                      <span>{n.author} · {n.createdAt}</span>
                      <button
                        type="button"
                        onClick={() => updateClient(client.id, {clientNotes: clientNotes.filter((x) => x.id !== n.id)})}
                        className="text-[#991B1B] hover:underline font-sans"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p className="text-[#4A453B] whitespace-pre-line">{n.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 11: Documents */}
      {tab === 'documents' && (
        <div className="space-y-4">
          <div className={`${CM_TOKENS.card} p-5 flex flex-wrap items-end gap-3`}>
            <div>
              <label className={CM_TOKENS.label}>Category</label>
              <select
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value as NonNullable<CrmAttachment['category']>)}
                className={CM_TOKENS.select}
              >
                {CLIENT_DOCUMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Expiry Date</label>
              <input
                type="date"
                value={docExpiry}
                onChange={(e) => setDocExpiry(e.target.value)}
                className={`${CM_TOKENS.input} font-mono`}
              />
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className={CM_TOKENS.label}>Version Note</label>
              <input
                value={docNote}
                onChange={(e) => setDocNote(e.target.value)}
                placeholder="Signed copy, revised rates..."
                className={CM_TOKENS.input}
              />
            </div>
            <label className={`${CM_TOKENS.btnPrimary} cursor-pointer`}>
              <Upload className="w-3.5 h-3.5 text-[#D4B475]" />
              {versionDocId ? 'Upload New Version' : 'Upload Document'}
              <input type="file" onChange={handleDocUpload} className="hidden" />
            </label>
          </div>

          <div className={`${CM_TOKENS.card} overflow-x-auto`}>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={CM_TOKENS.th}>Document Name</th>
                  <th className={CM_TOKENS.th}>Category</th>
                  <th className={CM_TOKENS.th}>Uploaded By</th>
                  <th className={CM_TOKENS.th}>Upload Date</th>
                  <th className={CM_TOKENS.th}>Expiry Date</th>
                  <th className={CM_TOKENS.th}>Version</th>
                  <th className={`${CM_TOKENS.th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clientDocs.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-xs text-[#686051]">No documents uploaded yet.</td></tr>
                ) : (
                  clientDocs.map((d) => (
                    <tr key={d.id} className="hover:bg-[#FDFBF7]">
                      <td className={`${CM_TOKENS.td} font-semibold`}>{d.name}</td>
                      <td className={CM_TOKENS.td}>{d.category || d.type}</td>
                      <td className={CM_TOKENS.td}>{d.uploadedBy || 'Admin'}</td>
                      <td className={`${CM_TOKENS.td} font-mono`}>{d.uploadedAt}</td>
                      <td className={`${CM_TOKENS.td} font-mono`}>{d.expiryDate || '—'}</td>
                      <td className={`${CM_TOKENS.td} font-mono`}>
                        {d.version || 'v1.0'} ({d.versions?.length || 1} history)
                      </td>
                      <td className={`${CM_TOKENS.td} text-right whitespace-nowrap`}>
                        <button
                          type="button"
                          onClick={() => setVersionDocId(d.id)}
                          className={CM_TOKENS.btnGhost}
                        >
                          New Version
                        </button>
                        <button
                          type="button"
                          onClick={() => updateClient(client.id, {documents: clientDocs.filter((x) => x.id !== d.id)})}
                          className="px-2 py-1 text-xs text-[#991B1B] hover:underline"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 12: Communication History + Audit Log */}
      {tab === 'communication' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className={`${CM_TOKENS.card} p-5 space-y-3`}>
            <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">
              Communication Log ({commsHistory.length})
            </h3>
            {commsHistory.length === 0 ? (
              <p className="text-xs text-[#686051]">No emails, calls, or meetings logged yet. Use Activities &amp; Follow-ups to log communication.</p>
            ) : (
              <div className="divide-y divide-[#EFEAE0] text-xs">
                {commsHistory.map((c) => (
                  <div key={c.id} className="py-2.5 space-y-0.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#161922]">{c.activityType} · {c.contactPerson}</span>
                      <span className="font-mono text-[#686051]">{c.activityDate}</span>
                    </div>
                    <p className="text-[#4A453B]">{c.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`${CM_TOKENS.card} p-5 space-y-3`}>
            <h3 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-2">
              Ownership &amp; Audit History ({(client.ownershipHistory?.length || 0) + clientAudits.length + (client.activityHistory?.length || 0)})
            </h3>
            <div className="divide-y divide-[#EFEAE0] text-xs max-h-96 overflow-y-auto">
              {[
                ...(client.ownershipHistory || []).map((o) => ({
                  id: o.id,
                  text: `${o.activity}${o.previousOwner ? `: ${o.previousOwner} → ${o.newOwner || '—'}` : ` · Owner: ${o.newOwner || '—'}`}${o.details ? ` (${o.details})` : ''}`,
                  by: o.actor,
                  at: o.timestamp,
                })),
                ...(client.activityHistory || []).map((h) => ({id: h.id, text: h.text, by: h.by, at: h.at})),
                ...clientAudits.map((l) => ({id: l.id, text: `${l.action}: ${l.recordLabel}`, by: l.actor, at: l.timestamp})),
              ].map((item) => (
                <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-[#161922]">{item.text}</span>
                  <span className="font-mono text-[#8A8273] whitespace-nowrap">{item.by} · {item.at}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ClientContactModal
        open={contactModalOpen}
        onClose={() => {
          setContactModalOpen(false);
          setEditingContact(null);
        }}
        client={client}
        clients={clients}
        editingContact={editingContact}
      />

      <ClientJobOrderModal
        open={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        client={client}
        clients={clients}
      />

      {/* Add Submission Modal */}
      <Modal open={subModalOpen} onClose={() => setSubModalOpen(false)} title="Submit Candidate to Client" maxWidth="max-w-md">
        <div className="space-y-3 text-xs">
          {subError && <div className="px-3 py-2 rounded-lg bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]">{subError}</div>}
          <div>
            <label className={CM_TOKENS.label}>Candidate</label>
            <select value={subCandId} onChange={(e) => setSubCandId(e.target.value)} className={CM_TOKENS.select}>
              {candidates.slice(0, 60).map((c) => <option key={c.id} value={c.id}>{c.name} · {c.title}</option>)}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Job Order</label>
            <select value={subReqId} onChange={(e) => setSubReqId(e.target.value)} className={CM_TOKENS.select}>
              {clientJobs.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Client POC</label>
            <select value={subPocName} onChange={(e) => setSubPocName(e.target.value)} className={CM_TOKENS.select}>
              <option value="">{client.primaryContact || 'Primary POC'}</option>
              {clientContacts.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Status</label>
            <select value={subStatus} onChange={(e) => setSubStatus(e.target.value)} className={CM_TOKENS.select}>
              {CLIENT_SUBMISSION_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSubModalOpen(false)} className={CM_TOKENS.btnSecondary}>Cancel</button>
            <button type="button" onClick={handleCreateSubmission} className={CM_TOKENS.btnPrimary}>Submit Candidate</button>
          </div>
        </div>
      </Modal>

      {/* Schedule / Edit Interview Modal */}
      <Modal
        open={intModalOpen}
        onClose={() => {
          setIntModalOpen(false);
          setEditingInt(null);
        }}
        title={editingInt ? 'Update Interview & Feedback' : 'Schedule Client Interview'}
        maxWidth="max-w-lg"
      >
        <div className="grid grid-cols-2 gap-3 text-xs">
          {!editingInt && (
            <>
              <div className="col-span-2">
                <label className={CM_TOKENS.label}>Candidate</label>
                <select value={intForm.candidateId} onChange={(e) => setIntForm((p) => ({...p, candidateId: e.target.value}))} className={CM_TOKENS.select}>
                  {candidates.slice(0, 60).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="col-span-2">
                <label className={CM_TOKENS.label}>Job Order</label>
                <select value={intForm.reqId} onChange={(e) => setIntForm((p) => ({...p, reqId: e.target.value}))} className={CM_TOKENS.select}>
                  <option value="">General Role</option>
                  {clientJobs.map((j) => <option key={j.id} value={j.id}>{j.code} · {j.title}</option>)}
                </select>
              </div>
            </>
          )}
          <div>
            <label className={CM_TOKENS.label}>Round</label>
            <select value={intForm.round} onChange={(e) => setIntForm((p) => ({...p, round: e.target.value as InterviewRecord['round']}))} className={CM_TOKENS.select}>
              <option value="L1">L1</option>
              <option value="L2">L2</option>
              <option value="Technical">Technical</option>
              <option value="Manager">Manager</option>
              <option value="Client">Client</option>
              <option value="HR">HR</option>
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Format</label>
            <select value={intForm.format} onChange={(e) => setIntForm((p) => ({...p, format: e.target.value as InterviewRecord['format']}))} className={CM_TOKENS.select}>
              <option value="Zoom">Zoom</option>
              <option value="MS Teams">MS Teams</option>
              <option value="Phone">Phone</option>
              <option value="Onsite">Onsite</option>
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Date</label>
            <input type="date" value={intForm.date} onChange={(e) => setIntForm((p) => ({...p, date: e.target.value}))} className={`${CM_TOKENS.input} font-mono`} />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Time</label>
            <input value={intForm.time} onChange={(e) => setIntForm((p) => ({...p, time: e.target.value}))} className={CM_TOKENS.input} />
          </div>
          <div className="col-span-2">
            <label className={CM_TOKENS.label}>Interviewer Name</label>
            <input value={intForm.interviewerName} onChange={(e) => setIntForm((p) => ({...p, interviewerName: e.target.value}))} className={CM_TOKENS.input} />
          </div>
          <div className="col-span-2">
            <label className={CM_TOKENS.label}>Meeting Link</label>
            <input value={intForm.meetingLink} onChange={(e) => setIntForm((p) => ({...p, meetingLink: e.target.value}))} className={CM_TOKENS.input} />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Status</label>
            <select value={intForm.status} onChange={(e) => setIntForm((p) => ({...p, status: e.target.value as InterviewRecord['status']}))} className={CM_TOKENS.select}>
              <option value="Scheduled">Scheduled</option>
              <option value="Rescheduled">Rescheduled</option>
              <option value="Completed">Completed</option>
              <option value="No-Show">No-Show</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Next Round</label>
            <input value={intForm.nextRound} onChange={(e) => setIntForm((p) => ({...p, nextRound: e.target.value}))} className={CM_TOKENS.input} />
          </div>
          <div className="col-span-2">
            <label className={CM_TOKENS.label}>Client Feedback</label>
            <textarea rows={2} value={intForm.feedback} onChange={(e) => setIntForm((p) => ({...p, feedback: e.target.value}))} className={CM_TOKENS.input} />
          </div>
          <div className="col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setIntModalOpen(false)} className={CM_TOKENS.btnSecondary}>Cancel</button>
            <button type="button" onClick={handleSaveInterview} className={CM_TOKENS.btnPrimary}>Save Interview</button>
          </div>
        </div>
      </Modal>

      {/* Reassign Client Owner Modal */}
      <Modal open={assignModalOpen} onClose={() => setAssignModalOpen(false)} title={`Reassign Client — ${client.companyName}`} maxWidth="max-w-md">
        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-lg bg-[#F4F0E7] border border-[#E6E0D4] space-y-1">
            <div>
              <span className="text-[#686051]">Current Owner:</span>{' '}
              <strong className="text-[#161922]">{client.assignedSalesExecutive || client.owner}</strong>
            </div>
            <p className="text-[11px] text-[#686051]">
              Grants immediate access to the new owner, revokes the previous owner&apos;s access, and logs the transfer in ownership history.
            </p>
          </div>
          <div>
            <label className={CM_TOKENS.label}>New Client Owner</label>
            <select value={assignExec} onChange={(e) => setAssignExec(e.target.value)} className={CM_TOKENS.select}>
              {salesOwnerOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                  {m === (client.assignedSalesExecutive || client.owner) ? ' (Current)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Reason / Handover Note</label>
            <textarea
              rows={2}
              value={reassignReason}
              onChange={(e) => setReassignReason(e.target.value)}
              placeholder="Territory shift, coverage, or workload balance..."
              className={CM_TOKENS.input}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAssignModalOpen(false)} className={CM_TOKENS.btnSecondary}>Cancel</button>
            <button type="button" onClick={handleSaveAssignment} className={CM_TOKENS.btnPrimary}>Confirm Reassignment</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
