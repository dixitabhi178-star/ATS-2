import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Download,
  Eye,
  FileText,
  FileUp,
  Globe,
  History,
  Mail,
  MapPin,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  StickyNote,
  X,
} from 'lucide-react';
import {Candidate, JobBoardKey} from '../../types/ats';
import {JOB_BOARDS} from '../../data/roles';
import {useAts} from '../../context/AtsContext';
import {
  Avatar,
  EmptyState,
  PageHeader,
  StatusText,
  statusTone,
} from '../shared/UIPrimitives';
import {CandidateSubmissionModal} from './CandidateSubmissionModal';
import {
  getAvailableCredits,
  makeCreditIdempotencyKey,
} from '../../utils/diceCredits';
import {INITIAL_JOB_MANAGEMENT_STATE} from '../../data/jobManagementDefaults';
import {
  buildJdCatalog,
  buildSearchCriteriaFromJd,
  parseFreeTextJdToCriteria,
} from '../../utils/jdSearchCriteria';

const DEFAULT_SKILLS = [
  'Business Analysis',
  'Data Analysis',
  'Requirements Gathering',
  'Business Process Analysis',
  'Stakeholder Management',
  'Data Interpretation & Reporting',
  'Problem Solving',
  'Process Improvement',
  'Strong Communication Skills',
  'Documentation',
];

const DEFAULT_DICE_QUERY = '("BUSINESS ANALYST") AND ("DATA ANALYSIS") AND (SQL) AND (TABLEAU)';

const WORK_PERMIT_OPTIONS = [
  'US citizenship',
  'Green card',
  'Has H1B',
  'Needs H1B sponsorship',
  'TN permit holder',
  'Employment auth document',
];

function isDiceSeedCandidate(c: Candidate): boolean {
  return c.boardSource === 'dice' && c.id.startsWith('dice-');
}

function isInternalDbCandidate(c: Candidate): boolean {
  return !c.id.startsWith('dice-') || c.shortlisted || c.stage !== 'Sourced' || c.boardSource !== 'dice';
}

function getInternalDbTag(c: Candidate): string {
  if (!c.id.startsWith('dice-')) return 'Internal DB · Added';
  if (c.stage !== 'Sourced') return `Internal DB · ${c.stage}`;
  if (c.shortlisted) return 'Internal DB · Shortlisted';
  return 'Internal DB';
}

function matchesBooleanOrKeywords(haystack: string, rawQuery: string): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) return true;
  const hay = haystack.toLowerCase();

  // Split by OR groups when Boolean OR is explicitly used
  if (/\bOR\b/i.test(trimmed)) {
    const orBranches = trimmed.split(/\bOR\b/i);
    return orBranches.some((branch) => matchesAndTerms(hay, branch));
  }
  return matchesAndTerms(hay, trimmed);
}

function matchesAndTerms(hay: string, expr: string): boolean {
  const cleaned = expr.replace(/[()]/g, ' ');
  const tokens: string[] = [];
  const quoteRegex = /"([^"]+)"|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = quoteRegex.exec(cleaned)) !== null) {
    const token = (match[1] || match[2] || '').trim();
    if (!token) continue;
    if (/^(AND|OR|NOT)$/i.test(token)) continue;
    tokens.push(token.toLowerCase());
  }
  if (tokens.length === 0) return true;
  return tokens.every((tok) => hay.includes(tok));
}

function matchesWorkPermit(workAuth: string, selectedPermits: string[]): boolean {
  if (selectedPermits.length === 0) return true;
  const auth = workAuth.toLowerCase();
  return selectedPermits.some((permit) => {
    const p = permit.toLowerCase();
    if (p.includes('us citizenship')) return auth.includes('us citizen') || auth.includes('citizen');
    if (p.includes('green card')) return auth.includes('green card') || auth.includes('gc');
    if (p.includes('has h1b')) return auth.includes('h1b') && !auth.includes('need');
    if (p.includes('needs h1b')) return auth.includes('opt') || auth.includes('cpt') || auth.includes('sponsor') || auth.includes('h1b');
    if (p.includes('tn permit')) return auth.includes('tn');
    if (p.includes('employment auth')) return auth.includes('ead') || auth.includes('auth');
    return auth.includes(p);
  });
}

function getCandidateHaystack(c: Candidate): string {
  return [
    c.name,
    c.title,
    c.location,
    c.email,
    c.phone,
    c.workAuthorization,
    c.summary,
    ...c.primarySkills,
    ...c.secondarySkills,
    ...c.preferredSkills,
    ...c.certifications,
    ...c.employmentHistory.map((e) => `${e.company} ${e.role}`),
  ]
    .join(' ')
    .toLowerCase();
}

export function ResumeSearchHubPage() {
  const {candidates} = useAts();
  const [searchMode, setSearchMode] = useState<'dice' | 'internal'>('dice');

  const diceCount = useMemo(
    () => candidates.filter(isDiceSeedCandidate).length,
    [candidates]
  );
  const internalCount = useMemo(
    () => candidates.filter(isInternalDbCandidate).length,
    [candidates]
  );

  return (
    <div className="space-y-5">
      {/* Module Header + Two Independent Search Options */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-4 border-b border-slate-200/80">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1 tabular-nums">
              {diceCount.toLocaleString()} Dice profiles · {internalCount.toLocaleString()} Internal DB profiles
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Resume Search
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Choose an independent search source. Filters, keywords, and pagination stay isolated for each option.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5" role="tablist" aria-label="Resume search sources">
          <button
            type="button"
            role="tab"
            aria-selected={searchMode === 'dice'}
            onClick={() => setSearchMode('dice')}
            className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
              searchMode === 'dice'
                ? 'bg-white border-blue-600 ring-1 ring-blue-600/20 shadow-xs'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                searchMode === 'dice'
                  ? 'bg-blue-600 text-white'
                  : 'bg-blue-50 text-blue-700'
              }`}
            >
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  1. Search by Dice
                </span>
                <span
                  className={`text-xs font-mono font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                    searchMode === 'dice'
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {diceCount.toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Search external Dice candidate resumes with Boolean keywords, skills, location, and work authorization filters.
              </p>
            </div>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={searchMode === 'internal'}
            onClick={() => setSearchMode('internal')}
            className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3.5 ${
              searchMode === 'internal'
                ? 'bg-white border-teal-600 ring-1 ring-teal-600/20 shadow-xs'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
            }`}
          >
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                searchMode === 'internal'
                  ? 'bg-teal-600 text-white'
                  : 'bg-teal-50 text-teal-700'
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900">
                  2. Search by My Internal DB
                </span>
                <span
                  className={`text-xs font-mono font-semibold tabular-nums px-2 py-0.5 rounded-md ${
                    searchMode === 'internal'
                      ? 'bg-teal-50 text-teal-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {internalCount.toLocaleString()}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Search saved internal talent, parsed resumes, manually added profiles, shortlisted, and active-stage candidates.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Both search panels remain mounted so state stays completely independent */}
      <div className={searchMode === 'dice' ? 'block' : 'hidden'}>
        <JobBoardSearchPage
          boardKey="dice"
          mode="dice"
          onSwitchMode={setSearchMode}
        />
      </div>
      <div className={searchMode === 'internal' ? 'block' : 'hidden'}>
        <JobBoardSearchPage
          boardKey="dice"
          mode="internal"
          onSwitchMode={setSearchMode}
        />
      </div>
    </div>
  );
}

export function JobBoardSearchPage({
  boardKey,
  mode = 'board',
  onSwitchMode,
}: {
  boardKey: JobBoardKey;
  mode?: 'board' | 'dice' | 'internal';
  onSwitchMode?: (mode: 'dice' | 'internal') => void;
}) {
  const {
    candidates,
    requirements,
    jobAssignments,
    boardCredits,
    openCandidateModal,
    toggleShortlist,
    recordSearch,
    recordDownload,
    addCandidateNote,
    notify,
    currentUser,
    setActiveSection,
    activeSearchJobId,
    setActiveSearchJobId,
    getCurrentRecruiterCreditAccount,
    diceCreditSettings,
    consumeDiceCredits,
  } = useAts();

  const jdCatalog = useMemo(
    () => buildJdCatalog(requirements, jobAssignments, INITIAL_JOB_MANAGEMENT_STATE.jobs),
    [requirements, jobAssignments]
  );

  const selectedJd = useMemo(() => {
    if (!activeSearchJobId) return null;
    const target = activeSearchJobId.toLowerCase();
    return (
      jdCatalog.find(
        (j) => j.id.toLowerCase() === target || j.code.toLowerCase() === target
      ) || null
    );
  }, [jdCatalog, activeSearchJobId]);

  const diceAccount = getCurrentRecruiterCreditAccount();

  const isInternal = mode === 'internal';
  const board = JOB_BOARDS.find((b) => b.key === boardKey)!;
  const sourceLabel = isInternal ? 'My Internal DB' : board.label;

  const [filtersOpen, setFiltersOpen] = useState(true);
  const [query, setQuery] = useState(isInternal ? '' : DEFAULT_DICE_QUERY);
  const [jobTitle, setJobTitle] = useState(isInternal ? '' : 'Business/Data Analyst Opportunity');
  const [skills, setSkills] = useState<string[]>(isInternal ? [] : DEFAULT_SKILLS);
  const [newSkill, setNewSkill] = useState('');
  const [locationFilter, setLocationFilter] = useState(isInternal ? '' : 'Houston, TX');
  const [radius, setRadius] = useState(isInternal ? '' : '50');
  const [minYears, setMinYears] = useState(isInternal ? '' : '3');
  const [lastActive, setLastActive] = useState(isInternal ? 'Any time' : 'Last 90 days');
  const [employmentType, setEmploymentType] = useState('Any');
  const [selectedPermits, setSelectedPermits] = useState<string[]>(
    isInternal
      ? []
      : [
          'US citizenship',
          'Green card',
          'Has H1B',
          'Needs H1B sponsorship',
          'TN permit holder',
        ]
  );
  const [willingRelocate, setWillingRelocate] = useState(false);
  const [hasEmail, setHasEmail] = useState(false);
  const [hasPhone, setHasPhone] = useState(false);
  const [excludeThirdParty, setExcludeThirdParty] = useState(!isInternal);
  const [criteriaApplied, setCriteriaApplied] = useState(isInternal);
  const [jdPanelOpen, setJdPanelOpen] = useState(false);
  const [jdTextInput, setJdTextInput] = useState('');
  const [syncedJdLabel, setSyncedJdLabel] = useState<string | null>(null);
  const lastAppliedJobRef = useRef<string | null>(null);

  const applyCriteria = (
    c: ReturnType<typeof buildSearchCriteriaFromJd>,
    label: string,
    applyImmediately: boolean
  ) => {
    setQuery(c.query);
    setJobTitle(c.jobTitle);
    setSkills(c.skills);
    setLocationFilter(c.location);
    setRadius(c.radius);
    setMinYears(c.minYears);
    setLastActive(c.lastActive);
    setEmploymentType(c.employmentType);
    setSyncedJdLabel(label);
    if (applyImmediately) {
      setCriteriaApplied(true);
    }
    setPage(1);
  };

  useEffect(() => {
    if (!activeSearchJobId || !selectedJd) return;
    const key = `${selectedJd.id}:${selectedJd.code}:${selectedJd.description.length}`;
    if (lastAppliedJobRef.current === key) return;
    lastAppliedJobRef.current = key;
    const parsed = buildSearchCriteriaFromJd(selectedJd);
    applyCriteria(parsed, `${selectedJd.code} — ${selectedJd.title}`, true);
    setJdTextInput(selectedJd.description);
  }, [activeSearchJobId, selectedJd]);

  const [tab, setTab] = useState<'all' | 'updated' | 'online' | 'shortlisted' | 'viewed'>('all');
  const [resultFilter, setResultFilter] = useState('');
  const [submitCandId, setSubmitCandId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const boardCandidates = useMemo(() => {
    if (isInternal) return candidates.filter(isInternalDbCandidate);
    if (mode === 'dice') return candidates.filter(isDiceSeedCandidate);
    return candidates.filter((c) => c.boardSource === boardKey);
  }, [candidates, boardKey, isInternal, mode]);

  const hasActiveCriteria = useMemo(() => {
    return Boolean(
      query.trim() ||
        jobTitle.trim() ||
        skills.length > 0 ||
        locationFilter.trim() ||
        minYears.trim() ||
        selectedPermits.length > 0 ||
        willingRelocate ||
        hasEmail ||
        hasPhone
    );
  }, [
    query,
    jobTitle,
    skills.length,
    locationFilter,
    minYears,
    selectedPermits.length,
    willingRelocate,
    hasEmail,
    hasPhone,
  ]);

  const filtered = useMemo(() => {
    const shouldApplyForm = isInternal || criteriaApplied;
    const minYrsNum = Number(minYears);
    const hasMinYrs = Boolean(minYears.trim()) && !Number.isNaN(minYrsNum) && minYrsNum > 0;

    return boardCandidates.filter((c) => {
      if (tab === 'updated' && c.profileUpdated < '2026-12-10') return false;
      if (
        tab === 'online' &&
        c.onlineStatus !== 'Online Now' &&
        c.onlineStatus !== 'Recently Active'
      ) {
        return false;
      }
      if (tab === 'shortlisted' && !c.shortlisted) return false;
      if (tab === 'viewed' && !c.viewed) return false;

      if (shouldApplyForm) {
        const hay = getCandidateHaystack(c);
        if (query.trim() && !matchesBooleanOrKeywords(hay, query)) return false;
        if (jobTitle.trim()) {
          const titleTokens = jobTitle
            .toLowerCase()
            .split(/[\s/,&-]+/)
            .filter((t) => t.length > 2 && t !== 'opportunity');
          const titleHay = `${c.title} ${c.summary}`.toLowerCase();
          if (titleTokens.length > 0 && !titleTokens.some((tok) => titleHay.includes(tok))) {
            return false;
          }
        }
        if (skills.length > 0) {
          const lowerSkills = skills.map((s) => s.toLowerCase());
          if (!lowerSkills.some((sk) => hay.includes(sk))) return false;
        }
        if (locationFilter.trim()) {
          const locCity = locationFilter.split(',')[0].trim().toLowerCase();
          if (locCity && !c.location.toLowerCase().includes(locCity)) return false;
        }
        if (hasMinYrs && c.experienceYears < minYrsNum) return false;
        if (selectedPermits.length > 0 && !matchesWorkPermit(c.workAuthorization, selectedPermits)) {
          return false;
        }
        if (willingRelocate && c.relocation.toLowerCase().includes('no')) return false;
        if (hasEmail && !c.email.trim()) return false;
        if (hasPhone && !c.phone.trim()) return false;
      }

      if (resultFilter.trim()) {
        const q = resultFilter.toLowerCase();
        const hay = [c.name, c.title, c.location, ...c.primarySkills, c.email]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    boardCandidates,
    tab,
    resultFilter,
    isInternal,
    criteriaApplied,
    query,
    jobTitle,
    skills,
    locationFilter,
    minYears,
    selectedPermits,
    willingRelocate,
    hasEmail,
    hasPhone,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const updatedCount = useMemo(
    () => boardCandidates.filter((c) => c.profileUpdated >= '2026-12-10').length,
    [boardCandidates]
  );
  const shortlistedCount = useMemo(
    () => boardCandidates.filter((c) => c.shortlisted).length,
    [boardCandidates]
  );
  const viewedCount = useMemo(
    () => boardCandidates.filter((c) => c.viewed).length,
    [boardCandidates]
  );

  const togglePermit = (permit: string) => {
    setSelectedPermits((prev) =>
      prev.includes(permit) ? prev.filter((p) => p !== permit) : [...prev, permit]
    );
    setPage(1);
  };

  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newSkill.trim()) {
      e.preventDefault();
      if (!skills.includes(newSkill.trim())) {
        setSkills((prev) => [...prev, newSkill.trim()]);
      }
      setNewSkill('');
      setPage(1);
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setJobTitle('');
    setSkills([]);
    setLocationFilter('');
    setRadius('');
    setMinYears('');
    setLastActive('Any time');
    setEmploymentType('Any');
    setSelectedPermits([]);
    setWillingRelocate(false);
    setHasEmail(false);
    setHasPhone(false);
    setExcludeThirdParty(false);
    setCriteriaApplied(false);
    setResultFilter('');
    setTab('all');
    setSyncedJdLabel(null);
    setPage(1);
  };

  const handleSelectJd = (jobCodeOrId: string) => {
    if (!jobCodeOrId) {
      setActiveSearchJobId(null);
      setSyncedJdLabel(null);
      lastAppliedJobRef.current = null;
      return;
    }
    const found = jdCatalog.find(
      (j) => j.id === jobCodeOrId || j.code === jobCodeOrId
    );
    if (!found) return;
    setActiveSearchJobId(found.code);
    lastAppliedJobRef.current = `${found.id}:${found.code}:${found.description.length}`;
    const parsed = buildSearchCriteriaFromJd(found);
    applyCriteria(parsed, `${found.code} — ${found.title}`, true);
    setJdTextInput(found.description);
    notify(`Search criteria auto-updated from ${found.code} (${found.title})`, 'success');
  };

  const handleJdTextChange = (text: string) => {
    setJdTextInput(text);
    if (!text.trim()) {
      setSyncedJdLabel(null);
      return;
    }
    const parsed = parseFreeTextJdToCriteria(text);
    applyCriteria(parsed, 'Custom JD Text', true);
  };

  const handleResetToJob = () => {
    if (selectedJd) {
      const parsed = buildSearchCriteriaFromJd(selectedJd);
      applyCriteria(parsed, `${selectedJd.code} — ${selectedJd.title}`, true);
      setJdTextInput(selectedJd.description);
      return;
    }
    setQuery(DEFAULT_DICE_QUERY);
    setJobTitle('Business/Data Analyst Opportunity');
    setSkills(DEFAULT_SKILLS);
    setLocationFilter('Houston, TX');
    setRadius('50');
    setMinYears('3');
    setLastActive('Last 90 days');
    setEmploymentType('Any');
    setSelectedPermits([
      'US citizenship',
      'Green card',
      'Has H1B',
      'Needs H1B sponsorship',
      'TN permit holder',
    ]);
    setCriteriaApplied(false);
    setResultFilter('');
    setTab('all');
    setSyncedJdLabel(null);
    setPage(1);
  };

  const handleRunSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isInternal && boardKey === 'dice') {
      const key = makeCreditIdempotencyKey(
        'search',
        diceAccount?.recruiterId || currentUser?.id || 'anon',
        `${query}|${locationFilter}|${new Date().toISOString().slice(0, 13)}`
      );
      const res = consumeDiceCredits(
        'Dice Search',
        `${query.trim() || 'All candidates'} · ${locationFilter.trim() || 'Any location'}`,
        key
      );
      if (!res.ok) return;
      setCriteriaApplied(true);
      setPage(1);
      recordSearch(boardKey, query, locationFilter, filtered.length);
      notify(
        res.creditsDeducted > 0
          ? `Searched Dice — ${res.creditsDeducted} credit(s) deducted (${res.balanceAfter} remaining)`
          : `Searched ${board.label} — criteria applied`,
        'success'
      );
      return;
    }
    setCriteriaApplied(true);
    setPage(1);
    if (!isInternal) {
      recordSearch(boardKey, query, locationFilter, filtered.length);
      notify(`Searched ${board.label} — criteria applied`, 'success');
    } else {
      notify(`Searched My Internal DB — ${filtered.length} matching resumes found`, 'success');
    }
  };

  const handleOpenCandidateWithBilling = (c: Candidate) => {
    if (!isInternal && boardKey === 'dice') {
      const key = makeCreditIdempotencyKey(
        'view',
        diceAccount?.recruiterId || currentUser?.id || 'anon',
        c.id
      );
      const res = consumeDiceCredits(
        'Profile View',
        `${c.name} — ${c.title}`,
        key
      );
      if (!res.ok) return;
      openCandidateModal(c.id, boardKey);
      return;
    }
    openCandidateModal(c.id, boardKey);
  };

  const handleDownloadWithBilling = (c: Candidate, fileName: string, format: string) => {
    if (!isInternal && boardKey === 'dice') {
      const key = makeCreditIdempotencyKey(
        'download',
        diceAccount?.recruiterId || currentUser?.id || 'anon',
        `${c.id}:${fileName}`
      );
      const res = consumeDiceCredits(
        'Resume Download',
        `${c.name} — ${fileName}`,
        key
      );
      if (!res.ok) return;
      recordDownload(c, fileName, format);
      return;
    }
    recordDownload(c, fileName, format);
  };

  const handleQuickSubmit = (candId: string) => {
    setSubmitCandId(candId);
  };

  const accentBadge = isInternal
    ? 'bg-teal-50 text-teal-700'
    : 'bg-blue-50 text-blue-700';
  const accentFocus = isInternal
    ? 'focus:border-teal-500'
    : 'focus:border-blue-500';
  const accentPill = isInternal
    ? 'bg-teal-50 text-teal-700 border-teal-200'
    : 'bg-blue-50 text-blue-700 border-blue-200';
  const accentPillClose = isInternal
    ? 'text-teal-500 hover:text-teal-800'
    : 'text-blue-500 hover:text-blue-800';
  const accentCheckbox = isInternal
    ? 'text-teal-600 focus:ring-teal-500'
    : 'text-blue-600 focus:ring-blue-500';
  const accentBtn = isInternal
    ? 'bg-teal-600 hover:bg-teal-700'
    : 'bg-blue-600 hover:bg-blue-700';
  const accentText = isInternal
    ? 'text-teal-700 hover:text-teal-900'
    : 'text-blue-700 hover:text-blue-900';
  const accentTabActive = isInternal ? 'text-teal-700' : 'text-blue-700';
  const accentStatCard = isInternal
    ? 'border-teal-200 bg-teal-50/60 text-teal-700'
    : 'border-blue-200 bg-blue-50/60 text-blue-700';

  return (
    <div className="space-y-5">
      {/* Top Filter Card */}
      <form
        onSubmit={handleRunSearch}
        className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            {isInternal ? (
              <Database className="w-4 h-4 text-teal-600" />
            ) : (
              <SlidersHorizontal className="w-4 h-4 text-blue-600" />
            )}
            <h2 className="text-sm font-bold text-slate-900">
              {isInternal ? 'My Internal DB Candidate Search' : `${board.label} Candidate Search`}
            </h2>
            <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${accentBadge}`}>
              {skills.length} skills
            </span>
            {criteriaApplied && hasActiveCriteria && (
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                Filters Active
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen((p) => !p)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            {filtersOpen ? 'Collapse Filters' : 'Expand Filters'}
            {filtersOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {filtersOpen && (
          <div className="space-y-4 pt-1">
            {/* Auto-Sync from JD Bar */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="flex items-center gap-2 shrink-0">
                  <FileText className={`w-3.5 h-3.5 ${isInternal ? 'text-teal-600' : 'text-blue-600'}`} />
                  <label
                    htmlFor={`jd-select-${mode}`}
                    className="text-[11px] font-bold text-slate-700 whitespace-nowrap"
                  >
                    Auto-update from JD
                  </label>
                </div>
                <select
                  id={`jd-select-${mode}`}
                  value={selectedJd?.code || ''}
                  onChange={(e) => handleSelectJd(e.target.value)}
                  className={`flex-1 min-w-0 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none ${accentFocus}`}
                >
                  <option value="">Select a Job / Requirement to auto-fill criteria...</option>
                  {jdCatalog.map((jd) => (
                    <option key={`${jd.sourceLabel}-${jd.id}-${jd.code}`} value={jd.code}>
                      {jd.code} · {jd.title} ({jd.client})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setJdPanelOpen((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  {jdPanelOpen ? 'Hide JD Text' : 'Paste JD Text'}
                </button>
              </div>
              {syncedJdLabel && (
                <p className="text-[11px] text-emerald-700 font-medium">
                  Synced with {syncedJdLabel} — Keywords, Job title, Location, Radius, Minimum years, Last active, and Employment type updated automatically.
                </p>
              )}
              {jdPanelOpen && (
                <div className="space-y-1.5 pt-1">
                  <textarea
                    rows={4}
                    value={jdTextInput}
                    onChange={(e) => handleJdTextChange(e.target.value)}
                    placeholder="Paste a Job Description here — Keywords (Boolean), Job title, Location, Radius, Minimum years, Last active, and Employment type will update automatically as you type or paste..."
                    className={`w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-800 focus:outline-none ${accentFocus}`}
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Changes to the JD text update all search fields immediately.</span>
                    {jdTextInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setJdTextInput('');
                          setSyncedJdLabel(null);
                        }}
                        className="text-slate-600 hover:text-slate-900 font-semibold"
                      >
                        Clear JD text
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Row 1: Keywords & Job title */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              <div className="lg:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Keywords (Boolean supported)
                </label>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    if (isInternal) setPage(1);
                  }}
                  placeholder={isInternal ? 'e.g. React AND TypeScript, or Python OR SQL...' : 'Enter Boolean or keywords...'}
                  className={`w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-slate-50/40 focus:bg-white focus:outline-none ${accentFocus}`}
                />
              </div>
              <div className="lg:col-span-7">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Job title
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => {
                    setJobTitle(e.target.value);
                    if (isInternal) setPage(1);
                  }}
                  placeholder={isInternal ? 'Filter by role or job title...' : 'Enter target job title...'}
                  className={`w-full px-3 py-2 text-xs font-medium border border-slate-200 rounded-xl bg-slate-50/40 focus:bg-white focus:outline-none ${accentFocus}`}
                />
              </div>
            </div>

            {/* Row 2: Skills pill container */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Skills
              </label>
              <div className="border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center gap-1.5 bg-white">
                {skills.map((sk) => (
                  <span
                    key={sk}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${accentPill}`}
                  >
                    {sk}
                    <button
                      type="button"
                      onClick={() => {
                        setSkills((prev) => prev.filter((x) => x !== sk));
                        if (isInternal) setPage(1);
                      }}
                      className={accentPillClose}
                      aria-label={`Remove ${sk}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={handleAddSkill}
                  placeholder="Add skill and press Enter..."
                  className="text-xs px-2 py-1 min-w-[140px] flex-1 focus:outline-none text-slate-700 placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Row 3: Location & Radius */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={locationFilter}
                  onChange={(e) => {
                    setLocationFilter(e.target.value);
                    if (isInternal) setPage(1);
                  }}
                  placeholder={isInternal ? 'e.g. Dallas, TX or Remote' : 'City, State'}
                  className={`w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/40 focus:bg-white focus:outline-none ${accentFocus}`}
                />
              </div>
              <div className="sm:col-span-6">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Radius (mi)
                </label>
                <input
                  type="text"
                  value={radius}
                  onChange={(e) => setRadius(e.target.value)}
                  placeholder="50"
                  className={`w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-slate-50/40 focus:bg-white focus:outline-none ${accentFocus}`}
                />
              </div>
            </div>

            {/* Row 4: Min years / Last active / Employment type */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Minimum years
                </label>
                <input
                  type="text"
                  value={minYears}
                  onChange={(e) => {
                    setMinYears(e.target.value);
                    if (isInternal) setPage(1);
                  }}
                  placeholder="e.g. 5"
                  className={`w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-slate-50/40 focus:bg-white focus:outline-none ${accentFocus}`}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Last active
                </label>
                <select
                  value={lastActive}
                  onChange={(e) => setLastActive(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
                >
                  <option>Last 7 days</option>
                  <option>Last 30 days</option>
                  <option>Last 90 days</option>
                  <option>Any time</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Employment type
                </label>
                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-700"
                >
                  <option>Any</option>
                  <option>Full-time</option>
                  <option>Contract (C2C)</option>
                  <option>Contract (W2)</option>
                </select>
              </div>
            </div>

            {/* Work permits */}
            <div className="space-y-2 pt-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Work Permits (Any Of)
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {WORK_PERMIT_OPTIONS.map((permit) => (
                  <label
                    key={permit}
                    className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedPermits.includes(permit)}
                      onChange={() => togglePermit(permit)}
                      className={`rounded border-slate-300 ${accentCheckbox}`}
                    />
                    {permit}
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={willingRelocate}
                    onChange={(e) => {
                      setWillingRelocate(e.target.checked);
                      if (isInternal) setPage(1);
                    }}
                    className={`rounded border-slate-300 ${accentCheckbox}`}
                  />
                  Willing to relocate
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasEmail}
                    onChange={(e) => {
                      setHasEmail(e.target.checked);
                      if (isInternal) setPage(1);
                    }}
                    className={`rounded border-slate-300 ${accentCheckbox}`}
                  />
                  Has email
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasPhone}
                    onChange={(e) => {
                      setHasPhone(e.target.checked);
                      if (isInternal) setPage(1);
                    }}
                    className={`rounded border-slate-300 ${accentCheckbox}`}
                  />
                  Has phone
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={excludeThirdParty}
                    onChange={(e) => setExcludeThirdParty(e.target.checked)}
                    className={`rounded border-slate-300 ${accentCheckbox}`}
                  />
                  Exclude third-party recruiters
                </label>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="submit"
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-xs transition-colors ${accentBtn}`}
              >
                <Search className="w-3.5 h-3.5" />
                {isInternal ? 'Search My Internal DB' : `Search ${board.label}`}
              </button>
              <button
                type="button"
                onClick={handleClearSearch}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50"
              >
                <X className="w-3.5 h-3.5" /> Clear Search
              </button>
              {!isInternal && (
                <button
                  type="button"
                  onClick={handleResetToJob}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset to job
                </button>
              )}
              <span className="ml-auto text-[11px] text-slate-500 font-mono tabular-nums">
                {isInternal
                  ? 'Internal database · No board credits used'
                  : boardKey === 'dice' && diceAccount
                  ? `${getAvailableCredits(diceAccount).toLocaleString()} / ${diceAccount.allocatedCredits.toLocaleString()} Dice credits available (Search: ${diceCreditSettings.searchCost} cr · View: ${diceCreditSettings.profileViewCost} cr · DL: ${diceCreditSettings.resumeDownloadCost} cr)`
                  : `${boardCredits[boardKey]} / 100 view credits remaining`}
              </span>
            </div>
          </div>
        )}
      </form>

      {/* Results Card */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        {/* Results Header + 4 Stat Tiles */}
        <div className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base font-bold text-slate-900">
                {isInternal ? 'My Internal DB Search Results' : `${board.label} Search Results`}
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {criteriaApplied && hasActiveCriteria ? 'Filtered Results' : 'Ready'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {isInternal
                ? 'Saved internal talent, parsed resumes, shortlisted profiles, and active-stage candidates.'
                : `Candidates sourced independently from ${board.label}.`}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="text-[10px] font-semibold text-slate-500">
                {isInternal ? 'Internal Pool' : 'Total Profiles'}
              </div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {boardCandidates.length}
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/60">
              <div className="text-[10px] font-semibold text-emerald-700">Shortlisted</div>
              <div className="text-sm font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                {shortlistedCount}
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70">
              <div className="text-[10px] font-semibold text-slate-500">Matching</div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {filtered.length}{' '}
                <span className="text-slate-400 font-normal">/ {boardCandidates.length}</span>
              </div>
            </div>
            <div className={`px-3.5 py-2 rounded-xl border ${accentStatCard}`}>
              <div className="text-[10px] font-semibold">Updates</div>
              <div className="text-sm font-bold font-mono tabular-nums mt-0.5">
                {updatedCount}
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Tabs & Result Filter */}
        <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/40">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                {id: 'all', label: `All Resumes (${boardCandidates.length})`},
                {id: 'updated', label: `Updated (${updatedCount})`},
                {id: 'online', label: 'Online / Active'},
                {id: 'shortlisted', label: `Shortlisted (${shortlistedCount})`},
                {id: 'viewed', label: `Viewed (${viewedCount})`},
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === item.id
                    ? `bg-white shadow-xs ${accentTabActive}`
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={resultFilter}
              onChange={(e) => {
                setResultFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Filter within results..."
              className={`w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none ${accentFocus}`}
            />
          </div>
        </div>

        {/* Candidate Cards */}
        {filtered.length === 0 ? (
          <div className="p-8">
            {isInternal && boardCandidates.length === 0 ? (
              <div className="text-center max-w-md mx-auto space-y-3">
                <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
                  <Database className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  Your Internal DB is empty
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Shortlist profiles from Search by Dice, or parse and add candidate resumes to build your searchable internal database.
                </p>
                <div className="flex items-center justify-center gap-2.5 pt-1 flex-wrap">
                  {onSwitchMode && (
                    <button
                      type="button"
                      onClick={() => onSwitchMode('dice')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      <Globe className="w-3.5 h-3.5" /> Search by Dice
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveSection('add-candidate')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-teal-600 text-white rounded-lg hover:bg-teal-700"
                  >
                    <FileUp className="w-3.5 h-3.5" /> Parse Resume
                  </button>
                </div>
              </div>
            ) : (
              <EmptyState
                title="No matching resumes found"
                description="Try clearing your search criteria, result filter, or switching tabs."
                actionLabel="Clear Filters"
                onAction={handleClearSearch}
              />
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {paginated.map((c) => {
              const latestEmp = c.employmentHistory[0];
              const prevEmp = c.employmentHistory[1];
              const latestResume = c.resumeVersions[0];
              const edu = c.education[0];
              const badgeLabel = isInternal ? getInternalDbTag(c) : board.label;

              return (
                <article
                  key={c.id}
                  className="p-5 hover:bg-slate-50/40 transition-colors space-y-3.5"
                >
                  {/* Top Row */}
                  <div className="flex flex-col xl:flex-row xl:items-start xl:justify-between gap-3">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <Avatar
                        initials={c.initials}
                        src={c.avatarUrl}
                        alt={c.name}
                        size="lg"
                        tone={isInternal ? 'emerald' : 'indigo'}
                      />
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleOpenCandidateWithBilling(c)}
                            className={`text-sm font-bold text-slate-900 ${isInternal ? 'hover:text-teal-700' : 'hover:text-blue-700'}`}
                          >
                            {c.name}
                          </button>
                          <span className="text-xs font-semibold text-slate-600">
                            {c.title}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500">
                            <MapPin className="w-3 h-3" /> {c.location}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              isInternal
                                ? 'bg-teal-50 text-teal-700 border border-teal-200/70'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {badgeLabel}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                            <Clock className="w-3 h-3" /> {c.onlineStatus} · {c.lastActive}
                          </span>
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3 h-3" /> Resume Available
                          </span>
                          {c.viewed && (
                            <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                              <Eye className="w-3 h-3" /> Viewed · {currentUser?.name || 'Aarav Patel'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Last Active: {c.profileUpdated} · 09:27 AM CST
                        </div>
                      </div>
                    </div>

                    {/* Right Buttons */}
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleOpenCandidateWithBilling(c)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-xl shadow-xs whitespace-nowrap transition-colors ${accentBtn}`}
                      >
                        <FileText className="w-3.5 h-3.5" /> Open Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenCandidateWithBilling(c)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDownloadWithBilling(
                            c,
                            latestResume?.fileName || `${c.name}_Resume.pdf`,
                            latestResume?.format || 'PDF'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" /> Download
                        <ChevronDown className="w-3 h-3 text-slate-400" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleShortlist(c.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border whitespace-nowrap transition-colors ${
                          c.shortlisted
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        {c.shortlisted ? 'Shortlisted' : 'Shortlist'}
                      </button>
                    </div>
                  </div>

                  {/* 4-Column Metadata Block */}
                  <div className="bg-slate-50/70 border border-slate-100 rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-[11px]">
                    <div className="space-y-1">
                      <div>
                        <span className="text-slate-400">Experience: </span>
                        <span className="font-bold text-slate-800">{c.experienceYears}+ years</span>
                      </div>
                      <div className="truncate">
                        <span className="text-slate-400">Current: </span>
                        <span className="font-semibold text-slate-700">
                          {latestEmp?.company || 'Enterprise Consulting'}
                        </span>
                      </div>
                      <div className="truncate">
                        <span className="text-slate-400">Previous: </span>
                        <span className="text-slate-600">{prevEmp?.company || '—'}</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="truncate">
                        <span className="text-slate-400">Education: </span>
                        <span className="font-semibold text-slate-700">
                          {edu?.degree || c.educationLevel}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Type: </span>
                        <span className="font-semibold text-slate-700">Full-time / Contract</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Work Auth: </span>
                        <span className="font-bold text-slate-800">{c.workAuthorization}</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div>
                        <span className="text-slate-400">Profile Update: </span>
                        <span className="font-semibold text-slate-700">{c.profileUpdated}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Resume: </span>
                        <span className="font-semibold text-slate-700">
                          Current v{c.resumeVersions.length} ({latestResume?.format || 'DOCX'})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">Uploaded: </span>
                        <span className="text-slate-600">{latestResume?.uploadedAt || c.profileUpdated}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="truncate">
                        <span className="text-slate-400">Email: </span>
                        <span className="font-semibold text-slate-700">{c.email}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Phone: </span>
                        <span className="font-semibold text-slate-700 font-mono">{c.phone}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {c.primarySkills.slice(0, 4).map((sk) => (
                          <span
                            key={sk}
                            className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600 text-[10px] font-medium"
                          >
                            {sk}
                          </span>
                        ))}
                        {c.primarySkills.length > 4 && (
                          <span className="text-[10px] text-slate-400 px-1 py-0.5">
                            +{c.primarySkills.length - 4}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Links Row */}
                  <div className="flex flex-wrap items-center gap-5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => handleQuickSubmit(c.id)}
                      className={`inline-flex items-center gap-1.5 ${accentText}`}
                    >
                      <Send className="w-3.5 h-3.5" /> Submit Candidate
                    </button>
                    <button
                      type="button"
                      onClick={() => notify(`Drafting outreach email to ${c.email}`, 'info')}
                      className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900"
                    >
                      <Mail className="w-3.5 h-3.5" /> Contact Candidate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addCandidateNote(c.id, `Reviewed via ${sourceLabel} Search.`);
                      }}
                      className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900"
                    >
                      <StickyNote className="w-3.5 h-3.5" /> Add Notes
                    </button>
                    <button
                      type="button"
                      onClick={() => openCandidateModal(c.id, boardKey)}
                      className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900"
                    >
                      <History className="w-3.5 h-3.5" /> View History
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {filtered.length > 0 && (
          <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/40 text-xs">
            <div className="text-slate-600 tabular-nums">
              Showing{' '}
              <span className="font-semibold text-slate-900">
                {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, filtered.length)}
              </span>{' '}
              of <span className="font-semibold text-slate-900">{filtered.length}</span>{' '}
              candidates
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="Results per page"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="px-2 font-mono tabular-nums text-slate-600">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <CandidateSubmissionModal
        open={Boolean(submitCandId)}
        onClose={() => setSubmitCandId(null)}
        candidateId={submitCandId}
      />
    </div>
  );
}

export function ShortlistedPage() {
  const {candidates, openCandidateModal, toggleShortlist} = useAts();
  const list = candidates.filter((c) => c.shortlisted);

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${list.length} saved profiles`}
        title="Shortlisted Candidates"
        subtitle="Candidates bookmarked across Dice, Indeed, LinkedIn, ZipRecruiter, Monster, and CareerBuilder."
      />
      {list.length === 0 ? (
        <EmptyState
          title="No shortlisted candidates yet"
          description="Bookmark promising profiles from any job board search to organize them here."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-3 px-5">Candidate</th>
                <th className="py-3 px-4">Role & Location</th>
                <th className="py-3 px-4">Work Auth</th>
                <th className="py-3 px-4 text-right">Expected Rate</th>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((c) => (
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
                    {c.title} · {c.location}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{c.workAuthorization}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                    {c.expectedRate}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText label={c.stage} tone={statusTone(c.stage)} />
                  </td>
                  <td className="py-3 px-5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => toggleShortlist(c.id)}
                      className="text-rose-700 hover:underline font-medium"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function DownloadHistoryPage() {
  const {downloadHistory, openCandidateModal} = useAts();
  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${downloadHistory.length} downloads logged`}
        title="Download History"
        subtitle="Audit log of every original-format and latest resume downloaded from connected job boards."
      />
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-5">Candidate</th>
              <th className="py-3 px-4">File Name</th>
              <th className="py-3 px-4">Format</th>
              <th className="py-3 px-4">Source Board</th>
              <th className="py-3 px-5">Downloaded At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {downloadHistory.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-5">
                  <button
                    type="button"
                    onClick={() => openCandidateModal(d.candidateId)}
                    className="font-semibold text-indigo-700 hover:underline"
                  >
                    {d.candidateName}
                  </button>
                </td>
                <td className="py-3 px-4 font-mono text-slate-800">{d.fileName}</td>
                <td className="py-3 px-4 text-slate-600">{d.format}</td>
                <td className="py-3 px-4 text-slate-600 capitalize">{d.board}</td>
                <td className="py-3 px-5 font-mono tabular-nums text-slate-500">
                  {d.downloadedAt}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SearchHistoryPage() {
  const {searchHistory, setActiveSection} = useAts();
  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${searchHistory.length} recent queries`}
        title="Search History"
        subtitle="Saved Boolean searches executed across all 6 job boards."
      />
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-5">Board</th>
              <th className="py-3 px-4">Boolean Query</th>
              <th className="py-3 px-4">Location</th>
              <th className="py-3 px-4 text-right">Results</th>
              <th className="py-3 px-5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {searchHistory.map((s) => {
              const board = JOB_BOARDS.find((b) => b.key === s.board);
              return (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-semibold text-slate-900">
                    {board?.label || s.board}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700 max-w-md truncate">
                    {s.query}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{s.location}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                    {s.resultsCount}
                  </td>
                  <td className="py-3 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => board && setActiveSection(board.section)}
                      className="text-indigo-700 font-semibold hover:underline"
                    >
                      Re-run
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
