import React, {useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  History,
  Paperclip,
  Printer,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {CrmActivityItem, CrmAttachment} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {exportCsv, Modal} from '../shared/UIPrimitives';

export function exportPdfPrint(title: string, headers: string[], rows: (string | number)[][]) {
  const html = `
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
          h1 { font-size: 20px; margin-bottom: 4px; }
          p { font-size: 12px; color: #64748b; margin-top: 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 11px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
          th { background: #f1f5f9; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <p>Generated from SAGES ATS · ${new Date().toLocaleString()}</p>
        <table>
          <thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>
            ${rows.map((r) => `<tr>${r.map((c) => `<td>${String(c ?? '')}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </body>
    </html>
  `;
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }
  setTimeout(() => document.body.removeChild(iframe), 1200);
}

export function CrmToolbar({
  search,
  onSearch,
  placeholder = 'Global search...',
  filterLabel,
  filterValue,
  filterOptions,
  onFilterChange,
  sortValue,
  sortOptions,
  onSortChange,
  selectedCount = 0,
  onBulkDelete,
  onExportExcel,
  onExportPdf,
  onImportCsv,
  onOpenAudit,
}: {
  search: string;
  onSearch: (v: string) => void;
  placeholder?: string;
  filterLabel?: string;
  filterValue?: string;
  filterOptions?: string[];
  onFilterChange?: (v: string) => void;
  sortValue?: string;
  sortOptions?: {value: string; label: string}[];
  onSortChange?: (v: string) => void;
  selectedCount?: number;
  onBulkDelete?: () => void;
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  onImportCsv?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenAudit?: () => void;
}) {
  const {currentUser} = useAts();
  const canDelete = currentUser?.tier !== 'Individual Contributor';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearch(e.target.value)}
              placeholder={placeholder}
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-600"
            />
          </div>

          {filterOptions && onFilterChange && (
            <select
              value={filterValue}
              onChange={(e) => onFilterChange(e.target.value)}
              aria-label={filterLabel || 'Filter'}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              {filterOptions.map((o) => (
                <option key={o} value={o}>
                  {o === 'All' ? `All ${filterLabel || 'Statuses'}` : o}
                </option>
              ))}
            </select>
          )}

          {sortOptions && onSortChange && (
            <select
              value={sortValue}
              onChange={(e) => onSortChange(e.target.value)}
              aria-label="Sort records"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              {sortOptions.map((s) => (
                <option key={s.value} value={s.value}>
                  Sort: {s.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onImportCsv && (
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              Import CSV
              <input type="file" accept=".csv,.txt" className="hidden" onChange={onImportCsv} />
            </label>
          )}
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              Excel
            </button>
          )}
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600" />
              PDF
            </button>
          )}
          {onOpenAudit && (
            <button
              type="button"
              onClick={onOpenAudit}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-slate-200 bg-white text-slate-700 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <History className="w-3.5 h-3.5 text-slate-500" />
              Audit Logs
            </button>
          )}
        </div>
      </div>

      {/* Bulk action bar + Role Permission note */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>
            Role Access: <strong className="text-slate-700">{currentUser?.tier}</strong>
            {canDelete ? ' · Full CRUD & Delete Enabled' : ' · Create & Edit Enabled'}
          </span>
        </div>

        {selectedCount > 0 && onBulkDelete && (
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-800 tabular-nums">
              {selectedCount} selected
            </span>
            <button
              type="button"
              onClick={onBulkDelete}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-md hover:bg-rose-100"
            >
              <Trash2 className="w-3 h-3" /> Delete Selected
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PaginationBar({
  page,
  totalItems,
  pageSize,
  onPageChange,
}: {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs text-slate-600">
      <span className="tabular-nums">
        Showing {start}–{end} of {totalItems} records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        <span className="font-mono tabular-nums px-2">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export function CrmDetailModal({
  open,
  onClose,
  title,
  subtitle,
  fields,
  notes,
  onSaveNote,
  activities = [],
  attachments = [],
  onAddAttachment,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  fields: {label: string; value: string | number | undefined}[];
  notes?: string;
  onSaveNote?: (text: string) => void;
  activities?: CrmActivityItem[];
  attachments?: CrmAttachment[];
  onAddAttachment?: (name: string) => void;
}) {
  const [tab, setTab] = useState<'details' | 'timeline' | 'attachments'>('details');
  const [draftNote, setDraftNote] = useState('');
  const [fileDraft, setFileDraft] = useState('');

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle} maxWidth="max-w-3xl">
      <div className="space-y-5">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              {id: 'details', label: 'Record Details'},
              {id: 'timeline', label: `Activity Timeline (${activities.length})`},
              {id: 'attachments', label: `Attachments (${attachments.length})`},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'details' && (
          <div className="space-y-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {fields.map((f) => (
                <div key={f.label} className="border-b border-slate-100 pb-2">
                  <dt className="text-slate-500">{f.label}</dt>
                  <dd className="font-semibold text-slate-900 mt-0.5 break-words">
                    {f.value !== undefined && f.value !== '' ? String(f.value) : '—'}
                  </dd>
                </div>
              ))}
            </dl>
            {(notes || onSaveNote) && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-900">Internal Notes</div>
                {notes && <p className="text-xs text-slate-700 leading-relaxed">{notes}</p>}
                {onSaveNote && (
                  <div className="flex gap-2 pt-1">
                    <input
                      value={draftNote}
                      onChange={(e) => setDraftNote(e.target.value)}
                      placeholder="Update internal note..."
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!draftNote.trim()) return;
                        onSaveNote(draftNote.trim());
                        setDraftNote('');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                    >
                      Save Note
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'timeline' && (
          <div className="space-y-2 divide-y divide-slate-100">
            {activities.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No activity history recorded yet.</p>
            ) : (
              activities.map((a) => (
                <div key={a.id} className="py-3 text-xs flex items-start justify-between gap-4">
                  <div>
                    <div className="text-slate-900 font-medium">{a.text}</div>
                    <div className="text-slate-500 mt-0.5">By {a.by}</div>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] text-slate-400 shrink-0">
                    {a.at}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'attachments' && (
          <div className="space-y-4">
            {onAddAttachment && (
              <div className="flex gap-2">
                <input
                  value={fileDraft}
                  onChange={(e) => setFileDraft(e.target.value)}
                  placeholder="Document name (e.g. Signed_MSA_2027.pdf)"
                  className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!fileDraft.trim()) return;
                    onAddAttachment(fileDraft.trim());
                    setFileDraft('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg"
                >
                  <Paperclip className="w-3.5 h-3.5" /> Attach
                </button>
              </div>
            )}
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {attachments.length === 0 ? (
                <p className="text-xs text-slate-500 p-4">No attachments linked yet.</p>
              ) : (
                attachments.map((att) => (
                  <div key={att.id} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-semibold text-slate-900">{att.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {att.type} · Uploaded {att.uploadedAt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        exportCsv(att.name.replace(/\.\w+$/, '.txt'), [
                          {Document: att.name, Type: att.type, Uploaded: att.uploadedAt},
                        ])
                      }
                      className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function AuditLogModal({open, onClose}: {open: boolean; onClose: () => void}) {
  const {auditLogs} = useAts();
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sales CRM Audit Logs"
      subtitle="Immutable trail of record creations, edits, status changes, approvals, imports, and deletions."
      maxWidth="max-w-3xl"
    >
      <div className="border border-slate-200 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-2.5 px-4">Module</th>
              <th className="py-2.5 px-3">Action</th>
              <th className="py-2.5 px-3">Record</th>
              <th className="py-2.5 px-3">Actor</th>
              <th className="py-2.5 px-4">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <tr key={log.id}>
                <td className="py-2.5 px-4 font-medium text-slate-900">{log.module}</td>
                <td className="py-2.5 px-3 font-semibold text-indigo-700">{log.action}</td>
                <td className="py-2.5 px-3 text-slate-700">{log.recordLabel}</td>
                <td className="py-2.5 px-3 text-slate-600">{log.actor}</td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">{log.timestamp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

export function MiniKpiRow({
  items,
}: {
  items: {label: string; value: string | number; tone?: 'slate' | 'emerald' | 'indigo' | 'amber' | 'rose'}[];
}) {
  const colors = {
    slate: 'text-slate-900',
    emerald: 'text-emerald-700',
    indigo: 'text-indigo-700',
    amber: 'text-amber-700',
    rose: 'text-rose-700',
  };
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {items.map((k) => (
        <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">{k.label}</div>
          <div className={`text-2xl font-bold font-mono tabular-nums mt-1 ${colors[k.tone || 'slate']}`}>
            {k.value}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SalesRoleHeroBanner() {
  const {currentUser} = useAts();
  const accessLabel =
    currentUser?.tier === 'Executive Leadership'
      ? 'Sales Executive Leadership'
      : currentUser?.tier === 'Management'
        ? 'Sales Management'
        : 'Sales Executive';

  return (
    <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white rounded-2xl p-6 sm:p-7 shadow-sm flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
      <div className="space-y-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          {currentUser?.badgeText && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/15 border border-white/25 text-white">
              {currentUser.badgeText}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/15 border border-white/25 text-white">
            <Shield className="w-3.5 h-3.5" />
            Access: {accessLabel}
          </span>
        </div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight leading-tight">
          {currentUser?.dashboardTitle || 'Sales Overview'}
        </h1>
        <p className="text-sm text-white/90 max-w-2xl leading-relaxed">
          {currentUser?.dashboardSubtitle ||
            'Monitor pipeline velocity, client accounts, requisitions, and live recruitment sync.'}
        </p>
      </div>

      {currentUser?.salesMetrics && (
        <div className="bg-white/10 border border-white/20 rounded-xl px-5 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 shrink-0 xl:max-w-[520px] w-full xl:w-auto">
          <div className="min-w-0">
            <div className="text-[11px] text-white/75">Pipeline</div>
            <div className="text-sm font-bold font-mono tabular-nums mt-0.5 whitespace-nowrap">
              {currentUser.salesMetrics.pipelineValue}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-white/75">Quota</div>
            <div className="text-sm font-bold font-mono tabular-nums mt-0.5 whitespace-nowrap">
              {currentUser.salesMetrics.targetAttainment}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-white/75">Accounts</div>
            <div className="text-sm font-bold mt-0.5 whitespace-nowrap">
              {currentUser.salesMetrics.activeAccounts}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-white/75">Territory</div>
            <div
              className="text-sm font-bold mt-0.5 truncate"
              title={currentUser.salesMetrics.territory}
            >
              {currentUser.salesMetrics.territory}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
