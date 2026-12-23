import React, {useMemo, useState} from 'react';
import {
  Calendar,
  CheckSquare,
  FileSpreadsheet,
  History,
  Plus,
  Printer,
  Sparkles,
  Square,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {SalesSectionId} from '../../types/ats';
import {SALES_ROLES} from '../../data/roles';
import {useAts} from '../../context/AtsContext';
import {Avatar, exportCsv} from '../shared/UIPrimitives';
import {AuditLogModal, exportPdfPrint} from './SalesShared';
import {
  filterSalesClients,
  filterSalesContacts,
  filterSalesDeals,
  filterSalesFollowUps,
  filterSalesInterviews,
  filterSalesInvoices,
  filterSalesJobs,
  filterSalesLeads,
  filterSalesMeetings,
  filterSalesOffers,
  filterSalesPlacements,
  filterSalesProposals,
  filterSalesSubmissions,
  filterSalesTasks,
} from '../../utils/salesAccessControl';

function parseMoney(str?: string): number {
  if (!str) return 0;
  const cleaned = str.replace(/[^0-9.kKmM]/g, '');
  const num = parseFloat(cleaned) || 0;
  if (cleaned.toLowerCase().endsWith('m')) return num * 1_000_000;
  if (cleaned.toLowerCase().endsWith('k')) return num * 1_000;
  return num;
}

function formatCompactMoney(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return `$${Math.round(val).toLocaleString()}`;
}

export function SalesOverviewPage() {
  const {
    currentUser,
    accessProfile,
    managedUsers,
    leads: rawLeads,
    clients: rawClients,
    contacts: rawContacts,
    requirements: rawRequirements,
    submissions: rawSubmissions,
    interviews: rawInterviews,
    offers: rawOffers,
    placements: rawPlacements,
    deals: rawDeals,
    followUps: rawFollowUps,
    meetings: rawMeetings,
    proposals: rawProposals,
    invoices: rawInvoices,
    tasks: rawTasks,
    automationLogs,
    auditLogs,
    setActiveSection,
    toggleTask,
    addTask,
  } = useAts();

  const salesScope = accessProfile.salesScope;
  const clients = useMemo(
    () => filterSalesClients(rawClients, currentUser, managedUsers),
    [rawClients, currentUser, managedUsers]
  );
  const contacts = useMemo(
    () => filterSalesContacts(rawContacts, clients, salesScope),
    [rawContacts, clients, salesScope]
  );
  const requirements = useMemo(
    () => filterSalesJobs(rawRequirements, clients, salesScope),
    [rawRequirements, clients, salesScope]
  );
  const submissions = useMemo(
    () => filterSalesSubmissions(rawSubmissions, clients, requirements, salesScope),
    [rawSubmissions, clients, requirements, salesScope]
  );
  const interviews = useMemo(
    () => filterSalesInterviews(rawInterviews, clients, submissions, salesScope),
    [rawInterviews, clients, submissions, salesScope]
  );
  const offers = useMemo(
    () => filterSalesOffers(rawOffers, clients, submissions, salesScope),
    [rawOffers, clients, submissions, salesScope]
  );
  const placements = useMemo(
    () => filterSalesPlacements(rawPlacements, clients, submissions, salesScope),
    [rawPlacements, clients, submissions, salesScope]
  );
  const leads = useMemo(
    () => filterSalesLeads(rawLeads, salesScope),
    [rawLeads, salesScope]
  );
  const deals = useMemo(
    () => filterSalesDeals(rawDeals, clients, salesScope),
    [rawDeals, clients, salesScope]
  );
  const followUps = useMemo(
    () => filterSalesFollowUps(rawFollowUps, clients, salesScope),
    [rawFollowUps, clients, salesScope]
  );
  const meetings = useMemo(
    () => filterSalesMeetings(rawMeetings, clients, salesScope),
    [rawMeetings, clients, salesScope]
  );
  const proposals = useMemo(
    () => filterSalesProposals(rawProposals, clients, salesScope),
    [rawProposals, clients, salesScope]
  );
  const invoices = useMemo(
    () => filterSalesInvoices(rawInvoices, clients, salesScope),
    [rawInvoices, clients, salesScope]
  );
  const tasks = useMemo(
    () => filterSalesTasks(rawTasks, salesScope),
    [rawTasks, salesScope]
  );

  const [auditOpen, setAuditOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [activeMonthIdx, setActiveMonthIdx] = useState<number | null>(5);

  const metrics = useMemo(() => {
    const clientRev = clients.reduce((s, c) => s + (c.totalRevenueYtd || 0), 0);
    const invoicedTotal = invoices.reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);
    const totalSalesRevenue = Math.max(clientRev, invoicedTotal);

    const activeClients = clients.filter((c) => (c.status || 'Active') !== 'Inactive').length;
    const openReqs = requirements.filter((r) => r.status === 'Open').length;
    const scheduledInterviews = interviews.filter(
      (i) => i.status === 'Scheduled' || i.status === 'Rescheduled'
    ).length;
    const pendingOffers = offers.filter(
      (o) => o.status === 'Draft' || o.status === 'Extended' || o.status === 'Negotiating'
    ).length;

    const activeDeals = deals.filter(
      (d) => d.stage !== 'Lost Deals' && d.stage !== 'Won Deals' && d.stage !== 'Closed Won'
    );
    const activePipelineVal = activeDeals.reduce((s, d) => s + d.value, 0);

    const pendingFollowUps = followUps.filter(
      (f) => f.scope === 'Sales' && f.status !== 'Completed' && f.status !== 'Cancelled'
    ).length;
    const pendingProposals = proposals.filter(
      (p) => p.status !== 'Signed' && p.status !== 'Rejected'
    ).length;
    const outstandingPayments = invoices
      .filter((i) => i.status !== 'Paid')
      .reduce((s, i) => s + (i.totalPayable || i.amount || 0), 0);

    return {
      totalSalesRevenue,
      totalLeads: leads.length,
      activeClients,
      totalContacts: contacts.length,
      openReqs,
      totalSubmissions: submissions.length,
      scheduledInterviews,
      pendingOffers,
      totalPlacements: placements.length,
      activePipelineVal,
      pendingFollowUps,
      upcomingMeetings: meetings.length,
      pendingProposals,
      outstandingPayments,
    };
  }, [
    leads,
    clients,
    contacts,
    requirements,
    submissions,
    interviews,
    offers,
    placements,
    deals,
    followUps,
    meetings,
    proposals,
    invoices,
  ]);

  const kpiCards: {
    label: string;
    value: string | number;
    sublabel: string;
    target: SalesSectionId;
    tone: 'emerald' | 'slate' | 'indigo' | 'amber' | 'rose';
  }[] = [
    {
      label: 'Total Sales Revenue',
      value: formatCompactMoney(metrics.totalSalesRevenue),
      sublabel: 'YTD recognized & invoiced',
      target: 'revenue-payments',
      tone: 'emerald',
    },
    {
      label: 'Total Leads',
      value: metrics.totalLeads,
      sublabel: `${leads.filter((l) => l.stage === 'Qualified').length} qualified`,
      target: 'lead-management',
      tone: 'slate',
    },
    {
      label: 'Active Clients',
      value: metrics.activeClients,
      sublabel: `${clients.filter((c) => c.msaStatus === 'Signed').length} signed MSAs`,
      target: 'client-management',
      tone: 'slate',
    },
    {
      label: 'Total Contacts',
      value: metrics.totalContacts,
      sublabel: `${contacts.filter((c) => c.decisionMaker).length} decision makers`,
      target: 'contact-management',
      tone: 'slate',
    },
    {
      label: 'Open Job Requirements',
      value: metrics.openReqs,
      sublabel: `${requirements.length} total requisitions`,
      target: 'job-requirements',
      tone: 'indigo',
    },
    {
      label: 'Total Submissions',
      value: metrics.totalSubmissions,
      sublabel: `${submissions.filter((s) => s.status === 'Shortlisted' || s.status === 'Interview Requested').length} client advanced`,
      target: 'all-submissions',
      tone: 'indigo',
    },
    {
      label: 'Scheduled Interviews',
      value: metrics.scheduledInterviews,
      sublabel: `${interviews.length} total logged`,
      target: 'interviews',
      tone: 'indigo',
    },
    {
      label: 'Pending Offers',
      value: metrics.pendingOffers,
      sublabel: `${offers.filter((o) => o.status === 'Accepted').length} accepted`,
      target: 'offer-management',
      tone: 'amber',
    },
    {
      label: 'Total Placements',
      value: metrics.totalPlacements,
      sublabel: `${placements.filter((p) => (p.placementStatus || 'Active') === 'Active').length} active billers`,
      target: 'all-placements',
      tone: 'emerald',
    },
    {
      label: 'Active Sales Pipeline',
      value: formatCompactMoney(metrics.activePipelineVal),
      sublabel: `${deals.length} active opportunities`,
      target: 'sales-pipeline',
      tone: 'emerald',
    },
    {
      label: 'Pending Follow-ups',
      value: metrics.pendingFollowUps,
      sublabel: `${followUps.filter((f) => f.scope === 'Sales' && f.status === 'Overdue').length} overdue`,
      target: 'follow-ups',
      tone: metrics.pendingFollowUps > 0 ? 'amber' : 'slate',
    },
    {
      label: 'Upcoming Meetings',
      value: metrics.upcomingMeetings,
      sublabel: 'Discovery, QBR & intakes',
      target: 'meetings-activities',
      tone: 'slate',
    },
    {
      label: 'Pending Proposals',
      value: metrics.pendingProposals,
      sublabel: `${proposals.filter((p) => p.status === 'Signed').length} executed`,
      target: 'proposals-agreements',
      tone: 'amber',
    },
    {
      label: 'Outstanding Payments',
      value: formatCompactMoney(metrics.outstandingPayments),
      sublabel: `${invoices.filter((i) => i.status === 'Overdue').length} overdue invoices`,
      target: 'revenue-payments',
      tone: metrics.outstandingPayments > 0 ? 'rose' : 'emerald',
    },
  ];

  // Monthly Revenue Chart computed strictly from live invoices
  const monthlyRevenue = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const totalsByMonth: Record<string, number> = {
      Jul: 0,
      Aug: 0,
      Sep: 0,
      Oct: 0,
      Nov: 0,
      Dec: 0,
    };
    invoices.forEach((inv) => {
      const m = inv.period || '';
      const matched = months.find((label) => m.includes(label));
      const key = matched || 'Dec';
      totalsByMonth[key] += inv.totalPayable || inv.amount || 0;
    });
    return months.map((month) => ({
      month,
      revenue: totalsByMonth[month],
      target: 0,
    }));
  }, [invoices]);

  const maxMonthlyVal = Math.max(
    ...monthlyRevenue.map((m) => Math.max(m.revenue, m.target)),
    1
  );

  // Sales Conversion Funnel Chart (live counts only)
  const conversionStages = useMemo(() => {
    const qualifiedCount =
      leads.filter((l) => ['Qualified', 'Proposal Sent', 'Converted'].includes(l.stage)).length +
      deals.filter((d) => d.stage !== 'Lost Deals').length;
    const raw = [
      {label: 'Total Leads', count: leads.length},
      {label: 'Qualified Opportunities', count: qualifiedCount},
      {label: 'Client Submissions', count: submissions.length},
      {label: 'Scheduled Interviews', count: interviews.length},
      {label: 'Offers Extended', count: offers.length},
      {label: 'Final Placements', count: placements.length},
    ];
    const peak = Math.max(...raw.map((r) => r.count), 1);
    return raw.map((item, idx) => ({
      ...item,
      widthPct: item.count === 0 ? 0 : Math.max(8, Math.round((item.count / peak) * 100)),
      rate:
        item.count === 0
          ? '0%'
          : idx === 0
          ? '100%'
          : `${Math.min(100, Math.round((item.count / Math.max(raw[idx - 1].count, 1)) * 100))}%`,
    }));
  }, [leads, deals, submissions, interviews, offers, placements]);

  const topReps = useMemo(() => {
    return SALES_ROLES.map((r) => {
      const repDeals = deals.filter((d) => d.owner === r.name);
      const pipeline = repDeals
        .filter((d) => d.stage !== 'Lost Deals' && d.stage !== 'Won Deals' && d.stage !== 'Closed Won')
        .reduce((s, d) => s + (d.value || 0), 0);
      const won = repDeals.filter(
        (d) => d.stage === 'Won Deals' || d.stage === 'Closed Won'
      ).length;
      const attainment = repDeals.length ? Math.round((won / repDeals.length) * 100) : 0;
      return {
        role: r,
        attainment,
        pipeline,
        pipelineLabel: formatCompactMoney(pipeline),
        closed: String(won),
      };
    })
      .sort((a, b) => b.pipeline - a.pipeline || b.attainment - a.attainment)
      .slice(0, 6);
  }, [deals]);

  const upcomingTasks = tasks.slice(0, 6);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addTask({
      id: `tsk-${Date.now()}`,
      title: newTaskTitle.trim(),
      category: 'Client',
      dueDate: new Date().toISOString().slice(0, 10),
      priority: 'Medium',
      done: false,
      owner: currentUser?.name || 'Sales Exec',
    });
    setNewTaskTitle('');
  };

  const handleExportSummary = () => {
    exportCsv(
      'sales_overview_kpis.csv',
      kpiCards.map((k) => ({Metric: k.label, Value: String(k.value), Details: k.sublabel}))
    );
  };

  const handlePrintPdf = () => {
    exportPdfPrint(
      'Sales CRM — Executive Overview',
      ['KPI Metric', 'Value', 'Details'],
      kpiCards.map((k) => [k.label, String(k.value), k.sublabel])
    );
  };

  const realTimeKpis: {
    label: string;
    value: string | number;
    target: SalesSectionId;
    cardClass: string;
    valueClass: string;
  }[] = [
    {
      label: 'Total Clients',
      value: clients.length,
      target: 'client-management',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Active Clients',
      value: metrics.activeClients,
      target: 'client-management',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-slate-900',
    },
    {
      label: 'New Leads',
      value: leads.filter((l) => l.stage === 'New').length,
      target: 'lead-management',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Total Job Requirements',
      value: requirements.length,
      target: 'job-requirements',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Active Requirements',
      value: metrics.openReqs,
      target: 'job-requirements',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-slate-900',
    },
    {
      label: 'Total Submissions',
      value: metrics.totalSubmissions,
      target: 'all-submissions',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-blue-700',
    },
    {
      label: 'Interviews Scheduled',
      value: metrics.scheduledInterviews,
      target: 'interviews',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-blue-700',
    },
    {
      label: 'Total Placements',
      value: metrics.totalPlacements,
      target: 'all-placements',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-teal-700',
    },
    {
      label: 'Total Revenue',
      value: `$${Math.round(metrics.totalSalesRevenue).toLocaleString()}`,
      target: 'revenue-payments',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: 'text-teal-700',
    },
    {
      label: 'Pending Payments',
      value: `$${Math.round(metrics.outstandingPayments).toLocaleString()}`,
      target: 'revenue-payments',
      cardClass: 'bg-white border-slate-200 hover:border-slate-300',
      valueClass: metrics.outstandingPayments > 0 ? 'text-rose-700' : 'text-slate-900',
    },
  ];

  const integrationRows: {
    salesModule: string;
    recruitmentModule: string;
    status: string;
    target: SalesSectionId;
  }[] = [
    {
      salesModule: 'Client Management',
      recruitmentModule: 'Client Database',
      status: `${clients.length} Synced`,
      target: 'client-management',
    },
    {
      salesModule: 'Job Requirements',
      recruitmentModule: 'Job Management',
      status: `${requirements.filter((r) => r.syncedToRecruitment).length} Approved`,
      target: 'job-requirements',
    },
    {
      salesModule: 'Client Contacts',
      recruitmentModule: 'Client Contacts',
      status: `${contacts.length} Contacts`,
      target: 'contact-management',
    },
    {
      salesModule: 'Candidate Feedback',
      recruitmentModule: 'Candidate Submissions',
      status: `${submissions.length} Tracked`,
      target: 'all-submissions',
    },
    {
      salesModule: 'Interviews',
      recruitmentModule: 'Interview Tracking',
      status: `${metrics.scheduledInterviews} Active`,
      target: 'interviews',
    },
    {
      salesModule: 'Placements',
      recruitmentModule: 'Placements Management',
      status: `${placements.length} Confirmed`,
      target: 'all-placements',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Real-Time Sales Dashboard KPIs (2 x 5 Grid) */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 tracking-tight">
          Real-Time Sales Dashboard KPIs
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {realTimeKpis.map((kpi) => (
            <button
              key={kpi.label}
              type="button"
              onClick={() => setActiveSection(kpi.target)}
              className={`text-left border rounded-xl px-4 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:shadow-sm ${kpi.cardClass}`}
            >
              <div className="text-[11px] font-medium text-slate-500 leading-snug">
                {kpi.label}
              </div>
              <div className={`text-2xl font-bold font-mono tabular-nums tracking-tight mt-1.5 ${kpi.valueClass}`}>
                {kpi.value}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Sales <-> Recruitment Integration & Live Sales Automation Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Sales ↔ Recruitment Dashboard Integration
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/90 text-slate-700">
                <tr>
                  <th className="py-2.5 px-3 font-semibold rounded-tl-lg">Sales Module</th>
                  <th className="py-2.5 px-3 font-semibold">Recruitment Module</th>
                  <th className="py-2.5 px-3 font-semibold rounded-tr-lg">Sync Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {integrationRows.map((row) => (
                  <tr
                    key={row.salesModule}
                    onClick={() => setActiveSection(row.target)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-3 font-semibold text-slate-900">{row.salesModule}</td>
                    <td className="py-3 px-3 text-slate-600">{row.recruitmentModule}</td>
                    <td className="py-3 px-3">
                      <span className="text-[11px] font-semibold font-mono tabular-nums text-teal-700 whitespace-nowrap">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              Live Sales Automation Activity
            </h2>
          </div>
          <div className="space-y-2.5 flex-1">
            {automationLogs.length === 0 ? (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-6 text-center text-xs text-slate-500">
                No automation rules triggered yet.
              </div>
            ) : (
              automationLogs.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-50/90 border border-slate-200/80 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs"
                >
                  <span className="text-slate-800 font-medium leading-snug">{item.rule}</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                    {item.time}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Executive Analytics Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Executive Revenue & Pipeline Analytics</h2>
          <p className="text-xs text-slate-500">
            Live billing attainment, conversion funnel, leaderboard, and audit log exports
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-teal-700" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => setAuditOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-700 whitespace-nowrap transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            Audit Trail
          </button>
        </div>
      </div>

      {/* Charts Row: Monthly Revenue + Sales Conversion */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Monthly Revenue Chart */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-600" />
                Monthly Revenue vs Target
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Last 6 months recognized billing and target attainment
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 inline-block" />
                Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 inline-block" />
                Target
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-52 pt-4">
            {monthlyRevenue.map((m, idx) => {
              const revPct = Math.round((m.revenue / maxMonthlyVal) * 100);
              const tgtPct = Math.round((m.target / maxMonthlyVal) * 100);
              const selected = activeMonthIdx === idx;
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => setActiveMonthIdx(idx)}
                  className={`flex flex-col items-center h-full justify-end rounded-lg p-1.5 transition-colors ${
                    selected ? 'bg-slate-50' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="text-[10px] font-mono tabular-nums text-slate-600 mb-1.5">
                    {formatCompactMoney(m.revenue)}
                  </div>
                  <div className="w-full flex items-end justify-center gap-1.5 flex-1 max-h-36">
                    <div
                      className="w-4 sm:w-5 bg-teal-600 rounded-t transition-all"
                      style={{height: `${revPct}%`}}
                    />
                    <div
                      className="w-2.5 sm:w-3 bg-slate-200 rounded-t transition-all"
                      style={{height: `${tgtPct}%`}}
                    />
                  </div>
                  <div
                    className={`text-xs mt-2 font-medium ${
                      selected ? 'text-teal-700 font-bold' : 'text-slate-600'
                    }`}
                  >
                    {m.month}
                  </div>
                </button>
              );
            })}
          </div>

          {activeMonthIdx !== null && (
            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Selected:{' '}
                <strong className="text-slate-900">
                  {monthlyRevenue[activeMonthIdx].month} 2026
                </strong>
              </span>
              <span className="font-mono tabular-nums">
                Actual: ${monthlyRevenue[activeMonthIdx].revenue.toLocaleString()} · Target: $
                {monthlyRevenue[activeMonthIdx].target.toLocaleString()} ·{' '}
                <strong className="text-teal-700">
                  {monthlyRevenue[activeMonthIdx].target > 0
                    ? `${Math.round(
                        (monthlyRevenue[activeMonthIdx].revenue /
                          monthlyRevenue[activeMonthIdx].target) *
                          100
                      )}% achieved`
                    : '—'}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Sales Conversion Chart */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-5">
            <h2 className="text-sm font-bold text-slate-900">Sales Conversion Funnel</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stage-over-stage progression from lead intake to placement
            </p>
          </div>
          <div className="space-y-3.5">
            {conversionStages.map((stage) => (
              <div key={stage.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{stage.label}</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    <strong>{stage.count}</strong>{' '}
                    <span className="text-slate-400">({stage.rate} conv.)</span>
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{width: `${stage.widthPct}%`}}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Top Performing Reps, Upcoming Tasks, Recent Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Top Performing Sales Executives */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Top Performing Sales Executives
              </h2>
              <p className="text-xs text-slate-500">Ranked by quota attainment & active pipeline</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('sales-team-performance')}
              className="text-xs font-semibold text-teal-700 hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {topReps.map((rep, idx) => (
              <div key={rep.role.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono tabular-nums text-slate-400 w-4">
                    #{idx + 1}
                  </span>
                  <Avatar
                    initials={rep.role.initials}
                    src={rep.role.avatarUrl}
                    alt={rep.role.name}
                    size="sm"
                    tone="emerald"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {rep.role.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{rep.role.role}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold font-mono tabular-nums text-teal-700">
                    {rep.attainment}%
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500">
                    {rep.pipelineLabel} · {rep.closed} won
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Tasks */}
        <div className="xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Upcoming Tasks</h2>
              <p className="text-xs text-slate-500">
                {tasks.filter((t) => !t.done).length} open items
              </p>
            </div>
            <Calendar className="w-4 h-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {upcomingTasks.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                No upcoming tasks yet. Add one below.
              </div>
            ) : (
              upcomingTasks.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleTask(t.id)}
                  className="w-full text-left px-4 py-3 flex items-start gap-2.5 hover:bg-slate-50 transition-colors"
                >
                  {t.done ? (
                    <CheckSquare className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-medium ${
                        t.done ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {t.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                      {t.dueDate} · {t.priority}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
          <form onSubmit={handleAddTask} className="p-3 border-t border-slate-200 flex gap-1.5">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Quick add task..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
            />
            <button
              type="submit"
              aria-label="Add task"
              className="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Recent Activities */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Recent Activities</h2>
              <p className="text-xs text-slate-500">Live CRM changes & approvals</p>
            </div>
            <button
              type="button"
              onClick={() => setAuditOpen(true)}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              Full Audit Log
            </button>
          </div>
          <div className="divide-y divide-slate-100 flex-1">
            {auditLogs.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500">
                No recent activity recorded yet.
              </div>
            ) : (
              auditLogs.slice(0, 6).map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-slate-900">{log.recordLabel}</span>
                    <span className="font-mono tabular-nums text-[10px] text-slate-400 shrink-0">
                      {log.timestamp}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {log.module} · <span className="font-medium text-blue-700">{log.action}</span> ·{' '}
                    {log.actor}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}
