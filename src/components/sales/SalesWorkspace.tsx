import React, {useMemo, useState} from 'react';
import {Download, Plus, Printer} from 'lucide-react';
import {SalesSectionId} from '../../types/ats';
import {SALES_ROLES} from '../../data/roles';
import {useAts} from '../../context/AtsContext';
import {
  exportCsv,
  Modal,
  PageHeader,
} from '../shared/UIPrimitives';
import {exportPdfPrint, SalesRoleHeroBanner} from './SalesShared';
import {SalesOverviewPage} from './SalesOverviewPage';
import {
  ContactManagementPage,
  JobRequirementsSalesPage,
  LeadManagementPage,
} from './SalesCrmEntities';
import {ClientManagementSuite} from '../clients/cm/ClientManagementSuite';
import {ClientMgmtTabId} from '../clients/cm/cmTheme';
import {
  AllPlacementsSalesPage,
  AllSubmissionsSalesPage,
  InterviewsSalesPage,
  OfferManagementSalesPage,
  SalesPipelinePage,
} from './SalesDeliveryModules';
import {SalesMyTeamDashboard, SalesTeamDashboardTab} from './SalesMyTeamDashboard';
import {
  SalesTeamLeadMyTeamDashboard,
  SalesTeamLeadTab,
} from './SalesTeamLeadMyTeamDashboard';
import {
  filterSalesClients,
  filterSalesFollowUps,
  filterSalesInvoices,
  filterSalesLeads,
  filterSalesMeetings,
  filterSalesProposals,
} from '../../utils/salesAccessControl';

const SALES_REPORT_TYPES = [
  'Daily Sales Report',
  'Weekly Sales Report',
  'Monthly Sales Report',
  'Quarterly Sales Report',
  'Yearly Sales Report',
  'Lead Conversion Report',
  'Client Acquisition Report',
  'Revenue Report',
  'Sales Representative Performance',
  'Lost Business Report',
] as const;

type SalesReportType = (typeof SALES_REPORT_TYPES)[number];

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;

export function SalesWorkspace({section}: {section: SalesSectionId}) {
  const {
    currentUser,
    managedUsers,
    accessProfile,
    leads: allLeads,
    clients: allClients,
    followUps: allFollowUps,
    proposals: allProposals,
    invoices: allInvoices,
    meetings: allMeetings,
    addFollowUp,
    updateFollowUp,
    addProposal,
    updateProposalStatus,
    markInvoicePaid,
    addMeeting,
    setActiveSection,
    notify,
  } = useAts();

  const clients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const leads = useMemo(
    () => filterSalesLeads(allLeads, accessProfile.salesScope),
    [allLeads, accessProfile.salesScope]
  );
  const followUps = useMemo(
    () => filterSalesFollowUps(allFollowUps, clients, accessProfile.salesScope),
    [allFollowUps, clients, accessProfile.salesScope]
  );
  const proposals = useMemo(
    () => filterSalesProposals(allProposals, clients, accessProfile.salesScope),
    [allProposals, clients, accessProfile.salesScope]
  );
  const invoices = useMemo(
    () => filterSalesInvoices(allInvoices, clients, accessProfile.salesScope),
    [allInvoices, clients, accessProfile.salesScope]
  );
  const meetings = useMemo(
    () => filterSalesMeetings(allMeetings, clients, accessProfile.salesScope),
    [allMeetings, clients, accessProfile.salesScope]
  );

  // Meetings modal state
  const [meetingModal, setMeetingModal] = useState(false);
  const [formA, setFormA] = useState('');
  const [formB, setFormB] = useState('');
  const [formC, setFormC] = useState('');

  // Follow-ups inline form state
  const [fuCategory, setFuCategory] = useState<'Client' | 'Lead' | 'Proposal' | 'Payment' | 'Requirement'>('Client');
  const [fuCompany, setFuCompany] = useState('');
  const [fuRep, setFuRep] = useState(currentUser?.name || '');
  const [fuDate, setFuDate] = useState(new Date().toISOString().slice(0, 10));
  const [fuTime, setFuTime] = useState('11:00 AM');
  const [fuNotes, setFuNotes] = useState('');

  // Proposals inline form state
  const [propClient, setPropClient] = useState(clients[0]?.companyName || '');
  const [propRole, setPropRole] = useState('Lead Cloud Data Architect');
  const [propBillRate, setPropBillRate] = useState('$95/hr Blended Contract Rate');
  const [propFee, setPropFee] = useState('20% Direct-Hire Placement Fee');
  const [propTerms, setPropTerms] = useState('Net 30');

  // Reports selector state
  const [selectedReport, setSelectedReport] = useState<SalesReportType>('Daily Sales Report');

  const isClientMgmtSection =
    section === 'client-management' || section.startsWith('cm-');

  const showHero =
    currentUser?.department === 'Sales' &&
    !isClientMgmtSection &&
    section !== 'contact-management';

  const renderSection = () => {
    if (section === 'sales-overview') {
      return <SalesOverviewPage />;
    }
    if (section === 'lead-management') {
      return <LeadManagementPage />;
    }
    if (isClientMgmtSection) {
      const tabId = (
        section === 'client-management'
          ? 'all-clients'
          : section.replace('cm-', '')
      ) as ClientMgmtTabId;
      return (
        <ClientManagementSuite
          initialTab={tabId}
          onNavigateTab={(t) => setActiveSection(`cm-${t}` as SalesSectionId)}
        />
      );
    }
    if (section === 'contact-management') {
      return <ContactManagementPage />;
    }
    if (section === 'job-requirements') {
      return <JobRequirementsSalesPage />;
    }
    if (section === 'all-submissions') {
      return <AllSubmissionsSalesPage />;
    }
    if (section === 'interviews') {
      return <InterviewsSalesPage />;
    }
    if (section === 'offer-management') {
      return <OfferManagementSalesPage />;
    }
    if (section === 'all-placements') {
      return <AllPlacementsSalesPage />;
    }
    if (section === 'sales-pipeline') {
      return <SalesPipelinePage />;
    }

    if (section === 'follow-ups') {
      const salesFollowUps = followUps.filter((f) => f.scope === 'Sales');
      const handleCreateFollowUp = (e: React.FormEvent) => {
        e.preventDefault();
        addFollowUp({
          id: `fu-sales-${Date.now()}`,
          followUpCode: `FU-${Math.floor(1000 + Math.random() * 8999)}`,
          scope: 'Sales',
          title: `${fuCategory} Follow-up: ${fuCompany}`,
          person: fuRep || currentUser?.name || 'Sales Executive',
          companyOrReq: fuCompany.trim(),
          dueDate: fuDate || new Date().toISOString().slice(0, 10),
          dueTime: fuTime || '11:00 AM',
          priority: 'High',
          status: 'Pending',
          channel: 'Call',
          assignedTo: fuRep || currentUser?.name || 'Rohan Sharma',
          notes: fuNotes.trim() || `Scheduled ${fuCategory.toLowerCase()} check-in call.`,
        });
        setFuNotes('');
      };

      return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Sales Follow-ups &amp; Reminders
          </h2>

          <form
            onSubmit={handleCreateFollowUp}
            className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 shadow-2xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <select
                aria-label="Follow-up category"
                value={fuCategory}
                onChange={(e) => setFuCategory(e.target.value as typeof fuCategory)}
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                <option value="Client">Client</option>
                <option value="Lead">Lead</option>
                <option value="Proposal">Proposal</option>
                <option value="Payment">Payment</option>
                <option value="Requirement">Requirement</option>
              </select>
              <input
                required
                value={fuCompany}
                onChange={(e) => setFuCompany(e.target.value)}
                placeholder="Company / Account"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <input
                required
                value={fuRep}
                onChange={(e) => setFuRep(e.target.value)}
                placeholder="Assigned Rep"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <input
                required
                type="date"
                value={fuDate}
                onChange={(e) => setFuDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <input
                value={fuTime}
                onChange={(e) => setFuTime(e.target.value)}
                placeholder="11:00 AM"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <input
                value={fuNotes}
                onChange={(e) => setFuNotes(e.target.value)}
                placeholder="Follow-up Notes"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
              >
                Create Follow-up
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {salesFollowUps.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                No sales follow-ups scheduled yet.
              </div>
            ) : (
              salesFollowUps.map((f) => {
                const isOverdue = f.status === 'Overdue';
                const isDone = f.status === 'Completed';
                return (
                  <div
                    key={f.id}
                    className={`rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border ${
                      isOverdue
                        ? 'bg-rose-50/20 border-rose-200'
                        : isDone
                        ? 'bg-emerald-50/25 border-emerald-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isOverdue
                              ? 'bg-rose-100 text-rose-700'
                              : isDone
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {f.status}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-900">
                          {f.companyOrReq} {f.person ? `(${f.person})` : ''}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {f.notes} · Rep: {f.assignedTo || currentUser?.name || 'Sales Team'} ·{' '}
                        <span className="tabular-nums">
                          {f.dueDate} {f.dueTime}
                        </span>
                      </div>
                    </div>
                    {!isDone ? (
                      <button
                        type="button"
                        onClick={() => updateFollowUp(f.id, {status: 'Completed'})}
                        className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors shrink-0"
                      >
                        Mark Completed
                      </button>
                    ) : (
                      <span className="px-3.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl shrink-0">
                        Completed
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    if (section === 'meetings-activities') {
      return (
        <div className="space-y-6">
          <PageHeader
            meta={`${meetings.length} logged meetings`}
            title="Meetings & Activities"
            subtitle="Track QBRs, intake calls, discovery sessions, and rate card negotiations."
            action={
              <button
                type="button"
                onClick={() => setMeetingModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
              >
                <Plus className="w-3.5 h-3.5" /> Log Meeting
              </button>
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {meetings.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-emerald-700">{m.type}</span>
                  <span className="font-mono tabular-nums">{m.date}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{m.title}</h3>
                <div className="text-xs text-slate-600">
                  {m.company} · {m.time}
                </div>
                <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
                  {m.outcome}
                </div>
              </div>
            ))}
          </div>
          <Modal
            open={meetingModal}
            onClose={() => setMeetingModal(false)}
            title="Log Client Meeting"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addMeeting({
                  id: `mt-${Date.now()}`,
                  title: formA,
                  company: formB || 'Atlas Financial Group',
                  type: 'Intake Call',
                  date: new Date().toISOString().slice(0, 10),
                  time: '02:00 PM ET',
                  owner: currentUser?.name || 'Sophia Martinez',
                  outcome: formC || 'Aligned on Q1 hiring goals.',
                });
                setMeetingModal(false);
                setFormA('');
                setFormB('');
                setFormC('');
              }}
              className="space-y-3"
            >
              <input
                required
                value={formA}
                onChange={(e) => setFormA(e.target.value)}
                placeholder="Meeting title"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                value={formB}
                onChange={(e) => setFormB(e.target.value)}
                placeholder="Client company"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <textarea
                rows={3}
                value={formC}
                onChange={(e) => setFormC(e.target.value)}
                placeholder="Meeting outcome / notes"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMeetingModal(false)}
                  className="px-4 py-2 text-xs border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg"
                >
                  Save Meeting
                </button>
              </div>
            </form>
          </Modal>
        </div>
      );
    }

    if (section === 'proposals-agreements') {
      const handleCreateProposal = (e: React.FormEvent) => {
        e.preventDefault();
        const code = `PROP-2026-${Math.floor(105 + Math.random() * 880)}`;
        const safeClient = propClient || clients[0]?.companyName || 'Client';
        addProposal({
          id: `pr-${Date.now()}`,
          code,
          title: propRole.trim() || 'Proposal',
          company: safeClient,
          type: 'Staffing Proposal',
          pricingDetails: `${propBillRate} · ${propFee}`,
          paymentTerms: propTerms || 'Net 30',
          value: 0,
          status: 'Draft',
          fileName: `${safeClient.split(' ')[0]}_Proposal.pdf`,
          updatedAt: new Date().toISOString().slice(0, 10),
          owner: currentUser?.name || 'Sales',
        });
        setPropRole('');
      };

      const clientNames = Array.from(new Set(clients.map((c) => c.companyName)));

      return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Proposals &amp; Client Agreements
          </h2>

          <form
            onSubmit={handleCreateProposal}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <select
                aria-label="Client account"
                value={propClient}
                onChange={(e) => setPropClient(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              >
                {clientNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <input
                required
                value={propRole}
                onChange={(e) => setPropRole(e.target.value)}
                placeholder="Lead Cloud Data Architect"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <input
                value={propBillRate}
                onChange={(e) => setPropBillRate(e.target.value)}
                placeholder="$95/hr Blended Contract Rate"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <input
                value={propFee}
                onChange={(e) => setPropFee(e.target.value)}
                placeholder="20% Direct-Hire Placement Fee"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <input
                value={propTerms}
                onChange={(e) => setPropTerms(e.target.value)}
                placeholder="Net 30"
                className="w-full px-3.5 py-2.5 text-xs text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
              <button
                type="submit"
                className="w-full px-4 py-2.5 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
              >
                Create Client Proposal
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {proposals.map((p) => {
              const isSigned = p.status === 'Signed';
              return (
                <div
                  key={p.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-2xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900">
                      {p.code} · {p.company} — {p.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {p.pricingDetails || `$115/hr Blended Contract Bill Rate · 20% Direct-Hire Conversion Fee`} ·{' '}
                      {p.paymentTerms || 'Net 30'}
                    </div>
                    {isSigned && (
                      <div className="text-xs font-semibold text-emerald-700">
                        Signed Agreement: {p.fileName}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {isSigned ? (
                      <span className="px-3 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-full">
                        Signed
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateProposalStatus(p.id, 'Signed')}
                        className="px-3 py-1 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full hover:bg-amber-100"
                      >
                        {p.status} · Sign
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        exportPdfPrint(
                          `${p.code} — ${p.company}`,
                          ['Proposal Code', 'Client', 'Role / Scope', 'Terms', 'Value', 'Status'],
                          [
                            [
                              p.code,
                              p.company,
                              p.title,
                              p.paymentTerms || 'Net 30',
                              moneyFmt(p.value),
                              p.status,
                            ],
                          ]
                        );
                        notify(`Generated ${p.fileName}`, 'success');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Proposal PDF
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    if (section === 'revenue-payments') {
      const paidInvoices = invoices.filter((i) => i.status === 'Paid');
      const unpaidInvoices = invoices.filter((i) => i.status !== 'Paid');
      const totalPaid = paidInvoices.reduce((s, i) => s + i.amount, 0);
      const totalPending = unpaidInvoices.reduce((s, i) => s + i.amount, 0);

      const getSalesRep = (clientName: string) => {
        const match = clients.find((c) => c.companyName === clientName);
        return match?.owner || '—';
      };

      return (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Revenue, Invoices &amp; Payments
          </h2>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5">
              <div className="text-2xl font-bold tabular-nums text-emerald-700">
                {moneyFmt(totalPaid)}
              </div>
              <div className="text-xs font-medium text-slate-700 mt-1">
                Paid / Total Business Revenue
              </div>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5">
              <div className="text-2xl font-bold tabular-nums text-amber-800">
                {moneyFmt(totalPending)}
              </div>
              <div className="text-xs font-medium text-slate-700 mt-1">
                Outstanding / Pending Payments
              </div>
            </div>
            <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5">
              <div className="text-2xl font-bold tabular-nums text-indigo-700">
                {paidInvoices.length}
              </div>
              <div className="text-xs font-medium text-slate-700 mt-1">Paid Invoices</div>
            </div>
            <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5">
              <div className="text-2xl font-bold tabular-nums text-rose-700">
                {unpaidInvoices.length}
              </div>
              <div className="text-xs font-medium text-slate-700 mt-1">
                Pending / Overdue Invoices
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[780px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-3.5 px-5">Invoice #</th>
                    <th className="py-3.5 px-4">Client</th>
                    <th className="py-3.5 px-4">Sales Rep</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Due Date</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => {
                    const isPaid = inv.status === 'Paid';
                    const isOverdue = inv.status === 'Overdue';
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-4 px-5 font-mono font-bold text-slate-900">
                          {inv.invoiceNo}
                        </td>
                        <td className="py-4 px-4 text-slate-800">{inv.client}</td>
                        <td className="py-4 px-4 text-slate-600">
                          {getSalesRep(inv.client)}
                        </td>
                        <td className="py-4 px-4 font-bold tabular-nums text-slate-900">
                          {moneyFmt(inv.amount)}
                        </td>
                        <td className="py-4 px-4 tabular-nums text-slate-600">{inv.dueDate}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                              isPaid
                                ? 'bg-emerald-50 text-emerald-700'
                                : isOverdue
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {inv.status === 'Sent' ? 'Pending' : inv.status}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          {!isPaid && (
                            <button
                              type="button"
                              onClick={() => markInvoicePaid(inv.id)}
                              className="px-3.5 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                            >
                              Record Payment
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      );
    }

    if (section === 'sales-reports') {
      const paidRev = invoices
        .filter((i) => i.status === 'Paid')
        .reduce((s, i) => s + i.amount, 0);
      const lostCount = leads.filter((l) => l.stage === 'Lost' || l.stage === 'Disqualified').length;
      const convertedCount = leads.filter((l) => l.stage === 'Converted').length;
      const signedCount = proposals.filter((p) => p.status === 'Signed').length;

      const summaryCards =
        selectedReport === 'Lost Business Report'
          ? [
              {label: 'Total Leads Tracked', value: leads.length, cls: 'text-slate-900'},
              {label: 'Lost / Disqualified', value: lostCount, cls: 'text-rose-700'},
              {label: 'Open Proposals', value: proposals.length - signedCount, cls: 'text-indigo-700'},
              {label: 'Revenue At Risk', value: moneyFmt(invoices.filter((i) => i.status !== 'Paid').reduce((s, i) => s + i.amount, 0)), cls: 'text-amber-800'},
            ]
          : selectedReport === 'Lead Conversion Report'
          ? [
              {label: 'Total Leads Tracked', value: leads.length, cls: 'text-slate-900'},
              {label: 'Converted Leads', value: convertedCount, cls: 'text-emerald-700'},
              {label: 'Proposals Sent / Signed', value: proposals.length, cls: 'text-indigo-700'},
              {label: 'Conversion Rate', value: `${leads.length ? Math.round((convertedCount / leads.length) * 100) : 0}%`, cls: 'text-amber-800'},
            ]
          : [
              {label: 'Total Leads Tracked', value: leads.length, cls: 'text-slate-900'},
              {label: 'Clients Acquired', value: clients.length, cls: 'text-emerald-700'},
              {label: 'Proposals Sent / Signed', value: proposals.length, cls: 'text-indigo-700'},
              {label: 'Collected Revenue', value: moneyFmt(paidRev), cls: 'text-amber-800'},
            ];

      const exportRows = clients.map((cl) => ({
        Report: selectedReport,
        Client: cl.companyName,
        Industry: cl.industry,
        Tier: cl.tier,
        MSAStatus: cl.msaStatus,
        ActiveReqs: cl.activeReqs,
        RevenueYTD: cl.totalRevenueYtd,
      }));

      return (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              Sales Reports &amp; Exports
            </h2>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  exportCsv(
                    `sages-${selectedReport.toLowerCase().replace(/\s+/g, '-')}.csv`,
                    exportRows
                  );
                  notify(`${selectedReport} exported to CSV`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Export Excel (CSV)
              </button>
              <button
                type="button"
                onClick={() => {
                  exportPdfPrint(
                    `${selectedReport} — Live Summary`,
                    ['Client', 'Industry', 'Tier', 'MSA Status', 'Active Reqs', 'Revenue YTD'],
                    clients.map((cl) => [
                      cl.companyName,
                      cl.industry,
                      cl.tier,
                      cl.msaStatus,
                      cl.activeReqs,
                      moneyFmt(cl.totalRevenueYtd),
                    ])
                  );
                  notify(`${selectedReport} sent to PDF export`, 'success');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" /> Export PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {SALES_REPORT_TYPES.map((report) => {
              const active = report === selectedReport;
              return (
                <button
                  key={report}
                  type="button"
                  onClick={() => setSelectedReport(report)}
                  className={`px-4 py-3.5 text-left text-xs font-semibold rounded-xl border transition-colors ${
                    active
                      ? 'bg-emerald-50/70 border-emerald-400 text-emerald-800 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {report}
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
            <h3 className="text-sm font-bold text-slate-900">
              {selectedReport} — Live Summary
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {summaryCards.map((card) => (
                <div
                  key={card.label}
                  className="bg-white border border-slate-200 rounded-xl p-4"
                >
                  <div className="text-[11px] font-medium text-slate-500">{card.label}</div>
                  <div className={`text-xl font-bold tabular-nums mt-1 ${card.cls}`}>
                    {card.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (
      section === 'sales-team-total' ||
      section === 'sales-team-active' ||
      section === 'sales-team-pending' ||
      section === 'sales-team-inactive' ||
      section === 'sales-team-revenue' ||
      section === 'sales-team-target' ||
      (section === 'sales-team-performance' && currentUser?.id === 'sales-manager')
    ) {
      const tabMap: Record<string, SalesTeamDashboardTab> = {
        'sales-team-total': 'total',
        'sales-team-active': 'active',
        'sales-team-pending': 'pending',
        'sales-team-inactive': 'inactive',
        'sales-team-revenue': 'revenue',
        'sales-team-target': 'target',
        'sales-team-performance': 'performance',
      };
      return <SalesMyTeamDashboard activeTab={tabMap[section] || 'total'} />;
    }

    if (
      section === 'stl-team-overview' ||
      section === 'stl-team-assigned' ||
      section === 'stl-team-details' ||
      section === 'stl-team-performance' ||
      section === 'stl-team-activities'
    ) {
      const stlTabMap: Record<string, SalesTeamLeadTab> = {
        'stl-team-overview': 'overview',
        'stl-team-assigned': 'assigned',
        'stl-team-details': 'details',
        'stl-team-performance': 'performance',
        'stl-team-activities': 'activities',
      };
      const stlSectionMap: Record<SalesTeamLeadTab, SalesSectionId> = {
        overview: 'stl-team-overview',
        assigned: 'stl-team-assigned',
        details: 'stl-team-details',
        performance: 'stl-team-performance',
        activities: 'stl-team-activities',
      };
      return (
        <SalesTeamLeadMyTeamDashboard
          activeTab={stlTabMap[section] || 'overview'}
          onSelectTab={(t) => setActiveSection(stlSectionMap[t])}
        />
      );
    }

    // sales-team-performance (computed strictly from authorized live state)
    const visibleSalesRoles =
      accessProfile.isAdmin ||
      accessProfile.salesScope.isGenericDemoManager ||
      accessProfile.salesScope.isGenericDemoLead
        ? SALES_ROLES
        : SALES_ROLES.filter((r) =>
            accessProfile.salesScope.authorizedUserNames.has(r.name.trim().toLowerCase()) ||
            accessProfile.salesScope.authorizedUserIds.has(r.id)
          );
    const repRows = visibleSalesRoles.map((r) => {
      const repLeads = leads.filter((l) => l.owner === r.name);
      const repMtgs = meetings.filter((m) => m.owner === r.name);
      const repProps = proposals.filter((p) => p.owner === r.name);
      const repClients = clients.filter((c) => c.owner === r.name);
      const repClientNames = new Set(repClients.map((c) => c.companyName));
      const revenue = invoices
        .filter((inv) => inv.status === 'Paid' && repClientNames.has(inv.client))
        .reduce((s, inv) => s + (inv.totalPayable || inv.amount || 0), 0);
      return {
        id: r.id,
        name: r.name,
        role: r.role,
        monthlyTarget: 0,
        calls: repLeads.length,
        meetings: repMtgs.length,
        proposals: repProps.length,
        convertedClients: repClients.length,
        revenue,
      };
    });

    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          Sales Team Management &amp; Performance
        </h2>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[780px]">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3.5 px-5">Sales Representative</th>
                  <th className="py-3.5 px-4">Monthly Target</th>
                  <th className="py-3.5 px-4">Calls</th>
                  <th className="py-3.5 px-4">Meetings</th>
                  <th className="py-3.5 px-4">Proposals</th>
                  <th className="py-3.5 px-4">Converted Clients</th>
                  <th className="py-3.5 px-5">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {repRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900">{row.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{row.role}</div>
                    </td>
                    <td className="py-4 px-4 tabular-nums font-medium text-slate-800">
                      {moneyFmt(row.monthlyTarget)}
                    </td>
                    <td className="py-4 px-4 tabular-nums text-slate-700">{row.calls}</td>
                    <td className="py-4 px-4 tabular-nums text-slate-700">{row.meetings}</td>
                    <td className="py-4 px-4 tabular-nums text-slate-700">{row.proposals}</td>
                    <td className="py-4 px-4 tabular-nums font-bold text-indigo-700">
                      {row.convertedClients}
                    </td>
                    <td className="py-4 px-5 tabular-nums font-bold text-emerald-700">
                      {moneyFmt(row.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {showHero && <SalesRoleHeroBanner />}
      {renderSection()}
    </div>
  );
}
