import React, {useState} from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  X,
  XCircle,
} from 'lucide-react';
import {CrmActivityItem, InterviewRecord} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {
  getInterviewStatusMeta,
  INTERVIEW_ACTION_MENU,
  INTERVIEW_REJECTION_REASONS,
  InterviewActionTab,
} from '../../utils/interviewWorkflow';
import {INTERVIEW_ROUNDS, nowDateTimeLabel} from '../../utils/submissionWorkflow';

interface Props {
  interview: InterviewRecord;
  initialTab?: InterviewActionTab;
  onClose: () => void;
}

export function InterviewUpdateModal({
  interview,
  initialTab = 'next-round',
  onClose,
}: Props) {
  const {currentUser, updateInterview, pushNotification, notify} = useAts();

  const todayIso = new Date().toISOString().slice(0, 10);
  const actorName = currentUser?.name || 'Sales Executive';
  const actorDesignation = currentUser?.role || 'Sales Executive';
  const statusMeta = getInterviewStatusMeta(interview.status);

  const [tab, setTab] = useState<InterviewActionTab>(initialTab);

  // 1. Next Round state
  const [roundName, setRoundName] = useState(
    interview.additionalInterviewRequest?.round || 'L2 Technical'
  );
  const [preferredDate, setPreferredDate] = useState(todayIso);
  const [preferredTime, setPreferredTime] = useState(interview.time || '11:00 AM EST');
  const [nextRoundRemarks, setNextRoundRemarks] = useState('');

  // 2. Selected state
  const [selectionFeedback, setSelectionFeedback] = useState(
    interview.clientFeedbackComments || ''
  );
  const [selectionRemarks, setSelectionRemarks] = useState('');

  // 3. Rejected state
  const [rejectionReason, setRejectionReason] = useState<string>(
    INTERVIEW_REJECTION_REASONS[0]
  );
  const [rejectionRemarks, setRejectionRemarks] = useState('');

  const historyList: CrmActivityItem[] = interview.activityHistory || [
    {
      id: 'ia-init',
      text: `Interview scheduled (${interview.round})`,
      by: interview.recruiterName || 'Recruitment Team',
      designation: 'Recruiter',
      previousStatus: '—',
      currentStatus: interview.status,
      source: 'System',
      verification: 'Verified',
      at: `${interview.date} ${interview.time}`,
    },
  ];

  const makeEntry = (
    text: string,
    opts: {
      category: string;
      previousStatus: string;
      currentStatus: string;
      remarks?: string;
    }
  ): CrmActivityItem => ({
    id: `ia-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    text,
    by: actorName,
    designation: actorDesignation,
    category: opts.category,
    previousStatus: opts.previousStatus,
    currentStatus: opts.currentStatus,
    remarks: opts.remarks,
    source: 'Sales Dashboard',
    verification: 'Pending',
    at: nowDateTimeLabel(),
  });

  const handleNextRoundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roundName.trim()) {
      notify('Enter the next interview round name.', 'warning');
      return;
    }
    if (!preferredDate || !preferredTime.trim()) {
      notify('Enter preferred date and time.', 'warning');
      return;
    }
    const nextRoundName = roundName.trim();
    const preferredSlot = `${preferredDate} at ${preferredTime.trim()}`;
    updateInterview(interview.id, {
      round: nextRoundName,
      date: preferredDate,
      time: preferredTime.trim(),
      selectionStatus: 'Next Round',
      remarks: nextRoundRemarks.trim() || interview.remarks,
      nextInterviewDate: preferredDate,
      pendingVerification: true,
      verificationStatus: 'Pending',
      additionalInterviewRequest: {
        round: nextRoundName,
        reason: nextRoundRemarks.trim() || `Next round requested: ${nextRoundName}`,
        preferredDates: preferredSlot,
        remarks: nextRoundRemarks.trim(),
        requestedBy: actorName,
        requestedAt: nowDateTimeLabel(),
        status: 'Requested',
      },
      activityHistory: [
        makeEntry(
          `Current Round auto-updated: ${interview.round} → ${nextRoundName} (${preferredSlot})`,
          {
            category: 'Next Round',
            previousStatus: interview.status,
            currentStatus: interview.status,
            remarks: nextRoundRemarks.trim() || 'Synced to Sales & Recruiter dashboards',
          }
        ),
        ...historyList,
      ],
    });
    pushNotification(
      `Next Round Updated: ${interview.candidateName} (${nextRoundName})`,
      `Current Round updated from ${interview.round} to ${nextRoundName} by ${actorName}. Schedule: ${preferredSlot}.${nextRoundRemarks.trim() ? ` Remarks: ${nextRoundRemarks.trim()}` : ''}`,
      'interview',
      'interview-management'
    );
    notify(`Current Round updated to "${nextRoundName}" on Sales & Recruiter dashboards`, 'success');
    onClose();
  };

  const handleSelectedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectionFeedback.trim() && !selectionRemarks.trim()) {
      notify('Enter selection remarks or client feedback.', 'warning');
      return;
    }
    const combinedRemarks = [selectionFeedback.trim(), selectionRemarks.trim()]
      .filter(Boolean)
      .join(' | ');
    updateInterview(interview.id, {
      status: 'Selected',
      selectionStatus: 'Selected',
      outcome: 'Passed',
      clientFeedbackResult: 'Selected',
      clientFeedbackComments: selectionFeedback.trim(),
      clientFeedbackDate: todayIso,
      feedback: selectionFeedback.trim() || selectionRemarks.trim(),
      remarks: selectionRemarks.trim() || interview.remarks,
      pendingVerification: true,
      verificationStatus: 'Pending',
      activityHistory: [
        makeEntry(
          'Marked Selected based on client feedback — auto-moved to Offer Management (Pending Recruitment verification)',
          {
            category: 'Selected',
            previousStatus: interview.status,
            currentStatus: 'Selected',
            remarks: combinedRemarks,
          }
        ),
        ...historyList,
      ],
    });
    pushNotification(
      `Verification Required — Selected: ${interview.candidateName}`,
      `${actorName} marked ${interview.candidateName} as Selected (${interview.round} · ${interview.client}) and auto-moved to Offer Management. Please verify.`,
      'interview',
      'interview-management'
    );
    notify('Selected — moved to Offer Management & sent for verification', 'success');
    onClose();
  };

  const handleRejectedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionReason) {
      notify('Select a rejection reason.', 'warning');
      return;
    }
    const combinedRemarks = rejectionRemarks.trim()
      ? `${rejectionReason} — ${rejectionRemarks.trim()}`
      : rejectionReason;
    updateInterview(interview.id, {
      status: 'Rejected',
      selectionStatus: 'Rejected',
      outcome: 'Rejected',
      clientFeedbackResult: 'Rejected',
      clientFeedbackComments: combinedRemarks,
      clientFeedbackDate: todayIso,
      feedback: combinedRemarks,
      remarks: rejectionRemarks.trim() || rejectionReason,
      pendingVerification: true,
      verificationStatus: 'Pending',
      activityHistory: [
        makeEntry(
          `Marked Rejected (${rejectionReason}) — auto-moved to Rejected Candidates (Pending Recruitment verification)`,
          {
            category: 'Rejected',
            previousStatus: interview.status,
            currentStatus: 'Rejected',
            remarks: combinedRemarks,
          }
        ),
        ...historyList,
      ],
    });
    pushNotification(
      `Verification Required — Rejected: ${interview.candidateName}`,
      `${actorName} marked ${interview.candidateName} as Rejected (${rejectionReason}) and auto-moved to Rejected Candidates. Please verify.`,
      'interview',
      'rejected-candidates'
    );
    notify('Rejected — moved to Rejected Candidates & sent for verification', 'success');
    onClose();
  };

  const actionIcon = (id: InterviewActionTab) => {
    if (id === 'next-round') return <CalendarPlus className="w-4 h-4 shrink-0" />;
    if (id === 'selected') return <CheckCircle2 className="w-4 h-4 shrink-0" />;
    return <XCircle className="w-4 h-4 shrink-0" />;
  };

  const activeAccent = (id: InterviewActionTab) => {
    if (id === 'next-round') return 'bg-blue-600 text-white border-blue-600';
    if (id === 'selected') return 'bg-teal-600 text-white border-teal-600';
    return 'bg-rose-600 text-white border-rose-600';
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0F172A] px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
              <span>{interview.interviewCode || interview.id}</span>
              <span>·</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold border ${statusMeta.badgeClass}`}
              >
                {statusMeta.value}
              </span>
            </div>
            <h2 className="text-base font-bold text-white mt-0.5 truncate">
              Update Interview Actions — {interview.candidateName}
            </h2>
            <p className="text-[11px] text-slate-300 truncate">
              {interview.round} · {interview.reqTitle} · {interview.client}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close update interview actions"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Strictly 3 Action Options */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-2">
              Select Action
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {INTERVIEW_ACTION_MENU.map((item) => {
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-colors ${
                      isActive
                        ? activeAccent(item.id)
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 font-bold text-xs">
                      {actionIcon(item.id)}
                      <span>{item.label}</span>
                    </div>
                    <span
                      className={`text-[11px] leading-snug ${
                        isActive ? 'text-white/90' : 'text-slate-500'
                      }`}
                    >
                      {item.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1. NEXT ROUND */}
          {tab === 'next-round' && (
            <form onSubmit={handleNextRoundSubmit} className="space-y-3.5 border-t border-slate-100 pt-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Next Round</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Auto-updates <strong>Current Round</strong> with this Round Name on both Sales and Recruiter dashboards and notifies the Recruitment Team.
                </p>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Round Name</span>
                <input
                  list="next-round-suggestions"
                  required
                  value={roundName}
                  onChange={(e) => setRoundName(e.target.value)}
                  placeholder="e.g., L2 Technical, Managerial Round, Final Panel"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <datalist id="next-round-suggestions">
                  {INTERVIEW_ROUNDS.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Preferred Date</span>
                  <input
                    type="date"
                    required
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">Preferred Time</span>
                  <input
                    type="text"
                    required
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    placeholder="e.g., 2:00 PM EST"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Remarks</span>
                <textarea
                  rows={3}
                  value={nextRoundRemarks}
                  onChange={(e) => setNextRoundRemarks(e.target.value)}
                  placeholder="Add client instructions, focus areas, or scheduling notes..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
                >
                  Notify Recruitment Team
                </button>
              </div>
            </form>
          )}

          {/* 2. SELECTED */}
          {tab === 'selected' && (
            <form onSubmit={handleSelectedSubmit} className="space-y-3.5 border-t border-slate-100 pt-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Selected</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mark the candidate as selected based on client feedback and send for Recruitment Team verification.
                </p>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Client Feedback</span>
                <textarea
                  rows={3}
                  required
                  value={selectionFeedback}
                  onChange={(e) => setSelectionFeedback(e.target.value)}
                  placeholder="Summarize the client feedback confirming selection..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Selection Remarks</span>
                <textarea
                  rows={2}
                  value={selectionRemarks}
                  onChange={(e) => setSelectionRemarks(e.target.value)}
                  placeholder="Add rate notes, tentative start date, or next steps for verification..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                />
              </label>
              <div className="bg-teal-50 border border-teal-200 rounded-xl px-3.5 py-2.5 text-[11px] text-teal-900">
                The candidate will automatically move to <strong>Offer Management</strong> as a Draft offer and be sent to the Recruitment Team for verification.
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white font-semibold hover:bg-teal-700 transition-colors"
                >
                  Send for Verification
                </button>
              </div>
            </form>
          )}

          {/* 3. REJECTED */}
          {tab === 'rejected' && (
            <form onSubmit={handleRejectedSubmit} className="space-y-3.5 border-t border-slate-100 pt-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Rejected</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mark the candidate as rejected based on client feedback and send for Recruitment Team verification.
                </p>
              </div>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Rejection Reason</span>
                <select
                  required
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                >
                  {INTERVIEW_REJECTION_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Remarks</span>
                <textarea
                  rows={3}
                  required
                  value={rejectionRemarks}
                  onChange={(e) => setRejectionRemarks(e.target.value)}
                  placeholder="Enter detailed client feedback and rejection remarks..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
                />
              </label>
              <div className="bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 text-[11px] text-rose-900">
                The candidate will automatically move to <strong>Rejected Candidates</strong> with this rejection reason and be sent to the Recruitment Team for verification.
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white font-semibold hover:bg-rose-700"
                >
                  Send for Verification
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
