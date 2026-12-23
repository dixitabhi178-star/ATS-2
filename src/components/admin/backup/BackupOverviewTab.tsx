import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  FileArchive,
  HardDrive,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  BackupJobRecord,
  BackupRecoveryState,
  BackupTabId,
} from '../../../types/backupRecovery';
import {formatSizeMb, StatusBadge} from './backupUiUtils';

export function BackupOverviewTab({
  state,
  onNavigate,
  onOpenRestore,
  onVerify,
  onCreateQuickBackup,
}: {
  state: BackupRecoveryState;
  onNavigate: (tab: BackupTabId) => void;
  onOpenRestore: (backup: BackupJobRecord) => void;
  onVerify: (backupId: string) => void;
  onCreateQuickBackup: () => void;
}) {
  const [chartWindow, setChartWindow] = useState<'7d' | '14d'>('14d');

  const stats = useMemo(() => {
    const total = state.backups.length;
    const successful = state.backups.filter((b) => b.status === 'Success').length;
    const failed = state.backups.filter((b) => b.status === 'Failed').length;
    const verified = state.backups.filter(
      (b) => b.verificationStatus === 'Verified'
    ).length;
    const totalUsedGb = state.storageNodes.reduce((acc, s) => acc + s.usedGb, 0);
    const totalCapGb = state.storageNodes.reduce(
      (acc, s) => acc + s.usedGb + s.availableGb,
      0
    );
    const enabledSchedules = state.schedules.filter((s) => s.enabled);
    const nextScheduled =
      enabledSchedules.length > 0 ? enabledSchedules[0].nextRun : 'None Scheduled';
    const lastBackup = state.backups[0]?.completionTime || 'No Backups Yet';
    const dbBackupsOk = state.backups.find(
      (b) =>
        b.type === 'Full Database Backup' || b.type === 'Incremental Backup'
    );
    const fileBackupsOk = state.backups.find(
      (b) => b.type === 'File & Document Backup'
    );
    return {
      total,
      successful,
      failed,
      verified,
      totalUsedGb,
      totalCapGb,
      storagePct: totalCapGb > 0 ? Math.round((totalUsedGb / totalCapGb) * 100) : 0,
      nextScheduled,
      lastBackup,
      dbStatus: dbBackupsOk?.status === 'Success' ? 'Healthy' : 'Attention',
      fileStatus: fileBackupsOk?.status === 'Success' ? 'Synced' : 'Attention',
    };
  }, [state]);

  const series = useMemo(() => {
    return chartWindow === '7d'
      ? state.activitySeries.slice(-7)
      : state.activitySeries;
  }, [state.activitySeries, chartWindow]);

  const maxBar = Math.max(10, ...series.map((p) => p.success + p.failed));
  const failedAlerts = state.backups.filter(
    (b) => b.status === 'Failed' || b.verificationStatus === 'Verification Failed'
  );
  const degradedStorage = state.storageNodes.filter(
    (s) => s.connectionStatus !== 'Connected'
  );
  const lastRecovery = state.recoveryJobs[0];

  const kpiCards = [
    {
      label: 'Total Backups',
      value: stats.total.toLocaleString(),
      sub: `${stats.verified} verified archives`,
      icon: Database,
      tone: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Successful Backups',
      value: stats.successful.toLocaleString(),
      sub: `${
        stats.total > 0 ? Math.round((stats.successful / stats.total) * 100) : 0
      }% success rate`,
      icon: CheckCircle2,
      tone: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Failed Backups',
      value: stats.failed.toLocaleString(),
      sub: stats.failed > 0 ? 'Action required' : 'Zero active failures',
      icon: XCircle,
      tone:
        stats.failed > 0
          ? 'text-rose-600 bg-rose-50'
          : 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Last Backup Date & Time',
      value: stats.lastBackup.split(' ')[1] || stats.lastBackup,
      sub: stats.lastBackup.split(' ')[0] || 'Today',
      icon: Clock,
      tone: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Next Scheduled Backup',
      value: stats.nextScheduled.split(' ')[1] || '18:00',
      sub: stats.nextScheduled,
      icon: RefreshCw,
      tone: 'text-sky-600 bg-sky-50',
    },
    {
      label: 'Total Backup Storage',
      value: `${(stats.totalUsedGb / 1024).toFixed(2)} TB`,
      sub: `${stats.storagePct}% of ${(stats.totalCapGb / 1024).toFixed(1)} TB pool`,
      icon: HardDrive,
      tone: 'text-violet-600 bg-violet-50',
    },
    {
      label: 'Database Backup Status',
      value: stats.dbStatus,
      sub: `Last: ${state.lastDbBackupAt}`,
      icon: ShieldCheck,
      tone:
        stats.dbStatus === 'Healthy'
          ? 'text-emerald-600 bg-emerald-50'
          : 'text-amber-600 bg-amber-50',
    },
    {
      label: 'File Storage Backup Status',
      value: stats.fileStatus,
      sub: `Last: ${state.lastFileBackupAt}`,
      icon: FileArchive,
      tone:
        stats.fileStatus === 'Synced'
          ? 'text-teal-600 bg-teal-50'
          : 'text-amber-600 bg-amber-50',
    },
  ];

  const securityScore = useMemo(() => {
    const vals = Object.values(state.securitySettings);
    const active = vals.filter(Boolean).length;
    return {active, total: vals.length, pct: Math.round((active / vals.length) * 100)};
  }, [state.securitySettings]);

  return (
    <div className="space-y-5">
      {/* Failed Backup Alerts Banner */}
      {(failedAlerts.length > 0 || degradedStorage.length > 0) && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-bold text-rose-900">
                Failed Backup Alerts ({failedAlerts.length + degradedStorage.length})
              </div>
              {failedAlerts.slice(0, 2).map((b) => (
                <p key={b.id} className="text-rose-800">
                  <span className="font-mono font-semibold">{b.id}</span> ({b.name}):{' '}
                  {b.errorMessage || 'Verification checksum mismatch detected.'}
                </p>
              ))}
              {degradedStorage.slice(0, 1).map((s) => (
                <p key={s.id} className="text-rose-800">
                  Storage node <span className="font-semibold">{s.name}</span> is reporting{' '}
                  {s.connectionStatus} status.
                </p>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('verification')}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-rose-300 text-rose-700 rounded-lg hover:bg-rose-100/50"
            >
              Inspect Verification
            </button>
            <button
              type="button"
              onClick={() => onNavigate('storage')}
              className="px-3 py-1.5 text-xs font-semibold bg-rose-600 text-white rounded-lg hover:bg-rose-700"
            >
              Check Storage
            </button>
          </div>
        </div>
      )}

      {/* 8 Dashboard Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
                <p className="text-xl font-bold text-slate-900 mt-1 tabular-nums truncate">
                  {card.value}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">{card.sub}</p>
              </div>
              <div className={`p-2 rounded-lg shrink-0 ${card.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Activity Graph + Storage Usage */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Backup Activity Graph */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Backup Activity Graph</h3>
              <p className="text-[11px] text-slate-500">
                Daily successful vs failed backup executions across all schedulers
              </p>
            </div>
            <div className="inline-flex border border-slate-200 rounded-lg overflow-hidden text-[11px] font-semibold">
              {(['7d', '14d'] as const).map((win) => (
                <button
                  key={win}
                  type="button"
                  onClick={() => setChartWindow(win)}
                  className={`px-3 py-1 transition-colors ${
                    chartWindow === win
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Last {win === '7d' ? '7' : '14'} Days
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-end gap-2 h-48 pt-4 pb-2 border-b border-slate-200">
            {series.map((pt) => {
              const total = pt.success + pt.failed;
              const okPct = Math.round((pt.success / maxBar) * 100);
              const failPct = Math.round((pt.failed / maxBar) * 100);
              return (
                <div
                  key={pt.date}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 pointer-events-none absolute -top-11 bg-slate-900 text-white text-[10px] px-2 py-1 rounded-md whitespace-nowrap z-10 transition-opacity shadow-md">
                    {pt.label}: {pt.success} ok · {pt.failed} failed ({pt.sizeGb} GB)
                  </div>
                  <div className="w-full max-w-[34px] flex flex-col justify-end h-full gap-0.5">
                    {pt.failed > 0 && (
                      <div
                        className="w-full bg-rose-500 rounded-t-sm transition-all"
                        style={{height: `${Math.max(failPct, 6)}%`}}
                      />
                    )}
                    <div
                      className={`w-full bg-blue-600 transition-all group-hover:bg-blue-700 ${
                        pt.failed > 0 ? 'rounded-b-sm' : 'rounded-t-sm'
                      }`}
                      style={{height: `${Math.max(okPct, total > 0 ? 6 : 0)}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 pt-2">
            {series.map((pt, idx) => (
              <span
                key={pt.date}
                className={`flex-1 text-center text-[10px] text-slate-500 truncate ${
                  chartWindow === '14d' && idx % 2 === 1 ? 'hidden sm:block' : ''
                }`}
              >
                {pt.label.replace('Dec ', 'D')}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" /> Successful Jobs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Failed Jobs
            </span>
          </div>
        </div>

        {/* Backup Storage Usage */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Backup Storage Usage</h3>
              <p className="text-[11px] text-slate-500">Multi-region capacity breakdown</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('storage')}
              className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="space-y-3 flex-1">
            {state.storageNodes.map((node) => {
              const total = node.usedGb + node.availableGb;
              const pct = total > 0 ? Math.round((node.usedGb / total) * 100) : 0;
              return (
                <div key={node.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-medium text-slate-800 truncate">{node.name}</span>
                    <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                      {node.usedGb} / {total} GB
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        node.connectionStatus !== 'Connected'
                          ? 'bg-amber-500'
                          : pct > 80
                          ? 'bg-rose-500'
                          : 'bg-blue-600'
                      }`}
                      style={{width: `${Math.min(100, pct)}%`}}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Health Status + Recovery Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Backup Health Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Backup Health Status</h3>
            <StatusBadge label={failedAlerts.length > 0 ? 'Warning' : 'Verified'} />
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Encryption &amp; Security Controls</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {securityScore.active} / {securityScore.total} Active ({securityScore.pct}%)
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Automatic Schedules Running</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {state.schedules.filter((s) => s.enabled).length} / {state.schedules.length} Enabled
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Immutable WORM Vaults</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {state.storageNodes.filter((s) => s.immutable).length} Destinations
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Isolated Test Restore</span>
              <StatusBadge label={state.testRestoreSchedule.lastTestResult} />
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <span className="text-slate-600">Document Integrity Issues</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {state.documentCategories.reduce((acc, c) => acc + c.missingFound, 0)} missing ·{' '}
                {state.documentCategories.reduce((acc, c) => acc + c.duplicatesFound, 0)} dupes
              </span>
            </div>
          </div>
        </div>

        {/* Recovery Status */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Recovery Status &amp; Readiness</h3>
            <StatusBadge
              label={state.activeDrIncident ? 'Critical' : 'Protected'}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Target RTO</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">15 mins</p>
              <p className="text-[10px] text-slate-500">Primary failover zone</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-[11px] text-slate-500">Target RPO</p>
              <p className="text-lg font-bold text-slate-900 tabular-nums">5 mins</p>
              <p className="text-[10px] text-slate-500">Continuous WAL streaming</p>
            </div>
          </div>
          <div className="text-xs space-y-2 pt-1">
            {lastRecovery ? (
              <div className="border border-slate-200 rounded-lg p-3 flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900">
                    Last Recovery: {lastRecovery.id}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {lastRecovery.type} · {lastRecovery.recoveryDate} · {lastRecovery.destination}
                  </div>
                </div>
                <StatusBadge label={lastRecovery.status} />
              </div>
            ) : (
              <p className="text-slate-500">No recoveries recorded yet.</p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('recovery')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Recovery Console
              </button>
              <button
                type="button"
                onClick={() => onNavigate('pitr')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-800 rounded-lg hover:bg-slate-50"
              >
                Point-in-Time Recovery
              </button>
              <button
                type="button"
                onClick={() => onNavigate('disaster-recovery')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-rose-50 border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-100"
              >
                DR Plan
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Backup History */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recent Backup History</h3>
            <p className="text-[11px] text-slate-500">
              Latest backup snapshots with verification and restore shortcuts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCreateQuickBackup}
              className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              + Create Backup
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              View All History
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[780px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5">Backup ID</th>
                <th className="py-3 px-4">Name &amp; Type</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Storage</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.backups.slice(0, 6).map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                    {b.id}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{b.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {b.type} · {b.completionTime}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                    {formatSizeMb(b.sizeMb)}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{b.location}</td>
                  <td className="py-3 px-4">
                    <StatusBadge label={b.status} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge label={b.verificationStatus} />
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap space-x-1.5">
                    {b.verificationStatus !== 'Verified' && (
                      <button
                        type="button"
                        onClick={() => onVerify(b.id)}
                        className="px-2 py-1 text-[11px] font-semibold border border-slate-200 rounded-md hover:bg-slate-100 text-slate-700"
                      >
                        Verify
                      </button>
                    )}
                    {b.status === 'Success' && b.verificationStatus === 'Verified' && (
                      <button
                        type="button"
                        onClick={() => onOpenRestore(b)}
                        className="px-2 py-1 text-[11px] font-semibold bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 text-blue-700"
                      >
                        Restore
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
