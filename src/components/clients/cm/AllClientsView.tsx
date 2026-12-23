import React, {useMemo, useRef, useState} from 'react';
import {
  ArrowRightLeft,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Tag,
  Upload,
} from 'lucide-react';
import {ClientAccount} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {
  canReassignClient,
  resolveClientRoleTier,
} from '../../../utils/clientAccessControl';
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

interface AllClientsViewProps {
  clients: ClientAccount[];
  perms: ClientPermissions;
  onAddClient: () => void;
  onViewClient: (clientId: string) => void;
  onEditClient: (client: ClientAccount) => void;
}

function getLastFollowUp(client: ClientAccount): string {
  const dates = (client.clientActivities || [])
    .map((a) => a.activityDate || a.nextFollowUpDate || '')
    .filter(Boolean)
    .sort()
    .reverse();
  return dates[0] || client.nextFollowUpDate || '—';
}

export function AllClientsView({
  clients,
  perms,
  onAddClient,
  onViewClient,
  onEditClient,
}: AllClientsViewProps) {
  const {addClient, updateClient, reassignClient, managedUsers, currentUser, notify} = useAts();
  const importRef = useRef<HTMLInputElement>(null);

  const roleTier = useMemo(() => resolveClientRoleTier(currentUser), [currentUser]);
  const isSalesExecView = roleTier === 'sales-exec';
  const showHierarchyCols = !isSalesExecView;

  const salesManagerOptions = useMemo(() => {
    const dynamic = managedUsers
      .filter(
        (u) =>
          u.status === 'Active' &&
          u.department === 'Sales' &&
          (u.designation || u.role).toLowerCase().includes('manager')
      )
      .map((u) => u.name);
    return Array.from(new Set([...dynamic, ...SALES_MANAGERS]));
  }, [managedUsers]);

  const salesTeamLeadOptions = useMemo(() => {
    const dynamic = managedUsers
      .filter(
        (u) =>
          u.status === 'Active' &&
          u.department === 'Sales' &&
          (u.designation || u.role).toLowerCase().includes('lead')
      )
      .map((u) => u.name);
    return Array.from(new Set([...dynamic, ...SALES_TEAM_LEADS]));
  }, [managedUsers]);

  const salesExecOptions = useMemo(() => {
    const dynamic = managedUsers
      .filter((u) => u.status === 'Active' && u.department === 'Sales')
      .map((u) => u.name);
    return Array.from(new Set([...dynamic, ...SALES_EXECUTIVES]));
  }, [managedUsers]);

  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('All');
  const [clientType, setClientType] = useState('All');
  const [status, setStatus] = useState('All');
  const [salesManager, setSalesManager] = useState('All');
  const [salesTeamLead, setSalesTeamLead] = useState('All');
  const [salesExec, setSalesExec] = useState('All');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name-asc' | 'name-desc'>('newest');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkExec, setBulkExec] = useState<string>(salesExecOptions[0] || SALES_EXECUTIVES[0]);
  const [tagModalOpen, setTagModalOpen] = useState(false);
  const [tagInput, setTagInput] = useState('');

  // Reassign Client Modal
  const [reassignTarget, setReassignTarget] = useState<ClientAccount | null>(null);
  const [reassignOwner, setReassignOwner] = useState<string>(salesExecOptions[0] || SALES_EXECUTIVES[0]);
  const [reassignReason, setReassignReason] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = clients.filter((c) => {
      if (q) {
        const hay = `${c.clientCode || ''} ${c.companyName} ${c.email || ''} ${c.primaryContact || ''} ${c.industry || ''} ${c.owner || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (industry !== 'All' && c.industry !== industry) return false;
      if (clientType !== 'All' && (c.clientType || 'Direct Client') !== clientType) return false;
      if (status !== 'All' && (c.status || 'Active') !== status) return false;
      if (showHierarchyCols && salesManager !== 'All' && (c.assignedSalesManager || '') !== salesManager) return false;
      if (showHierarchyCols && salesTeamLead !== 'All' && (c.assignedSalesTeamLead || '') !== salesTeamLead) return false;
      if (showHierarchyCols && salesExec !== 'All' && (c.assignedSalesExecutive || c.owner || '') !== salesExec) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name-asc') return a.companyName.localeCompare(b.companyName);
      if (sortBy === 'name-desc') return b.companyName.localeCompare(a.companyName);
      const da = a.createdAt || a.dateOfAcquisition || '';
      const db = b.createdAt || b.dateOfAcquisition || '';
      return sortBy === 'oldest' ? da.localeCompare(db) : db.localeCompare(da);
    });
  }, [clients, search, industry, clientType, status, salesManager, salesTeamLead, salesExec, sortBy, showHierarchyCols]);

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
    let count = 0;
    selectedIds.forEach((id) => {
      if (reassignClient(id, bulkExec, 'Bulk reassignment')) count += 1;
    });
    if (count > 0) {
      notify(`${count} client(s) reassigned to ${bulkExec}`, 'success');
    }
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

  const handleOpenReassign = (client: ClientAccount) => {
    setReassignTarget(client);
    const currentOwner = client.assignedSalesExecutive || client.owner || '';
    const alternate = salesExecOptions.find((n) => n !== currentOwner) || salesExecOptions[0] || '';
    setReassignOwner(alternate);
    setReassignReason('');
  };

  const handleConfirmReassign = () => {
    if (!reassignTarget || !reassignOwner) return;
    const ok = reassignClient(
      reassignTarget.id,
      reassignOwner,
      reassignReason.trim() || 'Reassigned via Client Management'
    );
    if (ok) {
      setReassignTarget(null);
      setReassignReason('');
    }
  };

  const exportPayload = filtered.map((c) => ({
    'Client ID': c.clientCode || c.id,
    'Company Name': c.companyName,
    'Client Owner': c.assignedSalesExecutive || c.owner,
    ...(showHierarchyCols
      ? {
          'Assigned Sales Team Lead': c.assignedSalesTeamLead || '',
          'Sales Manager': c.assignedSalesManager || '',
        }
      : {}),
    Industry: c.industry,
    'Contact Person': c.primaryContact,
    Status: c.status || 'Active',
    'Created Date': c.createdAt || '',
    'Last Follow-up': getLastFollowUp(c),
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
        addClient({
          id: `cli-imp-${Date.now()}-${idx}`,
          clientCode: generateNextClientCode(clients),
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
          owner: currentUser?.name || '',
          createdAt: todayIso(),
          createdBy: currentUser?.name || '',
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

  const activeCount = clients.filter((c) => (c.status || 'Active') === 'Active').length;
  const draftCount = clients.filter((c) => c.status === 'Draft').length;
  const expiringCount = clients.filter(
    (c) => c.status !== 'Draft' && isContractExpiringSoon(c.contractEndDate)
  ).length;

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: isSalesExecView ? 'My Clients' : 'Authorized Clients',
            value: clients.length,
            note: isSalesExecView ? 'Strictly your owned accounts' : 'Visible to your role',
          },
          {label: 'Active Clients', value: activeCount, note: 'Currently active'},
          {label: 'Draft Clients', value: draftCount, note: 'Saved drafts'},
          {label: 'Expiring Contracts', value: expiringCount, note: 'Within 30 days'},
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
        <div
          className={`grid grid-cols-2 ${
            showHierarchyCols ? 'sm:grid-cols-4 lg:grid-cols-7' : 'sm:grid-cols-4'
          } gap-2.5 pt-2 border-t border-[#EFEAE0]`}
        >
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
          {showHierarchyCols && (
            <>
              <select value={salesManager} onChange={(e) => setSalesManager(e.target.value)} className={CM_TOKENS.select}>
                <option value="All">All Sales Managers</option>
                {salesManagerOptions.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <select value={salesTeamLead} onChange={(e) => setSalesTeamLead(e.target.value)} className={CM_TOKENS.select}>
                <option value="All">All Team Leads</option>
                {salesTeamLeadOptions.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <select value={salesExec} onChange={(e) => setSalesExec(e.target.value)} className={CM_TOKENS.select}>
                <option value="All">All Sales Owners</option>
                {salesExecOptions.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'name-asc' | 'name-desc')}
            className={CM_TOKENS.select}
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="name-asc">Sort: Name A–Z</option>
            <option value="name-desc">Sort: Name Z–A</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar (Admin / Manager only) */}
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
                {salesExecOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleBulkAssign}
                className="px-3 py-1.5 rounded-lg bg-[#C4A052] text-[#161922] font-semibold hover:bg-[#DFC487]"
              >
                Reassign Owner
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

      {/* Role-aware Clients Table */}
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
                <th className={CM_TOKENS.th}>Client ID</th>
                <th className={CM_TOKENS.th}>Company Name</th>
                <th className={CM_TOKENS.th}>Client Owner</th>
                {showHierarchyCols && <th className={CM_TOKENS.th}>Assigned Sales Team Lead</th>}
                <th className={CM_TOKENS.th}>Industry</th>
                {showHierarchyCols && <th className={CM_TOKENS.th}>Contact Person</th>}
                <th className={CM_TOKENS.th}>{showHierarchyCols ? 'Client Status' : 'Status'}</th>
                {showHierarchyCols && <th className={CM_TOKENS.th}>Created Date</th>}
                {showHierarchyCols && <th className={CM_TOKENS.th}>Last Follow-up</th>}
                <th className={`${CM_TOKENS.th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={showHierarchyCols ? 11 : 7}
                    className="py-12 px-4 text-center text-xs text-[#686051]"
                  >
                    {clients.length === 0
                      ? isSalesExecView
                        ? 'You have not added any clients yet. Clients created by you are private to your account, your Team Lead, Sales Manager, and Admin.'
                        : 'No client accounts are registered yet.'
                      : 'No clients match your current filters.'}
                    {perms.canCreateClient && (
                      <div className="mt-3">
                        <button type="button" onClick={onAddClient} className={CM_TOKENS.btnPrimary}>
                          <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Add New Client
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const allowReassign = canReassignClient(c, currentUser, managedUsers);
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
                      <td className={`${CM_TOKENS.td} font-mono font-semibold text-[#9A762B] whitespace-nowrap`}>
                        {c.clientCode || 'CL-0001'}
                      </td>
                      <td className={CM_TOKENS.td}>
                        <button
                          type="button"
                          onClick={() => onViewClient(c.id)}
                          className="font-semibold text-[#161922] hover:text-[#9A762B] text-left cursor-pointer"
                        >
                          {c.companyName}
                        </button>
                        <div className="text-[11px] text-[#8A8273]">
                          {[c.city, c.country].filter(Boolean).join(', ') || c.email || '—'}
                        </div>
                      </td>
                      <td className={`${CM_TOKENS.td} whitespace-nowrap font-medium`}>
                        {c.assignedSalesExecutive || c.owner || '—'}
                      </td>
                      {showHierarchyCols && (
                        <td className={`${CM_TOKENS.td} whitespace-nowrap`}>
                          {c.assignedSalesTeamLead || '—'}
                        </td>
                      )}
                      <td className={CM_TOKENS.td}>{c.industry}</td>
                      {showHierarchyCols && (
                        <td className={CM_TOKENS.td}>{c.primaryContact || 'Unassigned'}</td>
                      )}
                      <td className={`${CM_TOKENS.td} whitespace-nowrap`}>
                        <span className={statusColorClass(c.status || 'Active')}>
                          {c.status || 'Active'}
                        </span>
                      </td>
                      {showHierarchyCols && (
                        <td className={`${CM_TOKENS.td} font-mono tabular-nums whitespace-nowrap text-[#686051]`}>
                          {(c.createdAt || '').slice(0, 10) || '—'}
                        </td>
                      )}
                      {showHierarchyCols && (
                        <td className={`${CM_TOKENS.td} font-mono tabular-nums whitespace-nowrap text-[#686051]`}>
                          {getLastFollowUp(c)}
                        </td>
                      )}
                      <td className={`${CM_TOKENS.td} text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewClient(c.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[#161922] text-[#F8F6F1] hover:bg-[#232836] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3 h-3 text-[#D4B475]" /> View
                          </button>
                          {perms.canEditClient && (
                            <button
                              type="button"
                              onClick={() => onEditClient(c)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[#FFFFFF] text-[#161922] border border-[#D8D0C0] hover:border-[#B58E3E] transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                          )}
                          {allowReassign && (
                            <button
                              type="button"
                              onClick={() => handleOpenReassign(c)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg bg-[#FDFBF7] text-[#9A762B] border border-[#C4A052]/50 hover:bg-[#F4F0E7] transition-colors cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3 h-3" /> Reassign
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reassign Client Modal */}
      <Modal
        open={Boolean(reassignTarget)}
        onClose={() => setReassignTarget(null)}
        title={`Reassign Client — ${reassignTarget?.companyName || ''}`}
        maxWidth="max-w-md"
      >
        {reassignTarget && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-[#F4F0E7] border border-[#E6E0D4] space-y-1">
              <div>
                <span className="text-[#686051]">Client ID:</span>{' '}
                <span className="font-mono font-semibold text-[#9A762B]">{reassignTarget.clientCode}</span>
              </div>
              <div>
                <span className="text-[#686051]">Current Owner:</span>{' '}
                <strong className="text-[#161922]">
                  {reassignTarget.assignedSalesExecutive || reassignTarget.owner}
                </strong>
              </div>
              <p className="text-[11px] text-[#686051] pt-1">
                Reassigning immediately grants the new owner access, removes the previous owner&apos;s access, and logs the transfer in Client Ownership History.
              </p>
            </div>
            <div>
              <label className={CM_TOKENS.label}>New Client Owner</label>
              <select
                value={reassignOwner}
                onChange={(e) => setReassignOwner(e.target.value)}
                className={CM_TOKENS.select}
              >
                {salesExecOptions.map((name) => (
                  <option key={name} value={name}>
                    {name}
                    {name === (reassignTarget.assignedSalesExecutive || reassignTarget.owner) ? ' (Current)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Reason / Handover Note</label>
              <textarea
                rows={2}
                value={reassignReason}
                onChange={(e) => setReassignReason(e.target.value)}
                placeholder="Territory realignment, leave coverage, workload balance..."
                className={CM_TOKENS.input}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setReassignTarget(null)} className={CM_TOKENS.btnSecondary}>
                Cancel
              </button>
              <button type="button" onClick={handleConfirmReassign} className={CM_TOKENS.btnPrimary}>
                Confirm Reassignment
              </button>
            </div>
          </div>
        )}
      </Modal>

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
    </div>
  );
}
