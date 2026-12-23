import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  Bookmark,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  History,
  Mail,
  MessageSquare,
  Minus,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  StickyNote,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {JOB_BOARDS} from '../../data/roles';
import {CrmAttachment, ResumeVersion} from '../../types/ats';
import {
  COUNTRY_DROPDOWN_OPTIONS,
  HIRING_COUNTRIES,
  HiringCountry,
  INDIA_OCI_NOTICE,
  NATIONALITY_OPTIONS,
  VISA_STATUS_OPTIONS,
  WORK_AUTH_BY_COUNTRY,
  evaluateCandidateEligibility,
  getCandidateWorkAuthTypes,
  inferCandidateCurrentCountry,
  inferCandidateSponsorshipRequired,
  isUnrestrictedAuth,
  normalizeCountryValue,
} from '../../utils/workAuthorization';
import {Avatar} from '../shared/UIPrimitives';
import {CandidateSubmissionModal} from './CandidateSubmissionModal';

const PROFILE_SECTIONS = [
  {id: 'sec-1', label: '1. Personal Information'},
  {id: 'sec-2', label: '2. Professional Summary'},
  {id: 'sec-3', label: '3. Technical Skills'},
  {id: 'sec-4', label: '4. Employment History'},
  {id: 'sec-5', label: '5. Education'},
  {id: 'sec-6', label: '6. Work Authorization'},
  {id: 'sec-7', label: '7. Contact Information'},
  {id: 'sec-8', label: '8. Original Resume'},
  {id: 'sec-9', label: '9. Latest Resume'},
  {id: 'sec-10', label: '10. Resume Version History'},
  {id: 'sec-11', label: '11. Profile Change History'},
  {id: 'sec-12', label: '12. Online Activity'},
  {id: 'sec-13', label: '13. Last Activity'},
  {id: 'sec-14', label: '14. Recruiter Notes'},
  {id: 'sec-15', label: '15. Communication History'},
  {id: 'sec-16', label: '16. Download Resume'},
  {id: 'sec-17', label: '17. Update Candidate Profile'},
];

export function CandidateProfileModal() {
  const {
    candidates,
    requirements,
    submissions,
    selectedCandidateId,
    closeCandidateModal,
    toggleShortlist,
    addCandidateNote,
    addCandidateComm,
    updateCandidateProfile,
    addSubmission,
    recordDownload,
    notify,
    currentUser,
  } = useAts();

  const candidate = candidates.find((c) => c.id === selectedCandidateId) || null;
  const scrollPaneRef = useRef<HTMLDivElement>(null);

  const [activeNav, setActiveNav] = useState('sec-1');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [previewVersion, setPreviewVersion] = useState<ResumeVersion | null>(null);
  const [zoom, setZoom] = useState(100);
  const [noteInput, setNoteInput] = useState('');
  const [commChannel, setCommChannel] = useState<'Email' | 'Phone' | 'SMS' | 'LinkedIn' | 'Zoom'>('Email');
  const [commSubject, setCommSubject] = useState('');
  const [commText, setCommText] = useState('');

  // Visa & Eligibility state (Section 6)
  const visaDocInputRef = useRef<HTMLInputElement>(null);
  const [eligCurrentCountry, setEligCurrentCountry] = useState('USA');
  const [eligCurrentLocation, setEligCurrentLocation] = useState('');
  const [eligNationality, setEligNationality] = useState('American');
  const [eligHiringCountry, setEligHiringCountry] = useState<HiringCountry>('USA');
  const [eligWorkAuthTypes, setEligWorkAuthTypes] = useState<string[]>(['US Citizen']);
  const [eligVisaStatus, setEligVisaStatus] = useState('Not Applicable (Citizen / PR)');
  const [eligVisaExpiry, setEligVisaExpiry] = useState('');
  const [eligSponsorship, setEligSponsorship] = useState<'Yes' | 'No'>('No');
  const [eligTransfer, setEligTransfer] = useState<'Yes' | 'No' | 'N/A'>('N/A');
  const [eligCurrentlyAuth, setEligCurrentlyAuth] = useState<'Yes' | 'No' | 'Pending Verification'>('Yes');
  const [eligRelocationReq, setEligRelocationReq] = useState<'Yes' | 'No'>('No');
  const [eligPassportAvail, setEligPassportAvail] = useState<'Yes' | 'No'>('Yes');
  const [eligWorkAuthDoc, setEligWorkAuthDoc] = useState<CrmAttachment | undefined>(undefined);
  const [eligVerificationStatus, setEligVerificationStatus] = useState<'Pending' | 'Verified' | 'Rejected'>('Pending');

  useEffect(() => {
    if (!candidate) return;
    const inferredCountry = inferCandidateCurrentCountry(candidate);
    const inferredHiring = candidate.hiringCountry || normalizeCountryValue(inferredCountry);
    const authTypes = getCandidateWorkAuthTypes(candidate);
    const unrestricted = authTypes.every(isUnrestrictedAuth);

    setEligCurrentCountry(inferredCountry);
    setEligCurrentLocation(candidate.location || '');
    setEligNationality(
      candidate.nationality ||
        (inferredHiring === 'India' ? 'Indian' : inferredHiring === 'Canada' ? 'Canadian' : 'American')
    );
    setEligHiringCountry(inferredHiring);
    setEligWorkAuthTypes(authTypes);
    setEligVisaStatus(
      candidate.visaStatus || (unrestricted ? 'Not Applicable (Citizen / PR)' : 'Active / Valid')
    );
    setEligVisaExpiry(candidate.visaExpiryDate || '');
    setEligSponsorship(inferCandidateSponsorshipRequired(candidate));
    setEligTransfer(candidate.transferRequired || (unrestricted ? 'N/A' : 'No'));
    setEligCurrentlyAuth(candidate.currentlyAuthorizedToWork || 'Yes');
    setEligRelocationReq(candidate.relocationRequired || (candidate.relocation === 'Open' ? 'No' : 'Yes'));
    setEligPassportAvail(candidate.passportAvailability || 'Yes');
    setEligWorkAuthDoc(candidate.workAuthDocument);
    setEligVerificationStatus(candidate.workAuthVerificationStatus || 'Pending');
  }, [candidate]);

  const candidateSubs = useMemo(
    () => (candidate ? submissions.filter((s) => s.candidateId === candidate.id) : []),
    [submissions, candidate]
  );

  if (!candidate) return null;

  const board = JOB_BOARDS.find((b) => b.key === candidate.boardSource);
  const boardLabel = board?.label || 'Dice';
  const boardUpper = boardLabel.toUpperCase().slice(0, 4);
  const stateAbbr = (candidate.location.split(',')[1] || 'TX').trim().slice(0, 2).toUpperCase();
  const numericSuffix = candidate.id.replace(/\D/g, '').slice(-2).padStart(2, '2');
  const candidateCode = `${boardUpper}-${stateAbbr}-100${numericSuffix}`;

  const matchedReq = requirements.find((r) => r.id === candidate.assignedReqId) || requirements[0];
  const latestVersion = candidate.resumeVersions[0];
  const originalVersion = candidate.resumeVersions[candidate.resumeVersions.length - 1] || latestVersion;
  const latestJob = candidate.employmentHistory[0];
  const primaryEdu = candidate.education[0];
  const allSkills = Array.from(
    new Set([...candidate.primarySkills, ...candidate.secondarySkills.slice(0, 2)])
  );

  const baseFileName = candidate.name.replace(/\s+/g, '_');
  const roleSlug = candidate.title.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const suggestedFile = `${baseFileName}_${roleSlug}_${boardLabel}_Resume.docx`;

  // Live multi-country eligibility matching against matched requirement
  const eligibility = matchedReq
    ? evaluateCandidateEligibility(candidate, matchedReq, {
        currentCountry: eligCurrentCountry,
        hiringCountry: eligHiringCountry,
        workAuthorizationTypes: eligWorkAuthTypes,
        visaExpiryDate: eligVisaExpiry,
        visaStatus: eligVisaStatus,
        sponsorshipRequired: eligSponsorship,
        location: eligCurrentLocation,
        relocationRequired: eligRelocationReq,
        currentlyAuthorizedToWork: eligCurrentlyAuth,
        workAuthVerificationStatus: eligVerificationStatus,
      })
    : null;

  const toggleEligWorkAuth = (item: string) => {
    setEligWorkAuthTypes((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleEligHiringCountryChange = (nextCountry: HiringCountry) => {
    setEligHiringCountry(nextCountry);
    const validForCountry = WORK_AUTH_BY_COUNTRY[nextCountry];
    setEligWorkAuthTypes((prev) => {
      const kept = prev.filter((item) => validForCountry.includes(item));
      return kept.length > 0 ? kept : [validForCountry[0]];
    });
  };

  const handleEligDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEligWorkAuthDoc({
      id: `wad-${Date.now()}`,
      name: file.name,
      type: 'Work Authorization',
      uploadedAt: new Date().toISOString().slice(0, 10),
    });
    notify(`Attached ${file.name}`, 'success');
    e.target.value = '';
  };

  const handleSaveEligibility = () => {
    const normalizedLocation = eligCurrentLocation.trim() || candidate.location;
    updateCandidateProfile(candidate.id, {
      location: normalizedLocation,
      currentCountry: eligCurrentCountry,
      nationality: eligNationality,
      hiringCountry: eligHiringCountry,
      workAuthorizationTypes: eligWorkAuthTypes.length > 0 ? eligWorkAuthTypes : [candidate.workAuthorization],
      visaStatus: eligVisaStatus,
      visaExpiryDate: eligVisaExpiry || undefined,
      sponsorshipRequired: eligSponsorship,
      transferRequired: eligTransfer,
      currentlyAuthorizedToWork: eligCurrentlyAuth,
      relocationRequired: eligRelocationReq,
      passportAvailability: eligPassportAvail,
      workAuthDocument: eligWorkAuthDoc,
      workAuthVerificationStatus: eligVerificationStatus,
    });
    notify('Saved Visa & Eligibility details', 'success');
  };

  const scrollToSection = (id: string) => {
    setActiveNav(id);
    const el = document.getElementById(id);
    if (el && scrollPaneRef.current) {
      el.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  };

  const handleOpenPreview = (version?: ResumeVersion) => {
    setPreviewVersion(version || latestVersion || null);
    setZoom(100);
    setPreviewOpen(true);
  };

  const handleDownload = (version?: ResumeVersion, forceFormat?: 'PDF' | 'DOCX') => {
    const ver = version || latestVersion;
    const fmt = forceFormat || ver?.format || 'DOCX';
    const rawName = ver?.fileName || suggestedFile;
    const downloadName = forceFormat
      ? `${baseFileName}_${roleSlug}_${boardLabel}_Resume.${forceFormat.toLowerCase()}`
      : rawName;

    const content = [
      `${candidate.name} — ${candidate.title}`,
      `${candidate.location} | ${candidate.email} | ${candidate.phone}`,
      `Work Authorization: ${candidate.workAuthorization} | Expected Compensation: ${candidate.expectedRate}`,
      `Source: ${boardLabel} (${candidateCode})`,
      '',
      'PROFESSIONAL SUMMARY',
      candidate.summary,
      '',
      'TECHNICAL SKILLS',
      allSkills.join(', '),
      '',
      'EMPLOYMENT HISTORY',
      ...candidate.employmentHistory.flatMap((job) => [
        `${job.role} — ${job.company} (${job.period})`,
        job.location,
        ...job.highlights.map((h) => `  • ${h}`),
        '',
      ]),
      'EDUCATION',
      ...candidate.education.map((e) => `${e.degree} — ${e.institution} (${e.year})`),
    ].join('\n');

    const blob = new Blob([content], {type: 'text/plain;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    recordDownload(candidate, downloadName, fmt);
  };

  const handleSubmitCandidate = () => {
    setSubmitModalOpen(true);
  };

  const handleSendOutreach = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commText.trim()) return;
    const summary = commSubject.trim()
      ? `[${commSubject.trim()}] ${commText.trim()}`
      : commText.trim();
    addCandidateComm(candidate.id, commChannel, summary);
    setCommSubject('');
    setCommText('');
  };

  const handleSimulateSync = () => {
    const nextNum = candidate.resumeVersions.length + 1;
    const nowLabel = new Date().toLocaleString('en-US', {
      month: 'long',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const newVersion: ResumeVersion = {
      id: `rv-sync-${Date.now()}`,
      fileName: `${baseFileName}_Resume_V${nextNum}.docx`,
      uploadedAt: nowLabel,
      format: 'DOCX',
      sizeKb: 242 + nextNum * 7,
      note: `Synced updated resume from ${boardLabel}`,
      summary: `Updated technical skills and latest project outcomes pulled from ${boardLabel}.`,
    };
    updateCandidateProfile(candidate.id, {
      resumeVersions: [newVersion, ...candidate.resumeVersions],
      lastActive: 'Just now (Synced)',
      onlineStatus: 'Online Now',
    });
    notify(`Synced Resume V${nextNum} from ${boardLabel} & logged profile update`, 'success');
  };

  const formatLinkedIn = (url: string) =>
    url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-4"
      onClick={closeCandidateModal}
    >
      <div
        className="w-full max-w-[1280px] h-[94vh] bg-slate-50 border border-slate-200 rounded-2xl flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER BAR */}
        <header className="bg-white border-b border-slate-200 px-5 py-4 shrink-0 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <Avatar
              initials={candidate.initials}
              src={candidate.avatarUrl}
              alt={candidate.name}
              size="lg"
              tone="indigo"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                <span className="text-slate-500">Candidate Resume Details</span>
                <span className="text-slate-300">·</span>
                <span className="text-emerald-600 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Resume Available
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-sky-600 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {candidate.onlineStatus}
                </span>
                <span className="text-slate-400 font-normal">· {candidate.lastActive}</span>
                <span className="text-slate-300">·</span>
                <span className="text-purple-600 inline-flex items-center gap-1">
                  <Eye className="w-3 h-3" /> Already Viewed Resume (No extra credit)
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-xl font-bold text-slate-900">{candidate.name}</h2>
                <span className="text-xs font-semibold text-slate-600">
                  {candidate.title} · {candidate.location}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  ({candidateCode} · Source: {boardLabel})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => handleOpenPreview(latestVersion)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" /> Preview Resume
            </button>
            <button
              type="button"
              onClick={() => handleDownload(latestVersion)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Download Resume
            </button>
            <button
              type="button"
              onClick={() => toggleShortlist(candidate.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border whitespace-nowrap transition-colors ${
                candidate.shortlisted
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              {candidate.shortlisted ? 'Shortlisted' : 'Shortlist'}
            </button>
            <button
              type="button"
              onClick={handleSubmitCandidate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" /> Submit Candidate
            </button>
            <button
              type="button"
              onClick={closeCandidateModal}
              aria-label="Close candidate profile"
              className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* BODY: STICKY MENU + FULL 17-SECTION STREAM */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Left Candidate Profile Menu */}
          <nav
            className="md:w-64 shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-200 overflow-x-auto md:overflow-y-auto p-3 flex md:flex-col gap-1"
            aria-label="Candidate Profile Menu"
          >
            <div className="hidden md:block text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2.5 pb-1.5">
              Candidate Profile Menu
            </div>
            {PROFILE_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`text-left px-2.5 py-2 rounded-xl text-xs whitespace-nowrap shrink-0 transition-colors ${
                  activeNav === sec.id
                    ? 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-100'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium border border-transparent'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </nav>

          {/* Right Scrollable Sections */}
          <div ref={scrollPaneRef} className="flex-1 min-w-0 overflow-y-auto p-5 space-y-4">
            {/* Candidate Eligibility Preview Card */}
            {matchedReq && eligibility && (
              <div
                className={`border rounded-2xl p-4 space-y-3 ${
                  eligibility.overallStatus === 'Eligible'
                    ? 'bg-emerald-50/60 border-emerald-200'
                    : eligibility.overallStatus === 'Not Eligible'
                    ? 'bg-rose-50/60 border-rose-200'
                    : 'bg-amber-50/60 border-amber-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck
                      className={`w-4 h-4 ${
                        eligibility.overallStatus === 'Eligible'
                          ? 'text-emerald-600'
                          : eligibility.overallStatus === 'Not Eligible'
                          ? 'text-rose-600'
                          : 'text-amber-600'
                      }`}
                    />
                    Candidate Eligibility Preview · {matchedReq.code} ({matchedReq.title})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-slate-700">
                      {eligibility.score}% Fit
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                        eligibility.overallStatus === 'Eligible'
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : eligibility.overallStatus === 'Not Eligible'
                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}
                    >
                      <AlertCircle className="w-3 h-3" /> {eligibility.overallStatus}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {eligibility.criteria.map((c) => (
                    <div
                      key={c.key}
                      title={c.detail}
                      className="bg-white border border-slate-200/80 rounded-xl px-3 py-2"
                    >
                      <div className="text-[10px] text-slate-500">{c.label}</div>
                      <div
                        className={`text-xs font-bold mt-0.5 ${
                          c.status === 'Match'
                            ? 'text-emerald-600'
                            : c.status === 'Mismatch'
                            ? 'text-rose-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {c.summary}
                      </div>
                    </div>
                  ))}
                </div>
                {eligibility.warnings.length > 0 && (
                  <div className="space-y-1">
                    {eligibility.warnings.map((warn, i) => (
                      <div
                        key={i}
                        className="px-3 py-1.5 rounded-lg bg-amber-100/70 border border-amber-200 text-[11px] font-medium text-amber-900"
                      >
                        {warn}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* A. Personal Information */}
            <section id="sec-1" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-600" /> A. Personal Information
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs pt-1">
                <div>
                  <dt className="text-[11px] text-slate-400">Full Name</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{candidate.name}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Email Address</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{candidate.email}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Phone Number</dt>
                  <dd className="font-mono font-semibold text-slate-900 mt-0.5">{candidate.phone}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Current Location</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{candidate.location}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">LinkedIn Profile</dt>
                  <dd className="mt-0.5">
                    <a
                      href={candidate.linkedInUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline truncate"
                    >
                      {formatLinkedIn(candidate.linkedInUrl)}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400">Candidate Source</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5">{boardLabel}</dd>
                </div>
              </dl>
            </section>

            {/* B. Professional Summary */}
            <section id="sec-2" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900">B. Professional Summary</h3>
              <p className="text-xs text-slate-700 leading-relaxed">{candidate.summary}</p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Total Experience</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    {candidate.experienceYears}+ years
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Relevant Experience</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5">
                    {Math.max(1, candidate.experienceYears - 1)}+ years
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Current Designation</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                    {latestJob?.role || candidate.title}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Current Company</div>
                  <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">
                    {latestJob?.company || 'Enterprise Consulting'}
                  </div>
                </div>
              </div>
            </section>

            {/* C. Technical Skills */}
            <section id="sec-3" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900">C. Technical Skills</h3>
              <div className="flex flex-wrap gap-2">
                {allSkills.map((sk) => (
                  <span
                    key={sk}
                    className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-xs font-semibold"
                  >
                    {sk}
                  </span>
                ))}
              </div>
            </section>

            {/* D. Employment History */}
            <section id="sec-4" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-indigo-600" /> D. Employment History
              </h3>
              <div className="divide-y divide-slate-100">
                {candidate.employmentHistory.map((job) => (
                  <div key={`${job.company}-${job.period}`} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{job.role}</div>
                        <div className="text-[11px] font-medium text-indigo-600">
                          {job.company} · {job.location}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {job.period}
                      </span>
                    </div>
                    <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1 pt-1">
                      {job.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* E. Education */}
            <section id="sec-5" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-indigo-600" /> E. Education
              </h3>
              {candidate.education.map((edu) => (
                <div
                  key={`${edu.institution}-${edu.degree}`}
                  className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{edu.degree}</div>
                    <div className="text-slate-500 mt-0.5">{edu.institution}</div>
                  </div>
                  <span className="font-mono text-slate-500 tabular-nums">
                    Graduated {edu.year}
                  </span>
                </div>
              ))}
              {!primaryEdu && (
                <div className="text-xs text-slate-400">No education record listed.</div>
              )}
            </section>

            {/* F. Visa & Eligibility */}
            <section id="sec-6" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 scroll-mt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    6. Visa &amp; Eligibility (Work Authorization)
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Used automatically for Candidate-Job eligibility matching across USA, Canada, India, and Other hiring regions.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                      eligVerificationStatus === 'Verified'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : eligVerificationStatus === 'Rejected'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    Verification: {eligVerificationStatus}
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveEligibility}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Save Visa &amp; Eligibility
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Candidate Name
                  </label>
                  <input
                    readOnly
                    value={candidate.name}
                    className="w-full px-3 py-2 border border-slate-100 rounded-xl bg-slate-50 font-semibold text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Current Country
                  </label>
                  <select
                    value={eligCurrentCountry}
                    onChange={(e) => setEligCurrentCountry(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {COUNTRY_DROPDOWN_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Current Location (City / State)
                  </label>
                  <input
                    type="text"
                    value={eligCurrentLocation}
                    onChange={(e) => setEligCurrentLocation(e.target.value)}
                    placeholder="e.g. Dallas, TX"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Nationality
                  </label>
                  <select
                    value={eligNationality}
                    onChange={(e) => setEligNationality(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {NATIONALITY_OPTIONS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Hiring Country
                  </label>
                  <select
                    value={eligHiringCountry}
                    onChange={(e) => handleEligHiringCountryChange(e.target.value as HiringCountry)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-medium"
                  >
                    {HIRING_COUNTRIES.map((hc) => (
                      <option key={hc} value={hc}>
                        {hc}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Visa Status
                  </label>
                  <select
                    value={eligVisaStatus}
                    onChange={(e) => setEligVisaStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {VISA_STATUS_OPTIONS.map((vs) => (
                      <option key={vs} value={vs}>
                        {vs}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Work Authorization Type (Multi-select) */}
              <div className="space-y-2 pt-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Work Authorization Type ({eligHiringCountry} — Multi-select)
                  </label>
                  <span className="text-[11px] font-mono font-semibold text-indigo-700">
                    {eligWorkAuthTypes.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {WORK_AUTH_BY_COUNTRY[eligHiringCountry].map((auth) => {
                    const active = eligWorkAuthTypes.includes(auth);
                    return (
                      <button
                        key={auth}
                        type="button"
                        onClick={() => toggleEligWorkAuth(auth)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        {auth}
                      </button>
                    );
                  })}
                </div>
                {eligHiringCountry === 'India' && (
                  <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] leading-relaxed font-medium text-amber-900">
                    {INDIA_OCI_NOTICE}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1 border-t border-slate-100">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Visa Expiry Date
                  </label>
                  <input
                    type="date"
                    value={eligVisaExpiry}
                    onChange={(e) => setEligVisaExpiry(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Sponsorship Required
                  </label>
                  <select
                    value={eligSponsorship}
                    onChange={(e) => setEligSponsorship(e.target.value as 'Yes' | 'No')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Transfer Required
                  </label>
                  <select
                    value={eligTransfer}
                    onChange={(e) => setEligTransfer(e.target.value as 'Yes' | 'No' | 'N/A')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="N/A">N/A</option>
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Currently Authorized to Work
                  </label>
                  <select
                    value={eligCurrentlyAuth}
                    onChange={(e) =>
                      setEligCurrentlyAuth(
                        e.target.value as 'Yes' | 'No' | 'Pending Verification'
                      )
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                    <option value="Pending Verification">Pending Verification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Relocation Required
                  </label>
                  <select
                    value={eligRelocationReq}
                    onChange={(e) => setEligRelocationReq(e.target.value as 'Yes' | 'No')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="No">No</option>
                    <option value="Yes">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Passport Availability
                  </label>
                  <select
                    value={eligPassportAvail}
                    onChange={(e) => setEligPassportAvail(e.target.value as 'Yes' | 'No')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Verification Status
                  </label>
                  <select
                    value={eligVerificationStatus}
                    onChange={(e) =>
                      setEligVerificationStatus(
                        e.target.value as 'Pending' | 'Verified' | 'Rejected'
                      )
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Verified">Verified</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Work Authorization Document
                  </label>
                  <input
                    ref={visaDocInputRef}
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    className="hidden"
                    onChange={handleEligDocUpload}
                  />
                  {eligWorkAuthDoc ? (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 border border-emerald-200 bg-emerald-50 rounded-xl text-[11px]">
                      <span className="truncate font-semibold text-emerald-800">
                        {eligWorkAuthDoc.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEligWorkAuthDoc(undefined)}
                        className="p-0.5 text-rose-600 hover:bg-rose-50 rounded"
                        title="Remove document"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => visaDocInputRef.current?.click()}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 text-indigo-700 text-[11px] font-semibold hover:bg-indigo-100/70"
                    >
                      <Upload className="w-3.5 h-3.5" /> Upload Document
                    </button>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-100">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">Legacy Auth Label</dt>
                  <dd className="font-bold text-slate-900 mt-0.5">{candidate.workAuthorization}</dd>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">Notice Period</dt>
                  <dd className="font-bold text-slate-900 mt-0.5">{candidate.availability}</dd>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">Expected Rate / Salary</dt>
                  <dd className="font-mono font-bold text-slate-900 mt-0.5">{candidate.expectedRate}</dd>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">Relocation Preference</dt>
                  <dd className="font-bold text-slate-900 mt-0.5">
                    {candidate.relocation === 'Open' ? 'Open to Relocation' : candidate.relocation}
                  </dd>
                </div>
              </dl>
            </section>

            {/* 7. Contact Information & Outreach */}
            <section id="sec-7" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-600" /> 7. Contact Information & Outreach
              </h3>
              <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-xl px-4 py-3">
                <span>
                  <strong className="text-slate-900">Email:</strong> {candidate.email}
                </span>
                <span>
                  <strong className="text-slate-900">Phone:</strong>{' '}
                  <span className="font-mono">{candidate.phone}</span>
                </span>
                <span>
                  <strong className="text-slate-900">Permission Status:</strong>{' '}
                  <span className="text-emerald-700 font-semibold">
                    Authorized for direct recruiter outreach
                  </span>
                </span>
              </div>

              <form onSubmit={handleSendOutreach} className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <select
                    value={commChannel}
                    onChange={(e) => setCommChannel(e.target.value as typeof commChannel)}
                    className="sm:col-span-3 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
                  >
                    <option>Email</option>
                    <option>Phone</option>
                    <option>SMS</option>
                    <option>LinkedIn</option>
                    <option>Zoom</option>
                  </select>
                  <input
                    type="text"
                    value={commSubject}
                    onChange={(e) => setCommSubject(e.target.value)}
                    placeholder="Outreach subject..."
                    className="sm:col-span-9 px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <textarea
                  rows={2}
                  value={commText}
                  onChange={(e) => setCommText(e.target.value)}
                  placeholder="Write message or call summary..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                  >
                    <Send className="w-3.5 h-3.5" /> Send & Log
                  </button>
                </div>
              </form>
            </section>

            {/* 8. Original Resume */}
            <section id="sec-8" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" /> 8. Original Resume (Version 1)
              </h3>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="px-2 py-1 rounded-lg bg-indigo-100 text-indigo-700 text-[10px] font-bold uppercase shrink-0">
                    {originalVersion?.format || 'DOCX'}
                  </span>
                  <div>
                    <div className="text-xs font-bold font-mono text-slate-900">
                      {originalVersion?.fileName || `${baseFileName}_Resume_V1.docx`}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                      Uploaded {originalVersion?.uploadedAt || candidate.profileUpdated} ·{' '}
                      {originalVersion?.sizeKb || 231} KB ·{' '}
                      <span className="text-emerald-600 font-semibold">Resume Available</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenPreview(originalVersion)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-100"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview Original
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(originalVersion)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Original
                  </button>
                </div>
              </div>
            </section>

            {/* 9. Latest Resume */}
            <section id="sec-9" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" /> 9. Latest Resume (Version{' '}
                {candidate.resumeVersions.length})
              </h3>
              <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase shrink-0 whitespace-nowrap">
                    Latest · {latestVersion?.format || 'DOCX'}
                  </span>
                  <div>
                    <div className="text-xs font-bold font-mono text-slate-900">
                      {latestVersion?.fileName || `${baseFileName}_Resume_V1.docx`}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                      Updated {latestVersion?.uploadedAt || candidate.profileUpdated} ·{' '}
                      {latestVersion?.sizeKb || 231} KB ·{' '}
                      <span className="text-emerald-700 font-semibold">Resume Available</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenPreview(latestVersion)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-emerald-200 rounded-xl text-emerald-800 hover:bg-emerald-50"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(latestVersion)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Resume
                  </button>
                </div>
              </div>
            </section>

            {/* 10. Resume Version History */}
            <section id="sec-10" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-600" /> 10. Resume Version History
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  {candidate.resumeVersions.length} version(s) stored
                </span>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {candidate.resumeVersions.map((v, idx) => (
                  <div
                    key={v.id}
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs bg-white hover:bg-slate-50"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900">
                          Resume Version {candidate.resumeVersions.length - idx}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono text-slate-700">{v.fileName}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">
                          {v.format} ({v.sizeKb} KB)
                        </span>
                        {idx === 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                            Latest from {boardLabel}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">{v.uploadedAt}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenPreview(v)}
                        className="px-2.5 py-1 text-[11px] font-semibold border border-slate-200 rounded-lg bg-white hover:bg-slate-50"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(v)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 11. Profile Change History & Detection */}
            <section id="sec-11" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  11. Profile Change History & Detection
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  {candidate.profileChanges.length} detected change(s)
                </span>
              </div>
              {candidate.profileChanges.length === 0 ? (
                <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-4 text-xs text-slate-500">
                  No profile modifications detected since initial {boardLabel} indexing.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px]">
                      <tr>
                        <th className="py-2.5 px-4">Field</th>
                        <th className="py-2.5 px-4">Previous</th>
                        <th className="py-2.5 px-4">Updated</th>
                        <th className="py-2.5 px-4">By</th>
                        <th className="py-2.5 px-4">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {candidate.profileChanges.map((pc) => (
                        <tr key={pc.id}>
                          <td className="py-2.5 px-4 font-semibold text-slate-900">{pc.field}</td>
                          <td className="py-2.5 px-4 text-rose-600 line-through">{pc.previousValue}</td>
                          <td className="py-2.5 px-4 text-emerald-700 font-semibold">{pc.newValue}</td>
                          <td className="py-2.5 px-4 text-slate-600">{pc.changedBy}</td>
                          <td className="py-2.5 px-4 font-mono text-slate-500">{pc.changedAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* 12. Online Activity & 13. Last Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section id="sec-12" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
                <h3 className="text-sm font-bold text-slate-900">12. Online Activity</h3>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Online Status ({boardLabel} Presence)</dt>
                    <dd className="font-bold text-sky-700 mt-0.5">
                      {candidate.onlineStatus} · {candidate.lastActive}
                    </dd>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Last Login</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {candidate.profileUpdated} · 09:27 AM CST
                    </dd>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Last Contact Date</dt>
                    <dd className="font-semibold text-slate-700 mt-0.5">
                      {candidate.communications[0]?.at || 'No prior outreach'}
                    </dd>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Last Candidate Response</dt>
                    <dd className="font-semibold text-slate-700 mt-0.5">No response recorded</dd>
                  </div>
                </dl>
              </section>

              <section id="sec-13" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
                <h3 className="text-sm font-bold text-slate-900">13. Last Activity & Modifications</h3>
                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Last Active Date</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">{candidate.profileUpdated}</dd>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Last Active Time</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">09:27 AM CST</dd>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Last Profile Update</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {candidate.profileUpdated} · 09:27 AM CST
                    </dd>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                    <dt className="text-[10px] text-slate-400">Last Resume Upload</dt>
                    <dd className="font-semibold text-slate-900 mt-0.5">
                      {latestVersion?.uploadedAt || candidate.profileUpdated}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>

            {/* 14. Recruiter Notes */}
            <section id="sec-14" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-indigo-600" /> 14. Recruiter Notes
              </h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Add screening note or feedback..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!noteInput.trim()) return;
                    addCandidateNote(candidate.id, noteInput);
                    setNoteInput('');
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 whitespace-nowrap"
                >
                  Save Note
                </button>
              </div>
              {candidate.notes.length === 0 ? (
                <p className="text-xs text-slate-400 pt-1">No recruiter notes recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {candidate.notes.map((n) => (
                    <div key={n.id} className="py-2.5 text-xs space-y-0.5">
                      <div className="flex items-center justify-between text-slate-500">
                        <span className="font-bold text-slate-800">{n.author}</span>
                        <span className="font-mono text-[11px]">{n.createdAt}</span>
                      </div>
                      <p className="text-slate-700">{n.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 15. Communication History & Submission History */}
            <section id="sec-15" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 scroll-mt-4">
              <div className="space-y-2.5">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-600" /> 15. Communication History
                </h3>
                {candidate.communications.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No email or phone communications logged yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                    {candidate.communications.map((cm) => (
                      <div key={cm.id} className="px-4 py-2.5 text-xs bg-slate-50/50 space-y-0.5">
                        <div className="flex items-center justify-between text-slate-500">
                          <span className="font-bold text-slate-800">
                            {cm.channel} · {cm.direction} · {cm.by}
                          </span>
                          <span className="font-mono text-[11px]">{cm.at}</span>
                        </div>
                        <p className="text-slate-700">{cm.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <h4 className="text-xs font-bold text-slate-900">
                  Submission History ({candidateSubs.length})
                </h4>
                {candidateSubs.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No client submissions recorded yet for this candidate. Click “Submit Candidate” above to submit.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {candidateSubs.map((s) => (
                      <div
                        key={s.id}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-bold text-indigo-600 mr-2">
                            {s.submissionCode || s.id}
                          </span>
                          <span className="font-semibold text-slate-900">{s.reqTitle}</span>
                          <span className="text-slate-500"> · {s.client}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                          {s.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 16. Download Original Resume */}
            <section id="sec-16" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5 scroll-mt-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Download className="w-4 h-4 text-indigo-600" /> 16. Download Original Resume
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">Recruiter Permission</dt>
                  <dd className="font-bold text-emerald-700 mt-0.5">Verified</dd>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">{boardLabel} Resume Access</dt>
                  <dd className="font-bold text-emerald-700 mt-0.5">Authorized</dd>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">Suggested Filename</dt>
                  <dd className="font-mono font-semibold text-slate-800 mt-0.5 truncate" title={suggestedFile}>
                    {suggestedFile}
                  </dd>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <dt className="text-[10px] text-slate-400">Format Preserved</dt>
                  <dd className="font-bold text-slate-900 mt-0.5">DOCX (Unmodified Original)</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleDownload(originalVersion, 'PDF')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-800 rounded-xl hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF (.pdf)
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(originalVersion, 'DOCX')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                >
                  <Download className="w-3.5 h-3.5" /> Download Word (.docx)
                </button>
              </div>
            </section>

            {/* 17. Update Candidate Profile (Board -> SAGES Sync) */}
            <section id="sec-17" className="bg-indigo-50/60 border border-indigo-200 rounded-2xl p-5 space-y-3 scroll-mt-4">
              <h3 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-indigo-600" />
                17. Update Candidate Profile ({boardLabel} → SAGES Sync)
              </h3>
              <p className="text-xs text-indigo-900/80 leading-relaxed">
                Checks {boardLabel} for new activity, profile field modifications, or newly uploaded resume versions while preserving prior resume versions and alerting the assigned recruiter.
              </p>
              <button
                type="button"
                onClick={handleSimulateSync}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Simulate New {boardLabel} Resume Upload & Sync
              </button>
            </section>
          </div>
        </div>
      </div>

      {/* Inline Resume Document Preview Overlay */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/60 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewOpen(false);
          }}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-mono font-bold text-slate-800 truncate">
                {previewVersion?.fileName || suggestedFile}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(75, z - 10))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono w-12 text-center tabular-nums">{zoom}%</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(130, z + 10))}
                  className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(previewVersion || latestVersion)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 ml-1"
                >
                  <Download className="w-3 h-3" /> Download
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-6 bg-slate-100 overflow-auto flex-1">
              <div
                className="bg-white border border-slate-200 mx-auto p-8 space-y-5 origin-top transition-transform max-w-[700px] shadow-xs"
                style={{transform: `scale(${zoom / 100})`}}
              >
                <header className="border-b border-slate-200 pb-4">
                  <h3 className="text-xl font-bold text-slate-900">{candidate.name}</h3>
                  <p className="text-sm font-semibold text-indigo-600 mt-0.5">{candidate.title}</p>
                  <p className="text-xs text-slate-500 mt-1.5">
                    {candidate.location} · {candidate.phone} · {candidate.email} · {candidate.workAuthorization}
                  </p>
                </header>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1">
                    Professional Summary
                  </h4>
                  <p className="text-xs text-slate-700 leading-relaxed">{candidate.summary}</p>
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1.5">
                    Technical Skills
                  </h4>
                  <p className="text-xs text-slate-700">{allSkills.join(' · ')}</p>
                </div>
                <div className="space-y-3">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900">
                    Employment History
                  </h4>
                  {candidate.employmentHistory.map((job) => (
                    <div key={`${job.company}-${job.period}`} className="space-y-1 text-xs">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{job.role} — {job.company}</span>
                        <span className="font-mono font-normal text-slate-500">{job.period}</span>
                      </div>
                      <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                        {job.highlights.map((h) => (
                          <li key={h}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <div>
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-900 mb-1">
                    Education
                  </h4>
                  {candidate.education.map((edu) => (
                    <p key={edu.institution} className="text-xs text-slate-700">
                      <strong>{edu.degree}</strong> — {edu.institution} ({edu.year})
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <CandidateSubmissionModal
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        candidateId={candidate.id}
        defaultReqId={matchedReq?.id}
      />
    </div>
  );
}
