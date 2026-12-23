import React, {useMemo, useState} from 'react';
import {
  Activity,
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Handshake,
  Linkedin,
  Mail,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {
  ClientAccount,
  ClientContact,
  CrmAttachment,
  JobRequirement,
} from '../../types/ats';
import {
  ACCOUNT_PRIORITY_OPTIONS,
  ACCOUNT_STATUS_OPTIONS,
  POC_DEPARTMENT_OPTIONS,
} from './ClientAccountFormView';

export type ClientDetailSectionId =
  | 'overview'
  | 'pocs'
  | 'ownership'
  | 'jobs'
  | 'recruiter-assignment'
  | 'submissions'
  | 'interviews'
  | 'placements'
  | 'communication'
  | 'follow-ups'
  | 'documents'
  | 'activity-logs';

const SECTION_NAV: {
  id: ClientDetailSectionId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'overview', label: 'Client Overview', icon: Building2},
  {id: 'pocs', label: 'POC Management', icon: Users},
  {id: 'ownership', label: 'Account Ownership', icon: ShieldCheck},
];

const inputCls =
  'w-full px-3 py-2 text-xs bg-[#10141C] border border-white/[0.12] rounded-lg text-[#F3F0E8] placeholder:text-[#6B7282] focus:outline-none focus:border-[#D4B475] transition-colors';

const selectCls =
  'w-full px-3 py-2 text-xs bg-[#10141C] border border-white/[0.12] rounded-lg text-[#F3F0E8] focus:outline-none focus:border-[#D4B475] transition-colors';

const labelCls = 'block text-[11px] font-medium text-[#B8BCC6] mb-1';

function currencySymbol(code?: string): string {
  switch (code) {
    case 'INR':
      return '₹';
    case 'EUR':
      return '€';
    case 'GBP':
      return '£';
    default:
      return '$';
  }
}

function formatMoney(amount: number, currency = 'USD'): string {
  const sym = currencySymbol(currency);
  return `${sym}${(amount || 0).toLocaleString()}`;
}

function statusColorClass(status?: string): string {
  const s = (status || '').toLowerCase();
  if (['active', 'signed', 'selected', 'placed', 'accepted', 'completed', 'open', 'passed', 'paid'].some((k) => s.includes(k))) {
    return 'text-[#6EE7B7]';
  }
  if (['pending', 'onboarding', 'review', 'hold', 'negotiating', 'due today', 'prospect'].some((k) => s.includes(k))) {
    return 'text-[#FCD34D]';
  }
  if (['inactive', 'rejected', 'overdue', 'declined', 'expired', 'closed'].some((k) => s.includes(k))) {
    return 'text-[#FDA4AF]';
  }
  return 'text-[#D4B475]';
}

function DarkModal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] bg-[#151922] border border-[#D4B475]/25 rounded-xl flex flex-col overflow-hidden text-[#F3F0E8]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-white/[0.08] shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-[#F3F0E8] truncate">{title}</h3>
            {subtitle && <p className="text-xs text-[#8C93A3] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#9AA0AE] hover:text-[#F3F0E8] hover:bg-white/[0.06] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 p-6">{children}</div>
      </div>
    </div>
  );
}

interface ClientAccountDetailViewProps {
  client: ClientAccount;
  onBack: () => void;
  onEdit: () => void;
}

export function ClientAccountDetailView({
  client,
  onBack,
  onEdit,
}: ClientAccountDetailViewProps) {
  const {
    currentUser,
    managedUsers,
    contacts,
    requirements,
    submissions,
    interviews,
    offers,
    placements,
    clientCommunications,
    followUps,
    proposals,
    auditLogs,
    updateClient,
    addContact,
    updateContact,
    deleteContact,
    addRequirement,
    updateRequirement,
    addClientCommunication,
    addFollowUp,
    updateFollowUp,
    addAuditLog,
  } = useAts();

  const [section, setSection] = useState<ClientDetailSectionId>('overview');

  // Helper to append activity entry on this client
  const logActivity = (text: string, extraPatch?: Partial<ClientAccount>) => {
    updateClient(client.id, {
      ...extraPatch,
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          text,
          by: currentUser?.name || 'Sales User',
          at: new Date().toLocaleString(),
        },
        ...(client.activityHistory || []),
      ],
    });
  };

  // Linked data scoped to this client
  const clientNameLc = client.companyName.toLowerCase();
  const clientPocs = useMemo(
    () => contacts.filter((c) => c.company.toLowerCase() === clientNameLc),
    [contacts, clientNameLc]
  );
  const clientJobs = useMemo(
    () => requirements.filter((r) => r.client.toLowerCase() === clientNameLc),
    [requirements, clientNameLc]
  );
  const clientSubmissions = useMemo(
    () => submissions.filter((s) => s.client.toLowerCase() === clientNameLc),
    [submissions, clientNameLc]
  );
  const clientInterviews = useMemo(
    () => interviews.filter((i) => i.client.toLowerCase() === clientNameLc),
    [interviews, clientNameLc]
  );
  const clientOffers = useMemo(
    () => offers.filter((o) => o.client.toLowerCase() === clientNameLc),
    [offers, clientNameLc]
  );
  const clientPlacements = useMemo(
    () => placements.filter((p) => p.client.toLowerCase() === clientNameLc),
    [placements, clientNameLc]
  );
  const clientComms = useMemo(
    () => clientCommunications.filter((c) => c.clientName.toLowerCase() === clientNameLc),
    [clientCommunications, clientNameLc]
  );
  const clientFollowUps = useMemo(
    () =>
      followUps.filter(
        (f) =>
          f.companyOrReq.toLowerCase().includes(clientNameLc) ||
          (client.clientCode && f.companyOrReq.includes(client.clientCode))
      ),
    [followUps, clientNameLc, client.clientCode]
  );
  const clientProposals = useMemo(
    () => proposals.filter((p) => p.company.toLowerCase() === clientNameLc),
    [proposals, clientNameLc]
  );

  // Team member lists from managedUsers
  const salesManagers = useMemo(() => {
    const names = Array.from(
      new Set(
        managedUsers
          .filter(
            (u) =>
              u.status === 'Active' &&
              (u.department === 'Sales' || /sales manager|director|admin/i.test(u.role))
          )
          .map((u) => u.name)
      )
    );
    return names.length ? names : ['Vikram Malhotra', 'Sarah Jenkins', 'Ananya Sharma'];
  }, [managedUsers]);

  const salesTeamLeads = useMemo(() => {
    const names = Array.from(
      new Set(
        managedUsers
          .filter(
            (u) =>
              u.status === 'Active' &&
              (u.department === 'Sales' || /team lead|lead|executive/i.test(u.role))
          )
          .map((u) => u.name)
      )
    );
    return names.length ? names : ['Meera Iyer', 'David Chen', 'Karan Kapoor'];
  }, [managedUsers]);

  const recruiterOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        managedUsers
          .filter((u) => u.status === 'Active' && u.department === 'Recruitment')
          .map((u) => u.name)
      )
    );
    return names.length ? names : ['Priya Sharma', 'Rohan Verma', 'Sneha Patel', 'Arjun Rao'];
  }, [managedUsers]);

  const recManagerOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        managedUsers
          .filter(
            (u) =>
              u.status === 'Active' &&
              u.department === 'Recruitment' &&
              /manager|lead|head/i.test(u.role)
          )
          .map((u) => u.name)
      )
    );
    return names.length ? names : ['Ankita Joshi', 'Rohan Verma', 'Vikram Rao'];
  }, [managedUsers]);

  // --- Notes state (Overview) ---
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesDraft, setNotesDraft] = useState(client.notes || '');

  // --- POC Modal state ---
  const [pocModalOpen, setPocModalOpen] = useState(false);
  const [editingPoc, setEditingPoc] = useState<ClientContact | null>(null);
  const [pocForm, setPocForm] = useState({
    name: '',
    title: '',
    department: 'Human Resources',
    email: '',
    phone: '',
    linkedInUrl: '',
    pocPriority: 'Secondary' as 'Primary' | 'Secondary',
    roleType: 'Hiring Manager' as ClientContact['roleType'],
    notes: '',
  });

  const openAddPoc = () => {
    setEditingPoc(null);
    setPocForm({
      name: '',
      title: '',
      department: 'Human Resources',
      email: '',
      phone: '',
      linkedInUrl: '',
      pocPriority: clientPocs.length === 0 ? 'Primary' : 'Secondary',
      roleType: 'Hiring Manager',
      notes: '',
    });
    setPocModalOpen(true);
  };

  const openEditPoc = (poc: ClientContact) => {
    setEditingPoc(poc);
    setPocForm({
      name: poc.name,
      title: poc.title,
      department: poc.department || 'Human Resources',
      email: poc.email,
      phone: poc.phone,
      linkedInUrl: poc.linkedInUrl || '',
      pocPriority: poc.pocPriority || (poc.primaryContact ? 'Primary' : 'Secondary'),
      roleType: poc.roleType || 'Hiring Manager',
      notes: poc.notes || '',
    });
    setPocModalOpen(true);
  };

  const handleSavePoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pocForm.name.trim() || !pocForm.email.trim()) return;
    const isPrimary = pocForm.pocPriority === 'Primary';

    if (editingPoc) {
      updateContact(editingPoc.id, {
        name: pocForm.name.trim(),
        title: pocForm.title.trim() || 'Point of Contact',
        department: pocForm.department,
        email: pocForm.email.trim(),
        phone: pocForm.phone.trim(),
        linkedInUrl: pocForm.linkedInUrl.trim(),
        pocPriority: pocForm.pocPriority,
        primaryContact: isPrimary,
        roleType: pocForm.roleType,
        notes: pocForm.notes.trim(),
      });
      logActivity(
        `POC updated: ${pocForm.name.trim()} (${pocForm.pocPriority})`,
        isPrimary ? {primaryContact: pocForm.name.trim()} : undefined
      );
    } else {
      addContact({
        id: `cnt-${Date.now()}`,
        contactCode: `POC-${Math.floor(1000 + Math.random() * 9000)}`,
        name: pocForm.name.trim(),
        title: pocForm.title.trim() || 'Point of Contact',
        department: pocForm.department,
        company: client.companyName,
        email: pocForm.email.trim(),
        phone: pocForm.phone.trim(),
        linkedInUrl: pocForm.linkedInUrl.trim(),
        pocPriority: pocForm.pocPriority,
        primaryContact: isPrimary,
        decisionMaker: isPrimary,
        roleType: pocForm.roleType,
        status: 'Active',
        lastContacted: new Date().toISOString().slice(0, 10),
        owner: client.assignedSalesManager || client.owner,
        notes: pocForm.notes.trim(),
      });
      logActivity(
        `New POC added: ${pocForm.name.trim()} (${pocForm.title.trim() || 'Contact'})`,
        isPrimary ? {primaryContact: pocForm.name.trim()} : undefined
      );
    }
    setPocModalOpen(false);
  };

  // --- Ownership inline state ---
  const [ownership, setOwnership] = useState({
    salesManager: client.assignedSalesManager || client.owner || '',
    salesTeamLead: client.assignedSalesTeamLead || '',
    recruitmentManager: client.assignedRecruitmentManager || '',
    status: (client.status || 'Active') as NonNullable<ClientAccount['status']>,
    priority: (client.accountPriority || 'High') as NonNullable<ClientAccount['accountPriority']>,
  });

  const handleSaveOwnership = (e: React.FormEvent) => {
    e.preventDefault();
    logActivity(
      `Ownership updated · Sales Manager: ${ownership.salesManager || 'Unassigned'}, Team Lead: ${ownership.salesTeamLead || 'None'}, Status: ${ownership.status}, Priority: ${ownership.priority}`,
      {
        owner: ownership.salesManager || client.owner,
        assignedSalesManager: ownership.salesManager,
        assignedSalesTeamLead: ownership.salesTeamLead,
        assignedRecruitmentManager: ownership.recruitmentManager,
        status: ownership.status,
        accountPriority: ownership.priority,
      }
    );
    addAuditLog(
      'Client Management',
      'Updated',
      `${client.companyName} ownership updated -> ${ownership.salesManager}`
    );
  };

  // --- Create Job Modal state ---
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobForm, setJobForm] = useState({
    title: '',
    department: 'Engineering',
    location: [client.city, client.state].filter(Boolean).join(', ') || 'Remote',
    workMode: 'Hybrid' as JobRequirement['workMode'],
    employmentType: 'Full-Time' as JobRequirement['employmentType'],
    billRate: '',
    payRate: '',
    experience: '4–7 Years',
    openings: '1',
    priority: 'High' as JobRequirement['priority'],
    skills: '',
    pocName: client.primaryContact || '',
    assignedRecruiter: recruiterOptions[0] || '',
    description: '',
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.title.trim()) return;
    const reqId = `req-${Date.now()}`;
    const code = `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const parsedSkills = jobForm.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    addRequirement({
      id: reqId,
      code,
      title: jobForm.title.trim(),
      client: client.companyName,
      department: jobForm.department,
      location: jobForm.location.trim() || 'Hybrid',
      workMode: jobForm.workMode,
      employmentType: jobForm.employmentType,
      billRate: jobForm.billRate.trim() || `${client.billingCurrency || 'INR'} Negotiable`,
      payRate: jobForm.payRate.trim() || 'TBD',
      experience: jobForm.experience.trim() || '3+ Years',
      openings: Math.max(1, Number(jobForm.openings) || 1),
      priority: jobForm.priority,
      status: 'Open',
      visaAllowed: ['All'],
      primarySkills: parsedSkills.length ? parsedSkills : ['Core Skills'],
      secondarySkills: [],
      description: jobForm.description.trim() || `Opening created for ${client.companyName}.`,
      assignedRecruiter: jobForm.assignedRecruiter || 'Unassigned',
      pocName: jobForm.pocName || client.primaryContact,
      accountManager: client.assignedSalesManager || client.owner,
      postedAt: new Date().toISOString().slice(0, 10),
      slaHours: 48,
      submissionsCount: 0,
      syncedToRecruitment: true,
    });

    logActivity(`Job opening created: ${jobForm.title.trim()} (${code})`, {
      activeReqs: clientJobs.length + 1,
    });
    setJobModalOpen(false);
    setJobForm({
      ...jobForm,
      title: '',
      billRate: '',
      payRate: '',
      skills: '',
      description: '',
    });
  };

  // --- Submissions filter ---
  const [subFilter, setSubFilter] = useState('All');
  const filteredSubmissions = useMemo(() => {
    if (subFilter === 'All') return clientSubmissions;
    return clientSubmissions.filter((s) => s.status === subFilter);
  }, [clientSubmissions, subFilter]);

  // --- Communication Modal state ---
  const [commModalOpen, setCommModalOpen] = useState(false);
  const [commForm, setCommForm] = useState({
    channel: 'Call' as 'Email' | 'Call' | 'Meeting' | 'Note',
    pocName: clientPocs[0]?.name || client.primaryContact || '',
    subject: '',
    summary: '',
    date: new Date().toISOString().slice(0, 10),
    time: '11:00',
    outcome: 'Positive',
    nextFollowUpDate: '',
  });

  const handleLogComm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commForm.subject.trim()) return;
    addClientCommunication({
      id: `comm-${Date.now()}`,
      clientName: client.companyName,
      pocName: commForm.pocName || client.primaryContact || 'Client POC',
      channel: commForm.channel,
      subject: commForm.subject.trim(),
      summary: commForm.summary.trim(),
      date: commForm.date,
      time: commForm.time,
      outcome: commForm.outcome,
      nextFollowUpDate: commForm.nextFollowUpDate || undefined,
      by: currentUser?.name || 'Sales Executive',
      createdAt: new Date().toLocaleString(),
    });
    logActivity(
      `${commForm.channel} logged: ${commForm.subject.trim()} (${commForm.pocName || 'Client'})`,
      commForm.nextFollowUpDate
        ? {nextFollowUpDate: commForm.nextFollowUpDate}
        : undefined
    );
    setCommModalOpen(false);
    setCommForm({...commForm, subject: '', summary: '', nextFollowUpDate: ''});
  };

  // --- Follow-up Modal state ---
  const [fuModalOpen, setFuModalOpen] = useState(false);
  const [fuForm, setFuForm] = useState({
    title: '',
    person: client.primaryContact || '',
    dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    dueTime: '10:30 AM',
    priority: 'High' as 'High' | 'Medium' | 'Low',
    channel: 'Call' as 'Call' | 'Email' | 'Meeting' | 'LinkedIn',
    reminderEnabled: true,
    notes: '',
  });

  const handleCreateFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuForm.title.trim()) return;
    addFollowUp({
      id: `fu-${Date.now()}`,
      scope: 'Sales',
      title: fuForm.title.trim(),
      person: fuForm.person.trim() || client.primaryContact,
      companyOrReq: client.companyName,
      dueDate: fuForm.dueDate,
      dueTime: fuForm.dueTime,
      nextFollowUpDate: fuForm.dueDate,
      priority: fuForm.priority,
      status: 'Pending',
      channel: fuForm.channel,
      assignedTo: client.assignedSalesManager || client.owner,
      reminderEnabled: fuForm.reminderEnabled,
      notes: fuForm.notes.trim(),
    });
    logActivity(`Follow-up scheduled for ${fuForm.dueDate}: ${fuForm.title.trim()}`, {
      nextFollowUpDate: fuForm.dueDate,
      nextFollowUpNote: fuForm.title.trim(),
    });
    setFuModalOpen(false);
    setFuForm({...fuForm, title: '', notes: ''});
  };

  // --- Documents Modal state ---
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [docForm, setDocForm] = useState({
    name: '',
    category: 'MSA' as NonNullable<CrmAttachment['category']>,
    status: 'Signed' as NonNullable<CrmAttachment['status']>,
  });

  const handleAddDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.name.trim()) return;
    const ext = docForm.name.includes('.')
      ? docForm.name.split('.').pop()?.toUpperCase() || 'PDF'
      : 'PDF';
    const docEntry: CrmAttachment = {
      id: `doc-${Date.now()}`,
      name: docForm.name.trim(),
      type: ext,
      category: docForm.category,
      status: docForm.status,
      uploadedBy: currentUser?.name || 'Sales Executive',
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    logActivity(`Document added (${docForm.category}): ${docForm.name.trim()}`, {
      documents: [docEntry, ...(client.documents || [])],
      ...(docForm.category === 'MSA'
        ? {
            msaFile: docForm.name.trim(),
            msaStatus:
              docForm.status === 'Signed'
                ? 'Signed'
                : docForm.status === 'Not Required'
                ? 'Not Required'
                : 'Pending',
          }
        : {}),
    });
    setDocModalOpen(false);
    setDocForm({name: '', category: 'MSA', status: 'Signed'});
  };

  const handleRemoveDoc = (docId: string, docName: string) => {
    logActivity(`Document removed: ${docName}`, {
      documents: (client.documents || []).filter((d) => d.id !== docId),
    });
  };

  // --- Activity Logs search ---
  const [logSearch, setLogSearch] = useState('');
  const combinedLogs = useMemo(() => {
    const clientEntries = (client.activityHistory || []).map((a) => ({
      id: a.id,
      text: a.text,
      by: a.by,
      at: a.at,
      source: 'Account',
    }));
    const auditEntries = auditLogs
      .filter((a) => a.recordLabel.toLowerCase().includes(clientNameLc))
      .map((a) => ({
        id: a.id,
        text: `${a.action}: ${a.recordLabel}`,
        by: a.actor,
        at: a.timestamp,
        source: a.module,
      }));
    const all = [...clientEntries, ...auditEntries];
    const q = logSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter((l) =>
      [l.text, l.by, l.source].some((v) => v.toLowerCase().includes(q))
    );
  }, [client.activityHistory, auditLogs, clientNameLc, logSearch]);

  const sectionCounts: Partial<Record<ClientDetailSectionId, number>> = {
    pocs: clientPocs.length,
    jobs: clientJobs.length,
    'recruiter-assignment': clientJobs.length,
    submissions: clientSubmissions.length,
    interviews: clientInterviews.length,
    placements: clientPlacements.length + clientOffers.length,
    communication: clientComms.length,
    'follow-ups': clientFollowUps.length,
    documents: (client.documents || []).length + clientProposals.length,
    'activity-logs': combinedLogs.length,
  };

  const fullAddress = [
    client.address,
    client.city,
    client.state,
    client.postalCode,
    client.country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="bg-[#0E1117] text-[#F3F0E8] rounded-2xl border border-[#D4B475]/20 overflow-hidden">
      {/* Header Banner */}
      <div className="px-6 sm:px-8 py-5 border-b border-white/[0.08] bg-[#131720]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#9AA0AE] mb-2">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 text-[#D4B475] hover:text-[#E5CE9A] font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> All Clients
              </button>
              <span aria-hidden="true">/</span>
              <span className="font-mono tabular-nums text-[#C8CCD4]">
                {client.clientCode || client.id}
              </span>
              <span aria-hidden="true">·</span>
              <span className={statusColorClass(client.status || 'Active')}>
                {client.status || 'Active'}
              </span>
              {client.accountPriority && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{client.accountPriority} Priority</span>
                </>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F3F0E8]">
              {client.companyName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9AA0AE] mt-1">
              <span>{client.industry}</span>
              <span aria-hidden="true">·</span>
              <span>{client.clientType || client.tier}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {client.billingCurrency || 'USD'} / {client.paymentTerms}
              </span>
              <span aria-hidden="true">·</span>
              <span className={statusColorClass(client.msaStatus)}>
                MSA {client.msaStatus}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C] transition-colors whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit Account
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: 12-Section Vertical Nav + Active Section Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
        {/* Left Navigation Rail */}
        <nav
          aria-label="Client Management Sections"
          className="lg:col-span-3 xl:col-span-2 bg-[#11151E] border-b lg:border-b-0 lg:border-r border-white/[0.08] p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible"
        >
          {SECTION_NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            const count = sectionCounts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 text-left ${
                  active
                    ? 'bg-[#D4B475]/15 text-[#E5CE9A]'
                    : 'text-[#9AA0AE] hover:text-[#F3F0E8] hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? 'text-[#D4B475]' : 'text-[#6B7282]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof count === 'number' && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-[#D4B475]' : 'text-[#6B7282]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Active Section Viewport */}
        <div className="lg:col-span-9 xl:col-span-10 p-6 sm:p-8 space-y-6 min-w-0">
          {/* 1. CLIENT OVERVIEW */}
          {section === 'overview' && (
            <div className="space-y-6">
              {/* Compact Metric Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {[
                  {label: 'Active POCs', value: clientPocs.length, target: 'pocs' as const},
                  {label: 'Job Openings', value: clientJobs.length},
                  {label: 'Submissions', value: clientSubmissions.length},
                  {label: 'Interviews', value: clientInterviews.length},
                  {
                    label: 'Revenue YTD',
                    value: formatMoney(client.totalRevenueYtd, client.billingCurrency),
                    gold: true,
                  },
                ].map((m) =>
                  m.target ? (
                    <button
                      key={m.label}
                      type="button"
                      onClick={() => setSection(m.target)}
                      className="text-left bg-[#151922] border border-white/[0.08] hover:border-[#D4B475]/40 rounded-xl p-4 transition-colors"
                    >
                      <div className="text-[11px] text-[#8C93A3]">{m.label}</div>
                      <div
                        className={`text-lg font-semibold font-mono tabular-nums mt-1 ${
                          m.gold ? 'text-[#D4B475]' : 'text-[#F3F0E8]'
                        }`}
                      >
                        {m.value}
                      </div>
                    </button>
                  ) : (
                    <div
                      key={m.label}
                      className="bg-[#151922] border border-white/[0.08] rounded-xl p-4"
                    >
                      <div className="text-[11px] text-[#8C93A3]">{m.label}</div>
                      <div
                        className={`text-lg font-semibold font-mono tabular-nums mt-1 ${
                          m.gold ? 'text-[#D4B475]' : 'text-[#F3F0E8]'
                        }`}
                      >
                        {m.value}
                      </div>
                    </div>
                  )
                )}
              </div>

              {/* Company Profile & System Metadata */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 bg-[#151922] border border-white/[0.08] rounded-xl p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                    <h2 className="text-sm font-semibold text-[#F3F0E8]">Company Profile</h2>
                    <span className="font-mono text-xs text-[#D4B475] tabular-nums">
                      {client.clientCode || client.id}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-xs">
                    <div>
                      <div className="text-[#8C93A3] mb-0.5">Company / Client Name</div>
                      <div className="text-[#F3F0E8] font-medium">{client.companyName}</div>
                    </div>
                    <div>
                      <div className="text-[#8C93A3] mb-0.5">Industry & Client Type</div>
                      <div className="text-[#F3F0E8]">
                        {client.industry} · {client.clientType || client.tier}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8C93A3] mb-0.5">Official Email</div>
                      <div className="text-[#F3F0E8] font-mono break-all">{client.email}</div>
                    </div>
                    <div>
                      <div className="text-[#8C93A3] mb-0.5">Company Phone</div>
                      <div className="text-[#F3F0E8] font-mono tabular-nums">
                        {client.companyPhone || 'Not provided'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8C93A3] mb-0.5">Website</div>
                      {client.website ? (
                        <a
                          href={client.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#D4B475] hover:underline break-all"
                        >
                          <Globe className="w-3 h-3 shrink-0" />
                          <span>{client.website}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <div className="text-[#6B7282]">Not provided</div>
                      )}
                    </div>
                    <div>
                      <div className="text-[#8C93A3] mb-0.5">Company LinkedIn</div>
                      {client.companyLinkedIn ? (
                        <a
                          href={client.companyLinkedIn}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#D4B475] hover:underline break-all"
                        >
                          <Linkedin className="w-3 h-3 shrink-0" />
                          <span>View LinkedIn Page</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <div className="text-[#6B7282]">Not provided</div>
                      )}
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-[#8C93A3] mb-0.5">Registered Office Address</div>
                      <div className="text-[#F3F0E8] flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#D4B475] shrink-0 mt-0.5" />
                        <span>{fullAddress || 'Address not specified'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* System & Commercial Summary */}
                <div className="bg-[#151922] border border-white/[0.08] rounded-xl p-6 space-y-5">
                  <h2 className="text-sm font-semibold text-[#F3F0E8] border-b border-white/[0.08] pb-3.5">
                    Commercial & System Info
                  </h2>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Account Status</span>
                      <span className={`font-medium ${statusColorClass(client.status || 'Active')}`}>
                        {client.status || 'Active'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Priority</span>
                      <span className="text-[#F3F0E8] font-medium">
                        {client.accountPriority || 'High'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Billing Currency</span>
                      <span className="font-mono text-[#F3F0E8]">
                        {client.billingCurrency || 'USD'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Payment Terms</span>
                      <span className="font-mono text-[#F3F0E8]">{client.paymentTerms}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Agreement / MSA</span>
                      <span className={`font-medium ${statusColorClass(client.msaStatus)}`}>
                        {client.msaStatus}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-white/[0.06] flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Sales Manager</span>
                      <span className="text-[#F3F0E8] truncate max-w-[160px]">
                        {client.assignedSalesManager || client.owner}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Sales Team Lead</span>
                      <span className="text-[#F3F0E8] truncate max-w-[160px]">
                        {client.assignedSalesTeamLead || 'Unassigned'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Created Date</span>
                      <span className="font-mono tabular-nums text-[#F3F0E8]">
                        {client.createdAt || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#8C93A3]">Created By</span>
                      <span className="text-[#F3F0E8] truncate max-w-[160px]">
                        {client.createdBy || client.owner}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Client Requirements / Notes */}
              <div className="bg-[#151922] border border-white/[0.08] rounded-xl p-6">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2 className="text-sm font-semibold text-[#F3F0E8]">
                    Client Requirements & Notes
                  </h2>
                  {!editingNotes && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotesDraft(client.notes || '');
                        setEditingNotes(true);
                      }}
                      className="text-xs text-[#D4B475] hover:text-[#E5CE9A] font-medium"
                    >
                      Edit Notes
                    </button>
                  )}
                </div>
                {editingNotes ? (
                  <div className="space-y-3">
                    <textarea
                      rows={4}
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      className={inputCls}
                      placeholder="Add hiring preferences, SLA notes, or commercial guidelines..."
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNotes(false)}
                        className="px-3.5 py-1.5 text-xs border border-white/[0.14] rounded-lg text-[#B8BCC6] hover:bg-white/[0.04]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          logActivity('Client requirements / notes updated', {notes: notesDraft});
                          setEditingNotes(false);
                        }}
                        className="px-4 py-1.5 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C]"
                      >
                        Save Notes
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#C8CCD4] leading-relaxed whitespace-pre-line">
                    {client.notes || 'No requirements or onboarding notes recorded yet.'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* 2. POC MANAGEMENT */}
          {section === 'pocs' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F3F0E8]">POC Management</h2>
                  <p className="text-xs text-[#8C93A3] mt-0.5">
                    Add and edit multiple client contacts, departments, and LinkedIn profiles.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddPoc}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add POC Contact
                </button>
              </div>

              {clientPocs.length === 0 ? (
                <div className="bg-[#151922] border border-white/[0.08] rounded-xl p-10 text-center">
                  <Users className="w-8 h-8 text-[#525A6B] mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-[#F3F0E8]">No POCs linked yet</p>
                  <p className="text-xs text-[#8C93A3] mt-1 mb-4">
                    Add hiring managers, HR leads, or procurement stakeholders for {client.companyName}.
                  </p>
                  <button
                    type="button"
                    onClick={openAddPoc}
                    className="px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg"
                  >
                    Add First POC
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clientPocs.map((poc, idx) => (
                    <div
                      key={poc.id}
                      className="bg-[#151922] border border-white/[0.08] rounded-xl p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[11px] font-mono text-[#D4B475]">
                            <span>POC {String(idx + 1).padStart(2, '0')}</span>
                            <span aria-hidden="true">·</span>
                            <span>{poc.pocPriority || (poc.primaryContact ? 'Primary' : 'Secondary')}</span>
                          </div>
                          <h3 className="text-sm font-semibold text-[#F3F0E8] mt-1 truncate">
                            {poc.name}
                          </h3>
                          <p className="text-xs text-[#9AA0AE]">
                            {poc.title}
                            {poc.department ? ` · ${poc.department}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPoc(poc)}
                            aria-label={`Edit ${poc.name}`}
                            className="p-1.5 text-[#9AA0AE] hover:text-[#D4B475] hover:bg-white/[0.05] rounded-lg"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteContact(poc.id);
                              logActivity(`POC removed: ${poc.name}`);
                            }}
                            aria-label={`Delete ${poc.name}`}
                            className="p-1.5 text-[#9AA0AE] hover:text-[#FDA4AF] hover:bg-white/[0.05] rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-white/[0.06] space-y-1.5 text-xs">
                        <div className="flex items-center gap-2 text-[#C8CCD4] font-mono break-all">
                          <Mail className="w-3.5 h-3.5 text-[#6B7282] shrink-0" />
                          <span>{poc.email}</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#C8CCD4] font-mono tabular-nums">
                          <Phone className="w-3.5 h-3.5 text-[#6B7282] shrink-0" />
                          <span>{poc.phone || 'Not provided'}</span>
                        </div>
                        {poc.linkedInUrl && (
                          <a
                            href={poc.linkedInUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-2 text-[#D4B475] hover:underline break-all"
                          >
                            <Linkedin className="w-3.5 h-3.5 shrink-0" />
                            <span>LinkedIn Profile</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 3. ACCOUNT OWNERSHIP */}
          {section === 'ownership' && (
            <div className="max-w-2xl space-y-5">
              <div>
                <h2 className="text-base font-semibold text-[#F3F0E8]">Account Ownership</h2>
                <p className="text-xs text-[#8C93A3] mt-0.5">
                  Manage assigned Sales Manager, Sales Team Lead, Recruitment Manager, status, and priority.
                </p>
              </div>
              <form
                onSubmit={handleSaveOwnership}
                className="bg-[#151922] border border-white/[0.08] rounded-xl p-6 space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Sales Manager *</label>
                    <select
                      required
                      value={ownership.salesManager}
                      onChange={(e) => setOwnership({...ownership, salesManager: e.target.value})}
                      className={selectCls}
                    >
                      <option value="">Select Sales Manager</option>
                      {salesManagers.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Sales Team Lead</label>
                    <select
                      value={ownership.salesTeamLead}
                      onChange={(e) => setOwnership({...ownership, salesTeamLead: e.target.value})}
                      className={selectCls}
                    >
                      <option value="">Unassigned</option>
                      {salesTeamLeads.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Recruitment Manager</label>
                    <select
                      value={ownership.recruitmentManager}
                      onChange={(e) =>
                        setOwnership({...ownership, recruitmentManager: e.target.value})
                      }
                      className={selectCls}
                    >
                      <option value="">Unassigned</option>
                      {recManagerOptions.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Account Status</label>
                    <select
                      value={ownership.status}
                      onChange={(e) =>
                        setOwnership({
                          ...ownership,
                          status: e.target.value as NonNullable<ClientAccount['status']>,
                        })
                      }
                      className={selectCls}
                    >
                      {ACCOUNT_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Account Priority</label>
                    <select
                      value={ownership.priority}
                      onChange={(e) =>
                        setOwnership({
                          ...ownership,
                          priority: e.target.value as NonNullable<ClientAccount['accountPriority']>,
                        })
                      }
                      className={selectCls}
                    >
                      {ACCOUNT_PRIORITY_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="pt-3 border-t border-white/[0.08] flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C]"
                  >
                    <Check className="w-3.5 h-3.5" /> Update Ownership
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 4. JOB MANAGEMENT */}
          {section === 'jobs' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F3F0E8]">Job Management</h2>
                  <p className="text-xs text-[#8C93A3] mt-0.5">
                    Create and manage open job requirements for {client.companyName}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setJobModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C]"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Job Opening
                </button>
              </div>

              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Job Title</th>
                        <th className="py-3 px-4 font-medium">Location / Mode</th>
                        <th className="py-3 px-4 font-medium">Bill Rate</th>
                        <th className="py-3 px-4 font-medium text-right">Openings</th>
                        <th className="py-3 px-4 font-medium">Recruiter</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {clientJobs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-[#8C93A3]">
                            No job openings created for {client.companyName} yet.
                          </td>
                        </tr>
                      ) : (
                        clientJobs.map((job) => (
                          <tr key={job.id} className="hover:bg-white/[0.03]">
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#F3F0E8]">{job.title}</div>
                              <div className="text-[11px] font-mono text-[#8C93A3]">
                                {job.code} · {job.employmentType}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">
                              {job.location} · {job.workMode}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#D4B475]">
                              {job.billRate}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F3F0E8]">
                              {job.openings}
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">
                              {job.assignedRecruiter || 'Unassigned'}
                            </td>
                            <td className={`py-3 px-4 font-medium ${statusColorClass(job.status)}`}>
                              {job.status}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 5. RECRUITER ASSIGNMENT */}
          {section === 'recruiter-assignment' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold text-[#F3F0E8]">Recruiter Assignment</h2>
                <p className="text-xs text-[#8C93A3] mt-0.5">
                  Assign individual recruiters and team leads to each job opening.
                </p>
              </div>
              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Job Opening</th>
                        <th className="py-3 px-4 font-medium">Priority</th>
                        <th className="py-3 px-4 font-medium">Assigned Recruiter</th>
                        <th className="py-3 px-4 font-medium">Assigned Team Lead</th>
                        <th className="py-3 px-4 font-medium text-right">Submissions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {clientJobs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-[#8C93A3]">
                            Create a job opening under Job Management to assign recruiters.
                          </td>
                        </tr>
                      ) : (
                        clientJobs.map((job) => (
                          <tr key={job.id} className="hover:bg-white/[0.03]">
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#F3F0E8]">{job.title}</div>
                              <div className="text-[11px] font-mono text-[#8C93A3]">{job.code}</div>
                            </td>
                            <td className={`py-3 px-4 font-medium ${statusColorClass(job.priority)}`}>
                              {job.priority}
                            </td>
                            <td className="py-3 px-4 min-w-[180px]">
                              <select
                                value={job.assignedRecruiter || ''}
                                onChange={(e) => {
                                  const next = e.target.value;
                                  updateRequirement(job.id, {assignedRecruiter: next});
                                  logActivity(`Assigned recruiter ${next} to ${job.code} (${job.title})`);
                                }}
                                className={selectCls}
                              >
                                <option value="">Unassigned</option>
                                {recruiterOptions.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 min-w-[180px]">
                              <select
                                value={job.assignedTeamLead || ''}
                                onChange={(e) => {
                                  const next = e.target.value;
                                  updateRequirement(job.id, {assignedTeamLead: next});
                                  logActivity(`Assigned Team Lead ${next} to ${job.code}`);
                                }}
                                className={selectCls}
                              >
                                <option value="">Unassigned</option>
                                {recManagerOptions.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F3F0E8]">
                              {job.submissionsCount}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. SUBMISSIONS */}
          {section === 'submissions' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F3F0E8]">Submissions</h2>
                  <p className="text-xs text-[#8C93A3] mt-0.5">
                    Track candidate submissions sent to {client.companyName}.
                  </p>
                </div>
                <select
                  value={subFilter}
                  onChange={(e) => setSubFilter(e.target.value)}
                  aria-label="Filter submissions by status"
                  className="px-3 py-2 text-xs bg-[#151922] border border-white/[0.12] rounded-lg text-[#F3F0E8]"
                >
                  <option value="All">All Statuses</option>
                  {Array.from(new Set(clientSubmissions.map((s) => s.status))).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Candidate</th>
                        <th className="py-3 px-4 font-medium">Job Role</th>
                        <th className="py-3 px-4 font-medium">Recruiter</th>
                        <th className="py-3 px-4 font-medium">Rate</th>
                        <th className="py-3 px-4 font-medium">Submitted</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {filteredSubmissions.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-[#8C93A3]">
                            No candidate submissions recorded for this client yet.
                          </td>
                        </tr>
                      ) : (
                        filteredSubmissions.map((s) => (
                          <tr key={s.id} className="hover:bg-white/[0.03]">
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#F3F0E8]">{s.candidateName}</div>
                              <div className="text-[11px] text-[#8C93A3]">{s.visa}</div>
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">
                              <div>{s.reqTitle}</div>
                              <div className="text-[11px] font-mono text-[#8C93A3]">{s.reqCode}</div>
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">{s.recruiter}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#D4B475]">
                              {s.billRate}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#9AA0AE]">
                              {s.submittedAt}
                            </td>
                            <td className={`py-3 px-4 font-medium ${statusColorClass(s.status)}`}>
                              {s.status}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 7. INTERVIEWS */}
          {section === 'interviews' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-semibold text-[#F3F0E8]">Interviews</h2>
                <p className="text-xs text-[#8C93A3] mt-0.5">
                  Interview rounds, panel feedback, and outcomes for {client.companyName}.
                </p>
              </div>
              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Candidate & Role</th>
                        <th className="py-3 px-4 font-medium">Round & Mode</th>
                        <th className="py-3 px-4 font-medium">Schedule</th>
                        <th className="py-3 px-4 font-medium">Interviewer</th>
                        <th className="py-3 px-4 font-medium">Outcome</th>
                        <th className="py-3 px-4 font-medium">Feedback</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {clientInterviews.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-[#8C93A3]">
                            No interviews scheduled for this client yet.
                          </td>
                        </tr>
                      ) : (
                        clientInterviews.map((iv) => (
                          <tr key={iv.id} className="hover:bg-white/[0.03]">
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#F3F0E8]">{iv.candidateName}</div>
                              <div className="text-[11px] text-[#8C93A3]">{iv.reqTitle}</div>
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">
                              {iv.round} · {iv.format}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#C8CCD4]">
                              {iv.date} · {iv.time}
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">{iv.interviewer}</td>
                            <td className={`py-3 px-4 font-medium ${statusColorClass(iv.outcome)}`}>
                              {iv.outcome}
                            </td>
                            <td className="py-3 px-4 text-[#9AA0AE] max-w-[220px] truncate">
                              {iv.feedback || 'Awaiting feedback'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 8. PLACEMENTS & OFFERS */}
          {section === 'placements' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-base font-semibold text-[#F3F0E8]">
                  Placements, Offers & Billing
                </h2>
                <p className="text-xs text-[#8C93A3] mt-0.5">
                  Track extended offers, joining status, billing rates, and projected margins.
                </p>
              </div>

              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/[0.08] text-xs font-semibold text-[#D4B475]">
                  Offers ({clientOffers.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Candidate</th>
                        <th className="py-3 px-4 font-medium">Role</th>
                        <th className="py-3 px-4 font-medium">Offered / Bill</th>
                        <th className="py-3 px-4 font-medium">Start Date</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {clientOffers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-7 text-center text-[#8C93A3]">
                            No active offers recorded for this client.
                          </td>
                        </tr>
                      ) : (
                        clientOffers.map((of) => (
                          <tr key={of.id} className="hover:bg-white/[0.03]">
                            <td className="py-3 px-4 font-medium text-[#F3F0E8]">
                              {of.candidateName}
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">{of.reqTitle}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#D4B475]">
                              {of.offeredPayRate} / {of.billRate}
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#C8CCD4]">
                              {of.startDate}
                            </td>
                            <td className={`py-3 px-4 font-medium ${statusColorClass(of.status)}`}>
                              {of.status}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-white/[0.08] text-xs font-semibold text-[#D4B475]">
                  Placements & Billing ({clientPlacements.length})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Candidate</th>
                        <th className="py-3 px-4 font-medium">Joining Date</th>
                        <th className="py-3 px-4 font-medium">Onboarding</th>
                        <th className="py-3 px-4 font-medium">Invoice Status</th>
                        <th className="py-3 px-4 font-medium text-right">Projected Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {clientPlacements.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-7 text-center text-[#8C93A3]">
                            No placements completed for this client yet.
                          </td>
                        </tr>
                      ) : (
                        clientPlacements.map((p) => (
                          <tr key={p.id} className="hover:bg-white/[0.03]">
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#F3F0E8]">{p.candidateName}</div>
                              <div className="text-[11px] text-[#8C93A3]">{p.reqTitle}</div>
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#C8CCD4]">
                              {p.startDate}
                            </td>
                            <td className={`py-3 px-4 ${statusColorClass(p.onboardingStatus)}`}>
                              {p.onboardingStatus}
                            </td>
                            <td className={`py-3 px-4 ${statusColorClass(p.invoiceStatus || 'Not Invoiced')}`}>
                              {p.invoiceStatus || 'Not Invoiced'}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#D4B475]">
                              {formatMoney(p.totalProjectedMargin, client.billingCurrency)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 9. COMMUNICATION */}
          {section === 'communication' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F3F0E8]">Communication</h2>
                  <p className="text-xs text-[#8C93A3] mt-0.5">
                    Emails, calls, and meeting history with {client.companyName}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCommModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C]"
                >
                  <Plus className="w-3.5 h-3.5" /> Log Communication
                </button>
              </div>
              {clientComms.length === 0 ? (
                <div className="bg-[#151922] border border-white/[0.08] rounded-xl p-10 text-center">
                  <MessageSquare className="w-8 h-8 text-[#525A6B] mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-[#F3F0E8]">No communication logged</p>
                  <p className="text-xs text-[#8C93A3] mt-1">
                    Record emails, phone calls, or stakeholder meetings to maintain account continuity.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {clientComms.map((comm) => (
                    <div
                      key={comm.id}
                      className="bg-[#151922] border border-white/[0.08] rounded-xl p-5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#D4B475]">{comm.channel}</span>
                          <span aria-hidden="true" className="text-[#525A6B]">·</span>
                          <span className="font-medium text-[#F3F0E8]">{comm.subject}</span>
                        </div>
                        <span className="font-mono tabular-nums text-[11px] text-[#8C93A3]">
                          {comm.date}
                          {comm.time ? ` · ${comm.time}` : ''}
                        </span>
                      </div>
                      <p className="text-xs text-[#C8CCD4] leading-relaxed">{comm.summary}</p>
                      <div className="text-[11px] text-[#8C93A3]">
                        POC: {comm.pocName} · Logged by {comm.by}
                        {comm.outcome ? ` · Outcome: ${comm.outcome}` : ''}
                        {comm.nextFollowUpDate ? ` · Next Follow-up: ${comm.nextFollowUpDate}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 10. FOLLOW-UPS */}
          {section === 'follow-ups' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F3F0E8]">Follow-ups</h2>
                  <p className="text-xs text-[#8C93A3] mt-0.5">
                    Next follow-up dates, reminders, and scheduled client touchpoints.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFuModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C]"
                >
                  <Plus className="w-3.5 h-3.5" /> Schedule Follow-up
                </button>
              </div>

              {client.nextFollowUpDate && (
                <div className="bg-[#1A1814] border border-[#D4B475]/30 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[#D4B475] font-semibold">Next Scheduled Follow-up: </span>
                    <span className="font-mono tabular-nums text-[#F3F0E8]">
                      {client.nextFollowUpDate}
                    </span>
                    {client.nextFollowUpNote && (
                      <span className="text-[#C8CCD4]"> — {client.nextFollowUpNote}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Follow-up Title</th>
                        <th className="py-3 px-4 font-medium">Contact</th>
                        <th className="py-3 px-4 font-medium">Due Date</th>
                        <th className="py-3 px-4 font-medium">Channel</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {clientFollowUps.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-[#8C93A3]">
                            No follow-ups scheduled for {client.companyName}.
                          </td>
                        </tr>
                      ) : (
                        clientFollowUps.map((f) => (
                          <tr key={f.id} className="hover:bg-white/[0.03]">
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#F3F0E8]">{f.title}</div>
                              {f.notes && (
                                <div className="text-[11px] text-[#8C93A3] truncate max-w-[240px]">
                                  {f.notes}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">{f.person}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-[#C8CCD4]">
                              {f.dueDate} · {f.dueTime}
                            </td>
                            <td className="py-3 px-4 text-[#C8CCD4]">{f.channel}</td>
                            <td className={`py-3 px-4 font-medium ${statusColorClass(f.status)}`}>
                              {f.status}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {f.status !== 'Completed' ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateFollowUp(f.id, {status: 'Completed'});
                                    logActivity(`Follow-up completed: ${f.title}`);
                                  }}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#D4B475] hover:text-[#E5CE9A]"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                                </button>
                              ) : (
                                <span className="text-[11px] text-[#6B7282]">Done</span>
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
          )}

          {/* 11. DOCUMENTS */}
          {section === 'documents' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F3F0E8]">
                    Documents & Agreements
                  </h2>
                  <p className="text-xs text-[#8C93A3] mt-0.5">
                    Manage MSA, NDA, SOW, Rate Cards, and signed commercial agreements.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDocModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Document
                </button>
              </div>
              <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                      <tr>
                        <th className="py-3 px-4 font-medium">Document Name</th>
                        <th className="py-3 px-4 font-medium">Category</th>
                        <th className="py-3 px-4 font-medium">Status</th>
                        <th className="py-3 px-4 font-medium">Uploaded</th>
                        <th className="py-3 px-4 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {(client.documents || []).length === 0 && clientProposals.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-[#8C93A3]">
                            No MSA, NDA, or agreement documents uploaded yet.
                          </td>
                        </tr>
                      ) : (
                        <>
                          {(client.documents || []).map((doc) => (
                            <tr key={doc.id} className="hover:bg-white/[0.03]">
                              <td className="py-3 px-4 font-mono text-[#F3F0E8]">{doc.name}</td>
                              <td className="py-3 px-4 text-[#C8CCD4]">{doc.category || doc.type}</td>
                              <td className={`py-3 px-4 font-medium ${statusColorClass(doc.status || client.msaStatus)}`}>
                                {doc.status || 'Active'}
                              </td>
                              <td className="py-3 px-4 font-mono tabular-nums text-[#8C93A3]">
                                {doc.uploadedAt}
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveDoc(doc.id, doc.name)}
                                  aria-label={`Remove ${doc.name}`}
                                  className="p-1.5 text-[#9AA0AE] hover:text-[#FDA4AF] hover:bg-white/[0.05] rounded-lg"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {clientProposals.map((pr) => (
                            <tr key={pr.id} className="hover:bg-white/[0.03]">
                              <td className="py-3 px-4 font-medium text-[#F3F0E8]">
                                {pr.title} ({pr.code})
                              </td>
                              <td className="py-3 px-4 text-[#C8CCD4]">{pr.type}</td>
                              <td className={`py-3 px-4 font-medium ${statusColorClass(pr.status)}`}>
                                {pr.status}
                              </td>
                              <td className="py-3 px-4 font-mono tabular-nums text-[#8C93A3]">
                                {pr.proposalDate || '—'}
                              </td>
                              <td className="py-3 px-4 text-right text-[11px] text-[#8C93A3]">
                                Linked
                              </td>
                            </tr>
                          ))}
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 12. ACTIVITY LOGS */}
          {section === 'activity-logs' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#F3F0E8]">Activity Logs</h2>
                  <p className="text-xs text-[#8C93A3] mt-0.5">
                    Complete chronological audit trail for {client.companyName}.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#6B7282] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search account history..."
                    className={`${inputCls} pl-8`}
                  />
                </div>
              </div>

              <div className="bg-[#151922] border border-white/[0.08] rounded-xl divide-y divide-white/[0.06]">
                {combinedLogs.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#8C93A3]">
                    No matching activity entries found.
                  </div>
                ) : (
                  combinedLogs.map((log) => (
                    <div
                      key={log.id}
                      className="px-5 py-3.5 flex flex-wrap items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-[#F3F0E8]">{log.text}</div>
                        <div className="text-[11px] text-[#8C93A3] mt-0.5">
                          {log.source} · by {log.by}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-[#8C93A3] shrink-0">
                        {log.at}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit POC Modal */}
      <DarkModal
        open={pocModalOpen}
        onClose={() => setPocModalOpen(false)}
        title={editingPoc ? 'Edit POC Contact' : 'Add POC Contact'}
        subtitle={client.companyName}
      >
        <form onSubmit={handleSavePoc} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Full Name *</label>
              <input
                required
                value={pocForm.name}
                onChange={(e) => setPocForm({...pocForm, name: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Designation *</label>
              <input
                required
                value={pocForm.title}
                onChange={(e) => setPocForm({...pocForm, title: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Department</label>
              <select
                value={pocForm.department}
                onChange={(e) => setPocForm({...pocForm, department: e.target.value})}
                className={selectCls}
              >
                {POC_DEPARTMENT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select
                value={pocForm.pocPriority}
                onChange={(e) =>
                  setPocForm({
                    ...pocForm,
                    pocPriority: e.target.value as 'Primary' | 'Secondary',
                  })
                }
                className={selectCls}
              >
                <option value="Primary">Primary</option>
                <option value="Secondary">Secondary</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Email *</label>
              <input
                required
                type="email"
                value={pocForm.email}
                onChange={(e) => setPocForm({...pocForm, email: e.target.value})}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Phone</label>
              <input
                type="tel"
                value={pocForm.phone}
                onChange={(e) => setPocForm({...pocForm, phone: e.target.value})}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>LinkedIn Profile URL</label>
              <input
                type="url"
                value={pocForm.linkedInUrl}
                onChange={(e) => setPocForm({...pocForm, linkedInUrl: e.target.value})}
                placeholder="https://linkedin.com/in/..."
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Notes</label>
              <textarea
                rows={2}
                value={pocForm.notes}
                onChange={(e) => setPocForm({...pocForm, notes: e.target.value})}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setPocModalOpen(false)}
              className="px-4 py-2 border border-white/[0.14] rounded-lg text-[#B8BCC6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg"
            >
              {editingPoc ? 'Save Changes' : 'Add POC'}
            </button>
          </div>
        </form>
      </DarkModal>

      {/* Create Job Modal */}
      <DarkModal
        open={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        title="Create Job Opening"
        subtitle={`Client: ${client.companyName}`}
      >
        <form onSubmit={handleCreateJob} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>Job Title *</label>
              <input
                required
                value={jobForm.title}
                onChange={(e) => setJobForm({...jobForm, title: e.target.value})}
                placeholder="e.g., Senior Full-Stack Engineer"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Department</label>
              <input
                value={jobForm.department}
                onChange={(e) => setJobForm({...jobForm, department: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Location</label>
              <input
                value={jobForm.location}
                onChange={(e) => setJobForm({...jobForm, location: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Work Mode</label>
              <select
                value={jobForm.workMode}
                onChange={(e) =>
                  setJobForm({...jobForm, workMode: e.target.value as JobRequirement['workMode']})
                }
                className={selectCls}
              >
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Employment Type</label>
              <select
                value={jobForm.employmentType}
                onChange={(e) =>
                  setJobForm({
                    ...jobForm,
                    employmentType: e.target.value as JobRequirement['employmentType'],
                  })
                }
                className={selectCls}
              >
                <option value="Full-Time">Full-Time</option>
                <option value="Contract (C2C)">Contract (C2C)</option>
                <option value="Contract (W2)">Contract (W2)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Bill Rate / Budget</label>
              <input
                value={jobForm.billRate}
                onChange={(e) => setJobForm({...jobForm, billRate: e.target.value})}
                placeholder={`${client.billingCurrency || 'INR'} 28 LPA`}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Openings</label>
              <input
                type="number"
                min={1}
                value={jobForm.openings}
                onChange={(e) => setJobForm({...jobForm, openings: e.target.value})}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
            <div>
              <label className={labelCls}>Assign Recruiter</label>
              <select
                value={jobForm.assignedRecruiter}
                onChange={(e) => setJobForm({...jobForm, assignedRecruiter: e.target.value})}
                className={selectCls}
              >
                <option value="">Unassigned</option>
                {recruiterOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <select
                value={jobForm.priority}
                onChange={(e) =>
                  setJobForm({...jobForm, priority: e.target.value as JobRequirement['priority']})
                }
                className={selectCls}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Normal">Normal</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Primary Skills (comma-separated)</label>
              <input
                value={jobForm.skills}
                onChange={(e) => setJobForm({...jobForm, skills: e.target.value})}
                placeholder="React, TypeScript, Node.js, PostgreSQL"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Job Description</label>
              <textarea
                rows={3}
                value={jobForm.description}
                onChange={(e) => setJobForm({...jobForm, description: e.target.value})}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setJobModalOpen(false)}
              className="px-4 py-2 border border-white/[0.14] rounded-lg text-[#B8BCC6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg"
            >
              Create Opening
            </button>
          </div>
        </form>
      </DarkModal>

      {/* Log Communication Modal */}
      <DarkModal
        open={commModalOpen}
        onClose={() => setCommModalOpen(false)}
        title="Log Communication"
        subtitle={client.companyName}
      >
        <form onSubmit={handleLogComm} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Channel</label>
              <select
                value={commForm.channel}
                onChange={(e) =>
                  setCommForm({
                    ...commForm,
                    channel: e.target.value as 'Email' | 'Call' | 'Meeting' | 'Note',
                  })
                }
                className={selectCls}
              >
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="Note">Note</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>POC</label>
              <input
                value={commForm.pocName}
                onChange={(e) => setCommForm({...commForm, pocName: e.target.value})}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Subject *</label>
              <input
                required
                value={commForm.subject}
                onChange={(e) => setCommForm({...commForm, subject: e.target.value})}
                placeholder="e.g., Q1 Hiring Kickoff Call"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Date</label>
              <input
                type="date"
                value={commForm.date}
                onChange={(e) => setCommForm({...commForm, date: e.target.value})}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Next Follow-up Date</label>
              <input
                type="date"
                value={commForm.nextFollowUpDate}
                onChange={(e) => setCommForm({...commForm, nextFollowUpDate: e.target.value})}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Summary</label>
              <textarea
                rows={3}
                value={commForm.summary}
                onChange={(e) => setCommForm({...commForm, summary: e.target.value})}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setCommModalOpen(false)}
              className="px-4 py-2 border border-white/[0.14] rounded-lg text-[#B8BCC6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg"
            >
              Save Communication
            </button>
          </div>
        </form>
      </DarkModal>

      {/* Schedule Follow-up Modal */}
      <DarkModal
        open={fuModalOpen}
        onClose={() => setFuModalOpen(false)}
        title="Schedule Follow-up"
        subtitle={client.companyName}
      >
        <form onSubmit={handleCreateFollowUp} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>Title *</label>
              <input
                required
                value={fuForm.title}
                onChange={(e) => setFuForm({...fuForm, title: e.target.value})}
                placeholder="e.g., Check feedback on shortlisted profiles"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Contact Person</label>
              <input
                value={fuForm.person}
                onChange={(e) => setFuForm({...fuForm, person: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Channel</label>
              <select
                value={fuForm.channel}
                onChange={(e) =>
                  setFuForm({
                    ...fuForm,
                    channel: e.target.value as 'Call' | 'Email' | 'Meeting' | 'LinkedIn',
                  })
                }
                className={selectCls}
              >
                <option value="Call">Call</option>
                <option value="Email">Email</option>
                <option value="Meeting">Meeting</option>
                <option value="LinkedIn">LinkedIn</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Next Follow-up Date *</label>
              <input
                required
                type="date"
                value={fuForm.dueDate}
                onChange={(e) => setFuForm({...fuForm, dueDate: e.target.value})}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>Time</label>
              <input
                value={fuForm.dueTime}
                onChange={(e) => setFuForm({...fuForm, dueTime: e.target.value})}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Notes</label>
              <textarea
                rows={2}
                value={fuForm.notes}
                onChange={(e) => setFuForm({...fuForm, notes: e.target.value})}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setFuModalOpen(false)}
              className="px-4 py-2 border border-white/[0.14] rounded-lg text-[#B8BCC6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg"
            >
              Schedule Follow-up
            </button>
          </div>
        </form>
      </DarkModal>

      {/* Add Document Modal */}
      <DarkModal
        open={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title="Add Document / Agreement"
        subtitle={client.companyName}
      >
        <form onSubmit={handleAddDoc} className="space-y-3.5 text-xs">
          <div>
            <label className={labelCls}>Document Name *</label>
            <input
              required
              value={docForm.name}
              onChange={(e) => setDocForm({...docForm, name: e.target.value})}
              placeholder="e.g., Meridian_MSA_2026_Signed.pdf"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Category</label>
              <select
                value={docForm.category}
                onChange={(e) =>
                  setDocForm({
                    ...docForm,
                    category: e.target.value as NonNullable<CrmAttachment['category']>,
                  })
                }
                className={selectCls}
              >
                <option value="MSA">MSA</option>
                <option value="NDA">NDA</option>
                <option value="SOW">SOW</option>
                <option value="Rate Card">Rate Card</option>
                <option value="Agreement">Agreement</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select
                value={docForm.status}
                onChange={(e) =>
                  setDocForm({
                    ...docForm,
                    status: e.target.value as NonNullable<CrmAttachment['status']>,
                  })
                }
                className={selectCls}
              >
                <option value="Signed">Signed</option>
                <option value="Pending">Pending</option>
                <option value="Draft">Draft</option>
                <option value="Not Required">Not Required</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setDocModalOpen(false)}
              className="px-4 py-2 border border-white/[0.14] rounded-lg text-[#B8BCC6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg"
            >
              Save Document
            </button>
          </div>
        </form>
      </DarkModal>
    </div>
  );
}
