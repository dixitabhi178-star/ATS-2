import React, {useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MessageSquare,
  Send,
  Upload,
} from 'lucide-react';
import {SubmissionRecord} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {Modal} from '../shared/UIPrimitives';
import {getRecruiterSubmissionStatusLabel} from '../../utils/submissionWorkflow';

interface SubmissionDetailViewProps {
  submission: SubmissionRecord;
  onBack: () => void;
}

type DetailTab =
  | 'overview'
  | 'resume'
  | 'sales'
  | 'interviews'
  | 'status-history'
  | 'notes-email'
  | 'documents';

const STATUS_OPTIONS: SubmissionRecord['status'][] = [
  'Pending Sales Review',
  'Pending TL Approval',
  'Submitted to Sales',
  'Submitted to Client',
  'Client Review',
  'Shortlisted',
  'Interview Requested',
  'Rejected',
];

export function SubmissionDetailView({submission, onBack}: SubmissionDetailViewProps) {
  const {
    candidates,
    requirements,
    contacts,
    interviews,
    updateSubmission,
    updateSubmissionStatus,
    addInterview,
    updateCandidateProfile,
    openCandidateModal,
    recordDownload,
    notify,
    currentUser,
  } = useAts();
  const isRecruiter =
    currentUser?.id === 'recruiter' ||
    currentUser?.role?.trim().toLowerCase() === 'recruiter';

  const fileInputRef = useRef<HTMLInputElement>(null);

  const candidate = candidates.find((c) => c.id === submission.candidateId);
  const req = requirements.find((r) => r.id === submission.reqId);
  const linkedInterviews = useMemo(
    () =>
      interviews.filter(
        (i) =>
          i.candidateId === submission.candidateId &&
          (i.reqCode === submission.reqCode || i.client === submission.client)
      ),
    [interviews, submission.candidateId, submission.reqCode, submission.client]
  );

  const clientContact = useMemo(() => {
    return (
      contacts.find((ct) =>
        ct.company.toLowerCase().includes(submission.client.toLowerCase().split(' ')[0])
      ) || contacts[0]
    );
  }, [contacts, submission.client]);

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [nextStatus, setNextStatus] = useState<SubmissionRecord['status']>(submission.status);
  const [feedbackDraft, setFeedbackDraft] = useState(submission.feedback || '');

  // Interview Schedule Sync State
  const latestInt = linkedInterviews[0];
  const [intDate, setIntDate] = useState(latestInt?.date || '2026-12-18');
  const [intTime, setIntTime] = useState(latestInt?.time || '10:30 AM');
  const [timeZone, setTimeZone] = useState('EST');
  const [round, setRound] = useState(latestInt?.round || 'Technical');
  const [confirmStatus, setConfirmStatus] = useState(
    latestInt ? (latestInt.status === 'Completed' ? 'Completed' : 'Scheduled') : 'Pending'
  );
  const [meetingLink, setMeetingLink] = useState(
    latestInt?.meetingLink || 'https://zoom.us/j/9948102211'
  );
  const [comments, setComments] = useState('');
  const [intStatusLabel, setIntStatusLabel] = useState(
    latestInt ? latestInt.status : 'Not Scheduled'
  );

  // Notes & Email tab state
  const [noteText, setNoteText] = useState('');

  const historyItems = submission.activityHistory && submission.activityHistory.length > 0
    ? submission.activityHistory
    : [
        {
          id: 'ah-init',
          text: `Submission created with status "${submission.status}"`,
          by: submission.recruiter,
          at: submission.submittedAt,
        },
      ];

  const noteEntries = [
    ...(submission.feedback
      ? [
          {
            id: 'note-fb',
            text: submission.feedback,
            by: submission.recruiter,
            at: submission.submittedAt,
          },
        ]
      : []),
    ...(submission.activityHistory || []).filter((h) => h.text.startsWith('Note:')),
  ];

  const displayStatus = (st: SubmissionRecord['status']) =>
    getRecruiterSubmissionStatusLabel(st);

  const appendHistory = (text: string) => {
    const nextEntry = {
      id: `ah-${Date.now()}`,
      text,
      by: currentUser?.name || submission.recruiter,
      at: new Date().toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    return [nextEntry, ...historyItems];
  };

  const handleInterviewSync = (
    actionLabel: string,
    targetConfirm: string,
    badgeStatus: string,
    recordStatus: 'Scheduled' | 'Completed' | 'Rescheduled'
  ) => {
    setConfirmStatus(targetConfirm);
    setIntStatusLabel(badgeStatus);

    addInterview({
      id: `int-${Date.now()}`,
      candidateId: submission.candidateId,
      candidateName: submission.candidateName,
      reqCode: submission.reqCode,
      reqTitle: submission.reqTitle,
      client: submission.client,
      recruiterName: submission.recruiter,
      round,
      date: intDate,
      time: `${intTime} ${timeZone}`,
      format: 'Zoom',
      meetingLink,
      interviewer: clientContact?.name || req?.accountManager || 'Hiring Manager',
      status: recordStatus,
      outcome: recordStatus === 'Completed' ? 'Passed' : 'Pending',
      feedback: comments.trim() || `${actionLabel} synced from Submission ${submission.submissionCode || submission.id}.`,
    });

    updateSubmission(submission.id, {
      status: recordStatus === 'Completed' ? 'Shortlisted' : 'Interview Requested',
      activityHistory: appendHistory(
        `${actionLabel}: ${round} on ${intDate} at ${intTime} ${timeZone}${comments.trim() ? ` — ${comments.trim()}` : ''}`
      ),
    });

    notify(`${actionLabel} — synced to Sales Portal & Interviews`, 'success');
    setComments('');
  };

  const handleUploadReplacement = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    updateSubmission(submission.id, {
      resumeAttachment: file.name,
      activityHistory: appendHistory(`Uploaded replacement resume: ${file.name} (Synced to Sales)`),
    });
    if (candidate) {
      updateCandidateProfile(candidate.id, {
        resumeVersions: [
          {
            id: `rv-rep-${Date.now()}`,
            fileName: file.name,
            uploadedAt: 'Just now',
            format: file.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'DOCX',
            sizeKb: Math.max(48, Math.round(file.size / 1024)),
            note: `Replacement resume uploaded on ${submission.submissionCode || submission.id}`,
            summary: 'Updated copy synced directly to Sales.',
          },
          ...candidate.resumeVersions,
        ],
      });
    }
    notify(`Replacement resume "${file.name}" synced to Sales`, 'success');
    e.target.value = '';
  };

  const handleSaveStatus = (e: React.FormEvent) => {
    e.preventDefault();
    updateSubmissionStatus(submission.id, nextStatus);
    updateSubmission(submission.id, {
      activityHistory: appendHistory(`Status updated to ${displayStatus(nextStatus)}`),
    });
    setStatusModalOpen(false);
  };

  const handleSaveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    updateSubmission(submission.id, {
      feedback: feedbackDraft,
      activityHistory: appendHistory(`Sales Feedback updated: ${feedbackDraft}`),
    });
    notify('Sales feedback saved', 'success');
    setFeedbackModalOpen(false);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    updateSubmission(submission.id, {
      activityHistory: appendHistory(`Note: ${noteText.trim()}`),
    });
    setNoteText('');
    notify('Note logged to submission', 'success');
  };

  const handleDownloadAttached = () => {
    const fileName =
      submission.resumeAttachment ||
      candidate?.resumeVersions[0]?.fileName ||
      `${submission.candidateName.replace(/\s+/g, '_')}_Resume.docx`;
    if (candidate) {
      recordDownload(candidate, fileName, fileName.endsWith('.pdf') ? 'PDF' : 'DOCX');
    } else {
      notify(`Downloaded ${fileName}`, 'success');
    }
  };

  const tabs: {id: DetailTab; label: string}[] = [
    {id: 'overview', label: 'Overview'},
    {id: 'resume', label: 'Candidate Resume'},
    {id: 'sales', label: 'Sales Information'},
    {id: 'interviews', label: 'Interview History'},
    {id: 'status-history', label: `Status History (${historyItems.length})`},
    {id: 'notes-email', label: `Notes & Email (${Math.max(1, noteEntries.length)})`},
    {id: 'documents', label: 'Documents'},
  ];

  const subCode = submission.submissionCode || submission.id.toUpperCase();

  return (
    <div className="space-y-4">
      {/* TOP HEADER CARD */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to submissions"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600 shrink-0 mt-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold text-indigo-600">{subCode}</span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                {displayStatus(submission.status)}
              </span>
            </div>
            <h1 className="text-lg font-bold text-slate-900 mt-1 truncate">
              {submission.candidateName} — {submission.reqTitle}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {submission.client} · Submitted {submission.submittedAt}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNextStatus(submission.status);
              setStatusModalOpen(true);
            }}
            className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-xs whitespace-nowrap"
          >
            Update Status
          </button>
          <button
            type="button"
            onClick={() => {
              setFeedbackDraft(submission.feedback || '');
              setFeedbackModalOpen(true);
            }}
            className="px-4 py-2 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-xl hover:bg-amber-100 whitespace-nowrap"
          >
            Sales Feedback
          </button>
          <button
            type="button"
            onClick={() => openCandidateModal(submission.candidateId)}
            className="px-4 py-2 text-xs font-semibold bg-white text-slate-800 border border-slate-200 rounded-xl hover:bg-slate-50 whitespace-nowrap"
          >
            View Candidate Profile
          </button>
        </div>
      </div>

      {/* CLIENT INTERVIEW SCHEDULE & REAL-TIME SALES SYNC */}
      <div className="bg-white border border-indigo-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Client Interview Schedule & Real-Time Sales Sync
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Updates entered here automatically sync to Sales Portal → All Submissions & Interviews and notify the Sales Person.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold whitespace-nowrap shrink-0">
            Interview Status: {intStatusLabel}
          </span>
        </div>

        {/* Form Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Interview Date</label>
            <input
              type="date"
              value={intDate}
              onChange={(e) => setIntDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Interview Time</label>
            <input
              type="text"
              value={intTime}
              onChange={(e) => setIntTime(e.target.value)}
              placeholder="10:30 AM"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Time Zone</label>
            <select
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
            >
              <option>EST</option>
              <option>CST</option>
              <option>MST</option>
              <option>PST</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">Interview Round</label>
            <select
              value={round}
              onChange={(e) => setRound(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
            >
              <option>Screening</option>
              <option>Technical</option>
              <option>Hiring Manager</option>
              <option>Client Panel</option>
              <option>Final</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Client Confirmation Status
            </label>
            <select
              value={confirmStatus}
              onChange={(e) => setConfirmStatus(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
            >
              <option>Pending</option>
              <option>Scheduled</option>
              <option>Confirmed</option>
              <option>Reschedule Requested</option>
              <option>Completed</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1.5">
              Interview Meeting Link
            </label>
            <input
              type="text"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-mono text-[11px] focus:outline-none focus:border-indigo-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Recruiter Comments
          </label>
          <input
            type="text"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Add coordination notes, candidate availability, or reschedule reason..."
            className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
          />
        </div>

        {/* Action Buttons Row */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleInterviewSync('Update Interview Schedule', 'Scheduled', 'Scheduled', 'Scheduled')
              }
              className="px-3.5 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 whitespace-nowrap"
            >
              Update Interview Schedule
            </button>
            <button
              type="button"
              onClick={() =>
                handleInterviewSync('Confirm Interview', 'Confirmed', 'Confirmed', 'Scheduled')
              }
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 whitespace-nowrap"
            >
              Confirm Interview
            </button>
            <button
              type="button"
              onClick={() =>
                handleInterviewSync('Request Reschedule', 'Reschedule Requested', 'Reschedule Requested', 'Rescheduled')
              }
              className="px-3.5 py-2 text-xs font-semibold bg-amber-600 text-white rounded-xl hover:bg-amber-700 whitespace-nowrap"
            >
              Request Reschedule
            </button>
            <button
              type="button"
              onClick={() =>
                handleInterviewSync('Mark Interview Completed', 'Completed', 'Completed', 'Completed')
              }
              className="px-3.5 py-2 text-xs font-semibold bg-teal-700 text-white rounded-xl hover:bg-teal-800 whitespace-nowrap"
            >
              Mark Interview Completed
            </button>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.rtf"
              onChange={handleUploadReplacement}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-xl hover:bg-slate-800 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Replacement Resume (Sync to Sales)
            </button>
          </div>
        </div>
      </div>

      {/* TABBED DETAIL CARD */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="flex items-center gap-1 px-4 border-b border-slate-200 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-3.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-4 space-y-2 text-xs">
                <h3 className="font-bold text-slate-900 mb-2">Candidate Info</h3>
                <div>
                  <span className="text-slate-500">Name: </span>
                  <strong className="text-slate-900">{submission.candidateName}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Email: </span>
                  <span className="text-slate-800">{candidate?.email || 'john.smith@example.com'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Phone: </span>
                  <span className="text-slate-800 font-mono">
                    {candidate?.phone || '+1 (713) 555-0191'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Location: </span>
                  <span className="text-slate-800">{submission.location || candidate?.location || req?.location || 'Houston, TX'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Visa Status: </span>
                  <span className="text-slate-800">{submission.visa}</span>
                </div>
                {(submission.education || candidate?.educationLevel) && (
                  <div>
                    <span className="text-slate-500">Education: </span>
                    <span className="text-slate-800">{submission.education || candidate?.educationLevel}</span>
                  </div>
                )}
                {(submission.ssnLast4 || candidate?.ssnLast4) && (
                  <div>
                    <span className="text-slate-500">Last 4 SSN: </span>
                    <span className="text-slate-800 font-mono">
                      ***-**-{submission.ssnLast4 || candidate?.ssnLast4}
                    </span>
                  </div>
                )}
                {(submission.dobMmDd || candidate?.dobMmDd) && (
                  <div>
                    <span className="text-slate-500">MMDD: </span>
                    <span className="text-slate-800 font-mono">{submission.dobMmDd || candidate?.dobMmDd}</span>
                  </div>
                )}
              </div>

              <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-4 space-y-2 text-xs">
                <h3 className="font-bold text-slate-900 mb-2">Job & Sales</h3>
                <div>
                  <span className="text-slate-500">Job: </span>
                  <strong className="text-slate-900">
                    {submission.reqCode} · {submission.reqTitle}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Sales: </span>
                  <span className="text-slate-800">{submission.client}</span>
                </div>
                <div>
                  <span className="text-slate-500">Contact: </span>
                  <span className="text-slate-800">
                    {clientContact
                      ? `${clientContact.name} (${clientContact.title})`
                      : req?.accountManager || 'Marcus Vance'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Recruiter: </span>
                  <span className="text-slate-800">{submission.recruiter}</span>
                </div>
              </div>

              <div className="bg-slate-50/80 border border-slate-100 rounded-xl p-4 space-y-2 text-xs">
                <h3 className="font-bold text-slate-900 mb-2">Commercial Terms</h3>
                <div>
                  <span className="text-slate-500">Pay Rate: </span>
                  <strong className="text-slate-900 font-mono">{submission.payRate}</strong>
                </div>
                {!isRecruiter && (
                  <div>
                    <span className="text-slate-500">Bill Rate: </span>
                    <strong className="text-indigo-600 font-mono">{submission.billRate}</strong>
                  </div>
                )}
                <div>
                  <span className="text-slate-500">Engagement: </span>
                  <span className="text-slate-800">{req?.employmentType || 'W2 (Hourly)'}</span>
                </div>
                <div>
                  <span className="text-slate-500">Availability: </span>
                  <span className="text-slate-800">{candidate?.availability || 'Immediate'}</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'resume' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-indigo-600" />
                  <div>
                    <div className="text-xs font-bold font-mono text-slate-900">
                      {submission.resumeAttachment ||
                        candidate?.resumeVersions[0]?.fileName ||
                        `${submission.candidateName.replace(/\s+/g, '_')}_Resume.docx`}
                    </div>
                    <div className="text-[11px] text-slate-500">Attached to {subCode}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openCandidateModal(submission.candidateId)}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-200 bg-white rounded-xl hover:bg-slate-50"
                  >
                    Open Full 17-Section Profile
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAttached}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Resume
                  </button>
                </div>
              </div>
              {candidate && (
                <div className="text-xs text-slate-700 leading-relaxed space-y-2 border border-slate-100 rounded-xl p-4">
                  <div className="font-bold text-slate-900">Summary</div>
                  <p>{candidate.summary}</p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {candidate.primarySkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'sales' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-1.5">
                <div className="font-bold text-slate-900 mb-1">Client Account</div>
                <div><span className="text-slate-500">Company: </span>{submission.client}</div>
                <div><span className="text-slate-500">Requisition: </span>{submission.reqCode} · {submission.reqTitle}</div>
                <div><span className="text-slate-500">Location: </span>{req?.location || 'Houston, TX'} ({req?.workMode || 'Hybrid'})</div>
              </div>
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-1.5">
                <div className="font-bold text-slate-900 mb-1">Primary Sales Contact</div>
                <div><span className="text-slate-500">Name: </span>{clientContact?.name || req?.accountManager || 'Marcus Vance'}</div>
                <div><span className="text-slate-500">Title: </span>{clientContact?.title || 'Hiring Manager'}</div>
                <div className="inline-flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  <span className="font-mono text-indigo-600">
                    {clientContact?.email || 'contact@client.com'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'interviews' && (
            <div className="space-y-3">
              {linkedInterviews.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No interviews scheduled yet for this submission. Use the sync panel above to schedule Round 1.
                </div>
              ) : (
                linkedInterviews.map((iv) => (
                  <div
                    key={iv.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{iv.round}</div>
                      <div className="text-slate-500 mt-0.5">
                        {iv.date} · {iv.time} · {iv.format} · Interviewer: {iv.interviewer}
                      </div>
                      {iv.meetingLink && (
                        <a
                          href={iv.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-indigo-600 font-medium mt-1 hover:underline"
                        >
                          {iv.meetingLink} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                        {iv.status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                        {iv.outcome}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'status-history' && (
            <div className="space-y-2.5">
              {historyItems.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="font-medium text-slate-800">{h.text}</span>
                  </div>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {h.by} · {h.at}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'notes-email' && (
            <div className="space-y-4">
              <form onSubmit={handleAddNote} className="flex gap-2">
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add internal note or client email summary..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                >
                  <Send className="w-3.5 h-3.5" /> Add Note
                </button>
              </form>
              <div className="space-y-2">
                {noteEntries.map((n) => (
                  <div
                    key={n.id}
                    className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-slate-500">
                      <span className="font-bold text-slate-800 inline-flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-indigo-500" /> {n.by}
                      </span>
                      <span className="font-mono text-[11px]">{n.at}</span>
                    </div>
                    <p className="text-slate-700">{n.text.replace(/^Note:\s*/, '')}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center gap-2.5">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span className="font-mono font-semibold text-slate-900">
                    {submission.resumeAttachment ||
                      `${submission.candidateName.replace(/\s+/g, '_')}_Resume.docx`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadAttached}
                  className="text-indigo-600 font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold text-slate-800">
                    Right-to-Represent (RTR) Authorization — {submission.rtrSigned ? 'Signed' : 'Pending'}
                  </span>
                </div>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  {submission.rtrSigned ? 'Verified' : 'Awaiting Signature'}
                </span>
              </div>
              {(submission.supportingDocuments || candidate?.supportingDocuments || []).map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-emerald-600" />
                    <span className="font-mono font-semibold text-slate-900">{doc.name}</span>
                    <span className="text-[10px] font-semibold text-slate-400">{doc.type}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono">{doc.uploadedAt}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Update Status Modal */}
      <Modal
        open={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title={`Update Status — ${subCode}`}
      >
        <form onSubmit={handleSaveStatus} className="space-y-4">
          <select
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as SubmissionRecord['status'])}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {displayStatus(st)} ({st})
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStatusModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
            >
              Save Status
            </button>
          </div>
        </form>
      </Modal>

      {/* Sales Feedback Modal */}
      <Modal
        open={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        title={`Sales Feedback — ${submission.candidateName}`}
      >
        <form onSubmit={handleSaveFeedback} className="space-y-4">
          <textarea
            rows={4}
            value={feedbackDraft}
            onChange={(e) => setFeedbackDraft(e.target.value)}
            placeholder="Record Sales or Hiring Manager feedback..."
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFeedbackModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold border border-slate-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold bg-amber-600 text-white rounded-xl hover:bg-amber-700"
            >
              Save Feedback
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
