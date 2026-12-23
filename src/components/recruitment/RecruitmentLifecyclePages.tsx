import React, {useMemo, useState} from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  Filter,
  Globe,
  GraduationCap,
  History,
  Mail,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Target,
  Trophy,
  Users,
  XCircle,
  ArrowRight,
  Check,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {EMAIL_TEMPLATES} from '../../data/seedData';
import {
  exportCsv,
  Modal,
  PageHeader,
  StatusText,
  statusTone,
} from '../shared/UIPrimitives';
import {
  filterRecruitmentCandidates,
  filterRecruitmentFollowUps,
  filterRecruitmentInterviews,
  filterRecruitmentJobs,
  filterRecruitmentOffers,
  filterRecruitmentPlacements,
  filterRecruitmentSubmissions,
  filterRecruitmentTasks,
} from '../../utils/recruitmentAccessControl';
import {
  filterSalesClients,
  filterSalesFollowUps,
} from '../../utils/salesAccessControl';

const INTERVIEW_ROUNDS = [
  '1. Recruiter Screening',
  '2. Hiring Manager Review',
  '3. Technical Round 1',
  '4. Technical Round 2',
  '5. Coding Assessment',
  '6. System Design',
  '7. Client Panel',
  '8. Culture Fit',
  '9. Executive Final',
  '10. HR / Compensation',
];

/* -------------------------------------------------------------------------- */
/*  6. INTERVIEW MANAGEMENT                                                   */
/* -------------------------------------------------------------------------- */
export function InterviewManagementPage() {
  const {
    interviews: allInterviews,
    candidates: allCandidates,
    requirements: allRequirements,
    submissions: allSubmissions,
    addInterview,
    openCandidateModal,
    currentUser,
    accessProfile,
  } = useAts();
  const requirements = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, requirements),
    [allCandidates, accessProfile.recruitmentScope, requirements]
  );
  const authorizedSubmissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, requirements),
    [allSubmissions, accessProfile.recruitmentScope, requirements]
  );
  const interviews = useMemo(
    () => filterRecruitmentInterviews(allInterviews, accessProfile.recruitmentScope, authorizedSubmissions),
    [allInterviews, accessProfile.recruitmentScope, authorizedSubmissions]
  );
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [titleFilter, setTitleFilter] = useState('All');
  const [salesFilter, setSalesFilter] = useState('All');
  const [recruiterFilter, setRecruiterFilter] = useState('All');
  const [roundFilter, setRoundFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [resultFilter, setResultFilter] = useState('All');

  const [candId, setCandId] = useState(candidates[0]?.id || '');
  const [reqId, setReqId] = useState(requirements[0]?.id || '');
  const [round, setRound] = useState('3. Technical Round 1');
  const [date, setDate] = useState('2026-12-22');
  const [time, setTime] = useState('02:00 PM ET');
  const [interviewer, setInterviewer] = useState('Hiring Manager Panel');
  const [format, setFormat] = useState<'Zoom' | 'MS Teams' | 'Phone' | 'Onsite'>('Zoom');

  const jobTitles = useMemo(() => Array.from(new Set(interviews.map((i) => i.reqTitle))), [interviews]);
  const salesNames = useMemo(() => Array.from(new Set(interviews.map((i) => i.client))), [interviews]);
  const recruiters = useMemo(
    () => Array.from(new Set(interviews.map((i) => i.recruiterName || 'Nick'))),
    [interviews]
  );
  const roundOptions = useMemo(
    () =>
      Array.from(
        new Set([
          ...INTERVIEW_ROUNDS,
          ...interviews.map((i) => i.round).filter(Boolean),
        ])
      ),
    [interviews]
  );

  const filtered = useMemo(() => {
    return interviews.filter((i) => {
      const cand = candidates.find((c) => c.id === i.candidateId);
      if (titleFilter !== 'All' && i.reqTitle !== titleFilter) return false;
      if (salesFilter !== 'All' && i.client !== salesFilter) return false;
      if (recruiterFilter !== 'All' && (i.recruiterName || 'Nick') !== recruiterFilter) return false;
      if (roundFilter !== 'All' && i.round !== roundFilter) return false;
      if (dateFilter && i.date !== dateFilter) return false;
      if (resultFilter !== 'All' && i.outcome !== resultFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          i.candidateName,
          i.candidateId,
          cand?.email || '',
          cand?.phone || '',
          i.reqTitle,
          i.client,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [interviews, candidates, titleFilter, salesFilter, recruiterFilter, roundFilter, dateFilter, resultFilter, search]);

  const inProgressCount = interviews.filter((i) => i.outcome === 'Pending' || i.outcome === 'Hold').length;
  const passedCount = interviews.filter((i) => i.outcome === 'Passed').length;
  const rejectedCount = interviews.filter((i) => i.outcome === 'Rejected').length;

  const resetFilters = () => {
    setSearch('');
    setTitleFilter('All');
    setSalesFilter('All');
    setRecruiterFilter('All');
    setRoundFilter('All');
    setDateFilter('');
    setResultFilter('All');
  };

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const cand = candidates.find((c) => c.id === candId);
    const req = requirements.find((r) => r.id === reqId);
    if (!cand || !req) return;
    addInterview({
      id: `int-${Date.now()}`,
      candidateId: cand.id,
      candidateName: cand.name,
      reqCode: req.code,
      reqTitle: req.title,
      client: req.client,
      recruiterName: currentUser?.name || 'Nick',
      round,
      date,
      time,
      format,
      interviewer,
      status: 'Scheduled',
      outcome: 'Pending',
      feedback: 'Calendar invite sent.',
    });
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              Interview Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Interview Management → Interview Candidate · Displays candidates currently in the interview process
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Schedule Interview
            </button>
            <button
              type="button"
              onClick={() =>
                exportCsv(
                  'sages-interviews.csv',
                  filtered.map((i) => ({
                    Candidate: i.candidateName,
                    JobTitle: i.reqTitle,
                    Sales: i.client,
                    Round: i.round,
                    Date: i.date,
                    Status: i.status,
                    Result: i.outcome,
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>
        <div>
          <span className="inline-flex px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
            Interview Candidate
          </span>
        </div>
      </div>

      {/* 4 Pastel KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600">
            {interviews.length}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Total Interview Candidates</div>
          <div className="text-[11px] text-slate-400">All active & evaluated</div>
        </div>
        <div className="bg-sky-50/70 border border-sky-200 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-sky-600">
            {inProgressCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">In Progress</div>
          <div className="text-[11px] text-slate-400">Scheduled / awaiting result</div>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600">
            {passedCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Passed</div>
          <div className="text-[11px] text-slate-400">Cleared current/final round</div>
        </div>
        <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-600">
            {rejectedCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Rejected</div>
          <div className="text-[11px] text-slate-400">Stopped in interview</div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-indigo-600" />
            Candidate Search & Filters
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <RotateCcw className="w-3 h-3" /> Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by candidate name, ID, email or phone..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <select
            value={titleFilter}
            onChange={(e) => setTitleFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Job Title: All</option>
            {jobTitles.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            value={salesFilter}
            onChange={(e) => setSalesFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Sales: All</option>
            {salesNames.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={recruiterFilter}
            onChange={(e) => setRecruiterFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Recruiter: All</option>
            {recruiters.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <select
            value={roundFilter}
            onChange={(e) => setRoundFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Current Round: All ({roundOptions.length})</option>
            {roundOptions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          />
          <select
            value={resultFilter}
            onChange={(e) => setResultFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Result: All</option>
            <option value="Pending">Pending</option>
            <option value="Passed">Passed</option>
            <option value="Hold">Hold</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Interview Candidate Listing ({filtered.length})
          </h2>
          <span className="text-[11px] text-slate-400">
            Updated by Sales team only
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="py-3 px-4">Candidate ID</th>
                <th className="py-3 px-4">Candidate Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Job Title</th>
                <th className="py-3 px-4">Sales</th>
                <th className="py-3 px-4">Recruiter</th>
                <th className="py-3 px-4">Current Round</th>
                <th className="py-3 px-4">Interview Date</th>
                <th className="py-3 px-4">Interview Status</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((i, idx) => {
                const cand = candidates.find((c) => c.id === i.candidateId);
                return (
                  <tr key={i.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-[11px] font-bold text-slate-700 whitespace-nowrap">
                      CAND-{idx + 1}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openCandidateModal(i.candidateId)}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        {i.candidateName}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {cand?.email || `${i.candidateName.toLowerCase().replace(/\s+/g, '.')}@example.com`}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {cand?.phone || '+1 (713) 555-0191'}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {i.reqTitle}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{i.client}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {i.recruiterName || 'Nick'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-800">
                        {i.round}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {i.date}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          i.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : i.status === 'Cancelled'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}
                      >
                        {i.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                          i.outcome === 'Passed'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : i.outcome === 'Rejected'
                            ? 'bg-rose-50 border-rose-200 text-rose-700'
                            : i.outcome === 'Hold'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {i.outcome}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openCandidateModal(i.candidateId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={12} className="py-10 text-center text-xs text-slate-400">
                    No interviews match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Client Interview">
        <form onSubmit={handleSchedule} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Candidate</label>
              <select value={candId} onChange={(e) => setCandId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Requisition</label>
              <select value={reqId} onChange={(e) => setReqId(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                {requirements.map((r) => (
                  <option key={r.id} value={r.id}>{r.code} — {r.client}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Round</label>
              <select value={round} onChange={(e) => setRound(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                {INTERVIEW_ROUNDS.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Format</label>
              <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option>Zoom</option>
                <option>MS Teams</option>
                <option>Phone</option>
                <option>Onsite</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Time</label>
              <input value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Interviewer</label>
            <input value={interviewer} onChange={(e) => setInterviewer(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Schedule & Add to Calendar</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  7. FOLLOW-UPS MANAGEMENT                                                  */
/* -------------------------------------------------------------------------- */
export function FollowUpsPage({scopeFilter}: {scopeFilter?: 'Recruitment' | 'Sales'}) {
  const {
    followUps: allFollowUps,
    candidates: allCandidates,
    clients: allClients,
    requirements: allRequirements,
    managedUsers,
    currentUser,
    accessProfile,
    addFollowUp,
    updateFollowUp,
    openCandidateModal,
    notify,
  } = useAts();
  const [tab, setTab] = useState<'all' | 'Pending' | 'Due Today' | 'Overdue' | 'Completed'>('all');
  const [search, setSearch] = useState('');
  const [titleFilter, setTitleFilter] = useState('All');
  const [salesFilter, setSalesFilter] = useState('All');
  const [recruiterFilter, setRecruiterFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [open, setOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [person, setPerson] = useState('');
  const [companyOrReq, setCompanyOrReq] = useState('');
  const [dueDate, setDueDate] = useState('2026-12-20');

  const authorizedJobs = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () =>
      accessProfile.canAccessRecruitment
        ? filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, authorizedJobs)
        : [],
    [allCandidates, accessProfile.canAccessRecruitment, accessProfile.recruitmentScope, authorizedJobs]
  );
  const authorizedClients = useMemo(
    () =>
      accessProfile.canAccessSales
        ? filterSalesClients(allClients, currentUser, managedUsers)
        : [],
    [allClients, accessProfile.canAccessSales, currentUser, managedUsers]
  );
  const scoped = useMemo(() => {
    if (accessProfile.department === 'Sales' || scopeFilter === 'Sales') {
      return accessProfile.canAccessSales
        ? filterSalesFollowUps(allFollowUps, authorizedClients, accessProfile.salesScope)
        : [];
    }
    if (accessProfile.department === 'Recruitment' || scopeFilter === 'Recruitment') {
      return accessProfile.canAccessRecruitment
        ? filterRecruitmentFollowUps(allFollowUps, accessProfile.recruitmentScope)
        : [];
    }
    return allFollowUps;
  }, [allFollowUps, accessProfile, scopeFilter, authorizedClients]);

  const pendingCount = scoped.filter((f) => f.status === 'Pending').length;
  const dueTodayCount = scoped.filter((f) => f.status === 'Due Today').length;
  const overdueCount = scoped.filter((f) => f.status === 'Overdue').length;
  const completedCount = scoped.filter((f) => f.status === 'Completed').length;

  const filtered = useMemo(() => {
    return scoped.filter((f) => {
      if (tab !== 'all' && f.status !== tab) return false;
      if (statusFilter !== 'All' && f.status !== statusFilter) return false;
      if (typeFilter !== 'All' && f.title !== typeFilter) return false;
      if (salesFilter !== 'All' && f.companyOrReq !== salesFilter) return false;
      if (recruiterFilter !== 'All' && (f.assignedTo || 'Nick') !== recruiterFilter) return false;
      if (dateFilter && f.dueDate !== dateFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !`${f.person} ${f.title} ${f.companyOrReq} ${f.notes}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [scoped, tab, statusFilter, typeFilter, salesFilter, recruiterFilter, dateFilter, search]);

  const uniqueSales = useMemo(() => Array.from(new Set(scoped.map((f) => f.companyOrReq))), [scoped]);
  const uniqueTypes = useMemo(() => Array.from(new Set(scoped.map((f) => f.title))), [scoped]);

  const resetFilters = () => {
    setSearch('');
    setTitleFilter('All');
    setSalesFilter('All');
    setRecruiterFilter('All');
    setDateFilter('');
    setStatusFilter('All');
    setTypeFilter('All');
    setTab('all');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addFollowUp({
      id: `fu-${Date.now()}`,
      scope: scopeFilter || 'Recruitment',
      title,
      person,
      companyOrReq,
      dueDate,
      dueTime: '11:00',
      priority: 'Medium',
      status: 'Due Today',
      channel: 'Call',
      assignedTo: 'Nick',
      notes: '',
    });
    setOpen(false);
    setTitle('');
    setPerson('');
    setCompanyOrReq('');
  };

  const rowBadge = (status: string) => {
    if (status === 'Overdue') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (status === 'Due Today') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (status === 'Completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Cancelled') return 'bg-slate-100 text-slate-500 border-slate-200';
    return 'bg-sky-50 text-sky-700 border-sky-200';
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-indigo-600" />
              Follow-ups Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Centralized candidate & client follow-ups · Auto-created from pipeline stages and synchronized with Candidate Profiles
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Add Follow-up
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {id: 'all', label: 'All Follow-ups', count: scoped.length, tone: 'bg-slate-100 text-slate-700'},
              {id: 'Pending', label: 'Pending Follow-ups', count: pendingCount, tone: 'bg-slate-100 text-slate-600'},
              {id: 'Due Today', label: 'Due Today', count: dueTodayCount, tone: 'bg-amber-50 text-amber-700 border border-amber-200'},
              {id: 'Overdue', label: 'Overdue Follow-ups', count: overdueCount, tone: 'bg-rose-50 text-rose-700 border border-rose-200'},
              {id: 'Completed', label: 'Completed Follow-ups', count: completedCount, tone: 'bg-slate-100 text-slate-600'},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span>{t.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                  tab === t.id ? 'bg-white/20 text-white' : t.tone
                }`}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 2 Alert Banners */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-rose-50/80 border border-rose-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-rose-800">
                {overdueCount} Overdue Follow-up
              </div>
              <div className="text-[11px] text-rose-600">Immediate recruiter action required</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab('Overdue')}
            className="text-xs font-semibold text-rose-700 hover:underline whitespace-nowrap"
          >
            View Overdue
          </button>
        </div>

        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <div className="text-xs font-bold text-amber-800">
                {dueTodayCount} Follow-up Due Today
              </div>
              <div className="text-[11px] text-amber-600">Scheduled for today</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTab('Due Today')}
            className="text-xs font-semibold text-amber-700 hover:underline whitespace-nowrap"
          >
            View Due Today
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-indigo-600" />
            Search & Filters
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <RotateCcw className="w-3 h-3" /> Reset Filters
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Candidate Name, Job Title, Sales, or Notes..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <select
            value={titleFilter}
            onChange={(e) => setTitleFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Job Title: All</option>
            <option>Senior Business Analyst</option>
            <option>Senior Data Analyst</option>
          </select>
          <select
            value={salesFilter}
            onChange={(e) => setSalesFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Sales Name: All</option>
            {uniqueSales.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={recruiterFilter}
            onChange={(e) => setRecruiterFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Recruiter: All</option>
            <option value="Nick">Nick</option>
            <option value="Aarav Patel">Aarav Patel</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Status: All</option>
            <option value="Pending">Pending</option>
            <option value="Due Today">Due Today</option>
            <option value="Overdue">Overdue</option>
            <option value="Completed">Completed</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Type: All</option>
            {uniqueTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            Follow-up Records ({filtered.length})
          </h2>
          <span className="text-[11px] text-slate-400">
            Synced with Candidate Profiles & Recruitment Pipeline
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="py-3 px-5">Candidate Name</th>
                <th className="py-3 px-4">Job Title & Skills</th>
                <th className="py-3 px-4">Sales Name</th>
                <th className="py-3 px-4">Recruiter</th>
                <th className="py-3 px-4">Follow-up Type</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((f) => {
                const matchedCand = candidates.find(
                  (c) => c.name.toLowerCase() === f.person.toLowerCase()
                );
                return (
                  <tr
                    key={f.id}
                    className={
                      f.status === 'Overdue'
                        ? 'bg-rose-50/30 hover:bg-rose-50/60'
                        : f.status === 'Due Today'
                        ? 'bg-amber-50/30 hover:bg-amber-50/60'
                        : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() =>
                          matchedCand
                            ? openCandidateModal(matchedCand.id)
                            : notify(`Opening follow-up for ${f.person}`, 'info')
                        }
                        className="font-semibold text-indigo-600 hover:underline block text-left"
                      >
                        {f.person}
                      </button>
                      <span className="text-[10px] text-slate-400">
                        Auto: {f.status === 'Overdue' ? 'Interviewing' : 'Client Submitted'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">
                        {matchedCand?.title || 'Senior Business Analyst'}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(matchedCand?.primarySkills || ['SQL', 'Tableau']).slice(0, 2).map((sk) => (
                          <span
                            key={sk}
                            className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{f.companyOrReq}</td>
                    <td className="py-3.5 px-4 text-slate-600">{f.assignedTo || 'Nick'}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{f.title}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      <div className="font-semibold">{f.dueDate}</div>
                      <div className="text-[10px] text-slate-400">{f.dueTime}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${rowBadge(
                          f.status
                        )}`}
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          title="View"
                          onClick={() =>
                            matchedCand
                              ? openCandidateModal(matchedCand.id)
                              : notify(f.notes || f.title, 'info')
                          }
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => notify(`Editing follow-up for ${f.person}`, 'info')}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Reschedule"
                          onClick={() => updateFollowUp(f.id, {status: 'Pending'})}
                          className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Mark Completed"
                          onClick={() => updateFollowUp(f.id, {status: 'Completed'})}
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Cancel"
                          onClick={() => updateFollowUp(f.id, {status: 'Cancelled'})}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Notes"
                          onClick={() => notify(f.notes || 'No notes recorded yet.', 'info')}
                          className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="History"
                          onClick={() => notify(`Audit history for ${f.person}`, 'info')}
                          className="p-1.5 rounded-lg text-indigo-500 hover:bg-indigo-50"
                        >
                          <History className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-xs text-slate-400">
                    No follow-up records match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Follow-up">
        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Follow-up Type / Title</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Client Feedback" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Candidate / Contact</label>
              <input required value={person} onChange={(e) => setPerson(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Sales / Client Account</label>
            <input required value={companyOrReq} onChange={(e) => setCompanyOrReq(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg">Save Follow-up</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  8. MY DAILY TASKS                                                         */
/* -------------------------------------------------------------------------- */
export function TasksPage() {
  const {tasks: allTasks, toggleTask, accessProfile} = useAts();
  const tasks = useMemo(
    () => filterRecruitmentTasks(allTasks, accessProfile.recruitmentScope),
    [allTasks, accessProfile.recruitmentScope]
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">My Daily Tasks</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Recruiter workflow agenda & daily priority checklist
        </p>
      </div>

      <div className="max-w-xl bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 overflow-hidden shadow-2xs">
        {tasks.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => toggleTask(t.id)}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                  t.done
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-white border-slate-300'
                }`}
              >
                {t.done && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span
                className={`text-xs truncate ${
                  t.done ? 'line-through text-slate-400' : 'text-slate-800 font-semibold'
                }`}
              >
                {t.title}
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold whitespace-nowrap shrink-0">
              {t.category}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  9. REJECTED CANDIDATES                                                    */
/* -------------------------------------------------------------------------- */
export function RejectedCandidatesPage() {
  const {
    candidates: allCandidates,
    submissions: allSubmissions,
    requirements: allRequirements,
    updateCandidateStage,
    openCandidateModal,
    accessProfile,
  } = useAts();
  const authorizedJobs = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, authorizedJobs),
    [allCandidates, accessProfile.recruitmentScope, authorizedJobs]
  );
  const submissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, authorizedJobs),
    [allSubmissions, accessProfile.recruitmentScope, authorizedJobs]
  );
  const [search, setSearch] = useState('');

  const rejectedSubs = submissions.filter((s) => {
    if (s.status !== 'Rejected') return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${s.candidateName} ${s.reqTitle} ${s.client} ${s.rejectionReason || ''}`
      .toLowerCase()
      .includes(q);
  });

  const rejectedCands = candidates.filter((c) => {
    if (c.stage !== 'Rejected') return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${c.name} ${c.title} ${c.primarySkills.join(' ')} ${c.rejectionReason || ''}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <XCircle className="w-5 h-5 text-rose-600" />
            Rejected Candidates
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Closed/rejected profiles retained with complete resume, rejection reason, and history for future job matching.
          </p>
        </div>
        <span className="inline-flex px-3 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold whitespace-nowrap">
          {rejectedCands.length} Rejected Profile(s)
        </span>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search rejected candidates by name, job title, skills, or rejection reason..."
          className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-rose-300"
        />
      </div>

      {/* Auto-Synced Rose Card */}
      <div className="bg-white border border-rose-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-rose-50/70 border-b border-rose-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold text-rose-900">
              Rejected Candidates (Auto-Synced from Sales Portal)
            </h2>
            <p className="text-[11px] text-rose-700 mt-0.5">
              Rejection applies to the specific submission only. Candidate profiles and interview histories remain intact for future jobs.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white border border-rose-200 text-rose-700 text-[11px] font-bold">
            {rejectedSubs.length} Rejected Submission(s)
          </span>
        </div>
        {rejectedSubs.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No confirmed rejected submissions synced from Sales yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rejectedSubs.map((s) => (
              <div key={s.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <button
                    type="button"
                    onClick={() => openCandidateModal(s.candidateId)}
                    className="font-bold text-slate-900 hover:text-indigo-700"
                  >
                    {s.candidateName}
                  </button>
                  <div className="text-[11px] text-slate-500">
                    {s.reqTitle} · {s.client}
                  </div>
                </div>
                <span className="text-[11px] text-rose-700 font-medium">
                  {s.rejectionReason || s.feedback || 'Rejected during client screening'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pipeline Rejected Profiles Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {rejectedCands.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No rejected candidates right now. Candidates marked Rejected in the pipeline appear here automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {rejectedCands.map((c) => (
              <div key={c.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <button
                    type="button"
                    onClick={() => openCandidateModal(c.id)}
                    className="text-xs font-bold text-indigo-600 hover:underline"
                  >
                    {c.name}
                  </button>
                  <div className="text-[11px] text-slate-500">
                    {c.title} · {c.location} · {c.experienceYears}y exp
                  </div>
                  <div className="text-[11px] text-rose-600 mt-0.5">
                    {c.rejectionReason || 'Client selected another finalist'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => updateCandidateStage(c.id, 'Sourced')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100"
                >
                  Reactivate for Future Job
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  10. OFFERED CANDIDATES                                                    */
/* -------------------------------------------------------------------------- */
export function OfferedCandidatesPage() {
  const {
    candidates: allCandidates,
    offers: allOffers,
    requirements: allRequirements,
    submissions: allSubmissions,
    updateOfferStatus,
    convertOfferToPlacement,
    openCandidateModal,
    accessProfile,
  } = useAts();
  const isRecruiter = accessProfile.recruitmentScope.tier === 'recruiter';
  const authorizedJobs = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, authorizedJobs),
    [allCandidates, accessProfile.recruitmentScope, authorizedJobs]
  );
  const authorizedSubmissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, authorizedJobs),
    [allSubmissions, accessProfile.recruitmentScope, authorizedJobs]
  );
  const offers = useMemo(
    () => filterRecruitmentOffers(allOffers, accessProfile.recruitmentScope, authorizedSubmissions),
    [allOffers, accessProfile.recruitmentScope, authorizedSubmissions]
  );
  const [search, setSearch] = useState('');

  const filteredOffers = offers.filter((o) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${o.candidateName} ${o.reqTitle} ${o.client}`.toLowerCase().includes(q);
  });

  const pipelineOffered = candidates.filter((c) => {
    if (c.stage !== 'Offer') return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${c.name} ${c.title} ${c.location}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
            Offered Candidates
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track extended offers, offered compensation, expected joining dates, and confirm joining to close placement.
          </p>
        </div>
        <span className="inline-flex px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold whitespace-nowrap">
          {filteredOffers.length} Active Offer(s)
        </span>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search offered candidates by name, job title, or location..."
          className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-amber-300"
        />
      </div>

      {/* Auto-Synced Emerald Card */}
      <div className="bg-white border border-emerald-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 bg-emerald-50/70 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold text-emerald-900">
              Offer Candidate (Auto-Synced from Sales Selected)
            </h2>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              Manage Offer Initiated → Offer Approval Pending → Offer Released → Offer Accepted / Rejected / On Hold.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 text-[11px] font-bold">
            {filteredOffers.length} Selected
          </span>
        </div>

        {filteredOffers.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            No confirmed Selected candidates synced from Sales yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/70 border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                <tr>
                  <th className="py-3 px-5">Candidate</th>
                  <th className="py-3 px-4">Role & Client</th>
                  <th className="py-3 px-4 text-right">{isRecruiter ? 'Pay Rate' : 'Bill / Pay'}</th>
                  {!isRecruiter && <th className="py-3 px-4 text-right">Spread</th>}
                  <th className="py-3 px-4">Joining Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOffers.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-5">
                      <button
                        type="button"
                        onClick={() => openCandidateModal(o.candidateId)}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        {o.candidateName}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{o.reqTitle}</div>
                      <div className="text-[11px] text-slate-500">{o.client}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {isRecruiter
                        ? o.offeredPayRate.split(' ')[0]
                        : `${o.billRate} / ${o.offeredPayRate.split(' ')[0]}`}
                    </td>
                    {!isRecruiter && (
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-emerald-700">
                        ${o.marginPerHour}/hr
                      </td>
                    )}
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                      {o.startDate}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText label={o.status} tone={statusTone(o.status)} />
                    </td>
                    <td className="py-3 px-5 text-right space-x-2 whitespace-nowrap">
                      {o.status !== 'Accepted' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateOfferStatus(o.id, 'Extended')}
                            className="text-indigo-700 font-semibold hover:underline"
                          >
                            Extend
                          </button>
                          <button
                            type="button"
                            onClick={() => convertOfferToPlacement(o.id)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700"
                          >
                            Confirm Joining
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pipeline Offer Extended Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {pipelineOffered.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            No candidates in <span className="font-semibold text-slate-600">Offer Extended</span> right now. Moving a candidate to Offer Extended adds them here automatically.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {pipelineOffered.map((c) => (
              <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-3 text-xs">
                <div>
                  <button
                    type="button"
                    onClick={() => openCandidateModal(c.id)}
                    className="font-bold text-indigo-600 hover:underline"
                  >
                    {c.name}
                  </button>
                  <div className="text-[11px] text-slate-500">
                    {c.title} · {c.location} · {c.expectedRate}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold">
                  Offer Extended
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  11. PLACEMENTS MANAGEMENT                                                 */
/* -------------------------------------------------------------------------- */
export function PlacementsPage() {
  const {
    placements: allPlacements,
    candidates: allCandidates,
    requirements: allRequirements,
    submissions: allSubmissions,
    updatePlacement,
    openCandidateModal,
    accessProfile,
  } = useAts();
  const authorizedJobs = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, authorizedJobs),
    [allCandidates, accessProfile.recruitmentScope, authorizedJobs]
  );
  const authorizedSubmissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, authorizedJobs),
    [allSubmissions, accessProfile.recruitmentScope, authorizedJobs]
  );
  const placements = useMemo(
    () => filterRecruitmentPlacements(allPlacements, accessProfile.recruitmentScope, authorizedSubmissions),
    [allPlacements, accessProfile.recruitmentScope, authorizedSubmissions]
  );
  const [search, setSearch] = useState('');
  const [titleFilter, setTitleFilter] = useState('All');
  const [salesFilter, setSalesFilter] = useState('All');
  const [recruiterFilter, setRecruiterFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = useMemo(() => {
    const list = placements.filter((p) => {
      if (titleFilter !== 'All' && p.reqTitle !== titleFilter) return false;
      if (salesFilter !== 'All' && p.client !== salesFilter) return false;
      if (recruiterFilter !== 'All' && p.recruiter !== recruiterFilter) return false;
      if (dateFilter && p.startDate !== dateFilter) return false;
      if (statusFilter !== 'All' && (p.placementStatus || 'Active') !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !`${p.candidateName} ${p.placementCode || p.id} ${p.reqTitle} ${p.client}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortAsc
        ? a.startDate.localeCompare(b.startDate)
        : b.startDate.localeCompare(a.startDate)
    );
  }, [placements, titleFilter, salesFilter, recruiterFilter, dateFilter, statusFilter, search, sortAsc]);

  const resetFilters = () => {
    setSearch('');
    setTitleFilter('All');
    setSalesFilter('All');
    setRecruiterFilter('All');
    setDateFilter('');
    setStatusFilter('All');
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Placements Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              All successfully placed candidates appear here. Auto-synced with Candidate Pipeline (Placement / Closed).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'sages-placements.csv',
                filtered.map((p) => ({
                  PlacementID: p.placementCode || p.id,
                  Candidate: p.candidateName,
                  JobTitle: p.reqTitle,
                  Sales: p.client,
                  Recruiter: p.recruiter,
                  JoiningDate: p.startDate,
                  CTC: p.annualCtc || p.payRate * 2080,
                  Status: p.placementStatus || 'Active',
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 bg-white rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        <div>
          <span className="inline-flex px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold">
            All Placements ({placements.length})
          </span>
        </div>
      </div>

      {/* Search, Filters & Sorting */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-indigo-600" />
            Search, Filters & Sorting
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <RotateCcw className="w-3 h-3" /> Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Candidate Name, Placement ID, or Email..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <select
            value={titleFilter}
            onChange={(e) => setTitleFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Job Title: All</option>
            {Array.from(new Set(placements.map((p) => p.reqTitle))).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select
            value={salesFilter}
            onChange={(e) => setSalesFilter(e.target.value)}
            className="md:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Sales Name: All</option>
            {Array.from(new Set(placements.map((p) => p.client))).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <select
            value={recruiterFilter}
            onChange={(e) => setRecruiterFilter(e.target.value)}
            className="lg:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Recruiter: All</option>
            {Array.from(new Set(placements.map((p) => p.recruiter))).map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="lg:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="lg:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">Placement Status: All</option>
            <option value="Active">Joined / Active</option>
            <option value="Completed">Completed</option>
            <option value="Backed Out">Backed Out</option>
          </select>
          <div className="lg:col-span-3 flex items-center gap-2">
            <div className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700">
              Sort: Placement Date
            </div>
            <button
              type="button"
              onClick={() => setSortAsc((p) => !p)}
              className="p-2 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 text-slate-600"
              title="Toggle sort direction"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Placements Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            All Placements ({filtered.length})
          </h2>
          <span className="text-[11px] text-slate-400">
            Click any candidate to open their complete profile & placement history
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="py-3 px-5">Candidate Name</th>
                <th className="py-3 px-4">Candidate Profile</th>
                <th className="py-3 px-4">Job Title</th>
                <th className="py-3 px-4">Skills</th>
                <th className="py-3 px-4">Sales Name</th>
                <th className="py-3 px-4">Recruiter Name</th>
                <th className="py-3 px-4">Placement Date</th>
                <th className="py-3 px-4">Joining Date</th>
                <th className="py-3 px-4">Salary / CTC</th>
                <th className="py-3 px-5">Placement Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p, idx) => {
                const cand = candidates.find((c) => c.id === p.candidateId);
                const ctc = p.annualCtc || p.payRate * 2080;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => openCandidateModal(p.candidateId)}
                        className="font-bold text-indigo-600 hover:underline block text-left"
                      >
                        {p.candidateName}
                      </button>
                      <span className="text-[10px] font-mono text-slate-400">
                        {p.placementCode || `PLC-${1001 + idx}`}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => openCandidateModal(p.candidateId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100"
                      >
                        <Users className="w-3 h-3" /> View Profile
                      </button>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {cand?.experienceYears || 4} yrs exp
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {p.reqTitle}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[180px]">
                        {(cand?.primarySkills || ['SQL', 'Tableau', 'Data Analysis'])
                          .slice(0, 3)
                          .map((sk) => (
                            <span
                              key={sk}
                              className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600"
                            >
                              {sk}
                            </span>
                          ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">{p.client}</td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{p.recruiter}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {p.startDate}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {p.startDate}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                      ${ctc.toLocaleString()}/yr
                    </td>
                    <td className="py-3.5 px-5">
                      <select
                        value={p.placementStatus || 'Active'}
                        onChange={(e) =>
                          updatePlacement(p.id, {
                            placementStatus: e.target.value as 'Active' | 'Completed' | 'Replaced' | 'Backed Out',
                          })
                        }
                        className="px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border border-sky-200 bg-sky-50 text-sky-700"
                      >
                        <option value="Active">Joined</option>
                        <option value="Completed">Completed</option>
                        <option value="Replaced">Replaced</option>
                        <option value="Backed Out">Backed Out</option>
                      </select>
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

/* -------------------------------------------------------------------------- */
/*  12. SALES MANAGEMENT (Recruitment view-only card grid)                    */
/* -------------------------------------------------------------------------- */
export function RecruitmentSalesManagementPage() {
  const {clients, requirements, placements, currentUser, accessProfile, setActiveSection, notify} = useAts();
  const [search, setSearch] = useState('');

  if (!accessProfile.canAccessSales) {
    return (
      <div className="bg-white border border-rose-200 rounded-2xl p-8 max-w-xl mx-auto text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900">Access Restricted</h2>
        <p className="text-xs text-slate-500">
          Sales Management and private client records are restricted to authorized Sales and Admin roles.
        </p>
      </div>
    );
  }

  const isTrainee = (currentUser?.role || '').toLowerCase().includes('trainee');

  const filtered = clients.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return `${c.companyName} ${c.industry} ${c.city || ''} ${c.state || ''} ${c.primaryContact} ${c.owner}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="space-y-4">
      {isTrainee && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 text-xs font-medium text-amber-800">
          Restricted View: {currentUser?.role || 'Recruitment Trainees'} have view-only access to Sales Management.
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            Sales Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage US client accounts, MSA agreements, account managers, and active job orders.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            isTrainee
              ? notify('View-only access: contact Sales Ops to add client accounts', 'warning')
              : setActiveSection('my-requirements')
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" /> Add Sales
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search clients by company, industry, HQ, or contact..."
          className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-slate-200 rounded-2xl focus:outline-none focus:border-indigo-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((cl) => {
          const openJobs = requirements.filter((r) => r.client === cl.companyName && r.status === 'Open').length || cl.activeReqs;
          const clientPlacements = placements.filter((p) => p.client === cl.companyName).length;
          return (
            <div
              key={cl.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 hover:border-indigo-200 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{cl.companyName}</h2>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Globe className="w-3 h-3 text-slate-400" />
                    <span>
                      {cl.website || `https://${cl.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`} · {cl.industry}
                    </span>
                  </div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold whitespace-nowrap">
                  {cl.msaStatus === 'Signed' ? 'Active MSA' : cl.msaStatus}
                </span>
              </div>

              <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-3.5 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[10px] text-slate-400">Headquarters</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {cl.city ? `${cl.city}, ${cl.state || 'TX'}` : 'Houston, TX'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Account Manager</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{cl.owner}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Main Contact</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{cl.primaryContact}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Total Billing</div>
                  <div className="font-mono font-bold text-indigo-600 mt-0.5 tabular-nums">
                    ${cl.totalRevenueYtd.toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-0.5">
                <div className="text-slate-600 tabular-nums space-x-3">
                  <span>
                    <strong className="text-slate-900">{openJobs}</strong> Open Jobs
                  </span>
                  <span>
                    <strong className="text-slate-900">{clientPlacements}</strong> Placements
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('my-requirements')}
                  className="inline-flex items-center gap-1 text-indigo-600 font-semibold hover:underline"
                >
                  View Requirements <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  13. REPORTS & BUSINESS INTELLIGENCE (BI)                                  */
/* -------------------------------------------------------------------------- */
export function ReportsPage() {
  const {
    candidates: allCandidates,
    clients: allClients,
    requirements: allRequirements,
    submissions: allSubmissions,
    interviews: allInterviews,
    placements: allPlacements,
    accessProfile,
  } = useAts();

  const authorizedJobs = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, authorizedJobs),
    [allCandidates, accessProfile.recruitmentScope, authorizedJobs]
  );
  const submissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, authorizedJobs),
    [allSubmissions, accessProfile.recruitmentScope, authorizedJobs]
  );
  const interviews = useMemo(
    () => filterRecruitmentInterviews(allInterviews, accessProfile.recruitmentScope, submissions),
    [allInterviews, accessProfile.recruitmentScope, submissions]
  );
  const placements = useMemo(
    () => filterRecruitmentPlacements(allPlacements, accessProfile.recruitmentScope, submissions),
    [allPlacements, accessProfile.recruitmentScope, submissions]
  );
  const clients = accessProfile.canAccessSales ? allClients : [];

  const groupKeys = accessProfile.canAccessSales
    ? clients.slice(0, 6).map((cl) => cl.companyName)
    : Array.from(new Set(submissions.map((s) => s.reqTitle).filter(Boolean))).slice(0, 6);

  const maxSubs = Math.max(
    ...groupKeys.map((k) =>
      accessProfile.canAccessSales
        ? submissions.filter((s) => s.client === k).length
        : submissions.filter((s) => s.reqTitle === k).length
    ),
    1
  );
  const salesRows = groupKeys.map((k) => {
    const subs = accessProfile.canAccessSales
      ? submissions.filter((s) => s.client === k).length
      : submissions.filter((s) => s.reqTitle === k).length;
    const hires = accessProfile.canAccessSales
      ? placements.filter((p) => p.client === k).length
      : placements.filter((p) => p.reqTitle === k).length;
    return {name: k, subs, hires, pct: Math.round((subs / maxSubs) * 100)};
  });

  const recruiterNames = Array.from(
    new Set([
      ...submissions.map((s) => s.recruiter).filter(Boolean),
      ...placements.map((p) => p.recruiter).filter(Boolean),
    ])
  ) as string[];
  const leaderboard = recruiterNames.map((name) => {
    const recSubs = submissions.filter((s) => s.recruiter === name).length;
    const recInts = interviews.filter((i) => i.recruiterName === name).length;
    const recPlacements = placements.filter((p) => p.recruiter === name);
    const margin = recPlacements.reduce((s, p) => s + (p.totalProjectedMargin || 0), 0);
    return {name, role: 'Recruiter', hires: recPlacements.length, margin, subs: recSubs, int: recInts};
  }).sort((a, b) => b.hires - a.hires || b.margin - a.margin);

  const grossMargin = placements.reduce((s, p) => s + p.totalProjectedMargin, 0);
  const passedInterviews = interviews.filter(
    (i) => i.selectionStatus === 'Selected' || i.outcome === 'Passed'
  ).length;
  const interviewSuccessRate = interviews.length
    ? `${Math.round((passedInterviews / interviews.length) * 100)}%`
    : '0%';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-indigo-600" />
          Reports & Business Intelligence (BI)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Executive recruitment metrics, recruiter KPIs, client-wise hiring rates, and financial margin reports.
        </p>
      </div>

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500 font-medium">Avg. Time to Fill</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600 mt-1.5">
            {placements.length > 0 ? 'Live' : '—'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500 font-medium">Interview Success Rate</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 mt-1.5">
            {interviewSuccessRate}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500 font-medium">Active Talent Pool</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1.5">
            {candidates.length.toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500 font-medium">Gross Margin (QTD)</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-purple-600 mt-1.5">
            ${grossMargin.toLocaleString()}
          </div>
        </div>
      </div>

      {/* 2-Column Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Sales-Wise Hiring & Submissions</h2>
          {salesRows.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No client hiring data yet.
            </div>
          ) : (
            <div className="space-y-4">
              {salesRows.map((row) => (
                <div key={row.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{row.name}</span>
                    <span className="tabular-nums text-slate-500">
                      {row.subs} subs · <strong className="text-emerald-600">{row.hires} hires</strong>
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{width: `${row.pct}%`}}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Recruiter Performance Leaderboard</h2>
          {leaderboard.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No recruiter activity recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {leaderboard.map((rec) => (
                <div
                  key={rec.name}
                  className="bg-slate-50/80 border border-slate-100 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{rec.name}</div>
                    <div className="text-[11px] text-slate-500">{rec.role}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-xs font-bold text-indigo-600">
                      {rec.hires} hires · ${rec.margin.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {rec.subs} subs / {rec.int} int
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  14. TRAINING & LEARNING                                                   */
/* -------------------------------------------------------------------------- */
export function TrainingLearningPage() {
  const {trainingModules, completeTrainingModule, currentUser, notify} = useAts();
  const [activeId, setActiveId] = useState(
    trainingModules[6]?.id || trainingModules[0]?.id || ''
  );
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  const active = trainingModules.find((m) => m.id === activeId) || trainingModules[0];
  const completedCount = trainingModules.filter((m) => m.progress === 100).length;
  const pct = Math.round((completedCount / Math.max(1, trainingModules.length)) * 100);

  return (
    <div className="space-y-5">
      {/* Top Overview Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              Training & Learning
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Recruitment Trainee Academy for {currentUser?.name || 'Aarav Patel'} · {trainingModules.length} structured modules, daily targets & assessments
            </p>
          </div>
          <div className="sm:text-right shrink-0 w-full sm:w-52">
            <div className="text-xs font-bold text-indigo-600 tabular-nums">
              {completedCount} / {trainingModules.length} Modules Completed ({pct}%)
            </div>
            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1.5">
              <div className="h-full bg-indigo-600 rounded-full transition-all" style={{width: `${pct}%`}} />
            </div>
          </div>
        </div>

        {/* 4 Pastel Daily Target Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-sky-50/70 border border-sky-100 rounded-xl px-4 py-3">
            <div className="text-xs font-bold font-mono tabular-nums text-sky-700">0 / 20</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Daily Resumes Screened</div>
          </div>
          <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl px-4 py-3">
            <div className="text-xs font-bold font-mono tabular-nums text-indigo-700">0 / 15</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Daily Outreach Calls</div>
          </div>
          <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl px-4 py-3">
            <div className="text-xs font-bold font-mono tabular-nums text-emerald-700">0 / 4</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Daily Shortlisted Profiles</div>
          </div>
          <div className="bg-amber-50/70 border border-amber-100 rounded-xl px-4 py-3">
            <div className="text-xs font-bold font-mono tabular-nums text-amber-700">{pct}%</div>
            <div className="text-[11px] text-slate-600 mt-0.5">Academy Completion</div>
          </div>
        </div>
      </div>

      {/* 2-Column Academy Grid */}
      {!active ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-500">
          No training modules loaded yet.
        </div>
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Training Modules */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 pb-1">
            {trainingModules.length} Training Modules
          </div>
          <div className="space-y-1">
            {trainingModules.map((m) => {
              const isSelected = active.id === m.id;
              const isDone = m.progress === 100;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveId(m.id);
                    setSelectedOpt(null);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-indigo-50/80 border-indigo-200 text-indigo-800'
                      : 'bg-white border-transparent hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="text-xs font-semibold truncate">
                    {m.index}. {m.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-slate-400 tabular-nums">{m.duration}</span>
                    {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Module Detail */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-indigo-600">
                Module {active.index} of {trainingModules.length}
              </div>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5">{active.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => completeTrainingModule(active.id, true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {active.progress === 100 ? 'Completed' : 'Mark Complete'}
            </button>
          </div>

          {/* Dark Video Lesson Banner */}
          <div className="bg-slate-950 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-indigo-600/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                <Play className="w-4 h-4 fill-indigo-300 ml-0.5" />
              </div>
              <div>
                <div className="text-[11px] text-indigo-300 font-medium">
                  Training Video · {active.duration}
                </div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {active.lessons[0] || active.title}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => notify(`Playing video lesson: ${active.title}`, 'info')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap"
            >
              Watch Lesson
            </button>
          </div>

          {/* Learning Material */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600" /> Learning Material
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{active.summary}</p>
          </div>

          {/* Practical Assignment */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-1">
            <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-amber-600" /> Practical Assignment
            </div>
            <p className="text-xs text-amber-800">
              Move 2 screened candidates from Sourced & Review to Phone Screened with complete notes.
            </p>
          </div>

          {/* Assessment Test */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <ClipboardCheck className="w-3.5 h-3.5 text-indigo-600" /> Assessment Test
            </div>
            <p className="text-xs font-semibold text-slate-800">{active.quizQuestion}</p>
            <div className="space-y-2">
              {active.quizOptions.map((opt, idx) => (
                <label
                  key={opt}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                    selectedOpt === idx
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900 font-semibold'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name={`quiz-${active.id}`}
                    checked={selectedOpt === idx}
                    onChange={() => setSelectedOpt(idx)}
                    className="text-indigo-600"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
            <button
              type="button"
              disabled={selectedOpt === null}
              onClick={() =>
                completeTrainingModule(active.id, selectedOpt === active.quizCorrectIndex)
              }
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-40"
            >
              Submit Answer
            </button>
          </div>

          {/* Trainer Feedback */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1">
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-slate-500" /> Trainer Feedback
            </div>
            <p className="text-xs text-slate-500">
              {active.progress === 100
                ? 'Module passed and verified by Recruitment Trainer.'
                : 'Pending trainer review on latest screening call recording.'}
            </p>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  PRESERVED SUPPORTING PAGES (Email, Calendar, Notifications, Perf, Settings) */
/* -------------------------------------------------------------------------- */
export function EmailMessagesPage() {
  const {emails, sendEmail, markEmailRead, currentUser} = useAts();
  const [folder, setFolder] = useState<'inbox' | 'sent'>('inbox');
  const [selectedId, setSelectedId] = useState(emails[0]?.id || '');
  const [composeOpen, setComposeOpen] = useState(false);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const list = emails.filter((e) => e.folder === folder);
  const selected = emails.find((e) => e.id === selectedId) || list[0];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    sendEmail({
      from: currentUser?.email || 'nick@sages-demo.com',
      to,
      subject,
      body,
      category: 'Candidate',
    });
    setComposeOpen(false);
    setTo('');
    setSubject('');
    setBody('');
    setFolder('sent');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email & Messages"
        subtitle="Candidate outreach, submittal emails, interview confirmations, and reusable staffing templates."
        action={
          <button
            type="button"
            onClick={() => setComposeOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <Mail className="w-3.5 h-3.5" /> Compose Email
          </button>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-3 border-b border-slate-200 flex gap-1 bg-slate-50">
            {(['inbox', 'sent'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolder(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize ${
                  folder === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {f} ({emails.filter((e) => e.folder === f).length})
              </button>
            ))}
          </div>
          <div className="divide-y divide-slate-100">
            {list.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedId(m.id);
                  markEmailRead(m.id);
                }}
                className={`w-full text-left p-4 hover:bg-slate-50 ${
                  selected?.id === m.id ? 'bg-indigo-50/50' : ''
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className={m.read ? 'font-medium' : 'font-bold text-slate-900'}>
                    {folder === 'inbox' ? m.from : m.to}
                  </span>
                  <span className="font-mono">{m.time}</span>
                </div>
                <div className="text-xs font-semibold text-slate-900 mt-1 truncate">{m.subject}</div>
                <div className="text-[11px] text-slate-500 mt-0.5 truncate">{m.body}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          {selected ? (
            <>
              <div className="border-b border-slate-200 pb-4">
                <h3 className="text-base font-bold text-slate-900">{selected.subject}</h3>
                <div className="text-xs text-slate-500 mt-1">
                  From <span className="font-mono text-slate-700">{selected.from}</span> → To{' '}
                  <span className="font-mono text-slate-700">{selected.to}</span> · {selected.time}
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 leading-relaxed">
                {selected.body}
              </pre>
            </>
          ) : (
            <p className="text-xs text-slate-500">Select an email to read.</p>
          )}
        </div>
      </div>

      <Modal open={composeOpen} onClose={() => setComposeOpen(false)} title="Compose Email">
        <form onSubmit={handleSend} className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {EMAIL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSubject(tpl.subject);
                  setBody(tpl.body);
                }}
                className="px-2.5 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 rounded-md text-slate-700"
              >
                {tpl.name}
              </button>
            ))}
          </div>
          <input required type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Recipient email" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <textarea required rows={7} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message body..." className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setComposeOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg">Send Email</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CalendarPage() {
  const {calendarEvents, addCalendarEvent} = useAts();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-23');
  const [time, setTime] = useState('10:00 AM');
  const [type, setType] = useState<'Interview' | 'Standup' | 'Client Sync' | 'Screening' | 'Review'>('Client Sync');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addCalendarEvent({
      id: `cal-${Date.now()}`,
      title,
      date,
      time,
      duration: '45m',
      type,
      attendees: 'Recruiting Team',
      location: 'Zoom',
    });
    setOpen(false);
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${calendarEvents.length} scheduled events`}
        title="Calendar"
        subtitle="Unified schedule for interviews, pod standups, screening blocks, and client QBRs."
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            <CalendarClock className="w-3.5 h-3.5" /> Add Event
          </button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {calendarEvents.map((ev) => (
          <div key={ev.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <StatusText label={ev.type} tone={statusTone(ev.type)} />
              <span className="font-mono tabular-nums">{ev.date}</span>
            </div>
            <h3 className="text-sm font-bold text-slate-900">{ev.title}</h3>
            <p className="text-xs font-mono tabular-nums text-slate-600">
              {ev.time} · {ev.duration} · {ev.location}
            </p>
            <p className="text-xs text-slate-500 pt-1 border-t border-slate-100">
              {ev.attendees}
            </p>
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Calendar Event">
        <form onSubmit={handleAdd} className="space-y-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <input value={time} onChange={(e) => setTime(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg" />
          </div>
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option>Interview</option>
            <option>Standup</option>
            <option>Client Sync</option>
            <option>Screening</option>
            <option>Review</option>
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-lg">Cancel</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg">Save Event</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function NotificationsPage() {
  const {notifications, markNotificationRead, markAllNotificationsRead, setActiveSection} = useAts();
  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${notifications.filter((n) => !n.read).length} unread`}
        title="Notifications"
        subtitle="Real-time alerts across submissions, interviews, offers, and Sales handoffs."
        action={
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
          >
            Mark All Read
          </button>
        }
      />
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
              n.read ? 'opacity-75' : 'bg-indigo-50/30'
            }`}
          >
            <div>
              <div className="text-sm font-semibold text-slate-900">{n.title}</div>
              <div className="text-xs text-slate-600 mt-0.5">{n.message}</div>
              <div className="text-[11px] font-mono text-slate-400 mt-1">{n.time}</div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {n.targetSection && (
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    setActiveSection(n.targetSection!);
                  }}
                  className="text-xs font-semibold text-indigo-700 hover:underline"
                >
                  Open →
                </button>
              )}
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id)}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Mark read
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MyPerformancePage() {
  const {
    currentUser,
    requirements: allRequirements,
    submissions: allSubmissions,
    interviews: allInterviews,
    placements: allPlacements,
    accessProfile,
  } = useAts();
  const authorizedJobs = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const submissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, authorizedJobs),
    [allSubmissions, accessProfile.recruitmentScope, authorizedJobs]
  );
  const interviews = useMemo(
    () => filterRecruitmentInterviews(allInterviews, accessProfile.recruitmentScope, submissions),
    [allInterviews, accessProfile.recruitmentScope, submissions]
  );
  const placements = useMemo(
    () => filterRecruitmentPlacements(allPlacements, accessProfile.recruitmentScope, submissions),
    [allPlacements, accessProfile.recruitmentScope, submissions]
  );
  const rows = [
    {metric: 'Submittal Velocity', current: submissions.length, target: 8, unit: 'submittals'},
    {metric: 'Interview Conversions', current: interviews.length, target: 4, unit: 'interviews'},
    {metric: 'Placements Closed', current: placements.length, target: 4, unit: 'starts'},
    {
      metric: 'SLA Compliance (<24h)',
      current: submissions.length > 0 ? 100 : 0,
      target: 90,
      unit: '%',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${currentUser?.role} · Q4 2026 Scorecard`}
        title="My Performance"
        subtitle="Personal conversion metrics, SLA adherence, and quota progress."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map((r) => {
          const pct = Math.min(100, Math.round((r.current / r.target) * 100));
          return (
            <div key={r.metric} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900">{r.metric}</span>
                <span className="font-mono text-sm font-bold tabular-nums text-indigo-700">
                  {r.current} / {r.target} {r.unit}
                </span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full" style={{width: `${pct}%`}} />
              </div>
              <div className="text-xs text-slate-500 tabular-nums">{pct}% of target</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProfileSettingsPage() {
  const {currentUser, resetDemoData, notify} = useAts();
  const [timeZone, setTimeZone] = useState('Eastern Time (ET)');
  const [digest, setDigest] = useState(true);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Settings"
        subtitle="Manage account preferences, timezone settings, and local workspace state."
      />
      <div className="max-w-2xl bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Full Name</label>
            <input readOnly value={currentUser?.name || ''} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Email</label>
            <input readOnly value={currentUser?.email || ''} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700 font-mono" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Role</label>
            <input readOnly value={currentUser?.role || ''} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-700" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Preferred Time Zone</label>
            <select value={timeZone} onChange={(e) => setTimeZone(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option>Eastern Time (ET)</option>
              <option>Central Time (CT)</option>
              <option>Mountain Time (MT)</option>
              <option>Pacific Time (PT)</option>
              <option>Alaska Time (AKT)</option>
              <option>Hawaii Time (HT)</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-2 border-t border-slate-100">
          <input type="checkbox" checked={digest} onChange={(e) => setDigest(e.target.checked)} />
          Receive daily morning SLA & submission summary digest
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => notify('Preferences saved', 'success')}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Save Preferences
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-50"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear Workspace Data
          </button>
        </div>
      </div>
    </div>
  );
}
