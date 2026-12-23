import React, {useMemo, useRef, useState} from 'react';
import {
  Columns3,
  Download,
  Eye,
  Plus,
  Save,
  Search,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import {ClientAccount} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {exportCsv, Modal} from '../../shared/UIPrimitives';
import {
  CLIENT_STATUSES,
  CLIENT_TYPES,
  ClientPermissions,
  CM_TOKENS,
  exportRowsToExcel,
  generateNextClientCode,
  INDUSTRIES,
  isContractExpiringSoon,
  SALES_EXECUTIVES,
  SALES_MANAGERS,
  SALES_TEAM_LEADS,
  statusColorClass,
  todayIso,
} from './cmTheme';

type ColumnKey =
  | 'clientCode'
  | 'companyName'
  | 'industry'
  | 'clientType'
  | 'primaryContact'
  | 'assignedSales'
  | 'status'
  | 'contractEndDate'
  | 'tags';

interface SavedCustomView {
  id: string;
  name: string;
  search: string;
  industry: string;
  clientType: string;
  status: string;
  salesManager: string;
  salesTeamLead: string;
  salesExec: string;
  sortBy: 'newest' | 'oldest' | 'name-asc' | 'name-desc';
  columns: ColumnKey[];
}

const DEFAULT_COLUMNS: ColumnKey[] = [
  'clientCode',
  'companyName',
  'industry',
  'primaryContact',
  'assignedSales',
  'status',
];

const ALL_COLUMNS: {key: ColumnKey; label: string}[] = [
  {key: 'clientCode', label: 'Client ID'},
  {key: 'companyName', label: 'Company Name'},
  {key: 'industry', label: 'Industry'},
  {key: 'clientType', label: 'Client Type'},
  {key: 'primaryContact', label: 'Primary POC'},
  {key: 'assignedSales', label: 'Assigned Sales'},
  {key: 'status', label: 'Status'},
  {key: 'contractEndDate', label: 'Contract End'},
  {key: 'tags', label: 'Tags'},
];

const VIEWS_STORAGE_KEY = 'sages_cm_saved_views_v1';

interface AllClientsViewProps {
  clients: ClientAccount[];
  perms: ClientPermissions;
  onAddClient: () => void;
  onViewClient: (clientId: string) => void;
}

export function AllClientsView({
  clients,
  perms,
  onAddClient,
  onViewClient,
}: AllClientsViewProps) {
  const {addClient, updateClient, currentUser, notify} = useAts();
  const importRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('All');
  const [clientType, setClientType] = useState('All');
  const [status, setStatus] = useState('All');
  const [salesManager, setSalesManager] = useState('All');
  const [salesTeamLead, setSalesTeamLead] = useState('All');
  const [salesExec, setSalesExec] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name-asc' | 'name-desc'>('newest');

  const [visibleCols, setVisibleCols] = useState<ColumnKey[]>(DEFAULT_COLUMNS);
  const [colsOpen, setColsOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkExec, setBulkExec] = useState<string>(SALES_EXECUTIVES[0]);
  const [tagModalOpen, setTagModalOpen] = useState(false);
  const [tagInput, setTagInput] = useState('');

  const [savedViews, setSavedViews] = useState<SavedCustomView[]>(() => {
    try {
      const raw = localStorage.getItem(VIEWS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewName, setViewName] = useState('');

  const persistViews = (next: SavedCustomView[]) => {
    setSavedViews(next);
    try {
      localStorage.setItem(VIEWS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = clients.filter((c) => {
      if (q) {
        const hay = `${c.clientCode || ''} ${c.companyName} ${c.email || ''} ${c.primaryContact || ''} ${c.industry || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (industry !== 'All' && c.industry !== industry) return false;
      if (clientType !== 'All' && (c.clientType || 'Direct Client') !== clientType) return false;
      if (status !== 'All' && (c.status || 'Active') !== status) return false;
      if (salesManager !== 'All' && (c.assignedSalesManager || '') !== salesManager) return false;
      if (salesTeamLead !== 'All' && (c.assignedSalesTeamLead || '') !== salesTeamLead) return false;
      if (salesExec !== 'All' && (c.assignedSalesExecutive || c.owner || '') !== salesExec) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name-asc') return a.companyName.localeCompare(b.companyName);
      if (sortBy === 'name-desc') return b.companyName.localeCompare(a.companyName);
      const da = a.createdAt || a.dateOfAcquisition || '';
      const db = b.createdAt || b.dateOfAcquisition || '';
      return sortBy === 'oldest' ? da.localeCompare(db) : db.localeCompare(da);
    });
  }, [clients, search, industry, clientType, status, salesManager, salesTeamLead, salesExec, sortBy]);

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? filtered.map((c) => c.id) : []);
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkStatus = (nextStatus: 'Active' | 'Inactive') => {
    selectedIds.forEach((id) => updateClient(id, {status: nextStatus}));
    notify(`${selectedIds.length} client(s) marked ${nextStatus}`, 'success');
    setSelectedIds([]);
  };

  const handleBulkAssign = () => {
    selectedIds.forEach((id) =>
      updateClient(id, {assignedSalesExecutive: bulkExec, owner: bulkExec})
    );
    notify(`${selectedIds.length} client(s) assigned to ${bulkExec}`, 'success');
    setSelectedIds([]);
  };

  const handleAddBulkTags = () => {
    const newTags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (newTags.length === 0) return;
    selectedIds.forEach((id) => {
      const target = clients.find((c) => c.id === id);
      if (!target) return;
      const merged = Array.from(new Set([...(target.tags || []), ...newTags]));
      updateClient(id, {tags: merged});
    });
    notify(`Tags added to ${selectedIds.length} client(s)`, 'success');
    setTagInput('');
    setTagModalOpen(false);
    setSelectedIds([]);
  };

  const exportPayload = filtered.map((c) => ({
    'Client ID': c.clientCode || c.id,
    'Company Name': c.companyName,
    Industry: c.industry,
    'Client Type': c.clientType || 'Direct Client',
    'Primary POC': c.primaryContact,
    Email: c.email,
    'Assigned Sales': c.assignedSalesExecutive || c.owner,
    'Sales Manager': c.assignedSalesManager || '',
    Status: c.status || 'Active',
    'Contract End': c.contractEndDate || '',
    Tags: (c.tags || []).join('; '),
  }));

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        notify('Import file has no data rows.', 'warning');
        return;
      }
      const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());
      let imported = 0;
      lines.slice(1).forEach((line, idx) => {
        const cols = line.split(',').map((v) => v.replace(/^"|"$/g, '').trim());
        const get = (key: string) => {
          const i = headers.findIndex((h) => h.includes(key));
          return i >= 0 ? cols[i] || '' : '';
        };
        const name = get('company') || get('name');
        if (!name) return;
        const exists = clients.some(
          (c) => c.companyName.toLowerCase() === name.toLowerCase()
        );
        if (exists) return;
        const newCode = get('client id') || `CL-${String(clients.length + imported + 1).padStart(4, '0')}`;
        addClient({
          id: `cli-imp-${Date.now()}-${idx}`,
          clientCode: newCode || generateNextClientCode(clients),
          companyName: name,
          industry: get('industry') || 'IT & Software',
          clientType: get('type') || 'Direct Client',
          primaryContact: get('poc') || get('contact') || 'Unassigned',
          email: get('email') || '',
          companyPhone: get('phone') || '',
          tier: 'Mid-Market',
          status: (get('status') as ClientAccount['status']) || 'Active',
          msaStatus: 'Pending',
          msaFile: 'Pending',
          activeReqs: 0,
          totalRevenueYtd: 0,
          paymentTerms: 'Net 30',
          owner: get('sales') || currentUser?.name || SALES_EXECUTIVES[0],
          assignedSalesExecutive: get('sales') || currentUser?.name || SALES_EXECUTIVES[0],
          createdAt: todayIso(),
          createdBy: currentUser?.name || 'Admin',
        });
        imported += 1;
      });
      notify(
        imported > 0
          ? `Imported ${imported} client(s) successfully`
          : 'No new unique clients found to import',
        imported > 0 ? 'success' : 'warning'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveCustomView = () => {
    if (!viewName.trim()) return;
    const view: SavedCustomView = {
      id: `view-${Date.now()}`,
      name: viewName.trim(),
      search,
      industry,
      clientType,
      status,
      salesManager,
      salesTeamLead,
      salesExec,
      sortBy,
      columns: visibleCols,
    };
    persistViews([view, ...savedViews]);
    setViewName('');
    setViewModalOpen(false);
    notify(`Saved view "${view.name}"`, 'success');
  };

  const applyView = (v: SavedCustomView) => {
    setSearch(v.search);
    setIndustry(v.industry);
    setClientType(v.clientType);
    setStatus(v.status);
    setSalesManager(v.salesManager);
    setSalesTeamLead(v.salesTeamLead);
    setSalesExec(v.salesExec);
    setSortBy(v.sortBy);
    setVisibleCols(v.columns.length ? v.columns : DEFAULT_COLUMNS);
  };

  const toggleCol = (key: ColumnKey) => {
    setVisibleCols((prev) =>
      prev.includes(key)
        ? prev.length > 2
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key]
    );
  };

  const activeCount = clients.filter((c) => (c.status || 'Active') === 'Active').length;
  const expiringCount = clients.filter((c) => isContractExpiringSoon(c.contractEndDate)).length;
  const inactiveCount = clients.filter((c) => c.status === 'Inactive' || c.status === 'Blacklisted').length;

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {label: 'Total Clients', value: clients.length, note: 'Registered accounts'},
          {label: 'Active Clients', value: activeCount, note: 'Currently hiring'},
          {label: 'Expiring Contracts', value: expiringCount, note: 'Within 30 days'},
          {label: 'Inactive / Blocked', value: inactiveCount, note: 'Archived or restricted'},
        ].map((kpi) => (
          <div key={kpi.label} className={`${CM_TOKENS.card} p-4 space-y-1`}>
            <div className="text-[11px] font-medium text-[#686051]">{kpi.label}</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#161922]">{kpi.value}</div>
            <div className="text-[11px] text-[#8A8273]">{kpi.note}</div>
          </div>
        ))}
      </div>

      {/* Controls Bar */}
      <div className={`${CM_TOKENS.card} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-3.5 h-3.5 text-[#8A8273] absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company name, Client ID, email, or contact..."
              className={`${CM_TOKENS.input} pl-8`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setColsOpen((o) => !o)}
                className={CM_TOKENS.btnSecondary}
              >
                <Columns3 className="w-3.5 h-3.5" /> Columns
              </button>
              {colsOpen && (
                <div className="absolute right-0 mt-1.5 w-48 bg-[#FFFFFF] border border-[#E6E0D4] rounded-xl shadow-lg p-2 z-20 space-y-1">
                  {ALL_COLUMNS.map((col) => (
                    <label
                      key={col.key}
                      className="flex items-center gap-2 px-2 py-1 text-xs text-[#161922] hover:bg-[#F8F6F1] rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={visibleCols.includes(col.key)}
                        onChange={() => toggleCol(col.key)}
                      />
                      {col.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
            <button type="button" onClick={() => setViewModalOpen(true)} className={CM_TOKENS.btnSecondary}>
              <Save className="w-3.5 h-3.5" /> Save View
            </button>
            {perms.canExport && (
              <>
                <button
                  type="button"
                  onClick={() => exportCsv('clients-export.csv', exportPayload)}
                  className={CM_TOKENS.btnSecondary}
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => exportRowsToExcel('clients-export.xls', exportPayload)}
                  className={CM_TOKENS.btnSecondary}
                >
                  <Download className="w-3.5 h-3.5" /> Excel
                </button>
              </>
            )}
            {perms.canCreateClient && (
              <>
                <input
                  ref={importRef}
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleImportCsv}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className={CM_TOKENS.btnSecondary}
                >
                  <Upload className="w-3.5 h-3.5" /> Import
                </button>
                <button type="button" onClick={onAddClient} className={CM_TOKENS.btnPrimary}>
                  <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Add New Client
                </button>
              </>
            )}
          </div>
        </div>

        {/* Filters Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-2 border-t border-[#EFEAE0]">
          <select value={industry} onChange={(e) => setIndustry(e.target.value)} className={CM_TOKENS.select}>
            <option value="All">All Industries</option>
            {INDUSTRIES.map((i) => <option key={i} value={i}>{i}</option>)}
          </select>
          <select value={clientType} onChange={(e) => setClientType(e.target.value)} className={CM_TOKENS.select}>
            <option value="All">All Client Types</option>
            {CLIENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={CM_TOKENS.select}>
            <option value="All">All Statuses</option>
            {CLIENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={salesManager} onChange={(e) => setSalesManager(e.target.value)} className={CM_TOKENS.select}>
            <option value="All">All Sales Managers</option>
            {SALES_MANAGERS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={salesTeamLead} onChange={(e) => setSalesTeamLead(e.target.value)} className={CM_TOKENS.select}>
            <option value="All">All Team Leads</option>
            {SALES_TEAM_LEADS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select value={salesExec} onChange={(e) => setSalesExec(e.target.value)} className={CM_TOKENS.select}>
            <option value="All">All Sales Execs</option>
            {SALES_EXECUTIVES.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SavedCustomView['sortBy'])}
            className={CM_TOKENS.select}
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="name-asc">Sort: Name A–Z</option>
            <option value="name-desc">Sort: Name Z–A</option>
          </select>
        </div>

        {/* Saved Custom Views */}
        {savedViews.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-[#686051] font-medium">Saved Views:</span>
            {savedViews.map((v) => (
              <div key={v.id} className="inline-flex items-center gap-1 bg-[#F4F0E7] rounded-md px-2.5 py-1">
                <button
                  type="button"
                  onClick={() => applyView(v)}
                  className="font-semibold text-[#161922] hover:text-[#9A762B]"
                >
                  {v.name}
                </button>
                <button
                  type="button"
                  onClick={() => persistViews(savedViews.filter((x) => x.id !== v.id))}
                  className="text-[#8A8273] hover:text-[#991B1B]"
                  aria-label={`Delete view ${v.name}`}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bulk Action Bar */}
      {perms.canBulkAction && selectedIds.length > 0 && (
        <div className="px-4 py-3 rounded-xl bg-[#161922] text-[#F8F6F1] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold tabular-nums">
            {selectedIds.length} client(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkStatus('Active')}
              className="px-3 py-1.5 rounded-lg bg-[#232836] border border-[#C4A052]/40 hover:border-[#C4A052] font-semibold"
            >
              Bulk Activate
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus('Inactive')}
              className="px-3 py-1.5 rounded-lg bg-[#232836] border border-[#C4A052]/40 hover:border-[#C4A052] font-semibold"
            >
              Bulk Deactivate
            </button>
            <div className="inline-flex items-center gap-1.5">
              <select
                value={bulkExec}
                onChange={(e) => setBulkExec(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#232836] text-[#F8F6F1] border border-[#3B4256] text-xs"
              >
                {SALES_EXECUTIVES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleBulkAssign}
                className="px-3 py-1.5 rounded-lg bg-[#C4A052] text-[#161922] font-semibold hover:bg-[#DFC487]"
              >
                Assign Sales
              </button>
            </div>
            <button
              type="button"
              onClick={() => setTagModalOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#232836] border border-[#C4A052]/40 hover:border-[#C4A052] font-semibold"
            >
              <Tag className="w-3 h-3" /> Add Tags
            </button>
          </div>
        </div>
      )}

      {/* Clients Table */}
      <div className={`${CM_TOKENS.card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {perms.canBulkAction && (
                  <th className={`${CM_TOKENS.th} w-10`}>
                    <input
                      type="checkbox"
                      checked={filtered.length > 0 && selectedIds.length === filtered.length}
                      onChange={(e) => toggleAll(e.target.checked)}
                    />
                  </th>
                )}
                {visibleCols.includes('clientCode') && <th className={CM_TOKENS.th}>Client ID</th>}
                {visibleCols.includes('companyName') && <th className={CM_TOKENS.th}>Company Name</th>}
                {visibleCols.includes('industry') && <th className={CM_TOKENS.th}>Industry</th>}
                {visibleCols.includes('clientType') && <th className={CM_TOKENS.th}>Client Type</th>}
                {visibleCols.includes('primaryContact') && <th className={CM_TOKENS.th}>Primary POC</th>}
                {visibleCols.includes('assignedSales') && <th className={CM_TOKENS.th}>Assigned Sales</th>}
                {visibleCols.includes('status') && <th className={CM_TOKENS.th}>Status</th>}
                {visibleCols.includes('contractEndDate') && <th className={CM_TOKENS.th}>Contract End</th>}
                {visibleCols.includes('tags') && <th className={CM_TOKENS.th}>Tags</th>}
                <th className={`${CM_TOKENS.th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={visibleCols.length + (perms.canBulkAction ? 2 : 1)}
                    className="py-12 px-4 text-center text-xs text-[#686051]"
                  >
                    No clients match your current filters.
                    {perms.canCreateClient && (
                      <div className="mt-3">
                        <button type="button" onClick={onAddClient} className={CM_TOKENS.btnPrimary}>
                          <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Add First Client
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const expiring = isContractExpiringSoon(c.contractEndDate);
                  return (
                    <tr key={c.id} className="hover:bg-[#FDFBF7] transition-colors">
                      {perms.canBulkAction && (
                        <td className={CM_TOKENS.td}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(c.id)}
                            onChange={() => toggleRow(c.id)}
                          />
                        </td>
                      )}
                      {visibleCols.includes('clientCode') && (
                        <td className={`${CM_TOKENS.td} font-mono font-semibold text-[#9A762B] whitespace-nowrap`}>
                          {c.clientCode || 'CL-0001'}
                        </td>
                      )}
                      {visibleCols.includes('companyName') && (
                        <td className={CM_TOKENS.td}>
                          <button
                            type="button"
                            onClick={() => onViewClient(c.id)}
                            className="font-semibold text-[#161922] hover:text-[#9A762B] text-left"
                          >
                            {c.companyName}
                          </button>
                          <div className="text-[11px] text-[#8A8273]">
                            {[c.city, c.country].filter(Boolean).join(', ') || c.email || '—'}
                          </div>
                        </td>
                      )}
                      {visibleCols.includes('industry') && (
                        <td className={CM_TOKENS.td}>{c.industry}</td>
                      )}
                      {visibleCols.includes('clientType') && (
                        <td className={CM_TOKENS.td}>{c.clientType || 'Direct Client'}</td>
                      )}
                      {visibleCols.includes('primaryContact') && (
                        <td className={CM_TOKENS.td}>{c.primaryContact || 'Unassigned'}</td>
                      )}
                      {visibleCols.includes('assignedSales') && (
                        <td className={CM_TOKENS.td}>{c.assignedSalesExecutive || c.owner || '—'}</td>
                      )}
                      {visibleCols.includes('status') && (
                        <td className={`${CM_TOKENS.td} whitespace-nowrap`}>
                          <span className={statusColorClass(c.status || 'Active')}>
                            {c.status || 'Active'}
                          </span>
                        </td>
                      )}
                      {visibleCols.includes('contractEndDate') && (
                        <td className={`${CM_TOKENS.td} font-mono tabular-nums whitespace-nowrap`}>
                          <span className={expiring ? 'text-[#9A6700] font-semibold' : ''}>
                            {c.contractEndDate || '—'}
                          </span>
                        </td>
                      )}
                      {visibleCols.includes('tags') && (
                        <td className={`${CM_TOKENS.td} text-[#686051]`}>
                          {(c.tags || []).length ? (c.tags || []).join(' · ') : '—'}
                        </td>
                      )}
                      <td className={`${CM_TOKENS.td} text-right whitespace-nowrap`}>
                        <button
                          type="button"
                          onClick={() => onViewClient(c.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold rounded-lg bg-[#161922] text-[#F8F6F1] hover:bg-[#232836] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3 h-3 text-[#D4B475]" /> View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Tags Modal */}
      <Modal open={tagModalOpen} onClose={() => setTagModalOpen(false)} title="Add Tags to Selected Clients" maxWidth="max-w-md">
        <div className="space-y-4 text-xs">
          <div>
            <label className={CM_TOKENS.label}>Tags (comma-separated)</label>
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Priority, FinTech, Q1 Target"
              className={CM_TOKENS.input}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTagModalOpen(false)} className={CM_TOKENS.btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={handleAddBulkTags} className={CM_TOKENS.btnPrimary}>
              Apply Tags
            </button>
          </div>
        </div>
      </Modal>

      {/* Save Custom View Modal */}
      <Modal open={viewModalOpen} onClose={() => setViewModalOpen(false)} title="Save Custom View" maxWidth="max-w-sm">
        <div className="space-y-4 text-xs">
          <div>
            <label className={CM_TOKENS.label}>View Name</label>
            <input
              value={viewName}
              onChange={(e) => setViewName(e.target.value)}
              placeholder="e.g. Active Direct Clients"
              className={CM_TOKENS.input}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setViewModalOpen(false)} className={CM_TOKENS.btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={handleSaveCustomView} className={CM_TOKENS.btnPrimary}>
              Save View
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
