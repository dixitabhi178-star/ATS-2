import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  CheckCheck,
  Database,
  Download,
  FileText,
  Paperclip,
  Shield,
} from 'lucide-react';
import {
  PaymentStatus,
  PlacementActivityLog,
  PlacementDocCategory,
  PlacementDocument,
  PlacementNotificationLog,
  PlacementRecord,
  ReplacementStatus,
} from '../../../types/placementManagement';
import {
  PLACEMENT_API_ENDPOINTS,
  PLACEMENT_CORE_FIELDS,
  PLACEMENT_DB_TABLES,
  PLACEMENT_DOC_CATEGORIES,
  PLACEMENT_IMPLEMENTATION_CHECKLIST,
  PLACEMENT_NOTIFICATION_MATRIX,
  PLACEMENT_RBAC_MATRIX,
  PLACEMENT_WORKFLOW_STEPS,
} from '../../../data/placementManagementDefaults';
import {exportCsv} from '../../shared/UIPrimitives';
import {formatMoney, PlacementBadge} from './PlacementModals';

/* =====================================================================
 * STEP 14: PLACEMENT REVENUE MANAGEMENT
 * ===================================================================== */
export function PlacementRevenueTab({
  placements,
  onUpdatePayment,
  onGenerateInvoice,
}: {
  placements: PlacementRecord[];
  onUpdatePayment: (placementId: string, status: PaymentStatus, amountPaid: number) => void;
  onGenerateInvoice: (placementId: string) => void;
}) {
  const totalFees = placements.reduce((s, p) => s + (p.revenue.paymentStatus !== 'Cancelled' ? p.revenue.recruitmentFee : 0), 0);
  const totalPaid = placements.reduce((s, p) => s + p.revenue.amountPaid, 0);
  const pendingBalance = Math.max(0, totalFees - totalPaid);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-slate-500">Total Billable Recruitment Fees</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{formatMoney(totalFees)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-slate-500">Collected Payments</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{formatMoney(totalPaid)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] font-semibold text-slate-500">Pending Receivables</div>
          <div className="text-2xl font-bold text-amber-700 mt-1 tabular-nums">{formatMoney(pendingBalance)}</div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">Placement Revenue &amp; Invoices</span>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'placement-revenue-report.csv',
                placements.map((p) => ({
                  PlacementID: p.placementCode,
                  Client: p.clientName,
                  Candidate: p.candidateName,
                  JobTitle: p.jobTitle,
                  SalaryPackage: p.offer.offeredSalary,
                  FeeType: p.revenue.feeType,
                  RecruitmentFee: p.revenue.recruitmentFee,
                  InvoiceNumber: p.revenue.invoiceNumber || '',
                  AmountPaid: p.revenue.amountPaid,
                  PaymentStatus: p.revenue.paymentStatus,
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Placement ID</th>
                <th className="py-2.5 px-3">Client / Candidate</th>
                <th className="py-2.5 px-3">Fee Type</th>
                <th className="py-2.5 px-3 text-right">Fee Amount</th>
                <th className="py-2.5 px-3">Invoice</th>
                <th className="py-2.5 px-3 text-right">Paid</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {placements.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 px-4 font-mono text-[11px] font-semibold text-blue-700">{p.placementCode}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-800">{p.clientName}</div>
                    <div className="text-[11px] text-slate-500">{p.candidateName} · {p.jobTitle}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{p.revenue.feeType}</td>
                  <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatMoney(p.revenue.recruitmentFee, p.offer.currency)}</td>
                  <td className="py-2.5 px-3 text-[11px] font-mono text-slate-600">
                    {p.revenue.invoiceNumber || 'Not invoiced'}
                    {p.revenue.paymentDueDate && <div className="text-slate-400">Due {p.revenue.paymentDueDate}</div>}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-emerald-700">{formatMoney(p.revenue.amountPaid, p.offer.currency)}</td>
                  <td className="py-2.5 px-3"><PlacementBadge label={p.revenue.paymentStatus} /></td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {!p.revenue.invoiceNumber && p.revenue.paymentStatus !== 'Cancelled' && (
                        <button type="button" onClick={() => onGenerateInvoice(p.id)} className="px-2 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-md hover:bg-blue-100">
                          Generate Invoice
                        </button>
                      )}
                      {p.revenue.paymentStatus !== 'Paid' && p.revenue.paymentStatus !== 'Cancelled' && (
                        <button type="button" onClick={() => onUpdatePayment(p.id, 'Paid', p.revenue.recruitmentFee)} className="px-2 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-md hover:bg-emerald-700">
                          Mark Paid
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 15: REPLACEMENT / GUARANTEE MANAGEMENT
 * ===================================================================== */
export function PlacementReplacementsTab({
  placements,
  onUpdateReplacement,
}: {
  placements: PlacementRecord[];
  onUpdateReplacement: (placementId: string, status: ReplacementStatus, reason: string) => void;
}) {
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h3 className="text-xs font-bold text-slate-800">Replacement &amp; Guarantee Tracking</h3>
        <p className="text-[11px] text-slate-500">Monitor contractual replacement guarantees, expiry dates, and active replacement requests.</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[920px]">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2.5 px-4">Placement ID</th>
              <th className="py-2.5 px-3">Candidate / Client</th>
              <th className="py-2.5 px-3">Joining Date</th>
              <th className="py-2.5 px-3">Guarantee</th>
              <th className="py-2.5 px-3">Expiry</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-4">Update Request</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {placements.map((p) => (
              <tr key={p.id}>
                <td className="py-2.5 px-4 font-mono text-[11px] font-semibold text-blue-700">{p.placementCode}</td>
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-slate-800">{p.candidateName}</div>
                  <div className="text-[11px] text-slate-500">{p.clientName}</div>
                </td>
                <td className="py-2.5 px-3 tabular-nums text-slate-600">{p.joining.actualJoiningDate || p.joining.expectedJoiningDate}</td>
                <td className="py-2.5 px-3 tabular-nums">{p.replacement.guaranteePeriodDays} days</td>
                <td className="py-2.5 px-3 tabular-nums text-slate-500">{p.replacement.guaranteeExpiryDate || '—'}</td>
                <td className="py-2.5 px-3">
                  <PlacementBadge label={p.replacement.status} />
                  {p.replacement.reason && <div className="text-[10px] text-slate-500 mt-0.5 max-w-[180px] truncate">{p.replacement.reason}</div>}
                </td>
                <td className="py-2.5 px-4">
                  <div className="flex items-center gap-1.5">
                    <input
                      value={reasonDrafts[p.id] ?? p.replacement.reason ?? ''}
                      onChange={(e) => setReasonDrafts((prev) => ({...prev, [p.id]: e.target.value}))}
                      placeholder="Replacement reason..."
                      className="px-2 py-1 text-[11px] border border-slate-200 rounded-md w-40"
                    />
                    <select
                      value={p.replacement.status}
                      onChange={(e) =>
                        onUpdateReplacement(
                          p.id,
                          e.target.value as ReplacementStatus,
                          reasonDrafts[p.id] ?? p.replacement.reason ?? ''
                        )
                      }
                      className="px-2 py-1 text-[11px] border border-slate-200 rounded-md bg-white"
                    >
                      {(['Not Applicable', 'Active Guarantee', 'Replacement Requested', 'Replacement in Progress', 'Replaced', 'Guarantee Expired', 'Closed'] as ReplacementStatus[]).map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 16: PLACEMENT DOCUMENTS
 * ===================================================================== */
export function PlacementDocumentsTab({
  placements,
  documents,
  onAddDocument,
}: {
  placements: PlacementRecord[];
  documents: PlacementDocument[];
  onAddDocument: (doc: Omit<PlacementDocument, 'id' | 'uploadedAt'>) => void;
}) {
  const [placementCode, setPlacementCode] = useState(placements[0]?.placementCode || 'PLC-001');
  const [category, setCategory] = useState<PlacementDocCategory>('Offer Letter');
  const [fileName, setFileName] = useState('');
  const [accessScope, setAccessScope] = useState<PlacementDocument['accessScope']>('Admin & Placement Team');
  const [catFilter, setCatFilter] = useState('All');

  const filtered = documents.filter((d) => (catFilter === 'All' ? true : d.category === catFilter));

  const submitDoc = () => {
    if (!fileName.trim()) return;
    const plc = placements.find((p) => p.placementCode === placementCode);
    onAddDocument({
      placementCode,
      candidateName: plc?.candidateName || 'Candidate',
      category,
      fileName: fileName.trim(),
      version: 'v1.0',
      uploadedBy: 'Admin',
      accessScope,
      auditNote: 'Uploaded via Placement Document Vault',
    });
    setFileName('');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-800">Upload Placement Document</h3>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end">
          <select value={placementCode} onChange={(e) => setPlacementCode(e.target.value)} className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white">
            {placements.map((p) => <option key={p.id} value={p.placementCode}>{p.placementCode} · {p.candidateName}</option>)}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value as PlacementDocCategory)} className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white">
            {PLACEMENT_DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <label className="flex items-center gap-1.5 px-2.5 py-2 border border-dashed border-slate-300 rounded-lg text-xs text-slate-600 cursor-pointer hover:border-blue-400">
            <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{fileName || 'Choose file...'}</span>
            <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && setFileName(e.target.files[0].name)} />
          </label>
          <select value={accessScope} onChange={(e) => setAccessScope(e.target.value as PlacementDocument['accessScope'])} className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white">
            <option value="Admin & Placement Team">Admin &amp; Placement Team</option>
            <option value="Admin, HR & Finance">Admin, HR &amp; Finance</option>
            <option value="Authorized Only">Authorized Only</option>
          </select>
          <button type="button" onClick={submitDoc} disabled={!fileName.trim()} className="px-3 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
            Upload Document
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-blue-600" /> Document Vault ({filtered.length})
          </span>
          <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white">
            <option value="All">All Categories</option>
            {PLACEMENT_DOC_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Placement</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">File Name &amp; Version</th>
                <th className="py-2.5 px-3">Access Control</th>
                <th className="py-2.5 px-4">Audit Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((d) => (
                <tr key={d.id}>
                  <td className="py-2.5 px-4">
                    <div className="font-mono text-[11px] font-semibold text-blue-700">{d.placementCode}</div>
                    <div className="text-[11px] text-slate-500">{d.candidateName}</div>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-700">{d.category}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-800">{d.fileName}</div>
                    <div className="text-[11px] text-slate-400">{d.version} · {d.uploadedBy} · {d.uploadedAt}</div>
                  </td>
                  <td className="py-2.5 px-3"><PlacementBadge label={d.accessScope} /></td>
                  <td className="py-2.5 px-4 text-slate-600">{d.auditNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEPS 11–13: RECRUITER, SALES & CLIENT REPORTS
 * ===================================================================== */
export function PlacementReportsTab({placements}: {placements: PlacementRecord[]}) {
  const recruiterRows = useMemo(() => {
    const map = new Map<string, {name: string; total: number; released: number; accepted: number; joined: number; completed: number}>();
    placements.forEach((p) => {
      const e = map.get(p.recruiter) || {name: p.recruiter, total: 0, released: 0, accepted: 0, joined: 0, completed: 0};
      e.total += 1;
      if (['Released', 'Accepted', 'Rejected'].includes(p.offer.offerStatus)) e.released += 1;
      if (p.offer.offerStatus === 'Accepted') e.accepted += 1;
      if (p.joining.joiningStatus === 'Joined') e.joined += 1;
      if (p.placementStatus === 'Completed') e.completed += 1;
      map.set(p.recruiter, e);
    });
    return Array.from(map.values());
  }, [placements]);

  const salesRows = useMemo(() => {
    const map = new Map<string, {name: string; placements: number; joined: number; completed: number; revenue: number}>();
    placements.forEach((p) => {
      const e = map.get(p.salesExecutive) || {name: p.salesExecutive, placements: 0, joined: 0, completed: 0, revenue: 0};
      e.placements += 1;
      if (p.joining.joiningStatus === 'Joined') e.joined += 1;
      if (p.placementStatus === 'Completed') e.completed += 1;
      if (p.revenue.paymentStatus !== 'Cancelled') e.revenue += p.revenue.recruitmentFee;
      map.set(p.salesExecutive, e);
    });
    return Array.from(map.values());
  }, [placements]);

  const clientRows = useMemo(() => {
    const map = new Map<string, {name: string; offers: number; joined: number; completed: number; revenue: number}>();
    placements.forEach((p) => {
      const e = map.get(p.clientName) || {name: p.clientName, offers: 0, joined: 0, completed: 0, revenue: 0};
      e.offers += 1;
      if (p.joining.joiningStatus === 'Joined') e.joined += 1;
      if (p.placementStatus === 'Completed') e.completed += 1;
      if (p.revenue.paymentStatus !== 'Cancelled') e.revenue += p.revenue.recruitmentFee;
      map.set(p.clientName, e);
    });
    return Array.from(map.values());
  }, [placements]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          Sales Executive attribution is permanently linked to the original job record and remains unaffected by recruiter reassignment.
        </p>
        <button
          type="button"
          onClick={() =>
            exportCsv(
              'placement-performance-report.csv',
              placements.map((p) => ({
                PlacementID: p.placementCode,
                Candidate: p.candidateName,
                Client: p.clientName,
                JobTitle: p.jobTitle,
                Recruiter: p.recruiter,
                SalesExecutive: p.salesExecutive,
                OfferStatus: p.offer.offerStatus,
                JoiningStatus: p.joining.joiningStatus,
                PlacementStatus: p.placementStatus,
                Fee: p.revenue.recruitmentFee,
              }))
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5" /> Export All CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">Recruiter-Wise Placement Performance</div>
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2.5 px-4">Recruiter</th>
              <th className="py-2.5 px-3 text-right">Placements</th>
              <th className="py-2.5 px-3 text-right">Offers Released</th>
              <th className="py-2.5 px-3 text-right">Offers Accepted</th>
              <th className="py-2.5 px-3 text-right">Joined</th>
              <th className="py-2.5 px-4 text-right">Completed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {recruiterRows.map((r) => (
              <tr key={r.name}>
                <td className="py-2.5 px-4 font-semibold text-slate-800">{r.name}</td>
                <td className="py-2.5 px-3 text-right">{r.total}</td>
                <td className="py-2.5 px-3 text-right">{r.released}</td>
                <td className="py-2.5 px-3 text-right text-blue-700">{r.accepted}</td>
                <td className="py-2.5 px-3 text-right text-emerald-700">{r.joined}</td>
                <td className="py-2.5 px-4 text-right font-bold text-emerald-700">{r.completed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">Sales-Wise Placement Performance</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Sales Executive</th>
                <th className="py-2.5 px-3 text-right">Placements</th>
                <th className="py-2.5 px-3 text-right">Joined</th>
                <th className="py-2.5 px-3 text-right">Completed</th>
                <th className="py-2.5 px-4 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {salesRows.map((s) => (
                <tr key={s.name}>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">{s.name}</td>
                  <td className="py-2.5 px-3 text-right">{s.placements}</td>
                  <td className="py-2.5 px-3 text-right">{s.joined}</td>
                  <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">{s.completed}</td>
                  <td className="py-2.5 px-4 text-right font-semibold">{formatMoney(s.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">Client-Wise Placement Analytics</div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Client</th>
                <th className="py-2.5 px-3 text-right">Offers</th>
                <th className="py-2.5 px-3 text-right">Joined</th>
                <th className="py-2.5 px-3 text-right">Completed</th>
                <th className="py-2.5 px-4 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {clientRows.map((c) => (
                <tr key={c.name}>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">{c.name}</td>
                  <td className="py-2.5 px-3 text-right">{c.offers}</td>
                  <td className="py-2.5 px-3 text-right">{c.joined}</td>
                  <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">{c.completed}</td>
                  <td className="py-2.5 px-4 text-right font-semibold">{formatMoney(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEPS 17–18: NOTIFICATIONS & ACTIVITY HISTORY
 * ===================================================================== */
export function PlacementAlertsActivityTab({
  notifications,
  activityLogs,
  onMarkAllRead,
}: {
  notifications: PlacementNotificationLog[];
  activityLogs: PlacementActivityLog[];
  onMarkAllRead: () => void;
}) {
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
            14-Event Placement Notification Matrix
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr><th className="py-2 px-4">Event</th><th className="py-2 px-4">Recipient</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PLACEMENT_NOTIFICATION_MATRIX.map((r) => (
                <tr key={r.event}>
                  <td className="py-2 px-4 font-semibold text-slate-800">{r.event}</td>
                  <td className="py-2 px-4 text-slate-600">{r.recipient}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">Live Placement Alerts ({unread} unread)</span>
            {unread > 0 && (
              <button type="button" onClick={onMarkAllRead} className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700">
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {notifications.map((n) => (
              <div key={n.id} className={`p-3.5 text-xs ${n.read ? 'bg-white' : 'bg-blue-50/40'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">{n.event} · {n.placementCode}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">{n.timestamp}</span>
                </div>
                <p className="text-slate-600 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">To: {n.recipient}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
          Placement Activity Audit History ({activityLogs.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Activity ID</th>
                <th className="py-2.5 px-3">Placement</th>
                <th className="py-2.5 px-3">Activity</th>
                <th className="py-2.5 px-3">Transition</th>
                <th className="py-2.5 px-3">Updated By</th>
                <th className="py-2.5 px-4">Remarks &amp; Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activityLogs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">{l.activityId}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-blue-700">{l.placementCode}</td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">{l.activityType}</td>
                  <td className="py-2.5 px-3 text-slate-600">{l.previousStatus} → {l.newStatus}</td>
                  <td className="py-2.5 px-3 text-slate-700">{l.updatedBy}</td>
                  <td className="py-2.5 px-4">
                    <div className="text-slate-700">{l.remarks}</div>
                    <div className="text-[11px] text-slate-400 tabular-nums">{l.timestamp}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEPS 19–24: SCHEMA, API, RBAC, WORKFLOW & CHECKLIST
 * ===================================================================== */
export function PlacementSchemaApiTab() {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-800">Complete 10-Step Placement Workflow</h3>
        <div className="flex flex-wrap items-center gap-2">
          {PLACEMENT_WORKFLOW_STEPS.map((st, idx) => (
            <React.Fragment key={st}>
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800">
                <span className="text-blue-600 mr-1 tabular-nums">{idx + 1}.</span>{st}
              </div>
              {idx < PLACEMENT_WORKFLOW_STEPS.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-blue-600" /> Reference Database Schema (13 Tables)
          </div>
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-100">
              {PLACEMENT_DB_TABLES.map((t) => (
                <tr key={t.name}>
                  <td className="py-2 px-4 font-mono text-[11px] font-semibold text-blue-700">{t.name}</td>
                  <td className="py-2 px-4 text-slate-600">{t.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/60">
            <div className="text-[11px] font-bold text-slate-700 mb-1.5">Core Fields on `placements` ({PLACEMENT_CORE_FIELDS.length})</div>
            <div className="flex flex-wrap gap-1.5">
              {PLACEMENT_CORE_FIELDS.map((f) => (
                <span key={f} className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-700">{f}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-blue-600" /> Role-Based Permissions Matrix
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-3">Feature</th>
                  <th className="py-2 px-2">Admin</th>
                  <th className="py-2 px-2">Recruiter</th>
                  <th className="py-2 px-2">Manager</th>
                  <th className="py-2 px-2">Finance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PLACEMENT_RBAC_MATRIX.map((r) => (
                  <tr key={r.feature}>
                    <td className="py-2 px-3 font-semibold text-slate-800">{r.feature}</td>
                    <td className="py-2 px-2 text-emerald-700 font-semibold">{r.admin}</td>
                    <td className="py-2 px-2 text-slate-600">{r.recruiter}</td>
                    <td className="py-2 px-2 text-slate-600">{r.manager}</td>
                    <td className="py-2 px-2 text-slate-600">{r.finance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-bold text-slate-800">20-Step Implementation Checklist</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-slate-600">
              {PLACEMENT_IMPLEMENTATION_CHECKLIST.map((item, idx) => (
                <div key={item} className="truncate"><span className="text-emerald-600 font-bold mr-1">✓</span>{idx + 1}. {item}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
          REST API Endpoints Reference ({PLACEMENT_API_ENDPOINTS.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr><th className="py-2 px-4">Group</th><th className="py-2 px-3">Method</th><th className="py-2 px-4">Endpoint</th><th className="py-2 px-4">Description</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PLACEMENT_API_ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`}>
                  <td className="py-2 px-4 font-semibold text-slate-700">{ep.group}</td>
                  <td className="py-2 px-3">
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${ep.method === 'GET' ? 'bg-emerald-50 text-emerald-700' : ep.method === 'POST' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                      {ep.method}
                    </span>
                  </td>
                  <td className="py-2 px-4 font-mono text-[11px] text-slate-800">{ep.path}</td>
                  <td className="py-2 px-4 text-slate-600">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
