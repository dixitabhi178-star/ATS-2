export type SecuritySuiteTabId =
  | 'dashboard'
  | 'user-access'
  | 'roles'
  | 'auth'
  | 'password'
  | 'mfa'
  | 'ip'
  | 'devices'
  | 'sessions'
  | 'login-history'
  | 'failed-logins'
  | 'lockout'
  | 'data-access'
  | 'exports'
  | 'api'
  | 'alerts'
  | 'audit'
  | 'backup'
  | 'config';

export interface SecurityDeviceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  email: string;
  deviceName: string;
  os: string;
  browser: string;
  ipAddress: string;
  location: string;
  trustStatus: 'Trusted' | 'Pending Review' | 'Blocked' | 'Untrusted';
  lastActive: string;
  registeredAt: string;
}

export interface SecurityApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  scope: 'Read-Only' | 'Recruitment' | 'Sales' | 'Full Admin';
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string;
  status: 'Active' | 'Revoked' | 'Expired';
}

export interface SecurityAlertRecord {
  id: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  category:
    | 'Failed Logins'
    | 'Unrecognized Device'
    | 'Suspicious Login'
    | 'Privilege Escalation'
    | 'Unauthorized Access'
    | 'Bulk Download'
    | 'Unusual Export'
    | 'Admin Permission Change'
    | 'MFA Disabled'
    | 'API Auth Failure';
  title: string;
  description: string;
  userOrIp: string;
  timestamp: string;
  status: 'Open' | 'Acknowledged' | 'Resolved';
}

export interface SecurityRoleMatrixRow {
  role: string;
  accessScope: string;
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  approve: boolean;
  assign: boolean;
  download: boolean;
  export: boolean;
  manage: boolean;
}

export interface SecuritySuiteConfig {
  // Login & Authentication
  authEmailPassword: boolean;
  authMfaVerification: boolean;
  authSsoEnabled: boolean;
  authSsoProvider: string;
  authTrustedDeviceVerification: boolean;
  authCaptchaEnabled: boolean;
  authLoginNotification: boolean;
  authSuspiciousLoginDetection: boolean;
  authNewDeviceVerification: boolean;
  authSecurePasswordReset: boolean;
  authLockoutOnRepeatedFail: boolean;

  // Password Policy
  minPasswordLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  blockPasswordReuseCount: number;
  passwordExpiryDays: number;
  saltedHashingAlgorithm: string;
  compromisedPasswordCheck: boolean;
  requireChangeAfterCompromise: boolean;

  // MFA
  mfaEnabled: boolean;
  mfaEnforcedRoles: string[];
  mfaAuthenticatorApp: boolean;
  mfaPasskeys: boolean;
  mfaEmailOtp: boolean;
  mfaBackupCodesEnabled: boolean;

  // IP Address Restrictions
  ipRestrictionEnabled: boolean;
  allowedIps: string;
  blockedIps: string;
  whitelistSelectedAccountsOnly: boolean;
  vpnAccessEnabled: boolean;
  approvedVpnRanges: string;
  recordLoginLocation: boolean;
  ipChangeAlert: boolean;
  emergencyRecoveryEnabled: boolean;
  emergencyRecoveryEmail: string;

  // Device Management
  requireDeviceRegistration: boolean;
  autoTrustFirstDevice: boolean;
  blockUnrecognizedDevices: boolean;

  // Session Management
  idleSessionTimeoutMinutes: number;
  maxSessionDurationHours: number;
  maxConcurrentSessionsPerRole: Record<string, number>;
  immediateSessionRevocation: boolean;
  logoutOnPasswordReset: boolean;
  logoutOnAccountSuspension: boolean;

  // Account Lockout Policy
  maxFailedLoginAttempts: number;
  lockoutDurationMinutes: number;
  progressiveLockout: boolean;
  notifyAdminOnLockout: boolean;
  autoUnlockAfterDuration: boolean;

  // Data Access Control
  enforceRbac: boolean;
  enforceRecordLevelOwnership: boolean;
  enforceDepartmentIsolation: boolean;
  enforceTeamScopeIsolation: boolean;
  maskSensitiveCandidatePii: boolean;
  maskClientContactFields: boolean;
  autoRevokeOnDeactivation: boolean;

  // Download & Export Restrictions
  allowResumeDownloads: boolean;
  allowCandidateExports: boolean;
  allowClientExports: boolean;
  allowEmployeeExports: boolean;
  allowFinancialExports: boolean;
  allowBulkDownloads: boolean;
  allowPrintPermissions: boolean;
  requireExportApproval: boolean;
  logExportActivity: boolean;
  watermarkExportedFiles: boolean;
  dailyDownloadLimitPerUser: number;
  maskSensitiveDataInExports: boolean;

  // API Security
  apiAuthRequired: boolean;
  oauthOidcEnabled: boolean;
  apiTokenExpiryMinutes: number;
  apiAutoKeyRotationDays: number;
  apiRateLimitPerMinute: number;
  apiRequestValidation: boolean;
  apiIpRestriction: boolean;
  apiAccessLogging: boolean;
  webhookSignatureVerification: boolean;
  secretsInServerEnvOnly: boolean;

  // Backup & Config
  encryptionInTransitTls: boolean;
  encryptionAtRestEnabled: boolean;
  encryptedBackupsEnabled: boolean;
  automatedBackupSchedule: 'Hourly' | 'Daily' | 'Weekly';
  auditRetentionDays: number;
  csrfProtection: boolean;
  xssProtection: boolean;
  sqlInjectionProtection: boolean;
  penTestSchedule: string;
}

export interface ApiAccessLogEntry {
  id: string;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  actor: string;
  ipAddress: string;
  statusCode: number;
  result: 'Success' | 'Blocked' | 'Rate Limited';
  timestamp: string;
}
