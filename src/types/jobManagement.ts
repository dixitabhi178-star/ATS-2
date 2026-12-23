export type JobApprovalStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Active';

export type JobLifecycleStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Active'
  | 'Assigned'
  | 'In Progress'
  | 'On Hold'
  | 'Filled'
  | 'Closed'
  | 'Cancelled'
  | 'Rejected';

export type JobMgmtPriority = 'High' | 'Medium' | 'Low';
export type JobMgmtEmploymentType =
  | 'Full-Time'
  | 'Contract (C2C)'
  | 'Contract (W2)'
  | 'Contract-to-Hire';
export type JobMgmtWorkMode = 'Remote' | 'Hybrid' | 'Onsite';

export type JobMgmtTabId =
  | 'overview'
  | 'all-jobs'
  | 'sales-tracking'
  | 'approvals'
  | 'assignments'
  | 'statuses'
  | 'performance'
  | 'notifications'
  | 'schema-api';

export interface JobDocumentItem {
  id: string;
  category: 'Job Description PDF' | 'Client Requirement Document' | 'Supporting Attachment';
  fileName: string;
  sizeKb: number;
  uploadedAt: string;
}

export interface JobActivityEntry {
  id: string;
  action: string;
  by: string;
  role: string;
  details: string;
  previousStatus?: string;
  newStatus?: string;
  timestamp: string;
}

export interface ManagedJobRecord {
  id: string;
  jobCode: string; // e.g. CBJ-001
  // Section A: Client Info
  clientName: string;
  companyName: string;
  clientContactPerson: string;
  clientEmail: string;
  clientPhone: string;
  clientLocation: string;
  accountManager: string;
  // Section B: Job Info
  jobTitle: string;
  jobCategory: string;
  jobDescription: string;
  requiredSkills: string[];
  experienceMin: number;
  experienceMax: number;
  openings: number;
  employmentType: JobMgmtEmploymentType;
  workMode: JobMgmtWorkMode;
  jobLocation: string;
  salaryMin: number;
  salaryMax: number;
  clientBillRate: string;
  priority: JobMgmtPriority;
  // Section C: Requirement Details
  jobReceivedDate: string; // YYYY-MM-DD
  submissionDeadline: string;
  interviewProcess: string;
  requiredJoiningDate: string;
  visaRequirements: string;
  workAuthorization: string;
  educationRequirements: string;
  certifications: string;
  additionalNotes: string;
  // Section D: Documents
  documents: JobDocumentItem[];
  // Section E: Sales Info (salesUserId is immutable after creation)
  salesUserId: string;
  salesExecutiveName: string;
  salesTeamLeader: string;
  jobSource: string;
  salesRemarks: string;
  // Workflow Statuses
  approvalStatus: JobApprovalStatus;
  jobStatus: JobLifecycleStatus;
  approvalRemarks?: string;
  approvedBy?: string;
  approvedAt?: string;
  approvalHours?: number;
  // Assignment Info
  assignedRecruiters: string[];
  recruitmentTeamLeader: string;
  assignmentDate?: string;
  targetSubmissionDate?: string;
  // Timestamps & History
  createdAt: string; // YYYY-MM-DD HH:mm:ss
  createdDate: string; // YYYY-MM-DD
  updatedAt: string;
  activityLogs: JobActivityEntry[];
}

export interface JobNotificationEntry {
  id: string;
  event: string;
  recipient: string;
  jobCode: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface SalesExecutiveProfile {
  salesUserId: string;
  name: string;
  teamLeader: string;
  email: string;
  territory: string;
}

export interface JobManagementState {
  jobs: ManagedJobRecord[];
  notifications: JobNotificationEntry[];
}
