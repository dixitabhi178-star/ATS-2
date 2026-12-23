import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  FileText,
  History,
  MapPin,
  Paperclip,
  RefreshCw,
  Star,
  User,
  Video,
  XCircle,
} from 'lucide-react';
import {
  CancellationReason,
  FeedbackDecision,
  InterviewFeedbackRecord,
  InterviewRecordExt,
  InterviewRoundConfig,
  InterviewRoundType,
  ManagedInterviewStatus,
} from '../../../types/interviewManagement';
import {CANCELLATION_REASONS, RATING_LABELS} from '../../../data/interviewManagementDefaults';
import {Modal} from '../../shared/UIPrimitives';

const INTERVIEW_TYPES: InterviewRoundType[] = [
  'Phone Interview',
  'Video Interview',
  'Technical Interview',
  'HR Interview',
  'Client Interview',
  'Final Interview',
  'Initial Screening',
  'Manager Interview',
];

const TIME_ZONES = [
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'Asia/Kolkata',
  'Europe/London',
  'UTC',
];

export function statusBadgeClass(status: ManagedInterviewStatus | FeedbackDecision | string): string {
  switch (status) {
    case 'Selected':
    case 'Confirmed':
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Scheduled':
    case 'In Progress':
    case 'Need Another Round':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Feedback Pending':
    case 'On Hold':
    case 'Hold':
    case 'Rescheduled':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Rejected':
    case 'Cancelled':
    case 'No Show':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function InterviewBadge({label}: {label: string}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${statusBadgeClass(
        label
      )}`}
    >
      {label}
    </span>
  );
}

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

export interface ScheduleInterviewPayload {
  existingId?: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  resumeFile: string;
  recruiter: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  requiredSkills: string[];
  experienceYears: string;
  roundNumber: number;
  roundName: string;
  interviewType: InterviewRoundType;
  interviewDate: string;
  interviewTime: string;
  timeZone: string;
  durationMinutes: number;
  interviewerName: string;
  interviewerEmail: string;
  meetingLink: string;
  location: string;
  instructions: string;
  recruiterNotes: string;
  clientRemarks: string;
  attachmentName?: string;
  asDraft: boolean;
}

export function ScheduleInterviewModal({
  open,
  onClose,
  roundConfigs,
  existingInterviews,
  prefill,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  roundConfigs: InterviewRoundConfig[];
  existingInterviews: InterviewRecordExt[];
  prefill?: InterviewRecordExt | null;
  onSave: (payload: ScheduleInterviewPayload) => void;
}) {
  const defaultRound = roundConfigs.find((r) => r.status === 'Active') || roundConfigs[0];
  const todayStr = new Date().toISOString().slice(0, 10);

  const [candidateName, setCandidateName] = useState(prefill?.candidateName || '');
  const [candidateId, setCandidateId] = useState(prefill?.candidateId || `CND-${Math.floor(250 + Math.random() * 600)}`);
  const [candidateEmail, setCandidateEmail] = useState(prefill?.candidateEmail || '');
  const [candidatePhone, setCandidatePhone] = useState(prefill?.candidatePhone || '');
  const [resumeFile, setResumeFile] = useState(prefill?.resumeFile || '');
  const [recruiter, setRecruiter] = useState(prefill?.recruiter || 'Recruiter A');

  const [jobId, setJobId] = useState(prefill?.jobId || 'CBJ-010');
  const [jobTitle, setJobTitle] = useState(prefill?.jobTitle || '');
  const [clientName, setClientName] = useState(prefill?.clientName || '');
  const [skillsText, setSkillsText] = useState(prefill?.requiredSkills.join(', ') || '');
  const [experienceYears, setExperienceYears] = useState(prefill?.experienceYears || '4 years');

  const [roundNumber, setRoundNumber] = useState(prefill?.roundNumber || defaultRound?.roundNumber || 1);
  const [interviewType, setInterviewType] = useState<InterviewRoundType>(
    prefill?.interviewType || defaultRound?.interviewType || 'Video Interview'
  );
  const [interviewDate, setInterviewDate] = useState(prefill?.interviewDate || todayStr);
  const [interviewTime, setInterviewTime] = useState(prefill?.interviewTime || '11:00');
  const [timeZone, setTimeZone] = useState(prefill?.timeZone || 'America/Los_Angeles');
  const [durationMinutes, setDurationMinutes] = useState(
    prefill?.durationMinutes || defaultRound?.durationMinutes || 45
  );
  const [interviewerName, setInterviewerName] = useState(
    prefill?.interviewerName || defaultRound?.assignedInterviewer || ''
  );
  const [interviewerEmail, setInterviewerEmail] = useState(
    prefill?.interviewerEmail || defaultRound?.interviewerEmail || ''
  );
  const [meetingLink, setMeetingLink] = useState(prefill?.meetingLink || '');
  const [location, setLocation] = useState(prefill?.location || 'Zoom Video');

  const [instructions, setInstructions] = useState(prefill?.instructions || '');
  const [recruiterNotes, setRecruiterNotes] = useState(prefill?.recruiterNotes || '');
  const [clientRemarks, setClientRemarks] = useState(prefill?.clientRemarks || '');
  const [attachmentName, setAttachmentName] = useState(prefill?.attachmentName || '');
  const [error, setError] = useState('');

  const handleRoundChange = (num: number) => {
    setRoundNumber(num);
    const cfg = roundConfigs.find((r) => r.roundNumber === num);
    if (cfg) {
      setInterviewType(cfg.interviewType);
      setDurationMinutes(cfg.durationMinutes);
      if (!prefill?.interviewerName) setInterviewerName(cfg.assignedInterviewer);
      if (!prefill?.interviewerEmail) setInterviewerEmail(cfg.interviewerEmail);
    }
  };

  const conflicts = useMemo(() => {
    if (!interviewDate || !interviewTime || !interviewerName.trim()) return [];
    return existingInterviews.filter(
      (i) =>
        i.id !== prefill?.id &&
        i.status !== 'Cancelled' &&
        i.status !== 'Rejected' &&
        i.interviewDate === interviewDate &&
        i.interviewTime === interviewTime &&
        i.interviewerName.toLowerCase() === interviewerName.trim().toLowerCase()
    );
  }, [existingInterviews, interviewDate, interviewTime, interviewerName, prefill?.id]);

  const submit = (asDraft: boolean) => {
    if (!candidateName.trim() || !jobTitle.trim() || !clientName.trim()) {
      setError('Candidate name, job title, and client name are required.');
      return;
    }
    if (!asDraft && (!interviewDate || !interviewTime || !interviewerName.trim())) {
      setError('Date, time, and interviewer name are required to schedule.');
      return;
    }
    const cfg = roundConfigs.find((r) => r.roundNumber === roundNumber);
    onSave({
      existingId: prefill?.id,
      candidateId: candidateId.trim() || 'CND-NEW',
      candidateName: candidateName.trim(),
      candidateEmail: candidateEmail.trim() || 'candidate@example.com',
      candidatePhone: candidatePhone.trim() || 'Not provided',
      resumeFile: resumeFile.trim() || 'Resume.pdf',
      recruiter: recruiter.trim() || 'Recruiter A',
      jobId: jobId.trim() || 'CBJ-010',
      jobTitle: jobTitle.trim(),
      clientName: clientName.trim(),
      requiredSkills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      experienceYears: experienceYears.trim() || 'Not specified',
      roundNumber,
      roundName: cfg ? cfg.roundName : `Round ${roundNumber}`,
      interviewType,
      interviewDate,
      interviewTime,
      timeZone,
      durationMinutes: Number(durationMinutes) || 30,
      interviewerName: interviewerName.trim(),
      interviewerEmail: interviewerEmail.trim(),
      meetingLink: meetingLink.trim(),
      location: location.trim(),
      instructions: instructions.trim(),
      recruiterNotes: recruiterNotes.trim(),
      clientRemarks: clientRemarks.trim(),
      attachmentName: attachmentName || undefined,
      asDraft,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={prefill ? `Confirm / Schedule ${prefill.interviewCode}` : 'Schedule New Interview'}
      subtitle="Complete candidate, job, interview slot, and briefing details."
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        {error && (
          <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {conflicts.length > 0 && (
          <div className="px-3 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <span className="font-semibold">Schedule conflict detected:</span>{' '}
              {interviewerName} is already booked on {interviewDate} at {interviewTime} for{' '}
              {conflicts.map((c) => `${c.interviewCode} (${c.candidateName})`).join(', ')}.
            </div>
          </div>
        )}

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section A · Candidate Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Candidate Name *</label>
              <input value={candidateName} onChange={(e) => setCandidateName(e.target.value)} className={inputCls} placeholder="Full name" />
            </div>
            <div>
              <label className={labelCls}>Candidate ID</label>
              <input value={candidateId} onChange={(e) => setCandidateId(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Current Recruiter</label>
              <input value={recruiter} onChange={(e) => setRecruiter(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" value={candidateEmail} onChange={(e) => setCandidateEmail(e.target.value)} className={inputCls} placeholder="name@example.com" />
            </div>
            <div>
              <label className={labelCls}>Mobile Number</label>
              <input value={candidatePhone} onChange={(e) => setCandidatePhone(e.target.value)} className={inputCls} placeholder="+1 (555) 000-0000" />
            </div>
            <div>
              <label className={labelCls}>Resume File</label>
              <input value={resumeFile} onChange={(e) => setResumeFile(e.target.value)} className={inputCls} placeholder="Candidate_Resume.pdf" />
            </div>
          </div>
        </section>

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section B · Job Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Job ID</label>
              <input value={jobId} onChange={(e) => setJobId(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Job Title *</label>
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={inputCls} placeholder="Java Developer" />
            </div>
            <div>
              <label className={labelCls}>Client Name *</label>
              <input value={clientName} onChange={(e) => setClientName(e.target.value)} className={inputCls} placeholder="ABC Tech" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Required Skills (comma-separated)</label>
              <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className={inputCls} placeholder="Java, Spring Boot, AWS" />
            </div>
            <div>
              <label className={labelCls}>Experience</label>
              <input value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} className={inputCls} placeholder="5 years" />
            </div>
          </div>
        </section>

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section C · Interview Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Interview Round</label>
              <select value={roundNumber} onChange={(e) => handleRoundChange(Number(e.target.value))} className={inputCls}>
                {roundConfigs.map((r) => (
                  <option key={r.id} value={r.roundNumber}>
                    {r.roundName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Interview Type</label>
              <select value={interviewType} onChange={(e) => setInterviewType(e.target.value as InterviewRoundType)} className={inputCls}>
                {INTERVIEW_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Duration (Minutes)</label>
              <input type="number" min={15} step={15} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Interview Date *</label>
              <input type="date" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Interview Time *</label>
              <input type="time" value={interviewTime} onChange={(e) => setInterviewTime(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Time Zone</label>
              <select value={timeZone} onChange={(e) => setTimeZone(e.target.value)} className={inputCls}>
                {TIME_ZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Interviewer Name *</label>
              <input value={interviewerName} onChange={(e) => setInterviewerName(e.target.value)} className={inputCls} placeholder="Tech Lead / Manager" />
            </div>
            <div>
              <label className={labelCls}>Interviewer Email</label>
              <input type="email" value={interviewerEmail} onChange={(e) => setInterviewerEmail(e.target.value)} className={inputCls} placeholder="interviewer@company.com" />
            </div>
            <div>
              <label className={labelCls}>Interview Location</label>
              <input value={location} onChange={(e) => setLocation(e.target.value)} className={inputCls} placeholder="Zoom / Office Room" />
            </div>
            <div className="sm:col-span-3">
              <label className={labelCls}>Meeting Link</label>
              <input value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} className={inputCls} placeholder="https://zoom.us/j/..." />
            </div>
          </div>
        </section>

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section D · Additional Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Interview Instructions</label>
              <textarea rows={2} value={instructions} onChange={(e) => setInstructions(e.target.value)} className={inputCls} placeholder="Preparation guidelines, IDE setup, portfolio..." />
            </div>
            <div>
              <label className={labelCls}>Recruiter Notes</label>
              <textarea rows={2} value={recruiterNotes} onChange={(e) => setRecruiterNotes(e.target.value)} className={inputCls} placeholder="Internal context for interviewer..." />
            </div>
            <div>
              <label className={labelCls}>Client Remarks</label>
              <textarea rows={2} value={clientRemarks} onChange={(e) => setClientRemarks(e.target.value)} className={inputCls} placeholder="Client focus areas..." />
            </div>
            <div>
              <label className={labelCls}>Attachment</label>
              <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-white text-xs text-slate-600 cursor-pointer hover:border-blue-400">
                <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                <span className="truncate">{attachmentName || 'Attach briefing doc / scorecard'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAttachmentName(f.name);
                  }}
                />
              </label>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50">
            Cancel
          </button>
          <button type="button" onClick={() => submit(true)} className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200">
            Save Draft
          </button>
          <button type="button" onClick={() => submit(false)} className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            {prefill?.awaitingScheduling ? 'Confirm & Schedule' : 'Schedule Interview'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function RatingRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 last:border-b-0">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`w-7 h-7 rounded-md text-xs font-semibold border transition-colors ${
              value === n
                ? 'bg-blue-600 text-white border-blue-600'
                : value > n
                ? 'bg-blue-50 text-blue-700 border-blue-200'
                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {n}
          </button>
        ))}
        <span className="text-[11px] font-medium text-slate-500 w-24 text-right">
          {RATING_LABELS[value] || '—'}
        </span>
      </div>
    </div>
  );
}

export function InterviewFeedbackModal({
  interview,
  onClose,
  onSubmit,
}: {
  interview: InterviewRecordExt | null;
  onClose: () => void;
  onSubmit: (interviewId: string, feedback: Omit<InterviewFeedbackRecord, 'id' | 'submittedAt'>) => void;
}) {
  const existing = interview?.feedback;
  const [technicalKnowledge, setTechnicalKnowledge] = useState(existing?.technicalKnowledge || 4);
  const [communicationSkills, setCommunicationSkills] = useState(existing?.communicationSkills || 4);
  const [problemSolving, setProblemSolving] = useState(existing?.problemSolving || 4);
  const [relevantExperience, setRelevantExperience] = useState(existing?.relevantExperience || 4);
  const [confidenceLevel, setConfidenceLevel] = useState(existing?.confidenceLevel || 4);
  const [overallRating, setOverallRating] = useState(existing?.overallRating || 4);
  const [strengths, setStrengths] = useState(existing?.strengths || '');
  const [weaknesses, setWeaknesses] = useState(existing?.weaknesses || '');
  const [comments, setComments] = useState(existing?.comments || '');
  const [decision, setDecision] = useState<FeedbackDecision>(existing?.decision || 'Selected');

  if (!interview) return null;

  const avg = (
    (technicalKnowledge +
      communicationSkills +
      problemSolving +
      relevantExperience +
      confidenceLevel) /
    5
  ).toFixed(1);

  const handleAction = (state: InterviewFeedbackRecord['state']) => {
    onSubmit(interview.id, {
      submittedBy: interview.interviewerName || 'Admin',
      technicalKnowledge,
      communicationSkills,
      problemSolving,
      relevantExperience,
      confidenceLevel,
      overallRating,
      strengths: strengths.trim(),
      weaknesses: weaknesses.trim(),
      comments: comments.trim(),
      decision,
      state,
    });
    onClose();
  };

  return (
    <Modal
      open={Boolean(interview)}
      onClose={onClose}
      title={`Interviewer Feedback · ${interview.interviewCode}`}
      subtitle={`${interview.candidateName} · ${interview.roundName} (${interview.jobTitle} at ${interview.clientName})`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-slate-800">Evaluation Criteria (1–5 Scale)</h3>
            <span className="text-xs font-semibold text-blue-700 tabular-nums">
              Avg: {avg} / 5
            </span>
          </div>
          <RatingRow label="Technical Knowledge" value={technicalKnowledge} onChange={setTechnicalKnowledge} />
          <RatingRow label="Communication Skills" value={communicationSkills} onChange={setCommunicationSkills} />
          <RatingRow label="Problem-Solving" value={problemSolving} onChange={setProblemSolving} />
          <RatingRow label="Relevant Experience" value={relevantExperience} onChange={setRelevantExperience} />
          <RatingRow label="Confidence Level" value={confidenceLevel} onChange={setConfidenceLevel} />
          <RatingRow label="Overall Rating" value={overallRating} onChange={setOverallRating} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Strengths</label>
            <textarea rows={2} value={strengths} onChange={(e) => setStrengths(e.target.value)} className={inputCls} placeholder="Key strengths observed..." />
          </div>
          <div>
            <label className={labelCls}>Weaknesses / Gaps</label>
            <textarea rows={2} value={weaknesses} onChange={(e) => setWeaknesses(e.target.value)} className={inputCls} placeholder="Areas needing improvement..." />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Interviewer Comments</label>
            <textarea rows={2} value={comments} onChange={(e) => setComments(e.target.value)} className={inputCls} placeholder="Summary recommendation for recruiter & hiring team..." />
          </div>
        </div>

        <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3.5 space-y-2">
          <label className="block text-xs font-bold text-slate-800">Final Decision</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['Selected', 'Rejected', 'Hold', 'Need Another Round'] as FeedbackDecision[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDecision(d)}
                className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                  decision === d
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-600">
            {decision === 'Selected' || decision === 'Need Another Round'
              ? 'Submitting will automatically create the next configured interview round awaiting slot confirmation (unless this is the final round).'
              : decision === 'Rejected'
              ? 'Submitting will close the interview workflow for this candidate.'
              : 'Submitting will place the interview On Hold for recruiter / manager review.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50">
            Cancel
          </button>
          <button type="button" onClick={() => handleAction('Draft')} className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200">
            Save Feedback
          </button>
          <button type="button" onClick={() => handleAction('Review Requested')} className="px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100">
            Request Review
          </button>
          <button type="button" onClick={() => handleAction('Submitted')} className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            Submit Feedback
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function RescheduleInterviewModal({
  interview,
  existingInterviews,
  onClose,
  onConfirm,
}: {
  interview: InterviewRecordExt | null;
  existingInterviews: InterviewRecordExt[];
  onClose: () => void;
  onConfirm: (
    interviewId: string,
    payload: {
      newDate: string;
      newTime: string;
      reason: string;
      updatedInterviewer: string;
      updatedMeetingLink: string;
    }
  ) => void;
}) {
  const [newDate, setNewDate] = useState(interview?.interviewDate || new Date().toISOString().slice(0, 10));
  const [newTime, setNewTime] = useState(interview?.interviewTime || '11:00');
  const [reason, setReason] = useState('');
  const [updatedInterviewer, setUpdatedInterviewer] = useState(interview?.interviewerName || '');
  const [updatedMeetingLink, setUpdatedMeetingLink] = useState(interview?.meetingLink || '');

  const conflicts = useMemo(() => {
    if (!interview || !newDate || !newTime || !updatedInterviewer.trim()) return [];
    return existingInterviews.filter(
      (i) =>
        i.id !== interview.id &&
        i.status !== 'Cancelled' &&
        i.interviewDate === newDate &&
        i.interviewTime === newTime &&
        i.interviewerName.toLowerCase() === updatedInterviewer.trim().toLowerCase()
    );
  }, [existingInterviews, interview, newDate, newTime, updatedInterviewer]);

  if (!interview) return null;

  return (
    <Modal
      open={Boolean(interview)}
      onClose={onClose}
      title={`Reschedule Interview · ${interview.interviewCode}`}
      subtitle={`Previous slot: ${interview.interviewDate} at ${interview.interviewTime} (${interview.timeZone})`}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
          <span>
            <strong className="text-slate-900">{interview.candidateName}</strong> · {interview.roundName}
          </span>
          <span className="tabular-nums text-slate-500">
            Was: {interview.interviewDate} {interview.interviewTime}
          </span>
        </div>

        {conflicts.length > 0 && (
          <div className="px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Conflict: {updatedInterviewer} already has {conflicts[0].interviewCode} at this time.
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>New Date *</label>
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>New Time *</label>
            <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className={inputCls} />
          </div>
        </div>
        <div>
          <label className={labelCls}>Updated Interviewer</label>
          <input value={updatedInterviewer} onChange={(e) => setUpdatedInterviewer(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Updated Meeting Link</label>
          <input value={updatedMeetingLink} onChange={(e) => setUpdatedMeetingLink(e.target.value)} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Reason for Rescheduling *</label>
          <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} placeholder="e.g., Client leadership conflict, candidate travel..." />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50">
            Cancel
          </button>
          <button
            type="button"
            disabled={!newDate || !newTime || !reason.trim()}
            onClick={() => {
              onConfirm(interview.id, {
                newDate,
                newTime,
                reason: reason.trim(),
                updatedInterviewer: updatedInterviewer.trim() || interview.interviewerName,
                updatedMeetingLink: updatedMeetingLink.trim(),
              });
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            Confirm Reschedule
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function CancelInterviewModal({
  interview,
  onClose,
  onConfirm,
}: {
  interview: InterviewRecordExt | null;
  onClose: () => void;
  onConfirm: (interviewId: string, reason: CancellationReason, remarks: string) => void;
}) {
  const [reason, setReason] = useState<CancellationReason>('Candidate Unavailable');
  const [remarks, setRemarks] = useState('');

  if (!interview) return null;

  return (
    <Modal
      open={Boolean(interview)}
      onClose={onClose}
      title={`Cancel Interview · ${interview.interviewCode}`}
      subtitle={`${interview.candidateName} · ${interview.jobTitle} (${interview.clientName})`}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div className="px-3 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
          <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span>
            The interview record will be permanently retained for audit and reporting purposes.
          </span>
        </div>
        <div>
          <label className={labelCls}>Cancellation Reason</label>
          <select value={reason} onChange={(e) => setReason(e.target.value as CancellationReason)} className={inputCls}>
            {CANCELLATION_REASONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelCls}>Remarks</label>
          <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputCls} placeholder="Additional details for audit log..." />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50">
            Keep Interview
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(interview.id, reason, remarks.trim());
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700"
          >
            Cancel Interview
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ViewInterviewDetailsModal({
  interview,
  onClose,
  onReschedule,
  onCancel,
  onFeedback,
  onMoveNextRound,
  onConfirmSchedule,
}: {
  interview: InterviewRecordExt | null;
  onClose: () => void;
  onReschedule: (i: InterviewRecordExt) => void;
  onCancel: (i: InterviewRecordExt) => void;
  onFeedback: (i: InterviewRecordExt) => void;
  onMoveNextRound: (i: InterviewRecordExt) => void;
  onConfirmSchedule: (i: InterviewRecordExt) => void;
}) {
  if (!interview) return null;

  return (
    <Modal
      open={Boolean(interview)}
      onClose={onClose}
      title={`${interview.interviewCode} · ${interview.candidateName}`}
      subtitle={`${interview.roundName} · ${interview.jobTitle} at ${interview.clientName}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            <InterviewBadge label={interview.status} />
            <span className="text-xs text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md font-medium">
              Candidate Stage: {interview.candidateStageNote}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums">
            Updated {interview.updatedAt}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" /> Candidate &amp; Job
            </div>
            <div className="grid grid-cols-2 gap-y-1.5 text-slate-600">
              <span>Candidate ID</span><span className="font-semibold text-slate-900">{interview.candidateId}</span>
              <span>Email</span><span className="truncate text-slate-900">{interview.candidateEmail}</span>
              <span>Phone</span><span className="text-slate-900">{interview.candidatePhone}</span>
              <span>Resume</span><span className="text-blue-700 font-medium truncate">{interview.resumeFile}</span>
              <span>Job ID</span><span className="font-semibold text-slate-900">{interview.jobId}</span>
              <span>Experience</span><span className="text-slate-900">{interview.experienceYears}</span>
              <span>Recruiter</span><span className="text-slate-900">{interview.recruiter}</span>
            </div>
            {interview.requiredSkills.length > 0 && (
              <div className="pt-1 flex flex-wrap gap-1">
                {interview.requiredSkills.map((sk) => (
                  <span key={sk} className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-700">
                    {sk}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Video className="w-3.5 h-3.5 text-blue-600" /> Schedule &amp; Interviewer
            </div>
            <div className="grid grid-cols-2 gap-y-1.5 text-slate-600">
              <span>Interview Type</span><span className="font-semibold text-slate-900">{interview.interviewType}</span>
              <span>Date</span>
              <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                <Calendar className="w-3 h-3 text-slate-400" /> {interview.interviewDate || 'Pending'}
              </span>
              <span>Time / Duration</span>
              <span className="inline-flex items-center gap-1 text-slate-900 tabular-nums">
                <Clock className="w-3 h-3 text-slate-400" /> {interview.interviewTime} ({interview.durationMinutes}m)
              </span>
              <span>Time Zone</span><span className="text-slate-900">{interview.timeZone}</span>
              <span>Interviewer</span><span className="font-semibold text-slate-900">{interview.interviewerName}</span>
              <span>Location</span>
              <span className="inline-flex items-center gap-1 text-slate-900">
                <MapPin className="w-3 h-3 text-slate-400" /> {interview.location || 'Virtual'}
              </span>
            </div>
            {interview.meetingLink && (
              <div className="pt-1 flex items-center gap-1.5 text-[11px] text-blue-700 truncate">
                <ExternalLink className="w-3 h-3 shrink-0" />
                <span className="truncate">{interview.meetingLink}</span>
              </div>
            )}
          </div>
        </div>

        {(interview.instructions || interview.recruiterNotes || interview.clientRemarks || interview.previousRoundResult) && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {interview.previousRoundResult && (
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Previous Round Result</div>
                <div className="text-emerald-700 font-semibold mt-0.5">{interview.previousRoundResult}</div>
              </div>
            )}
            {interview.instructions && (
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Instructions</div>
                <div className="text-slate-700 mt-0.5">{interview.instructions}</div>
              </div>
            )}
            {interview.recruiterNotes && (
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Recruiter Notes</div>
                <div className="text-slate-700 mt-0.5">{interview.recruiterNotes}</div>
              </div>
            )}
            {interview.clientRemarks && (
              <div>
                <div className="text-[11px] font-semibold text-slate-500">Client Remarks</div>
                <div className="text-slate-700 mt-0.5">{interview.clientRemarks}</div>
              </div>
            )}
          </div>
        )}

        {interview.feedback && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-500" /> Feedback Scorecard ({interview.feedback.state})
              </div>
              <InterviewBadge label={interview.feedback.decision} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 tabular-nums">
              {[
                ['Technical', interview.feedback.technicalKnowledge],
                ['Communication', interview.feedback.communicationSkills],
                ['Problem-Solving', interview.feedback.problemSolving],
                ['Experience', interview.feedback.relevantExperience],
                ['Confidence', interview.feedback.confidenceLevel],
                ['Overall', interview.feedback.overallRating],
              ].map(([k, v]) => (
                <div key={String(k)} className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="text-slate-600">{k}</span>
                  <span className="font-bold text-slate-900">{v}/5</span>
                </div>
              ))}
            </div>
            {interview.feedback.strengths && <p className="text-slate-700"><strong>Strengths:</strong> {interview.feedback.strengths}</p>}
            {interview.feedback.weaknesses && <p className="text-slate-700"><strong>Weaknesses:</strong> {interview.feedback.weaknesses}</p>}
            {interview.feedback.comments && <p className="text-slate-700"><strong>Comments:</strong> {interview.feedback.comments}</p>}
          </div>
        )}

        {interview.cancellation && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-xs text-rose-800 space-y-1">
            <div className="font-bold">Cancelled · {interview.cancellation.reason}</div>
            <div>By {interview.cancellation.cancelledBy} at {interview.cancellation.cancelledAt}</div>
            {interview.cancellation.remarks && <div>Remarks: {interview.cancellation.remarks}</div>}
          </div>
        )}

        {interview.rescheduleHistory.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-slate-500" /> Reschedule History ({interview.rescheduleHistory.length})
            </div>
            {interview.rescheduleHistory.map((h) => (
              <div key={h.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex flex-col gap-0.5">
                <div className="font-semibold text-slate-800 tabular-nums">
                  {h.previousDate} {h.previousTime} → {h.newDate} {h.newTime}
                </div>
                <div className="text-slate-600">{h.reason} · Updated interviewer: {h.updatedInterviewer}</div>
                <div className="text-[11px] text-slate-400">By {h.changedBy} on {h.changedAt}</div>
              </div>
            ))}
          </div>
        )}

        {interview.attachmentName && (
          <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>Attachment: {interview.attachmentName}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200">
          {interview.awaitingScheduling && (
            <button type="button" onClick={() => { onClose(); onConfirmSchedule(interview); }} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              <Calendar className="w-3.5 h-3.5" /> Confirm Slot
            </button>
          )}
          <button type="button" onClick={() => { onClose(); onReschedule(interview); }} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50">
            <RefreshCw className="w-3.5 h-3.5" /> Reschedule
          </button>
          <button type="button" onClick={() => { onClose(); onFeedback(interview); }} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50">
            <Star className="w-3.5 h-3.5" /> Update Feedback
          </button>
          {interview.status !== 'Cancelled' && interview.status !== 'Rejected' && (
            <button type="button" onClick={() => { onClose(); onMoveNextRound(interview); }} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
              <ArrowRight className="w-3.5 h-3.5" /> Move to Next Round
            </button>
          )}
          {interview.status !== 'Cancelled' && (
            <button type="button" onClick={() => { onClose(); onCancel(interview); }} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-100">
              <XCircle className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
