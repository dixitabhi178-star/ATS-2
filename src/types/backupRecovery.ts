export type BackupType =
  | 'Full Database Backup'
  | 'Incremental Backup'
  | 'Differential Backup'
  | 'File & Document Backup'
  | 'Complete System Backup'
  | 'Configuration Backup';

export type BackupStatus = 'Success' | 'Failed' | 'In Progress' | 'Warning';

export type VerificationStatus =
  | 'Pending'
  | 'In Progress'
  | 'Verified'
  | 'Verification Failed';

export type BackupFrequency =
  | 'Every 1 Hour'
  | 'Every 6 Hours'
  | 'Daily'
  | 'Weekly'
  | 'Monthly';

export type StorageProvider =
  | 'Primary Database Server'
  | 'Secondary Backup Server'
  | 'AWS S3'
  | 'Google Cloud Storage'
  | 'Microsoft Azure Blob Storage'
  | 'Disaster Recovery Server';

export type RecoveryType =
  | 'Full Database Recovery'
  | 'Partial Database Recovery'
  | 'Document Recovery'
  | 'Application Recovery'
  | 'Configuration Recovery'
  | 'Point-in-Time Recovery';

export type BackupTabId =
  | 'overview'
  | 'backups'
  | 'schedules'
  | 'database'
  | 'files'
  | 'storage'
  | 'history'
  | 'storage-history'
  | 'verification'
  | 'recovery'
  | 'pitr'
  | 'disaster-recovery'
  | 'notifications'
  | 'security'
  | 'retention'
  | 'audit'
  | 'permissions'
  | 'architecture';

export type BackupRoleKey = 'Super Admin' | 'Admin' | 'IT Manager';

export interface BackupVerificationCheck {
  id: string;
  label: string;
  detail: string;
  status: 'Passed' | 'Failed' | 'Pending' | 'Running';
}

export interface BackupJobRecord {
  id: string;
  name: string;
  type: BackupType;
  sizeMb: number;
  location: string;
  storageId: string;
  startTime: string;
  completionTime: string;
  durationSec: number;
  createdDate: string; // YYYY-MM-DD
  status: BackupStatus;
  createdBy: string;
  verificationStatus: VerificationStatus;
  checksumSha256: string;
  encrypted: boolean;
  encryptionAlgorithm: string;
  tablesIncluded: number;
  filesIncluded: number;
  notes?: string;
  errorMessage?: string;
  verificationChecks: BackupVerificationCheck[];
  hasRealSnapshot?: boolean;
  snapshotPayload?: string;
  retentionCategory: 'Hourly' | 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';
}

export interface BackupScheduleRecord {
  id: string;
  name: string;
  type: BackupType;
  frequency: BackupFrequency;
  enabled: boolean;
  startTime: string;
  timeZone: string;
  retentionPeriod: string;
  storageDestination: string;
  emailNotification: boolean;
  failureNotification: boolean;
  lastRun: string;
  nextRun: string;
}

export interface DatabaseTableStatus {
  name: string;
  displayName: string;
  rows: number;
  sizeMb: number;
  lastBackup: string;
  status: 'Protected' | 'Pending' | 'Warning';
  engine: string;
  liveKey?: string;
}

export interface FileVersionEntry {
  version: string;
  updatedAt: string;
  sizeMb: number;
  checksum: string;
  status: 'Synced' | 'Archived';
}

export interface DocumentBackupCategory {
  id: string;
  name: string;
  fileCount: number;
  totalSizeMb: number;
  autoSync: boolean;
  encrypted: boolean;
  lastSynced: string;
  integrityStatus: 'Verified' | 'Pending' | 'Issue Found';
  duplicatesFound: number;
  missingFound: number;
  versions: FileVersionEntry[];
}

export interface BackupStorageNode {
  id: string;
  name: string;
  provider: StorageProvider;
  region: string;
  bucketOrContainer: string;
  encryptionStatus: 'AES-256 Enabled' | 'AES-256 + KMS' | 'Pending';
  connectionStatus: 'Connected' | 'Degraded' | 'Disconnected';
  availableGb: number;
  usedGb: number;
  lastSync: string;
  immutable: boolean;
  credentialsIsolated: boolean;
  tierRole: 'Primary' | 'Secondary' | 'Cloud' | 'Disaster Recovery';
}

export interface RecoveryJobRecord {
  id: string;
  backupId: string;
  type: RecoveryType;
  recoveryDate: string;
  startTime: string;
  completionTime: string;
  status: 'Completed' | 'In Progress' | 'Failed' | 'Cancelled' | 'Rolled Back';
  performedBy: string;
  destination: string;
  notes: string;
  preRestoreSnapshotId?: string;
  pointInTimeTarget?: string;
}

export interface DisasterRecoveryScenario {
  id: string;
  title: string;
  severity: 'Critical' | 'High';
  rtoMinutes: number;
  rpoMinutes: number;
  description: string;
  lastTested: string;
  recommendedAction: string;
}

export interface BackupNotificationRule {
  id: string;
  event: string;
  severity: 'Info' | 'Warning' | 'Critical';
  adminDashboard: boolean;
  email: boolean;
  sms: boolean;
  internalSystem: boolean;
}

export interface BackupNotificationLog {
  id: string;
  event: string;
  message: string;
  severity: 'Info' | 'Warning' | 'Critical';
  channels: string[];
  timestamp: string;
  read: boolean;
}

export interface BackupSecuritySettings {
  aes256Encryption: boolean;
  tlsTransfer: boolean;
  separateBackupAdminRole: boolean;
  mfaRequired: boolean;
  immutableStorage: boolean;
  restrictedDownloadPermissions: boolean;
  accessAuditLogs: boolean;
  separateBackupCredentials: boolean;
  unauthorizedDeletionProtection: boolean;
  autoIntegrityChecks: boolean;
}

export interface RetentionPolicyRule {
  id: string;
  category: 'Hourly' | 'Daily' | 'Weekly' | 'Monthly' | 'Yearly';
  value: number;
  unit: 'Hours' | 'Days' | 'Weeks' | 'Months' | 'Years';
  autoPurge: boolean;
  complianceNote: string;
  backupsAffected: number;
}

export interface BackupAuditLogEntry {
  id: string;
  adminUserId: string;
  adminName: string;
  actionType: string;
  backupId: string;
  recoveryId: string;
  previousStatus: string;
  newStatus: string;
  ipAddress: string;
  deviceInfo: string;
  timestamp: string;
  description: string;
}

export interface BackupRbacRow {
  feature: string;
  superAdmin: 'Yes' | 'No' | 'Restricted';
  admin: 'Yes' | 'No' | 'Restricted';
  itManager: 'Yes' | 'No' | 'Restricted';
}

export interface BackupActivityPoint {
  date: string;
  label: string;
  success: number;
  failed: number;
  sizeGb: number;
}

export interface BackupRecoveryState {
  backups: BackupJobRecord[];
  schedules: BackupScheduleRecord[];
  storageNodes: BackupStorageNode[];
  documentCategories: DocumentBackupCategory[];
  recoveryJobs: RecoveryJobRecord[];
  notificationRules: BackupNotificationRule[];
  notificationLogs: BackupNotificationLog[];
  securitySettings: BackupSecuritySettings;
  retentionPolicies: RetentionPolicyRule[];
  auditLogs: BackupAuditLogEntry[];
  activitySeries: BackupActivityPoint[];
  lastDbBackupAt: string;
  lastFileBackupAt: string;
  activeDrIncident: {
    scenarioId: string;
    startedAt: string;
    simulationMode: boolean;
    completedSteps: number[];
  } | null;
  testRestoreSchedule: {
    enabled: boolean;
    frequency: 'Weekly' | 'Bi-Weekly' | 'Monthly';
    lastTestDate: string;
    lastTestResult: 'Passed' | 'Failed' | 'Pending';
    environment: string;
  };
}
