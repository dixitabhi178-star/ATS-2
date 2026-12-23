import React, {useMemo, useState} from 'react';
import {
  Briefcase,
  ChevronDown,
  Download,
  Eye,
  FileText,
  Filter,
  FolderOpen,
  History,
  Kanban,
  Layers,
  List,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Star,
  TrendingDown,
  UserPlus,
  Users,
  BarChart3,
  Zap,
  MapPin,
} from 'lucide-react';
import {Candidate, CandidateStage, JobRequirement} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {JOB_BOARDS} from '../../data/roles';
import {
  Avatar,
  exportCsv,
  Modal,
  PageHeader,
  StatusText,
  statusTone,
} from '../shared/UIPrimitives';
import {CandidateSubmissionModal} from './CandidateSubmissionModal';
import {SubmissionDetailView} from './SubmissionDetailView';
import {AddRequirementModal} from '../shared/AddRequirementModal';
import {
  getRecruiterSubmissionStatusLabel,
  normalizeSubmissionStatus,
} from '../../utils/submissionWorkflow';
import {
  filterRecruitmentCandidates,
  filterRecruitmentJobs,
  filterRecruitmentSubmissions,
} from '../../utils/recruitmentAccessControl';

const BOARD_LABEL: Record<string, string> = Object.fromEntries(
  JOB_BOARDS.map((b) => [b.key, b.label])
);

/* -------------------------------------------------------------------------- */
/*  1. MY JOBS (ASSIGNED REQUIREMENTS)                                        */
/* -------------------------------------------------------------------------- */
export function MyRequirementsPage() {
  const {
    requirements: allRequirements,
    candidates: allCandidates,
    addRequirement,
    approveAndSyncRequirement,
    setActiveSection,
    launchSearchForJob,
    currentUser,
    accessProfile,
  } = useAts();
  const isRecruiter =
    accessProfile.recruitmentScope.tier === 'recruiter';
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<
    'all' | 'new' | 'in_progress' | 'submitted' | 'on_hold' | 'closed'
  >('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [importTab, setImportTab] = useState<'paste' | 'upload' | 'email' | 'manual'>('paste');
  const [jdText, setJdText] = useState('');
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [location, setLocation] = useState('');
  const [billRate, setBillRate] = useState('');
  const [payRate, setPayRate] = useState('');
  const [skills, setSkills] = useState('');

  const requirements = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, requirements),
    [allCandidates, accessProfile.recruitmentScope, requirements]
  );
  const visibleRequirements = requirements;

  const totalReqs = visibleRequirements.length;
  const activeCount = visibleRequirements.filter(
    (r) => r.status === 'Open' || r.status === 'Pending Approval'
  ).length;
  const filledCount = visibleRequirements.filter((r) => r.status === 'Closed').length;
  const totalSourced =
    visibleRequirements.reduce((sum, r) => sum + r.submissionsCount, 0) ||
    candidates.filter((c) => c.stage === 'Sourced').length;

  const filtered = useMemo(() => {
    return visibleRequirements.filter((r) => {
      if (tab === 'new' && r.status !== 'Pending Approval' && r.submissionsCount > 0) return false;
      if (tab === 'in_progress' && r.status !== 'Open') return false;
      if (tab === 'submitted' && r.submissionsCount === 0) return false;
      if (tab === 'on_hold' && r.status !== 'On Hold') return false;
      if (tab === 'closed' && r.status !== 'Closed') return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && r.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const clientSearchable =
          isRecruiter && r.sendClientToRecruiter === false ? '' : r.client.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          clientSearchable.includes(q) ||
          r.code.toLowerCase().includes(q) ||
          r.primarySkills.join(' ').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [visibleRequirements, tab, statusFilter, priorityFilter, search, isRecruiter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const newReq: JobRequirement = {
      id: `req-${Date.now()}`,
      code: `REQ-2026-0${Math.floor(430 + Math.random() * 500)}`,
      title: title.trim() || 'Senior Data Analyst',
      client,
      department: 'Enterprise Analytics',
      location,
      workMode: 'Hybrid',
      employmentType: 'Contract (C2C)',
      billRate,
      payRate,
      experience: '5–8 years',
      openings: 1,
      priority: 'High',
      status: 'Open',
      visaAllowed: ['US Citizen', 'Green Card'],
      primarySkills: skills.split(',').map((s) => s.trim()).filter(Boolean),
      secondarySkills: ['Excel', 'Power BI'],
      description:
        jdText.trim() ||
        'Deliver high-impact analytics, dashboards, and executive reporting for enterprise stakeholders.',
      assignedRecruiter: currentUser?.name || 'Aarav Patel',
      accountManager: 'Sophia Martinez',
      postedAt: new Date().toISOString().slice(0, 10),
      slaHours: 24,
      submissionsCount: 0,
      syncedToRecruitment: true,
    };
    addRequirement(newReq);
    setCreateOpen(false);
    setTitle('');
    setJdText('');
  };

  const priorityPill = (priority: JobRequirement['priority']) => {
    if (priority === 'High') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (priority === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-slate-50 text-slate-600 border-slate-200';
  };

  const statusPill = (status: JobRequirement['status']) => {
    if (status === 'Open') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (status === 'Pending Approval') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (status === 'On Hold') return 'bg-sky-50 text-sky-700 border-sky-200';
    return 'bg-slate-100 text-slate-600 border-slate-200';
  };

  const assignedTabs = [
    {id: 'all', label: 'All Assigned Jobs'},
    {id: 'new', label: 'New Jobs'},
    {id: 'in_progress', label: 'In Progress'},
    {id: 'submitted', label: 'Candidates Submitted'},
    {id: 'on_hold', label: 'On Hold'},
    {id: 'closed', label: 'Closed Jobs'},
  ] as const;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            My Jobs (Assigned Requirements)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Jobs assigned to {currentUser?.name || 'Aarav Patel'} by Sales Team. Search matching candidates or submit directly.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Add REQ
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('add-candidate')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add New Candidate
          </button>
        </div>
      </div>

      {/* 4 Pastel KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600">
            {totalReqs}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Total REQs</div>
          <div className="text-[11px] text-slate-400 mt-0.5">All requirements</div>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600">
            {activeCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Active</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Currently sourcing</div>
        </div>
        <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-sky-600">
            {filledCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Filled</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Positions closed</div>
        </div>
        <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-5">
          <div className="text-2xl font-bold font-mono tabular-nums text-purple-600">
            {totalSourced}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Total Sourced</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Candidates found</div>
        </div>
      </div>

      {/* 6 Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {assignedTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap border ${
              tab === item.id
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, client, REQ code..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-400"
          />
        </div>
        <div className="relative flex items-center">
          <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="pl-8 pr-7 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:border-indigo-400"
          >
            <option value="All">All Status</option>
            <option value="Open">Open</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="On Hold">On Hold</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white text-slate-700 focus:outline-none focus:border-indigo-400"
        >
          <option value="All">All Priority</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Normal">Normal</option>
        </select>
        <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap ml-auto px-1">
          {filtered.length} of {requirements.length} requirements
        </span>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase tracking-wider font-semibold text-slate-500">
            <tr>
              <th className="py-3.5 px-5">REQ / Title</th>
              <th className="py-3.5 px-4">Sales</th>
              <th className="py-3.5 px-4">Type</th>
              <th className="py-3.5 px-4">Priority</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Sourced</th>
              <th className="py-3.5 px-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-xs text-slate-400">
                  No requirements match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-indigo-600">
                        {r.code}
                      </span>
                      <span className="text-[11px] text-slate-400">{r.location}</span>
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">{r.title}</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {r.primarySkills.slice(0, 3).map((sk) => (
                        <span
                          key={sk}
                          className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] text-slate-600 font-medium"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-800">
                      {isRecruiter && r.sendClientToRecruiter === false ? 'Confidential Client' : r.client}
                    </div>
                    <div className="text-[11px] text-slate-400">{r.accountManager}</div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">
                    <div>{r.employmentType}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {isRecruiter ? r.payRate : `${r.billRate} / ${r.payRate}`}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${priorityPill(
                        r.priority
                      )}`}
                    >
                      {r.priority}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusPill(
                        r.status
                      )}`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-bold tabular-nums text-slate-800">
                    {r.submissionsCount}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    {r.status === 'Pending Approval' ? (
                      <button
                        type="button"
                        onClick={() => approveAndSyncRequirement(r.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold hover:bg-emerald-100"
                      >
                        Approve & Open
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => launchSearchForJob(r.id)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold hover:bg-indigo-100"
                      >
                        Search Dice →
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AddRequirementModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultApprovalMode="manager"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. MY CANDIDATES (JOB TITLE FOLDERS & SAGES DATABASE)                     */
/* -------------------------------------------------------------------------- */
export function MyCandidatesPage() {
  const {
    candidates: allCandidates,
    requirements: allRequirements,
    openCandidateModal,
    updateCandidateStage,
    setActiveSection,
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
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'folders' | 'list'>('folders');
  const [folderFilter, setFolderFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');

  const shortlistedCandidates = useMemo(
    () => candidates.filter((c) => c.shortlisted),
    [candidates]
  );

  const jobFolders = useMemo(
    () => Array.from(new Set(shortlistedCandidates.map((c) => c.title))).sort(),
    [shortlistedCandidates]
  );

  const filtered = useMemo(() => {
    return shortlistedCandidates.filter((c) => {
      if (folderFilter !== 'All' && c.title !== folderFilter) return false;
      if (sourceFilter !== 'All' && c.boardSource !== sourceFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.primarySkills.join(' ').toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [shortlistedCandidates, folderFilter, sourceFilter, search]);

  const groupedFolders = useMemo(() => {
    const map = new Map<string, Candidate[]>();
    filtered.forEach((c) => {
      const list = map.get(c.title) || [];
      list.push(c);
      map.set(c.title, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Main Unified White Card Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              My Candidates (Job Title Folders & SAGES Database)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Shortlisted candidates are automatically organized into unique Job Title-wise folders with their profiles and resumes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border bg-amber-50 text-amber-700 border-amber-200">
              <Star className="w-3 h-3" /> Shortlisted ({shortlistedCandidates.length})
            </span>

            <span className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('folders')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  viewMode === 'folders'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5" /> Folders ({groupedFolders.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                  viewMode === 'list' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" /> List
              </button>
            </div>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shortlisted candidates by name, job title folder, skills, location, email..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <select
            value={folderFilter}
            onChange={(e) => setFolderFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">All Job Title Folders</option>
            {jobFolders.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white text-slate-700"
          >
            <option value="All">All Sources</option>
            {JOB_BOARDS.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        {/* Content / Empty State */}
        {filtered.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center border-t border-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {shortlistedCandidates.length === 0
                ? 'No shortlisted candidates yet'
                : 'No matching shortlisted candidates'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              {shortlistedCandidates.length === 0
                ? 'Click Shortlist on any candidate in Candidate Search to save them into My Candidates.'
                : 'Try adjusting your search or filter criteria.'}
            </p>
            <button
              type="button"
              onClick={() => setActiveSection('dice-search')}
              className="mt-4 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
            >
              Go to Candidate Search
            </button>
          </div>
        ) : viewMode === 'folders' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
            {groupedFolders.map(([folderTitle, items]) => (
              <div
                key={folderTitle}
                className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {folderTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {items.length} candidate{items.length !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-indigo-600 tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2">
                  {items.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => openCandidateModal(c.id)}
                      className="w-full text-left bg-white border border-slate-200 rounded-xl p-3 hover:border-indigo-300 transition-colors flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar initials={c.initials} src={c.avatarUrl} alt={c.name} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {c.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {c.location} · {c.experienceYears}y exp
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                        {BOARD_LABEL[c.boardSource] || c.boardSource}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-slate-100 -mx-5 px-5 pt-2">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Job Title Folder</th>
                  <th className="py-3 px-4">Skills</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4 text-right">Rate</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4 text-right">Move Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar initials={c.initials} src={c.avatarUrl} alt={c.name} size="sm" />
                        <div>
                          <button
                            type="button"
                            onClick={() => openCandidateModal(c.id)}
                            className="font-semibold text-indigo-700 hover:underline"
                          >
                            {c.name}
                          </button>
                          <div className="text-[11px] text-slate-500">{c.location}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{c.title}</td>
                    <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                      {c.primarySkills.slice(0, 3).join(' · ')}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                        {BOARD_LABEL[c.boardSource] || c.boardSource}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {c.expectedRate}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText label={c.stage} tone={statusTone(c.stage)} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <select
                        value={c.stage}
                        onChange={(e) =>
                          updateCandidateStage(c.id, e.target.value as CandidateStage)
                        }
                        className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                      >
                        {(
                          [
                            'Sourced',
                            'Screened',
                            'Submitted',
                            'Interview',
                            'Rejected',
                            'Offer',
                            'Placed',
                          ] as CandidateStage[]
                        ).map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. RESUME PARSER PAGE (preserved)                                         */
/* -------------------------------------------------------------------------- */
export function ResumeParserPage() {
  const {addCandidate, openCandidateModal, currentUser} = useAts();
  const [rawText, setRawText] = useState(
    `Jordan Avery\nSenior Python & FastAPI Engineer\njordan.avery.dev@mail.com | +1 (415) 555-0184 | San Francisco, CA\nUS Citizen | $90/hr C2C | Available Immediately\n\nSkills: Python, FastAPI, PostgreSQL, Docker, AWS, Kubernetes, Redis`
  );
  const [name, setName] = useState('Jordan Avery');
  const [title, setTitle] = useState('Senior Python & FastAPI Engineer');
  const [email, setEmail] = useState('jordan.avery.dev@mail.com');
  const [phone, setPhone] = useState('+1 (415) 555-0184');
  const [location, setLocation] = useState('San Francisco, CA');
  const [rate, setRate] = useState('$90/hr C2C');
  const [skills, setSkills] = useState('Python, FastAPI, PostgreSQL, Docker, AWS');
  const [visa, setVisa] = useState<'US Citizen' | 'Green Card' | 'H1-B' | 'TN Visa'>('US Citizen');

  const handleExtract = () => {
    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines[0]) setName(lines[0]);
    if (lines[1]) setTitle(lines[1]);
    const emailMatch = rawText.match(/[\w.-]+@[\w.-]+\.\w+/);
    if (emailMatch) setEmail(emailMatch[0]);
    const phoneMatch = rawText.match(/\+?\d[\d\s()-]{8,}\d/);
    if (phoneMatch) setPhone(phoneMatch[0]);
    const skillsLine = lines.find((l) => l.toLowerCase().startsWith('skills:'));
    if (skillsLine) setSkills(skillsLine.replace(/skills:/i, '').trim());
    const rateMatch = rawText.match(/\$\d+\s*\/\s*hr[^\n|]*/i);
    if (rateMatch) setRate(rateMatch[0].trim());
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `cand-${Date.now()}`;
    const initials = name
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
    addCandidate({
      id,
      name,
      initials,
      title,
      location,
      timeZone: 'Pacific Time (PT)',
      email,
      phone,
      linkedInUrl: 'https://linkedin.com',
      boardSource: 'dice',
      stage: 'Sourced',
      onlineStatus: 'Recently Active',
      lastActive: 'Just parsed',
      profileUpdated: new Date().toISOString().slice(0, 10),
      experienceYears: 7,
      educationLevel: 'B.S. Computer Science',
      workAuthorization: visa,
      availability: 'Available Immediately',
      expectedRate: rate,
      currentSalary: '$145,000',
      relocation: 'Remote Only',
      matchPercent: 91,
      shortlisted: false,
      viewed: true,
      ownerRecruiter: currentUser?.name || 'Aarav Patel',
      summary: rawText.slice(0, 260),
      primarySkills: skills.split(',').map((s) => s.trim()).filter(Boolean),
      secondarySkills: ['Git', 'REST APIs'],
      preferredSkills: ['GraphQL'],
      certifications: [],
      employmentHistory: [
        {
          company: 'Recent Enterprise Role',
          role: title,
          period: '2022 – Present',
          location,
          highlights: ['Extracted via Resume Parser — review & enrich inside Section 17.'],
        },
      ],
      education: [
        {
          institution: 'University Degree',
          degree: 'B.S. Computer Science',
          year: '2018',
          location,
        },
      ],
      resumeVersions: [
        {
          id: `rv-${Date.now()}`,
          fileName: `${name.replace(/\s+/g, '_')}_Parsed_Resume.docx`,
          uploadedAt: 'Just now',
          format: 'DOCX',
          sizeKb: 164,
          note: 'Parsed from uploaded resume text',
          summary: 'Original parsed copy.',
        },
      ],
      profileChanges: [],
      notes: [],
      communications: [],
    });
    openCandidateModal(id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resume Parser"
        subtitle="Paste raw resume text or load a document snippet to extract structured candidate fields directly into the ATS database."
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" /> Source Resume Text
            </h2>
            <button
              type="button"
              onClick={handleExtract}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              <Sparkles className="w-3.5 h-3.5" /> Extract Fields
            </button>
          </div>
          <textarea
            rows={14}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500"
          />
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            Parsed Candidate Record Preview
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role Title</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Location</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Rate</label>
              <input value={rate} onChange={(e) => setRate(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Authorization</label>
              <select value={visa} onChange={(e) => setVisa(e.target.value as typeof visa)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                <option>US Citizen</option>
                <option>Green Card</option>
                <option>H1-B</option>
                <option>TN Visa</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Skills (comma separated)</label>
              <input value={skills} onChange={(e) => setSkills(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Save to Candidates & Open Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. AUTOMATED 7-STAGE RECRUITMENT PIPELINE                                 */
/* -------------------------------------------------------------------------- */
interface SevenStageConfig {
  id: CandidateStage;
  num: number;
  shortLabel: string;
  colTitle: string;
  ruleText: string;
  nextStage?: CandidateStage;
  nextLabel?: string;
  dotColor: string;
  barColor: string;
  cardBorder: string;
  colHeaderBg: string;
  colHeaderText: string;
  nextBtnBg: string;
  showSubmitBtn?: boolean;
}

const SEVEN_STAGES: SevenStageConfig[] = [
  {
    id: 'Sourced',
    num: 1,
    shortLabel: 'Sourced & Review',
    colTitle: '1. Sourced & Review',
    ruleText: 'Auto-parses resume & calculates job match %',
    nextStage: 'Screened',
    nextLabel: '→ Phone Screened',
    dotColor: 'bg-indigo-500',
    barColor: 'bg-indigo-600',
    cardBorder: 'border-slate-200',
    colHeaderBg: 'bg-slate-100 border-b border-slate-200',
    colHeaderText: 'text-slate-800',
    nextBtnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    showSubmitBtn: true,
  },
  {
    id: 'Screened',
    num: 2,
    shortLabel: 'Phone Screened',
    colTitle: '2. Phone Screened',
    ruleText: 'Logs screening notes & enables client submission',
    nextStage: 'Submitted',
    nextLabel: '→ Client Submitted',
    dotColor: 'bg-sky-500',
    barColor: 'bg-sky-500',
    cardBorder: 'border-sky-200',
    colHeaderBg: 'bg-sky-50 border-b border-sky-200',
    colHeaderText: 'text-sky-800',
    nextBtnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    showSubmitBtn: true,
  },
  {
    id: 'Submitted',
    num: 3,
    shortLabel: 'Sales Submitted',
    colTitle: '3. Sales Submitted',
    ruleText: 'Auto-creates Submission record & Sales Follow-up',
    nextStage: 'Interview',
    nextLabel: '→ Interviewing',
    dotColor: 'bg-blue-500',
    barColor: 'bg-blue-600',
    cardBorder: 'border-blue-200',
    colHeaderBg: 'bg-blue-50 border-b border-blue-200',
    colHeaderText: 'text-blue-800',
    nextBtnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
  {
    id: 'Interview',
    num: 4,
    shortLabel: 'Interviewing',
    colTitle: '4. Interviewing',
    ruleText: 'Auto-adds to Interviews & schedules reminders',
    nextStage: 'Offer',
    nextLabel: '→ Offer Extended',
    dotColor: 'bg-purple-500',
    barColor: 'bg-purple-600',
    cardBorder: 'border-purple-200',
    colHeaderBg: 'bg-purple-50 border-b border-purple-200',
    colHeaderText: 'text-purple-800',
    nextBtnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
  {
    id: 'Rejected',
    num: 5,
    shortLabel: 'Rejected',
    colTitle: '5. Rejected',
    ruleText: 'Adds to Rejected Candidates & stops follow-ups',
    dotColor: 'bg-rose-500',
    barColor: 'bg-rose-500',
    cardBorder: 'border-rose-200',
    colHeaderBg: 'bg-rose-50 border-b border-rose-200',
    colHeaderText: 'text-rose-800',
    nextBtnBg: 'bg-slate-800 text-white',
  },
  {
    id: 'Offer',
    num: 6,
    shortLabel: 'Offer Extended',
    colTitle: '6. Offer Extended',
    ruleText: 'Auto-adds to Offered Candidates & offer tracker',
    nextStage: 'Placed',
    nextLabel: '→ Placement / Closed',
    dotColor: 'bg-amber-500',
    barColor: 'bg-amber-500',
    cardBorder: 'border-amber-200',
    colHeaderBg: 'bg-amber-50 border-b border-amber-200',
    colHeaderText: 'text-amber-800',
    nextBtnBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  },
  {
    id: 'Placed',
    num: 7,
    shortLabel: 'Placement / Closed',
    colTitle: '7. Placement / Closed',
    ruleText: 'Auto-adds to Placements & updates KPI reports',
    dotColor: 'bg-emerald-500',
    barColor: 'bg-emerald-500',
    cardBorder: 'border-emerald-200',
    colHeaderBg: 'bg-emerald-50 border-b border-emerald-200',
    colHeaderText: 'text-emerald-800',
    nextBtnBg: 'bg-emerald-600 text-white',
  },
];

export function CandidatePipelinePage() {
  const {
    candidates: allCandidates,
    requirements: allRequirements,
    updateCandidateStage,
    addSubmission,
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
  const [view, setView] = useState<'kanban' | 'table' | 'funnel'>('kanban');
  const [search, setSearch] = useState('');
  const [titleFilter, setTitleFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [submitCandId, setSubmitCandId] = useState<string | null>(null);

  const jobTitles = useMemo(
    () => Array.from(new Set(candidates.map((c) => c.title))).sort(),
    [candidates]
  );

  const filtered = useMemo(() => {
    return candidates.filter((c) => {
      if (titleFilter !== 'All' && c.title !== titleFilter) return false;
      if (sourceFilter !== 'All' && c.boardSource !== sourceFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.ownerRecruiter.toLowerCase().includes(q) ||
          c.primarySkills.join(' ').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [candidates, titleFilter, sourceFilter, search]);

  const bucketStage = (c: Candidate): CandidateStage =>
    c.stage === 'Shortlisted' ? 'Sourced' : c.stage;

  const totalCount = Math.max(1, filtered.length);

  const handleQuickSubmit = (c: Candidate) => {
    setSubmitCandId(c.id);
  };

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            Automated 7-Stage Recruitment Pipeline
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time stage orchestration across Submissions, Interviews, Rejected, Offered, Placements & Follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-xl shadow-xs">
            {(
              [
                {id: 'kanban', label: 'Kanban Board', icon: Kanban},
                {id: 'table', label: 'Table View', icon: List},
                {id: 'funnel', label: 'Funnel & Rules', icon: TrendingDown},
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setView(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    view === t.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>
          <div className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-600 whitespace-nowrap">
            Owner: <span className="font-bold text-slate-900">{currentUser?.name || 'Aarav Patel'}</span>
          </div>
        </div>
      </div>

      {/* 7 Mini Stage-Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5">
        {SEVEN_STAGES.map((st) => {
          const count = filtered.filter((c) => bucketStage(c) === st.id).length;
          const pct = filtered.length ? Math.round((count / totalCount) * 100) : 0;
          return (
            <div
              key={st.id}
              className={`bg-white border ${st.cardBorder} rounded-xl p-3 flex flex-col justify-between gap-2`}
            >
              <div className="flex items-center justify-between text-[10px] font-semibold">
                <span className="inline-flex items-center gap-1 text-slate-500 uppercase tracking-wide">
                  <span className={`w-1.5 h-1.5 rounded-full ${st.dotColor}`} />
                  Stage {st.num}
                </span>
                <span className="font-mono text-slate-500 tabular-nums">{pct}%</span>
              </div>
              <div>
                <div className="text-xl font-bold font-mono tabular-nums text-slate-900 leading-none">
                  {count}
                </div>
                <div className="text-[11px] font-semibold text-slate-700 mt-1 truncate">
                  {st.shortLabel}
                </div>
              </div>
              <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${st.barColor}`}
                  style={{width: `${Math.min(100, Math.max(count ? 12 : 0, pct))}%`}}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Search & Filters Row */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Candidate Name, Job Title, Recruiter, Skills..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-400"
          />
        </div>
        <select
          value={titleFilter}
          onChange={(e) => setTitleFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white text-slate-700"
        >
          <option value="All">All Job Titles</option>
          {jobTitles.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-white text-slate-700"
        >
          <option value="All">All Sources</option>
          {JOB_BOARDS.map((b) => (
            <option key={b.key} value={b.key}>
              {b.label}
            </option>
          ))}
        </select>
      </div>

      {/* KANBAN BOARD */}
      {view === 'kanban' && (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max items-start">
            {SEVEN_STAGES.map((st) => {
              const items = filtered.filter((c) => bucketStage(c) === st.id);
              return (
                <div
                  key={st.id}
                  className="w-[248px] shrink-0 bg-slate-50/90 border border-slate-200 rounded-2xl overflow-hidden"
                >
                  <div className={`px-3 py-2.5 flex items-center justify-between ${st.colHeaderBg}`}>
                    <span className={`text-xs font-bold ${st.colHeaderText}`}>{st.colTitle}</span>
                    <span className="px-1.5 py-0.5 rounded-md bg-white/80 text-[11px] font-mono font-bold text-slate-700 tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <div className="px-3 py-2 text-[10px] text-slate-500 border-b border-slate-200/70 bg-white/60 flex items-start gap-1">
                    <Zap className="w-3 h-3 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{st.ruleText}</span>
                  </div>

                  <div className="p-2.5 space-y-2.5 max-h-[640px] overflow-y-auto">
                    {items.length === 0 ? (
                      <div className="py-8 text-center text-[11px] text-slate-400 italic">
                        No candidates in {st.shortLabel}
                      </div>
                    ) : (
                      items.map((c) => {
                        const linkedReq = requirements.find((r) => r.id === c.assignedReqId) || requirements[0];
                        return (
                          <div
                            key={c.id}
                            className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-2xs hover:border-indigo-300 transition-colors"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openCandidateModal(c.id)}
                                className="text-left text-xs font-bold text-slate-900 hover:text-indigo-700 leading-tight"
                              >
                                {c.name}
                              </button>
                              <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 text-[10px] font-semibold shrink-0">
                                {BOARD_LABEL[c.boardSource] || c.boardSource}
                              </span>
                            </div>

                            <div className="text-[11px] text-slate-600 truncate">{c.title}</div>

                            <div className="flex items-center justify-between text-[10px] text-slate-500 tabular-nums">
                              <span className="inline-flex items-center gap-0.5 truncate">
                                <MapPin className="w-2.5 h-2.5 shrink-0" />
                                {c.location}
                              </span>
                              <span className="font-semibold text-slate-700 shrink-0 ml-1">
                                {c.experienceYears}y exp
                              </span>
                            </div>

                            {linkedReq && st.num <= 4 && (
                              <div className="px-2 py-1 rounded-md bg-indigo-50/70 text-indigo-700 text-[10px] font-medium truncate">
                                {linkedReq.code} · {linkedReq.client}
                              </div>
                            )}

                            <div className="flex flex-wrap gap-1">
                              {c.primarySkills.slice(0, 3).map((sk) => (
                                <span
                                  key={sk}
                                  className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium"
                                >
                                  {sk}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
                              <button
                                type="button"
                                onClick={() => openCandidateModal(c.id)}
                                className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[10px] font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                              >
                                <Eye className="w-3 h-3" /> Profile
                              </button>
                              <button
                                type="button"
                                onClick={() => openCandidateModal(c.id)}
                                className="flex-1 inline-flex items-center justify-center gap-1 py-1 text-[10px] font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                              >
                                <History className="w-3 h-3" /> History
                              </button>
                            </div>

                            {st.showSubmitBtn && (
                              <button
                                type="button"
                                onClick={() => handleQuickSubmit(c)}
                                className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-semibold"
                              >
                                <Send className="w-2.5 h-2.5" /> Submit Candidate
                              </button>
                            )}

                            {st.nextStage && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => updateCandidateStage(c.id, st.nextStage!)}
                                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-semibold whitespace-nowrap ${st.nextBtnBg}`}
                                >
                                  {st.nextLabel}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCandidateStage(
                                      c.id,
                                      'Rejected',
                                      'Rejected during pipeline review'
                                    )
                                  }
                                  className="px-2 py-1.5 rounded-lg text-[10px] font-semibold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100"
                                >
                                  Reject
                                </button>
                              </div>
                            )}

                            {st.id === 'Rejected' && (
                              <button
                                type="button"
                                onClick={() => updateCandidateStage(c.id, 'Sourced')}
                                className="w-full py-1.5 rounded-lg text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100"
                              >
                                Reactivate to Sourced
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TABLE VIEW */}
      {view === 'table' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider font-semibold text-slate-500">
              <tr>
                <th className="py-3.5 px-5">Candidate</th>
                <th className="py-3.5 px-4">Role & Location</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Stage</th>
                <th className="py-3.5 px-4 text-right">Match</th>
                <th className="py-3.5 px-5 text-right">Move Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5">
                    <button
                      type="button"
                      onClick={() => openCandidateModal(c.id)}
                      className="font-semibold text-indigo-700 hover:underline"
                    >
                      {c.name}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-slate-700">
                    {c.title} · <span className="text-slate-400">{c.location}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                      {BOARD_LABEL[c.boardSource] || c.boardSource}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <StatusText label={bucketStage(c)} tone={statusTone(c.stage)} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {c.matchPercent}%
                  </td>
                  <td className="py-3 px-5 text-right">
                    <select
                      value={bucketStage(c)}
                      onChange={(e) =>
                        updateCandidateStage(c.id, e.target.value as CandidateStage)
                      }
                      className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                    >
                      {SEVEN_STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.num}. {s.shortLabel}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* FUNNEL & RULES VIEW */}
      {view === 'funnel' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Stage Conversion Funnel & Automation Rules
          </h3>
          {SEVEN_STAGES.map((st) => {
            const count = filtered.filter((c) => bucketStage(c) === st.id).length;
            const max = Math.max(1, ...SEVEN_STAGES.map((x) => filtered.filter((c) => bucketStage(c) === x.id).length));
            const pct = Math.max(count ? 10 : 2, Math.round((count / max) * 100));
            return (
              <div
                key={st.id}
                className="grid grid-cols-1 md:grid-cols-[200px_1fr_60px] items-center gap-4"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">{st.colTitle}</div>
                  <div className="text-[11px] text-slate-400">{st.ruleText}</div>
                </div>
                <div className="h-7 bg-slate-100 rounded-xl overflow-hidden">
                  <div
                    className={`h-full rounded-xl transition-all flex items-center justify-end pr-2.5 text-[11px] font-mono text-white ${st.barColor}`}
                    style={{width: `${pct}%`}}
                  >
                    {count > 0 ? `${Math.round((count / totalCount) * 100)}%` : ''}
                  </div>
                </div>
                <span className="text-sm font-mono font-bold tabular-nums text-right text-slate-900">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <CandidateSubmissionModal
        open={Boolean(submitCandId)}
        onClose={() => setSubmitCandId(null)}
        candidateId={submitCandId}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. SUBMISSIONS                                                            */
/* -------------------------------------------------------------------------- */
export function SubmissionsPage() {
  const {
    submissions: allSubmissions,
    candidates: allCandidates,
    requirements: allRequirements,
    addSubmission,
    updateSubmissionStatus,
    setActiveSection,
    notify,
    currentUser,
    accessProfile,
  } = useAts();
  const isRecruiter =
    accessProfile.recruitmentScope.tier === 'recruiter';
  const requirements = useMemo(
    () => filterRecruitmentJobs(allRequirements, accessProfile.recruitmentScope),
    [allRequirements, accessProfile.recruitmentScope]
  );
  const candidates = useMemo(
    () => filterRecruitmentCandidates(allCandidates, accessProfile.recruitmentScope, requirements),
    [allCandidates, accessProfile.recruitmentScope, requirements]
  );
  const submissions = useMemo(
    () => filterRecruitmentSubmissions(allSubmissions, accessProfile.recruitmentScope, requirements),
    [allSubmissions, accessProfile.recruitmentScope, requirements]
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [candId, setCandId] = useState(candidates[0]?.id || '');
  const [reqId, setReqId] = useState(requirements[0]?.id || '');

  const filtered = useMemo(() => {
    return submissions.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (s.submissionCode || s.id).toLowerCase().includes(q) ||
          s.candidateName.toLowerCase().includes(q) ||
          s.reqCode.toLowerCase().includes(q) ||
          s.reqTitle.toLowerCase().includes(q) ||
          s.client.toLowerCase().includes(q) ||
          s.recruiter.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [submissions, search, statusFilter]);

  const pendingCount = submissions.filter((s) => {
    const n = normalizeSubmissionStatus(s.status);
    return (
      n === 'Pending Approval' ||
      n === 'Pending Sales Review' ||
      n === 'Submitted to Sales' ||
      n === 'Under Client Review'
    );
  }).length;
  const interviewReqCount = submissions.filter(
    (s) => s.status === 'Interview Requested' || s.status === 'Interview Scheduled'
  ).length;
  const selectedCount = submissions.filter(
    (s) => s.status === 'Shortlisted' || s.status === 'Client Shortlisted' || s.status === 'Selected'
  ).length;
  const rejectedCount = submissions.filter((s) => s.status === 'Rejected').length;
  const placedCount = candidates.filter((c) => c.stage === 'Placed').length;

  const statusPill = (status: string) => {
    if (status === 'Shortlisted' || status === 'Client Shortlisted' || status === 'Selected')
      return 'bg-amber-50 text-amber-700 border-amber-200';
    if (status === 'Interview Requested' || status === 'Interview Scheduled')
      return 'bg-violet-50 text-violet-700 border-violet-200';
    if (status === 'Rejected') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (status === 'Submitted to Sales') return 'bg-blue-50 text-blue-700 border-blue-200';
    if (status === 'Pending TL Approval' || status === 'Pending Sales Review' || status === 'Pending Approval')
      return 'bg-amber-50 text-amber-800 border-amber-200';
    if (status === 'Submitted to Client') return 'bg-teal-50 text-teal-700 border-teal-200';
    if (status === 'Submitted to End Client') return 'bg-sky-50 text-sky-800 border-sky-200';
    return 'bg-sky-50 text-sky-700 border-sky-200';
  };

  const displayStatus = (status: string) =>
    getRecruiterSubmissionStatusLabel(status as typeof submissions[number]['status']);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const cand = candidates.find((c) => c.id === candId);
    const req = requirements.find((r) => r.id === reqId);
    if (!cand || !req) return;
    addSubmission({
      id: `sub-${Date.now()}`,
      submissionCode: `SUB-${Math.floor(1003 + Math.random() * 800)}`,
      candidateId: cand.id,
      candidateName: cand.name,
      reqId: req.id,
      reqCode: req.code,
      reqTitle: req.title,
      client: req.client,
      recruiter: currentUser?.name || 'Nick',
      submittedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
      payRate: cand.expectedRate,
      billRate: req.billRate,
      visa: cand.workAuthorization,
      status: 'Submitted to Sales',
      feedback: 'Confirmed & submitted to Sales Dashboard for client review.',
      rtrSigned: true,
    });
    setModalOpen(false);
  };

  const selectedSubmission = submissions.find((s) => s.id === selectedSubmissionId) || null;
  if (selectedSubmission) {
    return (
      <SubmissionDetailView
        submission={selectedSubmission}
        onBack={() => setSelectedSubmissionId(null)}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Send className="w-5 h-5 text-indigo-600" />
            Submissions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage candidate submissions, client feedback, interviews and hiring progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> New Submission
          </button>
          <button
            type="button"
            onClick={() => notify('Bulk submission import ready — select candidates from Pipeline', 'info')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" /> Bulk Submission
          </button>
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'sages-submissions.csv',
                filtered.map((s) => {
                  const baseRow = {
                    SubmissionID: s.submissionCode || s.id,
                    Candidate: s.candidateName,
                    JobTitle: s.reqTitle,
                    Sales: s.client,
                    Recruiter: s.recruiter,
                    SubmittedDate: s.submittedAt,
                    PayRate: s.payRate,
                    Status: s.status,
                  };
                  return isRecruiter ? baseRow : {...baseRow, BillRate: s.billRate};
                })
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => notify('Submissions synced with Sales Portal', 'success')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('reports')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-xl hover:bg-indigo-100 whitespace-nowrap"
          >
            <BarChart3 className="w-3.5 h-3.5" /> Submission Reports
          </button>
        </div>
      </div>

      {/* 6 Pastel KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4">
          <div className="text-2xl font-bold font-mono tabular-nums text-indigo-600">
            {submissions.length}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Total Submissions</div>
          <div className="text-[11px] text-slate-400">All-time</div>
        </div>
        <div className="bg-sky-50/70 border border-sky-100 rounded-2xl p-4">
          <div className="text-2xl font-bold font-mono tabular-nums text-sky-600">
            {pendingCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Pending Review</div>
          <div className="text-[11px] text-slate-400">Awaiting client</div>
        </div>
        <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-4">
          <div className="text-2xl font-bold font-mono tabular-nums text-purple-600">
            {interviewReqCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Interview Requested</div>
          <div className="text-[11px] text-slate-400">Sales requests</div>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-4">
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600">
            {selectedCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Selected</div>
          <div className="text-[11px] text-slate-400">Sales selections</div>
        </div>
        <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-4">
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-600">
            {rejectedCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Rejected</div>
          <div className="text-[11px] text-slate-400">Sales rejections</div>
        </div>
        <div className="bg-amber-50/70 border border-amber-100 rounded-2xl p-4">
          <div className="text-2xl font-bold font-mono tabular-nums text-amber-600">
            {placedCount}
          </div>
          <div className="text-xs font-bold text-slate-800 mt-1">Placed</div>
          <div className="text-[11px] text-slate-400">Successful hires</div>
        </div>
      </div>

      {/* Search + Advanced Filters Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Submission ID, Candidate, Email, Job ID, Job Title, Sales, Recruiter..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Filter className="w-3.5 h-3.5" /> Advanced Filters
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">Status: All</option>
              <option value="Pending Sales Review">Submitted (Pending Sales Review)</option>
              <option value="Pending TL Approval">Submitted (Pending Review)</option>
              <option value="Submitted to Sales">Submitted to Sales</option>
              <option value="Submitted to Client">Submitted to Client</option>
              <option value="Submitted to End Client">Submitted to End Client</option>
              <option value="Client Review">Client Review</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interview Requested">Interview Requested</option>
              <option value="Rejected">Rejected</option>
            </select>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setSearch('');
              }}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              Reset
            </button>
          </div>
        )}
      </div>

      {/* Submissions Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase tracking-wider font-semibold text-slate-500">
            <tr>
              <th className="py-3.5 px-4 w-10">
                <input
                  type="checkbox"
                  checked={filtered.length > 0 && selectedIds.length === filtered.length}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filtered.map((s) => s.id) : [])
                  }
                  className="rounded border-slate-300"
                />
              </th>
              <th className="py-3.5 px-3">Submission ID</th>
              <th className="py-3.5 px-4">Candidate</th>
              <th className="py-3.5 px-4">Job Title</th>
              <th className="py-3.5 px-4">Sales</th>
              <th className="py-3.5 px-4">Recruiter</th>
              <th className="py-3.5 px-4">Submitted Date</th>
              <th className="py-3.5 px-4">{isRecruiter ? 'Pay Rate' : 'Pay / Bill Rate'}</th>
              <th className="py-3.5 px-4">Current Status</th>
              <th className="py-3.5 px-4">Last Updated</th>
              <th className="py-3.5 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((s, idx) => {
              const code = s.submissionCode || `SUB-${1001 + idx}`;
              return (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(s.id)}
                      onChange={() => toggleSelect(s.id)}
                      className="rounded border-slate-300"
                    />
                  </td>
                  <td className="py-3.5 px-3">
                    <button
                      type="button"
                      onClick={() => setSelectedSubmissionId(s.id)}
                      className="font-mono font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
                    >
                      {code}
                    </button>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{s.candidateName}</td>
                  <td className="py-3.5 px-4 text-slate-700">{s.reqTitle}</td>
                  <td className="py-3.5 px-4 text-slate-600">{s.client}</td>
                  <td className="py-3.5 px-4 text-slate-600">{s.recruiter}</td>
                  <td className="py-3.5 px-4 text-slate-500 font-mono tabular-nums whitespace-nowrap">
                    {s.submittedAt}
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                    <span className="text-slate-700">{s.payRate}</span>
                    {!isRecruiter && (
                      <>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="font-bold text-indigo-600">{s.billRate}</span>
                      </>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${statusPill(
                        s.status
                      )}`}
                    >
                      {displayStatus(s.status)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                    {idx === 0 ? '2 hours ago' : 'Today, 9:40 AM'}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedSubmissionId(s.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> View
                      </button>
                      {(s.status === 'Pending TL Approval' || s.status === 'Pending Sales Review') && (
                        <button
                          type="button"
                          onClick={() => updateSubmissionStatus(s.id, 'Submitted to Sales', 'Forwarded to Sales Dashboard')}
                          className="text-[11px] text-blue-700 font-semibold hover:underline"
                        >
                          Send to Sales
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={11} className="py-12 text-center text-xs text-slate-400">
                  No submissions match your search criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <CandidateSubmissionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
