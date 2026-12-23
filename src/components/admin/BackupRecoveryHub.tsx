import React, {useEffect, useMemo, useState} from 'react';
import {
  Activity,
  Bell,
  CalendarClock,
  Code2,
  Database,
  FileArchive,
  HardDrive,
  History,
  LayoutDashboard,
  Lock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Timer,
  UserCog,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {
  BackupJobRecord,
  BackupRecoveryState,
  BackupRoleKey,
  BackupScheduleRecord,
  BackupSecuritySettings,
  BackupStorageNode,
  BackupTabId,
  BackupType,
  RecoveryType,
  RetentionPolicyRule,
} from '../../types/backupRecovery';
import {
  DEFAULT_VERIFICATION_CHECKS,
  DISASTER_RECOVERY_SCENARIOS,
  INITIAL_BACKUP_RECOVERY_STATE,
} from '../../data/backupRecoveryDefaults';
import {PageHeader} from '../shared/UIPrimitives';
import {BackupOverviewTab} from './backup/BackupOverviewTab';
import {
  BackupListTab,
  BackupSchedulesTab,
  BackupStorageTab,
  DatabaseBackupTab,
  FileDocumentBackupTab,
} from './backup/BackupOperationsTabs';
import {
  BackupVerificationTab,
  DataRecoveryTab,
  DisasterRecoveryTab,
  PointInTimeRecoveryTab,
  RestoreBackupWizardModal,
} from './backup/RecoveryAndDrTabs';
import {
  BackupArchitectureSpecTab,
  BackupAuditLogsTab,
  BackupNotificationsTab,
  BackupPermissionsTab,
  BackupRetentionTab,
  BackupSecurityTab,
} from './backup/GovernanceAndSpecTabs';
import {computeSha256, nowTimestamp} from './backup/backupUiUtils';

const STORAGE_KEY = 'careerbridge_backup_recovery_v1';

const TABS: {
  id: BackupTabId;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'backups', label: 'Backup Management', icon: Database},
  {id: 'schedules', label: 'Schedules', icon: CalendarClock},
  {id: 'database', label: 'Database (22)', icon: Database},
  {id: 'files', label: 'Files & Docs', icon: FileArchive},
  {id: 'storage', label: 'Storage', icon: HardDrive},
  {id: 'history', label: 'History', icon: History},
  {id: 'verification', label: 'Verification', icon: ShieldCheck},
  {id: 'recovery', label: 'Recovery', icon: RotateCcw},
  {id: 'pitr', label: 'PITR', icon: Timer},
  {id: 'disaster-recovery', label: 'Disaster Recovery', icon: ShieldAlert},
  {id: 'notifications', label: 'Notifications', icon: Bell},
  {id: 'security', label: 'Security', icon: Lock},
  {id: 'retention', label: 'Retention', icon: Sliders},
  {id: 'audit', label: 'Audit Logs', icon: Activity},
  {id: 'permissions', label: 'Access Control', icon: UserCog},
  {id: 'architecture', label: 'Schema & API', icon: Code2},
];

function loadInitialState(): BackupRecoveryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.backups) && Array.isArray(parsed.storageNodes)) {
        return {...INITIAL_BACKUP_RECOVERY_STATE, ...parsed};
      }
    }
  } catch {
    // Use defaults
  }
  return INITIAL_BACKUP_RECOVERY_STATE;
}

export function BackupRecoveryHub({
  initialTab = 'overview',
  hideTabBar = false,
}: {
  initialTab?: BackupTabId;
  hideTabBar?: boolean;
} = {}) {
  const {
    currentUser,
    candidates,
    clients,
    companies,
    requirements,
    submissions,
    interviews,
    placements,
    emails,
    notifications,
    invoices,
    managedUsers,
    customRoles,
    auditLogs: atsAuditLogs,
    createBackupSnapshot,
    restoreBackupSnapshot,
    setActiveSection,
    notify,
  } = useAts();

  const [state, setState] = useState<BackupRecoveryState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<BackupTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const navigateTab = (tab: BackupTabId) => {
    setActiveTab(tab);
    if (!hideTabBar) return;
    const sectionMap: Partial<Record<BackupTabId, Parameters<typeof setActiveSection>[0]>> = {
      overview: 'adm-backup-overview',
      backups: 'adm-backup-manage',
      schedules: 'adm-backup-schedules',
      database: 'adm-backup-database',
      files: 'adm-backup-files',
      storage: 'adm-backup-storage-history',
      history: 'adm-backup-storage-history',
      'storage-history': 'adm-backup-storage-history',
      verification: 'adm-backup-verification',
      recovery: 'adm-backup-recovery',
      pitr: 'adm-backup-pitr',
      'disaster-recovery': 'adm-backup-dr',
      notifications: 'adm-backup-notifications',
      security: 'adm-backup-security',
      retention: 'adm-backup-retention',
      audit: 'adm-backup-audit',
      permissions: 'adm-backup-permissions',
      architecture: 'adm-backup-architecture',
    };
    const nextSection = sectionMap[tab];
    if (nextSection) setActiveSection(nextSection);
  };
  const [restoreTarget, setRestoreTarget] = useState<{
    backup: BackupJobRecord;
    type: RecoveryType;
  } | null>(null);
  const [rolePreview, setRolePreview] = useState<BackupRoleKey>(
    currentUser?.id === 'super-admin' ? 'Super Admin' : 'Admin'
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors if very large snapshot payload
    }
  }, [state]);

  const isAuthorizedAdmin =
    currentUser?.id === 'super-admin' ||
    currentUser?.id === 'admin' ||
    currentUser?.role === 'Super Admin' ||
    currentUser?.role === 'Admin' ||
    currentUser?.role === 'IT Manager';

  const liveCounts = useMemo(
    () => ({
      managedUsers: managedUsers.length,
      candidates: candidates.length,
      clients: clients.length,
      companies: companies.length,
      requirements: requirements.length,
      submissions: submissions.length,
      interviews: interviews.length,
      placements: placements.length,
      emails: emails.length,
      notifications: notifications.length,
      invoices: invoices.length,
      customRoles: customRoles.length,
      auditLogs: atsAuditLogs.length,
    }),
    [
      managedUsers.length,
      candidates.length,
      clients.length,
      companies.length,
      requirements.length,
      submissions.length,
      interviews.length,
      placements.length,
      emails.length,
      notifications.length,
      invoices.length,
      customRoles.length,
      atsAuditLogs.length,
    ]
  );

  if (!isAuthorizedAdmin) {
    return (
      <div className="bg-white border border-rose-200 rounded-xl p-10 text-center space-y-3">
        <Lock className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Admin-Only Module</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          The Backup &amp; Recovery Dashboard is restricted to Super Admin, Admin, and IT Manager
          roles. Switch to an authorized administrator account to continue.
        </p>
      </div>
    );
  }

  const pushAudit = (
    prev: BackupRecoveryState,
    entry: {
      actionType: string;
      backupId?: string;
      recoveryId?: string;
      previousStatus?: string;
      newStatus: string;
      description: string;
    }
  ) => [
    {
      id: `AUD-BK-${Date.now().toString().slice(-5)}`,
      adminUserId: currentUser?.id === 'super-admin' ? 'USR-SA-001' : 'USR-AD-002',
      adminName: currentUser?.name || 'Admin',
      actionType: entry.actionType,
      backupId: entry.backupId || '—',
      recoveryId: entry.recoveryId || '—',
      previousStatus: entry.previousStatus || '—',
      newStatus: entry.newStatus,
      ipAddress: '192.168.10.24',
      deviceInfo: navigator.userAgent.includes('Mac')
        ? 'Browser · macOS'
        : 'Browser · Desktop',
      timestamp: nowTimestamp(),
      description: entry.description,
    },
    ...prev.auditLogs,
  ];

  const pushNotif = (
    prev: BackupRecoveryState,
    event: string,
    message: string,
    severity: 'Info' | 'Warning' | 'Critical'
  ) => {
    const rule = prev.notificationRules.find((r) =>
      r.event.toLowerCase().includes(event.toLowerCase())
    );
    const channels: string[] = [];
    if (!rule || rule.adminDashboard) channels.push('Admin Dashboard');
    if (rule?.email) channels.push('Email');
    if (rule?.sms) channels.push('SMS');
    if (!rule || rule.internalSystem) channels.push('Internal System');
    return [
      {
        id: `nl-${Date.now()}`,
        event,
        message,
        severity,
        channels,
        timestamp: nowTimestamp(),
        read: false,
      },
      ...prev.notificationLogs.slice(0, 29),
    ];
  };

  /* ---------------- Actions ---------------- */
  const handleCreateBackup = async (payload: {
    name: string;
    type: BackupType;
    storageId: string;
    retentionCategory: BackupJobRecord['retentionCategory'];
    notes?: string;
  }) => {
    const storage =
      state.storageNodes.find((s) => s.id === payload.storageId) || state.storageNodes[0];
    const realJson = createBackupSnapshot(payload.name);
    const sha256 = await computeSha256(realJson);
    const ts = nowTimestamp();
    const dateStr = ts.slice(0, 10);
    const newId = `BKP-${dateStr.replace(/-/g, '')}-${String(state.backups.length + 1).padStart(
      2,
      '0'
    )}`;
    const estMb =
      payload.type === 'Configuration Backup'
        ? 22
        : payload.type === 'Incremental Backup'
        ? 190
        : payload.type === 'Differential Backup'
        ? 620
        : payload.type === 'File & Document Backup'
        ? 6910
        : payload.type === 'Complete System Backup'
        ? 9880
        : 2450;

    const record: BackupJobRecord = {
      id: newId,
      name: payload.name,
      type: payload.type,
      sizeMb: estMb,
      location: storage?.name || 'AWS S3 Vault (Production)',
      storageId: storage?.id || 'stg-s3',
      startTime: ts,
      completionTime: ts,
      durationSec: payload.type === 'Configuration Backup' ? 19 : 148,
      createdDate: dateStr,
      status: 'Success',
      createdBy: currentUser?.name || 'Admin',
      verificationStatus: 'Verified',
      checksumSha256: sha256,
      encrypted: state.securitySettings.aes256Encryption,
      encryptionAlgorithm: state.securitySettings.aes256Encryption ? 'AES-256-GCM' : 'None',
      tablesIncluded: payload.type === 'File & Document Backup' ? 0 : 22,
      filesIncluded:
        payload.type === 'File & Document Backup' || payload.type === 'Complete System Backup'
          ? 48220
          : 0,
      notes: payload.notes,
      hasRealSnapshot: true,
      retentionCategory: payload.retentionCategory,
      verificationChecks: DEFAULT_VERIFICATION_CHECKS(true),
    };

    setState((prev) => ({
      ...prev,
      backups: [record, ...prev.backups],
      lastDbBackupAt:
        payload.type !== 'File & Document Backup' ? ts : prev.lastDbBackupAt,
      lastFileBackupAt:
        payload.type === 'File & Document Backup' || payload.type === 'Complete System Backup'
          ? ts
          : prev.lastFileBackupAt,
      activitySeries: prev.activitySeries.map((pt, i, arr) =>
        i === arr.length - 1
          ? {...pt, success: pt.success + 1, sizeGb: Number((pt.sizeGb + estMb / 1024).toFixed(1))}
          : pt
      ),
      auditLogs: pushAudit(prev, {
        actionType: 'Backup Created',
        backupId: record.id,
        previousStatus: '—',
        newStatus: 'Success (Verified)',
        description: `Created ${record.type} "${record.name}" stored in ${record.location}.`,
      }),
      notificationLogs: pushNotif(
        prev,
        'Backup completed successfully',
        `${record.id} (${record.name}) completed and passed SHA-256 verification.`,
        'Info'
      ),
    }));
  };

  const handleVerifyBackup = (backupId: string) => {
    const target = state.backups.find((b) => b.id === backupId);
    if (!target) return;
    const isActuallyBroken = target.status === 'Failed';
    const nextStatus = isActuallyBroken ? 'Verification Failed' : 'Verified';

    setState((prev) => ({
      ...prev,
      backups: prev.backups.map((b) =>
        b.id === backupId
          ? {
              ...b,
              verificationStatus: nextStatus,
              verificationChecks: DEFAULT_VERIFICATION_CHECKS(true, isActuallyBroken ? 2 : -1),
            }
          : b
      ),
      auditLogs: pushAudit(prev, {
        actionType: isActuallyBroken ? 'Verification Failed' : 'Backup Verified',
        backupId,
        previousStatus: target.verificationStatus,
        newStatus: nextStatus,
        description: isActuallyBroken
          ? `8-point verification flagged checksum mismatch on ${backupId}.`
          : `All 8 integrity verification checks passed for ${backupId}.`,
      }),
      notificationLogs: pushNotif(
        prev,
        isActuallyBroken ? 'Backup verification failed' : 'Backup completed successfully',
        isActuallyBroken
          ? `${backupId} failed checksum validation during manual re-verification.`
          : `${backupId} passed all 8 integrity checks.`,
        isActuallyBroken ? 'Critical' : 'Info'
      ),
    }));
    notify(
      isActuallyBroken
        ? `${backupId} failed verification — check checksum error`
        : `${backupId} passed all 8 integrity checks`,
      isActuallyBroken ? 'warning' : 'success'
    );
  };

  const handleDownloadBackup = (backup: BackupJobRecord) => {
    const json = createBackupSnapshot(backup.name);
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${backup.id.toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setState((prev) => ({
      ...prev,
      auditLogs: pushAudit(prev, {
        actionType: 'Backup Downloaded',
        backupId: backup.id,
        previousStatus: backup.status,
        newStatus: 'Downloaded',
        description: `Downloaded encrypted JSON archive for ${backup.id}.`,
      }),
    }));
  };

  const handleDeleteBackup = (backup: BackupJobRecord) => {
    setState((prev) => ({
      ...prev,
      backups: prev.backups.filter((b) => b.id !== backup.id),
      auditLogs: pushAudit(prev, {
        actionType: 'Backup Deleted',
        backupId: backup.id,
        previousStatus: backup.status,
        newStatus: 'Deleted',
        description: `Deleted backup archive ${backup.id} (${backup.name}) with typed confirmation.`,
      }),
    }));
    notify(`Deleted backup ${backup.id}`, 'warning');
  };

  const handleImportSnapshot = (jsonPayload: string, fileName: string) => {
    const res = restoreBackupSnapshot(jsonPayload);
    if (!res.ok) {
      notify(res.error || 'Failed to restore JSON snapshot', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      auditLogs: pushAudit(prev, {
        actionType: 'Backup Restored',
        backupId: fileName,
        previousStatus: 'Active',
        newStatus: 'Restored',
        description: `Restored live workspace state from uploaded snapshot file ${fileName}.`,
      }),
    }));
  };

  const handleCompleteRestore = (payload: {
    backup: BackupJobRecord;
    recoveryType: RecoveryType;
    destination: string;
    notes: string;
    maintenanceWindow: boolean;
  }) => {
    const ts = nowTimestamp();
    const recId = `REC-${ts.slice(0, 10).replace(/-/g, '')}-${String(
      state.recoveryJobs.length + 1
    ).padStart(2, '0')}`;
    setState((prev) => ({
      ...prev,
      recoveryJobs: [
        {
          id: recId,
          backupId: payload.backup.id,
          type: payload.recoveryType,
          recoveryDate: ts.slice(0, 10),
          startTime: ts.slice(11),
          completionTime: ts.slice(11),
          status: 'Completed',
          performedBy: currentUser?.name || 'Admin',
          destination: payload.destination,
          notes: payload.notes,
        },
        ...prev.recoveryJobs,
      ],
      auditLogs: pushAudit(prev, {
        actionType: 'Recovery Completed',
        backupId: payload.backup.id,
        recoveryId: recId,
        previousStatus: 'In Progress',
        newStatus: 'Completed',
        description: `Executed ${payload.recoveryType} from ${payload.backup.id} to ${payload.destination}.`,
      }),
      notificationLogs: pushNotif(
        prev,
        'Recovery completed',
        `${recId} completed successfully into ${payload.destination}.`,
        'Info'
      ),
    }));
    notify(`Recovery ${recId} completed & validated`, 'success');
  };

  const handleExecutePitr = (payload: {
    backupId: string;
    date: string;
    time: string;
    timeZone: string;
    destination: string;
    notes: string;
  }) => {
    const ts = nowTimestamp();
    const recId = `REC-PITR-${Date.now().toString().slice(-4)}`;
    setState((prev) => ({
      ...prev,
      recoveryJobs: [
        {
          id: recId,
          backupId: payload.backupId,
          type: 'Point-in-Time Recovery',
          recoveryDate: ts.slice(0, 10),
          startTime: ts.slice(11),
          completionTime: ts.slice(11),
          status: 'Completed',
          performedBy: currentUser?.name || 'Admin',
          destination: payload.destination,
          pointInTimeTarget: `${payload.date} ${payload.time} (${payload.timeZone})`,
          notes: payload.notes || 'WAL replay completed cleanly to target timestamp.',
        },
        ...prev.recoveryJobs,
      ],
      auditLogs: pushAudit(prev, {
        actionType: 'Recovery Initiated',
        backupId: payload.backupId,
        recoveryId: recId,
        previousStatus: 'Standby',
        newStatus: 'Completed',
        description: `Point-in-Time Recovery replayed to ${payload.date} ${payload.time} ${payload.timeZone}.`,
      }),
      notificationLogs: pushNotif(
        prev,
        'Recovery completed',
        `PITR ${recId} restored to ${payload.date} ${payload.time} (${payload.destination}).`,
        'Info'
      ),
    }));
    notify(`Point-in-Time Recovery ${recId} completed`, 'success');
    navigateTab('recovery');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin Console · Business Continuity & Disaster Recovery"
        title="Backup & Recovery Dashboard"
        subtitle="Manage encrypted database and document backups, automated schedules, 8-point integrity verification, Point-in-Time Recovery, and Disaster Recovery playbooks."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 rounded-lg">
              Role: {currentUser?.role}
            </span>
            <button
              type="button"
              onClick={() =>
                handleCreateBackup({
                  name: `Manual Full DB Snapshot (${new Date().toISOString().slice(0, 10)})`,
                  type: 'Full Database Backup',
                  storageId: state.storageNodes[2]?.id || 'stg-s3',
                  retentionCategory: 'Daily',
                })
              }
              className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              + Create Backup
            </button>
          </div>
        }
      />

      {!hideTabBar && (
        <div className="bg-white border border-slate-200 rounded-xl px-2 pt-2 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <BackupOverviewTab
          state={state}
          onNavigate={navigateTab}
          onVerify={handleVerifyBackup}
          onOpenRestore={(b) => setRestoreTarget({backup: b, type: 'Full Database Recovery'})}
          onCreateQuickBackup={() =>
            handleCreateBackup({
              name: `Quick Manual Backup (${new Date().toISOString().slice(0, 10)})`,
              type: 'Full Database Backup',
              storageId: state.storageNodes[2]?.id || 'stg-s3',
              retentionCategory: 'Daily',
            })
          }
        />
      )}

      {(activeTab === 'backups' || activeTab === 'history') && (
        <BackupListTab
          mode={activeTab === 'history' ? 'history' : 'manage'}
          backups={state.backups}
          storageNodes={state.storageNodes}
          onCreateBackup={handleCreateBackup}
          onVerify={handleVerifyBackup}
          onDownload={handleDownloadBackup}
          onDelete={handleDeleteBackup}
          onOpenRestore={(b) => setRestoreTarget({backup: b, type: 'Full Database Recovery'})}
          onImportSnapshot={handleImportSnapshot}
        />
      )}

      {activeTab === 'schedules' && (
        <BackupSchedulesTab
          schedules={state.schedules}
          storageNodes={state.storageNodes}
          onSaveSchedule={(sch: BackupScheduleRecord, isNew: boolean) => {
            setState((prev) => ({
              ...prev,
              schedules: isNew
                ? [sch, ...prev.schedules]
                : prev.schedules.map((s) => (s.id === sch.id ? sch : s)),
              auditLogs: pushAudit(prev, {
                actionType: 'Schedule Updated',
                previousStatus: isNew ? '—' : 'Configured',
                newStatus: `${sch.frequency} (${sch.enabled ? 'Enabled' : 'Paused'})`,
                description: `${isNew ? 'Created' : 'Updated'} schedule "${sch.name}" targeting ${sch.storageDestination}.`,
              }),
            }));
            notify('Backup schedule saved', 'success');
          }}
          onToggleSchedule={(id) => {
            setState((prev) => ({
              ...prev,
              schedules: prev.schedules.map((s) =>
                s.id === id ? {...s, enabled: !s.enabled} : s
              ),
            }));
          }}
          onDeleteSchedule={(id) => {
            setState((prev) => ({
              ...prev,
              schedules: prev.schedules.filter((s) => s.id !== id),
            }));
            notify('Backup schedule removed', 'info');
          }}
          onRunNow={(sch) =>
            handleCreateBackup({
              name: `Scheduled Trigger: ${sch.name}`,
              type: sch.type,
              storageId:
                state.storageNodes.find((n) => n.name === sch.storageDestination)?.id ||
                state.storageNodes[0].id,
              retentionCategory: 'Daily',
            })
          }
        />
      )}

      {activeTab === 'database' && (
        <DatabaseBackupTab
          liveCounts={liveCounts}
          lastDbBackupAt={state.lastDbBackupAt}
          onRunDatabaseBackup={() =>
            handleCreateBackup({
              name: '9-Step Full Database Backup (22 Tables)',
              type: 'Full Database Backup',
              storageId: state.storageNodes[2]?.id || 'stg-s3',
              retentionCategory: 'Daily',
            })
          }
        />
      )}

      {activeTab === 'files' && (
        <FileDocumentBackupTab
          categories={state.documentCategories}
          onToggleAutoSync={(id) =>
            setState((prev) => ({
              ...prev,
              documentCategories: prev.documentCategories.map((c) =>
                c.id === id ? {...c, autoSync: !c.autoSync} : c
              ),
            }))
          }
          onScanDuplicates={() =>
            notify(
              `Duplicate scan complete: ${state.documentCategories.reduce(
                (a, c) => a + c.duplicatesFound,
                0
              )} duplicate files indexed`,
              'info'
            )
          }
          onScanMissing={() =>
            notify(
              `Missing file check complete: ${state.documentCategories.reduce(
                (a, c) => a + c.missingFound,
                0
              )} missing files found in Placement Documents`,
              'warning'
            )
          }
          onVerifyCategory={(id) => {
            setState((prev) => ({
              ...prev,
              documentCategories: prev.documentCategories.map((c) =>
                c.id === id
                  ? {...c, integrityStatus: 'Verified', missingFound: 0, lastSynced: nowTimestamp()}
                  : c
              ),
            }));
            notify('Document category integrity verified & synced', 'success');
          }}
          onSyncAllFiles={() =>
            handleCreateBackup({
              name: 'Full Document & Attachment Vault Sync',
              type: 'File & Document Backup',
              storageId: state.storageNodes[3]?.id || 'stg-gcs',
              retentionCategory: 'Daily',
            })
          }
        />
      )}

      {(activeTab === 'storage' || activeTab === 'storage-history') && (
        <div className="space-y-6">
          <BackupStorageTab
            storageNodes={state.storageNodes}
            onSaveStorage={(node: BackupStorageNode, isNew: boolean) => {
              setState((prev) => ({
                ...prev,
                storageNodes: isNew
                  ? [...prev.storageNodes, node]
                  : prev.storageNodes.map((s) => (s.id === node.id ? node : s)),
                auditLogs: pushAudit(prev, {
                  actionType: 'Storage Settings Updated',
                  previousStatus: isNew ? '—' : 'Configured',
                  newStatus: node.connectionStatus,
                  description: `${isNew ? 'Added' : 'Updated'} storage node "${node.name}" (${node.provider}).`,
                }),
              }));
              notify('Storage destination saved', 'success');
            }}
            onTestConnection={(id) => {
              setState((prev) => ({
                ...prev,
                storageNodes: prev.storageNodes.map((s) =>
                  s.id === id ? {...s, connectionStatus: 'Connected'} : s
                ),
              }));
              notify('Storage TLS connection test passed', 'success');
            }}
            onSyncNode={(id) => {
              const ts = nowTimestamp();
              setState((prev) => ({
                ...prev,
                storageNodes: prev.storageNodes.map((s) =>
                  s.id === id ? {...s, lastSync: ts, connectionStatus: 'Connected'} : s
                ),
              }));
              notify('Storage node synchronized successfully', 'success');
            }}
          />
          {activeTab === 'storage-history' && (
            <BackupListTab
              mode="history"
              backups={state.backups}
              storageNodes={state.storageNodes}
              onCreateBackup={handleCreateBackup}
              onVerify={handleVerifyBackup}
              onDownload={handleDownloadBackup}
              onDelete={handleDeleteBackup}
              onOpenRestore={(b) => setRestoreTarget({backup: b, type: 'Full Database Recovery'})}
              onImportSnapshot={handleImportSnapshot}
            />
          )}
        </div>
      )}

      {activeTab === 'verification' && (
        <BackupVerificationTab
          backups={state.backups}
          testRestoreSchedule={state.testRestoreSchedule}
          onRunVerification={handleVerifyBackup}
          onUpdateTestSchedule={(next) => {
            setState((prev) => ({...prev, testRestoreSchedule: next}));
            notify('Isolated test restore schedule updated', 'success');
          }}
          onRunTestRestore={() => {
            const ts = nowTimestamp().slice(0, 10);
            setState((prev) => ({
              ...prev,
              testRestoreSchedule: {
                ...prev.testRestoreSchedule,
                lastTestDate: ts,
                lastTestResult: 'Passed',
              },
              auditLogs: pushAudit(prev, {
                actionType: 'Test Restore Passed',
                newStatus: 'Passed',
                description: `Isolated sandbox test restore completed cleanly in ${prev.testRestoreSchedule.environment}.`,
              }),
            }));
            notify('Isolated test restore passed all validation checks', 'success');
          }}
        />
      )}

      {activeTab === 'recovery' && (
        <DataRecoveryTab
          backups={state.backups}
          recoveryJobs={state.recoveryJobs}
          onStartRecovery={(backup, type) => setRestoreTarget({backup, type})}
          onOpenPitr={() => navigateTab('pitr')}
        />
      )}

      {activeTab === 'pitr' && (
        <PointInTimeRecoveryTab backups={state.backups} onExecutePitr={handleExecutePitr} />
      )}

      {activeTab === 'disaster-recovery' && (
        <DisasterRecoveryTab
          activeDrIncident={state.activeDrIncident}
          onActivateDr={(scenarioId, simulationMode) => {
            const sc = DISASTER_RECOVERY_SCENARIOS.find((s) => s.id === scenarioId);
            setState((prev) => ({
              ...prev,
              activeDrIncident: {
                scenarioId,
                startedAt: nowTimestamp(),
                simulationMode,
                completedSteps: [0, 1],
              },
              auditLogs: pushAudit(prev, {
                actionType: simulationMode ? 'DR Simulation Started' : 'Disaster Recovery Activated',
                newStatus: 'Active',
                description: `${simulationMode ? 'Simulated' : 'Activated'} DR playbook for ${sc?.title}.`,
              }),
              notificationLogs: pushNotif(
                prev,
                'Disaster recovery activated',
                `${simulationMode ? '[Simulation] ' : ''}DR Playbook launched for ${sc?.title}.`,
                'Critical'
              ),
            }));
            notify(
              `${simulationMode ? 'Simulation' : 'Emergency'} DR playbook activated`,
              'warning'
            );
          }}
          onToggleDrStep={(stepIndex) =>
            setState((prev) => {
              if (!prev.activeDrIncident) return prev;
              const exists = prev.activeDrIncident.completedSteps.includes(stepIndex);
              return {
                ...prev,
                activeDrIncident: {
                  ...prev.activeDrIncident,
                  completedSteps: exists
                    ? prev.activeDrIncident.completedSteps.filter((x) => x !== stepIndex)
                    : [...prev.activeDrIncident.completedSteps, stepIndex],
                },
              };
            })
          }
          onCloseDr={() => {
            setState((prev) => {
              if (!prev.activeDrIncident) return prev;
              const sc = DISASTER_RECOVERY_SCENARIOS.find(
                (s) => s.id === prev.activeDrIncident?.scenarioId
              );
              return {
                ...prev,
                activeDrIncident: null,
                auditLogs: pushAudit(prev, {
                  actionType: 'DR Report Generated',
                  previousStatus: 'Active',
                  newStatus: 'Resolved',
                  description: `Closed DR workflow for ${sc?.title} and generated recovery report.`,
                }),
              };
            });
            notify('Disaster recovery workflow closed & report generated', 'success');
          }}
        />
      )}

      {activeTab === 'notifications' && (
        <BackupNotificationsTab
          rules={state.notificationRules}
          logs={state.notificationLogs}
          onToggleChannel={(ruleId, channel) =>
            setState((prev) => ({
              ...prev,
              notificationRules: prev.notificationRules.map((r) =>
                r.id === ruleId ? {...r, [channel]: !r[channel]} : r
              ),
            }))
          }
          onMarkAllRead={() =>
            setState((prev) => ({
              ...prev,
              notificationLogs: prev.notificationLogs.map((l) => ({...l, read: true})),
            }))
          }
        />
      )}

      {activeTab === 'security' && (
        <BackupSecurityTab
          settings={state.securitySettings}
          onToggleSetting={(key: keyof BackupSecuritySettings) => {
            setState((prev) => ({
              ...prev,
              securitySettings: {...prev.securitySettings, [key]: !prev.securitySettings[key]},
              auditLogs: pushAudit(prev, {
                actionType: 'Security Control Updated',
                previousStatus: prev.securitySettings[key] ? 'Enabled' : 'Disabled',
                newStatus: prev.securitySettings[key] ? 'Disabled' : 'Enabled',
                description: `Toggled backup security control "${key}".`,
              }),
            }));
          }}
        />
      )}

      {activeTab === 'retention' && (
        <BackupRetentionTab
          policies={state.retentionPolicies}
          onUpdatePolicy={(id: string, patch: Partial<RetentionPolicyRule>) =>
            setState((prev) => ({
              ...prev,
              retentionPolicies: prev.retentionPolicies.map((p) =>
                p.id === id ? {...p, ...patch} : p
              ),
              auditLogs: pushAudit(prev, {
                actionType: 'Retention Policy Changed',
                newStatus: 'Updated',
                description: `Updated retention policy rule ${id}.`,
              }),
            }))
          }
          onRunPurgePreview={() =>
            notify('Retention audit complete: 0 archives eligible for purge today', 'info')
          }
        />
      )}

      {activeTab === 'audit' && <BackupAuditLogsTab logs={state.auditLogs} />}

      {activeTab === 'permissions' && (
        <BackupPermissionsTab
          activeRolePreview={rolePreview}
          onChangeRolePreview={setRolePreview}
        />
      )}

      {activeTab === 'architecture' && <BackupArchitectureSpecTab />}

      <RestoreBackupWizardModal
        backup={restoreTarget?.backup || null}
        initialType={restoreTarget?.type || 'Full Database Recovery'}
        onClose={() => setRestoreTarget(null)}
        onCompleteRestore={handleCompleteRestore}
      />
    </div>
  );
}
