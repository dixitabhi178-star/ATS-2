import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Database,
  FileWarning,
  FlaskConical,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  BackupJobRecord,
  BackupRecoveryState,
  RecoveryJobRecord,
  RecoveryType,
} from '../../../types/backupRecovery';
import {
  DISASTER_RECOVERY_SCENARIOS,
  DISASTER_RECOVERY_WORKFLOW_STEPS,
  RESTORE_WORKFLOW_STEPS,
} from '../../../data/backupRecoveryDefaults';
import {Modal} from '../../shared/UIPrimitives';
import {
  bkInputCls,
  bkLabelCls,
  formatSizeMb,
  StatusBadge,
} from './backupUiUtils';

const RECOVERY_OPTIONS: {type: RecoveryType; desc: string}[] = [
  {type: 'Full Database Recovery', desc: 'Restore all 22 recruitment database tables from a verified snapshot.'},
  {type: 'Partial Database Recovery', desc: 'Recover selected tables (e.g., candidates, invoices, placements).'},
  {type: 'Document Recovery', desc: 'Restore resumes, offer letters, contracts, and client agreements.'},
  {type: 'Application Recovery', desc: 'Roll back application deployment binaries and runtime state.'},
  {type: 'Configuration Recovery', desc: 'Restore roles, permissions, mail settings, and policy flags.'},
  {type: 'Point-in-Time Recovery', desc: 'Replay WAL transaction logs up to a precise recovery timestamp.'},
];

/* =====================================================================
 * STEP 8: BACKUP VERIFICATION
 * ===================================================================== */
export function BackupVerificationTab({
  backups,
  testRestoreSchedule,
  onRunVerification,
  onUpdateTestSchedule,
  onRunTestRestore,
}: {
  backups: BackupJobRecord[];
  testRestoreSchedule: BackupRecoveryState['testRestoreSchedule'];
  onRunVerification: (backupId: string) => void;
  onUpdateTestSchedule: (next: BackupRecoveryState['testRestoreSchedule']) => void;
  onRunTestRestore: () => void;
}) {
  const [selectedId, setSelectedId] = useState(backups[0]?.id || '');
  const selected = backups.find((b) => b.id === selectedId) || backups[0];

  const counts = useMemo(
    () => ({
      verified: backups.filter((b) => b.verificationStatus === 'Verified').length,
      pending: backups.filter((b) => b.verificationStatus === 'Pending').length,
      inProgress: backups.filter((b) => b.verificationStatus === 'In Progress').length,
      failed: backups.filter((b) => b.verificationStatus === 'Verification Failed').length,
    }),
    [backups]
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Verified Backups</div>
          <div className="text-xl font-bold text-emerald-700 mt-1 tabular-nums">
            {counts.verified}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Pending Verification</div>
          <div className="text-xl font-bold text-amber-700 mt-1 tabular-nums">
            {counts.pending}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">In Progress</div>
          <div className="text-xl font-bold text-blue-700 mt-1 tabular-nums">
            {counts.inProgress}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Verification Failed</div>
          <div className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
            {counts.failed}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Select Backup + 8-Point Checklist */}
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                8-Point Backup Integrity Verification
              </h3>
              <p className="text-[11px] text-slate-500">
                A backup is never marked successful solely because a file exists.
              </p>
            </div>
            {selected && (
              <button
                type="button"
                onClick={() => onRunVerification(selected.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Run Integrity Check
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1">
              <label className={bkLabelCls}>Select Backup Archive</label>
              <select
                value={selected?.id || ''}
                onChange={(e) => setSelectedId(e.target.value)}
                className={bkInputCls}
              >
                {backups.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} — {b.name} ({b.verificationStatus})
                  </option>
                ))}
              </select>
            </div>
            {selected && (
              <div className="pt-4">
                <StatusBadge label={selected.verificationStatus} />
              </div>
            )}
          </div>

          {selected && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selected.verificationChecks.map((chk, idx) => (
                <div
                  key={chk.id}
                  className={`p-3 rounded-lg border text-xs flex items-start justify-between gap-2 ${
                    chk.status === 'Passed'
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : chk.status === 'Failed'
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">
                      {idx + 1}. {chk.label}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{chk.detail}</div>
                  </div>
                  <StatusBadge label={chk.status} />
                </div>
              ))}
            </div>
          )}

          {selected?.errorMessage && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs text-rose-800 flex items-start gap-2">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong>Failure Reason:</strong> {selected.errorMessage}
              </div>
            </div>
          )}
        </div>

        {/* Periodic Test Restore Scheduler */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-blue-600" /> Isolated Test Restores
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Schedule automated restore drills in an isolated sandbox environment.
            </p>
          </div>
          <div className="space-y-3 text-xs">
            <label className="flex items-center justify-between p-3 border border-slate-200 rounded-lg cursor-pointer">
              <span className="font-semibold text-slate-800">Enable Periodic Test Restore</span>
              <input
                type="checkbox"
                checked={testRestoreSchedule.enabled}
                onChange={(e) =>
                  onUpdateTestSchedule({...testRestoreSchedule, enabled: e.target.checked})
                }
              />
            </label>
            <div>
              <label className={bkLabelCls}>Test Frequency</label>
              <select
                value={testRestoreSchedule.frequency}
                onChange={(e) =>
                  onUpdateTestSchedule({
                    ...testRestoreSchedule,
                    frequency: e.target.value as BackupRecoveryState['testRestoreSchedule']['frequency'],
                  })
                }
                className={bkInputCls}
              >
                <option value="Weekly">Weekly</option>
                <option value="Bi-Weekly">Bi-Weekly</option>
                <option value="Monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className={bkLabelCls}>Sandbox Environment</label>
              <input
                value={testRestoreSchedule.environment}
                onChange={(e) =>
                  onUpdateTestSchedule({...testRestoreSchedule, environment: e.target.value})
                }
                className={bkInputCls}
              />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Last Test Date</span>
                <span className="font-mono font-semibold text-slate-800">
                  {testRestoreSchedule.lastTestDate}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Last Test Result</span>
                <StatusBadge label={testRestoreSchedule.lastTestResult} />
              </div>
            </div>
            <button
              type="button"
              onClick={onRunTestRestore}
              className="w-full py-2 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800"
            >
              Run Isolated Test Restore Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 9: DATA RECOVERY MANAGEMENT
 * ===================================================================== */
export function DataRecoveryTab({
  backups,
  recoveryJobs,
  onStartRecovery,
  onOpenPitr,
}: {
  backups: BackupJobRecord[];
  recoveryJobs: RecoveryJobRecord[];
  onStartRecovery: (backup: BackupJobRecord, type: RecoveryType) => void;
  onOpenPitr: () => void;
}) {
  const verifiedBackups = backups.filter(
    (b) => b.status === 'Success' && b.verificationStatus === 'Verified'
  );
  const latestVerified = verifiedBackups[0] || backups[0];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {RECOVERY_OPTIONS.map((opt) => (
          <div
            key={opt.type}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <h4 className="text-sm font-bold text-slate-900">{opt.type}</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">{opt.desc}</p>
            </div>
            <button
              type="button"
              disabled={!latestVerified}
              onClick={() => {
                if (opt.type === 'Point-in-Time Recovery') {
                  onOpenPitr();
                } else if (latestVerified) {
                  onStartRecovery(latestVerified, opt.type);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {opt.type === 'Point-in-Time Recovery' ? 'Open PITR Console' : 'Initiate Recovery'}
            </button>
          </div>
        ))}
      </div>

      {/* Recovery History Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold text-slate-900">
          Recovery Operation History ({recoveryJobs.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[960px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4">Recovery ID</th>
                <th className="py-3 px-4">Backup ID</th>
                <th className="py-3 px-4">Recovery Type</th>
                <th className="py-3 px-4">Date &amp; Window</th>
                <th className="py-3 px-4">Destination</th>
                <th className="py-3 px-4">Performed By</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recoveryJobs.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-900 whitespace-nowrap">
                    {r.id}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-blue-700 whitespace-nowrap">
                    {r.backupId}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                    {r.type}
                    {r.pointInTimeTarget && (
                      <div className="text-[10px] text-slate-500">
                        Target: {r.pointInTimeTarget}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 tabular-nums whitespace-nowrap text-slate-600">
                    <div>{r.recoveryDate}</div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {r.startTime} → {r.completionTime}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-slate-700">{r.destination}</td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{r.performedBy}</td>
                  <td className="py-3 px-4">
                    <StatusBadge label={r.status} />
                  </td>
                  <td className="py-3 px-4 text-slate-600 max-w-xs">{r.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 11: POINT-IN-TIME RECOVERY (PITR)
 * ===================================================================== */
export function PointInTimeRecoveryTab({
  backups,
  onExecutePitr,
}: {
  backups: BackupJobRecord[];
  onExecutePitr: (payload: {
    backupId: string;
    date: string;
    time: string;
    timeZone: string;
    destination: string;
    notes: string;
  }) => void;
}) {
  const anchorBackups = backups.filter(
    (b) =>
      b.status === 'Success' &&
      (b.type === 'Full Database Backup' || b.type === 'Complete System Backup')
  );
  const [backupId, setBackupId] = useState(
    anchorBackups.find((b) => b.name.includes('PITR'))?.id || anchorBackups[0]?.id || ''
  );
  const [date, setDate] = useState('2026-12-22');
  const [time, setTime] = useState('11:15');
  const [timeZone, setTimeZone] = useState('America/Los_Angeles');
  const [destination, setDestination] = useState('Staging Verification DB');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const timeToMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const pct = Math.min(100, Math.max(0, (timeToMinutes(time) / 1440) * 100));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed || !backupId) return;
    onExecutePitr({backupId, date, time, timeZone, destination, notes});
    setConfirmed(false);
    setNotes('');
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" /> Point-in-Time Recovery Timeline
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Example scenario: Last full backup at 12:00 AM · Failure at 11:30 AM · Desired recovery
            point at 11:15 AM. Requires continuous WAL transaction logging.
          </p>
        </div>

        {/* Visual Timeline */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="relative h-10 flex items-center">
            <div className="w-full h-2 bg-slate-200 rounded-full relative overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all"
                style={{width: `${pct}%`}}
              />
            </div>
            {/* Anchor 12:00 AM */}
            <div
              className="absolute -translate-x-1/2 flex flex-col items-center"
              style={{left: '1%'}}
            >
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 border-2 border-white shadow" />
            </div>
            {/* Failure Example 11:30 AM */}
            <div
              className="absolute -translate-x-1/2 flex flex-col items-center"
              style={{left: `${(690 / 1440) * 100}%`}}
              title="Example failure marker: 11:30 AM"
            >
              <span className="w-3.5 h-3.5 rounded-full bg-rose-600 border-2 border-white shadow" />
            </div>
            {/* Target marker */}
            <div
              className="absolute -translate-x-1/2 flex flex-col items-center"
              style={{left: `${pct}%`}}
            >
              <span className="w-4 h-4 rounded-full bg-blue-600 border-2 border-white shadow ring-4 ring-blue-500/20" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Full Backup Anchor
              (00:00)
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" /> Selected Target ({time}{' '}
              {timeZone.split('/').pop()})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" /> Sample Incident Marker
              (11:30)
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs pt-2">
          <div className="lg:col-span-2">
            <label className={bkLabelCls}>Select Full Backup Anchor</label>
            <select
              value={backupId}
              onChange={(e) => setBackupId(e.target.value)}
              className={bkInputCls}
            >
              {anchorBackups.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} — {b.name} ({b.completionTime})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={bkLabelCls}>Recovery Destination</label>
            <select
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className={bkInputCls}
            >
              <option value="Staging Verification DB">Staging Verification DB (Recommended)</option>
              <option value="Disaster Recovery Server">Disaster Recovery Server (us-west-2)</option>
              <option value="Production Primary DB">Production Primary DB (Requires Window)</option>
            </select>
          </div>
          <div>
            <label className={bkLabelCls}>Recovery Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={bkInputCls}
              required
            />
          </div>
          <div>
            <label className={bkLabelCls}>Recovery Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={bkInputCls}
              required
            />
          </div>
          <div>
            <label className={bkLabelCls}>Time Zone</label>
            <select
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className={bkInputCls}
            >
              <option value="America/Los_Angeles">America/Los_Angeles (PST)</option>
              <option value="America/Chicago">America/Chicago (CST)</option>
              <option value="America/New_York">America/New_York (EST)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className={bkLabelCls}>Recovery Notes / Incident Ticket</label>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Recovering candidate records deleted at 11:28 AM"
              className={bkInputCls}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer text-slate-800">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              <span className="font-semibold">
                I confirm Point-in-Time Recovery replay to {date} {time} ({timeZone}).
              </span>
            </label>
            <button
              type="submit"
              disabled={!confirmed || !backupId}
              className="px-4 py-2 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-40"
            >
              Confirm Recovery
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 12: DISASTER RECOVERY MANAGEMENT
 * ===================================================================== */
export function DisasterRecoveryTab({
  activeDrIncident,
  onActivateDr,
  onToggleDrStep,
  onCloseDr,
}: {
  activeDrIncident: BackupRecoveryState['activeDrIncident'];
  onActivateDr: (scenarioId: string, simulationMode: boolean) => void;
  onToggleDrStep: (stepIndex: number) => void;
  onCloseDr: () => void;
}) {
  const [simulationMode, setSimulationMode] = useState(true);
  const activeScenario = activeDrIncident
    ? DISASTER_RECOVERY_SCENARIOS.find((s) => s.id === activeDrIncident.scenarioId)
    : null;

  return (
    <div className="space-y-5">
      {/* Active Incident Banner */}
      {activeDrIncident && activeScenario ? (
        <div className="bg-white border-2 border-rose-500 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-bold text-rose-900">
                  {activeDrIncident.simulationMode ? '[SIMULATION] ' : '[LIVE EMERGENCY] '}
                  DR Playbook Active: {activeScenario.title}
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                Activated: {activeDrIncident.startedAt} · Target RTO: {activeScenario.rtoMinutes}m ·
                Progress: {activeDrIncident.completedSteps.length} /{' '}
                {DISASTER_RECOVERY_WORKFLOW_STEPS.length} steps
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseDr}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              Complete &amp; Generate Recovery Report
            </button>
          </div>

          <div className="w-full h-2 bg-rose-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-rose-600 transition-all"
              style={{
                width: `${Math.round(
                  (activeDrIncident.completedSteps.length /
                    DISASTER_RECOVERY_WORKFLOW_STEPS.length) *
                    100
                )}%`,
              }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {DISASTER_RECOVERY_WORKFLOW_STEPS.map((label, idx) => {
              const checked = activeDrIncident.completedSteps.includes(idx);
              return (
                <label
                  key={label}
                  className={`p-3 rounded-lg border flex items-start gap-2.5 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleDrStep(idx)}
                    className="mt-0.5"
                  />
                  <span>
                    <strong className="mr-1">{idx + 1}.</strong>
                    {label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-slate-900 text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Disaster Recovery Standby: Ready
            </div>
            <p className="text-xs text-slate-300">
              Select any failure scenario below to launch a guided 12-step failover drill or live
              emergency recovery workflow.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs bg-slate-800 border border-slate-700 px-3 py-2 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={simulationMode}
              onChange={(e) => setSimulationMode(e.target.checked)}
            />
            <span>Run in Safe Simulation Mode</span>
          </label>
        </div>
      )}

      {/* 7 Failure Scenarios */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {DISASTER_RECOVERY_SCENARIOS.map((sc) => (
          <div
            key={sc.id}
            className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileWarning
                    className={`w-4 h-4 shrink-0 ${
                      sc.severity === 'Critical' ? 'text-rose-600' : 'text-amber-600'
                    }`}
                  />
                  <h4 className="text-sm font-bold text-slate-900">{sc.title}</h4>
                </div>
                <StatusBadge label={sc.severity} />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{sc.description}</p>
              <div className="text-[11px] bg-slate-50 border border-slate-100 rounded-lg p-2.5 text-slate-700">
                <strong>Recommended Action:</strong> {sc.recommendedAction}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span>
                  RTO: <strong className="text-slate-800">{sc.rtoMinutes}m</strong> · RPO:{' '}
                  <strong className="text-slate-800">{sc.rpoMinutes}m</strong>
                </span>
                <span>Tested: {sc.lastTested}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onActivateDr(sc.id, simulationMode)}
              className={`w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg ${
                simulationMode
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              {simulationMode ? 'Start DR Simulation' : 'Activate Emergency DR'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =====================================================================
 * STEP 10: 15-STEP RESTORE BACKUP WIZARD MODAL
 * ===================================================================== */
export function RestoreBackupWizardModal({
  backup,
  initialType = 'Full Database Recovery',
  onClose,
  onCompleteRestore,
}: {
  backup: BackupJobRecord | null;
  initialType?: RecoveryType;
  onClose: () => void;
  onCompleteRestore: (payload: {
    backup: BackupJobRecord;
    recoveryType: RecoveryType;
    destination: string;
    notes: string;
    maintenanceWindow: boolean;
  }) => void;
}) {
  const [phase, setPhase] = useState<'confirm' | 'executing' | 'done'>('confirm');
  const [recoveryType, setRecoveryType] = useState<RecoveryType>(initialType);
  const [destination, setDestination] = useState('Staging Verification DB');
  const [maintenanceWindow, setMaintenanceWindow] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [notes, setNotes] = useState('');
  const [activeStep, setActiveStep] = useState(7);

  useEffect(() => {
    if (backup) {
      setPhase('confirm');
      setRecoveryType(initialType);
      setAuthorized(false);
      setNotes('');
      setActiveStep(7);
    }
  }, [backup, initialType]);

  useEffect(() => {
    if (phase !== 'executing' || !backup) return;
    if (activeStep >= RESTORE_WORKFLOW_STEPS.length) {
      setPhase('done');
      onCompleteRestore({
        backup,
        recoveryType,
        destination,
        notes: notes.trim() || 'Completed via 15-step guarded restore workflow.',
        maintenanceWindow,
      });
      return;
    }
    const timer = window.setTimeout(() => setActiveStep((s) => s + 1), 280);
    return () => window.clearTimeout(timer);
  }, [phase, activeStep, backup]);

  if (!backup) return null;

  return (
    <Modal
      open={Boolean(backup)}
      onClose={phase === 'executing' ? () => {} : onClose}
      title={`Restore Backup Wizard · ${backup.id}`}
      subtitle="15-step guarded restoration workflow with pre-restore snapshot & rollback verification"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 text-xs">
        {/* Backup Summary */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-[10px] text-slate-500">Archive</div>
            <div className="font-semibold text-slate-900 truncate">{backup.name}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Size</div>
            <div className="font-mono font-semibold text-slate-900">
              {formatSizeMb(backup.sizeMb)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Verification</div>
            <StatusBadge label={backup.verificationStatus} />
          </div>
          <div>
            <div className="text-[10px] text-slate-500">Pre-Restore Check</div>
            <StatusBadge label={backup.status === 'Success' ? 'Passed' : 'Warning'} />
          </div>
        </div>

        {phase === 'confirm' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={bkLabelCls}>Recovery Mode</label>
                <select
                  value={recoveryType}
                  onChange={(e) => setRecoveryType(e.target.value as RecoveryType)}
                  className={bkInputCls}
                >
                  {RECOVERY_OPTIONS.map((o) => (
                    <option key={o.type} value={o.type}>
                      {o.type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={bkLabelCls}>Target Environment</label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className={bkInputCls}
                >
                  <option value="Staging Verification DB">Staging Verification DB (Safe)</option>
                  <option value="Disaster Recovery Server">Disaster Recovery Server</option>
                  <option value="Production Primary DB">Production Primary DB</option>
                </select>
              </div>
            </div>
            <div>
              <label className={bkLabelCls}>Restoration Notes &amp; Rollback Plan</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ticket reference and reason for restore"
                className={bkInputCls}
              />
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" /> Production Safeguard Notice
              </div>
              <p className="text-[11px]">
                A pre-restore snapshot will automatically be captured before Step 9 begins.
                Production restores require explicit Admin authorization and a maintenance window.
              </p>
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={maintenanceWindow}
                  onChange={(e) => setMaintenanceWindow(e.target.checked)}
                />
                <span>Maintenance window active / traffic paused</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={authorized}
                  onChange={(e) => setAuthorized(e.target.checked)}
                />
                <span className="font-semibold">
                  I explicitly authorize restoring {backup.id} to {destination}.
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!authorized}
                onClick={() => {
                  setActiveStep(8);
                  setPhase('executing');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-40"
              >
                <Database className="w-3.5 h-3.5" /> Start Restoration Process
              </button>
            </div>
          </div>
        )}

        {(phase === 'executing' || phase === 'done') && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {RESTORE_WORKFLOW_STEPS.map((label, idx) => {
                const isDone = phase === 'done' || idx < activeStep;
                const isNow = phase === 'executing' && idx === activeStep;
                return (
                  <div
                    key={label}
                    className={`p-2.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                      isDone
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : isNow
                        ? 'bg-blue-50 border-blue-300 text-blue-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {label}
                    </span>
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    ) : isNow ? (
                      <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                    ) : null}
                  </div>
                );
              })}
            </div>

            {phase === 'done' && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="text-emerald-900">
                  <div className="font-bold">Recovery Validation Passed &amp; Report Generated</div>
                  <div className="text-[11px] mt-0.5">
                    Restored {backup.id} into {destination}. Audit trail &amp; recovery history
                    updated.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
                >
                  Close &amp; View History
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
