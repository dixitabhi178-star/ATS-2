import {
  CalendarEvent,
  Candidate,
  ClientAccount,
  ClientContact,
  DownloadHistoryEntry,
  EmailMessage,
  FollowUpRecord,
  InterviewRecord,
  InvoiceRecord,
  JobRequirement,
  NotificationItem,
  OfferRecord,
  PlacementRecord,
  ProposalAgreement,
  SalesDeal,
  SalesLead,
  SalesMeeting,
  SearchHistoryEntry,
  SubmissionRecord,
  TaskRecord,
  TrainingModule,
} from '../types/ats';

import {SEED_DICE_CANDIDATES} from './diceCandidates';

export const SEED_CANDIDATES: Candidate[] = SEED_DICE_CANDIDATES;
export const SEED_REQUIREMENTS: JobRequirement[] = [];
export const SEED_SUBMISSIONS: SubmissionRecord[] = [];
export const SEED_INTERVIEWS: InterviewRecord[] = [];
export const SEED_OFFERS: OfferRecord[] = [];
export const SEED_PLACEMENTS: PlacementRecord[] = [];
export const SEED_FOLLOWUPS: FollowUpRecord[] = [];
export const SEED_TASKS: TaskRecord[] = [];
export const SEED_EMAILS: EmailMessage[] = [];
export const SEED_CALENDAR: CalendarEvent[] = [];
export const SEED_NOTIFICATIONS: NotificationItem[] = [];
export const SEED_TRAINING: TrainingModule[] = [];
export const SEED_SEARCH_HISTORY: SearchHistoryEntry[] = [];
export const SEED_DOWNLOAD_HISTORY: DownloadHistoryEntry[] = [];
export const SEED_SALES_LEADS: SalesLead[] = [];
export const SEED_CLIENTS: ClientAccount[] = [];
export const SEED_CONTACTS: ClientContact[] = [];
export const SEED_DEALS: SalesDeal[] = [];
export const SEED_PROPOSALS: ProposalAgreement[] = [];
export const SEED_INVOICES: InvoiceRecord[] = [];
export const SEED_MEETINGS: SalesMeeting[] = [];

export const EMAIL_TEMPLATES = [
  {
    id: 'tpl-1',
    name: 'Candidate Introduction',
    subject: 'Exciting {{Role}} Opportunity — {{Client}}',
    body: 'Hi {{Candidate}},\n\nI came across your profile and believe your experience aligns strongly with a high-priority {{Role}} opening at {{Client}}. Are you available for a brief 10-minute call today to review rates, work mode, and timeline?\n\nBest regards,',
  },
  {
    id: 'tpl-2',
    name: 'Candidate Submission',
    subject: 'Candidate Submission: {{Candidate}} — {{ReqCode}}',
    body: 'Hello Team,\n\nPlease find the vetted resume and signed RTR attached for {{Candidate}}. Key highlights: hands-on production depth, verified availability, and aligned bill rate.\n\nHappy to schedule a technical round at your convenience.',
  },
  {
    id: 'tpl-3',
    name: 'Interview Invitation',
    subject: 'Interview Confirmed: {{Candidate}} — {{Client}}',
    body: 'Hi {{Candidate}},\n\nYour interview with {{Client}} has been confirmed. Please test your audio/video 5 minutes before joining and reply to confirm receipt.\n\nBest of luck,',
  },
  {
    id: 'tpl-4',
    name: 'Offer Notification',
    subject: 'Formal Offer Extended — {{Client}} ({{ReqCode}})',
    body: 'Congratulations {{Candidate}}!\n\nWe are pleased to share your formal offer details for {{Client}}. Please review the rate, start date, and onboarding steps in DocuSign.',
  },
  {
    id: 'tpl-5',
    name: 'Follow-up Reminder',
    subject: 'Quick Check-in: {{ReqCode}} Status',
    body: 'Hi there,\n\nFollowing up gently on our previous note regarding {{ReqCode}}. Please let us know if you have updated feedback or next steps so we can keep top candidates engaged.',
  },
];
