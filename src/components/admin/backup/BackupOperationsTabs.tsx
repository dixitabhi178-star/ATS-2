import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  Eye,
  FileArchive,
  HardDrive,
  History,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BackupFrequency,
  BackupJobRecord,
  BackupScheduleRecord,
  BackupStorageNode,
  BackupType,
  DocumentBackupCategory,
  StorageProvider,
} from '../../../types/backupRecovery';
import {
  DATABASE_BACKUP_PROCESS_STEPS,
  RECRUITMENT_DATABASE_TABLES,
} from '../../../data/backupRecoveryDefaults';
import {exportCsv, Modal} from '../../shared/UIPrimitives';
import {
  bkInputCls,
  bkLabelCls,
  formatDuration,
  formatSizeMb,
  StatusBadge,
} from './backupUiUtils';

const BACKUP_TYPES: BackupType[] = [
  'Full Database Backup',
  'Incremental Backup',
  'Differential Backup',
  'File & Document Backup',
  'Complete System Backup',
  'Configuration Backup',
];

const STORAGE_PROVIDERS: StorageProvider[] = [
  'Primary Database Server',
  'Secondary Backup Server',
  'AWS S3',
  'Google Cloud Storage',
  'Microsoft Azure Blob Storage',
  'Disaster Recovery Server',
];

/* =====================================================================
 * STEP 2 & 7: BACKUP MANAGEMENT + BACKUP HISTORY
 * ===================================================================== */
export function BackupListTab({
  mode,
  backups,
  storageNodes,
  onCreateBackup,
  onVerify,
  onDownload,
  onDelete,
  onOpenRestore,
  onImportSnapshot,
}: {
  mode: 'manage' | 'history';
  backups: BackupJobRecord[];
  storageNodes: BackupStorageNode[];
  onCreateBackup: (payload: {
    name: string;
    type: BackupType;
    storageId: string;
    retentionCategory: BackupJobRecord['retentionCategory'];
    notes?: string;
  }) => void;
  onVerify: (backupId: string) => void;
  onDownload: (backup: BackupJobRecord) => void;
  onDelete: (backup: BackupJobRecord) => void;
  onOpenRestore: (backup: BackupJobRecord) => void;
  onImportSnapshot: (jsonPayload: string, fileName: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [storageFilter, setStorageFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailBackup, setDetailBackup] = useState<BackupJobRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BackupJobRecord | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [form, setForm] = useState({
    name: '',
    type: 'Full Database Backup' as BackupType,
    storageId: storageNodes[2]?.id || storageNodes[0]?.id || 'stg-s3',
    retentionCategory: 'Daily' as BackupJobRecord['retentionCategory'],
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return backups.filter((b) => {
      if (typeFilter !== 'All' && b.type !== typeFilter) return false;
      if (statusFilter !== 'All' && b.status !== statusFilter) return false;
      if (storageFilter !== 'All' && b.storageId !== storageFilter) return false;
      if (dateFrom && b.createdDate < dateFrom) return false;
      if (dateTo && b.createdDate > dateTo) return false;
      if (!q) return true;
      return [b.id, b.name, b.type, b.location, b.createdBy]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [backups, search, typeFilter, statusFilter, storageFilter, dateFrom, dateTo]);

  const handleSubmitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateBackup({
      name: form.name.trim() || `${form.type} (${new Date().toISOString().slice(0, 10)})`,
      type: form.type,
      storageId: form.storageId,
      retentionCategory: form.retentionCategory,
      notes: form.notes.trim(),
    });
    setForm({
      ...form,
      name: '',
      notes: '',
    });
    setCreateOpen(false);
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onImportSnapshot(String(reader.result || ''), file.name);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExportCsv = () => {
    exportCsv(
      'careerbridge-backup-history.csv',
      filtered.map((b) => ({
        BackupID: b.id,
        Name: b.name,
        Type: b.type,
        Size: formatSizeMb(b.sizeMb),
        Location: b.location,
        StartTime: b.startTime,
        CompletionTime: b.completionTime,
        Duration: formatDuration(b.durationSec),
        Status: b.status,
        Verification: b.verificationStatus,
        CreatedBy: b.createdBy,
      }))
    );
  };

  return (
    <div className="space-y-5">
      {/* Backup Type Cards (Manage Mode) */}
      {mode === 'manage' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BACKUP_TYPES.map((t) => {
            const count = backups.filter((b) => b.type === t).length;
            const latest = backups.find((b) => b.type === t);
            return (
              <div
                key={t}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">{t}</div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {count} archive{count === 1 ? '' : 's'} · Latest:{' '}
                    {latest ? latest.createdDate : 'None'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({...prev, type: t, name: `Manual ${t}`}));
                    setCreateOpen(true);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100 shrink-0"
                >
                  Run
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Toolbar & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search backup ID, name, storage..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Restore JSON File
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleUploadFile}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-3.5 h-3.5" /> Create Backup
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100">
          <div>
            <label className={bkLabelCls}>Backup Type</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className={bkInputCls}
            >
              <option value="All">All Types</option>
              {BACKUP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={bkLabelCls}>Backup Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={bkInputCls}
            >
              <option value="All">All Statuses</option>
              <option value="Success">Success</option>
              <option value="Failed">Failed</option>
              <option value="In Progress">In Progress</option>
            </select>
          </div>
          <div>
            <label className={bkLabelCls}>Storage Location</label>
            <select
              value={storageFilter}
              onChange={(e) => setStorageFilter(e.target.value)}
              className={bkInputCls}
            >
              <option value="All">All Storage</option>
              {storageNodes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={bkLabelCls}>From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className={bkInputCls}
            />
          </div>
          <div>
            <label className={bkLabelCls}>To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className={bkInputCls}
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800">
            {mode === 'history' ? 'Backup History' : 'All Managed Backups'} ({filtered.length})
          </span>
          {(typeFilter !== 'All' ||
            statusFilter !== 'All' ||
            storageFilter !== 'All' ||
            dateFrom ||
            dateTo ||
            search) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setTypeFilter('All');
                setStatusFilter('All');
                setStorageFilter('All');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-blue-600 font-semibold hover:underline"
            >
              Clear Filters
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1040px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-4">Backup ID</th>
                <th className="py-3 px-4">Backup Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Storage</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-400">
                    No backups match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                      {b.id}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{b.name}</div>
                      <div className="text-[11px] text-slate-500">By {b.createdBy}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{b.type}</td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                      {formatSizeMb(b.sizeMb)}
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap text-slate-600">
                      {b.createdDate}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-slate-600">
                      {formatDuration(b.durationSec)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{b.location}</td>
                    <td className="py-3 px-4">
                      <StatusBadge label={b.status} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge label={b.verificationStatus} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailBackup(b)}
                          title="View Details"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onVerify(b.id)}
                          title="Verify Backup"
                          className="p-1.5 rounded-md border border-slate-200 text-emerald-700 hover:bg-emerald-50"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownload(b)}
                          title="Download Backup"
                          className="p-1.5 rounded-md border border-slate-200 text-blue-700 hover:bg-blue-50"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenRestore(b)}
                          title="Restore Backup"
                          disabled={b.status !== 'Success'}
                          className="p-1.5 rounded-md border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-40"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteTarget(b);
                            setDeleteConfirmText('');
                          }}
                          title="Delete Backup"
                          className="p-1.5 rounded-md border border-rose-200 text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Backup Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Manual Backup"
        subtitle="Creates an encrypted archive record and real downloadable JSON snapshot of current ATS data."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmitCreate} className="space-y-3.5 text-xs">
          <div>
            <label className={bkLabelCls}>Backup Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              placeholder="e.g. Pre-Migration Full DB Snapshot"
              className={bkInputCls}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={bkLabelCls}>Backup Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({...form, type: e.target.value as BackupType})}
                className={bkInputCls}
              >
                {BACKUP_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={bkLabelCls}>Retention Category</label>
              <select
                value={form.retentionCategory}
                onChange={(e) =>
                  setForm({
                    ...form,
                    retentionCategory: e.target.value as BackupJobRecord['retentionCategory'],
                  })
                }
                className={bkInputCls}
              >
                <option value="Hourly">Hourly (48 Hours)</option>
                <option value="Daily">Daily (30 Days)</option>
                <option value="Weekly">Weekly (12 Weeks)</option>
                <option value="Monthly">Monthly (12 Months)</option>
                <option value="Yearly">Yearly (7 Years)</option>
              </select>
            </div>
          </div>
          <div>
            <label className={bkLabelCls}>Storage Destination</label>
            <select
              value={form.storageId}
              onChange={(e) => setForm({...form, storageId: e.target.value})}
              className={bkInputCls}
            >
              {storageNodes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.region})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={bkLabelCls}>Notes / Change Ticket</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({...form, notes: e.target.value})}
              placeholder="Optional reason or release reference"
              className={bkInputCls}
            />
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] text-slate-600 flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
            Archive will be encrypted with AES-256-GCM and tagged with a live SHA-256 checksum.
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
            >
              Create Backup Now
            </button>
          </div>
        </form>
      </Modal>

      {/* View Details Modal */}
      <Modal
        open={Boolean(detailBackup)}
        onClose={() => setDetailBackup(null)}
        title={detailBackup ? `Backup Details · ${detailBackup.id}` : ''}
        subtitle={detailBackup?.name}
        maxWidth="max-w-2xl"
      >
        {detailBackup && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <div className="text-[11px] text-slate-500">Backup Type</div>
                <div className="font-semibold text-slate-900 mt-0.5">{detailBackup.type}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Backup Size</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5">
                  {formatSizeMb(detailBackup.sizeMb)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Storage Location</div>
                <div className="font-semibold text-slate-900 mt-0.5">{detailBackup.location}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Start Time</div>
                <div className="font-mono text-slate-800 mt-0.5">{detailBackup.startTime}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Completion Time</div>
                <div className="font-mono text-slate-800 mt-0.5">
                  {detailBackup.completionTime}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Created By</div>
                <div className="font-semibold text-slate-900 mt-0.5">{detailBackup.createdBy}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Status</div>
                <div className="mt-1">
                  <StatusBadge label={detailBackup.status} />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Verification Status</div>
                <div className="mt-1">
                  <StatusBadge label={detailBackup.verificationStatus} />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500">Encryption</div>
                <div className="font-semibold text-emerald-700 mt-0.5">
                  {detailBackup.encryptionAlgorithm}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-slate-600 mb-1">
                SHA-256 Checksum Manifest
              </div>
              <div className="font-mono text-[11px] bg-slate-900 text-emerald-300 rounded-lg px-3 py-2 break-all">
                {detailBackup.checksumSha256}
              </div>
            </div>

            {detailBackup.errorMessage && (
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-rose-800">
                <strong>Error Detail:</strong> {detailBackup.errorMessage}
              </div>
            )}

            <div>
              <div className="text-xs font-bold text-slate-900 mb-2">
                8-Point Integrity Checks
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {detailBackup.verificationChecks.map((chk) => (
                  <div
                    key={chk.id}
                    className="border border-slate-200 rounded-lg p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{chk.label}</div>
                      <div className="text-[10px] text-slate-500 truncate">{chk.detail}</div>
                    </div>
                    <StatusBadge label={chk.status} />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onDownload(detailBackup)}
                className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
              >
                Download
              </button>
              <button
                type="button"
                onClick={() => {
                  onVerify(detailBackup.id);
                  setDetailBackup(null);
                }}
                className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700"
              >
                Re-Verify Integrity
              </button>
              {detailBackup.status === 'Success' && (
                <button
                  type="button"
                  onClick={() => {
                    setDetailBackup(null);
                    onOpenRestore(detailBackup);
                  }}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
                >
                  Restore Backup
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Safeguard Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Protected Backup Deletion"
        subtitle="Deletion is permanently recorded in immutable audit logs."
        maxWidth="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-3 text-xs">
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-rose-800 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                You are about to delete <strong className="font-mono">{deleteTarget.id}</strong> (
                {deleteTarget.name}). Ensure compliance retention requirements are satisfied.
              </div>
            </div>
            <div>
              <label className={bkLabelCls}>
                Type <span className="font-mono text-rose-700">DELETE</span> to confirm
              </label>
              <input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className={bkInputCls}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteConfirmText !== 'DELETE'}
                onClick={() => {
                  onDelete(deleteTarget);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 bg-rose-600 text-white rounded-lg font-semibold hover:bg-rose-700 disabled:opacity-40"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

/* =====================================================================
 * STEP 3: AUTOMATIC BACKUP SCHEDULE
 * ===================================================================== */
export function BackupSchedulesTab({
  schedules,
  storageNodes,
  onSaveSchedule,
  onToggleSchedule,
  onDeleteSchedule,
  onRunNow,
}: {
  schedules: BackupScheduleRecord[];
  storageNodes: BackupStorageNode[];
  onSaveSchedule: (schedule: BackupScheduleRecord, isNew: boolean) => void;
  onToggleSchedule: (id: string) => void;
  onDeleteSchedule: (id: string) => void;
  onRunNow: (schedule: BackupScheduleRecord) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BackupScheduleRecord | null>(null);

  const openNew = () => {
    setEditing({
      id: `sch-${Date.now()}`,
      name: '',
      type: 'Full Database Backup',
      frequency: 'Daily',
      enabled: true,
      startTime: '02:00',
      timeZone: 'America/Los_Angeles',
      retentionPeriod: '30 Days',
      storageDestination: storageNodes[2]?.name || 'AWS S3 Vault (Production)',
      emailNotification: true,
      failureNotification: true,
      lastRun: 'Never',
      nextRun: 'Scheduled Tomorrow 02:00',
    });
    setModalOpen(true);
  };

  const openEdit = (sch: BackupScheduleRecord) => {
    setEditing({...sch});
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 text-blue-900">
          <CalendarClock className="w-4 h-4 mt-0.5 shrink-0 text-blue-600" />
          <div>
            <div className="font-bold">Automated Backup Orchestration</div>
            <p className="text-blue-800 mt-0.5">
              Schedule backups according to business requirements and available infrastructure.
              The configured rows below reflect the recommended CareerBridge USA schedule.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> Add Schedule
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[960px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5">Backup Type</th>
                <th className="py-3 px-4">Frequency</th>
                <th className="py-3 px-4">Start &amp; Time Zone</th>
                <th className="py-3 px-4">Retention</th>
                <th className="py-3 px-4">Storage Destination</th>
                <th className="py-3 px-4">Alerts</th>
                <th className="py-3 px-4">Next Run</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {schedules.map((sch) => (
                <tr key={sch.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-5">
                    <div className="font-semibold text-slate-900">{sch.name}</div>
                    <div className="text-[11px] text-slate-500">{sch.type}</div>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800 whitespace-nowrap">
                    {sch.frequency}
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    <div className="font-mono">{sch.startTime}</div>
                    <div className="text-[10px] text-slate-400">{sch.timeZone}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                    {sch.retentionPeriod}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{sch.storageDestination}</td>
                  <td className="py-3 px-4 text-[11px] text-slate-600 whitespace-nowrap">
                    {sch.emailNotification ? 'Email ' : ''}
                    {sch.failureNotification ? '· Failure' : ''}
                  </td>
                  <td className="py-3 px-4 text-[11px] font-mono text-slate-600 whitespace-nowrap">
                    {sch.enabled ? sch.nextRun : 'Paused'}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onToggleSchedule(sch.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${
                        sch.enabled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {sch.enabled ? (
                        <>
                          <Play className="w-2.5 h-2.5" /> Enabled
                        </>
                      ) : (
                        <>
                          <Pause className="w-2.5 h-2.5" /> Paused
                        </>
                      )}
                    </button>
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => onRunNow(sch)}
                      className="px-2 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-md hover:bg-blue-100"
                    >
                      Run Now
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(sch)}
                      className="px-2 py-1 text-[11px] font-semibold border border-slate-200 text-slate-700 rounded-md hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSchedule(sch.id)}
                      className="p-1 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 inline-flex align-middle"
                      title="Delete schedule"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen && Boolean(editing)}
        onClose={() => setModalOpen(false)}
        title="Configure Automatic Backup Schedule"
        maxWidth="max-w-lg"
      >
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const isNew = !schedules.some((s) => s.id === editing.id);
              onSaveSchedule(editing, isNew);
              setModalOpen(false);
            }}
            className="space-y-3.5 text-xs"
          >
            <div>
              <label className={bkLabelCls}>Schedule Name *</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({...editing, name: e.target.value})}
                className={bkInputCls}
                placeholder="e.g. Nightly Full Database Backup"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={bkLabelCls}>Backup Type</label>
                <select
                  value={editing.type}
                  onChange={(e) => setEditing({...editing, type: e.target.value as BackupType})}
                  className={bkInputCls}
                >
                  {BACKUP_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={bkLabelCls}>Backup Frequency</label>
                <select
                  value={editing.frequency}
                  onChange={(e) =>
                    setEditing({...editing, frequency: e.target.value as BackupFrequency})
                  }
                  className={bkInputCls}
                >
                  {(['Every 1 Hour', 'Every 6 Hours', 'Daily', 'Weekly', 'Monthly'] as BackupFrequency[]).map(
                    (f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className={bkLabelCls}>Start Time</label>
                <input
                  type="time"
                  value={editing.startTime}
                  onChange={(e) => setEditing({...editing, startTime: e.target.value})}
                  className={bkInputCls}
                />
              </div>
              <div>
                <label className={bkLabelCls}>Backup Time Zone</label>
                <select
                  value={editing.timeZone}
                  onChange={(e) => setEditing({...editing, timeZone: e.target.value})}
                  className={bkInputCls}
                >
                  <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                  <option value="America/Chicago">America/Chicago (CST/CDT)</option>
                  <option value="America/New_York">America/New_York (EST/EDT)</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div>
                <label className={bkLabelCls}>Backup Retention Period</label>
                <input
                  value={editing.retentionPeriod}
                  onChange={(e) => setEditing({...editing, retentionPeriod: e.target.value})}
                  placeholder="e.g. 30 Days"
                  className={bkInputCls}
                />
              </div>
              <div>
                <label className={bkLabelCls}>Storage Destination</label>
                <select
                  value={editing.storageDestination}
                  onChange={(e) =>
                    setEditing({...editing, storageDestination: e.target.value})
                  }
                  className={bkInputCls}
                >
                  {storageNodes.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <label className="flex items-center gap-2 p-2.5 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.enabled}
                  onChange={(e) => setEditing({...editing, enabled: e.target.checked})}
                />
                <span className="font-semibold text-slate-700">Enable Auto</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.emailNotification}
                  onChange={(e) =>
                    setEditing({...editing, emailNotification: e.target.checked})
                  }
                />
                <span className="font-semibold text-slate-700">Email Alert</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 border border-slate-200 rounded-lg cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.failureNotification}
                  onChange={(e) =>
                    setEditing({...editing, failureNotification: e.target.checked})
                  }
                />
                <span className="font-semibold text-slate-700">Failure Alert</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                Save Schedule
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

/* =====================================================================
 * STEP 4: DATABASE BACKUP (22 TABLES + 9-STEP EXECUTION PROCESS)
 * ===================================================================== */
export function DatabaseBackupTab({
  liveCounts,
  lastDbBackupAt,
  onRunDatabaseBackup,
}: {
  liveCounts: Record<string, number>;
  lastDbBackupAt: string;
  onRunDatabaseBackup: () => void;
}) {
  const [runningStep, setRunningStep] = useState<number>(0);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) return;
    if (runningStep >= DATABASE_BACKUP_PROCESS_STEPS.length) {
      setIsRunning(false);
      onRunDatabaseBackup();
      return;
    }
    const timer = window.setTimeout(() => {
      setRunningStep((s) => s + 1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [isRunning, runningStep]);

  const startPipeline = () => {
    setRunningStep(1);
    setIsRunning(true);
  };

  const tables = useMemo(() => {
    return RECRUITMENT_DATABASE_TABLES.map((t) => ({
      ...t,
      liveRows: t.liveKey ? liveCounts[t.liveKey] : undefined,
      lastBackup: lastDbBackupAt,
    }));
  }, [liveCounts, lastDbBackupAt]);

  const totalDbMb = tables.reduce((acc, t) => acc + t.sizeMb, 0);

  return (
    <div className="space-y-5">
      {/* 9-Step Backup Process */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Database className="w-4 h-4 text-blue-600" /> 9-Step Database Backup Process
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Total Schema Size: {formatSizeMb(totalDbMb)} · 22 Protected Tables · Last Backup:{' '}
              {lastDbBackupAt}
            </p>
          </div>
          <button
            type="button"
            disabled={isRunning}
            onClick={startPipeline}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            {isRunning ? `Running Step ${runningStep}/9...` : 'Run Full Database Backup'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {DATABASE_BACKUP_PROCESS_STEPS.map((st) => {
            const done = runningStep > st.step || (!isRunning && runningStep === 9);
            const active = isRunning && runningStep === st.step;
            return (
              <div
                key={st.step}
                className={`p-3 rounded-lg border text-xs transition-colors ${
                  done
                    ? 'bg-emerald-50 border-emerald-200'
                    : active
                    ? 'bg-blue-50 border-blue-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    {st.step}. {st.title}
                  </span>
                  {done ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : active ? (
                    <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                  ) : null}
                </div>
                <p className="text-[11px] text-slate-600 mt-1">{st.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 22 Database Tables */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900">
            Protected Recruitment Database Tables (22)
          </h3>
          <span className="text-[11px] text-slate-500">
            Includes live workspace record counts where synced
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5">#</th>
                <th className="py-3 px-4">Table Name</th>
                <th className="py-3 px-4">Schema Key</th>
                <th className="py-3 px-4">Estimated Rows</th>
                <th className="py-3 px-4">Live ATS Records</th>
                <th className="py-3 px-4">Archive Size</th>
                <th className="py-3 px-4">Last Backup</th>
                <th className="py-3 px-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tables.map((t, idx) => (
                <tr key={t.name} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-5 font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{t.displayName}</td>
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">{t.name}</td>
                  <td className="py-2.5 px-4 tabular-nums">{t.rows.toLocaleString()}</td>
                  <td className="py-2.5 px-4 tabular-nums font-semibold text-blue-700">
                    {typeof t.liveRows === 'number' ? t.liveRows.toLocaleString() : '—'}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums">{formatSizeMb(t.sizeMb)}</td>
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">{t.lastBackup}</td>
                  <td className="py-2.5 px-5">
                    <StatusBadge label={t.status} />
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

/* =====================================================================
 * STEP 5: FILE & DOCUMENT BACKUP
 * ===================================================================== */
export function FileDocumentBackupTab({
  categories,
  onToggleAutoSync,
  onScanDuplicates,
  onScanMissing,
  onVerifyCategory,
  onSyncAllFiles,
}: {
  categories: DocumentBackupCategory[];
  onToggleAutoSync: (id: string) => void;
  onScanDuplicates: () => void;
  onScanMissing: () => void;
  onVerifyCategory: (id: string) => void;
  onSyncAllFiles: () => void;
}) {
  const [selected, setSelected] = useState<DocumentBackupCategory | null>(null);

  const totalFiles = categories.reduce((a, c) => a + c.fileCount, 0);
  const totalMb = categories.reduce((a, c) => a + c.totalSizeMb, 0);
  const totalDupes = categories.reduce((a, c) => a + c.duplicatesFound, 0);
  const totalMissing = categories.reduce((a, c) => a + c.missingFound, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Protected Documents</div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {totalFiles.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500">Across 10 document vaults</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Encrypted File Footprint</div>
          <div className="text-xl font-bold text-slate-900 mt-1 tabular-nums">
            {formatSizeMb(totalMb)}
          </div>
          <div className="text-[11px] text-emerald-700 font-medium">AES-256 Storage Active</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Duplicate Files Detected</div>
          <div className="text-xl font-bold text-amber-700 mt-1 tabular-nums">{totalDupes}</div>
          <div className="text-[11px] text-slate-500">Hash-based deduplication check</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-[11px] text-slate-500">Missing Files Detected</div>
          <div
            className={`text-xl font-bold mt-1 tabular-nums ${
              totalMissing > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {totalMissing}
          </div>
          <div className="text-[11px] text-slate-500">
            {totalMissing > 0 ? 'Restore recommended' : 'All files accounted for'}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600 flex items-center gap-2">
          <FileArchive className="w-4 h-4 text-blue-600" />
          <span>
            Features active: <strong>Auto-Sync</strong>, <strong>Version History</strong>,{' '}
            <strong>Integrity Verification</strong>, <strong>Encryption</strong>,{' '}
            <strong>Duplicate &amp; Missing Detection</strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onScanDuplicates}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Scan Duplicates
          </button>
          <button
            type="button"
            onClick={onScanMissing}
            className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Detect Missing Files
          </button>
          <button
            type="button"
            onClick={onSyncAllFiles}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync All Documents
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-3 px-5">Document Category</th>
                <th className="py-3 px-4">Files</th>
                <th className="py-3 px-4">Total Size</th>
                <th className="py-3 px-4">Auto Sync</th>
                <th className="py-3 px-4">Encryption</th>
                <th className="py-3 px-4">Duplicates / Missing</th>
                <th className="py-3 px-4">Integrity</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5">
                    <div className="font-semibold text-slate-900">{cat.name}</div>
                    <div className="text-[11px] text-slate-500">Synced: {cat.lastSynced}</div>
                  </td>
                  <td className="py-3 px-4 tabular-nums">{cat.fileCount.toLocaleString()}</td>
                  <td className="py-3 px-4 font-mono tabular-nums">
                    {formatSizeMb(cat.totalSizeMb)}
                  </td>
                  <td className="py-3 px-4">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cat.autoSync}
                        onChange={() => onToggleAutoSync(cat.id)}
                        className="rounded border-slate-300"
                      />
                      <span className="text-[11px] text-slate-700">
                        {cat.autoSync ? 'On' : 'Off'}
                      </span>
                    </label>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge label={cat.encrypted ? 'AES-256 Enabled' : 'Pending'} />
                  </td>
                  <td className="py-3 px-4 tabular-nums text-[11px]">
                    <span className={cat.duplicatesFound > 0 ? 'text-amber-700 font-semibold' : 'text-slate-500'}>
                      {cat.duplicatesFound} dup
                    </span>{' '}
                    /{' '}
                    <span className={cat.missingFound > 0 ? 'text-rose-700 font-semibold' : 'text-slate-500'}>
                      {cat.missingFound} missing
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge label={cat.integrityStatus} />
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setSelected(cat)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold border border-slate-200 rounded-md hover:bg-slate-50"
                    >
                      <History className="w-3 h-3" /> Versions
                    </button>
                    <button
                      type="button"
                      onClick={() => onVerifyCategory(cat.id)}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md hover:bg-emerald-100"
                    >
                      Verify
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Version History · ${selected.name}` : ''}
        maxWidth="max-w-lg"
      >
        {selected && (
          <div className="space-y-2.5 text-xs">
            {selected.versions.map((v) => (
              <div
                key={v.version}
                className="border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-mono font-bold text-slate-900">{v.version}</div>
                  <div className="text-[11px] text-slate-500">
                    {v.updatedAt} · {formatSizeMb(v.sizeMb)} · Hash: {v.checksum}
                  </div>
                </div>
                <StatusBadge label={v.status} />
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

/* =====================================================================
 * STEP 6: BACKUP STORAGE MANAGEMENT
 * ===================================================================== */
export function BackupStorageTab({
  storageNodes,
  onSaveStorage,
  onTestConnection,
  onSyncNode,
}: {
  storageNodes: BackupStorageNode[];
  onSaveStorage: (node: BackupStorageNode, isNew: boolean) => void;
  onTestConnection: (id: string) => void;
  onSyncNode: (id: string) => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BackupStorageNode | null>(null);

  const openAdd = () => {
    setEditing({
      id: `stg-${Date.now()}`,
      name: '',
      provider: 'AWS S3',
      region: 'us-east-1',
      bucketOrContainer: '',
      encryptionStatus: 'AES-256 + KMS',
      connectionStatus: 'Connected',
      availableGb: 2000,
      usedGb: 0,
      lastSync: 'Not synced yet',
      immutable: true,
      credentialsIsolated: true,
      tierRole: 'Cloud',
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Recommended Architecture */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Recommended Multi-Tier Backup Architecture
            </h3>
            <p className="text-[11px] text-slate-500">
              Backup credentials are stored strictly separate from live application credentials.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add Storage Destination
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center text-xs pt-1">
          {[
            {label: 'Primary Server', desc: 'Live recruitment application', icon: Server, tone: 'border-blue-200 bg-blue-50/60 text-blue-900'},
            {label: 'Secondary Server', desc: 'Local backup replica copy', icon: HardDrive, tone: 'border-slate-200 bg-slate-50 text-slate-900'},
            {label: 'Cloud Storage', desc: 'Encrypted S3 / GCS / Azure vaults', icon: Cloud, tone: 'border-emerald-200 bg-emerald-50/60 text-emerald-900'},
            {label: 'Disaster Recovery Server', desc: 'Isolated warm failover zone', icon: ShieldCheck, tone: 'border-violet-200 bg-violet-50/60 text-violet-900'},
          ].map((tier, idx) => {
            const Icon = tier.icon;
            return (
              <div key={tier.label} className="relative flex items-center gap-2">
                <div className={`w-full border rounded-xl p-3.5 ${tier.tone}`}>
                  <div className="flex items-center gap-2 font-bold">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tier.label}</span>
                  </div>
                  <p className="text-[11px] opacity-80 mt-1">{tier.desc}</p>
                </div>
                {idx < 3 && (
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0 hidden md:block absolute -right-3.5 z-10" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Storage Destination Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {storageNodes.map((node) => {
          const total = node.usedGb + node.availableGb;
          const pct = total > 0 ? Math.round((node.usedGb / total) * 100) : 0;
          return (
            <div
              key={node.id}
              className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{node.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {node.provider} · {node.region}
                    </div>
                  </div>
                  <StatusBadge label={node.connectionStatus} />
                </div>

                <div className="bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 font-mono text-[11px] text-slate-700 truncate">
                  {node.bucketOrContainer}
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-500">
                      Used: <strong>{node.usedGb} GB</strong>
                    </span>
                    <span className="text-slate-500">
                      Available: <strong>{node.availableGb} GB</strong>
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        pct > 80 ? 'bg-rose-500' : 'bg-blue-600'
                      }`}
                      style={{width: `${Math.min(100, pct)}%`}}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <StatusBadge label={node.encryptionStatus} />
                  {node.immutable && <StatusBadge label="Immutable WORM" />}
                  {node.credentialsIsolated && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      Isolated Creds
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">Last Sync: {node.lastSync}</div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onTestConnection(node.id)}
                  className="px-2.5 py-1 text-[11px] font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Test Connection
                </button>
                <button
                  type="button"
                  onClick={() => onSyncNode(node.id)}
                  className="px-2.5 py-1 text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100"
                >
                  Sync Now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditing({...node});
                    setModalOpen(true);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 ml-auto"
                >
                  Configure
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen && Boolean(editing)}
        onClose={() => setModalOpen(false)}
        title="Configure Backup Storage Destination"
        maxWidth="max-w-lg"
      >
        {editing && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const isNew = !storageNodes.some((s) => s.id === editing.id);
              onSaveStorage(editing, isNew);
              setModalOpen(false);
            }}
            className="space-y-3.5 text-xs"
          >
            <div>
              <label className={bkLabelCls}>Storage Name *</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({...editing, name: e.target.value})}
                className={bkInputCls}
                placeholder="e.g. AWS S3 Compliance Vault"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={bkLabelCls}>Storage Provider</label>
                <select
                  value={editing.provider}
                  onChange={(e) =>
                    setEditing({...editing, provider: e.target.value as StorageProvider})
                  }
                  className={bkInputCls}
                >
                  {STORAGE_PROVIDERS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={bkLabelCls}>Storage Region</label>
                <input
                  value={editing.region}
                  onChange={(e) => setEditing({...editing, region: e.target.value})}
                  className={bkInputCls}
                  placeholder="us-east-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={bkLabelCls}>Bucket / Container Name *</label>
                <input
                  required
                  value={editing.bucketOrContainer}
                  onChange={(e) =>
                    setEditing({...editing, bucketOrContainer: e.target.value})
                  }
                  className={`${bkInputCls} font-mono`}
                  placeholder="cb-usa-ats-backups"
                />
              </div>
              <div>
                <label className={bkLabelCls}>Encryption Status</label>
                <select
                  value={editing.encryptionStatus}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      encryptionStatus: e.target.value as BackupStorageNode['encryptionStatus'],
                    })
                  }
                  className={bkInputCls}
                >
                  <option value="AES-256 + KMS">AES-256 + KMS</option>
                  <option value="AES-256 Enabled">AES-256 Enabled</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label className={bkLabelCls}>Available Storage (GB)</label>
                <input
                  type="number"
                  min={1}
                  value={editing.availableGb}
                  onChange={(e) =>
                    setEditing({...editing, availableGb: Number(e.target.value)})
                  }
                  className={bkInputCls}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.immutable}
                  onChange={(e) => setEditing({...editing, immutable: e.target.checked})}
                />
                <span>Enable Immutable Storage (WORM)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.credentialsIsolated}
                  onChange={(e) =>
                    setEditing({...editing, credentialsIsolated: e.target.checked})
                  }
                />
                <span>Separate Backup Credentials</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-3.5 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
              >
                Save Storage
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
