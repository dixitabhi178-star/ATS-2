import {
  CandidateConfirmationStatus,
  ClientConfirmationStatus,
  InterviewStatus,
} from '../types/ats';

export interface InterviewStatusMeta {
  value: InterviewStatus;
  description: string;
  badgeClass: string;
}

export const INTERVIEW_STATUSES: InterviewStatusMeta[] = [
  {
    value: 'Scheduled',
    description: 'Interview scheduled',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    value: 'Awaiting Client Confirmation',
    description: 'Client confirmation pending',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    value: 'Awaiting Candidate Confirmation',
    description: 'Candidate confirmation pending',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    value: 'Confirmed',
    description: 'Interview confirmed',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    value: 'Reschedule Requested',
    description: 'Rescheduling requested',
    badgeClass: 'bg-yellow-50 text-yellow-800 border-yellow-200',
  },
  {
    value: 'Rescheduled',
    description: 'New schedule confirmed',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    value: 'In Progress',
    description: 'Interview ongoing',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    value: 'Completed',
    description: 'Interview completed',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    value: 'Feedback Pending',
    description: 'Client feedback awaited',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    value: 'Selected',
    description: 'Candidate selected',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    value: 'Rejected',
    description: 'Candidate rejected',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    value: 'On Hold',
    description: 'Process temporarily paused',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  {
    value: 'Cancelled',
    description: 'Interview cancelled',
    badgeClass: 'bg-rose-100 text-rose-700 border-rose-300',
  },
  {
    value: 'No Show',
    description: 'Candidate or interviewer absent',
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
  },
];

export function getInterviewStatusMeta(status: InterviewStatus): InterviewStatusMeta {
  return (
    INTERVIEW_STATUSES.find((s) => s.value === status) || {
      value: status,
      description: 'Active interview',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
}

export const CLIENT_CONFIRMATION_OPTIONS: ClientConfirmationStatus[] = [
  'Confirmed',
  'Not Confirmed',
  'Awaiting Confirmation',
  'Reschedule Requested',
];

export const CANDIDATE_CONFIRMATION_OPTIONS: CandidateConfirmationStatus[] = [
  'Confirmed',
  'Not Confirmed',
  'Unavailable',
  'Reschedule Requested',
];

export const INTERVIEW_FEEDBACK_OPTIONS = [
  'Positive',
  'Negative',
  'Selected',
  'Rejected',
  'On Hold',
  'Additional Interview Required',
  'More Information Required',
  'Feedback Pending',
] as const;

export const UPDATE_INTERVIEW_CATEGORIES = [
  'General Status Update',
  'Client Interview Confirmation',
  'Candidate Interview Confirmation',
  'Schedule Update',
  'Client Feedback',
  'Candidate Feedback',
  'No-Show Update',
  'Additional Interview Request',
  'Communication Note',
] as const;

export const CANDIDATE_INTEREST_LEVELS = [
  'Very Interested',
  'Interested',
  'Neutral / Evaluating',
  'Low Interest',
  'Withdrawing',
] as const;

export const NO_SHOW_PARTIES = ['Candidate', 'Client Interviewer', 'Both'] as const;

export const INTERVIEW_REJECTION_REASONS = [
  'Technical Skills Gap',
  'Insufficient Experience',
  'Communication Skills',
  'Culture Fit',
  'Compensation Mismatch',
  'Availability / Notice Period',
  'Position Filled / On Hold',
  'Client Chose Another Candidate',
  'Candidate Withdrew',
  'Other',
] as const;

export type InterviewActionTab = 'next-round' | 'selected' | 'rejected';

export const INTERVIEW_ACTION_MENU: {id: InterviewActionTab; label: string; description: string}[] = [
  {
    id: 'next-round',
    label: 'Next Round',
    description: 'Request the candidate for the next interview round',
  },
  {
    id: 'selected',
    label: 'Selected',
    description: 'Mark selected based on client feedback',
  },
  {
    id: 'rejected',
    label: 'Rejected',
    description: 'Mark rejected based on client feedback',
  },
];

export function canConfirmInterviewSchedule(roleId?: string): boolean {
  if (!roleId) return false;
  return roleId !== 'sales';
}

export function canRecordFinalInterviewDecision(roleId?: string): boolean {
  if (!roleId) return false;
  return roleId !== 'sales';
}

export function getInterviewScopeLabel(roleId?: string): string {
  if (roleId === 'sales-manager') return 'All Authorized Interviews';
  if (roleId === 'sales-team-lead') return 'Team Interviews';
  if (roleId === 'sales') return 'Assigned Interviews';
  return 'All Interviews';
}
