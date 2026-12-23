export type Department = 'Recruitment' | 'Sales';

export type RoleTier =
  | 'Individual Contributor'
  | 'Management'
  | 'Executive Leadership';

export type JobBoardKey =
  | 'dice'
  | 'indeed'
  | 'linkedin'
  | 'ziprecruiter'
  | 'monster'
  | 'careerbuilder';

export type RecruitmentSectionId =
  | 'home'
  | 'my-requirements'
  | 'my-candidates'
  | 'dice-search'
  | 'indeed-search'
  | 'linkedin-search'
  | 'ziprecruiter-search'
  | 'monster-search'
  | 'careerbuilder-search'
  | 'add-candidate'
  | 'candidate-pipeline'
  | 'my-submissions'
  | 'interview-management'
  | 'offered-candidates'
  | 'rejected-candidates'
  | 'my-placements'
  | 'follow-ups'
  | 'my-tasks'
  | 'email-messages'
  | 'my-calendar'
  | 'notifications'
  | 'my-performance'
  | 'reports'
  | 'training-learning'
  | 'clients'
  | 'rm-team'
  | 'rm-team-overview'
  | 'rm-team-hierarchy'
  | 'rm-team-members'
  | 'rm-team-jobs'
  | 'rm-team-candidates'
  | 'rm-team-tasks'
  | 'rm-team-performance'
  | 'rm-team-attendance'
  | 'rm-team-communication'
  | 'rm-jobs-all'
  | 'rm-jobs-assigned'
  | 'rm-jobs-unassigned'
  | 'rm-jobs-assign-tl'
  | 'rm-jobs-assign-rec'
  | 'rm-jobs-reassign'
  | 'rm-jobs-history'
  | 'rm-jobs-progress'
  | 'rm-job-boards'
  | 'rm-saved-history'
  | 'rm-security'
  | 'tl-team'
  | 'tl-jobs-team'
  | 'tl-jobs-assigned'
  | 'tl-jobs-unassigned'
  | 'tl-jobs-assign-rec'
  | 'tl-jobs-reassign'
  | 'tl-jobs-workload'
  | 'tl-jobs-progress'
  | 'tl-jobs-history'
  | 'tl-performance'
  | 'tl-reports'
  | 'tl-settings'
  | 'profile-settings'
  | 'shortlisted'
  | 'download-history'
  | 'search-history';

export type SalesSectionId =
  | 'sales-overview'
  | 'lead-management'
  | 'client-management'
  | 'contact-management'
  | 'job-requirements'
  | 'all-submissions'
  | 'interviews'
  | 'offer-management'
  | 'all-placements'
  | 'sales-pipeline'
  | 'follow-ups'
  | 'meetings-activities'
  | 'proposals-agreements'
  | 'revenue-payments'
  | 'sales-reports'
  | 'sales-team-total'
  | 'sales-team-active'
  | 'sales-team-pending'
  | 'sales-team-inactive'
  | 'sales-team-revenue'
  | 'sales-team-target'
  | 'sales-team-performance'
  | 'stl-team-overview'
  | 'stl-team-assigned'
  | 'stl-team-details'
  | 'stl-team-performance'
  | 'stl-team-activities'
  | 'cm-all-clients'
  | 'cm-add-client'
  | 'cm-contacts'
  | 'cm-follow-ups'
  | 'cm-job-orders'
  | 'cm-submissions'
  | 'cm-interviews'
  | 'cm-offers'
  | 'cm-placements'
  | 'cm-activities'
  | 'cm-history'
  | 'cm-documents'
  | 'cm-notes'
  | 'cm-reports';

export type SuperAdminSectionId =
  | 'sa-overview'
  | 'sa-companies'
  | 'sa-users'
  | 'sa-roles'
  | 'sa-reports'
  | 'sa-settings';

export type AdminSectionId =
  | 'adm-overview'
  | 'adm-employees'
  | 'adm-departments'
  | 'adm-designations'
  | 'adm-roles'
  | 'adm-recruitment'
  | 'adm-jobs'
  | 'adm-jobs-overview'
  | 'adm-jobs-all'
  | 'adm-jobs-sales-tracking'
  | 'adm-jobs-approvals'
  | 'adm-jobs-assignments'
  | 'adm-jobs-statuses'
  | 'adm-jobs-performance'
  | 'adm-jobs-notifications'
  | 'adm-jobs-schema-api'
  | 'adm-candidates'
  | 'adm-interviews'
  | 'adm-interviews-overview'
  | 'adm-interviews-candidates'
  | 'adm-interviews-rounds'
  | 'adm-interviews-next-round'
  | 'adm-interviews-calendar'
  | 'adm-interviews-reports'
  | 'adm-interviews-reminders'
  | 'adm-interviews-activity'
  | 'adm-placements'
  | 'adm-placements-overview'
  | 'adm-placements-selected'
  | 'adm-placements-all'
  | 'adm-placements-offers'
  | 'adm-placements-joining'
  | 'adm-placements-revenue'
  | 'adm-placements-replacements'
  | 'adm-placements-documents'
  | 'adm-placements-reports'
  | 'adm-placements-alerts'
  | 'adm-placements-schema-api'
  | 'adm-clients'
  | 'adm-sales'
  | 'adm-leads'
  | 'adm-finance'
  | 'adm-reports'
  | 'adm-reports-employee'
  | 'adm-reports-recruiter'
  | 'adm-reports-team'
  | 'adm-reports-recruitment'
  | 'adm-reports-sales'
  | 'adm-reports-client'
  | 'adm-reports-placement'
  | 'adm-approvals'
  | 'adm-security'
  | 'adm-user-access'
  | 'adm-audit-logs'
  | 'adm-sessions'
  | 'adm-notifications'
  | 'adm-config'
  | 'adm-backup'
  | 'adm-backup-overview'
  | 'adm-backup-manage'
  | 'adm-backup-schedules'
  | 'adm-backup-database'
  | 'adm-backup-files'
  | 'adm-backup-storage-history'
  | 'adm-backup-verification'
  | 'adm-backup-recovery'
  | 'adm-backup-pitr'
  | 'adm-backup-dr'
  | 'adm-backup-notifications'
  | 'adm-backup-security'
  | 'adm-backup-retention'
  | 'adm-backup-audit'
  | 'adm-backup-permissions'
  | 'adm-backup-architecture'
  | 'adm-dice-credits'
  | 'adm-dice-assign'
  | 'adm-dice-details'
  | 'adm-dice-usage'
  | 'adm-dice-transactions'
  | 'adm-dice-settings'
  | 'adm-sec-dashboard'
  | 'adm-sec-user-access'
  | 'adm-sec-roles'
  | 'adm-sec-auth'
  | 'adm-sec-password'
  | 'adm-sec-mfa'
  | 'adm-sec-ip'
  | 'adm-sec-devices'
  | 'adm-sec-sessions'
  | 'adm-sec-login-history'
  | 'adm-sec-failed-logins'
  | 'adm-sec-lockout'
  | 'adm-sec-data-access'
  | 'adm-sec-exports'
  | 'adm-sec-api'
  | 'adm-sec-alerts'
  | 'adm-sec-audit'
  | 'adm-sec-backup'
  | 'adm-sec-config'
  | 'adm-uam-dashboard'
  | 'adm-uam-users'
  | 'adm-uam-add-user'
  | 'adm-uam-assign-role'
  | 'adm-uam-dept-access'
  | 'adm-uam-module-perms'
  | 'adm-uam-page-perms'
  | 'adm-uam-login-access'
  | 'adm-uam-ip'
  | 'adm-uam-devices'
  | 'adm-uam-sessions'
  | 'adm-uam-requests'
  | 'adm-uam-approvals'
  | 'adm-uam-suspended'
  | 'adm-uam-inactive'
  | 'adm-uam-history'
  | 'adm-uam-reports';

export type AnySectionId =
  | RecruitmentSectionId
  | SalesSectionId
  | SuperAdminSectionId
  | AdminSectionId;

export interface RoleKpi {
  label: string;
  value: string;
  sublabel: string;
  accent: 'indigo' | 'emerald' | 'sky' | 'amber' | 'violet' | 'rose';
}

export interface RoleQuickAction {
  label: string;
  description: string;
  target: string;
}

export interface SalesMetrics {
  pipelineValue: string;
  targetAttainment: string;
  activeAccounts: string;
  closedDeals: string;
  quotaPeriod: string;
  territory: string;
}

export interface RoleAccount {
  id: string;
  department: Department;
  level: number;
  tier: RoleTier;
  name: string;
  initials: string;
  avatarUrl?: string;
  role: string;
  team: string;
  email: string;
  diceCredits: number;
  badgeText: string;
  dashboardTitle: string;
  dashboardSubtitle: string;
  primaryCtaLabel: string;
  primaryCtaTarget: string;
  bannerTone: string;
  kpis: RoleKpi[];
  priorities: string[];
  quickActions: RoleQuickAction[];
  salesMetrics?: SalesMetrics;
  location?: string;
}

export interface ResumeVersion {
  id: string;
  fileName: string;
  uploadedAt: string;
  format: 'PDF' | 'DOCX' | 'DOC' | 'RTF';
  sizeKb: number;
  note: string;
  summary: string;
}

export interface ProfileChange {
  id: string;
  field: string;
  previousValue: string;
  newValue: string;
  changedBy: string;
  changedAt: string;
}

export interface CandidateNote {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface CommunicationEntry {
  id: string;
  channel: 'Phone' | 'Email' | 'SMS' | 'LinkedIn' | 'Zoom';
  direction: 'Outbound' | 'Inbound';
  summary: string;
  by: string;
  at: string;
}

export interface EmploymentItem {
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
}

export interface EducationItem {
  institution: string;
  degree: string;
  year: string;
  location: string;
}

export interface CrmActivityItem {
  id: string;
  text: string;
  by: string;
  at: string;
  designation?: string;
  category?: string;
  previousStatus?: string;
  currentStatus?: string;
  remarks?: string;
  attachments?: string[];
  source?: string;
  verification?: 'Pending' | 'Verified';
}

export interface CrmAttachmentVersion {
  version: string;
  fileName: string;
  uploadedBy: string;
  uploadedAt: string;
  note?: string;
}

export interface CrmAttachment {
  id: string;
  name: string;
  type: string;
  uploadedAt: string;
  category?:
    | 'MSA'
    | 'NDA'
    | 'SOW'
    | 'Service Agreement'
    | 'Purchase Order'
    | 'Rate Card'
    | 'Client Requirements'
    | 'Agreement'
    | 'Other'
    | 'Other Documents';
  status?: 'Signed' | 'Pending' | 'Draft' | 'Expired' | 'Not Required';
  uploadedBy?: string;
  expiryDate?: string;
  version?: string;
  versions?: CrmAttachmentVersion[];
}

export interface AuditLogEntry {
  id: string;
  userId?: string;
  module: string;
  action: 'Created' | 'Updated' | 'Deleted' | 'Status Changed' | 'Converted' | 'Approved' | 'Exported' | 'Imported' | 'Bulk Action';
  recordLabel: string;
  actor: string;
  role?: string;
  previousValue?: string;
  newValue?: string;
  ipAddress?: string;
  device?: string;
  result?: 'Success' | 'Failed';
  timestamp: string;
}

export type CandidateStage =
  | 'Sourced'
  | 'Screened'
  | 'Shortlisted'
  | 'Submitted'
  | 'Interview'
  | 'Offer'
  | 'Placed'
  | 'Rejected';

export type OnlineStatus =
  | 'Online Now'
  | 'Recently Active'
  | 'Offline'
  | 'Inactive';

export interface Candidate {
  id: string;
  name: string;
  initials: string;
  avatarUrl?: string;
  title: string;
  location: string;
  timeZone: string;
  email: string;
  phone: string;
  linkedInUrl: string;
  boardSource: JobBoardKey;
  stage: CandidateStage;
  onlineStatus: OnlineStatus;
  lastActive: string;
  profileUpdated: string;
  experienceYears: number;
  educationLevel: string;
  workAuthorization: 'US Citizen' | 'Green Card' | 'H1-B' | 'OPT/CPT' | 'TN Visa';
  availability: string;
  expectedRate: string;
  currentSalary: string;
  relocation: 'Open' | 'Remote Only' | 'Local Only';
  matchPercent: number;
  shortlisted: boolean;
  viewed: boolean;
  summary: string;
  primarySkills: string[];
  secondarySkills: string[];
  preferredSkills: string[];
  certifications: string[];
  employmentHistory: EmploymentItem[];
  education: EducationItem[];
  resumeVersions: ResumeVersion[];
  profileChanges: ProfileChange[];
  notes: CandidateNote[];
  communications: CommunicationEntry[];
  assignedReqId?: string;
  ownerRecruiter: string;
  rejectionReason?: string;
  ssnLast4?: string;
  dobMmDd?: string;
  supportingDocuments?: CrmAttachment[];
  currentCountry?: string;
  nationality?: string;
  hiringCountry?: 'USA' | 'Canada' | 'India' | 'Other';
  workAuthorizationTypes?: string[];
  visaStatus?: string;
  visaExpiryDate?: string;
  sponsorshipRequired?: 'Yes' | 'No';
  transferRequired?: 'Yes' | 'No' | 'N/A';
  currentlyAuthorizedToWork?: 'Yes' | 'No' | 'Pending Verification';
  relocationRequired?: 'Yes' | 'No';
  passportAvailability?: 'Yes' | 'No';
  workAuthDocument?: CrmAttachment;
  workAuthVerificationStatus?: 'Pending' | 'Verified' | 'Rejected';
}

export interface JobRequirement {
  id: string;
  code: string;
  title: string;
  client: string;
  department: string;
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'Onsite';
  employmentType: 'Contract (C2C)' | 'Contract (W2)' | 'Full-Time';
  billRate: string;
  payRate: string;
  salaryBudget?: string;
  experience: string;
  openings: number;
  selectedCandidates?: number;
  priority: 'High' | 'Medium' | 'Normal';
  status: 'Open' | 'Pending Approval' | 'On Hold' | 'Closed';
  visaAllowed: string[];
  hiringCountry?: 'USA' | 'Canada' | 'India' | 'Other';
  sponsorshipAvailable?: 'Yes' | 'No';
  h1bTransferAccepted?: 'Yes' | 'No';
  optAccepted?: 'Yes' | 'No';
  cptAccepted?: 'Yes' | 'No';
  visaRestrictions?: string;
  primarySkills: string[];
  secondarySkills: string[];
  description: string;
  assignedRecruiter: string;
  assignedRecruiterId?: string;
  assignedTeamLead?: string;
  assignedRecruiters?: string[];
  managerApprovalStatus?: 'Pending' | 'Approved' | 'Rejected';
  managerRemarks?: string;
  approvalDateTime?: string;
  pocId?: string;
  pocName?: string;
  sendClientToRecruiter?: boolean;
  accountManager: string;
  postedAt: string;
  jobStartDate?: string;
  expectedClosureDate?: string;
  slaHours: number;
  submissionsCount: number;
  syncedToRecruitment: boolean;
  documents?: CrmAttachment[];
  notes?: string;
  activityHistory?: CrmActivityItem[];
}

export type SubmissionStatus =
  | 'Pending Approval'
  | 'Pending Sales Review'
  | 'Submitted to Sales'
  | 'Submitted to Client'
  | 'Submitted to End Client'
  | 'Under Client Review'
  | 'Information Requested'
  | 'Information Provided'
  | 'Client Shortlisted'
  | 'Interview Scheduled'
  | 'Interview Completed'
  | 'Feedback Pending'
  | 'Selected'
  | 'Rejected'
  | 'On Hold'
  | 'Offer in Progress'
  | 'Offered'
  | 'Offer Accepted'
  | 'Joining Pending'
  | 'Placed'
  | 'Pending TL Approval'
  | 'Client Review'
  | 'Shortlisted'
  | 'Interview Requested';

export type FinalDecisionOption =
  | 'Selected'
  | 'Rejected'
  | 'On Hold'
  | 'Additional Interview Required'
  | 'More Information Required';

export interface SubmissionInfoRequest {
  category: string;
  details: string;
  reason: string;
  assignedTo: string;
  deadline: string;
  remarks: string;
  status: 'Information Requested' | 'Information Provided';
  requestedBy: string;
  requestedAt: string;
  responseNotes?: string;
  providedAt?: string;
}

export interface SubmissionRecord {
  id: string;
  submissionCode?: string;
  candidateId: string;
  candidateName: string;
  reqId: string;
  reqCode: string;
  reqTitle: string;
  client: string;
  clientPocName?: string;
  clientPocEmail?: string;
  recruiter: string;
  submittedBySales?: string;
  submittedAt: string;
  submittedAtTime?: string;
  forwardedToSalesAt?: string;
  approvedAt?: string;
  submissionRemarks?: string;
  endClientName?: string;
  endClientPocName?: string;
  endClientPocEmail?: string;
  endClientSubmittedAt?: string;
  endClientRemarks?: string;
  payRate: string;
  billRate: string;
  expectedSalary?: string;
  offeredSalary?: string;
  experienceYears?: number;
  skills?: string[];
  resumeAttachment?: string;
  visa: string;
  status: SubmissionStatus;
  feedback: string;
  clientFeedbackStage?: string;
  clientFeedbackResult?: string;
  clientFeedbackDate?: string;
  clientFeedbackSource?: string;
  clientFeedbackDocs?: CrmAttachment[];
  nextFollowUpDate?: string;
  finalDecision?: FinalDecisionOption;
  finalDecisionDate?: string;
  finalDecisionSource?: string;
  finalDecisionRemarks?: string;
  finalDecisionDocs?: CrmAttachment[];
  finalDecisionVerified?: boolean;
  infoRequest?: SubmissionInfoRequest;
  pendingVerificationType?: 'feedback' | 'final-decision' | 'rejection' | null;
  rejectionReason?: string;
  rejectionSource?: string;
  rejectionDate?: string;
  rejectionDocs?: CrmAttachment[];
  rejectionVerified?: boolean;
  rtrSigned: boolean;
  ssnLast4?: string;
  dobMmDd?: string;
  location?: string;
  education?: string;
  supportingDocuments?: CrmAttachment[];
  activityHistory?: CrmActivityItem[];
}

export type InterviewStatus =
  | 'Scheduled'
  | 'Awaiting Client Confirmation'
  | 'Awaiting Candidate Confirmation'
  | 'Confirmed'
  | 'Reschedule Requested'
  | 'Rescheduled'
  | 'In Progress'
  | 'Completed'
  | 'Feedback Pending'
  | 'Selected'
  | 'Rejected'
  | 'On Hold'
  | 'Cancelled'
  | 'No Show';

export type ClientConfirmationStatus =
  | 'Confirmed'
  | 'Not Confirmed'
  | 'Awaiting Confirmation'
  | 'Reschedule Requested';

export type CandidateConfirmationStatus =
  | 'Confirmed'
  | 'Not Confirmed'
  | 'Unavailable'
  | 'Reschedule Requested';

export interface InterviewRecord {
  id: string;
  interviewCode?: string;
  candidateId: string;
  candidateName: string;
  reqCode: string;
  reqTitle: string;
  client: string;
  clientPocName?: string;
  round: string;
  date: string;
  time: string;
  timezone?: string;
  format: 'Zoom' | 'MS Teams' | 'Phone' | 'Onsite';
  interviewMode?: 'Online' | 'Telephone' | 'Face-to-face';
  meetingLink?: string;
  interviewer: string;
  recruiterName?: string;
  assignedEmployee?: string;
  instructions?: string;
  remarks?: string;
  status: InterviewStatus;
  outcome: 'Pending' | 'Passed' | 'Hold' | 'Rejected';
  selectionStatus?: 'Pending' | 'Selected' | 'Next Round' | 'On Hold' | 'Rejected';
  technicalRating?: number;
  communicationRating?: number;
  overallRating?: number;
  nextInterviewDate?: string;
  nextFollowUpDate?: string;
  feedback: string;
  clientConfirmationStatus?: ClientConfirmationStatus;
  clientConfirmationRemarks?: string;
  candidateConfirmationStatus?: CandidateConfirmationStatus;
  candidateConfirmationRemarks?: string;
  rescheduleRequest?: {
    newDate: string;
    newTime: string;
    timezone: string;
    reason: string;
    requestedBy: string;
    requestedAt: string;
    status: 'Pending Confirmation' | 'Confirmed';
  };
  clientFeedbackResult?: string;
  clientFeedbackDate?: string;
  clientFeedbackSource?: string;
  clientFeedbackComments?: string;
  candidateResponse?: string;
  candidateInterest?: string;
  candidateExperience?: string;
  candidateConcerns?: string;
  noShowDetails?: {
    who: 'Candidate' | 'Client Interviewer' | 'Both';
    reason: string;
    remarks: string;
    recordedAt: string;
    recordedBy: string;
  };
  additionalInterviewRequest?: {
    round: string;
    reason: string;
    preferredDates: string;
    remarks: string;
    requestedBy: string;
    requestedAt: string;
    status: 'Requested' | 'Scheduled';
  };
  attachments?: CrmAttachment[];
  pendingVerification?: boolean;
  verificationStatus?: 'Pending' | 'Verified';
  activityHistory?: CrmActivityItem[];
}

export interface OfferRecord {
  id: string;
  offerCode?: string;
  candidateId: string;
  candidateName: string;
  reqCode: string;
  reqTitle: string;
  offeredDesignation?: string;
  client: string;
  offeredPayRate: string;
  billRate: string;
  expectedCtc?: string;
  marginPerHour: number;
  startDate: string;
  offerExpiryDate?: string;
  noticePeriod?: string;
  offerLetterFile?: string;
  approvalStatus?: 'Approved' | 'Pending Approval' | 'Revision Needed';
  candidateResponse?: 'Awaiting' | 'Accepted' | 'Countered' | 'Declined';
  acceptanceDate?: string;
  negotiationDetails?: string;
  rejectionReason?: string;
  status: 'Draft' | 'Extended' | 'Negotiating' | 'Accepted' | 'Declined';
  sentAt: string;
  notes: string;
  activityHistory?: CrmActivityItem[];
}

export interface PlacementRecord {
  id: string;
  placementCode?: string;
  candidateId: string;
  candidateName: string;
  reqCode: string;
  reqTitle: string;
  designation?: string;
  client: string;
  recruiter: string;
  salesRep: string;
  startDate: string;
  billRate: number;
  payRate: number;
  annualCtc?: number;
  placementFee?: number;
  spreadPerHour: number;
  contractMonths: number;
  replacementPeriod?: string;
  guaranteePeriod?: string;
  invoiceStatus?: 'Not Invoiced' | 'Invoiced' | 'Paid' | 'Overdue';
  paymentStatus?: 'Pending' | 'Partial' | 'Paid';
  placementStatus?: 'Active' | 'Completed' | 'Replaced' | 'Backed Out';
  replacementTracking?: string;
  onboardingStatus: 'Completed' | 'Background Check' | 'I-9 Pending' | 'Started';
  totalProjectedMargin: number;
  documents?: CrmAttachment[];
  notes?: string;
}

export interface FollowUpRecord {
  id: string;
  followUpCode?: string;
  scope: 'Recruitment' | 'Sales';
  title: string;
  person: string;
  companyOrReq: string;
  dueDate: string;
  dueTime: string;
  nextFollowUpDate?: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'Due Today' | 'Overdue' | 'Completed' | 'Cancelled';
  channel: 'Call' | 'Email' | 'WhatsApp' | 'Meeting' | 'Phone' | 'Zoom' | 'LinkedIn';
  assignedTo?: string;
  reminderEnabled?: boolean;
  notes: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  category: 'Sourcing' | 'Screening' | 'Submittal' | 'Admin' | 'Client';
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low';
  done: boolean;
  owner: string;
}

export interface EmailMessage {
  id: string;
  folder: 'inbox' | 'sent' | 'drafts';
  from: string;
  to: string;
  subject: string;
  body: string;
  time: string;
  read: boolean;
  category: 'Candidate' | 'Client' | 'Internal';
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  type: 'Interview' | 'Standup' | 'Client Sync' | 'Screening' | 'Review';
  attendees: string;
  location: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'submission' | 'interview' | 'offer' | 'system' | 'sales';
  targetSection?: AnySectionId;
}

export interface TrainingModule {
  id: string;
  index: number;
  title: string;
  duration: string;
  category: string;
  progress: number;
  summary: string;
  lessons: string[];
  quizQuestion: string;
  quizOptions: string[];
  quizCorrectIndex: number;
  quizPassed?: boolean;
}

export interface SearchHistoryEntry {
  id: string;
  board: JobBoardKey;
  query: string;
  location: string;
  resultsCount: number;
  runAt: string;
}

export interface DownloadHistoryEntry {
  id: string;
  candidateId: string;
  candidateName: string;
  fileName: string;
  format: string;
  board: JobBoardKey;
  downloadedAt: string;
}

// Sales CRM Entities — Complete 16-Module Schema
export interface SalesLead {
  id: string;
  leadCode?: string;
  leadName?: string;
  companyName: string;
  industry: string;
  location?: string;
  contactName: string;
  contactTitle: string;
  email: string;
  phone: string;
  source: 'LinkedIn' | 'Referral' | 'Inbound Web' | 'Cold Outbound' | 'Conference';
  priority?: 'High' | 'Medium' | 'Low';
  stage:
    | 'New'
    | 'Contacted'
    | 'Qualified'
    | 'Meeting Scheduled'
    | 'Proposal Sent'
    | 'Negotiation'
    | 'Converted'
    | 'Lost'
    | 'Disqualified';
  estimatedValue: number;
  owner: string;
  nextFollowUp: string;
  notes: string;
  activityHistory?: CrmActivityItem[];
  attachments?: CrmAttachment[];
}

export type PocType =
  | 'HR Manager'
  | 'HR Recruiter'
  | 'Talent Acquisition Manager'
  | 'Recruitment Lead'
  | 'Technical Manager'
  | 'Project Manager'
  | 'Hiring Manager'
  | 'Department Head'
  | 'Finance Contact'
  | 'Director'
  | 'Other';

export type ClientActivityType =
  | 'Email'
  | 'Phone Call'
  | 'Meeting'
  | 'LinkedIn Message'
  | 'Client Visit'
  | 'Job Discussion'
  | 'Candidate Discussion'
  | 'Contract Discussion'
  | 'Follow-up';

export interface ClientActivityRecord {
  id: string;
  clientId: string;
  clientName: string;
  contactPerson: string;
  activityType: ClientActivityType;
  activityDate: string;
  description: string;
  assignedEmployee: string;
  nextFollowUpDate?: string;
  reminder?: boolean;
  status: 'Scheduled' | 'Open' | 'Completed' | 'Overdue';
  createdAt: string;
}

export interface ClientNoteRecord {
  id: string;
  clientId: string;
  clientName: string;
  title?: string;
  content: string;
  author: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ClientAccount {
  id: string;
  clientCode?: string;
  companyName: string;
  industry: string;
  clientType?: string;
  companyCategory?: string;
  businessType?: string;
  description?: string;
  website?: string;
  companyLinkedIn?: string;
  companyPhone?: string;
  alternatePhone?: string;
  companyLogoUrl?: string;
  annualRevenue?: string;
  address?: string;
  country?: string;
  state?: string;
  city?: string;
  postalCode?: string;
  gstNumber?: string;
  panNumber?: string;
  registrationNumber?: string;
  companySize?: string;
  tier: 'Enterprise' | 'Mid-Market' | 'Strategic MSP';
  status?: 'Active' | 'Draft' | 'Onboarding' | 'Prospect' | 'On Hold' | 'Inactive' | 'Blacklisted';
  accountPriority?: 'High' | 'Medium' | 'Low' | 'Strategic';
  relationshipType?: 'New' | 'Existing' | 'Strategic';
  clientSource?: 'LinkedIn' | 'Website' | 'Referral' | 'Email' | 'Cold Calling' | 'Other';
  dateOfAcquisition?: string;
  contractStartDate?: string;
  contractEndDate?: string;
  primaryContact: string;
  email: string;
  msaStatus: 'Signed' | 'Pending' | 'Not Required' | 'In Review' | 'Draft' | 'Expired';
  msaFile: string;
  ndaDocument?: string;
  msaDocument?: string;
  serviceAgreement?: string;
  billingCurrency?: string;
  activeReqs: number;
  totalBusinessValue?: number;
  totalRevenueYtd: number;
  outstandingAmount?: number;
  paymentTerms: string;
  owner: string;
  ownerId?: string;
  secondaryAccountManager?: string;
  assignedSalesManager?: string;
  assignedSalesTeamLead?: string;
  assignedSalesExecutive?: string;
  assignedRecruitmentManager?: string;
  hiringType?: 'Contract' | 'Permanent' | 'Contract-to-Hire';
  hiringLocations?: string;
  requiredJobCategories?: string;
  preferredSkills?: string;
  expectedMonthlyRequirements?: string;
  averageSalaryRange?: string;
  contractRate?: string;
  clientHiringProcess?: string;
  interviewProcess?: string;
  submissionRequirements?: string;
  specialInstructions?: string;
  internalNotes?: string;
  tags?: string[];
  createdBy?: string;
  createdById?: string;
  createdAt?: string;
  nextFollowUpDate?: string;
  nextFollowUpNote?: string;
  notes?: string;
  documents?: CrmAttachment[];
  activityHistory?: CrmActivityItem[];
  ownershipHistory?: ClientOwnershipHistoryEntry[];
  clientActivities?: ClientActivityRecord[];
  clientNotes?: ClientNoteRecord[];
}

export interface ClientOwnershipHistoryEntry {
  id: string;
  activity: 'Client Created' | 'Client Reassigned' | 'Client Updated' | 'Draft Saved' | 'Submitted';
  details: string;
  previousOwner?: string;
  newOwner?: string;
  assignedManager?: string;
  assignedTeamLead?: string;
  actor: string;
  timestamp: string;
}

export interface ClientContact {
  id: string;
  contactCode?: string;
  clientId?: string;
  clientCode?: string;
  isCompanyRecord?: boolean;
  name: string;
  firstName?: string;
  lastName?: string;
  title: string;
  department?: string;
  company: string;
  industry?: string;
  clientType?: string;
  email: string;
  alternateEmail?: string;
  companyEmail?: string;
  phone: string;
  mobileNumber?: string;
  companyPhone?: string;
  alternateNumber?: string;
  website?: string;
  linkedInUrl?: string;
  companyLinkedIn?: string;
  location?: string;
  country?: string;
  state?: string;
  city?: string;
  address?: string;
  roleType:
    | 'Hiring Manager'
    | 'HR Manager'
    | 'Talent Acquisition'
    | 'Recruiter'
    | 'Technical Manager'
    | 'Procurement'
    | 'Procurement Manager'
    | 'Finance'
    | 'Other'
    | PocType;
  contactRole?:
    | 'Primary POC'
    | 'Secondary POC'
    | 'Decision Maker'
    | 'Interview Coordinator'
    | 'Billing Contact';
  preferredCommunication?: 'Email' | 'Phone' | 'SMS';
  pocType?: PocType;
  pocPriority?: 'Primary' | 'Secondary';
  reportingManager?: string;
  assignedSalesManager?: string;
  assignedSalesTeamLead?: string;
  assignedSalesExecutive?: string;
  assignedRecruitmentManager?: string;
  assignedTeamLead?: string;
  assignedRecruiter?: string;
  nextFollowUpDate?: string;
  decisionMaker?: boolean;
  primaryContact?: boolean;
  status?: 'Active' | 'Draft' | 'Onboarding' | 'Prospect' | 'On Hold' | 'Inactive' | 'Archived' | 'Blacklisted';
  archived?: boolean;
  archivedAt?: string;
  createdBy?: string;
  createdAt?: string;
  lastContacted: string;
  owner: string;
  notes?: string;
  history?: CrmActivityItem[];
  communicationHistory?: CrmActivityItem[];
  meetingHistory?: CrmActivityItem[];
}

export interface ClientCommunicationRecord {
  id: string;
  clientName: string;
  pocId?: string;
  pocName: string;
  channel: 'Email' | 'Call' | 'Meeting' | 'Note';
  subject: string;
  summary: string;
  meetingMinutes?: string;
  date: string;
  time?: string;
  nextFollowUpDate?: string;
  outcome?: string;
  by: string;
  createdAt: string;
}

export interface ClientPocSettings {
  restrictPocByDesignation: boolean;
  requireManagerForTransfer: boolean;
  authorizedDeleteRoles: string[];
  trackPocExports: boolean;
  defaultFollowUpDays: number;
  maskContactForUnauthorized: boolean;
}

export interface SalesDeal {
  id: string;
  title: string;
  company: string;
  value: number;
  stage:
    | 'New Leads'
    | 'Qualified'
    | 'Requirement Discussion'
    | 'Proposal Sent'
    | 'Negotiation'
    | 'Won Deals'
    | 'Lost Deals'
    | 'Prospecting'
    | 'Discovery'
    | 'Proposal'
    | 'Closed Won';
  probability: number;
  expectedClose: string;
  owner: string;
  lostReason?: string;
  notes?: string;
  activityHistory?: CrmActivityItem[];
}

export interface ProposalAgreement {
  id: string;
  code: string;
  title: string;
  company: string;
  contactPerson?: string;
  type: 'MSA' | 'SOW' | 'Rate Card' | 'NDA' | 'Staffing Proposal';
  serviceCategory?: string;
  serviceDescription?: string;
  pricingDetails?: string;
  proposalDate?: string;
  validUntil?: string;
  value: number;
  taxAmount?: number;
  discount?: number;
  totalAmount?: number;
  paymentTerms?: string;
  status: 'Draft' | 'Sent' | 'In Legal Review' | 'Signed' | 'Rejected';
  approvalStatus?: 'Pending' | 'Approved' | 'Rejected';
  agreementId?: string;
  agreementStartDate?: string;
  agreementEndDate?: string;
  renewalDate?: string;
  digitalSignatureStatus?: 'Not Sent' | 'Awaiting Signature' | 'Signed';
  agreementStatus?: 'Draft' | 'Active' | 'Expiring Soon' | 'Expired';
  fileName: string;
  updatedAt: string;
  owner: string;
  notes?: string;
}

export interface PaymentHistoryEntry {
  id: string;
  date: string;
  amount: number;
  mode: string;
  txnId: string;
  note: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNo: string;
  client: string;
  placementRef?: string;
  invoiceDate?: string;
  period: string;
  amount: number;
  taxAmount?: number;
  discount?: number;
  totalPayable?: number;
  marginAmount: number;
  dueDate: string;
  paymentMode?: 'Wire / ACH' | 'NEFT / RTGS' | 'Credit Card' | 'Check';
  transactionId?: string;
  paymentDate?: string;
  creditNotes?: string;
  status: 'Paid' | 'Sent' | 'Overdue' | 'Pending' | 'Partial';
  paymentHistory?: PaymentHistoryEntry[];
}

export interface SalesMeeting {
  id: string;
  meetingCode?: string;
  title: string;
  company: string;
  contactPerson?: string;
  type: 'Intake Call' | 'QBR' | 'Discovery' | 'Rate Negotiation' | 'Check-in';
  date: string;
  time: string;
  endTime?: string;
  mode?: 'Zoom' | 'MS Teams' | 'Onsite' | 'Phone';
  location?: string;
  meetingLink?: string;
  participants?: string;
  agenda?: string;
  minutes?: string;
  owner: string;
  outcome: string;
  nextAction?: string;
  assignedTask?: string;
}

/* =====================================================================
 * SUPER ADMIN PLATFORM MANAGEMENT TYPES
 * ===================================================================== */
export type CompanyStatus = 'Active' | 'Inactive';
export type SubscriptionStatus = 'Active' | 'Trial' | 'Suspended' | 'Expired';

export interface PlatformCompany {
  id: string;
  name: string;
  industry: string;
  domain: string;
  contactEmail: string;
  contactPhone: string;
  location: string;
  status: CompanyStatus;
  assignedAdminId?: string;
  assignedAdminName?: string;
  subscriptionPlanId: string;
  subscriptionPlanName: string;
  billingCycle: 'Monthly' | 'Annual';
  subscriptionStatus: SubscriptionStatus;
  renewalDate: string;
  maxUsers: number;
  createdAt: string;
}

export type ManagedUserRoleType =
  | 'Super Admin'
  | 'Admin'
  | 'Recruitment Manager'
  | 'Team Lead'
  | 'Recruiter'
  | 'Sales Manager'
  | 'Sales User';

export interface ManagedUser {
  id: string;
  employeeCode?: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: ManagedUserRoleType | string;
  roleId: string;
  department: Department;
  departmentName?: string;
  designation?: string;
  reportingManager?: string;
  teamLead?: string;
  companyId?: string;
  companyName?: string;
  location?: string;
  joiningDate?: string;
  exitDate?: string;
  salary?: string;
  documents?: {id: string; name: string; uploadedAt: string}[];
  mfaEnabled?: boolean;
  failedAttempts?: number;
  lockedUntil?: string;
  passwordUpdatedAt?: string;
  mustChangePassword?: boolean;
  loginRestricted?: boolean;
  deviceStatus?: 'Trusted' | 'Untrusted';
  permissionExceptions?: string[];
  status: 'Active' | 'Inactive' | 'Suspended' | 'Terminated' | 'Locked';
  lastLogin?: string;
  createdAt: string;
}

export interface ModulePermission {
  moduleKey: string;
  moduleLabel: string;
  enabled: boolean;
  canView: boolean;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

export interface CustomRole {
  id: string;
  name: string;
  description: string;
  department: Department;
  dashboardAccess:
    | 'Super Admin Dashboard'
    | 'Admin Dashboard'
    | 'Recruitment Manager Dashboard'
    | 'Team Lead Dashboard'
    | 'Recruiter Dashboard'
    | 'Sales Manager Dashboard'
    | 'Sales Dashboard';
  isSystem?: boolean;
  permissions: ModulePermission[];
  createdAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  maxUsers: number;
  maxJobs: number;
  features: string[];
  active: boolean;
}

export interface PlatformSettings {
  general: {
    platformName: string;
    supportEmail: string;
    defaultTimeZone: string;
    defaultCurrency: string;
    maintenanceMode: boolean;
  };
  email: {
    smtpHost: string;
    smtpPort: string;
    senderName: string;
    senderEmail: string;
    useTls: boolean;
  };
  notifications: {
    newCompanyAlert: boolean;
    userCreatedAlert: boolean;
    jobApprovalAlert: boolean;
    submissionAlert: boolean;
    interviewReminder: boolean;
    paymentAlert: boolean;
  };
  payment: {
    gateway: 'Stripe' | 'Razorpay' | 'PayPal' | 'Bank Wire';
    currency: string;
    taxRate: number;
    invoicePrefix: string;
    paymentTermsDays: number;
  };
  security: {
    minPasswordLength: number;
    passwordExpiryDays?: number;
    sessionTimeoutMinutes: number;
    requireTwoFactor: boolean;
    maxLoginAttempts: number;
    ipAllowlist: string;
    enforceRbac?: boolean;
    enforceDesignationAccess?: boolean;
    enforceDepartmentIsolation?: boolean;
    enforceReportingHierarchy?: boolean;
    restrictDataExports?: boolean;
    suspiciousLoginDetection?: boolean;
    unauthorizedAccessAlerts?: boolean;
    apiAccessControl?: boolean;
    encryptedBackups?: boolean;
    encryptionAtRest?: boolean;
    csrfProtection?: boolean;
    xssProtection?: boolean;
    sqlInjectionProtection?: boolean;
    rateLimiting?: boolean;
    dataRetentionDays?: number;
  };
}

export interface DepartmentRecord {
  id: string;
  name: string;
  headName: string;
  description: string;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface DesignationPermissions {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  export: boolean;
  assign: boolean;
  manage: boolean;
  configure: boolean;
}

export interface DesignationRecord {
  id: string;
  name: string;
  department: string;
  level: number;
  accessSummary: string;
  permissions: DesignationPermissions;
}

export interface ApprovalRequest {
  id: string;
  activity: string;
  authority: string;
  requestedBy: string;
  targetLabel: string;
  details?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
  decidedBy?: string;
  decidedAt?: string;
}

export interface LoginHistoryEntry {
  id: string;
  email: string;
  userName: string;
  role: string;
  status: 'Success' | 'Failed' | 'Locked' | 'Suspicious' | 'Logout';
  ipAddress: string;
  device: string;
  reason?: string;
  timestamp: string;
}

export interface ActiveSession {
  id: string;
  userEmail: string;
  userName: string;
  role: string;
  ipAddress: string;
  device: string;
  startedAt: string;
  lastActiveAt: string;
  active: boolean;
}

export interface BackupRecord {
  id: string;
  label: string;
  encrypted: boolean;
  sizeKb: number;
  createdBy: string;
  createdAt: string;
}

export interface ReportExportLog {
  id: string;
  reportName: string;
  format: 'CSV' | 'PDF' | 'JSON';
  exportedBy: string;
  timestamp: string;
}

export interface TeamAttendanceRecord {
  id: string;
  memberId: string;
  memberName: string;
  designation: string;
  date: string;
  status: 'Present' | 'Absent' | 'On Leave' | 'Remote';
  checkIn?: string;
  workingHours?: number;
  leaveNote?: string;
}

export interface TeamMessageRecord {
  id: string;
  type: 'Message' | 'Announcement' | 'Job Share' | 'Update' | 'Task Reminder' | 'Training';
  recipient: string;
  subject: string;
  body: string;
  sender: string;
  sentAt: string;
}

export interface RecruitmentSecurityPolicy {
  rbacEnabled: boolean;
  designationPermissions: boolean;
  departmentIsolation: boolean;
  teamRestrictions: boolean;
  candidateDataProtection: boolean;
  clientPocProtection: boolean;
  resumeDownloadRestriction: boolean;
  mfaRequired: boolean;
  ipRestrictionEnabled: boolean;
  allowedIps: string;
  autoRevokeOnExit: boolean;
}

/* =====================================================================
 * DICE CREDIT MANAGEMENT TYPES
 * ===================================================================== */
export type DiceAllocationType = 'Daily' | 'Weekly' | 'Monthly' | 'Custom';
export type DiceCreditStatus = 'Active' | 'Inactive' | 'Suspended' | 'Expired';
export type DiceUsageAction = 'Dice Search' | 'Profile View' | 'Resume Download' | 'Contact Reveal';
export type DiceTransactionType =
  | 'Allocation'
  | 'Increase'
  | 'Reduction'
  | 'Monthly Reset'
  | 'Transfer Out'
  | 'Transfer In'
  | 'Usage Deduction'
  | 'Refund'
  | 'Validity Extension'
  | 'Status Change';

export interface DiceCreditAllocation {
  id: string;
  recruiterId: string;
  recruiterName: string;
  employeeId: string;
  email?: string;
  department: string;
  teamLead: string;
  allocatedCredits: number;
  usedCredits: number;
  allocationType: DiceAllocationType;
  validFrom: string;
  validUntil: string;
  remarks: string;
  status: DiceCreditStatus;
  updatedBy: string;
  updatedAt: string;
}

export interface DiceCreditUsageEntry {
  id: string;
  recruiterId: string;
  recruiterName: string;
  employeeId: string;
  action: DiceUsageAction;
  queryOrCandidate: string;
  creditsUsed: number;
  balanceAfter: number;
  idempotencyKey: string;
  timestamp: string;
  status: 'Completed' | 'Blocked' | 'Refunded';
}

export interface DiceCreditTransaction {
  id: string;
  recruiterId: string;
  recruiterName: string;
  employeeId: string;
  type: DiceTransactionType;
  credits: number;
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
  performedBy: string;
  idempotencyKey?: string;
  refunded?: boolean;
  timestamp: string;
}

export interface DiceCreditSettings {
  searchCost: number;
  profileViewCost: number;
  resumeDownloadCost: number;
  contactRevealCost: number;
  enforceCreditCheck: boolean;
  preventDuplicateDeductions: boolean;
  lowCreditThresholdPercent: number;
  autoRenewMonthly: boolean;
  defaultMonthlyAllocation: number;
  allowTeamLeadModify: boolean;
  allowRecManagerModify: boolean;
  billingRuleNotes: string;
}
