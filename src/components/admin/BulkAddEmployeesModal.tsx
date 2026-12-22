import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {ManagedUser} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {Modal} from '../shared/UIPrimitives';

interface BulkRowDraft {
  id: string;
  employeeCode: string;
  name: string;
  email: string;
  phone: string;
  departmentName: string;
  designation: string;
  roleId: string;
  reportingManager: string;
  joiningDate: string;
  status: ManagedUser['status'];
  password: string;
}

interface ParsedPreviewRow {
  rowNum: number;
  data: ManagedUser | null;
  displayName: string;
  displayEmail: string;
  displayRole: string;
  displayDept: string;
  error?: string;
}

const inputCls =
  'w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === '\t') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

const TEMPLATE_HEADERS = [
  'Employee ID',
  'Name',
  'Email',
  'Phone',
  'Department',
  'Designation',
  'Role',
  'Reporting Manager',
  'Joining Date',
  'Status',
  'Password',
];

export function BulkAddEmployeesModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    managedUsers,
    customRoles,
    departments,
    designations,
    companies,
    bulkAddManagedUsers,
    notify,
  } = useAts();

  const [mode, setMode] = useState<'csv' | 'grid'>('csv');
  const [csvText, setCsvText] = useState('');
  const [defaultPassword, setDefaultPassword] = useState('Password@123');
  const today = new Date().toISOString().slice(0, 10);

  const makeBlankRow = (idx: number): BulkRowDraft => ({
    id: `br-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
    employeeCode: '',
    name: '',
    email: '',
    phone: '',
    departmentName: departments[2]?.name || 'Recruitment Department',
    designation: designations[2]?.name || 'Recruiter',
    roleId: 'recruiter',
    reportingManager: '',
    joiningDate: today,
    status: 'Active',
    password: '',
  });

  const [gridRows, setGridRows] = useState<BulkRowDraft[]>(() => [
    makeBlankRow(0),
    makeBlankRow(1),
    makeBlankRow(2),
  ]);

  const existingEmails = useMemo(
    () => new Set(managedUsers.map((u) => u.email.trim().toLowerCase())),
    [managedUsers]
  );

  const downloadTemplate = () => {
    const sampleHeader = TEMPLATE_HEADERS.join(',');
    const sampleRow =
      'EMP-0201,Alex Rivera,alex.rivera@company.com,+1 555-0101,Recruitment Department,Recruiter,Recruiter,,2026-01-15,Active,Password@123';
    const blob = new Blob([`${sampleHeader}\n${sampleRow}\n`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'employee-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('CSV template downloaded', 'info');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const resolveRole = (rawRole: string) => {
    const normalized = rawRole.trim().toLowerCase();
    return (
      customRoles.find(
        (r) => r.name.toLowerCase() === normalized || r.id.toLowerCase() === normalized
      ) ||
      customRoles.find((r) => r.id === 'recruiter') ||
      customRoles[0]
    );
  };

  const resolveStatus = (raw: string): ManagedUser['status'] => {
    const v = raw.trim().toLowerCase();
    if (v === 'inactive') return 'Inactive';
    if (v === 'locked') return 'Locked';
    if (v === 'terminated') return 'Terminated';
    return 'Active';
  };

  const csvPreview = useMemo<ParsedPreviewRow[]>(() => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];

    const firstCols = parseCsvLine(lines[0]).map((c) => c.toLowerCase());
    const looksLikeHeader =
      firstCols.some((c) => c === 'name' || c === 'email' || c === 'full name' || c === 'employee id');
    const dataLines = looksLikeHeader ? lines.slice(1) : lines;

    const seenInBatch = new Set<string>();
    const colIndex = (aliases: string[], fallback: number) => {
      if (!looksLikeHeader) return fallback;
      const idx = firstCols.findIndex((h) => aliases.includes(h));
      return idx >= 0 ? idx : -1;
    };

    const iCode = colIndex(['employee id', 'emp id', 'code', 'id'], 0);
    const iName = colIndex(['name', 'full name', 'employee name'], 1);
    const iEmail = colIndex(['email', 'email address'], 2);
    const iPhone = colIndex(['phone', 'mobile', 'phone number'], 3);
    const iDept = colIndex(['department', 'dept'], 4);
    const iDes = colIndex(['designation', 'title', 'job title'], 5);
    const iRole = colIndex(['role', 'system role'], 6);
    const iMgr = colIndex(['reporting manager', 'manager'], 7);
    const iJoin = colIndex(['joining date', 'join date', 'start date'], 8);
    const iStatus = colIndex(['status'], 9);
    const iPw = colIndex(['password', 'temp password'], 10);

    const getVal = (cols: string[], idx: number) => (idx >= 0 ? (cols[idx] || '').trim() : '');

    return dataLines.map((line, idx) => {
      const cols = parseCsvLine(line);
      const rawCode = getVal(cols, iCode);
      const name = getVal(cols, iName);
      const email = getVal(cols, iEmail).toLowerCase();
      const phone = getVal(cols, iPhone);
      const deptName = getVal(cols, iDept) || departments[2]?.name || 'Recruitment Department';
      const desName = getVal(cols, iDes) || designations[0]?.name || 'Recruiter';
      const roleObj = resolveRole(getVal(cols, iRole) || desName);
      const manager = getVal(cols, iMgr);
      const joinDate = getVal(cols, iJoin) || today;
      const status = resolveStatus(getVal(cols, iStatus));
      const pw = getVal(cols, iPw) || defaultPassword || 'Password@123';

      if (!name || !email) {
        return {
          rowNum: idx + 1,
          data: null,
          displayName: name || '—',
          displayEmail: email || '—',
          displayRole: roleObj?.name || 'Recruiter',
          displayDept: deptName,
          error: 'Missing name or email',
        };
      }
      if (!EMAIL_RE.test(email)) {
        return {
          rowNum: idx + 1,
          data: null,
          displayName: name,
          displayEmail: email,
          displayRole: roleObj?.name || 'Recruiter',
          displayDept: deptName,
          error: 'Invalid email format',
        };
      }
      if (existingEmails.has(email) || seenInBatch.has(email)) {
        return {
          rowNum: idx + 1,
          data: null,
          displayName: name,
          displayEmail: email,
          displayRole: roleObj?.name || 'Recruiter',
          displayDept: deptName,
          error: 'Duplicate email',
        };
      }
      seenInBatch.add(email);

      const user: ManagedUser = {
        id: `emp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        employeeCode:
          rawCode || `EMP-${String(managedUsers.length + seenInBatch.size + 100).padStart(4, '0')}`,
        name,
        email,
        phone,
        password: pw,
        role: roleObj?.name || 'Recruiter',
        roleId: roleObj?.id || 'recruiter',
        department: deptName.toLowerCase().includes('sales') ? 'Sales' : 'Recruitment',
        departmentName: deptName,
        designation: desName,
        reportingManager: manager,
        companyId: companies[0]?.id || '',
        companyName: companies[0]?.name || '',
        joiningDate: joinDate,
        mfaEnabled: false,
        documents: [],
        status,
        createdAt: today,
      };
      return {
        rowNum: idx + 1,
        data: user,
        displayName: name,
        displayEmail: email,
        displayRole: user.role,
        displayDept: deptName,
      };
    });
  }, [csvText, defaultPassword, departments, designations, customRoles, companies, managedUsers.length, existingEmails, today]);

  const validCsvUsers = useMemo(
    () => csvPreview.filter((r): r is ParsedPreviewRow & {data: ManagedUser} => r.data !== null).map((r) => r.data),
    [csvPreview]
  );

  const gridValidation = useMemo(() => {
    const seen = new Set<string>();
    const valid: ManagedUser[] = [];
    const errors: Record<string, string> = {};

    gridRows.forEach((row, idx) => {
      const name = row.name.trim();
      const email = row.email.trim().toLowerCase();
      if (!name && !email) return; // skip completely blank rows
      if (!name || !email) {
        errors[row.id] = 'Name & email required';
        return;
      }
      if (!EMAIL_RE.test(email)) {
        errors[row.id] = 'Invalid email';
        return;
      }
      if (existingEmails.has(email) || seen.has(email)) {
        errors[row.id] = 'Duplicate email';
        return;
      }
      seen.add(email);
      const roleObj = customRoles.find((r) => r.id === row.roleId);
      valid.push({
        id: `emp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        employeeCode:
          row.employeeCode.trim() ||
          `EMP-${String(managedUsers.length + seen.size + 100).padStart(4, '0')}`,
        name,
        email,
        phone: row.phone.trim(),
        password: row.password.trim() || defaultPassword || 'Password@123',
        role: roleObj?.name || 'Recruiter',
        roleId: row.roleId,
        department: row.departmentName.toLowerCase().includes('sales') ? 'Sales' : 'Recruitment',
        departmentName: row.departmentName,
        designation: row.designation,
        reportingManager: row.reportingManager,
        companyId: companies[0]?.id || '',
        companyName: companies[0]?.name || '',
        joiningDate: row.joiningDate || today,
        mfaEnabled: false,
        documents: [],
        status: row.status,
        createdAt: today,
      });
    });

    return {valid, errors};
  }, [gridRows, existingEmails, customRoles, managedUsers.length, defaultPassword, companies, today]);

  const handleImport = () => {
    const usersToAdd = mode === 'csv' ? validCsvUsers : gridValidation.valid;
    if (usersToAdd.length === 0) {
      notify('No valid employees to import.', 'warning');
      return;
    }
    bulkAddManagedUsers(usersToAdd);
    setCsvText('');
    setGridRows([makeBlankRow(0), makeBlankRow(1), makeBlankRow(2)]);
    onClose();
  };

  const updateGridRow = (id: string, patch: Partial<BulkRowDraft>) => {
    setGridRows((prev) => prev.map((r) => (r.id === id ? {...r, ...patch} : r)));
  };

  const activeCount = mode === 'csv' ? validCsvUsers.length : gridValidation.valid.length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bulk Add Employees"
      maxWidth="max-w-5xl"
    >
      <div className="space-y-4 text-xs">
        {/* Mode Switcher + Default Password */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setMode('csv')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'csv'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-3.5 h-3.5" /> CSV Upload / Paste
            </button>
            <button
              type="button"
              onClick={() => setMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> Multi-Row Entry
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-slate-600 whitespace-nowrap">
              Default Password:
            </label>
            <input
              value={defaultPassword}
              onChange={(e) => setDefaultPassword(e.target.value)}
              className="w-36 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        {mode === 'csv' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[11px] text-slate-600">
                Upload a <span className="font-mono font-semibold">.csv</span> file or paste spreadsheet rows directly below. Employee IDs are auto-generated if left blank.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" /> Download Template
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload CSV
                  <input
                    type="file"
                    accept=".csv,.txt,text/csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`${TEMPLATE_HEADERS.join(',')}\nEMP-0201,Alex Rivera,alex@company.com,+1 555-0101,Recruitment Department,Recruiter,Recruiter,,${today},$65000,Active,Password@123`}
              className="w-full px-3 py-2.5 text-[11px] font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />

            {csvPreview.length > 0 && (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-800">
                    Validation Preview ({csvPreview.length} rows)
                  </span>
                  <span className="flex items-center gap-3 font-semibold">
                    <span className="text-emerald-700">{validCsvUsers.length} Valid</span>
                    {csvPreview.length - validCsvUsers.length > 0 && (
                      <span className="text-rose-600">
                        {csvPreview.length - validCsvUsers.length} Skipped
                      </span>
                    )}
                  </span>
                </div>
                <div className="max-h-56 overflow-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-white border-b border-slate-100 text-slate-500 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">#</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">Email</th>
                        <th className="py-2 px-3">Department</th>
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {csvPreview.map((r) => (
                        <tr key={r.rowNum} className={r.error ? 'bg-rose-50/40' : ''}>
                          <td className="py-2 px-3 font-mono text-slate-400">{r.rowNum}</td>
                          <td className="py-2 px-3 font-semibold text-slate-900">{r.displayName}</td>
                          <td className="py-2 px-3 font-mono text-slate-600">{r.displayEmail}</td>
                          <td className="py-2 px-3 text-slate-600">{r.displayDept}</td>
                          <td className="py-2 px-3 text-slate-700">{r.displayRole}</td>
                          <td className="py-2 px-3">
                            {r.error ? (
                              <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                                <AlertTriangle className="w-3 h-3" /> {r.error}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-3 h-3" /> Ready
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Enter multiple employees inline. Completely empty rows are ignored automatically.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setGridRows((prev) => [...prev, makeBlankRow(prev.length)])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <Plus className="w-3 h-3" /> Add Row
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGridRows((prev) => [
                      ...prev,
                      ...Array.from({length: 5}, (_, i) => makeBlankRow(prev.length + i)),
                    ])
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <Plus className="w-3 h-3" /> Add 5 Rows
                </button>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-72 overflow-y-auto">
              <table className="w-full text-left text-[11px] min-w-[900px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 sticky top-0 z-10">
                  <tr>
                    <th className="py-2 px-2">Name *</th>
                    <th className="py-2 px-2">Email *</th>
                    <th className="py-2 px-2">Phone</th>
                    <th className="py-2 px-2">Department</th>
                    <th className="py-2 px-2">Designation</th>
                    <th className="py-2 px-2">Role</th>
                    <th className="py-2 px-2 w-8"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {gridRows.map((row) => {
                    const rowErr = gridValidation.errors[row.id];
                    return (
                      <tr key={row.id} className={rowErr ? 'bg-rose-50/40' : ''}>
                        <td className="p-1.5">
                          <input
                            value={row.name}
                            onChange={(e) => updateGridRow(row.id, {name: e.target.value})}
                            placeholder="Full Name"
                            className={inputCls}
                          />
                        </td>
                        <td className="p-1.5">
                          <input
                            type="email"
                            value={row.email}
                            onChange={(e) => updateGridRow(row.id, {email: e.target.value})}
                            placeholder="email@company.com"
                            className={inputCls}
                          />
                          {rowErr && (
                            <div className="text-[10px] text-rose-600 mt-0.5 px-1">{rowErr}</div>
                          )}
                        </td>
                        <td className="p-1.5">
                          <input
                            value={row.phone}
                            onChange={(e) => updateGridRow(row.id, {phone: e.target.value})}
                            placeholder="+1 555-..."
                            className={inputCls}
                          />
                        </td>
                        <td className="p-1.5">
                          <select
                            value={row.departmentName}
                            onChange={(e) =>
                              updateGridRow(row.id, {departmentName: e.target.value})
                            }
                            className={inputCls}
                          >
                            {departments.map((d) => (
                              <option key={d.id} value={d.name}>{d.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-1.5">
                          <select
                            value={row.designation}
                            onChange={(e) =>
                              updateGridRow(row.id, {designation: e.target.value})
                            }
                            className={inputCls}
                          >
                            {designations.map((d) => (
                              <option key={d.id} value={d.name}>{d.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-1.5">
                          <select
                            value={row.roleId}
                            onChange={(e) => updateGridRow(row.id, {roleId: e.target.value})}
                            className={inputCls}
                          >
                            {customRoles.map((r) => (
                              <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-1.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setGridRows((prev) =>
                                prev.length > 1 ? prev.filter((r) => r.id !== row.id) : prev
                              )
                            }
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            title="Remove row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-[11px] font-medium text-slate-500">
            {activeCount} valid employee{activeCount === 1 ? '' : 's'} ready to add
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={activeCount === 0}
              onClick={handleImport}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Users className="w-3.5 h-3.5" /> Import {activeCount} Employee{activeCount === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
