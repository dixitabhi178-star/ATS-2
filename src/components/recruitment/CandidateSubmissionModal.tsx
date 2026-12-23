import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Mail,
  Pencil,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {JOB_BOARDS} from '../../data/roles';
import {Candidate, CrmAttachment, JobRequirement, ResumeVersion} from '../../types/ats';
import {
  evaluateCandidateEligibility,
  getCandidateWorkAuthTypes,
} from '../../utils/workAuthorization';

interface CandidateSubmissionModalProps {
  open: boolean;
  onClose: () => void;
  candidateId?: string | null;
  defaultReqId?: string;
}

const VERIFICATION_ITEMS = [
  {id: 'email', label: 'Verify candidate email'},
  {id: 'mobile', label: 'Verify candidate mobile'},
  {id: 'experience', label: 'Verify candidate experience'},
  {id: 'skills', label: 'Verify candidate skills'},
  {id: 'availability', label: 'Verify candidate availability'},
  {id: 'rate', label: 'Verify expected pay rate'},
  {id: 'duplicate', label: 'No duplicate submission'},
  {id: 'resume', label: 'Attached resume confirmed'},
] as const;

const DOCUMENT_SLOTS = [
  {index: 0, label: 'Document 1', hint: 'Photo ID / Driver License'},
  {index: 1, label: 'Document 2', hint: 'Visa / Work Auth Copy'},
  {index: 2, label: 'Document 3', hint: 'Education Certificate'},
  {index: 3, label: 'Document 4', hint: 'Signed RTR / Consent'},
  {index: 4, label: 'Document 5', hint: 'Other Supporting Doc'},
] as const;

const VISA_OPTIONS: Candidate['workAuthorization'][] = [
  'US Citizen',
  'Green Card',
  'H1-B',
  'OPT/CPT',
  'TN Visa',
];

export function CandidateSubmissionModal({
  open,
  onClose,
  candidateId,
  defaultReqId,
}: CandidateSubmissionModalProps) {
  const {
    candidates,
    requirements,
    contacts,
    submissions,
    addSubmission,
    updateCandidateProfile,
    recordDownload,
    notify,
    currentUser,
  } = useAts();

  const isRecruiter =
    currentUser?.id === 'recruiter' ||
    currentUser?.role?.trim().toLowerCase() === 'recruiter';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedCandId, setSelectedCandId] = useState(candidateId || candidates[0]?.id || '');
  const [selectedReqId, setSelectedReqId] = useState(defaultReqId || requirements[0]?.id || '');
  const [submissionCode, setSubmissionCode] = useState('SUB-1007');
  const [stepMode, setStepMode] = useState<'form' | 'preview'>('form');
  const [previewResumeOpen, setPreviewResumeOpen] = useState(false);

  // Editable candidate fields (Step 2)
  const [candEmail, setCandEmail] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candSsnLast4, setCandSsnLast4] = useState('');
  const [candDobMmDd, setCandDobMmDd] = useState('');
  const [candVisaStatus, setCandVisaStatus] = useState<Candidate['workAuthorization']>('US Citizen');
  const [candLocation, setCandLocation] = useState('');
  const [candEducation, setCandEducation] = useState('');
  const [candCurrentSalary, setCandCurrentSalary] = useState('');
  const [candExpectedSalary, setCandExpectedSalary] = useState('');
  const [candNotice, setCandNotice] = useState('Immediate');
  const [candAvailability, setCandAvailability] = useState('Immediate / 2 Weeks Notice');
  const [supportDocs, setSupportDocs] = useState<(CrmAttachment | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);

  // Uploaded resume override (Step 3)
  const [attachedResume, setAttachedResume] = useState<ResumeVersion | null>(null);

  // Recruiter info (Step 4)
  const [editingRecruiter, setEditingRecruiter] = useState(false);
  const [recName, setRecName] = useState(currentUser?.name || 'Aarav Patel');
  const [recEmail, setRecEmail] = useState(currentUser?.email || 'trainee@sages-demo.com');
  const [recMobile, setRecMobile] = useState('+1 (469) 555-0182');
  const [subDate, setSubDate] = useState('');
  const [subTime, setSubTime] = useState('');

  // Sales submission info (Step 5)
  const [salesContactName, setSalesContactName] = useState('');
  const [salesEmail, setSalesEmail] = useState('');
  const [workLocation, setWorkLocation] = useState<'Hybrid' | 'Remote' | 'Onsite'>('Hybrid');
  const [payRate, setPayRate] = useState('$68/hr');
  const [payType, setPayType] = useState<'Hourly' | 'Annual'>('Hourly');
  const [employment, setEmployment] = useState<'Contract' | 'Full-time' | 'Contract-to-Hire'>('Contract');
  const [comments, setComments] = useState('');

  // Consent & Verification (Step 6)
  const [approvalMode, setApprovalMode] = useState<'manager' | 'direct'>('manager');
  const [rtrConsent, setRtrConsent] = useState(false);
  const [checks, setChecks] = useState<Record<string, boolean>>({});

  const candidate = candidates.find((c) => c.id === selectedCandId) || candidates[0] || null;

  // Compute match score + eligibility for every requirement sorted descending
  const rankedRequirements = useMemo(() => {
    const candSkillsLower = new Set(
      (candidate ? [...candidate.primarySkills, ...candidate.secondarySkills] : []).map((s) =>
        s.toLowerCase()
      )
    );
    return requirements
      .map((r) => {
        const matched = r.primarySkills.filter((sk) => {
          const low = sk.toLowerCase();
          return Array.from(candSkillsLower).some((cs) => cs.includes(low) || low.includes(cs));
        });
        const total = Math.max(1, r.primarySkills.length);
        const pct = Math.min(
          99,
          Math.max(48, Math.round((matched.length / total) * 85 + (r.workMode === 'Hybrid' ? 14 : 9)))
        );
        const eligibility = candidate
          ? evaluateCandidateEligibility(candidate, r, {
              location: candLocation || candidate.location,
            })
          : null;
        return {req: r, matchedSkills: matched, matchPct: pct, eligibility};
      })
      .sort((a, b) => b.matchPct - a.matchPct);
  }, [requirements, candidate, candLocation]);

  const selectedRanked =
    rankedRequirements.find((x) => x.req.id === selectedReqId) || rankedRequirements[0];
  const req: JobRequirement | undefined = selectedRanked?.req;
  const activeEligibility = useMemo(() => {
    if (!candidate || !req) return null;
    const baseTypes = getCandidateWorkAuthTypes(candidate);
    const syncedTypes =
      candVisaStatus && candVisaStatus !== candidate.workAuthorization
        ? [
            candVisaStatus === 'H1-B'
              ? 'H-1B'
              : candVisaStatus === 'Green Card'
              ? 'Green Card (Permanent Resident)'
              : candVisaStatus === 'OPT/CPT'
              ? 'F-1 OPT'
              : candVisaStatus === 'TN Visa'
              ? 'TN'
              : candVisaStatus,
          ]
        : baseTypes;
    return evaluateCandidateEligibility(candidate, req, {
      location: candLocation || candidate.location,
      workAuthorizationTypes: syncedTypes,
    });
  }, [candidate, req, candLocation, candVisaStatus]);

  // Contacts for the selected client (hidden from Recruiter if sendClientToRecruiter is false)
  const clientContacts = useMemo(() => {
    if (!req) return contacts;
    if (isRecruiter && req.sendClientToRecruiter === false) return [];
    const exact = contacts.filter((ct) =>
      ct.company.toLowerCase().includes(req.client.toLowerCase().split(' ')[0])
    );
    return exact.length > 0 ? exact : contacts;
  }, [contacts, req, isRecruiter]);

  // Reset form when opened or candidate changes
  useEffect(() => {
    if (!open) return;
    const nextCode = `SUB-${1001 + submissions.length + Math.floor(Math.random() * 6 + 1)}`;
    setSubmissionCode(nextCode);
    setStepMode('form');
    setPreviewResumeOpen(false);
    setEditingRecruiter(false);

    const now = new Date();
    setSubDate(now.toISOString().slice(0, 10));
    setSubTime(now.toLocaleTimeString('en-US', {hour: '2-digit', minute: '2-digit'}));
    setRecName(currentUser?.name || 'Aarav Patel');
    setRecEmail(currentUser?.email || 'trainee@sages-demo.com');

    const cId = candidateId || candidates[0]?.id || '';
    setSelectedCandId(cId);
    if (defaultReqId) {
      setSelectedReqId(defaultReqId);
    } else if (rankedRequirements[0]?.req.id) {
      setSelectedReqId(rankedRequirements[0].req.id);
    }
    setRtrConsent(false);
    setChecks({});
    setComments('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, candidateId, defaultReqId]);

  useEffect(() => {
    if (!candidate) return;
    setCandEmail(candidate.email);
    setCandPhone(candidate.phone);
    setCandSsnLast4(candidate.ssnLast4 || '');
    setCandDobMmDd(candidate.dobMmDd || '');
    setCandVisaStatus(candidate.workAuthorization);
    setCandLocation(candidate.location);
    setCandEducation(
      candidate.educationLevel ||
        (candidate.education[0]
          ? `${candidate.education[0].degree} — ${candidate.education[0].institution}`
          : '')
    );
    setCandCurrentSalary(candidate.currentSalary || '$105,000 / yr');
    setCandExpectedSalary(candidate.expectedRate);
    setCandNotice(candidate.availability.includes('Immediate') ? 'Immediate' : '2 Weeks');
    setCandAvailability(candidate.availability || 'Immediate / 2 Weeks Notice');
    setAttachedResume(candidate.resumeVersions[0] || null);
    const existingDocs = candidate.supportingDocuments || [];
    setSupportDocs(DOCUMENT_SLOTS.map((slot) => existingDocs[slot.index] || null));
  }, [candidate]);

  useEffect(() => {
    if (!req) return;
    setWorkLocation(req.workMode);
    setPayRate(req.payRate);
    setEmployment(req.employmentType === 'Full-Time' ? 'Full-time' : 'Contract');
    const firstContact = clientContacts[0];
    if (isRecruiter && req.sendClientToRecruiter === false) {
      setSalesContactName(`${req.accountManager} (Internal Sales Contact)`);
      setSalesEmail(`${req.accountManager.toLowerCase().replace(/\s+/g, '.')}@sages-internal.com`);
    } else if (firstContact) {
      setSalesContactName(`${firstContact.name} (${firstContact.company} · ${firstContact.roleType})`);
      setSalesEmail(firstContact.email);
    } else {
      const slug = req.client.toLowerCase().replace(/[^a-z0-9]/g, '');
      setSalesContactName(`${req.accountManager} (${req.client} · Account Manager)`);
      setSalesEmail(`${req.accountManager.toLowerCase().replace(/\s+/g, '.')}@${slug}.com`);
    }
  }, [req, clientContacts, isRecruiter]);

  if (!open || !candidate || !req) return null;

  const board = JOB_BOARDS.find((b) => b.key === candidate.boardSource);
  const boardUpper = (board?.label || 'Dice').toUpperCase().slice(0, 4);
  const stateAbbr = (candidate.location.split(',')[1] || 'TX').trim().slice(0, 2).toUpperCase();
  const numericSuffix = candidate.id.replace(/\D/g, '').slice(-2).padStart(2, '2');
  const candidateCode = `${boardUpper}-${stateAbbr}-100${numericSuffix}`;

  const checkedCount = VERIFICATION_ITEMS.filter((v) => checks[v.id]).length;
  const allVerified = rtrConsent && checkedCount === VERIFICATION_ITEMS.length;

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toUpperCase();
    const format: ResumeVersion['format'] =
      ext === 'PDF' || ext === 'DOCX' || ext === 'DOC' || ext === 'RTF' ? ext : 'DOCX';
    const nextVer = candidate.resumeVersions.length + 1;
    const newDoc: ResumeVersion = {
      id: `rv-sub-${Date.now()}`,
      fileName: file.name,
      uploadedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
      format,
      sizeKb: Math.max(48, Math.round(file.size / 1024)),
      note: `Uploaded during submission ${submissionCode}`,
      summary: 'Attached candidate submission resume.',
    };
    setAttachedResume(newDoc);
    updateCandidateProfile(candidate.id, {
      resumeVersions: [newDoc, ...candidate.resumeVersions],
    });
    notify(`Attached ${file.name} (v${nextVer})`, 'success');
    e.target.value = '';
  };

  const handleUploadSupportDoc = (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
    const newAttachment: CrmAttachment = {
      id: `doc-${slotIndex}-${Date.now()}`,
      name: file.name,
      type: ext,
      uploadedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    };
    setSupportDocs((prev) => {
      const next = [...prev];
      next[slotIndex] = newAttachment;
      return next;
    });
    notify(`Uploaded ${file.name} to Document ${slotIndex + 1}`, 'success');
    e.target.value = '';
  };

  const handleRemoveSupportDoc = (slotIndex: number) => {
    setSupportDocs((prev) => {
      const next = [...prev];
      next[slotIndex] = null;
      return next;
    });
  };

  const handleDownloadResume = () => {
    const docName = attachedResume?.fileName || `${candidate.name.replace(/\s+/g, '_')}_Resume.docx`;
    const body = [
      `${candidate.name} — ${candidate.title}`,
      `${candEmail} | ${candPhone} | ${candidate.location}`,
      `Work Authorization: ${candidate.workAuthorization}`,
      '',
      'SUMMARY',
      candidate.summary,
      '',
      `SKILLS: ${candidate.primarySkills.join(', ')}`,
    ].join('\n');
    const blob = new Blob([body], {type: 'text/plain;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = docName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    recordDownload(candidate, docName, attachedResume?.format || 'DOCX');
  };

  const handleFinalize = (isDraft: boolean) => {
    const uploadedDocs = supportDocs.filter((d): d is CrmAttachment => d !== null);

    // Sync editable contact & compliance details back to candidate profile
    updateCandidateProfile(candidate.id, {
      email: candEmail,
      phone: candPhone,
      location: candLocation || candidate.location,
      workAuthorization: candVisaStatus,
      educationLevel: candEducation || candidate.educationLevel,
      expectedRate: candExpectedSalary,
      currentSalary: candCurrentSalary,
      availability: candAvailability,
      ssnLast4: candSsnLast4 || undefined,
      dobMmDd: candDobMmDd || undefined,
      supportingDocuments: uploadedDocs,
    });

    const nextStatus = isDraft
      ? 'Pending Sales Review'
      : approvalMode === 'manager'
      ? 'Pending TL Approval'
      : 'Submitted to Sales';

    addSubmission({
      id: `sub-${Date.now()}`,
      submissionCode,
      candidateId: candidate.id,
      candidateName: candidate.name,
      reqId: req.id,
      reqCode: req.code,
      reqTitle: req.title,
      client: req.client,
      recruiter: recName,
      submittedAt: subDate,
      payRate,
      billRate: req.billRate,
      expectedSalary: candExpectedSalary,
      experienceYears: candidate.experienceYears,
      skills: candidate.primarySkills,
      resumeAttachment: attachedResume?.fileName,
      visa: candVisaStatus,
      ssnLast4: candSsnLast4 || undefined,
      dobMmDd: candDobMmDd || undefined,
      location: candLocation || candidate.location,
      education: candEducation || candidate.educationLevel,
      supportingDocuments: uploadedDocs,
      status: nextStatus,
      feedback:
        comments.trim() ||
        (isDraft
          ? 'Saved as draft submission — pending Sales review.'
          : approvalMode === 'manager'
          ? 'Submitted for Manager Approval before Sales review.'
          : 'Verified and submitted to Sales Dashboard for client submission review.'),
      rtrSigned: rtrConsent,
    });

    if (isDraft) {
      notify(`${submissionCode} saved — Pending Sales Review`, 'info');
    }
    onClose();
  };

  const handleToggleAllChecks = (checked: boolean) => {
    const next: Record<string, boolean> = {};
    VERIFICATION_ITEMS.forEach((item) => {
      next[item.id] = checked;
    });
    setChecks(next);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full max-w-4xl max-h-[94vh] bg-slate-50 border border-slate-200 rounded-2xl flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Candidate Submission Form</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Submission ID: <span className="font-mono font-bold text-indigo-600">{submissionCode}</span> · Complete job, candidate, resume, client & consent verification
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission form"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {stepMode === 'form' ? (
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Step 1: Job Selection & Match Verification */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Step 1 · Job Selection & Match Verification
                </h3>
                {!candidateId && (
                  <select
                    value={selectedCandId}
                    onChange={(e) => setSelectedCandId(e.target.value)}
                    className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-slate-50 font-medium text-slate-700"
                  >
                    {candidates.map((c) => (
                      <option key={c.id} value={c.id}>
                        Candidate: {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Select Job Title <span className="text-rose-500">*</span> (Sorted by Candidate-Job Match %)
                </label>
                <select
                  value={req.id}
                  onChange={(e) => setSelectedReqId(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs font-medium border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                >
                  {rankedRequirements.map((item, idx) => (
                    <option key={item.req.id} value={item.req.id}>
                      {idx === 0 ? '★ Recommended · ' : ''}
                      {item.req.title} ({item.req.code}) — {isRecruiter && item.req.sendClientToRecruiter === false ? 'Confidential Client' : item.req.client} | {item.req.location} ({item.matchPct}% Skill · {item.eligibility?.overallStatus || 'Check'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900">
                    {req.title} · <span className="font-mono text-indigo-600">{req.code}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                    {selectedRanked.matchPct}% Job Match ({selectedRanked.matchedSkills.length}/{req.primarySkills.length} skills)
                  </span>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <dt className="text-[10px] text-slate-400">Client</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5">
                      {isRecruiter && req.sendClientToRecruiter === false ? 'Confidential Client' : req.client}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-slate-400">Sales Contact</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5">{req.accountManager}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-slate-400">Job Location</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5">{req.location}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-slate-400">Employment Type</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5">{req.employmentType}</dd>
                  </div>
                </dl>

                <div className="text-xs text-slate-600 leading-relaxed pt-1 border-t border-indigo-100/80">
                  <strong className="text-slate-800">Job Description:</strong> {req.description}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1">Required Skills:</span>
                  {req.primarySkills.map((sk) => {
                    const matched = selectedRanked.matchedSkills.includes(sk);
                    return (
                      <span
                        key={sk}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          matched
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {matched && '✓ '}
                        {sk}
                      </span>
                    );
                  })}
                </div>

                {/* Live Candidate Eligibility Matching */}
                {activeEligibility && (
                  <div
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      activeEligibility.overallStatus === 'Eligible'
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : activeEligibility.overallStatus === 'Not Eligible'
                        ? 'bg-rose-50/70 border-rose-200'
                        : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <ShieldCheck
                          className={`w-4 h-4 ${
                            activeEligibility.overallStatus === 'Eligible'
                              ? 'text-emerald-600'
                              : activeEligibility.overallStatus === 'Not Eligible'
                              ? 'text-rose-600'
                              : 'text-amber-600'
                          }`}
                        />
                        Candidate Eligibility Matching (Auto-Compared)
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-slate-700">
                          {activeEligibility.score}% Eligibility Score
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${
                            activeEligibility.overallStatus === 'Eligible'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : activeEligibility.overallStatus === 'Not Eligible'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          {activeEligibility.overallStatus}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                      {activeEligibility.criteria.map((c) => (
                        <div
                          key={c.key}
                          className="bg-white border border-slate-200/80 rounded-lg px-2.5 py-2 space-y-0.5"
                        >
                          <div className="text-[10px] font-semibold text-slate-500">
                            {c.label}
                          </div>
                          <div
                            className={`text-[11px] font-bold ${
                              c.status === 'Match'
                                ? 'text-emerald-700'
                                : c.status === 'Mismatch'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {c.summary}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-snug">
                            {c.detail}
                          </div>
                        </div>
                      ))}
                    </div>
                    {activeEligibility.warnings.length > 0 && (
                      <div className="space-y-1">
                        {activeEligibility.warnings.map((w, idx) => (
                          <div
                            key={idx}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-100/80 border border-amber-200 text-[10px] font-medium text-amber-900"
                          >
                            {w}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Step 2: Candidate Information */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Step 2 · Candidate Information (Editable Contact Syncs to Profile)
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[11px] font-mono font-semibold">
                  ID: {candidateCode}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Candidate Full Name</div>
                  <div className="font-bold text-slate-900 mt-0.5">{candidate.name}</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Total Experience</div>
                  <div className="font-semibold text-slate-800 mt-0.5">{candidate.experienceYears} years</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Relevant Experience</div>
                  <div className="font-semibold text-slate-800 mt-0.5">
                    {Math.max(1, candidate.experienceYears - 1)} years
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">Current Company</div>
                  <div className="font-semibold text-slate-800 mt-0.5 truncate">
                    {candidate.employmentHistory[0]?.company || 'Enterprise Consulting'}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-slate-500 mb-1.5">Technical Skills</div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(new Set([...candidate.primarySkills, ...candidate.secondarySkills.slice(0, 2)])).map(
                    (sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold"
                      >
                        {sk}
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Email Address <span className="text-rose-500">*</span> (Editable)
                  </label>
                  <input
                    type="email"
                    required
                    value={candEmail}
                    onChange={(e) => setCandEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mobile Number <span className="text-rose-500">*</span> (Editable)
                  </label>
                  <input
                    type="text"
                    required
                    value={candPhone}
                    onChange={(e) => setCandPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Last 4 Digits SSN <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="e.g. 4821"
                    value={candSsnLast4}
                    onChange={(e) => setCandSsnLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full px-3 py-2 text-xs font-mono tracking-widest border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    MMDD (DOB) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="MM/DD"
                    value={candDobMmDd}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
                      const formatted =
                        digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
                      setCandDobMmDd(formatted);
                    }}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Visa Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={candVisaStatus}
                    onChange={(e) =>
                      setCandVisaStatus(e.target.value as Candidate['workAuthorization'])
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  >
                    {VISA_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Current Location <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="City, State"
                    value={candLocation}
                    onChange={(e) => setCandLocation(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Education <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. M.S. in Computer Science, University of Texas"
                    value={candEducation}
                    onChange={(e) => setCandEducation(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Current Salary
                  </label>
                  <input
                    type="text"
                    value={candCurrentSalary}
                    onChange={(e) => setCandCurrentSalary(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Expected Salary <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={candExpectedSalary}
                    onChange={(e) => setCandExpectedSalary(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Notice Period
                  </label>
                  <input
                    type="text"
                    value={candNotice}
                    onChange={(e) => setCandNotice(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Availability
                  </label>
                  <input
                    type="text"
                    value={candAvailability}
                    onChange={(e) => setCandAvailability(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
              </div>

              {/* 5 Upload Document Slots */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold text-slate-800">
                    Supporting Documents (Up to 5 Uploads)
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold tabular-nums">
                    {supportDocs.filter(Boolean).length} / 5 uploaded
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {DOCUMENT_SLOTS.map((slot) => {
                    const doc = supportDocs[slot.index];
                    const inputId = `support-doc-upload-${slot.index}`;
                    return (
                      <div
                        key={slot.index}
                        className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 text-xs transition-colors ${
                          doc
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : 'bg-slate-50/80 border-dashed border-slate-300 hover:border-indigo-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-slate-700">{slot.label}</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {doc ? doc.name : slot.hint}
                          </div>
                        </div>
                        <input
                          id={inputId}
                          type="file"
                          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                          onChange={(e) => handleUploadSupportDoc(slot.index, e)}
                          className="hidden"
                        />
                        {doc ? (
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-mono font-semibold text-emerald-700">
                              {doc.type}
                            </span>
                            <div className="flex items-center gap-1">
                              <label
                                htmlFor={inputId}
                                className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                              >
                                Replace
                              </label>
                              <button
                                type="button"
                                onClick={() => handleRemoveSupportDoc(slot.index)}
                                aria-label={`Remove ${slot.label}`}
                                className="p-0.5 rounded-md text-rose-500 hover:bg-rose-50"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label
                            htmlFor={inputId}
                            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          >
                            <Upload className="w-3 h-3" /> Upload
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Step 3: Resume Upload & Verification */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Step 3 · Resume Upload & Verification
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> Matches {candidate.name} Profile
                </span>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold font-mono text-slate-900 truncate">
                      {attachedResume?.fileName || `${candidate.name.replace(/\s+/g, '_')}_Resume_V1.docx`}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      v{candidate.resumeVersions.length} · {attachedResume?.format || 'DOCX'} ·{' '}
                      {attachedResume?.sizeKb || 231} KB
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.rtf"
                    onChange={handleUploadFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-100"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload New Resume
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewResumeOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-700 hover:bg-indigo-100"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview Attached Resume
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadResume}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                </div>
              </div>
            </section>

            {/* Step 4: Recruiter Information */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Step 4 · Recruiter Information
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingRecruiter((p) => !p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100"
                >
                  <Pencil className="w-3 h-3" /> {editingRecruiter ? 'Done Editing' : 'Edit Contact Details'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Recruiter Name</label>
                  <input
                    readOnly={!editingRecruiter}
                    value={recName}
                    onChange={(e) => setRecName(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      editingRecruiter ? 'bg-white border-indigo-300' : 'bg-slate-50 border-slate-100 text-slate-800 font-semibold'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Recruiter Email</label>
                  <input
                    readOnly={!editingRecruiter}
                    value={recEmail}
                    onChange={(e) => setRecEmail(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border ${
                      editingRecruiter ? 'bg-white border-indigo-300' : 'bg-slate-50 border-slate-100 text-slate-800 font-semibold'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-400 mb-1">Recruiter Mobile</label>
                  <input
                    readOnly={!editingRecruiter}
                    value={recMobile}
                    onChange={(e) => setRecMobile(e.target.value)}
                    className={`w-full px-3 py-2 font-mono rounded-xl border ${
                      editingRecruiter ? 'bg-white border-indigo-300' : 'bg-slate-50 border-slate-100 text-slate-800 font-semibold'
                    }`}
                  />
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                  <div className="text-[10px] text-slate-400">Submission Date</div>
                  <div className="font-mono font-semibold text-slate-800 mt-0.5">{subDate}</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-2">
                  <div className="text-[10px] text-slate-400">Submission Time</div>
                  <div className="font-mono font-semibold text-slate-800 mt-0.5">{subTime}</div>
                </div>
                <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl px-3 py-2">
                  <div className="text-[10px] text-indigo-500">Submission ID</div>
                  <div className="font-mono font-bold text-indigo-700 mt-0.5">{submissionCode}</div>
                </div>
              </div>
            </section>

            {/* Step 5: Sales Submission Information */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
              <h3 className="text-sm font-bold text-slate-900">
                Step 5 · Sales Submission Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Sales Contact Person
                  </label>
                  <select
                    value={salesContactName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSalesContactName(val);
                      const found = clientContacts.find((ct) => val.startsWith(ct.name));
                      if (found) setSalesEmail(found.email);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    {clientContacts.map((ct) => {
                      const label = `${ct.name} (${ct.company} · ${ct.roleType})`;
                      return (
                        <option key={ct.id} value={label}>
                          {label}
                        </option>
                      );
                    })}
                    {!clientContacts.some((ct) => salesContactName.startsWith(ct.name)) && (
                      <option value={salesContactName}>{salesContactName}</option>
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Sales Email (Auto-Fetched)
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="email"
                      value={salesEmail}
                      onChange={(e) => setSalesEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-700 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Work Location
                  </label>
                  <select
                    value={workLocation}
                    onChange={(e) => setWorkLocation(e.target.value as typeof workLocation)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option>Hybrid</option>
                    <option>Remote</option>
                    <option>Onsite</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Pay Rate <span className="text-rose-500">*</span>
                  </label>
                  <input
                    required
                    value={payRate}
                    onChange={(e) => setPayRate(e.target.value)}
                    className="w-full px-3 py-2 font-mono font-semibold border border-slate-200 rounded-xl bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Pay Type
                  </label>
                  <select
                    value={payType}
                    onChange={(e) => setPayType(e.target.value as typeof payType)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option>Hourly</option>
                    <option>Annual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Employment
                  </label>
                  <select
                    value={employment}
                    onChange={(e) => setEmployment(e.target.value as typeof employment)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option>Contract</option>
                    <option>Full-time</option>
                    <option>Contract-to-Hire</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Submission Comments
                </label>
                <textarea
                  rows={3}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Key candidate strengths, interview availability, and client submission notes..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                />
              </div>
            </section>

            {/* Step 6: Candidate Consent & Final Verification */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Step 6 · Candidate Consent & Final Verification
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    allVerified
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {allVerified ? 'Verified & Ready' : 'Pending Verification'}
                </span>
              </div>

              {/* Manager Approval Mode */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">Manager Approval Mode</span>
                  <span className="text-[11px] text-slate-500">
                    Manager approval required for this role
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      approvalMode === 'manager'
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="approvalMode"
                      checked={approvalMode === 'manager'}
                      onChange={() => setApprovalMode('manager')}
                      className="text-indigo-600"
                    />
                    <span>Need Manager Approval (Pending Manager Approval)</span>
                  </label>
                  <label
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      approvalMode === 'direct'
                        ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="approvalMode"
                      checked={approvalMode === 'direct'}
                      onChange={() => setApprovalMode('direct')}
                      className="text-indigo-600"
                    />
                    <span>No Manager Approval Required (Forward to Sales Dashboard)</span>
                  </label>
                </div>
              </div>

              {/* Right to Represent Consent */}
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-indigo-50/50 border border-indigo-200 text-xs font-semibold text-indigo-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rtrConsent}
                  onChange={(e) => setRtrConsent(e.target.checked)}
                  className="mt-0.5 rounded border-indigo-300 text-indigo-600"
                />
                <span>
                  Confirm Candidate Consent (Right-to-Represent / Submission Authorization){' '}
                  <span className="text-rose-500">*</span>
                </span>
              </label>

              {/* 8 Verification Checkboxes */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-500">
                    Checklist ({checkedCount} / {VERIFICATION_ITEMS.length} verified)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleAllChecks(checkedCount < VERIFICATION_ITEMS.length)}
                    className="text-indigo-600 font-semibold hover:underline"
                  >
                    {checkedCount < VERIFICATION_ITEMS.length ? 'Check All' : 'Clear All'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {VERIFICATION_ITEMS.map((item) => (
                    <label
                      key={item.id}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        checks[item.id]
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 font-semibold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(checks[item.id])}
                        onChange={(e) =>
                          setChecks((prev) => ({...prev, [item.id]: e.target.checked}))
                        }
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* PREVIEW & CONFIRM VIEW */
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-2 text-emerald-700 text-sm font-bold">
                <UserCheck className="w-5 h-5" />
                Submission Preview — {submissionCode}
              </div>
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs border-t border-slate-100 pt-4">
                <div><dt className="text-slate-400">Candidate</dt><dd className="font-bold text-slate-900 mt-0.5">{candidate.name}</dd></div>
                <div><dt className="text-slate-400">Email</dt><dd className="font-semibold text-slate-800 mt-0.5">{candEmail}</dd></div>
                <div><dt className="text-slate-400">Mobile</dt><dd className="font-mono font-semibold text-slate-800 mt-0.5">{candPhone}</dd></div>
                <div><dt className="text-slate-400">Last 4 SSN / MMDD</dt><dd className="font-mono font-semibold text-slate-800 mt-0.5">{candSsnLast4 || '—'} · {candDobMmDd || '—'}</dd></div>
                <div><dt className="text-slate-400">Visa Status</dt><dd className="font-semibold text-slate-800 mt-0.5">{candVisaStatus}</dd></div>
                <div><dt className="text-slate-400">Current Location</dt><dd className="font-semibold text-slate-800 mt-0.5">{candLocation}</dd></div>
                <div className="sm:col-span-2"><dt className="text-slate-400">Education</dt><dd className="font-semibold text-slate-800 mt-0.5">{candEducation || '—'}</dd></div>
                <div><dt className="text-slate-400">Supporting Documents</dt><dd className="font-semibold text-slate-800 mt-0.5">{supportDocs.filter(Boolean).length} / 5 uploaded</dd></div>
                <div><dt className="text-slate-400">Job Title</dt><dd className="font-bold text-slate-900 mt-0.5">{req.title} ({req.code})</dd></div>
                <div><dt className="text-slate-400">Client / Sales</dt><dd className="font-semibold text-slate-800 mt-0.5">{isRecruiter && req.sendClientToRecruiter === false ? 'Confidential Client' : req.client}</dd></div>
                <div><dt className="text-slate-400">Pay Rate</dt><dd className="font-mono font-bold text-indigo-600 mt-0.5">{payRate} ({payType})</dd></div>
                <div><dt className="text-slate-400">Resume Attached</dt><dd className="font-mono text-slate-800 mt-0.5 truncate">{attachedResume?.fileName}</dd></div>
                <div><dt className="text-slate-400">Next Stage / Routing</dt><dd className="font-semibold text-blue-700 mt-0.5">{approvalMode === 'manager' ? 'Pending Manager Approval' : 'Submitted to Sales (Sales Dashboard — All Submissions)'}</dd></div>
                <div><dt className="text-slate-400">Checklist</dt><dd className="font-semibold text-emerald-700 mt-0.5">{checkedCount}/8 Verified · RTR {rtrConsent ? 'Confirmed' : 'Pending'}</dd></div>
              </dl>
              {comments && (
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs text-slate-700">
                  <strong className="text-slate-900">Comments:</strong> {comments}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="bg-white border-t border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {stepMode === 'preview' ? (
            <button
              type="button"
              onClick={() => setStepMode('form')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Edit
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleFinalize(true)}
              className="px-4 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50"
            >
              Save as Draft
            </button>
            {stepMode === 'form' ? (
              <button
                type="button"
                onClick={() => {
                  if (!rtrConsent) {
                    notify('Please confirm Candidate Consent (RTR) in Step 6 before submitting.', 'warning');
                    return;
                  }
                  setStepMode('preview');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs"
              >
                <Eye className="w-3.5 h-3.5" /> Preview & Submit
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleFinalize(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-xs transition-colors"
              >
                <Send className="w-3.5 h-3.5" /> Confirm & Submit
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Inline Resume Preview Overlay */}
      {previewResumeOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewResumeOpen(false);
          }}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-slate-800">
                {attachedResume?.fileName || 'Resume Preview'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewResumeOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="border-b border-slate-200 pb-3">
                <h4 className="text-lg font-bold text-slate-900">{candidate.name}</h4>
                <p className="text-indigo-600 font-semibold">{candidate.title}</p>
                <p className="text-slate-500 mt-1">
                  {candEmail} · {candPhone} · {candidate.location} · {candidate.workAuthorization}
                </p>
              </div>
              <p className="text-slate-700 leading-relaxed">{candidate.summary}</p>
              <div>
                <strong className="text-slate-900 block mb-1">Technical Skills</strong>
                <p className="text-slate-600">{candidate.primarySkills.join(' · ')}</p>
              </div>
              <div className="space-y-2">
                <strong className="text-slate-900 block">Experience</strong>
                {candidate.employmentHistory.map((job) => (
                  <div key={`${job.company}-${job.period}`}>
                    <div className="font-semibold text-slate-800">
                      {job.role} — {job.company} ({job.period})
                    </div>
                    <ul className="list-disc pl-4 text-slate-600 mt-0.5 space-y-0.5">
                      {job.highlights.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
