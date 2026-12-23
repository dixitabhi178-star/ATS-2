import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Download,
  Eye,
  Plus,
  Search,
} from 'lucide-react';
import {
  InterviewRecord,
  OfferRecord,
  PlacementRecord,
  SalesDeal,
  SalesLead,
  SubmissionRecord,
} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {
  exportCsv,
  Modal,
  PageHeader,
  StatusText,
  statusTone,
} from '../shared/UIPrimitives';
import {
  AuditLogModal,
  CrmDetailModal,
  CrmToolbar,
  exportPdfPrint,
  MiniKpiRow,
  PaginationBar,
} from './SalesShared';
import {SubmissionCandidateProfileView} from './SubmissionCandidateProfileView';
import {
  COMMON_SUBMISSION_STATUSES,
  getSalesSubmissionStatusLabel,
  getSubmissionStatusMeta,
  isAwaitingSalesApproval,
  normalizeSubmissionStatus,
} from '../../utils/submissionWorkflow';
import {InterviewUpdateModal} from './InterviewUpdateModal';
import {
  getInterviewScopeLabel,
  getInterviewStatusMeta,
  INTERVIEW_ACTION_MENU,
  INTERVIEW_STATUSES,
  InterviewActionTab,
} from '../../utils/interviewWorkflow';
import {
  filterSalesClients,
  filterSalesDeals,
  filterSalesInterviews,
  filterSalesJobs,
  filterSalesLeads,
  filterSalesOffers,
  filterSalesPlacements,
  filterSalesSubmissions,
} from '../../utils/salesAccessControl';

const PAGE_SIZE = 8;

const moneyFmt = (n: number) => `$${Math.round(n || 0).toLocaleString()}`;

/* =====================================================================
 * 6. ALL SUBMISSIONS
 * ===================================================================== */
const SUBMISSION_STATUSES: SubmissionRecord['status'][] = COMMON_SUBMISSION_STATUSES.map(
  (s) => s.value
);

export function AllSubmissionsSalesPage() {
  const {
    submissions: allSubmissions,
    candidates: allCandidates,
    requirements: allRequirements,
    clients: allClients,
    managedUsers,
    currentUser,
    accessProfile,
    addSubmission,
    updateSubmission,
    deleteSubmission,
    updateSubmissionStatus,
    openCandidateModal,
    notify,
  } = useAts();
  const authorizedClients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const requirements = useMemo(
    () => filterSalesJobs(allRequirements, authorizedClients, accessProfile.salesScope),
    [allRequirements, authorizedClients, accessProfile.salesScope]
  );
  const submissions = useMemo(
    () => filterSalesSubmissions(allSubmissions, authorizedClients, requirements, accessProfile.salesScope),
    [allSubmissions, authorizedClients, requirements, accessProfile.salesScope]
  );
  const candidates = useMemo(() => {
    if (accessProfile.isAdmin) return allCandidates;
    const subCandIds = new Set(submissions.map((s) => s.candidateId));
    return allCandidates.filter((c) => subCandIds.has(c.id));
  }, [allCandidates, submissions, accessProfile.isAdmin]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('date');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [auditOpen, setAuditOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<SubmissionRecord | null>(null);
  const [detailAction, setDetailAction] = useState<
    'approve' | 'history' | 'resume' | 'job' | 'candidate' | null
  >(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    candidateId: '',
    candidateName: '',
    reqId: '',
    payRate: '$85/hr',
    billRate: '$118/hr',
    expectedSalary: '$165,000',
    offeredSalary: '',
    experienceYears: '7',
    skills: 'React, TypeScript, AWS',
    resumeAttachment: 'Resume_2026.pdf',
    visa: 'US Citizen',
    status: 'Submitted to Sales' as SubmissionRecord['status'],
    feedback: '',
    rejectionReason: '',
    rtrSigned: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = submissions.filter((s) => {
      if (statusFilter !== 'All') {
        const normalized = normalizeSubmissionStatus(s.status);
        if (statusFilter === 'Pending Sales Review') {
          if (normalized !== 'Pending Approval' && normalized !== 'Pending Sales Review') {
            return false;
          }
        } else if (normalized !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return [
        s.submissionCode,
        s.candidateName,
        s.reqCode,
        s.reqTitle,
        s.client,
        s.recruiter,
        (s.skills || []).join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.candidateName.localeCompare(b.candidateName);
      if (sortBy === 'client') return a.client.localeCompare(b.client);
      return (b.submittedAt || '').localeCompare(a.submittedAt || '');
    });
  }, [submissions, search, statusFilter, sortBy]);

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => {
    const firstCand = candidates[0];
    const firstReq = requirements[0];
    setEditingId(null);
    setForm({
      candidateId: firstCand?.id || '',
      candidateName: firstCand?.name || '',
      reqId: firstReq?.id || '',
      payRate: firstReq?.payRate || '$85/hr',
      billRate: firstReq?.billRate || '$118/hr',
      expectedSalary: '$165,000',
      offeredSalary: '',
      experienceYears: String(firstCand?.experienceYears || 7),
      skills: firstCand?.primarySkills?.join(', ') || 'TypeScript, React, Node.js',
      resumeAttachment: `${(firstCand?.name || 'Candidate').replace(/\s+/g, '_')}_Resume.pdf`,
      visa: firstCand?.workAuthorization || 'US Citizen',
      status: 'Submitted to Sales',
      feedback: '',
      rejectionReason: '',
      rtrSigned: true,
    });
    setFormOpen(true);
  };

  const openEdit = (s: SubmissionRecord) => {
    setEditingId(s.id);
    setForm({
      candidateId: s.candidateId,
      candidateName: s.candidateName,
      reqId: s.reqId,
      payRate: s.payRate,
      billRate: s.billRate,
      expectedSalary: s.expectedSalary || '',
      offeredSalary: s.offeredSalary || '',
      experienceYears: String(s.experienceYears ?? 6),
      skills: (s.skills || []).join(', '),
      resumeAttachment: s.resumeAttachment || '',
      visa: s.visa,
      status: s.status,
      feedback: s.feedback,
      rejectionReason: s.rejectionReason || '',
      rtrSigned: s.rtrSigned,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const req = requirements.find((r) => r.id === form.reqId);
    const cand = candidates.find((c) => c.id === form.candidateId);
    const name = cand?.name || form.candidateName.trim() || 'New Candidate';
    const skillsArr = form.skills
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean);

    if (editingId) {
      updateSubmission(editingId, {
        candidateName: name,
        reqId: req?.id || form.reqId,
        reqCode: req?.code || 'REQ',
        reqTitle: req?.title || 'Open Requirement',
        client: req?.client || 'Client Account',
        payRate: form.payRate,
        billRate: form.billRate,
        expectedSalary: form.expectedSalary,
        offeredSalary: form.offeredSalary,
        experienceYears: Number(form.experienceYears) || 0,
        skills: skillsArr,
        resumeAttachment: form.resumeAttachment,
        visa: form.visa,
        status: form.status,
        feedback: form.feedback,
        rejectionReason: form.rejectionReason,
        rtrSigned: form.rtrSigned,
      });
    } else {
      const code = `SUB-2026-${Math.floor(200 + Math.random() * 799)}`;
      addSubmission({
        id: `sub-${Date.now()}`,
        submissionCode: code,
        candidateId: form.candidateId || `cand-${Date.now()}`,
        candidateName: name,
        reqId: req?.id || '',
        reqCode: req?.code || 'REQ-NEW',
        reqTitle: req?.title || 'Staffing Role',
        client: req?.client || 'Client Account',
        recruiter: currentUser?.name || 'Recruiter',
        submittedAt: new Date().toISOString().slice(0, 10),
        payRate: form.payRate,
        billRate: form.billRate,
        expectedSalary: form.expectedSalary,
        offeredSalary: form.offeredSalary,
        experienceYears: Number(form.experienceYears) || 0,
        skills: skillsArr,
        resumeAttachment: form.resumeAttachment,
        visa: form.visa,
        status: form.status,
        feedback: form.feedback || 'Awaiting client screening review.',
        rejectionReason: form.rejectionReason,
        rtrSigned: form.rtrSigned,
        activityHistory: [
          {
            id: `sa-${Date.now()}`,
            text: `Submitted ${name} to ${req?.client || 'Client'}`,
            by: currentUser?.name || 'Sales',
            at: 'Just now',
          },
        ],
      });
    }
    setFormOpen(false);
  };

  const handleBulkDelete = () => {
    selectedIds.forEach((id) => deleteSubmission(id));
    setSelectedIds([]);
  };

  const toggleAll = () => {
    if (selectedIds.length === paginated.length) setSelectedIds([]);
    else setSelectedIds(paginated.map((s) => s.id));
  };

  const exportRows = () =>
    filtered.map((s) => ({
      'Submission ID': s.submissionCode || s.id,
      Candidate: s.candidateName,
      'Candidate ID': s.candidateId,
      Requirement: `${s.reqCode} ${s.reqTitle}`,
      Client: s.client,
      Recruiter: s.recruiter,
      'Submission Date': s.submittedAt,
      'Pay / Bill': `${s.payRate} / ${s.billRate}`,
      'Expected Salary': s.expectedSalary || '',
      'Offered Salary': s.offeredSalary || '',
      Experience: s.experienceYears ?? '',
      Status: s.status,
      Feedback: s.feedback,
    }));

  const countByStatus = (target: SubmissionRecord['status']) =>
    submissions.filter((s) => normalizeSubmissionStatus(s.status) === target).length;

  const pendingSalesReviewCount = submissions.filter((s) => {
    const n = normalizeSubmissionStatus(s.status);
    return n === 'Pending Approval' || n === 'Pending Sales Review';
  }).length;
  const submittedToSalesCount = countByStatus('Submitted to Sales');
  const submittedToClientCount = countByStatus('Submitted to Client');
  const submittedToEndClientCount = countByStatus('Submitted to End Client');
  const infoReqCount = countByStatus('Information Requested');
  const interviewSchedCount = countByStatus('Interview Scheduled');
  const selectedCount = countByStatus('Selected');
  const rejectedCount = countByStatus('Rejected');
  const onHoldCount = countByStatus('On Hold');

  const activeDetailSubmission = detailItem
    ? submissions.find((s) => s.id === detailItem.id) || detailItem
    : null;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              All Submissions &amp; Client Submissions
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Review recruiter submissions (Submitted to Sales / Pending Sales Review), verify resume &amp; job details, and approve to submit to client.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, candidate, job, recruiter..."
                className="w-64 sm:w-72 pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <select
              aria-label="Filter submission status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="All">All Statuses</option>
              {SUBMISSION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {id: 'All', label: `All (${submissions.length})`, activeCls: 'bg-slate-900 text-white', idleCls: 'bg-slate-100 text-slate-700 hover:bg-slate-200'},
              {id: 'Submitted to Sales', label: `Submitted to Sales (${submittedToSalesCount})`, activeCls: 'bg-blue-600 text-white', idleCls: 'bg-blue-50 text-blue-700 hover:bg-blue-100'},
              {id: 'Pending Sales Review', label: `Pending Sales Review (${pendingSalesReviewCount})`, activeCls: 'bg-amber-600 text-white', idleCls: 'bg-amber-50 text-amber-800 hover:bg-amber-100'},
              {id: 'Submitted to Client', label: `Submitted to Client (${submittedToClientCount})`, activeCls: 'bg-teal-600 text-white', idleCls: 'bg-teal-50 text-teal-700 hover:bg-teal-100'},
              {id: 'Submitted to End Client', label: `Submitted to End Client (${submittedToEndClientCount})`, activeCls: 'bg-sky-700 text-white', idleCls: 'bg-sky-50 text-sky-800 hover:bg-sky-100'},
              {id: 'Information Requested', label: `Info Requested (${infoReqCount})`, activeCls: 'bg-orange-600 text-white', idleCls: 'bg-orange-50 text-orange-700 hover:bg-orange-100'},
              {id: 'Interview Scheduled', label: `Interview Scheduled (${interviewSchedCount})`, activeCls: 'bg-violet-600 text-white', idleCls: 'bg-violet-50 text-violet-700 hover:bg-violet-100'},
              {id: 'Selected', label: `Selected (${selectedCount})`, activeCls: 'bg-emerald-700 text-white', idleCls: 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'},
              {id: 'On Hold', label: `On Hold (${onHoldCount})`, activeCls: 'bg-slate-700 text-white', idleCls: 'bg-slate-100 text-slate-700 hover:bg-slate-200'},
              {id: 'Rejected', label: `Rejected (${rejectedCount})`, activeCls: 'bg-rose-600 text-white', idleCls: 'bg-rose-50 text-rose-700 hover:bg-rose-100'},
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setStatusFilter(chip.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === chip.id ? chip.activeCls : chip.idleCls
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1120px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Submission ID</th>
                <th className="py-3.5 px-4">Candidate Name</th>
                <th className="py-3.5 px-4">Job Title</th>
                <th className="py-3.5 px-4">Client Name</th>
                <th className="py-3.5 px-4">Recruiter</th>
                <th className="py-3.5 px-4">Submitted By (Sales)</th>
                <th className="py-3.5 px-4">Submission Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Resume</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                paginated.map((s) => {
                  const cand = candidates.find((c) => c.id === s.candidateId);
                  const statusMeta = getSubmissionStatusMeta(s.status);
                  const salesStatusLabel = getSalesSubmissionStatusLabel(s.status);
                  const canApproveForClient = isAwaitingSalesApproval(s.status);
                  const isSubmittedToClient =
                    normalizeSubmissionStatus(s.status) === 'Submitted to Client' ||
                    normalizeSubmissionStatus(s.status) === 'Submitted to End Client';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5 font-mono font-semibold text-blue-700 whitespace-nowrap">
                        {s.submissionCode || s.id.toUpperCase()}
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{s.candidateName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {cand?.location || s.location || '—'} · {s.experienceYears ?? cand?.experienceYears ?? 0} years
                        </div>
                      </td>
                      <td className="py-4 px-4 font-medium text-slate-800">{s.reqTitle}</td>
                      <td className="py-4 px-4 text-slate-700">{s.client}</td>
                      <td className="py-4 px-4 text-slate-700">{s.recruiter}</td>
                      <td className="py-4 px-4 text-slate-700">
                        {s.submittedBySales || (canApproveForClient ? 'Pending Approval' : currentUser?.name || 'Sales Team')}
                      </td>
                      <td className="py-4 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                        {s.submittedAt}
                      </td>
                      <td className="py-4 px-4">
                        <div className="space-y-1">
                          <span
                            title={statusMeta.description}
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${statusMeta.badgeClass}`}
                          >
                            {salesStatusLabel}
                          </span>
                          {s.pendingVerificationType && (
                            <div className="text-[10px] font-semibold text-amber-700 whitespace-nowrap">
                              Awaiting Verification
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setDetailAction('resume');
                              setDetailItem(s);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" /> Review Resume
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              exportCsv(`${s.candidateName.replace(/\s+/g, '_')}_resume.csv`, [
                                {
                                  Candidate: s.candidateName,
                                  Role: s.reqTitle,
                                  File: s.resumeAttachment || `${s.candidateName}_Resume.pdf`,
                                  Skills: (s.skills || []).join(', '),
                                },
                              ]);
                              notify(`Downloaded ${s.resumeAttachment || 'resume'}`, 'success');
                            }}
                            title="Download Resume"
                            className="p-1.5 text-teal-700 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setDetailAction('candidate');
                              setDetailItem(s);
                            }}
                            className="px-2.5 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            View Candidate
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDetailAction('job');
                              setDetailItem(s);
                            }}
                            className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                          >
                            Job &amp; Client
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDetailAction('history');
                              setDetailItem(s);
                            }}
                            className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                          >
                            History
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDetailAction('approve');
                              setDetailItem(s);
                            }}
                            disabled={isSubmittedToClient}
                            className="px-3 py-1.5 text-[11px] font-semibold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-55 disabled:cursor-not-allowed rounded-lg transition-colors"
                          >
                            {isSubmittedToClient
                              ? normalizeSubmissionStatus(s.status) === 'Submitted to End Client'
                                ? 'Submitted to End Client'
                                : 'Submitted to Client'
                              : canApproveForClient
                              ? 'Approve Candidate (Submit to Client)'
                              : 'Approve Candidate'}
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
        {filtered.length > PAGE_SIZE && (
          <PaginationBar
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Submission Details Modal Overlay */}
      {activeDetailSubmission && (
        <SubmissionCandidateProfileView
          submission={activeDetailSubmission}
          initialAction={detailAction}
          onBack={() => {
            setDetailItem(null);
            setDetailAction(null);
          }}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Submission' : 'Add New Submission'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Candidate</span>
            <select
              value={form.candidateId}
              onChange={(e) => {
                const c = candidates.find((x) => x.id === e.target.value);
                setForm({
                  ...form,
                  candidateId: e.target.value,
                  candidateName: c?.name || '',
                  visa: c?.workAuthorization || form.visa,
                });
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.title})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Job Requirement</span>
            <select
              value={form.reqId}
              onChange={(e) => setForm({...form, reqId: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {requirements.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} — {r.title} ({r.client})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Pay Rate</span>
            <input
              value={form.payRate}
              onChange={(e) => setForm({...form, payRate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Bill Rate</span>
            <input
              value={form.billRate}
              onChange={(e) => setForm({...form, billRate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Expected Salary</span>
            <input
              value={form.expectedSalary}
              onChange={(e) => setForm({...form, expectedSalary: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Offered Salary</span>
            <input
              value={form.offeredSalary}
              onChange={(e) => setForm({...form, offeredSalary: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Experience (Years)</span>
            <input
              type="number"
              value={form.experienceYears}
              onChange={(e) => setForm({...form, experienceYears: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Status</span>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({...form, status: e.target.value as SubmissionRecord['status']})
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {SUBMISSION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-medium text-slate-700">Skills (comma separated)</span>
            <input
              value={form.skills}
              onChange={(e) => setForm({...form, skills: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Resume Attachment</span>
            <input
              value={form.resumeAttachment}
              onChange={(e) => setForm({...form, resumeAttachment: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Rejection Reason (if rejected)</span>
            <input
              value={form.rejectionReason}
              onChange={(e) => setForm({...form, rejectionReason: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-medium text-slate-700">Client Feedback</span>
            <textarea
              rows={2}
              value={form.feedback}
              onChange={(e) => setForm({...form, feedback: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
            >
              {editingId ? 'Save Changes' : 'Create Submission'}
            </button>
          </div>
        </form>
      </Modal>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * 7. INTERVIEWS
 * ===================================================================== */
export function InterviewsSalesPage() {
  const {
    interviews: allInterviews,
    candidates: allCandidates,
    requirements: allRequirements,
    submissions: allSubmissions,
    clients: allClients,
    managedUsers,
    currentUser,
    accessProfile,
    addInterview,
    updateInterview,
    deleteInterview,
    notify,
  } = useAts();
  const authorizedClients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const requirements = useMemo(
    () => filterSalesJobs(allRequirements, authorizedClients, accessProfile.salesScope),
    [allRequirements, authorizedClients, accessProfile.salesScope]
  );
  const authorizedSubmissions = useMemo(
    () => filterSalesSubmissions(allSubmissions, authorizedClients, requirements, accessProfile.salesScope),
    [allSubmissions, authorizedClients, requirements, accessProfile.salesScope]
  );
  const interviews = useMemo(
    () => filterSalesInterviews(allInterviews, authorizedClients, authorizedSubmissions, accessProfile.salesScope),
    [allInterviews, authorizedClients, authorizedSubmissions, accessProfile.salesScope]
  );
  const candidates = useMemo(() => {
    if (accessProfile.isAdmin) return allCandidates;
    const subCandIds = new Set([
      ...authorizedSubmissions.map((s) => s.candidateId),
      ...interviews.map((i) => i.candidateId),
    ]);
    return allCandidates.filter((c) => subCandIds.has(c.id));
  }, [allCandidates, authorizedSubmissions, interviews, accessProfile.isAdmin]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('date');
  const [page, setPage] = useState(1);
  const [auditOpen, setAuditOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<InterviewRecord | null>(null);
  const [workspaceItemId, setWorkspaceItemId] = useState<string | null>(null);
  const [workspaceTab, setWorkspaceTab] = useState<InterviewActionTab>('next-round');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    candidateId: '',
    reqCode: '',
    reqTitle: '',
    client: '',
    round: 'L1 Technical',
    date: new Date().toISOString().slice(0, 10),
    time: '11:00 AM EST',
    format: 'Zoom' as InterviewRecord['format'],
    meetingLink: 'https://zoom.us/j/8940221048',
    interviewer: '',
    status: 'Scheduled' as InterviewRecord['status'],
    selectionStatus: 'Pending' as NonNullable<InterviewRecord['selectionStatus']>,
    technicalRating: '4',
    communicationRating: '4',
    overallRating: '4',
    nextInterviewDate: '',
    feedback: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = interviews.filter((i) => {
      if (statusFilter !== 'All' && i.status !== statusFilter) return false;
      if (!q) return true;
      return [i.interviewCode, i.candidateName, i.client, i.reqTitle, i.interviewer, i.round]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) =>
      sortBy === 'name'
        ? a.candidateName.localeCompare(b.candidateName)
        : (b.date || '').localeCompare(a.date || '')
    );
  }, [interviews, search, statusFilter, sortBy]);

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => {
    const firstCand = candidates[0];
    const firstReq = requirements[0];
    setEditingId(null);
    setForm({
      candidateId: firstCand?.id || '',
      reqCode: firstReq?.code || '',
      reqTitle: firstReq?.title || '',
      client: firstReq?.client || '',
      round: 'L1 Technical',
      date: new Date().toISOString().slice(0, 10),
      time: '02:00 PM EST',
      format: 'Zoom',
      meetingLink: 'https://zoom.us/j/8940221048',
      interviewer: 'Hiring Panel',
      status: 'Scheduled',
      selectionStatus: 'Pending',
      technicalRating: '4',
      communicationRating: '4',
      overallRating: '4',
      nextInterviewDate: '',
      feedback: '',
    });
    setFormOpen(true);
  };

  const openEdit = (it: InterviewRecord) => {
    setEditingId(it.id);
    setForm({
      candidateId: it.candidateId,
      reqCode: it.reqCode,
      reqTitle: it.reqTitle,
      client: it.client,
      round: it.round,
      date: it.date,
      time: it.time,
      format: it.format,
      meetingLink: it.meetingLink || '',
      interviewer: it.interviewer,
      status: it.status,
      selectionStatus: it.selectionStatus || 'Pending',
      technicalRating: String(it.technicalRating ?? 4),
      communicationRating: String(it.communicationRating ?? 4),
      overallRating: String(it.overallRating ?? 4),
      nextInterviewDate: it.nextInterviewDate || '',
      feedback: it.feedback,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cand = candidates.find((c) => c.id === form.candidateId);
    const payload: Partial<InterviewRecord> = {
      candidateId: form.candidateId,
      candidateName: cand?.name || 'Candidate',
      reqCode: form.reqCode,
      reqTitle: form.reqTitle,
      client: form.client,
      round: form.round,
      date: form.date,
      time: form.time,
      format: form.format,
      meetingLink: form.meetingLink,
      interviewer: form.interviewer,
      recruiterName: currentUser?.name || 'Sales Exec',
      status: form.status,
      selectionStatus: form.selectionStatus,
      technicalRating: Number(form.technicalRating) || 0,
      communicationRating: Number(form.communicationRating) || 0,
      overallRating: Number(form.overallRating) || 0,
      nextInterviewDate: form.nextInterviewDate,
      feedback: form.feedback,
      outcome:
        form.selectionStatus === 'Selected'
          ? 'Passed'
          : form.selectionStatus === 'Rejected'
          ? 'Rejected'
          : form.selectionStatus === 'On Hold'
          ? 'Hold'
          : 'Pending',
    };
    if (editingId) {
      updateInterview(editingId, payload);
    } else {
      addInterview({
        id: `int-${Date.now()}`,
        interviewCode: `INT-2026-${Math.floor(100 + Math.random() * 899)}`,
        ...(payload as Omit<InterviewRecord, 'id'>),
        activityHistory: [
          {
            id: `ia-${Date.now()}`,
            text: `Scheduled ${form.round} interview`,
            by: currentUser?.name || 'Sales',
            at: 'Just now',
          },
        ],
      });
    }
    setFormOpen(false);
  };

  const countByIvStatus = (st: string) =>
    interviews.filter((i) => {
      if (st === 'Selected') return i.status === 'Selected' || i.selectionStatus === 'Selected' || i.outcome === 'Passed';
      if (st === 'Rejected') return i.status === 'Rejected' || i.selectionStatus === 'Rejected' || i.outcome === 'Rejected';
      return i.status === st;
    }).length;

  const displayInterviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = interviews.filter((i) => {
      if (statusFilter !== 'All') {
        if (statusFilter === 'Selected') {
          if (i.status !== 'Selected' && i.selectionStatus !== 'Selected' && i.outcome !== 'Passed') {
            return false;
          }
        } else if (statusFilter === 'Rejected') {
          if (i.status !== 'Rejected' && i.selectionStatus !== 'Rejected' && i.outcome !== 'Rejected') {
            return false;
          }
        } else if (i.status !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return [i.interviewCode, i.candidateName, i.client, i.reqTitle, i.interviewer, i.round]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
    return [...list].sort((a, b) =>
      sortBy === 'name'
        ? a.candidateName.localeCompare(b.candidateName)
        : (b.date || '').localeCompare(a.date || '')
    );
  }, [interviews, search, statusFilter, sortBy]);

  const activeWorkspaceInterview = workspaceItemId
    ? interviews.find((i) => i.id === workspaceItemId) || null
    : null;

  const openWorkspace = (it: InterviewRecord, initialTab: InterviewActionTab) => {
    setOpenMenuId(null);
    setWorkspaceItemId(it.id);
    setWorkspaceTab(initialTab);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Interviews
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                {getInterviewScopeLabel(currentUser?.id)}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Sales interview tracker — record confirmations, schedule updates, client/candidate feedback, no-shows, and full activity history.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, candidate, job, recruiter..."
                className="w-64 sm:w-72 pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <select
              aria-label="Filter interview status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="All">All Statuses</option>
              {INTERVIEW_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.value}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {id: 'All', label: `All (${interviews.length})`, activeCls: 'bg-slate-900 text-white', idleCls: 'bg-slate-100 text-slate-700 hover:bg-slate-200'},
              {id: 'Scheduled', label: `Scheduled (${countByIvStatus('Scheduled')})`, activeCls: 'bg-indigo-600 text-white', idleCls: 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'},
              {id: 'Confirmed', label: `Confirmed (${countByIvStatus('Confirmed')})`, activeCls: 'bg-emerald-600 text-white', idleCls: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'},
              {id: 'Reschedule Requested', label: `Reschedule Req (${countByIvStatus('Reschedule Requested')})`, activeCls: 'bg-amber-600 text-white', idleCls: 'bg-amber-50 text-amber-800 hover:bg-amber-100'},
              {id: 'Completed', label: `Completed (${countByIvStatus('Completed')})`, activeCls: 'bg-sky-600 text-white', idleCls: 'bg-sky-50 text-sky-700 hover:bg-sky-100'},
              {id: 'Feedback Pending', label: `Feedback Pending (${countByIvStatus('Feedback Pending')})`, activeCls: 'bg-purple-600 text-white', idleCls: 'bg-purple-50 text-purple-700 hover:bg-purple-100'},
              {id: 'Selected', label: `Selected (${countByIvStatus('Selected')})`, activeCls: 'bg-emerald-700 text-white', idleCls: 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'},
              {id: 'Rejected', label: `Rejected (${countByIvStatus('Rejected')})`, activeCls: 'bg-rose-600 text-white', idleCls: 'bg-rose-50 text-rose-700 hover:bg-rose-100'},
              {id: 'No Show', label: `No Show (${countByIvStatus('No Show')})`, activeCls: 'bg-red-700 text-white', idleCls: 'bg-red-50 text-red-700 hover:bg-red-100'},
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setStatusFilter(chip.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                statusFilter === chip.id ? chip.activeCls : chip.idleCls
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[820px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Candidate &amp; Job</th>
                <th className="py-3.5 px-4">Current Round</th>
                <th className="py-3.5 px-4">Interview Date</th>
                <th className="py-3.5 px-4">Interview Status</th>
                <th className="py-3.5 px-4">Result</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayInterviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                displayInterviews
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((it, rowIdx, pageRows) => {
                    const flipMenuUp = pageRows.length > 2 && rowIdx >= pageRows.length - 2;
                    const resultLabel =
                      it.selectionStatus && it.selectionStatus !== 'Pending'
                        ? it.selectionStatus
                        : it.outcome || 'Pending';
                    return (
                      <tr key={it.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-4 px-5">
                          <div className="font-bold text-slate-900">{it.candidateName}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {it.reqTitle} · {it.client}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-slate-900">{it.round}</div>
                          <div className="text-[11px] font-mono text-indigo-600 mt-0.5">
                            {it.interviewCode || it.id}
                          </div>
                        </td>
                        <td className="py-4 px-4 tabular-nums text-slate-700 whitespace-nowrap">
                          <div className="font-semibold">{it.date}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{it.time}</div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="space-y-1">
                            <span
                              title={getInterviewStatusMeta(it.status).description}
                              className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${getInterviewStatusMeta(it.status).badgeClass}`}
                            >
                              {it.status}
                            </span>
                            {it.pendingVerification && (
                              <div className="text-[10px] font-semibold text-amber-700 whitespace-nowrap">
                                Verification Pending
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border whitespace-nowrap ${
                              resultLabel === 'Selected' || resultLabel === 'Passed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : resultLabel === 'Rejected'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : resultLabel === 'On Hold' || resultLabel === 'Hold'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                          >
                            {resultLabel}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          <div className="relative inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDetailItem(it);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => openWorkspace(it, 'next-round')}
                              className="px-3 py-1.5 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                            >
                              Update Interview
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuId((prev) => (prev === it.id ? null : it.id))
                              }
                              className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                            >
                              Actions ▾
                            </button>
                            {openMenuId === it.id && (
                              <>
                                <div
                                  className="fixed inset-0 z-20"
                                  onClick={() => setOpenMenuId(null)}
                                />
                                <div
                                  className={`absolute right-0 z-30 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1 text-left ${
                                    flipMenuUp ? 'bottom-full mb-1' : 'top-full mt-1'
                                  }`}
                                >
                                  {INTERVIEW_ACTION_MENU.map((action) => (
                                    <button
                                      key={action.id}
                                      type="button"
                                      onClick={() => openWorkspace(it, action.id)}
                                      className="w-full px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 text-left"
                                    >
                                      {action.label}
                                    </button>
                                  ))}
                                </div>
                              </>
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
        {displayInterviews.length > PAGE_SIZE && (
          <PaginationBar
            page={page}
            totalItems={displayInterviews.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </div>

      {activeWorkspaceInterview && (
        <InterviewUpdateModal
          interview={activeWorkspaceInterview}
          initialTab={workspaceTab}
          onClose={() => setWorkspaceItemId(null)}
        />
      )}

      <CrmDetailModal
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem ? `${detailItem.candidateName} — ${detailItem.round}` : 'Interview Details'}
        subtitle={
          detailItem
            ? `${detailItem.interviewCode || detailItem.id} · ${detailItem.reqTitle} · ${detailItem.client}`
            : ''
        }
        fields={
          detailItem
            ? [
                {label: 'Interview Status', value: detailItem.status},
                {label: 'Date', value: detailItem.date},
                {label: 'Time', value: `${detailItem.time}${detailItem.timezone ? ` ${detailItem.timezone}` : ''}`},
                {label: 'Round', value: detailItem.round},
                {label: 'Mode / Format', value: detailItem.interviewMode || detailItem.format},
                {label: 'Interviewer', value: detailItem.interviewer || '—'},
                {label: 'Client POC', value: detailItem.clientPocName || '—'},
                {label: 'Assigned Recruiter', value: detailItem.recruiterName || '—'},
                {label: 'Selection Status', value: detailItem.selectionStatus || detailItem.outcome || 'Pending'},
                {label: 'Meeting Link / Location', value: detailItem.meetingLink || '—'},
                {label: 'Feedback', value: detailItem.feedback || '—'},
                ...(detailItem.remarks ? [{label: 'Remarks', value: detailItem.remarks}] : []),
              ]
            : []
        }
        activities={detailItem?.activityHistory}
      />

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Interview' : 'Schedule Interview'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Candidate</span>
            <select
              value={form.candidateId}
              onChange={(e) => setForm({...form, candidateId: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Client Name</span>
            <input
              value={form.client}
              onChange={(e) => setForm({...form, client: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Job Title</span>
            <input
              value={form.reqTitle}
              onChange={(e) => setForm({...form, reqTitle: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Interview Round</span>
            <input
              value={form.round}
              onChange={(e) => setForm({...form, round: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Date</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => setForm({...form, date: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Time</span>
            <input
              value={form.time}
              onChange={(e) => setForm({...form, time: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Mode</span>
            <select
              value={form.format}
              onChange={(e) =>
                setForm({...form, format: e.target.value as InterviewRecord['format']})
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(['Zoom', 'MS Teams', 'Phone', 'Onsite'] as const).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Location / Meeting Link</span>
            <input
              value={form.meetingLink}
              onChange={(e) => setForm({...form, meetingLink: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Interviewer</span>
            <input
              value={form.interviewer}
              onChange={(e) => setForm({...form, interviewer: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Status</span>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({...form, status: e.target.value as InterviewRecord['status']})
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {INTERVIEW_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.value}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2 grid grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Tech Rating (1–5)</span>
              <input
                type="number"
                min={1}
                max={5}
                value={form.technicalRating}
                onChange={(e) => setForm({...form, technicalRating: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Comm Rating (1–5)</span>
              <input
                type="number"
                min={1}
                max={5}
                value={form.communicationRating}
                onChange={(e) => setForm({...form, communicationRating: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium text-slate-700">Overall Rating (1–5)</span>
              <input
                type="number"
                min={1}
                max={5}
                value={form.overallRating}
                onChange={(e) => setForm({...form, overallRating: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </label>
          </div>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Selection Status</span>
            <select
              value={form.selectionStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  selectionStatus: e.target.value as NonNullable<
                    InterviewRecord['selectionStatus']
                  >,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(['Pending', 'Selected', 'Next Round', 'On Hold', 'Rejected'] as const).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Next Interview Date</span>
            <input
              type="date"
              value={form.nextInterviewDate}
              onChange={(e) => setForm({...form, nextInterviewDate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-medium text-slate-700">Interview Feedback</span>
            <textarea
              rows={2}
              value={form.feedback}
              onChange={(e) => setForm({...form, feedback: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
            >
              Save Interview
            </button>
          </div>
        </form>
      </Modal>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * 8. OFFER MANAGEMENT
 * ===================================================================== */
export function OfferManagementSalesPage() {
  const {
    offers: allOffers,
    candidates: allCandidates,
    requirements: allRequirements,
    submissions: allSubmissions,
    clients: allClients,
    managedUsers,
    currentUser,
    accessProfile,
    addOffer,
    updateOffer,
    deleteOffer,
    convertOfferToPlacement,
    notify,
  } = useAts();
  const authorizedClients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const requirements = useMemo(
    () => filterSalesJobs(allRequirements, authorizedClients, accessProfile.salesScope),
    [allRequirements, authorizedClients, accessProfile.salesScope]
  );
  const authorizedSubmissions = useMemo(
    () => filterSalesSubmissions(allSubmissions, authorizedClients, requirements, accessProfile.salesScope),
    [allSubmissions, authorizedClients, requirements, accessProfile.salesScope]
  );
  const offers = useMemo(
    () => filterSalesOffers(allOffers, authorizedClients, authorizedSubmissions, accessProfile.salesScope),
    [allOffers, authorizedClients, authorizedSubmissions, accessProfile.salesScope]
  );
  const candidates = useMemo(() => {
    if (accessProfile.isAdmin) return allCandidates;
    const subCandIds = new Set([
      ...authorizedSubmissions.map((s) => s.candidateId),
      ...offers.map((o) => o.candidateId),
    ]);
    return allCandidates.filter((c) => subCandIds.has(c.id));
  }, [allCandidates, authorizedSubmissions, offers, accessProfile.isAdmin]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [auditOpen, setAuditOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<OfferRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    candidateId: '',
    reqCode: '',
    reqTitle: '',
    offeredDesignation: '',
    client: '',
    offeredPayRate: '$90/hr',
    billRate: '$125/hr',
    expectedCtc: '$180,000',
    startDate: new Date().toISOString().slice(0, 10),
    offerExpiryDate: new Date().toISOString().slice(0, 10),
    noticePeriod: '2 weeks',
    offerLetterFile: 'Offer_Letter_2026.pdf',
    status: 'Extended' as OfferRecord['status'],
    approvalStatus: 'Approved' as NonNullable<OfferRecord['approvalStatus']>,
    candidateResponse: 'Awaiting' as NonNullable<OfferRecord['candidateResponse']>,
    negotiationDetails: '',
    rejectionReason: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offers.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!q) return true;
      return [o.offerCode, o.candidateName, o.client, o.reqTitle, o.offeredDesignation]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [offers, search, statusFilter]);

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAdd = () => {
    const c = candidates[0];
    const r = requirements[0];
    setEditingId(null);
    setForm({
      candidateId: c?.id || '',
      reqCode: r?.code || '',
      reqTitle: r?.title || '',
      offeredDesignation: r?.title || '',
      client: r?.client || '',
      offeredPayRate: '$90/hr',
      billRate: '$125/hr',
      expectedCtc: '$185,000',
      startDate: new Date().toISOString().slice(0, 10),
      offerExpiryDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      noticePeriod: '2 weeks',
      offerLetterFile: `Offer_${(c?.name || 'Candidate').replace(/\s+/g, '_')}.pdf`,
      status: 'Extended',
      approvalStatus: 'Pending Approval',
      candidateResponse: 'Awaiting',
      negotiationDetails: '',
      rejectionReason: '',
      notes: '',
    });
    setFormOpen(true);
  };

  const openEdit = (o: OfferRecord) => {
    setEditingId(o.id);
    setForm({
      candidateId: o.candidateId,
      reqCode: o.reqCode,
      reqTitle: o.reqTitle,
      offeredDesignation: o.offeredDesignation || o.reqTitle,
      client: o.client,
      offeredPayRate: o.offeredPayRate,
      billRate: o.billRate,
      expectedCtc: o.expectedCtc || '',
      startDate: o.startDate,
      offerExpiryDate: o.offerExpiryDate || '',
      noticePeriod: o.noticePeriod || '',
      offerLetterFile: o.offerLetterFile || '',
      status: o.status,
      approvalStatus: o.approvalStatus || 'Pending Approval',
      candidateResponse: o.candidateResponse || 'Awaiting',
      negotiationDetails: o.negotiationDetails || '',
      rejectionReason: o.rejectionReason || '',
      notes: o.notes,
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cand = candidates.find((c) => c.id === form.candidateId);
    const payNum = Number(form.offeredPayRate.replace(/[^0-9.]/g, '')) || 85;
    const billNum = Number(form.billRate.replace(/[^0-9.]/g, '')) || 120;
    const margin = Math.max(0, billNum - payNum);
    if (editingId) {
      updateOffer(editingId, {
        ...form,
        candidateName: cand?.name || 'Candidate',
        marginPerHour: margin,
      });
    } else {
      addOffer({
        id: `off-${Date.now()}`,
        offerCode: `OFF-2026-${Math.floor(100 + Math.random() * 899)}`,
        ...form,
        candidateName: cand?.name || 'Candidate',
        marginPerHour: margin,
        sentAt: new Date().toISOString().slice(0, 10),
      });
    }
    setFormOpen(false);
  };

  const activeOffersCount = offers.filter((o) => o.status !== 'Declined').length;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Offer Management (Selected Candidates)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Prepare, release, and track candidate offers. Only Offer Accepted candidates automatically move to Placements.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, candidate, job, recruiter..."
                className="w-64 sm:w-72 pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <select
              aria-label="Filter offer status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="All">All Statuses</option>
              <option value="Draft">Draft</option>
              <option value="Extended">Extended</option>
              <option value="Negotiating">Negotiating</option>
              <option value="Accepted">Accepted</option>
              <option value="Declined">Declined</option>
            </select>
          </div>
        </div>
        <div className="pt-3 border-t border-slate-100 text-xs font-medium text-slate-600 tabular-nums">
          Active Offers: {activeOffersCount}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[980px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Candidate &amp; Job</th>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Recruiter</th>
                <th className="py-3.5 px-4">Offered Salary &amp; Type</th>
                <th className="py-3.5 px-4">Joining &amp; Release Date</th>
                <th className="py-3.5 px-4">Offer Letter</th>
                <th className="py-3.5 px-4">Offer Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                paginated.map((o) => {
                  const req = requirements.find((r) => r.code === o.reqCode);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">{o.candidateName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {o.offeredDesignation || o.reqTitle}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-slate-700">{o.client}</td>
                      <td className="py-4 px-4 text-slate-700">
                        {req?.assignedRecruiter || 'Recruitment Team'}
                      </td>
                      <td className="py-4 px-4 tabular-nums">
                        <div className="font-semibold text-slate-900">{o.offeredPayRate}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {req?.employmentType || 'Full-Time'}
                        </div>
                      </td>
                      <td className="py-4 px-4 tabular-nums text-slate-600">
                        <div>Joining: {o.startDate}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">Released: {o.sentAt}</div>
                      </td>
                      <td className="py-4 px-4 text-indigo-700 font-medium">
                        {o.offerLetterFile || 'Offer_Letter.pdf'}
                      </td>
                      <td className="py-4 px-4">
                        <StatusText label={o.status} tone={statusTone(o.status)} />
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetailItem(o)}
                            className="px-3 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                          >
                            View Details
                          </button>
                          {o.status !== 'Accepted' && o.status !== 'Declined' && (
                            <button
                              type="button"
                              onClick={() => convertOfferToPlacement(o.id)}
                              className="px-3 py-1.5 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                            >
                              Accept &amp; Place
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
        {filtered.length > PAGE_SIZE && (
          <PaginationBar
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </div>

      {detailItem && (
        <CrmDetailModal
          open={!!detailItem}
          onClose={() => setDetailItem(null)}
          title={`${detailItem.candidateName} — Offer`}
          subtitle={`${detailItem.offerCode || detailItem.id} · ${detailItem.client}`}
          fields={[
            {label: 'Offer ID', value: detailItem.offerCode || detailItem.id},
            {label: 'Offered Designation', value: detailItem.offeredDesignation || detailItem.reqTitle},
            {label: 'Offered CTC / Rate', value: detailItem.offeredPayRate},
            {label: 'Expected CTC', value: detailItem.expectedCtc || '—'},
            {label: 'Bill Rate', value: detailItem.billRate},
            {label: 'Margin / hr', value: `$${detailItem.marginPerHour}/hr`},
            {label: 'Joining Date', value: detailItem.startDate},
            {label: 'Release Date', value: detailItem.sentAt},
            {label: 'Expiry Date', value: detailItem.offerExpiryDate || '—'},
            {label: 'Notice Period', value: detailItem.noticePeriod || '—'},
            {label: 'Approval Status', value: detailItem.approvalStatus || 'Pending Approval'},
            {label: 'Candidate Response', value: detailItem.candidateResponse || 'Awaiting'},
            {label: 'Acceptance Date', value: detailItem.acceptanceDate || '—'},
            {label: 'Negotiation Details', value: detailItem.negotiationDetails || '—'},
            {label: 'Rejection Reason', value: detailItem.rejectionReason || '—'},
          ]}
          notes={detailItem.notes}
          onSaveNote={(text) => {
            updateOffer(detailItem.id, {notes: text});
            setDetailItem({...detailItem, notes: text});
          }}
          attachments={
            detailItem.offerLetterFile
              ? [
                  {
                    id: 'off-doc',
                    name: detailItem.offerLetterFile,
                    type: 'Offer Letter',
                    uploadedAt: detailItem.sentAt,
                  },
                ]
              : []
          }
        />
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Offer' : 'Create New Offer'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Candidate</span>
            <select
              value={form.candidateId}
              onChange={(e) => setForm({...form, candidateId: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Client Name</span>
            <input
              value={form.client}
              onChange={(e) => setForm({...form, client: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Offered Designation</span>
            <input
              value={form.offeredDesignation}
              onChange={(e) => setForm({...form, offeredDesignation: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Offer Letter File</span>
            <input
              value={form.offerLetterFile}
              onChange={(e) => setForm({...form, offerLetterFile: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Offered CTC / Rate</span>
            <input
              value={form.offeredPayRate}
              onChange={(e) => setForm({...form, offeredPayRate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Bill Rate</span>
            <input
              value={form.billRate}
              onChange={(e) => setForm({...form, billRate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Joining Date</span>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({...form, startDate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Expiry Date</span>
            <input
              type="date"
              value={form.offerExpiryDate}
              onChange={(e) => setForm({...form, offerExpiryDate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Approval Status</span>
            <select
              value={form.approvalStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  approvalStatus: e.target.value as NonNullable<OfferRecord['approvalStatus']>,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(['Approved', 'Pending Approval', 'Revision Needed'] as const).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Offer Status</span>
            <select
              value={form.status}
              onChange={(e) => setForm({...form, status: e.target.value as OfferRecord['status']})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(['Draft', 'Extended', 'Negotiating', 'Accepted', 'Declined'] as const).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-medium text-slate-700">Negotiation Details / Notes</span>
            <textarea
              rows={2}
              value={form.negotiationDetails}
              onChange={(e) => setForm({...form, negotiationDetails: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
            >
              Save Offer
            </button>
          </div>
        </form>
      </Modal>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * 9. ALL PLACEMENTS
 * ===================================================================== */
export function AllPlacementsSalesPage() {
  const {
    placements: allPlacements,
    candidates: allCandidates,
    requirements: allRequirements,
    submissions: allSubmissions,
    clients: allClients,
    managedUsers,
    currentUser,
    accessProfile,
    addPlacement,
    updatePlacement,
    deletePlacement,
    notify,
  } = useAts();
  const authorizedClients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const authorizedJobs = useMemo(
    () => filterSalesJobs(allRequirements, authorizedClients, accessProfile.salesScope),
    [allRequirements, authorizedClients, accessProfile.salesScope]
  );
  const authorizedSubmissions = useMemo(
    () => filterSalesSubmissions(allSubmissions, authorizedClients, authorizedJobs, accessProfile.salesScope),
    [allSubmissions, authorizedClients, authorizedJobs, accessProfile.salesScope]
  );
  const placements = useMemo(
    () => filterSalesPlacements(allPlacements, authorizedClients, authorizedSubmissions, accessProfile.salesScope),
    [allPlacements, authorizedClients, authorizedSubmissions, accessProfile.salesScope]
  );
  const candidates = useMemo(() => {
    if (accessProfile.isAdmin) return allCandidates;
    const subCandIds = new Set([
      ...authorizedSubmissions.map((s) => s.candidateId),
      ...placements.map((p) => p.candidateId),
    ]);
    return allCandidates.filter((c) => subCandIds.has(c.id));
  }, [allCandidates, authorizedSubmissions, placements, accessProfile.isAdmin]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [auditOpen, setAuditOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<PlacementRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    candidateId: '',
    candidateName: '',
    reqCode: 'REQ-204',
    reqTitle: 'Senior Cloud Engineer',
    designation: 'Senior Cloud Engineer',
    client: '',
    recruiter: '',
    salesRep: currentUser?.name || '',
    startDate: new Date().toISOString().slice(0, 10),
    billRate: '125',
    payRate: '90',
    annualCtc: '187200',
    placementFee: '18000',
    contractMonths: '12',
    replacementPeriod: '90 days',
    guaranteePeriod: '90 days',
    invoiceStatus: 'Invoiced' as NonNullable<PlacementRecord['invoiceStatus']>,
    paymentStatus: 'Pending' as NonNullable<PlacementRecord['paymentStatus']>,
    placementStatus: 'Active' as NonNullable<PlacementRecord['placementStatus']>,
    replacementTracking: 'Within guarantee window — active',
    onboardingStatus: 'Completed' as PlacementRecord['onboardingStatus'],
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return placements.filter((p) => {
      const pStatus = p.placementStatus || 'Active';
      if (statusFilter !== 'All' && pStatus !== statusFilter) return false;
      if (!q) return true;
      return [p.placementCode, p.candidateName, p.client, p.reqTitle, p.salesRep, p.recruiter]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [placements, search, statusFilter]);

  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const totalBilling = placements.reduce((s, p) => s + p.billRate * 160 * p.contractMonths, 0);
  const totalMargin = placements.reduce((s, p) => s + (p.totalProjectedMargin || 0), 0);

  const openAdd = () => {
    const c = candidates[0];
    setEditingId(null);
    setForm({
      ...form,
      candidateId: c?.id || '',
      candidateName: c?.name || '',
      client: '',
    });
    setFormOpen(true);
  };

  const openEdit = (p: PlacementRecord) => {
    setEditingId(p.id);
    setForm({
      candidateId: p.candidateId,
      candidateName: p.candidateName,
      reqCode: p.reqCode,
      reqTitle: p.reqTitle,
      designation: p.designation || p.reqTitle,
      client: p.client,
      recruiter: p.recruiter,
      salesRep: p.salesRep,
      startDate: p.startDate,
      billRate: String(p.billRate),
      payRate: String(p.payRate),
      annualCtc: String(p.annualCtc || p.payRate * 2080),
      placementFee: String(p.placementFee || Math.round(p.spreadPerHour * 2000 * 0.2)),
      contractMonths: String(p.contractMonths),
      replacementPeriod: p.replacementPeriod || '90 days',
      guaranteePeriod: p.guaranteePeriod || '90 days',
      invoiceStatus: p.invoiceStatus || 'Not Invoiced',
      paymentStatus: p.paymentStatus || 'Pending',
      placementStatus: p.placementStatus || 'Active',
      replacementTracking: p.replacementTracking || '',
      onboardingStatus: p.onboardingStatus,
      notes: p.notes || '',
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const bill = Number(form.billRate) || 0;
    const pay = Number(form.payRate) || 0;
    const spread = Math.max(0, bill - pay);
    const months = Number(form.contractMonths) || 12;
    const cand = candidates.find((c) => c.id === form.candidateId);
    const payload: Partial<PlacementRecord> = {
      candidateId: form.candidateId,
      candidateName: cand?.name || form.candidateName || 'Candidate',
      reqCode: form.reqCode,
      reqTitle: form.reqTitle,
      designation: form.designation,
      client: form.client,
      recruiter: form.recruiter,
      salesRep: form.salesRep,
      startDate: form.startDate,
      billRate: bill,
      payRate: pay,
      annualCtc: Number(form.annualCtc) || pay * 2080,
      placementFee: Number(form.placementFee) || 0,
      spreadPerHour: spread,
      contractMonths: months,
      replacementPeriod: form.replacementPeriod,
      guaranteePeriod: form.guaranteePeriod,
      invoiceStatus: form.invoiceStatus,
      paymentStatus: form.paymentStatus,
      placementStatus: form.placementStatus,
      replacementTracking: form.replacementTracking,
      onboardingStatus: form.onboardingStatus,
      totalProjectedMargin: spread * 160 * months,
      notes: form.notes,
    };
    if (editingId) {
      updatePlacement(editingId, payload);
    } else {
      addPlacement({
        id: `plc-${Date.now()}`,
        placementCode: `PLC-2026-${Math.floor(100 + Math.random() * 899)}`,
        ...(payload as Omit<PlacementRecord, 'id'>),
      });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              All Placements (Offer Accepted &amp; Placed)
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Confirmed placements synchronized across Sales and Recruiter portals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, candidate, job, recruiter..."
                className="w-64 sm:w-72 pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
            <select
              aria-label="Filter placement status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Completed">Completed</option>
              <option value="Replaced">Replaced</option>
              <option value="Backed Out">Backed Out</option>
            </select>
          </div>
        </div>
        <div className="pt-3 border-t border-slate-100 text-xs font-medium text-slate-600 tabular-nums">
          Confirmed Placements: {placements.length}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[980px]">
            <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Candidate &amp; Job</th>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Recruiter</th>
                <th className="py-3.5 px-4">Joining &amp; Placement Date</th>
                <th className="py-3.5 px-4">Salary / Rate &amp; Type</th>
                <th className="py-3.5 px-4">Submission ID</th>
                <th className="py-3.5 px-4">Placement Status</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                paginated.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900">{p.candidateName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {p.designation || p.reqTitle}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-700">{p.client}</td>
                    <td className="py-4 px-4 text-slate-700">{p.recruiter}</td>
                    <td className="py-4 px-4 tabular-nums text-slate-600">
                      <div>Start: {p.startDate}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Term: {p.contractMonths} months
                      </div>
                    </td>
                    <td className="py-4 px-4 tabular-nums">
                      <div className="font-semibold text-slate-900">${p.billRate}/hr</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {moneyFmt(p.annualCtc || p.payRate * 2080)}
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono font-semibold text-indigo-700">
                      {p.placementCode || p.reqCode}
                    </td>
                    <td className="py-4 px-4">
                      <StatusText
                        label={p.placementStatus || 'Active'}
                        tone={statusTone(p.placementStatus || 'Active')}
                      />
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailItem(p)}
                        className="px-3 py-1.5 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > PAGE_SIZE && (
          <PaginationBar
            page={page}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        )}
      </div>

      {detailItem && (
        <CrmDetailModal
          open={!!detailItem}
          onClose={() => setDetailItem(null)}
          title={`${detailItem.candidateName} — Placement`}
          subtitle={`${detailItem.placementCode || detailItem.id} · ${detailItem.client}`}
          fields={[
            {label: 'Placement ID', value: detailItem.placementCode || detailItem.id},
            {label: 'Candidate ID', value: detailItem.candidateId},
            {label: 'Requirement', value: `${detailItem.reqCode} — ${detailItem.reqTitle}`},
            {label: 'Designation', value: detailItem.designation || detailItem.reqTitle},
            {label: 'Joining Date', value: detailItem.startDate},
            {label: 'Annual CTC', value: moneyFmt(detailItem.annualCtc || detailItem.payRate * 2080)},
            {label: 'Billing Amount / hr', value: `$${detailItem.billRate}/hr`},
            {label: 'Placement Fee', value: moneyFmt(detailItem.placementFee || 0)},
            {label: 'Projected Margin', value: moneyFmt(detailItem.totalProjectedMargin)},
            {label: 'Recruiter', value: detailItem.recruiter},
            {label: 'Sales Executive', value: detailItem.salesRep},
            {label: 'Replacement Period', value: detailItem.replacementPeriod || '90 days'},
            {label: 'Guarantee Period', value: detailItem.guaranteePeriod || '90 days'},
            {label: 'Invoice Status', value: detailItem.invoiceStatus || 'Invoiced'},
            {label: 'Payment Status', value: detailItem.paymentStatus || 'Pending'},
            {label: 'Replacement Tracking', value: detailItem.replacementTracking || 'None'},
          ]}
          notes={detailItem.notes}
          onSaveNote={(text) => {
            updatePlacement(detailItem.id, {notes: text});
            setDetailItem({...detailItem, notes: text});
          }}
          attachments={detailItem.documents || []}
          onAddAttachment={(name) => {
            const next = [
              ...(detailItem.documents || []),
              {
                id: `pdoc-${Date.now()}`,
                name,
                type: 'Placement Document',
                uploadedAt: new Date().toISOString().slice(0, 10),
              },
            ];
            updatePlacement(detailItem.id, {documents: next});
            setDetailItem({...detailItem, documents: next});
          }}
        />
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Placement' : 'Add New Placement'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Candidate</span>
            <select
              value={form.candidateId}
              onChange={(e) => {
                const c = candidates.find((x) => x.id === e.target.value);
                setForm({...form, candidateId: e.target.value, candidateName: c?.name || ''});
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Client Name</span>
            <input
              value={form.client}
              onChange={(e) => setForm({...form, client: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Designation</span>
            <input
              value={form.designation}
              onChange={(e) => setForm({...form, designation: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Joining Date</span>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({...form, startDate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Bill Rate ($/hr)</span>
            <input
              type="number"
              value={form.billRate}
              onChange={(e) => setForm({...form, billRate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Pay Rate ($/hr)</span>
            <input
              type="number"
              value={form.payRate}
              onChange={(e) => setForm({...form, payRate: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Invoice Status</span>
            <select
              value={form.invoiceStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  invoiceStatus: e.target.value as NonNullable<PlacementRecord['invoiceStatus']>,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(['Not Invoiced', 'Invoiced', 'Paid', 'Overdue'] as const).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Payment Status</span>
            <select
              value={form.paymentStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  paymentStatus: e.target.value as NonNullable<PlacementRecord['paymentStatus']>,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(['Pending', 'Partial', 'Paid'] as const).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Placement Status</span>
            <select
              value={form.placementStatus}
              onChange={(e) =>
                setForm({
                  ...form,
                  placementStatus: e.target.value as NonNullable<
                    PlacementRecord['placementStatus']
                  >,
                })
              }
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {(['Active', 'Completed', 'Replaced', 'Backed Out'] as const).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Replacement / Guarantee</span>
            <input
              value={form.replacementPeriod}
              onChange={(e) => setForm({...form, replacementPeriod: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
            >
              Save Placement
            </button>
          </div>
        </form>
      </Modal>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}

/* =====================================================================
 * 10. SALES PIPELINE
 * ===================================================================== */
const PIPELINE_STAGES: SalesDeal['stage'][] = [
  'New Leads',
  'Qualified',
  'Requirement Discussion',
  'Proposal Sent',
  'Negotiation',
  'Won Deals',
  'Lost Deals',
];

export function SalesPipelinePage() {
  const {
    deals: allDeals,
    leads: allLeads,
    clients: allClients,
    managedUsers,
    currentUser,
    accessProfile,
    addDeal,
    updateDeal,
    deleteDeal,
    updateDealStage,
    updateLeadStage,
    convertLeadToClient,
    notify,
  } = useAts();
  const authorizedClients = useMemo(
    () => filterSalesClients(allClients, currentUser, managedUsers),
    [allClients, currentUser, managedUsers]
  );
  const deals = useMemo(
    () => filterSalesDeals(allDeals, authorizedClients, accessProfile.salesScope),
    [allDeals, authorizedClients, accessProfile.salesScope]
  );
  const leads = useMemo(
    () => filterSalesLeads(allLeads, accessProfile.salesScope),
    [allLeads, accessProfile.salesScope]
  );
  const [view, setView] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');
  const [auditOpen, setAuditOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<SalesDeal | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    title: '',
    company: '',
    value: '180000',
    stage: 'New Leads' as SalesDeal['stage'],
    probability: '25',
    expectedClose: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    owner: currentUser?.name || 'Sophia Martinez',
    lostReason: '',
    notes: '',
  });

  const normalizedDeals = useMemo(() => {
    const mapLegacy = (s: SalesDeal['stage']): SalesDeal['stage'] => {
      if (s === 'Prospecting') return 'New Leads';
      if (s === 'Discovery') return 'Requirement Discussion';
      if (s === 'Proposal') return 'Proposal Sent';
      if (s === 'Closed Won') return 'Won Deals';
      return s;
    };
    const q = search.trim().toLowerCase();
    return deals
      .map((d) => ({...d, stage: mapLegacy(d.stage)}))
      .filter((d) =>
        q
          ? [d.title, d.company, d.owner, d.stage].join(' ').toLowerCase().includes(q)
          : true
      );
  }, [deals, search]);

  const totalPipeline = normalizedDeals
    .filter((d) => d.stage !== 'Lost Deals')
    .reduce((s, d) => s + d.value, 0);
  const weightedPipeline = normalizedDeals
    .filter((d) => d.stage !== 'Lost Deals')
    .reduce((s, d) => s + d.value * (d.probability / 100), 0);
  const wonValue = normalizedDeals
    .filter((d) => d.stage === 'Won Deals')
    .reduce((s, d) => s + d.value, 0);

  const openAdd = (stage: SalesDeal['stage'] = 'New Leads') => {
    setEditingId(null);
    setForm({
      title: '',
      company: '',
      value: '150000',
      stage,
      probability: '30',
      expectedClose: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      owner: currentUser?.name || 'Sophia Martinez',
      lostReason: '',
      notes: '',
    });
    setFormOpen(true);
  };

  const openEdit = (d: SalesDeal) => {
    setEditingId(d.id);
    setForm({
      title: d.title,
      company: d.company,
      value: String(d.value),
      stage: d.stage,
      probability: String(d.probability),
      expectedClose: d.expectedClose,
      owner: d.owner,
      lostReason: d.lostReason || '',
      notes: d.notes || '',
    });
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.company.trim()) return;
    if (editingId) {
      updateDeal(editingId, {
        title: form.title.trim(),
        company: form.company.trim(),
        value: Number(form.value) || 0,
        stage: form.stage,
        probability: Number(form.probability) || 0,
        expectedClose: form.expectedClose,
        owner: form.owner,
        lostReason: form.lostReason,
        notes: form.notes,
      });
    } else {
      addDeal({
        id: `deal-${Date.now()}`,
        title: form.title.trim(),
        company: form.company.trim(),
        value: Number(form.value) || 0,
        stage: form.stage,
        probability: Number(form.probability) || 0,
        expectedClose: form.expectedClose,
        owner: form.owner,
        lostReason: form.lostReason,
        notes: form.notes,
        activityHistory: [
          {
            id: `da-${Date.now()}`,
            text: `Opportunity added in ${form.stage}`,
            by: currentUser?.name || 'Sales',
            at: 'Just now',
          },
        ],
      });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">
          8-Stage Visual Sales Pipeline
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Move leads across stages; every stage change is logged and Converted leads auto-create Clients.
        </p>
      </div>

      <div className="overflow-x-auto pb-3">
        <div className="grid grid-flow-col auto-cols-[230px] gap-3.5 min-w-max">
          {(
            [
              {
                key: 'New' as SalesLead['stage'],
                label: '1. New Lead',
                next: 'Contacted' as SalesLead['stage'],
                nextLabel: 'Contacted',
                headerClass: 'bg-slate-50 border-slate-200 text-slate-800',
              },
              {
                key: 'Contacted' as SalesLead['stage'],
                label: '2. Contacted',
                next: 'Qualified' as SalesLead['stage'],
                nextLabel: 'Qualified',
                headerClass: 'bg-sky-50 border-sky-200 text-sky-800',
              },
              {
                key: 'Qualified' as SalesLead['stage'],
                label: '3. Qualified',
                next: 'Meeting Scheduled' as SalesLead['stage'],
                nextLabel: 'Meeting Scheduled',
                headerClass: 'bg-indigo-50 border-indigo-200 text-indigo-800',
              },
              {
                key: 'Meeting Scheduled' as SalesLead['stage'],
                label: '4. Meeting Scheduled',
                next: 'Proposal Sent' as SalesLead['stage'],
                nextLabel: 'Proposal Sent',
                headerClass: 'bg-purple-50 border-purple-200 text-purple-800',
              },
              {
                key: 'Proposal Sent' as SalesLead['stage'],
                label: '5. Proposal Sent',
                next: 'Negotiation' as SalesLead['stage'],
                nextLabel: 'Negotiation',
                headerClass: 'bg-amber-50 border-amber-200 text-amber-800',
              },
              {
                key: 'Negotiation' as SalesLead['stage'],
                label: '6. Negotiation',
                next: 'Converted' as SalesLead['stage'],
                nextLabel: 'Client Won / Converted',
                headerClass: 'bg-orange-50 border-orange-200 text-orange-800',
              },
              {
                key: 'Converted' as SalesLead['stage'],
                label: '7. Client Won / Converted',
                next: null,
                nextLabel: '',
                headerClass: 'bg-emerald-50 border-emerald-200 text-emerald-800',
              },
              {
                key: 'Lost' as SalesLead['stage'],
                label: '8. Lost',
                next: null,
                nextLabel: '',
                headerClass: 'bg-rose-50 border-rose-200 text-rose-800',
              },
            ] as const
          ).map((col) => {
            const colLeads = leads.filter((l) => {
              if (col.key === 'Lost') return l.stage === 'Lost' || l.stage === 'Disqualified';
              return l.stage === col.key;
            });
            return (
              <div
                key={col.key}
                className="bg-slate-50/60 border border-slate-200/80 rounded-2xl p-2.5 flex flex-col min-h-[420px]"
              >
                <div
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-bold mb-2.5 ${col.headerClass}`}
                >
                  <span className="truncate">{col.label}</span>
                  <span className="px-2 py-0.5 bg-white rounded-md text-[11px] font-bold tabular-nums shadow-2xs shrink-0">
                    {colLeads.length}
                  </span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1.5 shadow-2xs hover:border-emerald-300 transition-colors"
                    >
                      <div className="text-xs font-bold text-slate-900">{lead.companyName}</div>
                      <div className="text-[11px] text-slate-500">{lead.contactName}</div>
                      <div className="text-xs font-bold text-emerald-700 tabular-nums pt-0.5">
                        {moneyFmt(lead.estimatedValue)}
                      </div>
                      <div className="text-[11px] text-slate-400">Rep: {lead.owner}</div>
                      {col.next && (
                        <button
                          type="button"
                          onClick={() => {
                            if (col.next === 'Converted') {
                              convertLeadToClient(lead.id);
                            } else {
                              updateLeadStage(lead.id, col.next);
                            }
                          }}
                          className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-[11px] font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors text-center leading-tight"
                        >
                          <ArrowRight className="w-3 h-3 shrink-0" />
                          <span>Move → {col.nextLabel}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {detailItem && (
        <CrmDetailModal
          open={!!detailItem}
          onClose={() => setDetailItem(null)}
          title={detailItem.title}
          subtitle={`${detailItem.company} · ${detailItem.stage}`}
          fields={[
            {label: 'Opportunity Name', value: detailItem.title},
            {label: 'Client Name', value: detailItem.company},
            {label: 'Deal Stage', value: detailItem.stage},
            {label: 'Deal Value', value: moneyFmt(detailItem.value)},
            {label: 'Probability', value: `${detailItem.probability}%`},
            {
              label: 'Weighted Value',
              value: moneyFmt(detailItem.value * (detailItem.probability / 100)),
            },
            {label: 'Expected Close', value: detailItem.expectedClose},
            {label: 'Sales Owner', value: detailItem.owner},
            {label: 'Lost Reason', value: detailItem.lostReason || '—'},
          ]}
          notes={detailItem.notes}
          onSaveNote={(text) => {
            updateDeal(detailItem.id, {notes: text});
            setDetailItem({...detailItem, notes: text});
          }}
          activities={detailItem.activityHistory || []}
        />
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Opportunity' : 'Add Opportunity'}
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="font-medium text-slate-700">Opportunity Name</span>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({...form, title: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Client Name</span>
            <input
              required
              value={form.company}
              onChange={(e) => setForm({...form, company: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Deal Value ($)</span>
            <input
              type="number"
              value={form.value}
              onChange={(e) => setForm({...form, value: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Stage</span>
            <select
              value={form.stage}
              onChange={(e) => setForm({...form, stage: e.target.value as SalesDeal['stage']})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              {PIPELINE_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Probability (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.probability}
              onChange={(e) => setForm({...form, probability: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Expected Close Date</span>
            <input
              type="date"
              value={form.expectedClose}
              onChange={(e) => setForm({...form, expectedClose: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="font-medium text-slate-700">Sales Owner</span>
            <input
              value={form.owner}
              onChange={(e) => setForm({...form, owner: e.target.value})}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </label>
          {form.stage === 'Lost Deals' && (
            <label className="space-y-1 sm:col-span-2">
              <span className="font-medium text-slate-700">Lost Reason</span>
              <input
                value={form.lostReason}
                onChange={(e) => setForm({...form, lostReason: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </label>
          )}
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 border border-slate-300 rounded-lg font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
            >
              Save Opportunity
            </button>
          </div>
        </form>
      </Modal>

      <AuditLogModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </div>
  );
}
