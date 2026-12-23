export type PlacementLifecycleStatus =
  | 'Selected'
  | 'Placement Created'
  | 'Offer Pending'
  | 'Offer Approval'
  | 'Offer Released'
  | 'Offer Accepted'
  | 'Offer Rejected'
  | 'Joining Pending'
  | 'Joining Confirmed'
  | 'Joined'
  | 'Verification Pending'
  | 'Completed'
  | 'On Hold'
  | 'Cancelled'
  | 'Did Not Join';

export type OfferStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Released'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'
  | 'Withdrawn';

export type CandidateResponseAction =
  | 'Accepted'
  | 'Rejected'
  | 'Clarification Requested'
  | 'Extension Requested';

export type JoiningStatus =
  | 'Joining Pending'
  | 'Joining Confirmed'
  | 'Joining Rescheduled'
  | 'Joined'
  | 'Did Not Join'
  | 'Joining Cancelled';

export type VerificationStatus =
  | 'Pending Verification'
  | 'Under Review'
  | 'Verified'
  | 'Rejected';

export type FeeType =
  | 'Fixed Fee'
  | 'Percentage of Annual Salary'
  | 'Contract Placement Fee'
  | 'Custom Fee';

export type PaymentStatus =
  | 'Not Invoiced'
  | 'Invoice Generated'
  | 'Pending Payment'
  | 'Partially Paid'
  | 'Paid'
  | 'Overdue'
  | 'Cancelled';

export type ReplacementStatus =
  | 'Not Applicable'
  | 'Active Guarantee'
  | 'Replacement Requested'
  | 'Replacement in Progress'
  | 'Replaced'
  | 'Guarantee Expired'
  | 'Closed';

export type PlacementDocCategory =
  | 'Offer Letter'
  | 'Offer Acceptance'
  | 'Employment Contract'
  | 'Joining Confirmation'
  | 'Client Confirmation'
  | 'Invoice'
  | 'Payment Receipt'
  | 'Replacement Documents'
  | 'Other Supporting Documents';

export type PlacementTabId =
  | 'overview'
  | 'selected'
  | 'all'
  | 'offers'
  | 'joining'
  | 'revenue'
  | 'replacements'
  | 'documents'
  | 'reports'
  | 'alerts'
  | 'schema-api';

export interface SelectedCandidateRecord {
  id: string;
  candidateId: string;
  candidateName: string;
  email: string;
  phone: string;
  currentLocation: string;
  resumeFile: string;
  totalExperience: string;
  currentEmployer: string;
  jobId: string;
  jobTitle: string;
  department: string;
  jobLocation: string;
  employmentType: string;
  workMode: string;
  openings: number;
  clientName: string;
  recruiter: string;
  salesExecutive: string;
  placementManager: string;
  finalInterviewDate: string;
  selectionStatus: 'Selected' | 'On Hold' | 'Rejected' | 'Placement Created';
  interviewHistorySummary: string;
  source?: 'Seeded' | 'Interview Sync';
}

export interface OfferApprovalInfo {
  createdBy: string;
  approvedBy?: string;
  approvalDate?: string;
  approvalRemarks?: string;
  decision?: 'Approved' | 'Rejected';
}

export interface CandidateOfferResponse {
  candidateId: string;
  offerId: string;
  responseDate: string;
  responseStatus: CandidateResponseAction;
  rejectionReason?: string;
  candidateRemarks?: string;
}

export interface PlacementOfferInfo {
  offerId: string;
  offeredDesignation: string;
  offeredSalary: number;
  currency: string;
  salaryType: 'Annual' | 'Hourly' | 'Monthly';
  joiningBonus: number;
  benefits: string;
  offerDate: string;
  offerExpiryDate: string;
  offerLetterFile?: string;
  offerStatus: OfferStatus;
  approval: OfferApprovalInfo;
  response?: CandidateOfferResponse;
}

export interface VerificationChecklist {
  candidateJoinedCompany: boolean;
  clientHrConfirmed: boolean;
  joiningDateVerified: boolean;
  employmentDetailsVerified: boolean;
  confirmationDocUploaded: boolean;
  recruiterInformed: boolean;
  placementManagerApproved: boolean;
}

export interface PlacementJoiningInfo {
  acceptanceDate?: string;
  expectedJoiningDate: string;
  actualJoiningDate?: string;
  joiningStatus: JoiningStatus;
  joiningProofFile?: string;
  hrContactPerson: string;
  verificationStatus: VerificationStatus;
  checklist: VerificationChecklist;
}

export interface PlacementRevenueInfo {
  feeType: FeeType;
  feePercentOrUnits: number;
  recruitmentFee: number;
  invoiceNumber?: string;
  invoiceDate?: string;
  paymentDueDate?: string;
  paymentStatus: PaymentStatus;
  amountPaid: number;
}

export interface PlacementReplacementInfo {
  guaranteePeriodDays: number;
  guaranteeExpiryDate?: string;
  requestDate?: string;
  reason?: string;
  status: ReplacementStatus;
}

export interface PlacementRecord {
  id: string;
  placementCode: string; // PLC-001
  candidateId: string;
  candidateName: string;
  email: string;
  phone: string;
  currentLocation: string;
  resumeFile: string;
  totalExperience: string;
  currentEmployer: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  department: string;
  jobLocation: string;
  employmentType: string;
  workMode: string;
  openings: number;
  recruiter: string;
  salesExecutive: string; // Locked to original job record
  placementManager: string;
  selectionDate: string;
  placementStatus: PlacementLifecycleStatus;
  offer: PlacementOfferInfo;
  joining: PlacementJoiningInfo;
  revenue: PlacementRevenueInfo;
  replacement: PlacementReplacementInfo;
  createdAt: string;
  updatedAt: string;
}

export interface PlacementDocument {
  id: string;
  placementCode: string;
  candidateName: string;
  category: PlacementDocCategory;
  fileName: string;
  version: string;
  uploadedBy: string;
  uploadedAt: string;
  accessScope: 'Admin & Placement Team' | 'Admin, HR & Finance' | 'Authorized Only';
  auditNote: string;
}

export interface PlacementNotificationLog {
  id: string;
  event: string;
  recipient: string;
  placementCode: string;
  message: string;
  timestamp: string;
  read: boolean;
}

export interface PlacementActivityLog {
  id: string;
  activityId: string;
  placementCode: string;
  candidateId: string;
  activityType: string;
  previousStatus: string;
  newStatus: string;
  updatedBy: string;
  remarks: string;
  timestamp: string;
}

export interface PlacementManagementState {
  selectedCandidates: SelectedCandidateRecord[];
  placements: PlacementRecord[];
  documents: PlacementDocument[];
  notifications: PlacementNotificationLog[];
  activityLogs: PlacementActivityLog[];
}
