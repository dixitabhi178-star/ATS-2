import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarPlus,
  CheckCircle2,
  Coins,
  Download,
  FileText,
  History,
  Lock,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  Undo2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AdminSectionId,
  DiceAllocationType,
  DiceCreditAllocation,
  DiceCreditTransaction,
} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {
  canModifyDiceCredits,
  endOfMonthIso,
  formatDisplayDate,
  getAvailableCredits,
  getEffectiveCreditStatus,
  startOfMonthIso,
} from '../../utils/diceCredits';
import {exportCsv, Modal, PageHeader, StatusText} from '../shared/UIPrimitives';
import {generateAdminLetterheadPdf} from '../../utils/pdfReport';

export type DiceCreditTabId =
  | 'overview'
  | 'assign'
  | 'details'
  | 'usage'
  | 'transactions'
  | 'settings';

const TAB_ITEMS: {
  id: DiceCreditTabId;
  sectionId: AdminSectionId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'overview', sectionId: 'adm-dice-credits', label: 'Credit Overview', icon: Coins},
  {id: 'assign', sectionId: 'adm-dice-assign', label: 'Assign Credits', icon: Plus},
  {id: 'details', sectionId: 'adm-dice-details', label: 'Recruiter Credit Details', icon: Users},
  {id: 'usage', sectionId: 'adm-dice-usage', label: 'Credit Usage History', icon: History},
  {id: 'transactions', sectionId: 'adm-dice-transactions', label: 'Credit Transactions', icon: FileText},
  {id: 'settings', sectionId: 'adm-dice-settings', label: 'Credit Settings', icon: Settings},
];

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

const badgeClass = (status: string) => {
  switch (status) {
    case 'Active':
    case 'Completed':
    case 'Allocation':
    case 'Monthly Reset':
    case 'Transfer In':
    case 'Refund':
    case 'Increase':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Low Balance':
    case 'Validity Extension':
    case 'Status Change':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Exhausted':
    case 'Expired':
    case 'Suspended':
    case 'Blocked':
    case 'Reduction':
    case 'Transfer Out':
    case 'Usage Deduction':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Refunded':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
};

export function DiceCreditManagementPage({
  initialTab = 'overview',
}: {
  initialTab?: DiceCreditTabId;
}) {
  const {
    currentUser,
    managedUsers,
    diceCreditAllocations,
    diceCreditUsageHistory,
    diceCreditTransactions,
    diceCreditSettings,
    setActiveSection,
    assignDiceCredits,
    adjustDiceCredits,
    resetMonthlyDiceCredits,
    transferDiceCredits,
    extendDiceCreditValidity,
    setDiceCreditStatus,
    refundDiceTransaction,
    updateDiceCreditSettings,
    recordReportExport,
    notify,
  } = useAts();

  const canModify = canModifyDiceCredits(currentUser, diceCreditSettings);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [usageRecruiterFilter, setUsageRecruiterFilter] = useState('All');
  const [usageActionFilter, setUsageActionFilter] = useState('All');
  const [txTypeFilter, setTxTypeFilter] = useState('All');
  const [txRecruiterFilter, setTxRecruiterFilter] = useState('All');

  // Assign Form State
  const recruiterOptions = useMemo(() => {
    const map = new Map<
      string,
      {
        recruiterId: string;
        name: string;
        employeeId: string;
        email?: string;
        department: string;
        teamLead: string;
      }
    >();
    diceCreditAllocations.forEach((a) => {
      map.set(a.employeeId.toUpperCase(), {
        recruiterId: a.recruiterId,
        name: a.recruiterName,
        employeeId: a.employeeId,
        email: a.email,
        department: a.department || 'Recruitment',
        teamLead: a.teamLead || 'Unassigned',
      });
    });
    managedUsers
      .filter(
        (u) =>
          u.department === 'Recruitment' ||
          (u.departmentName || '').toLowerCase().includes('recruit')
      )
      .forEach((u, idx) => {
        const code = (u.employeeCode || `REC${String(idx + 101).padStart(3, '0')}`).toUpperCase();
        if (!map.has(code)) {
          map.set(code, {
            recruiterId: u.id,
            name: u.name,
            employeeId: code,
            email: u.email,
            department: u.department || 'Recruitment',
            teamLead: u.reportingManager || 'Vikram Mehta',
          });
        }
      });
    return Array.from(map.values());
  }, [diceCreditAllocations, managedUsers]);

  const [assignForm, setAssignForm] = useState({
    selectedKey: recruiterOptions[0]?.employeeId || 'REC001',
    recruiterName: recruiterOptions[0]?.name || 'Rahul Sharma',
    employeeId: recruiterOptions[0]?.employeeId || 'REC001',
    email: recruiterOptions[0]?.email || '',
    department: 'Recruitment',
    teamLead: recruiterOptions[0]?.teamLead || 'Vikram Mehta',
    allocatedCredits: 1000,
    allocationType: 'Monthly' as DiceAllocationType,
    validFrom: startOfMonthIso(),
    validUntil: endOfMonthIso(),
    remarks: '',
    status: 'Active' as 'Active' | 'Inactive',
  });

  // Action Modals
  const [adjustModal, setAdjustModal] = useState<{
    alloc: DiceCreditAllocation;
    mode: 'increase' | 'reduce';
  } | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('100');
  const [adjustReason, setAdjustReason] = useState('');

  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    fromId: diceCreditAllocations[0]?.id || '',
    toId: diceCreditAllocations[1]?.id || '',
    amount: '100',
    reason: '',
  });

  const [extendModal, setExtendModal] = useState<DiceCreditAllocation | null>(null);
  const [extendDate, setExtendDate] = useState(endOfMonthIso());
  const [extendReason, setExtendReason] = useState('');

  const [settingsDraft, setSettingsDraft] = useState(diceCreditSettings);

  // Metrics
  const summary = useMemo(() => {
    const totalAllocated = diceCreditAllocations.reduce((s, a) => s + a.allocatedCredits, 0);
    const totalUsed = diceCreditAllocations.reduce((s, a) => s + a.usedCredits, 0);
    const totalRemaining = diceCreditAllocations.reduce((s, a) => s + getAvailableCredits(a), 0);
    const activeCount = diceCreditAllocations.filter(
      (a) => getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent) === 'Active'
    ).length;
    const alertCount = diceCreditAllocations.filter((a) => {
      const st = getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent);
      return st === 'Low Balance' || st === 'Expired' || st === 'Exhausted' || st === 'Suspended';
    }).length;
    const utilPct = totalAllocated > 0 ? Math.round((totalUsed / totalAllocated) * 100) : 0;
    return {totalAllocated, totalUsed, totalRemaining, activeCount, alertCount, utilPct};
  }, [diceCreditAllocations, diceCreditSettings.lowCreditThresholdPercent]);

  const filteredAllocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diceCreditAllocations.filter((a) => {
      const eff = getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent);
      if (statusFilter !== 'All' && eff !== statusFilter) return false;
      if (!q) return true;
      return [a.recruiterName, a.employeeId, a.teamLead, a.department, a.allocationType, a.remarks]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [diceCreditAllocations, search, statusFilter, diceCreditSettings.lowCreditThresholdPercent]);

  const filteredUsage = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diceCreditUsageHistory.filter((u) => {
      if (usageRecruiterFilter !== 'All' && u.employeeId !== usageRecruiterFilter) return false;
      if (usageActionFilter !== 'All' && u.action !== usageActionFilter) return false;
      if (!q) return true;
      return [u.recruiterName, u.employeeId, u.action, u.queryOrCandidate, u.idempotencyKey]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [diceCreditUsageHistory, search, usageRecruiterFilter, usageActionFilter]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return diceCreditTransactions.filter((t) => {
      if (txRecruiterFilter !== 'All' && t.employeeId !== txRecruiterFilter) return false;
      if (txTypeFilter !== 'All' && t.type !== txTypeFilter) return false;
      if (!q) return true;
      return [t.recruiterName, t.employeeId, t.type, t.reason, t.performedBy]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [diceCreditTransactions, search, txRecruiterFilter, txTypeFilter]);

  const handleSelectRecruiterOption = (empCode: string) => {
    const picked = recruiterOptions.find((r) => r.employeeId === empCode);
    const existing = diceCreditAllocations.find(
      (a) => a.employeeId.toUpperCase() === empCode.toUpperCase()
    );
    if (picked) {
      setAssignForm((prev) => ({
        ...prev,
        selectedKey: empCode,
        recruiterName: picked.name,
        employeeId: picked.employeeId,
        email: picked.email || '',
        department: picked.department || 'Recruitment',
        teamLead: picked.teamLead || 'Unassigned',
        allocatedCredits: existing?.allocatedCredits ?? diceCreditSettings.defaultMonthlyAllocation,
        allocationType: existing?.allocationType ?? 'Monthly',
        validFrom: existing?.validFrom ?? startOfMonthIso(),
        validUntil: existing?.validUntil ?? endOfMonthIso(),
        remarks: existing?.remarks ?? '',
        status: existing?.status === 'Inactive' ? 'Inactive' : 'Active',
      }));
    }
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const picked = recruiterOptions.find((r) => r.employeeId === assignForm.employeeId);
    const ok = assignDiceCredits({
      recruiterId: picked?.recruiterId,
      recruiterName: assignForm.recruiterName,
      employeeId: assignForm.employeeId,
      email: assignForm.email || picked?.email,
      department: assignForm.department,
      teamLead: assignForm.teamLead,
      allocatedCredits: Number(assignForm.allocatedCredits) || 0,
      allocationType: assignForm.allocationType,
      validFrom: assignForm.validFrom,
      validUntil: assignForm.validUntil,
      remarks: assignForm.remarks,
      status: assignForm.status,
    });
    if (ok) {
      setActiveSection('adm-dice-details');
    }
  };

  const handleOpenAssignFor = (a: DiceCreditAllocation) => {
    setAssignForm({
      selectedKey: a.employeeId,
      recruiterName: a.recruiterName,
      employeeId: a.employeeId,
      email: a.email || '',
      department: a.department,
      teamLead: a.teamLead,
      allocatedCredits: a.allocatedCredits,
      allocationType: a.allocationType,
      validFrom: a.validFrom,
      validUntil: a.validUntil,
      remarks: a.remarks,
      status: a.status === 'Inactive' ? 'Inactive' : 'Active',
    });
    setActiveSection('adm-dice-assign');
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModal) return;
    const ok = adjustDiceCredits(
      adjustModal.alloc.id,
      adjustModal.mode,
      Number(adjustAmount),
      adjustReason
    );
    if (ok) {
      setAdjustModal(null);
      setAdjustReason('');
      setAdjustAmount('100');
    }
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = transferDiceCredits(
      transferForm.fromId,
      transferForm.toId,
      Number(transferForm.amount),
      transferForm.reason
    );
    if (ok) {
      setTransferModalOpen(false);
      setTransferForm((p) => ({...p, amount: '100', reason: ''}));
    }
  };

  const handleExtendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendModal) return;
    const ok = extendDiceCreditValidity(extendModal.id, extendDate, extendReason);
    if (ok) {
      setExtendModal(null);
      setExtendReason('');
    }
  };

  const handleExportCsv = () => {
    const rows = diceCreditAllocations.map((a) => ({
      'Employee ID': a.employeeId,
      Recruiter: a.recruiterName,
      Department: a.department,
      'Team Lead': a.teamLead,
      'Allocation Type': a.allocationType,
      'Allocated Credits': a.allocatedCredits,
      'Used Credits': a.usedCredits,
      'Remaining Credits': getAvailableCredits(a),
      'Valid From': a.validFrom,
      'Valid Until': a.validUntil,
      Status: getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent),
      Remarks: a.remarks,
    }));
    exportCsv(`dice-credit-report-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    recordReportExport('Dice Credit Allocation Report', 'CSV');
    notify('Dice credit report exported as CSV.', 'success');
  };

  const handleExportPdf = () => {
    generateAdminLetterheadPdf({
      reportTitle: 'Dice Credit Management Report',
      reportSubtitle: 'Recruiter credit allocations, usage summary, and transaction ledger',
      reportRef: `DCM-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`,
      preparedBy: currentUser?.name || 'Admin',
      preparedByRole: currentUser?.role || 'Admin',
      letterhead: {
        companyName: 'SAGES ATS',
        tagline: 'Enterprise Recruitment & Sales CRM',
        email: 'admin@sages-ats.com',
        phone: '+1 (555) 010-2000',
        address: 'Houston, TX',
        website: 'sages-ats.com',
        confidential: true,
        includeSignOff: true,
      },
      kpis: [
        {label: 'Total Allocated', value: summary.totalAllocated.toLocaleString()},
        {label: 'Total Used', value: summary.totalUsed.toLocaleString()},
        {label: 'Remaining Available', value: summary.totalRemaining.toLocaleString()},
        {label: 'Utilization Rate', value: `${summary.utilPct}%`},
      ],
      sections: [
        {
          title: 'Recruiter Credit Allocations',
          columns: ['Emp ID', 'Recruiter', 'Team Lead', 'Type', 'Allocated', 'Used', 'Remaining', 'Valid Until', 'Status'],
          rows: diceCreditAllocations.map((a) => [
            a.employeeId,
            a.recruiterName,
            a.teamLead,
            a.allocationType,
            a.allocatedCredits.toLocaleString(),
            a.usedCredits.toLocaleString(),
            getAvailableCredits(a).toLocaleString(),
            a.validUntil,
            getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent),
          ]),
        },
        {
          title: 'Recent Credit Transactions',
          columns: ['Timestamp', 'Emp ID', 'Recruiter', 'Type', 'Credits', 'Balance After', 'Performed By'],
          rows: diceCreditTransactions.slice(0, 15).map((t) => [
            t.timestamp,
            t.employeeId,
            t.recruiterName,
            t.type,
            t.credits > 0 ? `+${t.credits}` : String(t.credits),
            t.balanceAfter.toLocaleString(),
            t.performedBy,
          ]),
        },
      ],
      fileName: `dice-credit-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
    recordReportExport('Dice Credit Allocation Report', 'PDF');
    notify('Dice credit PDF report generated.', 'success');
  };

  const openUsageForRecruiter = (employeeId: string) => {
    setUsageRecruiterFilter(employeeId);
    setActiveSection('adm-dice-usage');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateDiceCreditSettings({
      searchCost: Math.max(0, Number(settingsDraft.searchCost) || 0),
      profileViewCost: Math.max(0, Number(settingsDraft.profileViewCost) || 0),
      resumeDownloadCost: Math.max(0, Number(settingsDraft.resumeDownloadCost) || 0),
      contactRevealCost: Math.max(0, Number(settingsDraft.contactRevealCost) || 0),
      lowCreditThresholdPercent: Math.min(90, Math.max(5, Number(settingsDraft.lowCreditThresholdPercent) || 20)),
      defaultMonthlyAllocation: Math.max(0, Number(settingsDraft.defaultMonthlyAllocation) || 1000),
      enforceCreditCheck: settingsDraft.enforceCreditCheck,
      preventDuplicateDeductions: settingsDraft.preventDuplicateDeductions,
      autoRenewMonthly: settingsDraft.autoRenewMonthly,
      allowTeamLeadModify: settingsDraft.allowTeamLeadModify,
      allowRecManagerModify: settingsDraft.allowRecManagerModify,
      billingRuleNotes: settingsDraft.billingRuleNotes,
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin Dashboard · Dice Credit Management"
        title="Dice Credit Management"
        subtitle="Allocate, monitor, transfer, audit, and enforce authorized Dice billing rules for every recruiter account."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {canModify && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setTransferForm({
                      fromId: diceCreditAllocations[0]?.id || '',
                      toId: diceCreditAllocations[1]?.id || '',
                      amount: '100',
                      reason: '',
                    });
                    setTransferModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" /> Transfer Credits
                </button>
                <button
                  type="button"
                  onClick={() => resetMonthlyDiceCredits()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Monthly Credits
                </button>
              </>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <FileText className="w-3.5 h-3.5" /> Export PDF Report
            </button>
          </div>
        }
      />

      {!canModify && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900">
          <Lock className="w-4 h-4 shrink-0 text-amber-700" />
          <span>
            <strong>Read-only view:</strong> Only authorized Admin users can allocate or modify Dice credits unless explicitly enabled in Credit Settings.
          </span>
        </div>
      )}

      {/* Sub-module tab bar */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max">
          {TAB_ITEMS.map((t) => {
            const Icon = t.icon;
            const active = initialTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSection(t.sectionId)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* =================================================================
       * 1. CREDIT OVERVIEW
       * ================================================================= */}
      {initialTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Allocated</span>
                <Coins className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {summary.totalAllocated.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500">Across {diceCreditAllocations.length} recruiters</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Credits Used</span>
                <TrendingUp className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-blue-700 tabular-nums">
                {summary.totalUsed.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500">{summary.utilPct}% overall utilization</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Remaining Available</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 tabular-nums">
                {summary.totalRemaining.toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-500">Ready for Dice sourcing</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Active Accounts</span>
                <UserCheck className="w-4 h-4 text-slate-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">
                {summary.activeCount}
              </div>
              <div className="text-[11px] text-slate-500">In good standing</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Attention Needed</span>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <div className={`text-2xl font-bold tabular-nums ${summary.alertCount > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
                {summary.alertCount}
              </div>
              <div className="text-[11px] text-slate-500">Low, expired, or suspended</div>
            </div>
          </div>

          {/* Allocation Overview Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Recruiter Dice Credit Allocations</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Illustrative initial monthly allocations synchronized live with recruiter sourcing activity.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection('adm-dice-assign')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" /> Assign Credits
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[820px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-5">Recruiter</th>
                    <th className="py-3 px-4">Team Lead</th>
                    <th className="py-3 px-4 text-right">Monthly Credits</th>
                    <th className="py-3 px-4 text-right">Used</th>
                    <th className="py-3 px-4 text-right">Remaining</th>
                    <th className="py-3 px-4 w-44">Utilization</th>
                    <th className="py-3 px-4">Valid Until</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {diceCreditAllocations.map((a) => {
                    const remaining = getAvailableCredits(a);
                    const pct = a.allocatedCredits > 0 ? Math.min(100, Math.round((a.usedCredits / a.allocatedCredits) * 100)) : 0;
                    const eff = getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent);
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-5">
                          <div className="font-semibold text-slate-900">{a.recruiterName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{a.employeeId}</div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">{a.teamLead}</td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {a.allocatedCredits.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-700 tabular-nums">
                          {a.usedCredits.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-700 tabular-nums">
                          {remaining.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  pct >= 85 ? 'bg-rose-500' : pct >= 60 ? 'bg-amber-500' : 'bg-indigo-600'
                                }`}
                                style={{width: `${pct}%`}}
                              />
                            </div>
                            <span className="text-[11px] font-mono text-slate-500 w-9 text-right tabular-nums">
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          {formatDisplayDate(a.validUntil)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap ${badgeClass(eff)}`}>
                            {eff}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {canModify && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAdjustModal({alloc: a, mode: 'increase'});
                                    setAdjustAmount('100');
                                    setAdjustReason('');
                                  }}
                                  className="px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                                >
                                  + Add
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenAssignFor(a)}
                                  className="px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200"
                                >
                                  Edit
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => openUsageForRecruiter(a.employeeId)}
                              className="px-2 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 rounded-md"
                            >
                              History
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Workflow & Billing Rules Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                Active Authorized Dice Billing Rules
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] text-slate-500">Search Query</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {diceCreditSettings.searchCost} cr
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] text-slate-500">Profile View</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {diceCreditSettings.profileViewCost} cr
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] text-slate-500">Resume Download</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {diceCreditSettings.resumeDownloadCost} cr
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[11px] text-slate-500">Contact Reveal</div>
                  <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                    {diceCreditSettings.contactRevealCost} cr
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                {diceCreditSettings.billingRuleNotes}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Recent Credit Transactions</h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('adm-dice-transactions')}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  View Ledger
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {diceCreditTransactions.slice(0, 4).map((t) => (
                  <div key={t.id} className="py-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">
                        {t.recruiterName} ({t.employeeId}) · {t.type}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{t.reason}</div>
                    </div>
                    <div
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        t.credits > 0 ? 'text-emerald-700' : t.credits < 0 ? 'text-rose-700' : 'text-slate-600'
                      }`}
                    >
                      {t.credits > 0 ? `+${t.credits}` : t.credits}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
       * 2. ASSIGN CREDITS
       * ================================================================= */}
      {initialTab === 'assign' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleAssignSubmit}
            className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Assign Dice Credits to Recruiter</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Select an existing recruiter or enter a new Employee ID to allocate or update Dice search credits.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <label className={labelCls}>Recruiter Name *</label>
                <select
                  value={assignForm.selectedKey}
                  onChange={(e) => handleSelectRecruiterOption(e.target.value)}
                  className={inputCls}
                >
                  {recruiterOptions.map((r) => (
                    <option key={r.employeeId} value={r.employeeId}>
                      {r.name} ({r.employeeId})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Employee ID *</label>
                <input
                  required
                  value={assignForm.employeeId}
                  onChange={(e) => setAssignForm({...assignForm, employeeId: e.target.value.toUpperCase()})}
                  placeholder="e.g. REC001"
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Department *</label>
                <input
                  required
                  value={assignForm.department}
                  onChange={(e) => setAssignForm({...assignForm, department: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Team Lead</label>
                <input
                  value={assignForm.teamLead}
                  onChange={(e) => setAssignForm({...assignForm, teamLead: e.target.value})}
                  placeholder="Assigned Team Lead"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Credit Allocation *</label>
                <input
                  required
                  type="number"
                  min={0}
                  value={assignForm.allocatedCredits}
                  onChange={(e) =>
                    setAssignForm({...assignForm, allocatedCredits: Number(e.target.value)})
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Allocation Type *</label>
                <select
                  value={assignForm.allocationType}
                  onChange={(e) =>
                    setAssignForm({
                      ...assignForm,
                      allocationType: e.target.value as DiceAllocationType,
                    })
                  }
                  className={inputCls}
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Status *</label>
                <select
                  value={assignForm.status}
                  onChange={(e) =>
                    setAssignForm({...assignForm, status: e.target.value as 'Active' | 'Inactive'})
                  }
                  className={inputCls}
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Valid From *</label>
                <input
                  required
                  type="date"
                  value={assignForm.validFrom}
                  onChange={(e) => setAssignForm({...assignForm, validFrom: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Valid Until *</label>
                <input
                  required
                  type="date"
                  value={assignForm.validUntil}
                  onChange={(e) => setAssignForm({...assignForm, validUntil: e.target.value})}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Remarks / Admin Instructions</label>
                <textarea
                  rows={3}
                  value={assignForm.remarks}
                  onChange={(e) => setAssignForm({...assignForm, remarks: e.target.value})}
                  placeholder="Optional instructions or business justification for this allocation..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveSection('adm-dice-credits')}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canModify}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                <Coins className="w-3.5 h-3.5" /> Assign Credits
              </button>
            </div>
          </form>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Allocation Preview</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Recruiter</span>
                  <span className="font-semibold text-slate-900">{assignForm.recruiterName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Employee ID</span>
                  <span className="font-mono font-semibold text-slate-800">{assignForm.employeeId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Department</span>
                  <span className="text-slate-800">{assignForm.department}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Team Lead</span>
                  <span className="text-slate-800">{assignForm.teamLead || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Allocation</span>
                  <span className="font-mono font-bold text-indigo-700">
                    {Number(assignForm.allocatedCredits || 0).toLocaleString()} ({assignForm.allocationType})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Validity</span>
                  <span className="text-slate-800">
                    {formatDisplayDate(assignForm.validFrom)} → {formatDisplayDate(assignForm.validUntil)}
                  </span>
                </div>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-1.5">
              <div className="font-semibold text-slate-900">Governance &amp; Logging</div>
              <p>Every assignment writes an immutable entry to Credit Transactions and notifies the recruiter dashboard.</p>
              <p>Existing usage is preserved when updating allocations to avoid losing audit history.</p>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
       * 3. RECRUITER CREDIT DETAILS (ALL 10 ADMIN ACTIONS)
       * ================================================================= */}
      {initialTab === 'details' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search recruiter, Employee ID, Team Lead..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Low Balance">Low Balance</option>
                <option value="Exhausted">Exhausted</option>
                <option value="Expired">Expired</option>
                <option value="Suspended">Suspended</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[1100px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Recruiter &amp; ID</th>
                    <th className="py-3 px-3">Dept / Team Lead</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3 text-right">Allocated</th>
                    <th className="py-3 px-3 text-right">Used</th>
                    <th className="py-3 px-3 text-right">Available</th>
                    <th className="py-3 px-3">Validity Window</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAllocations.map((a) => {
                    const available = getAvailableCredits(a);
                    const eff = getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent);
                    return (
                      <tr key={a.id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{a.recruiterName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{a.employeeId}</div>
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="text-slate-800">{a.department}</div>
                          <div className="text-[11px] text-slate-500">TL: {a.teamLead}</div>
                        </td>
                        <td className="py-3.5 px-3 text-slate-700">{a.allocationType}</td>
                        <td className="py-3.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                          {a.allocatedCredits.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                          {a.usedCredits.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                          {available.toLocaleString()}
                        </td>
                        <td className="py-3.5 px-3 text-[11px] text-slate-600 whitespace-nowrap">
                          <div>{a.validFrom}</div>
                          <div className="text-slate-500">to {a.validUntil}</div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap ${badgeClass(eff)}`}>
                            {eff}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {canModify && (
                              <>
                                <button
                                  type="button"
                                  title="Increase Credits"
                                  onClick={() => {
                                    setAdjustModal({alloc: a, mode: 'increase'});
                                    setAdjustAmount('100');
                                    setAdjustReason('');
                                  }}
                                  className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Reduce Credits"
                                  onClick={() => {
                                    setAdjustModal({alloc: a, mode: 'reduce'});
                                    setAdjustAmount('50');
                                    setAdjustReason('');
                                  }}
                                  className="p-1.5 rounded-md text-rose-700 hover:bg-rose-50"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Reset Monthly Credits"
                                  onClick={() => resetMonthlyDiceCredits(a.id)}
                                  className="p-1.5 rounded-md text-indigo-700 hover:bg-indigo-50"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Transfer Credits"
                                  onClick={() => {
                                    const other = diceCreditAllocations.find((x) => x.id !== a.id);
                                    setTransferForm({
                                      fromId: a.id,
                                      toId: other?.id || '',
                                      amount: '100',
                                      reason: '',
                                    });
                                    setTransferModalOpen(true);
                                  }}
                                  className="p-1.5 rounded-md text-blue-700 hover:bg-blue-50"
                                >
                                  <ArrowLeftRight className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Extend Credit Validity"
                                  onClick={() => {
                                    setExtendModal(a);
                                    setExtendDate(a.validUntil || endOfMonthIso());
                                    setExtendReason('');
                                  }}
                                  className="p-1.5 rounded-md text-amber-700 hover:bg-amber-50"
                                >
                                  <CalendarPlus className="w-3.5 h-3.5" />
                                </button>
                                {a.status === 'Suspended' || a.status === 'Inactive' ? (
                                  <button
                                    type="button"
                                    title="Activate Credits"
                                    onClick={() =>
                                      setDiceCreditStatus(a.id, 'Active', 'Reactivated by Admin')
                                    }
                                    className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50"
                                  >
                                    <PlayCircle className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    title="Suspend Credits"
                                    onClick={() =>
                                      setDiceCreditStatus(a.id, 'Suspended', 'Suspended by Admin')
                                    }
                                    className="p-1.5 rounded-md text-rose-700 hover:bg-rose-50"
                                  >
                                    <PauseCircle className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                            <button
                              type="button"
                              title="View Usage History"
                              onClick={() => openUsageForRecruiter(a.employeeId)}
                              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
       * 4. CREDIT USAGE HISTORY
       * ================================================================= */}
      {initialTab === 'usage' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search query, candidate, key..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <select
              value={usageRecruiterFilter}
              onChange={(e) => setUsageRecruiterFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Recruiters</option>
              {diceCreditAllocations.map((a) => (
                <option key={a.employeeId} value={a.employeeId}>
                  {a.recruiterName} ({a.employeeId})
                </option>
              ))}
            </select>
            <select
              value={usageActionFilter}
              onChange={(e) => setUsageActionFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Actions</option>
              <option value="Dice Search">Dice Search</option>
              <option value="Profile View">Profile View</option>
              <option value="Resume Download">Resume Download</option>
              <option value="Contact Reveal">Contact Reveal</option>
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[920px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-3">Recruiter</th>
                    <th className="py-3 px-3">Action</th>
                    <th className="py-3 px-3">Query / Candidate</th>
                    <th className="py-3 px-3 text-right">Credits Used</th>
                    <th className="py-3 px-3 text-right">Balance After</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-4">Idempotency Key</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsage.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        No Dice credit usage records match your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsage.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap font-mono text-[11px]">
                          {u.timestamp}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{u.recruiterName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{u.employeeId}</div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-800 whitespace-nowrap">
                          {u.action}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs truncate">
                          {u.queryOrCandidate}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          {u.creditsUsed}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-emerald-700 font-semibold tabular-nums">
                          {u.balanceAfter.toLocaleString()}
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border ${badgeClass(u.status)}`}>
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[10px] text-slate-400 max-w-[180px] truncate">
                          {u.idempotencyKey}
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

      {/* =================================================================
       * 5. CREDIT TRANSACTIONS (LEDGER + REFUNDS)
       * ================================================================= */}
      {initialTab === 'transactions' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reason, actor, recruiter..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <select
              value={txRecruiterFilter}
              onChange={(e) => setTxRecruiterFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Recruiters</option>
              {diceCreditAllocations.map((a) => (
                <option key={a.employeeId} value={a.employeeId}>
                  {a.recruiterName} ({a.employeeId})
                </option>
              ))}
            </select>
            <select
              value={txTypeFilter}
              onChange={(e) => setTxTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">All Transaction Types</option>
              {[
                'Allocation',
                'Increase',
                'Reduction',
                'Monthly Reset',
                'Transfer Out',
                'Transfer In',
                'Usage Deduction',
                'Refund',
                'Validity Extension',
                'Status Change',
              ].map((ty) => (
                <option key={ty} value={ty}>
                  {ty}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[960px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-3">Recruiter</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3 text-right">Delta</th>
                    <th className="py-3 px-3 text-right">Before → After</th>
                    <th className="py-3 px-3">Reason / Details</th>
                    <th className="py-3 px-3">Performed By</th>
                    <th className="py-3 px-4 text-right">Refund</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((t: DiceCreditTransaction) => (
                      <tr key={t.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap font-mono text-[11px]">
                          {t.timestamp}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900">{t.recruiterName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{t.employeeId}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap ${badgeClass(t.type)}`}>
                            {t.type}
                          </span>
                        </td>
                        <td
                          className={`py-3 px-3 text-right font-mono font-bold tabular-nums ${
                            t.credits > 0 ? 'text-emerald-700' : t.credits < 0 ? 'text-rose-700' : 'text-slate-600'
                          }`}
                        >
                          {t.credits > 0 ? `+${t.credits}` : t.credits}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                          {t.balanceBefore.toLocaleString()} → {t.balanceAfter.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs">{t.reason}</td>
                        <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{t.performedBy}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {t.type === 'Usage Deduction' && t.credits < 0 ? (
                            t.refunded ? (
                              <StatusText label="Refunded" tone="info" />
                            ) : canModify ? (
                              <button
                                type="button"
                                onClick={() => refundDiceTransaction(t.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100"
                              >
                                <Undo2 className="w-3 h-3" /> Refund
                              </button>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )
                          ) : (
                            <span className="text-slate-300">—</span>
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

      {/* =================================================================
       * 6. CREDIT SETTINGS (AUTHORIZED DICE BILLING RULES & PERMISSIONS)
       * ================================================================= */}
      {initialTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-slate-900">Authorized Dice Billing Rules</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure exact credit deduction costs per Dice action. Do not assume every search or profile view costs 1 credit.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className={labelCls}>Dice Search Query Cost (credits)</label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.searchCost}
                  onChange={(e) => setSettingsDraft({...settingsDraft, searchCost: Number(e.target.value)})}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>First-Time Profile View Cost (credits)</label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.profileViewCost}
                  onChange={(e) =>
                    setSettingsDraft({...settingsDraft, profileViewCost: Number(e.target.value)})
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Resume Download Cost (credits)</label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.resumeDownloadCost}
                  onChange={(e) =>
                    setSettingsDraft({...settingsDraft, resumeDownloadCost: Number(e.target.value)})
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Contact Info Reveal Cost (credits)</label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.contactRevealCost}
                  onChange={(e) =>
                    setSettingsDraft({...settingsDraft, contactRevealCost: Number(e.target.value)})
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Default Monthly Allocation</label>
                <input
                  type="number"
                  min={0}
                  value={settingsDraft.defaultMonthlyAllocation}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      defaultMonthlyAllocation: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>Low Balance Alert Threshold (%)</label>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={settingsDraft.lowCreditThresholdPercent}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      lowCreditThresholdPercent: Number(e.target.value),
                    })
                  }
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Billing Rule Policy Notes</label>
                <textarea
                  rows={3}
                  value={settingsDraft.billingRuleNotes}
                  onChange={(e) =>
                    setSettingsDraft({...settingsDraft, billingRuleNotes: e.target.value})
                  }
                  className={inputCls}
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">Security &amp; Permission Controls</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Protect credit balances from unauthorized edits, insufficient funds, and duplicate retry deductions.
                </p>
              </div>
              <div className="space-y-3 text-xs">
                {[
                  {
                    key: 'enforceCreditCheck' as const,
                    title: 'Block searches on insufficient balance',
                    desc: 'Prevent Dice actions when credits are expired, suspended, or below rule cost.',
                  },
                  {
                    key: 'preventDuplicateDeductions' as const,
                    title: 'Prevent duplicate deductions (Idempotency)',
                    desc: 'Block double-charging on API retries and repeat profile views using idempotency keys.',
                  },
                  {
                    key: 'autoRenewMonthly' as const,
                    title: 'Monthly cycle auto-renew flag',
                    desc: 'Mark allocations eligible for automated monthly reset cycles.',
                  },
                  {
                    key: 'allowTeamLeadModify' as const,
                    title: 'Allow Team Leads to modify team credits',
                    desc: 'Off by default. Team Leads have read-only team usage visibility unless enabled.',
                  },
                  {
                    key: 'allowRecManagerModify' as const,
                    title: 'Allow Recruitment Managers to modify credits',
                    desc: 'Off by default. Managers have read-only usage visibility unless enabled.',
                  },
                ].map((opt) => (
                  <label
                    key={opt.key}
                    className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={settingsDraft[opt.key]}
                      onChange={(e) =>
                        setSettingsDraft({...settingsDraft, [opt.key]: e.target.checked})
                      }
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500/30"
                    />
                    <div>
                      <div className="font-semibold text-slate-900">{opt.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                disabled={!canModify}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                Save Billing &amp; Security Settings
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Increase / Reduce Credits Modal */}
      <Modal
        open={Boolean(adjustModal)}
        onClose={() => setAdjustModal(null)}
        title={
          adjustModal?.mode === 'increase'
            ? `Increase Credits — ${adjustModal.alloc.recruiterName}`
            : `Reduce Credits — ${adjustModal?.alloc.recruiterName || ''}`
        }
        subtitle={
          adjustModal
            ? `Employee ID: ${adjustModal.alloc.employeeId} · Available: ${getAvailableCredits(adjustModal.alloc).toLocaleString()} credits`
            : undefined
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-3 text-xs">
          <div>
            <label className={labelCls}>Credit Amount *</label>
            <input
              required
              type="number"
              min={1}
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Reason / Audit Note *</label>
            <textarea
              required
              rows={3}
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="e.g. Approved extra sourcing quota for Q4 hiring drive"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAdjustModal(null)}
              className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-3.5 py-2 text-white rounded-lg font-semibold ${
                adjustModal?.mode === 'increase'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {adjustModal?.mode === 'increase' ? 'Add Credits' : 'Reduce Credits'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer Credits Modal */}
      <Modal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Transfer Dice Credits"
        subtitle="Move unused available credits atomically between two recruiters. Both Debit and Credit ledger entries are recorded."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleTransferSubmit} className="space-y-3 text-xs">
          <div>
            <label className={labelCls}>From Recruiter *</label>
            <select
              value={transferForm.fromId}
              onChange={(e) => setTransferForm({...transferForm, fromId: e.target.value})}
              className={inputCls}
            >
              {diceCreditAllocations.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.recruiterName} ({a.employeeId}) — {getAvailableCredits(a)} avail
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>To Recruiter *</label>
            <select
              value={transferForm.toId}
              onChange={(e) => setTransferForm({...transferForm, toId: e.target.value})}
              className={inputCls}
            >
              {diceCreditAllocations.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.recruiterName} ({a.employeeId}) — {getAvailableCredits(a)} avail
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Credits to Transfer *</label>
            <input
              required
              type="number"
              min={1}
              value={transferForm.amount}
              onChange={(e) => setTransferForm({...transferForm, amount: e.target.value})}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>Transfer Reason</label>
            <input
              value={transferForm.reason}
              onChange={(e) => setTransferForm({...transferForm, reason: e.target.value})}
              placeholder="e.g. Rebalanced sourcing capacity"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTransferModalOpen(false)}
              className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-2 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700"
            >
              Transfer Credits
            </button>
          </div>
        </form>
      </Modal>

      {/* Extend Validity Modal */}
      <Modal
        open={Boolean(extendModal)}
        onClose={() => setExtendModal(null)}
        title={`Extend Credit Validity — ${extendModal?.recruiterName || ''}`}
        subtitle={
          extendModal ? `Current expiry date: ${formatDisplayDate(extendModal.validUntil)}` : undefined
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleExtendSubmit} className="space-y-3 text-xs">
          <div>
            <label className={labelCls}>New Expiry Date *</label>
            <input
              required
              type="date"
              value={extendDate}
              onChange={(e) => setExtendDate(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Reason / Notes</label>
            <input
              value={extendReason}
              onChange={(e) => setExtendReason(e.target.value)}
              placeholder="e.g. Extended through end of hiring sprint"
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExtendModal(null)}
              className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3.5 py-2 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700"
            >
              Extend Validity
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
