import React, {useMemo, useState} from 'react';
import {
  Archive,
  ArrowRightCircle,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Filter,
  Globe,
  Linkedin,
  Mail,
  Pencil,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  ClientAccount,
  ClientContact,
  JobRequirement,
  SalesLead,
} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {
  exportCsv,
  Modal,
  PageHeader,
  StatusText,
  statusTone,
} from '../shared/UIPrimitives';
import {AddRequirementModal} from '../shared/AddRequirementModal';
import {
  AuditLogModal,
  CrmDetailModal,
  CrmToolbar,
  exportPdfPrint,
  MiniKpiRow,
  PaginationBar,
} from './SalesShared';
import {ClientAccountFormView} from './ClientAccountFormView';
import {ClientAccountDetailView} from './ClientAccountDetailView';
import {
  filterSalesClients,
  filterSalesContacts,
  filterSalesInterviews,
  filterSalesJobs,
  filterSalesLeads,
  filterSalesPlacements,
  filterSalesSubmissions,
} from '../../utils/salesAccessControl';

const PAGE_SIZE = 8;

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;

const LEAD_STAGES: SalesLead['stage'][] = [
  'New',
  'Contacted',
  'Qualified',
  'Meeting Scheduled',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
  'Disqualified',
];

const LEAD_STAGE_LABEL: Record<SalesLead['stage'], string> = {
  New: 'New Lead',
  Contacted: 'Contacted',
  Qualified: 'Qualified',
  'Meeting Scheduled': 'Meeting Scheduled',
  'Proposal Sent': 'Proposal Sent',
  Negotiation: 'Negotiation',
  Converted: 'Converted',
  Lost: 'Lost',
  Disqualified: 'Disqualified',
};

const LEAD_SOURCES: SalesLead['source'][] = [
  'LinkedIn',
  'Referral',
  'Inbound Web',
  'Cold Outbound',
  'Conference',
];

const CLIENT_TIERS: ClientAccount['tier'][] = [
  'Enterprise',
  'Mid-Market',
  'Strategic MSP',
];

const MSA_STATUSES: ClientAccount['msaStatus'][] = [
  'Signed',
  'Pending',
  'Not Required',
  'In Review',
  'Draft',
];

const CLIENT_STATUSES: NonNullable<ClientAccount['status']>[] = [
  'Active',
  'Onboarding',
  'Prospect',
  'On Hold',
  'Inactive',
];

const CONTACT_ROLE_TYPES: ClientContact['roleType'][] = [
  'Hiring Manager',
  'HR Manager',
  'Talent Acquisition',
  'Procurement Manager',
];

const REQ_STATUSES: JobRequirement['status'][] = [
  'Open',
  'Pending Approval',
  'On Hold',
  'Closed',
];

const REQ_PRIORITIES: JobRequirement['priority'][] = ['High', 'Medium', 'Normal'];

const WORK_MODES: JobRequirement['workMode'][] = ['Remote', 'Hybrid', 'Onsite'];

const EMPLOYMENT_TYPES: JobRequirement['employmentType'][] = [
  'Contract (C2C)',
  'Contract (W2)',
  'Full-Time',
];

/* =====================================================================
 * 1. LEAD MANAGEMENT
 * ===================================================================== */
export function LeadManagementPage() {
  const {
    leads: allLeads,
    currentUser,
    accessProfile,
    addLead,
    updateLead,
    deleteLead,
    bulkDeleteLeads,
    importLeadsBatch,
    updateLeadStage,
    convertLeadToClient,
    addAuditLog,
    notify,
  } = useAts();
  const leads = useMemo(
    () => filterSalesLeads(allLeads, accessProfile.salesScope),
    [allLeads, accessProfile.salesScope]
  );

  const canDelete = currentUser?.tier !== 'Individual Contributor';

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All');
  const [sortBy, setSortBy] = useState('value_desc');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [auditOpen, setAuditOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const emptyForm = {
    companyName: '',
    industry: 'Cloud SaaS',
    location: 'Austin, TX',
    contactName: '',
    contactTitle: 'VP Engineering',
    email: '',
    phone: '+1 (512) 555-0148',
    source: 'Cold Outbound' as SalesLead['source'],
    priority: 'High' as NonNullable<SalesLead['priority']>,
    stage: 'New' as SalesLead['stage'],
    estimatedValue: '150000',
    nextFollowUp: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    notes: '',
  };

  const [form, setForm] = useState(emptyForm);

  const detailItem = useMemo(
    () => leads.find((l) => l.id === detailId) || null,
    [leads, detailId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads
      .filter((l) => (stageFilter === 'All' ? true : l.stage === stageFilter))
      .filter((l) => {
        if (!q) return true;
        return [
          l.leadCode,
          l.companyName,
          l.industry,
          l.contactName,
          l.email,
          l.source,
          l.owner,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (sortBy === 'value_desc') return b.estimatedValue - a.estimatedValue;
        if (sortBy === 'value_asc') return a.estimatedValue - b.estimatedValue;
        if (sortBy === 'company') return a.companyName.localeCompare(b.companyName);
        return (a.nextFollowUp || '').localeCompare(b.nextFollowUp || '');
      });
  }, [leads, search, stageFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (lead: SalesLead) => {
    setEditingId(lead.id);
    setForm({
      companyName: lead.companyName,
      industry: lead.industry,
      location: lead.location || '',
      contactName: lead.contactName,
      contactTitle: lead.contactTitle,
      email: lead.email,
      phone: lead.phone,
      source: lead.source,
      priority: lead.priority || 'Medium',
      stage: lead.stage,
      estimatedValue: String(lead.estimatedValue || 0),
      nextFollowUp: lead.nextFollowUp || '',
      notes: lead.notes || '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const estVal = Number(form.estimatedValue) || 0;
    if (editingId) {
      updateLead(editingId, {
        companyName: form.companyName.trim(),
        industry: form.industry.trim() || 'Technology',
        location: form.location.trim(),
        contactName: form.contactName.trim(),
        contactTitle: form.contactTitle.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        source: form.source,
        priority: form.priority,
        stage: form.stage,
        estimatedValue: estVal,
        nextFollowUp: form.nextFollowUp,
        notes: form.notes.trim(),
      });
    } else {
      addLead({
        id: `ld-${Date.now()}`,
        leadCode: `LD-${Math.floor(1000 + Math.random() * 9000)}`,
        companyName: form.companyName.trim(),
        industry: form.industry.trim() || 'Technology',
        location: form.location.trim(),
        contactName: form.contactName.trim(),
        contactTitle: form.contactTitle.trim() || 'Hiring Lead',
        email: form.email.trim(),
        phone: form.phone.trim(),
        source: form.source,
        priority: form.priority,
        stage: form.stage,
        estimatedValue: estVal,
        owner: currentUser?.name || 'Sales Executive',
        nextFollowUp: form.nextFollowUp,
        notes: form.notes.trim() || 'Added via Lead Management.',
        activityHistory: [
          {
            id: `act-${Date.now()}`,
            text: 'Lead record created',
            by: currentUser?.name || 'Sales Executive',
            at: new Date().toLocaleDateString(),
          },
        ],
        attachments: [],
      });
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const handleExportExcel = () => {
    exportCsv(
      'sales_leads.csv',
      filtered.map((l) => ({
        LeadCode: l.leadCode || l.id,
        Company: l.companyName,
        Industry: l.industry,
        Contact: l.contactName,
        Title: l.contactTitle,
        Email: l.email,
        Phone: l.phone,
        Source: l.source,
        Stage: l.stage,
        EstimatedValue: l.estimatedValue,
        Owner: l.owner,
        NextFollowUp: l.nextFollowUp,
      }))
    );
    addAuditLog('Lead Management', 'Exported', `${filtered.length} leads exported to CSV`);
  };

  const handleExportPdf = () => {
    exportPdfPrint(
      'Sales CRM — Lead Management',
      ['Company', 'Contact', 'Source', 'Stage', 'Est. Value', 'Owner'],
      filtered.map((l) => [
        l.companyName,
        `${l.contactName} (${l.email})`,
        l.source,
        l.stage,
        moneyFmt(l.estimatedValue),
        l.owner,
      ])
    );
    addAuditLog('Lead Management', 'Exported', `${filtered.length} leads exported to PDF`);
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        notify('CSV file must include a header row and at least one lead.', 'warning');
        return;
      }
      const imported: SalesLead[] = lines.slice(1).map((line, idx) => {
        const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        return {
          id: `ld-imp-${Date.now()}-${idx}`,
          leadCode: `LD-IMP-${idx + 1}`,
          companyName: cols[0] || `Imported Co ${idx + 1}`,
          industry: cols[1] || 'Technology',
          contactName: cols[2] || 'Primary Contact',
          contactTitle: cols[3] || 'Hiring Manager',
          email: cols[4] || `lead${idx + 1}@company.com`,
          phone: cols[5] || '+1 (555) 010-1000',
          source: 'Inbound Web',
          priority: 'Medium',
          stage: 'New',
          estimatedValue: Number(cols[6]) || 100000,
          owner: currentUser?.name || 'Sales Executive',
          nextFollowUp: new Date().toISOString().slice(0, 10),
          notes: `Imported from ${file.name}`,
          activityHistory: [],
          attachments: [],
        };
      });
      importLeadsBatch(imported);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleToggleAll = (checked: boolean) => {
    setSelectedIds(checked ? pageItems.map((l) => l.id) : []);
  };

  const handleBulkDelete = () => {
    if (!selectedIds.length) return;
    if (!canDelete) {
      notify('Only Management or Executive Leadership can bulk delete leads.', 'warning');
      return;
    }
    bulkDeleteLeads(selectedIds);
    setSelectedIds([]);
  };

  const totalPipelineVal = leads.reduce((s, l) => s + (l.estimatedValue || 0), 0);
  const qualifiedCount = leads.filter(
    (l) => l.stage === 'Qualified' || l.stage === 'Proposal Sent'
  ).length;
  const convertedCount = leads.filter((l) => l.stage === 'Converted').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Lead Management</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Auto-assigns reps on creation, creates follow-ups when Qualified, and converts to Client when Converted.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shadow-xs shrink-0"
        >
          <Plus className="w-4 h-4" /> Add New Lead
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[760px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3.5 px-5">Company &amp; Industry</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Sales Rep &amp; Source</th>
                <th className="py-3.5 px-4">Est. Value</th>
                <th className="py-3.5 px-5">Lead Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500">
                    No matching leads found.
                  </td>
                </tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-5">
                      <button
                        type="button"
                        onClick={() => setDetailId(l.id)}
                        className="font-bold text-slate-900 hover:text-emerald-700 text-left"
                      >
                        {l.companyName}
                      </button>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {l.industry}
                        {l.location ? ` · ${l.location}` : ''}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900">{l.contactName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {l.email}
                        {l.phone ? ` · ${l.phone}` : ''}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-medium text-slate-800">{l.owner}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{l.source}</div>
                    </td>
                    <td className="py-4 px-4 font-bold tabular-nums text-emerald-700">
                      {moneyFmt(l.estimatedValue)}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Lead status for ${l.companyName}`}
                          value={l.stage}
                          onChange={(e) => {
                            const nextStage = e.target.value as SalesLead['stage'];
                            if (nextStage === 'Converted' && l.stage !== 'Converted') {
                              convertLeadToClient(l.id);
                            } else {
                              updateLeadStage(l.id, nextStage);
                            }
                          }}
                          className="min-w-[148px] px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                        >
                          {LEAD_STAGES.map((st) => (
                            <option key={st} value={st}>
                              {LEAD_STAGE_LABEL[st]}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Sales Lead' : 'Add Sales Lead'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Company Name *</label>
              <input
                required
                value={form.companyName}
                onChange={(e) => setForm({...form, companyName: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="Northstar Cloud Corp"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Industry</label>
              <input
                value={form.industry}
                onChange={(e) => setForm({...form, industry: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="FinTech / Cloud SaaS"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Contact Name *</label>
              <input
                required
                value={form.contactName}
                onChange={(e) => setForm({...form, contactName: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="Sarah Jenkins"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Contact Title</label>
              <input
                value={form.contactTitle}
                onChange={(e) => setForm({...form, contactTitle: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="VP Engineering"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Email *</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({...form, email: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                placeholder="sarah@northstar.io"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({...form, phone: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Lead Source</label>
              <select
                value={form.source}
                onChange={(e) =>
                  setForm({...form, source: e.target.value as SalesLead['source']})
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Stage</label>
              <select
                value={form.stage}
                onChange={(e) =>
                  setForm({...form, stage: e.target.value as SalesLead['stage']})
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {LEAD_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Estimated Value (USD)</label>
              <input
                type="number"
                value={form.estimatedValue}
                onChange={(e) => setForm({...form, estimatedValue: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Next Follow-Up</label>
              <input
                type="date"
                value={form.nextFollowUp}
                onChange={(e) => setForm({...form, nextFollowUp: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Location</label>
              <input
                value={form.location}
                onChange={(e) => setForm({...form, location: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="Austin, TX"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Priority</label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({
                    ...form,
                    priority: e.target.value as NonNullable<SalesLead['priority']>,
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-slate-600 mb-1 font-medium">Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({...form, notes: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              placeholder="Outreach summary, pain points, upcoming roles..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              {editingId ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      <CrmDetailModal
        open={Boolean(detailItem)}
        onClose={() => setDetailId(null)}
        title={detailItem?.companyName || 'Lead Details'}
        subtitle={
          detailItem
            ? `${detailItem.leadCode || detailItem.id} · ${detailItem.industry} · ${detailItem.stage}`
            : undefined
        }
        fields={
          detailItem
            ? [
                {label: 'Contact Name', value: detailItem.contactName},
                {label: 'Title', value: detailItem.contactTitle},
                {label: 'Email', value: detailItem.email},
                {label: 'Phone', value: detailItem.phone},
                {label: 'Source', value: detailItem.source},
                {label: 'Priority', value: detailItem.priority || 'Medium'},
                {label: 'Estimated Value', value: moneyFmt(detailItem.estimatedValue)},
                {label: 'Owner', value: detailItem.owner},
                {label: 'Next Follow-Up', value: detailItem.nextFollowUp},
                {label: 'Location', value: detailItem.location},
              ]
            : []
        }
        notes={detailItem?.notes}
        onSaveNote={(text) => {
          if (!detailItem) return;
          updateLead(detailItem.id, {
            notes: text,
            activityHistory: [
              {
                id: `act-${Date.now()}`,
                text: `Note updated: ${text}`,
                by: currentUser?.name || 'Sales Executive',
                at: new Date().toLocaleString(),
              },
              ...(detailItem.activityHistory || []),
            ],
          });
        }}
        activities={detailItem?.activityHistory || []}
        attachments={detailItem?.attachments || []}
        onAddAttachment={(name) => {
          if (!detailItem) return;
          updateLead(detailItem.id, {
            attachments: [
              {
                id: `att-${Date.now()}`,
                name,
                type: name.split('.').pop()?.toUpperCase() || 'FILE',
                uploadedAt: new Date().toISOString().slice(0, 10),
              },
              ...(detailItem.attachments || []),
            ],
          });
        }}
      />

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * 2. CLIENT MANAGEMENT
 * ===================================================================== */
export function ClientManagementPage() {
  const {
    clients: allClients,
    requirements: allRequirements,
    contacts: allContacts,
    managedUsers,
    currentUser,
    accessProfile,
    deleteClient,
    addAuditLog,
  } = useAts();
  const clients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const requirements = useMemo(
    () => filterSalesJobs(allRequirements, clients, accessProfile.salesScope),
    [allRequirements, clients, accessProfile.salesScope]
  );
  const contacts = useMemo(
    () => filterSalesContacts(allContacts, clients, accessProfile.salesScope),
    [allContacts, clients, accessProfile.salesScope]
  );

  const canDelete = currentUser?.tier !== 'Individual Contributor';

  const [mode, setMode] = useState<'list' | 'create' | 'edit' | 'detail'>('list');
  const [activeClientId, setActiveClientId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [tierFilter, setTierFilter] = useState('All');
  const [sortBy, setSortBy] = useState('recent');
  const [page, setPage] = useState(1);
  const [auditOpen, setAuditOpen] = useState(false);

  const activeClient = useMemo(
    () => clients.find((c) => c.id === activeClientId) || null,
    [clients, activeClientId]
  );

  const openJobsByClient = useMemo(() => {
    const map = new Map<string, number>();
    requirements.forEach((r) => {
      if (r.status !== 'Closed') {
        const key = r.client.toLowerCase();
        map.set(key, (map.get(key) || 0) + 1);
      }
    });
    return map;
  }, [requirements]);

  const pocCountByClient = useMemo(() => {
    const map = new Map<string, number>();
    contacts.forEach((c) => {
      const key = c.company.toLowerCase();
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [contacts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => (tierFilter === 'All' ? true : c.tier === tierFilter))
      .filter((c) => (statusFilter === 'All' ? true : (c.status || 'Active') === statusFilter))
      .filter((c) => {
        if (!q) return true;
        return [
          c.clientCode,
          c.companyName,
          c.industry,
          c.clientType,
          c.primaryContact,
          c.email,
          c.city,
          c.state,
          c.country,
          c.msaStatus,
          c.owner,
          c.assignedSalesManager,
          c.assignedSalesTeamLead,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (sortBy === 'rev_desc') return (b.totalRevenueYtd || 0) - (a.totalRevenueYtd || 0);
        if (sortBy === 'reqs_desc') {
          const ar = openJobsByClient.get(a.companyName.toLowerCase()) ?? a.activeReqs ?? 0;
          const br = openJobsByClient.get(b.companyName.toLowerCase()) ?? b.activeReqs ?? 0;
          return br - ar;
        }
        if (sortBy === 'company') return a.companyName.localeCompare(b.companyName);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [clients, search, tierFilter, statusFilter, sortBy, openJobsByClient]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // --- Full Add / Edit Client Account Form ---
  if (mode === 'create' || (mode === 'edit' && activeClient)) {
    return (
      <ClientAccountFormView
        editingClient={mode === 'edit' ? activeClient : null}
        onCancel={() => {
          if (mode === 'edit' && activeClient) {
            setMode('detail');
          } else {
            setMode('list');
          }
        }}
        onSaved={(savedId) => {
          setActiveClientId(savedId);
          setMode('detail');
        }}
      />
    );
  }

  // --- Full 12-Section Client Account Management Workspace ---
  if (mode === 'detail' && activeClient) {
    return (
      <ClientAccountDetailView
        client={activeClient}
        onBack={() => {
          setMode('list');
          setActiveClientId(null);
        }}
        onEdit={() => setMode('edit')}
      />
    );
  }

  const totalRevenue = clients.reduce((s, c) => s + (c.totalRevenueYtd || 0), 0);
  const signedMsas = clients.filter((c) => c.msaStatus === 'Signed').length;
  const activeClients = clients.filter((c) => (c.status || 'Active') !== 'Inactive').length;
  const totalOpenJobs = clients.reduce(
    (s, c) => s + (openJobsByClient.get(c.companyName.toLowerCase()) ?? c.activeReqs ?? 0),
    0
  );

  const toneForStatus = (st?: string) => {
    const s = (st || '').toLowerCase();
    if (['active', 'signed'].includes(s)) return 'text-[#6EE7B7]';
    if (['pending', 'onboarding', 'in review', 'prospect', 'on hold'].includes(s)) {
      return 'text-[#FCD34D]';
    }
    if (['inactive'].includes(s)) return 'text-[#FDA4AF]';
    return 'text-[#D4B475]';
  };

  return (
    <div className="bg-[#0E1117] text-[#F3F0E8] rounded-2xl border border-[#D4B475]/20 overflow-hidden">
      {/* Header */}
      <div className="px-6 sm:px-8 py-6 border-b border-white/[0.08] bg-[#131720] flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-mono text-[#D4B475] mb-1.5 tabular-nums">
            {clients.length} client accounts · {activeClients} active · {moneyFmt(totalRevenue)} revenue YTD
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F3F0E8]">
            Client Management
          </h1>
          <p className="text-xs sm:text-[13px] text-[#9AA0AE] mt-1">
            Company profiles, multiple POCs, account ownership, job openings, recruiter assignments, placements, documents, and audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setAuditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#D5D8DF] border border-white/[0.14] rounded-lg hover:bg-white/[0.06] transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4B475]" /> Audit Logs
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveClientId(null);
              setMode('create');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Add Client Account
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {/* Compact Midnight KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {label: 'Total Clients', value: clients.length, accent: 'text-[#F3F0E8]'},
            {label: 'Active Accounts', value: activeClients, accent: 'text-[#6EE7B7]'},
            {label: 'Signed MSAs', value: signedMsas, accent: 'text-[#D4B475]'},
            {label: 'Open Job Openings', value: totalOpenJobs, accent: 'text-[#F3F0E8]'},
          ].map((k) => (
            <div
              key={k.label}
              className="bg-[#151922] border border-white/[0.08] rounded-xl px-5 py-4"
            >
              <div className="text-[11px] font-medium text-[#8C93A3]">{k.label}</div>
              <div className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${k.accent}`}>
                {k.value}
              </div>
            </div>
          ))}
        </div>

        {/* Search, Filter & Export Toolbar */}
        <div className="bg-[#151922] border border-white/[0.08] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#6B7282] absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, company, industry, POC, manager..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#10141C] border border-white/[0.10] rounded-lg text-[#F3F0E8] placeholder:text-[#6B7282] focus:outline-none focus:border-[#D4B475]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="px-3 py-2 text-xs bg-[#10141C] border border-white/[0.10] rounded-lg text-[#F3F0E8] focus:outline-none focus:border-[#D4B475]"
            >
              <option value="All">All Statuses</option>
              {CLIENT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={tierFilter}
              onChange={(e) => {
                setTierFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by tier"
              className="px-3 py-2 text-xs bg-[#10141C] border border-white/[0.10] rounded-lg text-[#F3F0E8] focus:outline-none focus:border-[#D4B475]"
            >
              <option value="All">All Tiers</option>
              {CLIENT_TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort clients"
              className="px-3 py-2 text-xs bg-[#10141C] border border-white/[0.10] rounded-lg text-[#F3F0E8] focus:outline-none focus:border-[#D4B475]"
            >
              <option value="recent">Newest First</option>
              <option value="rev_desc">Revenue (High–Low)</option>
              <option value="reqs_desc">Open Jobs</option>
              <option value="company">Company (A–Z)</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                exportCsv(
                  'client_accounts.csv',
                  filtered.map((c) => ({
                    AccountID: c.clientCode || c.id,
                    Company: c.companyName,
                    Industry: c.industry,
                    ClientType: c.clientType || c.tier,
                    Status: c.status || 'Active',
                    Priority: c.accountPriority || 'High',
                    PrimaryContact: c.primaryContact,
                    Email: c.email,
                    SalesManager: c.assignedSalesManager || c.owner,
                    Currency: c.billingCurrency || 'USD',
                    PaymentTerms: c.paymentTerms,
                    MSAStatus: c.msaStatus,
                    RevenueYTD: c.totalRevenueYtd,
                  }))
                );
                addAuditLog(
                  'Client Management',
                  'Exported',
                  `${filtered.length} clients exported to CSV`
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D5D8DF] border border-white/[0.12] rounded-lg hover:bg-white/[0.05] whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#D4B475]" /> CSV
            </button>
            <button
              type="button"
              onClick={() => {
                exportPdfPrint(
                  'Client Management — Account Directory',
                  ['Account ID', 'Client', 'Type', 'Primary POC', 'Sales Manager', 'MSA', 'Terms'],
                  filtered.map((c) => [
                    c.clientCode || c.id,
                    c.companyName,
                    c.clientType || c.tier,
                    c.primaryContact,
                    c.assignedSalesManager || c.owner,
                    c.msaStatus,
                    `${c.billingCurrency || 'USD'} / ${c.paymentTerms}`,
                  ])
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D5D8DF] border border-white/[0.12] rounded-lg hover:bg-white/[0.05] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-[#D4B475]" /> PDF
            </button>
          </div>
        </div>

        {/* High-Density Client Directory Table */}
        <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                <tr>
                  <th className="py-3 px-5 font-medium">Client Account</th>
                  <th className="py-3 px-4 font-medium">POCs & Ownership</th>
                  <th className="py-3 px-4 font-medium">Commercial & MSA</th>
                  <th className="py-3 px-4 font-medium">Status & Priority</th>
                  <th className="py-3 px-4 font-medium text-right">Jobs</th>
                  <th className="py-3 px-4 font-medium text-right">Revenue YTD</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#8C93A3]">
                      No client accounts match your current filters.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((cl) => {
                    const jobCount =
                      openJobsByClient.get(cl.companyName.toLowerCase()) ?? cl.activeReqs ?? 0;
                    const pocCount = pocCountByClient.get(cl.companyName.toLowerCase()) || 0;
                    return (
                      <tr key={cl.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-5">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveClientId(cl.id);
                              setMode('detail');
                            }}
                            className="font-semibold text-[#F3F0E8] hover:text-[#D4B475] text-left transition-colors"
                          >
                            {cl.companyName}
                          </button>
                          <div className="text-[11px] text-[#8C93A3] mt-0.5">
                            <span className="font-mono text-[#D4B475] tabular-nums">
                              {cl.clientCode || cl.id}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{cl.industry}</span>
                            {cl.clientType ? ` · ${cl.clientType}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-[#F3F0E8]">
                            {cl.primaryContact}
                            {pocCount > 1 && (
                              <span className="text-[11px] text-[#8C93A3]"> +{pocCount - 1} more</span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#8C93A3] mt-0.5">
                            {cl.assignedSalesManager || cl.owner}
                            {cl.assignedSalesTeamLead ? ` / ${cl.assignedSalesTeamLead}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className={`font-medium ${toneForStatus(cl.msaStatus)}`}>
                            MSA {cl.msaStatus}
                          </div>
                          <div className="text-[11px] font-mono text-[#8C93A3] mt-0.5">
                            {cl.billingCurrency || 'USD'} · {cl.paymentTerms}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className={`font-medium ${toneForStatus(cl.status || 'Active')}`}>
                            {cl.status || 'Active'}
                          </div>
                          <div className="text-[11px] text-[#8C93A3] mt-0.5">
                            {cl.accountPriority || 'High'} priority
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#F3F0E8]">
                          {jobCount}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#D4B475]">
                          {moneyFmt(cl.totalRevenueYtd)}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveClientId(cl.id);
                                setMode('detail');
                              }}
                              aria-label={`Open ${cl.companyName} dashboard`}
                              className="p-1.5 text-[#9AA0AE] hover:text-[#D4B475] hover:bg-white/[0.06] rounded-lg transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveClientId(cl.id);
                                setMode('edit');
                              }}
                              aria-label={`Edit ${cl.companyName}`}
                              className="p-1.5 text-[#9AA0AE] hover:text-[#F3F0E8] hover:bg-white/[0.06] rounded-lg transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteClient(cl.id)}
                                aria-label={`Delete ${cl.companyName}`}
                                className="p-1.5 text-[#9AA0AE] hover:text-[#FDA4AF] hover:bg-white/[0.06] rounded-lg transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-white/[0.08] px-4 py-3 flex items-center justify-between text-xs text-[#8C93A3]">
            <span className="tabular-nums">
              Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} accounts
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-white/[0.12] text-[#D5D8DF] disabled:opacity-40 hover:bg-white/[0.05]"
              >
                Prev
              </button>
              <span className="font-mono tabular-nums text-[#F3F0E8]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-white/[0.12] text-[#D5D8DF] disabled:opacity-40 hover:bg-white/[0.05]"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * 3. CONTACT MANAGEMENT
 * ===================================================================== */
export function ContactManagementPage() {
  const {
    contacts: allContacts,
    clients: allClients,
    managedUsers,
    currentUser,
    accessProfile,
    addContact,
    updateContact,
    addAuditLog,
  } = useAts();
  const clients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const contacts = useMemo(
    () => filterSalesContacts(allContacts, clients, accessProfile.salesScope),
    [allContacts, clients, accessProfile.salesScope]
  );

  const [recordTab, setRecordTab] = useState<'all' | 'companies' | 'pocs' | 'archived'>('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('recent');
  const [page, setPage] = useState(1);
  const [auditOpen, setAuditOpen] = useState(false);
  const [viewingClientId, setViewingClientId] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<boolean>(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const clientById = useMemo(() => {
    const map = new Map<string, ClientAccount>();
    clients.forEach((c) => map.set(c.id, c));
    return map;
  }, [clients]);

  const clientByName = useMemo(() => {
    const map = new Map<string, ClientAccount>();
    clients.forEach((c) => map.set(c.companyName.toLowerCase(), c));
    return map;
  }, [clients]);

  const resolveLinkedClient = (c: ClientContact): ClientAccount | null => {
    if (c.clientId && clientById.has(c.clientId)) return clientById.get(c.clientId)!;
    if (c.clientCode) {
      const found = clients.find((cl) => cl.clientCode === c.clientCode);
      if (found) return found;
    }
    return clientByName.get(c.company.toLowerCase()) || null;
  };

  // Derive normalized company fields (falling back to linked ClientAccount for pre-existing records)
  const enrichedContacts = useMemo(
    () =>
      contacts.map((c) => {
        const linked = resolveLinkedClient(c);
        const companyName = c.company || linked?.companyName || c.name;
        const rawPersonName = (
          c.name || [c.firstName, c.lastName].filter(Boolean).join(' ')
        ).trim();
        const sameAsCompany =
          rawPersonName.toLowerCase() === companyName.trim().toLowerCase();
        const contactName = c.isCompanyRecord
          ? (linked?.primaryContact || '').trim() ||
            (!sameAsCompany ? rawPersonName : '') ||
            '—'
          : rawPersonName || (linked?.primaryContact || '').trim() || '—';
        return {
          contact: c,
          linkedClient: linked,
          clientCode: c.clientCode || linked?.clientCode || c.contactCode || '—',
          companyName,
          contactName,
          industry: c.industry || linked?.industry || 'IT & Software',
          clientType: c.clientType || linked?.clientType || linked?.tier || 'Direct Client',
          companyEmail: c.companyEmail || linked?.email || c.email || '',
          companyPhone: c.companyPhone || linked?.companyPhone || c.phone || '',
          website: c.website || linked?.website || '',
          linkedIn: c.companyLinkedIn || linked?.companyLinkedIn || c.linkedInUrl || '',
          displayStatus: c.archived
            ? 'Archived'
            : c.status || linked?.status || 'Active',
        };
      }),
    [contacts, clients]
  );

  const companyCount = enrichedContacts.filter(
    (e) => e.contact.isCompanyRecord && !e.contact.archived
  ).length;
  const pocCount = enrichedContacts.filter(
    (e) => !e.contact.isCompanyRecord && !e.contact.archived
  ).length;
  const archivedCount = enrichedContacts.filter((e) => e.contact.archived || e.displayStatus === 'Archived').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedContacts
      .filter((e) => {
        if (recordTab === 'companies') return Boolean(e.contact.isCompanyRecord) && !e.contact.archived;
        if (recordTab === 'pocs') return !e.contact.isCompanyRecord && !e.contact.archived;
        if (recordTab === 'archived') return Boolean(e.contact.archived || e.displayStatus === 'Archived');
        return true;
      })
      .filter((e) => (statusFilter === 'All' ? true : e.displayStatus === statusFilter))
      .filter((e) => {
        if (!q) return true;
        return [
          e.clientCode,
          e.companyName,
          e.contactName,
          e.contact.name,
          e.industry,
          e.clientType,
          e.companyEmail,
          e.companyPhone,
          e.displayStatus,
          e.contact.owner,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.contactName.localeCompare(b.contactName);
        if (sortBy === 'company') return a.companyName.localeCompare(b.companyName);
        if (sortBy === 'status') return a.displayStatus.localeCompare(b.displayStatus);
        return (b.contact.lastContacted || '').localeCompare(a.contact.lastContacted || '');
      });
  }, [enrichedContacts, recordTab, statusFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeClientForView = useMemo(
    () => (viewingClientId ? clients.find((c) => c.id === viewingClientId) || null : null),
    [clients, viewingClientId]
  );

  // Full edit/add contact form state
  const emptyForm = {
    name: '',
    title: 'Hiring Manager',
    company: clients[0]?.companyName || '',
    industry: 'IT & Software',
    clientType: 'Direct Client',
    email: '',
    companyEmail: '',
    phone: '',
    companyPhone: '',
    website: '',
    companyLinkedIn: '',
    roleType: 'Hiring Manager' as ClientContact['roleType'],
    status: 'Active' as NonNullable<ClientContact['status']>,
    decisionMaker: false,
    notes: '',
  };
  const [form, setForm] = useState(emptyForm);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (item: (typeof enrichedContacts)[number]) => {
    const c = item.contact;
    setEditingId(c.id);
    setForm({
      name: c.name,
      title: c.title,
      company: item.companyName,
      industry: item.industry,
      clientType: item.clientType,
      email: c.email,
      companyEmail: item.companyEmail,
      phone: c.phone,
      companyPhone: item.companyPhone,
      website: item.website,
      companyLinkedIn: item.linkedIn,
      roleType: c.roleType,
      status: (c.status || 'Active') as NonNullable<ClientContact['status']>,
      decisionMaker: Boolean(c.decisionMaker),
      notes: c.notes || '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const linked = clientByName.get(form.company.trim().toLowerCase());
    if (editingId) {
      updateContact(editingId, {
        name: form.name.trim(),
        title: form.title.trim(),
        company: form.company.trim(),
        industry: form.industry.trim(),
        clientType: form.clientType.trim(),
        email: form.email.trim() || form.companyEmail.trim(),
        companyEmail: form.companyEmail.trim(),
        phone: form.phone.trim() || form.companyPhone.trim(),
        companyPhone: form.companyPhone.trim(),
        website: form.website.trim(),
        companyLinkedIn: form.companyLinkedIn.trim(),
        linkedInUrl: form.companyLinkedIn.trim(),
        roleType: form.roleType,
        status: form.status,
        archived: form.status === 'Archived',
        decisionMaker: form.decisionMaker,
        notes: form.notes.trim(),
      });
    } else {
      addContact({
        id: `ct-${Date.now()}`,
        contactCode: `CT-${Math.floor(1000 + Math.random() * 9000)}`,
        clientId: linked?.id,
        clientCode: linked?.clientCode,
        isCompanyRecord: false,
        name: form.name.trim(),
        title: form.title.trim() || 'Hiring Manager',
        company: form.company.trim() || 'Client Account',
        industry: form.industry.trim(),
        clientType: form.clientType.trim(),
        email: form.email.trim() || form.companyEmail.trim(),
        companyEmail: form.companyEmail.trim(),
        phone: form.phone.trim() || form.companyPhone.trim(),
        companyPhone: form.companyPhone.trim(),
        website: form.website.trim(),
        companyLinkedIn: form.companyLinkedIn.trim(),
        linkedInUrl: form.companyLinkedIn.trim(),
        roleType: form.roleType,
        status: form.status,
        decisionMaker: form.decisionMaker,
        lastContacted: new Date().toISOString().slice(0, 10),
        owner: currentUser?.name || 'Sales Executive',
        notes: form.notes.trim(),
        communicationHistory: [],
        meetingHistory: [],
      });
    }
    setFormOpen(false);
    setEditingId(null);
  };

  // Show full Client Profile when "View Company Profile" is clicked
  if (activeClientForView && editingClient) {
    return (
      <ClientAccountFormView
        editingClient={activeClientForView}
        onCancel={() => setEditingClient(false)}
        onSaved={() => setEditingClient(false)}
      />
    );
  }

  if (activeClientForView) {
    return (
      <ClientAccountDetailView
        client={activeClientForView}
        onBack={() => {
          setViewingClientId(null);
          setEditingClient(false);
        }}
        onEdit={() => setEditingClient(true)}
      />
    );
  }

  const toneForStatus = (st?: string) => {
    const s = (st || '').toLowerCase();
    if (s === 'active') return 'text-[#6EE7B7]';
    if (['onboarding', 'prospect', 'on hold'].includes(s)) return 'text-[#FCD34D]';
    if (s === 'inactive') return 'text-[#FDA4AF]';
    if (s === 'archived') return 'text-[#9AA0AE]';
    return 'text-[#D4B475]';
  };

  const fieldDarkCls =
    'w-full px-3 py-2 text-xs bg-[#10141C] border border-white/[0.12] rounded-lg text-[#F3F0E8] placeholder:text-[#6B7282] focus:outline-none focus:border-[#D4B475]';

  return (
    <div className="bg-[#0E1117] text-[#F3F0E8] rounded-2xl border border-[#D4B475]/20 overflow-hidden">
      {/* Midnight Charcoal Header */}
      <div className="px-6 sm:px-8 py-6 border-b border-white/[0.08] bg-[#131720] flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-mono text-[#D4B475] mb-1.5 tabular-nums">
            {companyCount} synced companies · {pocCount} individual POCs · {archivedCount} archived
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F3F0E8]">
            Contact Management
          </h1>
          <p className="text-xs sm:text-[13px] text-[#9AA0AE] mt-1">
            Automatically synchronized from Client Management using unique Client IDs, domain deduplication, live status sync, and archive preservation.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setAuditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#D5D8DF] border border-white/[0.14] rounded-lg hover:bg-white/[0.06] whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4B475]" /> Audit Logs
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Add Contact
          </button>
        </div>
      </div>

      <div className="p-6 sm:p-8 space-y-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {label: 'Total Records', value: enrichedContacts.length, accent: 'text-[#F3F0E8]'},
            {label: 'Synced Companies', value: companyCount, accent: 'text-[#D4B475]'},
            {label: 'Individual POCs', value: pocCount, accent: 'text-[#6EE7B7]'},
            {label: 'Archived History', value: archivedCount, accent: 'text-[#9AA0AE]'},
          ].map((k) => (
            <div
              key={k.label}
              className="bg-[#151922] border border-white/[0.08] rounded-xl px-5 py-4"
            >
              <div className="text-[11px] font-medium text-[#8C93A3]">{k.label}</div>
              <div className={`text-2xl font-semibold font-mono tabular-nums mt-1 ${k.accent}`}>
                {k.value}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs & Toolbar */}
        <div className="bg-[#151922] border border-white/[0.08] rounded-xl p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#10141C] border border-white/[0.08] rounded-lg overflow-x-auto">
              {(
                [
                  {id: 'all', label: `All Records (${enrichedContacts.length})`},
                  {id: 'companies', label: `Companies (${companyCount})`},
                  {id: 'pocs', label: `POCs (${pocCount})`},
                  {id: 'archived', label: `Archived (${archivedCount})`},
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setRecordTab(t.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    recordTab === t.id
                      ? 'bg-[#D4B475] text-[#0E1117] font-semibold'
                      : 'text-[#9AA0AE] hover:text-[#F3F0E8]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  exportCsv(
                    'contact_management.csv',
                    filtered.map((e) => ({
                      ClientID: e.clientCode,
                      CompanyName: e.companyName,
                      ContactName: e.contactName,
                      Industry: e.industry,
                      ClientType: e.clientType,
                      Status: e.displayStatus,
                      CompanyEmail: e.companyEmail,
                      CompanyPhone: e.companyPhone,
                      Website: e.website,
                      LinkedInURL: e.linkedIn,
                    }))
                  );
                  addAuditLog('Contact Management', 'Exported', `${filtered.length} contacts exported`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D5D8DF] border border-white/[0.12] rounded-lg hover:bg-white/[0.05] whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#D4B475]" /> CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPdfPrint(
                    'Contact Management — Synced Directory',
                    ['Client ID', 'Name', 'Company Name', 'Industry', 'Client Type', 'Status', 'Email', 'Phone'],
                    filtered.map((e) => [
                      e.clientCode,
                      e.contactName,
                      e.companyName,
                      e.industry,
                      e.clientType,
                      e.displayStatus,
                      e.companyEmail,
                      e.companyPhone,
                    ])
                  );
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#D5D8DF] border border-white/[0.12] rounded-lg hover:bg-white/[0.05] whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 text-[#D4B475]" /> PDF
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#6B7282] absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, company, Client ID, industry, email..."
                className={`${fieldDarkCls} pl-9`}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="px-3 py-2 text-xs bg-[#10141C] border border-white/[0.12] rounded-lg text-[#F3F0E8] focus:outline-none focus:border-[#D4B475]"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Onboarding">Onboarding</option>
              <option value="Prospect">Prospect</option>
              <option value="On Hold">On Hold</option>
              <option value="Inactive">Inactive</option>
              <option value="Archived">Archived</option>
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort contacts"
              className="px-3 py-2 text-xs bg-[#10141C] border border-white/[0.12] rounded-lg text-[#F3F0E8] focus:outline-none focus:border-[#D4B475]"
            >
              <option value="recent">Recently Updated</option>
              <option value="name">Contact Name (A–Z)</option>
              <option value="company">Company Name (A–Z)</option>
              <option value="status">Status</option>
            </select>
          </div>
        </div>

        {/* Directory Table */}
        <div className="bg-[#151922] border border-white/[0.08] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#11151E] border-b border-white/[0.08] text-[#9AA0AE]">
                <tr>
                  <th className="py-3 px-5 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Company Name</th>
                  <th className="py-3 px-4 font-medium">Industry</th>
                  <th className="py-3 px-4 font-medium">Client Type</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Email & Phone</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#8C93A3]">
                      No contact records match your current filters.
                    </td>
                  </tr>
                ) : (
                  pageItems.map((item) => {
                    const c = item.contact;
                    const safeWebsite = item.website
                      ? item.website.startsWith('http')
                        ? item.website
                        : `https://${item.website}`
                      : '';
                    const safeLinkedIn = item.linkedIn
                      ? item.linkedIn.startsWith('http')
                        ? item.linkedIn
                        : `https://${item.linkedIn}`
                      : '';

                    return (
                      <tr key={c.id} className="hover:bg-white/[0.03] transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-[#F3F0E8] whitespace-nowrap">
                            {item.contactName}
                          </div>
                          <div className="text-[11px] text-[#8C93A3] mt-0.5 truncate max-w-[180px]">
                            {c.isCompanyRecord
                              ? item.contactName !== '—'
                                ? 'Primary POC'
                                : 'Company Account'
                              : c.contactRole || c.title || c.roleType}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            {c.isCompanyRecord ? (
                              <Building2 className="w-3.5 h-3.5 text-[#D4B475] shrink-0" />
                            ) : c.archived ? (
                              <Archive className="w-3.5 h-3.5 text-[#6B7282] shrink-0" />
                            ) : null}
                            {item.linkedClient ? (
                              <button
                                type="button"
                                onClick={() => setViewingClientId(item.linkedClient!.id)}
                                className="font-semibold text-[#F3F0E8] hover:text-[#D4B475] text-left transition-colors"
                              >
                                {item.companyName}
                              </button>
                            ) : (
                              <span className="font-semibold text-[#F3F0E8]">
                                {item.companyName}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-[#D4B475] tabular-nums mt-0.5">
                            {item.clientCode}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#C8CCD4]">{item.industry}</td>
                        <td className="py-3.5 px-4 text-[#C8CCD4]">{item.clientType}</td>
                        <td className={`py-3.5 px-4 font-medium ${toneForStatus(item.displayStatus)}`}>
                          {item.displayStatus}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#C8CCD4]">
                          <div className="truncate max-w-[190px]">{item.companyEmail || '—'}</div>
                          <div className="text-[#8C93A3] tabular-nums">
                            {item.companyPhone || '—'}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {/* 1. View Company Profile */}
                            <button
                              type="button"
                              disabled={!item.linkedClient}
                              onClick={() =>
                                item.linkedClient && setViewingClientId(item.linkedClient.id)
                              }
                              title={
                                item.linkedClient
                                  ? 'View Company Profile'
                                  : 'Client account archived'
                              }
                              aria-label="View Company Profile"
                              className="p-1.5 text-[#9AA0AE] hover:text-[#D4B475] hover:bg-white/[0.06] rounded-lg disabled:opacity-30 transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {/* 2. Open Website */}
                            {safeWebsite ? (
                              <a
                                href={safeWebsite}
                                target="_blank"
                                rel="noreferrer"
                                title="Open Website"
                                aria-label="Open Website"
                                className="p-1.5 text-[#9AA0AE] hover:text-[#D4B475] hover:bg-white/[0.06] rounded-lg transition-colors"
                              >
                                <Globe className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span
                                title="No website recorded"
                                className="p-1.5 text-[#4B5563] cursor-not-allowed"
                              >
                                <Globe className="w-3.5 h-3.5" />
                              </span>
                            )}
                            {/* 3. Open LinkedIn Company Page */}
                            {safeLinkedIn ? (
                              <a
                                href={safeLinkedIn}
                                target="_blank"
                                rel="noreferrer"
                                title="Open LinkedIn Company Page"
                                aria-label="Open LinkedIn Company Page"
                                className="p-1.5 text-[#9AA0AE] hover:text-[#D4B475] hover:bg-white/[0.06] rounded-lg transition-colors"
                              >
                                <Linkedin className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span
                                title="No LinkedIn URL recorded"
                                className="p-1.5 text-[#4B5563] cursor-not-allowed"
                              >
                                <Linkedin className="w-3.5 h-3.5" />
                              </span>
                            )}
                            {/* 4. Email Company */}
                            {item.companyEmail ? (
                              <a
                                href={`mailto:${item.companyEmail}`}
                                title="Email Company"
                                aria-label="Email Company"
                                className="p-1.5 text-[#9AA0AE] hover:text-[#6EE7B7] hover:bg-white/[0.06] rounded-lg transition-colors"
                              >
                                <Mail className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span
                                title="No email recorded"
                                className="p-1.5 text-[#4B5563] cursor-not-allowed"
                              >
                                <Mail className="w-3.5 h-3.5" />
                              </span>
                            )}
                            {/* 5. Call Company */}
                            {item.companyPhone ? (
                              <a
                                href={`tel:${item.companyPhone.replace(/\s+/g, '')}`}
                                title="Call Company"
                                aria-label="Call Company"
                                className="p-1.5 text-[#9AA0AE] hover:text-[#6EE7B7] hover:bg-white/[0.06] rounded-lg transition-colors"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            ) : (
                              <span
                                title="No phone recorded"
                                className="p-1.5 text-[#4B5563] cursor-not-allowed"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </span>
                            )}
                            {/* 6. Edit Contact */}
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              title="Edit Contact"
                              aria-label="Edit Contact"
                              className="p-1.5 text-[#9AA0AE] hover:text-[#F3F0E8] hover:bg-white/[0.06] rounded-lg transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-white/[0.08] px-4 py-3 flex items-center justify-between text-xs text-[#8C93A3]">
            <span className="tabular-nums">
              Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} records
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded border border-white/[0.12] text-[#D5D8DF] disabled:opacity-40 hover:bg-white/[0.05]"
              >
                Prev
              </button>
              <span className="font-mono tabular-nums text-[#F3F0E8]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded border border-white/[0.12] text-[#D5D8DF] disabled:opacity-40 hover:bg-white/[0.05]"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit / Add Contact Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4"
          onClick={() => setFormOpen(false)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] bg-[#151922] border border-[#D4B475]/25 rounded-xl flex flex-col overflow-hidden text-[#F3F0E8]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <h2 className="text-base font-semibold">
                {editingId ? 'Edit Contact Record' : 'Add Contact Record'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-xs text-[#9AA0AE] hover:text-[#F3F0E8]"
              >
                Close
              </button>
            </div>
            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Company Name *</label>
                  <input
                    required
                    value={form.company}
                    onChange={(e) => setForm({...form, company: e.target.value})}
                    className={fieldDarkCls}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Contact / Account Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({...form, name: e.target.value})}
                    className={fieldDarkCls}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Industry</label>
                  <input
                    value={form.industry}
                    onChange={(e) => setForm({...form, industry: e.target.value})}
                    className={fieldDarkCls}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Client Type</label>
                  <input
                    value={form.clientType}
                    onChange={(e) => setForm({...form, clientType: e.target.value})}
                    className={fieldDarkCls}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Company Email *</label>
                  <input
                    required
                    type="email"
                    value={form.companyEmail}
                    onChange={(e) => setForm({...form, companyEmail: e.target.value})}
                    className={`${fieldDarkCls} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Company Phone</label>
                  <input
                    value={form.companyPhone}
                    onChange={(e) => setForm({...form, companyPhone: e.target.value})}
                    className={`${fieldDarkCls} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Website</label>
                  <input
                    type="url"
                    value={form.website}
                    onChange={(e) => setForm({...form, website: e.target.value})}
                    placeholder="https://www.company.com"
                    className={fieldDarkCls}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">LinkedIn Company URL</label>
                  <input
                    type="url"
                    value={form.companyLinkedIn}
                    onChange={(e) => setForm({...form, companyLinkedIn: e.target.value})}
                    placeholder="https://linkedin.com/company/..."
                    className={fieldDarkCls}
                  />
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as NonNullable<ClientContact['status']>,
                      })
                    }
                    className={fieldDarkCls}
                  >
                    <option value="Active">Active</option>
                    <option value="Onboarding">Onboarding</option>
                    <option value="Prospect">Prospect</option>
                    <option value="On Hold">On Hold</option>
                    <option value="Inactive">Inactive</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Role Type</label>
                  <select
                    value={form.roleType}
                    onChange={(e) =>
                      setForm({...form, roleType: e.target.value as ClientContact['roleType']})
                    }
                    className={fieldDarkCls}
                  >
                    {CONTACT_ROLE_TYPES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#B8BCC6] mb-1 font-medium">Notes</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({...form, notes: e.target.value})}
                    className={fieldDarkCls}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 border border-white/[0.14] rounded-lg text-[#B8BCC6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg"
                >
                  {editingId ? 'Save Changes' : 'Save Contact'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * 4. JOB REQUIREMENTS (SALES)
 * ===================================================================== */
export function JobRequirementsSalesPage() {
  const {
    requirements: allRequirements,
    clients: allClients,
    submissions: allSubmissions,
    interviews: allInterviews,
    placements: allPlacements,
    managedUsers,
    currentUser,
    accessProfile,
    addRequirement,
    updateRequirement,
    deleteRequirement,
    approveAndSyncRequirement,
    addAuditLog,
    notify,
  } = useAts();
  const clients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const requirements = useMemo(
    () => filterSalesJobs(allRequirements, clients, accessProfile.salesScope),
    [allRequirements, clients, accessProfile.salesScope]
  );
  const submissions = useMemo(
    () => filterSalesSubmissions(allSubmissions, clients, requirements, accessProfile.salesScope),
    [allSubmissions, clients, requirements, accessProfile.salesScope]
  );
  const interviews = useMemo(
    () => filterSalesInterviews(allInterviews, clients, submissions, accessProfile.salesScope),
    [allInterviews, clients, submissions, accessProfile.salesScope]
  );
  const placements = useMemo(
    () => filterSalesPlacements(allPlacements, clients, submissions, accessProfile.salesScope),
    [allPlacements, clients, submissions, accessProfile.salesScope]
  );

  const canDelete = currentUser?.tier !== 'Individual Contributor';
  const showCommercials = currentUser?.tier !== 'Individual Contributor';

  const [approvalMode, setApprovalMode] = useState<'manager' | 'auto'>('manager');
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [workModeFilter, setWorkModeFilter] = useState('All');
  const [employmentFilter, setEmploymentFilter] = useState('All');
  const [clientFilter, setClientFilter] = useState('All');
  const [visaFilter, setVisaFilter] = useState('All');
  const [syncFilter, setSyncFilter] = useState('All');
  const [recruiterFilter, setRecruiterFilter] = useState('All');
  const [amFilter, setAmFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const [page, setPage] = useState(1);
  const [auditOpen, setAuditOpen] = useState(false);
  const [approvalsOpen, setApprovalsOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const emptyForm = {
    title: '',
    client: clients[0]?.companyName || '',
    department: 'Enterprise Engineering',
    location: 'Houston, TX',
    workMode: 'Hybrid' as JobRequirement['workMode'],
    employmentType: 'Contract (C2C)' as JobRequirement['employmentType'],
    billRate: '$125/hr',
    payRate: '$95/hr',
    experience: '6+ years',
    openings: '1',
    priority: 'High' as JobRequirement['priority'],
    status: 'Pending Approval' as JobRequirement['status'],
    visaAllowed: 'US Citizen, Green Card, H-1B',
    primarySkills: 'React, TypeScript, Cloud',
    assignedRecruiter: 'Unassigned',
    description: '',
    notes: '',
  };

  const [form, setForm] = useState(emptyForm);

  const detailItem = useMemo(
    () => requirements.find((r) => r.id === detailId) || null,
    [requirements, detailId]
  );

  const uniqueClients = useMemo(
    () => Array.from(new Set(requirements.map((r) => r.client))).filter(Boolean),
    [requirements]
  );
  const uniqueVisas = useMemo(
    () => Array.from(new Set(requirements.flatMap((r) => r.visaAllowed || []))).filter(Boolean),
    [requirements]
  );
  const uniqueRecruiters = useMemo(
    () => Array.from(new Set(requirements.map((r) => r.assignedRecruiter))).filter(Boolean),
    [requirements]
  );
  const uniqueAMs = useMemo(
    () => Array.from(new Set(requirements.map((r) => r.accountManager))).filter(Boolean),
    [requirements]
  );

  const activeFilterCount = useMemo(() => {
    return [
      statusFilter !== 'All',
      priorityFilter !== 'All',
      workModeFilter !== 'All',
      employmentFilter !== 'All',
      clientFilter !== 'All',
      visaFilter !== 'All',
      syncFilter !== 'All',
      recruiterFilter !== 'All',
      amFilter !== 'All',
    ].filter(Boolean).length;
  }, [
    statusFilter,
    priorityFilter,
    workModeFilter,
    employmentFilter,
    clientFilter,
    visaFilter,
    syncFilter,
    recruiterFilter,
    amFilter,
  ]);

  const resetFilters = () => {
    setStatusFilter('All');
    setPriorityFilter('All');
    setWorkModeFilter('All');
    setEmploymentFilter('All');
    setClientFilter('All');
    setVisaFilter('All');
    setSyncFilter('All');
    setRecruiterFilter('All');
    setAmFilter('All');
    setSortBy('newest');
    setPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requirements
      .filter((r) => (statusFilter === 'All' ? true : r.status === statusFilter))
      .filter((r) => (priorityFilter === 'All' ? true : r.priority === priorityFilter))
      .filter((r) => (workModeFilter === 'All' ? true : r.workMode === workModeFilter))
      .filter((r) => (employmentFilter === 'All' ? true : r.employmentType === employmentFilter))
      .filter((r) => (clientFilter === 'All' ? true : r.client === clientFilter))
      .filter((r) => (visaFilter === 'All' ? true : r.visaAllowed.includes(visaFilter)))
      .filter((r) => {
        if (syncFilter === 'All') return true;
        return syncFilter === 'Synced' ? r.syncedToRecruitment : !r.syncedToRecruitment;
      })
      .filter((r) => (recruiterFilter === 'All' ? true : r.assignedRecruiter === recruiterFilter))
      .filter((r) => (amFilter === 'All' ? true : r.accountManager === amFilter))
      .filter((r) => {
        if (!q) return true;
        return [
          r.code,
          r.id,
          r.title,
          r.client,
          r.department,
          r.location,
          r.accountManager,
          r.assignedRecruiter,
          ...r.primarySkills,
          ...r.secondarySkills,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
      })
      .sort((a, b) => {
        if (sortBy === 'openings') return (b.openings || 0) - (a.openings || 0);
        if (sortBy === 'client') return a.client.localeCompare(b.client);
        if (sortBy === 'priority') {
          const rank = {High: 3, Medium: 2, Normal: 1};
          return (rank[b.priority] || 0) - (rank[a.priority] || 0);
        }
        return (b.postedAt || '').localeCompare(a.postedAt || '');
      });
  }, [
    requirements,
    search,
    statusFilter,
    priorityFilter,
    workModeFilter,
    employmentFilter,
    clientFilter,
    visaFilter,
    syncFilter,
    recruiterFilter,
    amFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const pendingApprovals = useMemo(
    () => requirements.filter((r) => r.status === 'Pending Approval' || !r.syncedToRecruitment),
    [requirements]
  );

  const totalSubmissionsMetric = useMemo(() => {
    const reqSum = requirements.reduce((s, r) => s + (r.submissionsCount || 0), 0);
    return Math.max(reqSum, submissions.length);
  }, [requirements, submissions]);

  const openCount = requirements.filter((r) => r.status === 'Open').length;
  const assignedCount = requirements.filter(
    (r) => r.assignedRecruiter && r.assignedRecruiter !== 'Unassigned'
  ).length;
  const newCount = requirements.filter(
    (r) => r.status === 'Pending Approval' || r.postedAt === new Date().toISOString().slice(0, 10)
  ).length;
  const onHoldCount = requirements.filter((r) => r.status === 'On Hold').length;
  const closedCount = requirements.filter((r) => r.status === 'Closed').length;
  const scheduledInterviewsCount = interviews.filter(
    (i) => i.status === 'Scheduled' || i.status === 'Rescheduled'
  ).length;

  const kpiTiles: {
    label: string;
    value: number;
    cardClass: string;
    valueClass: string;
    onClick: () => void;
  }[] = [
    {
      label: 'Total Requirements',
      value: requirements.length,
      cardClass: 'bg-indigo-50/75 border-indigo-200/80 hover:border-indigo-400',
      valueClass: 'text-indigo-700',
      onClick: () => resetFilters(),
    },
    {
      label: 'New Requirements',
      value: newCount,
      cardClass: 'bg-sky-50/75 border-sky-200/80 hover:border-sky-400',
      valueClass: 'text-sky-700',
      onClick: () => {
        resetFilters();
        setStatusFilter('Pending Approval');
      },
    },
    {
      label: 'Active Requirements',
      value: openCount,
      cardClass: 'bg-emerald-50/75 border-emerald-200/80 hover:border-emerald-400',
      valueClass: 'text-emerald-700',
      onClick: () => {
        resetFilters();
        setStatusFilter('Open');
      },
    },
    {
      label: 'Pending Approval',
      value: pendingApprovals.length,
      cardClass: 'bg-amber-50/80 border-amber-200/90 hover:border-amber-400',
      valueClass: 'text-amber-700',
      onClick: () => setApprovalsOpen(true),
    },
    {
      label: 'Assigned Requirements',
      value: assignedCount,
      cardClass: 'bg-violet-50/75 border-violet-200/80 hover:border-violet-400',
      valueClass: 'text-violet-700',
      onClick: () => resetFilters(),
    },
    {
      label: 'Candidates Submitted',
      value: totalSubmissionsMetric,
      cardClass: 'bg-blue-50/75 border-blue-200/80 hover:border-blue-400',
      valueClass: 'text-blue-700',
      onClick: () => setReportsOpen(true),
    },
    {
      label: 'Interviews Scheduled',
      value: scheduledInterviewsCount,
      cardClass: 'bg-purple-50/75 border-purple-200/80 hover:border-purple-400',
      valueClass: 'text-purple-700',
      onClick: () => setReportsOpen(true),
    },
    {
      label: 'Requirements on Hold',
      value: onHoldCount,
      cardClass: 'bg-orange-50/80 border-orange-200/90 hover:border-orange-400',
      valueClass: 'text-orange-700',
      onClick: () => {
        resetFilters();
        setStatusFilter('On Hold');
      },
    },
    {
      label: 'Closed Requirements',
      value: closedCount,
      cardClass: 'bg-slate-50/90 border-slate-200 hover:border-slate-400',
      valueClass: 'text-slate-800',
      onClick: () => {
        resetFilters();
        setStatusFilter('Closed');
      },
    },
    {
      label: 'Filled Requirements',
      value: placements.length,
      cardClass: 'bg-teal-50/75 border-teal-200/80 hover:border-teal-400',
      valueClass: 'text-emerald-700',
      onClick: () => setReportsOpen(true),
    },
  ];

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...emptyForm,
      status: approvalMode === 'auto' ? 'Open' : 'Pending Approval',
    });
    setFormOpen(true);
  };

  const openEdit = (r: JobRequirement) => {
    setEditingId(r.id);
    setForm({
      title: r.title,
      client: r.client,
      department: r.department,
      location: r.location,
      workMode: r.workMode,
      employmentType: r.employmentType,
      billRate: r.billRate,
      payRate: r.payRate,
      experience: r.experience,
      openings: String(r.openings || 1),
      priority: r.priority,
      status: r.status,
      visaAllowed: r.visaAllowed.join(', '),
      primarySkills: r.primarySkills.join(', '),
      assignedRecruiter: r.assignedRecruiter,
      description: r.description,
      notes: r.notes || '',
    });
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const skills = form.primarySkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const visas = form.visaAllowed
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    const openings = Math.max(1, Number(form.openings) || 1);

    if (editingId) {
      updateRequirement(editingId, {
        title: form.title.trim(),
        client: form.client.trim(),
        department: form.department.trim(),
        location: form.location.trim(),
        workMode: form.workMode,
        employmentType: form.employmentType,
        billRate: form.billRate.trim(),
        payRate: form.payRate.trim(),
        experience: form.experience.trim(),
        openings,
        priority: form.priority,
        status: form.status,
        visaAllowed: visas.length ? visas : ['US Citizen', 'Green Card'],
        primarySkills: skills.length ? skills : ['General IT'],
        assignedRecruiter: form.assignedRecruiter.trim() || 'Unassigned',
        description: form.description.trim(),
        notes: form.notes.trim(),
      });
    } else {
      const autoSync = approvalMode === 'auto';
      addRequirement({
        id: `req-${Date.now()}`,
        code: `REQ-2026-0${Math.floor(500 + Math.random() * 400)}`,
        title: form.title.trim(),
        client: form.client.trim() || clients[0]?.companyName || 'Client Account',
        department: form.department.trim() || 'Enterprise Engineering',
        location: form.location.trim() || 'Remote (US)',
        workMode: form.workMode,
        employmentType: form.employmentType,
        billRate: form.billRate.trim() || '$120/hr',
        payRate: form.payRate.trim() || '$90/hr',
        experience: form.experience.trim() || '5+ years',
        openings,
        priority: form.priority,
        status: autoSync ? 'Open' : form.status,
        visaAllowed: visas.length ? visas : ['US Citizen', 'Green Card'],
        primarySkills: skills.length ? skills : ['Cloud', 'SQL'],
        secondarySkills: ['Docker'],
        description:
          form.description.trim() ||
          'Drafted by Sales Account Management awaiting sync to Recruitment.',
        assignedRecruiter: form.assignedRecruiter.trim() || 'Unassigned',
        accountManager: currentUser?.name || 'Sales Executive',
        postedAt: new Date().toISOString().slice(0, 10),
        slaHours: 24,
        submissionsCount: 0,
        syncedToRecruitment: autoSync,
        notes: form.notes.trim(),
        documents: [],
        activityHistory: [
          {
            id: `act-${Date.now()}`,
            text: autoSync
              ? 'Requirement auto-approved and published to Recruitment'
              : 'Requirement submitted for manager approval',
            by: currentUser?.name || 'Sales Executive',
            at: new Date().toLocaleDateString(),
          },
        ],
      });
    }
    setFormOpen(false);
    setEditingId(null);
  };

  const handleStatusChange = (req: JobRequirement, nextStatus: JobRequirement['status']) => {
    if (nextStatus === 'Open' && !req.syncedToRecruitment) {
      approveAndSyncRequirement(req.id);
      return;
    }
    updateRequirement(req.id, {status: nextStatus});
    addAuditLog(
      'Job Requirements',
      'Status Changed',
      `${req.code} → ${nextStatus === 'Open' ? 'Active' : nextStatus}`
    );
  };

  const statusSelectStyle = (status: JobRequirement['status']) => {
    if (status === 'Open')
      return 'bg-indigo-50/90 text-indigo-700 border-indigo-200 focus:border-indigo-400';
    if (status === 'Pending Approval')
      return 'bg-amber-50/90 text-amber-800 border-amber-200 focus:border-amber-400';
    if (status === 'On Hold')
      return 'bg-orange-50/90 text-orange-700 border-orange-200 focus:border-orange-400';
    return 'bg-slate-100 text-slate-700 border-slate-200 focus:border-slate-400';
  };

  const reportSummaries = useMemo(
    () => [
      {label: 'Total Requirements', value: requirements.length},
      {label: 'Active / Open', value: openCount},
      {label: 'Pending Manager Approval', value: pendingApprovals.length},
      {label: 'Assigned to Recruiters', value: assignedCount},
      {label: 'Synced to Delivery', value: requirements.filter((r) => r.syncedToRecruitment).length},
      {label: 'On Hold', value: onHoldCount},
      {label: 'Closed', value: closedCount},
      {label: 'Filled / Placements', value: placements.length},
      {label: 'Total Openings', value: requirements.reduce((s, r) => s + (r.openings || 0), 0)},
      {label: 'Candidates Submitted', value: totalSubmissionsMetric},
      {label: 'Interviews Scheduled', value: scheduledInterviewsCount},
      {
        label: 'High Priority Reqs',
        value: requirements.filter((r) => r.priority === 'High').length,
      },
    ],
    [
      requirements,
      openCount,
      pendingApprovals.length,
      assignedCount,
      onHoldCount,
      closedCount,
      placements.length,
      totalSubmissionsMetric,
      scheduledInterviewsCount,
    ]
  );

  const exportReqExcel = () => {
    exportCsv(
      'us_it_job_requirements.csv',
      filtered.map((r) => ({
        RequirementID: r.code,
        JobID: `JOB-${r.id.replace(/\D/g, '') || '1001'}`,
        Title: r.title,
        Client: r.client,
        Location: r.location,
        WorkMode: r.workMode,
        VisaAllowed: r.visaAllowed.join(' | '),
        Recruiter: r.assignedRecruiter,
        SalesOwner: r.accountManager,
        Status: r.status === 'Open' ? 'Active' : r.status,
        Synced: r.syncedToRecruitment ? 'Yes' : 'No',
        ...(showCommercials ? {BillRate: r.billRate, PayRate: r.payRate} : {}),
      }))
    );
    addAuditLog('Job Requirements', 'Exported', `${filtered.length} requirements exported to CSV`);
  };

  const exportReqPdf = () => {
    exportPdfPrint(
      'US IT Job Requirements Management',
      showCommercials
        ? ['Req ID', 'Title', 'Client', 'Location & Visa', 'Bill / Pay', 'Recruiter', 'Status']
        : ['Req ID', 'Title', 'Client', 'Location & Visa', 'Recruiter', 'Status'],
      filtered.map((r) =>
        showCommercials
          ? [
              r.code,
              r.title,
              r.client,
              `${r.location} (${r.visaAllowed.join(', ')})`,
              `${r.billRate} / ${r.payRate}`,
              r.assignedRecruiter,
              r.status === 'Open' ? 'Active' : r.status,
            ]
          : [
              r.code,
              r.title,
              r.client,
              `${r.location} (${r.visaAllowed.join(', ')})`,
              r.assignedRecruiter,
              r.status === 'Open' ? 'Active' : r.status,
            ]
      )
    );
    addAuditLog('Job Requirements', 'Exported', `${filtered.length} requirements exported to PDF`);
  };

  return (
    <div className="space-y-5">
      {/* Title & Action Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-emerald-600 shrink-0" />
            US IT Job Requirements Management
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Receive US client requirements, negotiate vendor margins, verify visa/work auth, and publish to Recruitment.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Approval Mode:
            </span>
            <select
              value={approvalMode}
              onChange={(e) => {
                const next = e.target.value as 'manager' | 'auto';
                setApprovalMode(next);
                notify(
                  next === 'auto'
                    ? 'Auto-Approve enabled: new requirements publish directly to Recruitment.'
                    : 'Manager Approval enabled: new requirements queue for sign-off.',
                  'info'
                );
              }}
              aria-label="Approval Mode"
              className="font-semibold text-indigo-700 bg-transparent focus:outline-none cursor-pointer pr-1"
            >
              <option value="manager">Need Manager Approval</option>
              <option value="auto">Auto-Approve & Sync</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setApprovalsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Requirement Approvals ({pendingApprovals.length})
          </button>

          <button
            type="button"
            onClick={() => setReportsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
            Requirement Reports ({reportSummaries.length})
          </button>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Requirement
          </button>
        </div>
      </div>

      {/* 2 x 5 Pastel KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {kpiTiles.map((tile) => (
          <button
            key={tile.label}
            type="button"
            onClick={tile.onClick}
            className={`text-left border rounded-2xl px-5 py-4 transition-colors ${tile.cardClass}`}
          >
            <div className={`text-2xl font-bold font-mono tabular-nums ${tile.valueClass}`}>
              {tile.value}
            </div>
            <div className="text-xs font-semibold text-slate-800 mt-1.5 leading-snug">
              {tile.label}
            </div>
          </button>
        ))}
      </div>

      {/* Search Bar & Expandable Filters (10) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Job Title, Requirement ID, Job ID, Client, End Client, Skills..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border whitespace-nowrap transition-colors ${
              filtersOpen || activeFilterCount > 0
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Filters ({activeFilterCount > 0 ? `${activeFilterCount}/10` : '10'})
          </button>
        </div>

        {filtersOpen && (
          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Status"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Status: All</option>
                <option value="Open">Active (Open)</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="On Hold">On Hold</option>
                <option value="Closed">Closed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Priority"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Priority: All</option>
                {REQ_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              <select
                value={workModeFilter}
                onChange={(e) => {
                  setWorkModeFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Work Mode"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Work Mode: All</option>
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>

              <select
                value={employmentFilter}
                onChange={(e) => {
                  setEmploymentFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Employment Type"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Type: All</option>
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={clientFilter}
                onChange={(e) => {
                  setClientFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Client"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Client: All</option>
                {uniqueClients.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={visaFilter}
                onChange={(e) => {
                  setVisaFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Visa"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Visa: All</option>
                {uniqueVisas.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>

              <select
                value={syncFilter}
                onChange={(e) => {
                  setSyncFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Sync Status"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Sync: All</option>
                <option value="Synced">Synced to Recruitment</option>
                <option value="Pending">Pending Sync</option>
              </select>

              <select
                value={recruiterFilter}
                onChange={(e) => {
                  setRecruiterFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Recruiter"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Recruiter: All</option>
                {uniqueRecruiters.map((rec) => (
                  <option key={rec} value={rec}>
                    {rec}
                  </option>
                ))}
              </select>

              <select
                value={amFilter}
                onChange={(e) => {
                  setAmFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by Sales Owner"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="All">Sales Owner: All</option>
                {uniqueAMs.map((am) => (
                  <option key={am} value={am}>
                    {am}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort Requirements"
                className="px-2.5 py-2 border border-slate-200 rounded-lg bg-white text-slate-700"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="priority">Sort: Priority</option>
                <option value="openings">Sort: Openings</option>
                <option value="client">Sort: Client (A–Z)</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportReqExcel}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  Export Excel
                </button>
                <button
                  type="button"
                  onClick={exportReqPdf}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => setAuditOpen(true)}
                  className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
                >
                  Audit Logs
                </button>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-emerald-700 hover:underline"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Requirements Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-700">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Requirement / Job ID</th>
                <th className="py-3.5 px-4 font-semibold">Job Title & Client</th>
                <th className="py-3.5 px-4 font-semibold">US Location & Visa</th>
                <th className="py-3.5 px-4 font-semibold">Commercials</th>
                <th className="py-3.5 px-4 font-semibold">Recruiter</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No job requirements match your current filters.
                  </td>
                </tr>
              ) : (
                pageItems.map((r, idx) => {
                  const jobNum = r.id.replace(/\D/g, '') || String(idx + 1);
                  const jobCode = `JOB-${1000 + Number(jobNum)}`;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5 whitespace-nowrap">
                        <div className="font-mono font-semibold text-indigo-600">{r.code}</div>
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                          {jobCode} · {r.priority}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => setDetailId(r.id)}
                          className="font-bold text-slate-900 hover:text-emerald-700 text-left text-[13px]"
                        >
                          {r.title}
                        </button>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {r.client} · {r.department}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-medium text-slate-800">
                          {r.location} · {r.workMode}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {r.visaAllowed.join(', ')}
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        {showCommercials ? (
                          <div>
                            <div className="font-mono tabular-nums font-semibold text-slate-900">
                              {r.billRate}
                            </div>
                            <div className="font-mono tabular-nums text-[11px] text-slate-500">
                              Pay: {r.payRate}
                            </div>
                          </div>
                        ) : (
                          <span className="italic text-slate-400">Restricted</span>
                        )}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900">{r.assignedRecruiter}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Sales: {r.accountManager}
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <select
                          value={r.status}
                          aria-label={`Status for ${r.title}`}
                          onChange={(e) =>
                            handleStatusChange(r, e.target.value as JobRequirement['status'])
                          }
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer focus:outline-none ${statusSelectStyle(
                            r.status
                          )}`}
                        >
                          <option value="Open">Active</option>
                          <option value="Pending Approval">Pending Approval</option>
                          <option value="On Hold">On Hold</option>
                          <option value="Closed">Closed</option>
                        </select>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailId(r.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > PAGE_SIZE && (
          <PaginationBar
            page={safePage}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Requirement Approvals Modal */}
      <Modal
        open={approvalsOpen}
        onClose={() => setApprovalsOpen(false)}
        title={`Requirement Approvals (${pendingApprovals.length})`}
        subtitle="Review pending client requisitions and approve them into Recruitment's live queue."
        maxWidth="max-w-3xl"
      >
        {pendingApprovals.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            All job requirements are approved and synced to Recruitment.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {pendingApprovals.map((r) => (
              <div
                key={r.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-mono text-[11px] text-indigo-600 font-semibold">
                    {r.code} · {r.priority}
                  </div>
                  <div className="font-bold text-slate-900 mt-0.5">{r.title}</div>
                  <div className="text-slate-500">
                    {r.client} · {r.location} ({r.workMode}) · Sales: {r.accountManager}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setApprovalsOpen(false);
                      setDetailId(r.id);
                    }}
                    className="px-3 py-1.5 border border-slate-200 rounded-lg font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() => approveAndSyncRequirement(r.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Approve & Sync
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Requirement Reports Modal */}
      <Modal
        open={reportsOpen}
        onClose={() => setReportsOpen(false)}
        title={`Requirement Reports (${reportSummaries.length})`}
        subtitle="Snapshot metrics across all US IT job requisitions, delivery activity, and placements."
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {reportSummaries.map((item) => (
              <div
                key={item.label}
                className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5"
              >
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
                  {item.value}
                </div>
                <div className="text-[11px] font-medium text-slate-600 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={exportReqExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={exportReqPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              <Printer className="w-3.5 h-3.5" />
              Export PDF
            </button>
          </div>
        </div>
      </Modal>

      {/* Add New US IT Job Requirement (4-Step Wizard) */}
      <AddRequirementModal
        open={formOpen && !editingId}
        onClose={() => setFormOpen(false)}
        defaultApprovalMode={approvalMode}
      />

      {/* Edit Requirement Modal */}
      <Modal
        open={formOpen && Boolean(editingId)}
        onClose={() => setFormOpen(false)}
        title="Edit Job Requirement"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-slate-600 mb-1 font-medium">Job Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({...form, title: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                placeholder="Senior Java Full Stack Developer"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Client Company *</label>
              <input
                required
                value={form.client}
                onChange={(e) => setForm({...form, client: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">US Location</label>
              <input
                value={form.location}
                onChange={(e) => setForm({...form, location: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Work Mode</label>
              <select
                value={form.workMode}
                onChange={(e) =>
                  setForm({...form, workMode: e.target.value as JobRequirement['workMode']})
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Employment Type</label>
              <select
                value={form.employmentType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    employmentType: e.target.value as JobRequirement['employmentType'],
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Bill Rate</label>
              <input
                value={form.billRate}
                onChange={(e) => setForm({...form, billRate: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Pay Rate</label>
              <input
                value={form.payRate}
                onChange={(e) => setForm({...form, payRate: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Openings</label>
              <input
                type="number"
                min={1}
                value={form.openings}
                onChange={(e) => setForm({...form, openings: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Priority</label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({...form, priority: e.target.value as JobRequirement['priority']})
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {REQ_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({...form, status: e.target.value as JobRequirement['status']})
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Open">Active</option>
                <option value="Pending Approval">Pending Approval</option>
                <option value="On Hold">On Hold</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-600 mb-1 font-medium">Assigned Recruiter</label>
              <input
                value={form.assignedRecruiter}
                onChange={(e) => setForm({...form, assignedRecruiter: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-600 mb-1 font-medium">
                Visa / Work Authorization (comma-separated)
              </label>
              <input
                value={form.visaAllowed}
                onChange={(e) => setForm({...form, visaAllowed: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-600 mb-1 font-medium">
                Primary Skills (comma-separated)
              </label>
              <input
                value={form.primarySkills}
                onChange={(e) => setForm({...form, primarySkills: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-slate-600 mb-1 font-medium">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({...form, description: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-lg text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              {editingId ? 'Save Changes' : 'Create Requirement'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailItem)}
        onClose={() => setDetailId(null)}
        title={detailItem?.title || 'Requirement Details'}
        subtitle={
          detailItem
            ? `${detailItem.code} · ${detailItem.client} · ${
                detailItem.status === 'Open' ? 'Active' : detailItem.status
              }`
            : undefined
        }
        maxWidth="max-w-3xl"
      >
        {detailItem && (
          <div className="space-y-5 text-xs">
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {label: 'Client', value: detailItem.client},
                {label: 'Department', value: detailItem.department},
                {label: 'Location', value: `${detailItem.location} (${detailItem.workMode})`},
                {label: 'Visa Allowed', value: detailItem.visaAllowed.join(', ')},
                {label: 'Employment Type', value: detailItem.employmentType},
                {
                  label: 'Commercials',
                  value: showCommercials
                    ? `${detailItem.billRate} / ${detailItem.payRate}`
                    : 'Restricted',
                },
                {label: 'Openings', value: detailItem.openings},
                {label: 'Experience', value: detailItem.experience},
                {label: 'Priority', value: detailItem.priority},
                {label: 'Assigned Recruiter', value: detailItem.assignedRecruiter},
                {label: 'Account Manager', value: detailItem.accountManager},
                {
                  label: 'Recruitment Sync',
                  value: detailItem.syncedToRecruitment ? 'Synced Live' : 'Pending Approval',
                },
              ].map((f) => (
                <div key={f.label} className="border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">{f.label}</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{String(f.value)}</dd>
                </div>
              ))}
            </dl>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="font-bold text-slate-900">Primary Skills</div>
              <div className="text-slate-700">{detailItem.primarySkills.join(', ')}</div>
              <div className="font-bold text-slate-900 pt-2">Description</div>
              <p className="text-slate-700 leading-relaxed">{detailItem.description}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2">
                {!detailItem.syncedToRecruitment && (
                  <button
                    type="button"
                    onClick={() => approveAndSyncRequirement(detailItem.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Approve & Sync
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = detailItem;
                    setDetailId(null);
                    openEdit(target);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Requirement
                </button>
              </div>
              {canDelete && (
                <button
                  type="button"
                  onClick={() => {
                    deleteRequirement(detailItem.id);
                    setDetailId(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}
