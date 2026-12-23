export interface TeamLeadRosterEntry {
  id: string;
  code: string;
  name: string;
  email: string;
  teamName: string;
  status: 'Active' | 'Inactive';
}

export interface RecruiterRosterEntry {
  id: string;
  code: string;
  name: string;
  email: string;
  teamLeadId: string;
  teamLeadName: string;
  maxCapacity: number;
  status: 'Active' | 'Inactive';
  focusArea: string;
  designation?: string;
}

export type JobAssignmentStatus =
  | 'Assigned'
  | 'Accepted'
  | 'In Progress'
  | 'On Hold'
  | 'Completed';

export interface JobAssignmentRecord {
  id: string;
  jobId: string;
  jobCode: string;
  jobTitle: string;
  clientName: string;
  recruitmentManager: string;
  teamLeadId: string;
  teamLeadName: string;
  recruiterId: string;
  recruiterCode: string;
  recruiterName: string;
  assignedBy: string;
  priority: 'High' | 'Medium' | 'Low';
  targetSubmissions: number;
  actualSubmissions: number;
  assignmentDate: string;
  targetDate: string;
  instructions: string;
  status: JobAssignmentStatus;
  remarks: string;
  clarificationNote?: string;
}

export interface JobAssignmentHistoryEntry {
  id: string;
  jobId: string;
  jobCode: string;
  jobTitle: string;
  action: 'Assigned' | 'Reassigned' | 'Removed' | 'Status Updated' | 'Accepted' | 'Clarification Requested';
  previousRecruiter: string;
  newRecruiter: string;
  teamLeadName: string;
  assignedBy: string;
  timestamp: string;
  reason: string;
}
