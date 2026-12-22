import {FinalDecisionOption, SubmissionStatus} from '../types/ats';

export interface StatusMeta {
  value: SubmissionStatus;
  description: string;
  badgeClass: string;
}

export const COMMON_SUBMISSION_STATUSES: StatusMeta[] = [
  {
    value: 'Pending Approval',
    description: 'Waiting for submission approval',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    value: 'Pending Sales Review',
    description: 'Awaiting Sales review before client submission',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    value: 'Submitted to Sales',
    description: 'Forwarded to Sales Dashboard for review & client submission',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    value: 'Submitted to Client',
    description: 'Candidate submitted to client',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    value: 'Submitted to End Client',
    description: 'Candidate submitted to end client',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  {
    value: 'Under Client Review',
    description: 'Client reviewing profile',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    value: 'Information Requested',
    description: 'Additional information required',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  {
    value: 'Information Provided',
    description: 'Requested information received',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  {
    value: 'Client Shortlisted',
    description: 'Client shortlisted candidate',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    value: 'Interview Scheduled',
    description: 'Interview scheduled',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    value: 'Interview Completed',
    description: 'Interview completed',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    value: 'Feedback Pending',
    description: 'Waiting for client feedback',
    badgeClass: 'bg-yellow-50 text-yellow-800 border-yellow-200',
  },
  {
    value: 'Selected',
    description: 'Client selected candidate',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  {
    value: 'Rejected',
    description: 'Candidate rejected',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    value: 'On Hold',
    description: 'Client temporarily paused process',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  {
    value: 'Offer in Progress',
    description: 'Offer preparation started',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    value: 'Offered',
    description: 'Offer released',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-300',
  },
  {
    value: 'Offer Accepted',
    description: 'Candidate accepted offer',
    badgeClass: 'bg-green-100 text-green-800 border-green-300',
  },
  {
    value: 'Joining Pending',
    description: 'Waiting for candidate joining',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    value: 'Placed',
    description: 'Joining verified',
    badgeClass: 'bg-emerald-600 text-white border-emerald-600',
  },
];

export function normalizeSubmissionStatus(status: SubmissionStatus): SubmissionStatus {
  if (status === 'Pending TL Approval') return 'Pending Approval';
  if (status === 'Client Review') return 'Under Client Review';
  if (status === 'Shortlisted') return 'Client Shortlisted';
  if (status === 'Interview Requested') return 'Interview Scheduled';
  return status;
}

export function isAwaitingSalesApproval(status: SubmissionStatus): boolean {
  const normalized = normalizeSubmissionStatus(status);
  return (
    normalized === 'Pending Approval' ||
    normalized === 'Pending Sales Review' ||
    normalized === 'Submitted to Sales'
  );
}

export function getRecruiterSubmissionStatusLabel(status: SubmissionStatus): string {
  const normalized = normalizeSubmissionStatus(status);
  if (normalized === 'Pending Approval' || normalized === 'Pending Sales Review') {
    return 'Submitted';
  }
  if (normalized === 'Submitted to Sales') {
    return 'Submitted to Sales';
  }
  if (normalized === 'Submitted to Client') {
    return 'Submitted to Client';
  }
  if (normalized === 'Submitted to End Client') {
    return 'Submitted to End Client';
  }
  return normalized;
}

export function getSalesSubmissionStatusLabel(status: SubmissionStatus): string {
  const normalized = normalizeSubmissionStatus(status);
  if (normalized === 'Pending Approval' || normalized === 'Pending Sales Review') {
    return 'Pending Sales Review';
  }
  if (normalized === 'Submitted to Sales') {
    return 'Submitted to Sales';
  }
  if (normalized === 'Submitted to Client') {
    return 'Submitted to Client';
  }
  if (normalized === 'Submitted to End Client') {
    return 'Submitted to End Client';
  }
  return normalized;
}

export function getSubmissionStatusMeta(status: SubmissionStatus): StatusMeta {
  const normalized = normalizeSubmissionStatus(status);
  return (
    COMMON_SUBMISSION_STATUSES.find((s) => s.value === normalized) || {
      value: normalized,
      description: 'Active submission',
      badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    }
  );
}

export const INTERVIEW_ROUNDS = [
  'Initial HR Screening',
  'Technical Round 1',
  'Technical Round 2',
  'Managerial Round',
  'Client Interview',
  'Final HR Round',
] as const;

export const INTERVIEW_MODES = ['Online', 'Telephone', 'Face-to-face'] as const;

export const TIMEZONE_OPTIONS = [
  'EST (ET)',
  'CST (CT)',
  'MST (MT)',
  'PST (PT)',
  'IST (Asia/Kolkata)',
  'UTC',
] as const;

export const FEEDBACK_STAGES = [
  'Profile Screening',
  'Under Client Review',
  'Initial Screening',
  'Technical Round 1',
  'Technical Round 2',
  'Client Interview',
  'Final Round',
] as const;

export const FEEDBACK_OPTIONS = [
  'Positive',
  'Negative',
  'On Hold',
  'More Information Required',
  'Additional Interview Required',
  'Selected',
  'Rejected',
] as const;

export const FEEDBACK_SOURCES = [
  'Email',
  'Phone call',
  'Meeting',
  'Online communication',
] as const;

export const FINAL_DECISION_OPTIONS: {
  value: FinalDecisionOption;
  nextAction: string;
}[] = [
  {value: 'Selected', nextAction: 'Offer Management'},
  {value: 'Rejected', nextAction: 'Rejected Candidates'},
  {value: 'On Hold', nextAction: 'Follow-ups'},
  {value: 'Additional Interview Required', nextAction: 'Interview Management'},
  {value: 'More Information Required', nextAction: 'Request More Information'},
];

export const INFO_REQUEST_CATEGORIES = [
  'Updated Resume',
  'Technical Skills',
  'Work Experience',
  'Current Salary',
  'Expected Salary',
  'Notice Period',
  'Education Details',
  'Employment Documents',
  'Candidate Availability',
  'Additional Client Requirements',
  'Other',
] as const;

export const REJECTION_REASONS = [
  'Skills Mismatch',
  'Experience Mismatch',
  'Salary Expectation Mismatch',
  'Communication Issue',
  'Client Rejected Profile',
  'Interview Performance',
  'Candidate Not Interested',
  'Candidate Unavailable',
  'Notice Period Mismatch',
  'Position Closed',
  'Duplicate Submission',
  'Other',
] as const;

export function generateSubmissionId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(100000 + Math.random() * 899999);
  return `SUB-${year}-${suffix}`;
}

export function generateInterviewId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(100000 + Math.random() * 899999);
  return `INT-${year}-${suffix}`;
}

export function nowDateTimeLabel(): string {
  const d = new Date();
  return d.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
