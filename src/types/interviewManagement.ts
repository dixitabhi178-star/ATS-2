export type InterviewRoundType =
  | 'Phone Interview'
  | 'Video Interview'
  | 'Technical Interview'
  | 'HR Interview'
  | 'Client Interview'
  | 'Final Interview'
  | 'Initial Screening'
  | 'Manager Interview';

export type ManagedInterviewStatus =
  | 'Scheduled'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Feedback Pending'
  | 'Selected'
  | 'Rejected'
  | 'On Hold'
  | 'Rescheduled'
  | 'Cancelled'
  | 'No Show';

export type FeedbackDecision =
  | 'Selected'
  | 'Rejected'
  | 'Hold'
  | 'Need Another Round';

export type CancellationReason =
  | 'Client Cancelled'
  | 'Candidate Unavailable'
  | 'Interviewer Unavailable'
  | 'Job Closed'
  | 'Duplicate Interview'
  | 'Other';

export type InterviewTabId =
  | 'overview'
  | 'candidates'
  | 'rounds'
  | 'next-round'
  | 'calendar'
  | 'reports'
  | 'reminders'
  | 'activity'
  | 'schema-api';

export interface InterviewRoundConfig {
  id: string;
  roundNumber: number;
  roundName: string;
  interviewType: InterviewRoundType;
  assignedInterviewer: string;
  interviewerEmail: string;
  durationMinutes: number;
  feedbackRequired: boolean;
  approvalRequired: boolean;
  autoNextRound: boolean;
  status: 'Active' | 'Inactive';
}

export interface InterviewFeedbackRecord {
  id: string;
  submittedAt: string;
  submittedBy: string;
  technicalKnowledge: number;
  communicationSkills: number;
  problemSolving: number;
  relevantExperience: number;
  confidenceLevel: number;
  overallRating: number;
  strengths: string;
  weaknesses: string;
  comments: string;
  decision: FeedbackDecision;
  state: 'Draft' | 'Submitted' | 'Review Requested';
}

export interface InterviewRescheduleEntry {
  id: string;
  previousDate: string;
  previousTime: string;
  newDate: string;
  newTime: string;
  reason: string;
  updatedInterviewer: string;
  changedBy: string;
  changedAt: string;
}

export interface InterviewRecordExt {
  id: string;
  interviewCode: string; // INT-001
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  resumeFile: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  requiredSkills: string[];
  experienceYears: string;
  recruiter: string;
  roundNumber: number;
  roundName: string;
  interviewType: InterviewRoundType;
  interviewDate: string; // YYYY-MM-DD (empty if awaiting scheduling)
  interviewTime: string; // HH:mm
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
  status: ManagedInterviewStatus;
  candidateStageNote: string; // Maintained separately from interview status
  awaitingScheduling?: boolean;
  previousRoundResult?: string;
  feedback?: InterviewFeedbackRecord;
  rescheduleHistory: InterviewRescheduleEntry[];
  cancellation?: {
    reason: CancellationReason;
    cancelledBy: string;
    cancelledAt: string;
    remarks: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface InterviewReminderRule {
  id: string;
  label: string;
  offsetMinutes: number;
  enabled: boolean;
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
  inApp: boolean;
}

export interface InterviewNotificationLog {
  id: string;
  event: string;
  recipient: string;
  interviewCode: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface InterviewActivityLog {
  id: string;
  interviewCode: string;
  action: string;
  by: string;
  details: string;
  timestamp: string;
}

export interface InterviewManagementState {
  interviews: InterviewRecordExt[];
  roundConfigs: InterviewRoundConfig[];
  reminders: InterviewReminderRule[];
  notifications: InterviewNotificationLog[];
  activityLogs: InterviewActivityLog[];
}
