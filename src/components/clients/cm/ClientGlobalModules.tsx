import React, {useMemo, useState} from 'react';
import {Download, ExternalLink, Mail, Phone, Plus, Search} from 'lucide-react';
import {ClientAccount, ClientContact} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {
  contactBelongsToAuthorizedClients,
  recordMatchesAuthorizedClients,
} from '../../../utils/clientAccessControl';
import {exportCsv} from '../../shared/UIPrimitives';
import {
  ClientPermissions,
  CM_TOKENS,
  exportRowsToExcel,
  statusColorClass,
  todayIso,
} from './cmTheme';
import {ClientContactModal} from './ClientContactModal';
import {ClientJobOrderModal} from './ClientJobOrderModal';

interface SharedModuleProps {
  clients: ClientAccount[];
  perms: ClientPermissions;
  onViewClient: (clientId: string) => void;
}

export function ClientContactsModule({clients, perms, onViewClient}: SharedModuleProps) {
  const {contacts} = useAts();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ClientContact | null>(null);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((ct) => {
      if (ct.isCompanyRecord || ct.archived) return false;
      if (!contactBelongsToAuthorizedClients(ct, clients)) return false;
      if (!q) return true;
      return `${ct.contactCode || ''} ${ct.name} ${ct.company} ${ct.email} ${ct.title}`.toLowerCase().includes(q);
    });
  }, [contacts, clients, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-3.5 h-3.5 text-[#8A8273] absolute left-3 top-2.5" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search contacts, client, email..." className={`${CM_TOKENS.input} pl-8`} />
        </div>
        {perms.canManageContacts && clients.length > 0 && (
          <button type="button" onClick={() => { setEditing(null); setModalOpen(true); }} className={CM_TOKENS.btnPrimary}>
            <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Add Contact
          </button>
        )}
      </div>

      <div className={`${CM_TOKENS.card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={CM_TOKENS.th}>Contact ID</th>
              <th className={CM_TOKENS.th}>Name &amp; Title</th>
              <th className={CM_TOKENS.th}>Company</th>
              <th className={CM_TOKENS.th}>Role</th>
              <th className={CM_TOKENS.th}>Email &amp; Phone</th>
              <th className={CM_TOKENS.th}>Status</th>
              <th className={`${CM_TOKENS.th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-xs text-[#686051]">No authorized client contacts found.</td></tr>
            ) : (
              list.map((ct) => (
                <tr key={ct.id} className="hover:bg-[#FDFBF7]">
                  <td className={`${CM_TOKENS.td} font-mono text-[#9A762B]`}>{ct.contactCode || 'CNT'}</td>
                  <td className={CM_TOKENS.td}>
                    <div className="font-semibold">{ct.name} {ct.primaryContact && <span className="text-[#9A762B] text-[11px]">· Primary</span>}</div>
                    <div className="text-[11px] text-[#686051]">{ct.title}</div>
                  </td>
                  <td className={CM_TOKENS.td}>
                    <button
                      type="button"
                      onClick={() => {
                        const match = clients.find((c) => c.id === ct.clientId || c.companyName.toLowerCase() === ct.company.toLowerCase());
                        if (match) onViewClient(match.id);
                      }}
                      className="font-medium hover:text-[#9A762B]"
                    >
                      {ct.company}
                    </button>
                  </td>
                  <td className={CM_TOKENS.td}>{ct.contactRole || ct.roleType}</td>
                  <td className={CM_TOKENS.td}>
                    <div>{ct.email}</div>
                    <div className="font-mono text-[11px] text-[#686051]">{ct.phone || '—'}</div>
                  </td>
                  <td className={CM_TOKENS.td}><span className={statusColorClass(ct.status || 'Active')}>{ct.status || 'Active'}</span></td>
                  <td className={`${CM_TOKENS.td} text-right whitespace-nowrap`}>
                    <div className="inline-flex items-center gap-1">
                      {ct.email && <a href={`mailto:${ct.email}`} className={CM_TOKENS.btnGhost}><Mail className="w-3.5 h-3.5" /></a>}
                      {ct.phone && <a href={`tel:${ct.phone}`} className={CM_TOKENS.btnGhost}><Phone className="w-3.5 h-3.5" /></a>}
                      {ct.linkedInUrl && <a href={ct.linkedInUrl} target="_blank" rel="noreferrer" className={CM_TOKENS.btnGhost}><ExternalLink className="w-3.5 h-3.5" /></a>}
                      {perms.canManageContacts && (
                        <button type="button" onClick={() => { setEditing(ct); setModalOpen(true); }} className={CM_TOKENS.btnGhost}>
                          Edit
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ClientContactModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        client={null}
        clients={clients}
        editingContact={editing}
      />
    </div>
  );
}

export function ClientFollowUpsModule({clients, onViewClient}: SharedModuleProps) {
  const [search, setSearch] = useState('');
  const today = todayIso();

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .flatMap((c) =>
        (c.clientActivities || [])
          .filter((a) => Boolean(a.nextFollowUpDate))
          .map((a) => ({...a, clientId: c.id, clientCode: c.clientCode, owner: c.assignedSalesExecutive || c.owner}))
      )
      .filter((item) => {
        if (!q) return true;
        return `${item.clientName} ${item.clientCode || ''} ${item.contactPerson} ${item.description} ${item.owner || ''}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (a.nextFollowUpDate || '').localeCompare(b.nextFollowUpDate || ''));
  }, [clients, search]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="w-3.5 h-3.5 text-[#8A8273] absolute left-3 top-2.5" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search follow-ups by client, contact, or owner..."
          className={`${CM_TOKENS.input} pl-8`}
        />
      </div>
      <div className={`${CM_TOKENS.card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={CM_TOKENS.th}>Follow-up Date</th>
              <th className={CM_TOKENS.th}>Client</th>
              <th className={CM_TOKENS.th}>Contact</th>
              <th className={CM_TOKENS.th}>Owner</th>
              <th className={CM_TOKENS.th}>Type &amp; Summary</th>
              <th className={CM_TOKENS.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-xs text-[#686051]">
                  No follow-ups scheduled across your authorized clients yet. Open a client profile to schedule a follow-up.
                </td>
              </tr>
            ) : (
              list.map((f) => {
                const isOverdue = Boolean(f.nextFollowUpDate && f.nextFollowUpDate < today && f.status !== 'Completed');
                const isDueToday = Boolean(f.nextFollowUpDate && f.nextFollowUpDate === today && f.status !== 'Completed');
                return (
                  <tr key={f.id} className="hover:bg-[#FDFBF7]">
                    <td className={`${CM_TOKENS.td} font-mono whitespace-nowrap`}>
                      <span className={isOverdue ? 'text-[#991B1B] font-semibold' : isDueToday ? 'text-[#9A6700] font-semibold' : 'text-[#161922]'}>
                        {f.nextFollowUpDate}
                        {isOverdue ? ' · Overdue' : isDueToday ? ' · Today' : ''}
                      </span>
                    </td>
                    <td className={CM_TOKENS.td}>
                      <button
                        type="button"
                        onClick={() => onViewClient(f.clientId)}
                        className="font-semibold text-[#161922] hover:text-[#9A762B]"
                      >
                        {f.clientName}
                      </button>
                      <div className="text-[11px] font-mono text-[#8A8273]">{f.clientCode || '—'}</div>
                    </td>
                    <td className={CM_TOKENS.td}>{f.contactPerson || '—'}</td>
                    <td className={CM_TOKENS.td}>{f.owner || f.assignedEmployee || '—'}</td>
                    <td className={CM_TOKENS.td}>
                      <span className="font-medium">{f.activityType}:</span> {f.description}
                    </td>
                    <td className={CM_TOKENS.td}>
                      <span className={statusColorClass(f.status)}>{f.status}</span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClientOwnershipHistoryModule({clients, onViewClient}: SharedModuleProps) {
  const [search, setSearch] = useState('');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const collected = clients.flatMap((c) => {
      const entries = c.ownershipHistory && c.ownershipHistory.length > 0
        ? c.ownershipHistory
        : [
            {
              id: `init-${c.id}`,
              activity: 'Client Created' as const,
              timestamp: c.createdAt || '',
              actor: c.createdBy || c.owner || 'System',
              previousOwner: undefined,
              newOwner: c.assignedSalesExecutive || c.owner || '',
              assignedManager: c.assignedSalesManager || '—',
              assignedTeamLead: c.assignedSalesTeamLead || '—',
              details: 'Initial client ownership record',
            },
          ];
      return entries.map((e) => ({
        ...e,
        clientId: c.id,
        clientCode: c.clientCode || c.id,
        companyName: c.companyName,
      }));
    });

    return collected
      .filter((r) => {
        if (!q) return true;
        return `${r.clientCode} ${r.companyName} ${r.activity} ${r.previousOwner || ''} ${r.newOwner || ''} ${r.actor} ${r.assignedManager || ''} ${r.assignedTeamLead || ''}`
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  }, [clients, search]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="w-3.5 h-3.5 text-[#8A8273] absolute left-3 top-2.5" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search ownership history by client, owner, or actor..."
          className={`${CM_TOKENS.input} pl-8`}
        />
      </div>
      <div className={`${CM_TOKENS.card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={CM_TOKENS.th}>Date &amp; Time</th>
              <th className={CM_TOKENS.th}>Client</th>
              <th className={CM_TOKENS.th}>Activity</th>
              <th className={CM_TOKENS.th}>Previous Owner</th>
              <th className={CM_TOKENS.th}>New Owner</th>
              <th className={CM_TOKENS.th}>Assigned Manager</th>
              <th className={CM_TOKENS.th}>Team Lead</th>
              <th className={CM_TOKENS.th}>Action By</th>
              <th className={CM_TOKENS.th}>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-xs text-[#686051]">
                  No client ownership history records available yet.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="hover:bg-[#FDFBF7]">
                  <td className={`${CM_TOKENS.td} font-mono whitespace-nowrap text-[#686051]`}>
                    {r.timestamp || '—'}
                  </td>
                  <td className={CM_TOKENS.td}>
                    <button
                      type="button"
                      onClick={() => onViewClient(r.clientId)}
                      className="font-semibold text-[#161922] hover:text-[#9A762B]"
                    >
                      {r.companyName}
                    </button>
                    <div className="text-[11px] font-mono text-[#9A762B]">{r.clientCode}</div>
                  </td>
                  <td className={`${CM_TOKENS.td} font-semibold whitespace-nowrap`}>{r.activity}</td>
                  <td className={CM_TOKENS.td}>{r.previousOwner || '—'}</td>
                  <td className={`${CM_TOKENS.td} font-medium text-[#161922]`}>{r.newOwner || '—'}</td>
                  <td className={CM_TOKENS.td}>{r.assignedManager || '—'}</td>
                  <td className={CM_TOKENS.td}>{r.assignedTeamLead || '—'}</td>
                  <td className={CM_TOKENS.td}>{r.actor}</td>
                  <td className={`${CM_TOKENS.td} text-[#686051]`}>{r.details || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ClientJobOrdersModule({clients, perms, onViewClient}: SharedModuleProps) {
  const {requirements} = useAts();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const list = useMemo(
    () =>
      requirements.filter(
        (r) =>
          recordMatchesAuthorizedClients(r.client, clients) &&
          `${r.code} ${r.title} ${r.client} ${r.location}`.toLowerCase().includes(search.toLowerCase())
      ),
    [requirements, clients, search]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-3.5 h-3.5 text-[#8A8273] absolute left-3 top-2.5" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search job orders..." className={`${CM_TOKENS.input} pl-8`} />
        </div>
        {perms.canCreateJobs && clients.length > 0 && (
          <button type="button" onClick={() => setModalOpen(true)} className={CM_TOKENS.btnPrimary}>
            <Plus className="w-3.5 h-3.5 text-[#D4B475]" /> Create Job Order
          </button>
        )}
      </div>
      <div className={`${CM_TOKENS.card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={CM_TOKENS.th}>Job ID</th>
              <th className={CM_TOKENS.th}>Job Title</th>
              <th className={CM_TOKENS.th}>Client</th>
              <th className={CM_TOKENS.th}>Location</th>
              <th className={CM_TOKENS.th}>{perms.canSeeBillRate ? 'Bill / Pay' : 'Pay Rate'}</th>
              <th className={CM_TOKENS.th}>Recruiter</th>
              <th className={CM_TOKENS.th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.length === 0 ? (
              <tr><td colSpan={7} className="py-10 text-center text-xs text-[#686051]">No authorized client job orders found.</td></tr>
            ) : (
              list.map((j) => (
                <tr key={j.id} className="hover:bg-[#FDFBF7]">
                  <td className={`${CM_TOKENS.td} font-mono text-[#9A762B] font-semibold`}>{j.code}</td>
                  <td className={`${CM_TOKENS.td} font-semibold`}>{j.title}</td>
                  <td className={CM_TOKENS.td}>
                    <button
                      type="button"
                      onClick={() => {
                        const match = clients.find((c) => c.companyName.toLowerCase() === j.client.toLowerCase());
                        if (match) onViewClient(match.id);
                      }}
                      className="hover:text-[#9A762B]"
                    >
                      {j.client}
                    </button>
                  </td>
                  <td className={CM_TOKENS.td}>{j.location} · {j.workMode}</td>
                  <td className={`${CM_TOKENS.td} font-mono`}>{perms.canSeeBillRate ? `${j.billRate} / ${j.payRate}` : j.payRate}</td>
                  <td className={CM_TOKENS.td}>{j.assignedRecruiter}</td>
                  <td className={CM_TOKENS.td}><span className={statusColorClass(j.status)}>{j.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <ClientJobOrderModal open={modalOpen} onClose={() => setModalOpen(false)} client={null} clients={clients} />
    </div>
  );
}

export function ClientSubmissionsModule({clients, perms}: SharedModuleProps) {
  const {submissions} = useAts();
  const list = useMemo(
    () => submissions.filter((s) => recordMatchesAuthorizedClients(s.client, clients)),
    [submissions, clients]
  );

  return (
    <div className={`${CM_TOKENS.card} overflow-x-auto`}>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={CM_TOKENS.th}>Submission ID</th>
            <th className={CM_TOKENS.th}>Candidate</th>
            <th className={CM_TOKENS.th}>Client</th>
            <th className={CM_TOKENS.th}>Job Title</th>
            <th className={CM_TOKENS.th}>{perms.canSeeBillRate ? 'Bill / Pay' : 'Pay Rate'}</th>
            <th className={CM_TOKENS.th}>Submitted</th>
            <th className={CM_TOKENS.th}>Status</th>
          </tr>
        </thead>
        <tbody>
          {list.length === 0 ? (
            <tr><td colSpan={7} className="py-10 text-center text-xs text-[#686051]">No authorized submissions yet.</td></tr>
          ) : (
            list.map((s) => (
              <tr key={s.id} className="hover:bg-[#FDFBF7]">
                <td className={`${CM_TOKENS.td} font-mono text-[#9A762B]`}>{s.submissionCode || s.id}</td>
                <td className={`${CM_TOKENS.td} font-semibold`}>{s.candidateName}</td>
                <td className={CM_TOKENS.td}>{s.client}</td>
                <td className={CM_TOKENS.td}>{s.reqTitle}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{perms.canSeeBillRate ? `${s.billRate} / ${s.payRate}` : s.payRate}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{s.submittedAt}</td>
                <td className={CM_TOKENS.td}><span className={statusColorClass(s.status)}>{s.status}</span></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ClientInterviewsModule({clients}: SharedModuleProps) {
  const {interviews} = useAts();
  const list = useMemo(
    () => interviews.filter((i) => recordMatchesAuthorizedClients(i.client, clients)),
    [interviews, clients]
  );

  return (
    <div className={`${CM_TOKENS.card} overflow-x-auto`}>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={CM_TOKENS.th}>Interview ID</th>
            <th className={CM_TOKENS.th}>Client</th>
            <th className={CM_TOKENS.th}>Candidate</th>
            <th className={CM_TOKENS.th}>Job / Round</th>
            <th className={CM_TOKENS.th}>Date &amp; Time</th>
            <th className={CM_TOKENS.th}>Mode</th>
            <th className={CM_TOKENS.th}>Interviewer</th>
            <th className={CM_TOKENS.th}>Status</th>
          </tr>
        </thead>
        <tbody>
          {list.length === 0 ? (
            <tr><td colSpan={8} className="py-10 text-center text-xs text-[#686051]">No authorized interviews scheduled yet.</td></tr>
          ) : (
            list.map((i) => (
              <tr key={i.id} className="hover:bg-[#FDFBF7]">
                <td className={`${CM_TOKENS.td} font-mono text-[#9A762B]`}>{i.interviewCode || i.id}</td>
                <td className={CM_TOKENS.td}>{i.client}</td>
                <td className={`${CM_TOKENS.td} font-semibold`}>{i.candidateName}</td>
                <td className={CM_TOKENS.td}>{i.reqTitle} · {i.round}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{i.date} · {i.time}</td>
                <td className={CM_TOKENS.td}>{i.format}</td>
                <td className={CM_TOKENS.td}>{i.interviewer}</td>
                <td className={CM_TOKENS.td}><span className={statusColorClass(i.status)}>{i.status}</span></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ClientOffersModule({clients, perms}: SharedModuleProps) {
  const {offers} = useAts();
  const list = useMemo(
    () => offers.filter((o) => recordMatchesAuthorizedClients(o.client, clients)),
    [offers, clients]
  );

  return (
    <div className={`${CM_TOKENS.card} overflow-x-auto`}>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={CM_TOKENS.th}>Candidate</th>
            <th className={CM_TOKENS.th}>Client</th>
            <th className={CM_TOKENS.th}>Role</th>
            <th className={CM_TOKENS.th}>{perms.canSeeBillRate ? 'Bill / Pay' : 'Pay Rate'}</th>
            <th className={CM_TOKENS.th}>Start Date</th>
            <th className={CM_TOKENS.th}>Status</th>
          </tr>
        </thead>
        <tbody>
          {list.length === 0 ? (
            <tr><td colSpan={6} className="py-10 text-center text-xs text-[#686051]">No authorized client offers yet.</td></tr>
          ) : (
            list.map((o) => (
              <tr key={o.id} className="hover:bg-[#FDFBF7]">
                <td className={`${CM_TOKENS.td} font-semibold`}>{o.candidateName}</td>
                <td className={CM_TOKENS.td}>{o.client}</td>
                <td className={CM_TOKENS.td}>{o.reqTitle}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{perms.canSeeBillRate ? `${o.billRate} / ${o.offeredPayRate}` : o.offeredPayRate}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{o.startDate}</td>
                <td className={CM_TOKENS.td}><span className={statusColorClass(o.status)}>{o.status}</span></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ClientPlacementsModule({clients, perms}: SharedModuleProps) {
  const {placements} = useAts();
  const list = useMemo(
    () => placements.filter((p) => recordMatchesAuthorizedClients(p.client, clients)),
    [placements, clients]
  );

  return (
    <div className={`${CM_TOKENS.card} overflow-x-auto`}>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={CM_TOKENS.th}>Candidate</th>
            <th className={CM_TOKENS.th}>Client</th>
            <th className={CM_TOKENS.th}>Role</th>
            <th className={CM_TOKENS.th}>Start Date</th>
            <th className={CM_TOKENS.th}>{perms.canSeeBillRate ? 'Bill Rate' : 'Duration'}</th>
            <th className={CM_TOKENS.th}>Status</th>
          </tr>
        </thead>
        <tbody>
          {list.length === 0 ? (
            <tr><td colSpan={6} className="py-10 text-center text-xs text-[#686051]">No authorized client placements yet.</td></tr>
          ) : (
            list.map((p) => (
              <tr key={p.id} className="hover:bg-[#FDFBF7]">
                <td className={`${CM_TOKENS.td} font-semibold`}>{p.candidateName}</td>
                <td className={CM_TOKENS.td}>{p.client}</td>
                <td className={CM_TOKENS.td}>{p.reqTitle}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{p.startDate}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{perms.canSeeBillRate ? `$${p.billRate}/hr` : `${p.contractMonths} mos`}</td>
                <td className={CM_TOKENS.td}><span className={statusColorClass(p.invoiceStatus)}>{p.invoiceStatus}</span></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ClientActivitiesModule({clients, onViewClient}: SharedModuleProps) {
  const all = clients.flatMap((c) => (c.clientActivities || []).map((a) => ({...a, clientId: c.id})));
  return (
    <div className={`${CM_TOKENS.card} overflow-x-auto`}>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={CM_TOKENS.th}>Date</th>
            <th className={CM_TOKENS.th}>Client</th>
            <th className={CM_TOKENS.th}>Type</th>
            <th className={CM_TOKENS.th}>Contact</th>
            <th className={CM_TOKENS.th}>Description</th>
            <th className={CM_TOKENS.th}>Next Follow-up</th>
            <th className={CM_TOKENS.th}>Status</th>
          </tr>
        </thead>
        <tbody>
          {all.length === 0 ? (
            <tr><td colSpan={7} className="py-10 text-center text-xs text-[#686051]">No client activities logged yet. Open any authorized client profile to log calls, emails, meetings, or follow-ups.</td></tr>
          ) : (
            all.map((a) => (
              <tr key={a.id} className="hover:bg-[#FDFBF7]">
                <td className={`${CM_TOKENS.td} font-mono`}>{a.activityDate}</td>
                <td className={CM_TOKENS.td}><button type="button" onClick={() => onViewClient(a.clientId)} className="font-semibold hover:text-[#9A762B]">{a.clientName}</button></td>
                <td className={CM_TOKENS.td}>{a.activityType}</td>
                <td className={CM_TOKENS.td}>{a.contactPerson}</td>
                <td className={CM_TOKENS.td}>{a.description}</td>
                <td className={`${CM_TOKENS.td} font-mono text-[#9A762B]`}>{a.nextFollowUpDate || '—'}</td>
                <td className={CM_TOKENS.td}><span className={statusColorClass(a.status)}>{a.status}</span></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ClientDocumentsModule({clients, onViewClient}: SharedModuleProps) {
  const all = clients.flatMap((c) => (c.documents || []).map((d) => ({...d, clientId: c.id, clientName: c.companyName})));
  return (
    <div className={`${CM_TOKENS.card} overflow-x-auto`}>
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={CM_TOKENS.th}>Document Name</th>
            <th className={CM_TOKENS.th}>Client</th>
            <th className={CM_TOKENS.th}>Category</th>
            <th className={CM_TOKENS.th}>Uploaded By</th>
            <th className={CM_TOKENS.th}>Date</th>
            <th className={CM_TOKENS.th}>Expiry</th>
            <th className={CM_TOKENS.th}>Version</th>
          </tr>
        </thead>
        <tbody>
          {all.length === 0 ? (
            <tr><td colSpan={7} className="py-10 text-center text-xs text-[#686051]">No client documents uploaded yet.</td></tr>
          ) : (
            all.map((d) => (
              <tr key={d.id} className="hover:bg-[#FDFBF7]">
                <td className={`${CM_TOKENS.td} font-semibold`}>{d.name}</td>
                <td className={CM_TOKENS.td}><button type="button" onClick={() => onViewClient(d.clientId)} className="hover:text-[#9A762B]">{d.clientName}</button></td>
                <td className={CM_TOKENS.td}>{d.category || d.type}</td>
                <td className={CM_TOKENS.td}>{d.uploadedBy || 'Admin'}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{d.uploadedAt}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{d.expiryDate || '—'}</td>
                <td className={`${CM_TOKENS.td} font-mono`}>{d.version || 'v1.0'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ClientNotesModule({clients, onViewClient}: SharedModuleProps) {
  const all = clients.flatMap((c) => (c.clientNotes || []).map((n) => ({...n, clientId: c.id})));
  return (
    <div className="space-y-3">
      {all.length === 0 ? (
        <div className={`${CM_TOKENS.card} p-10 text-center text-xs text-[#686051]`}>
          No client notes saved yet. Open any authorized client profile to add internal notes.
        </div>
      ) : (
        all.map((n) => (
          <div key={n.id} className={`${CM_TOKENS.card} p-4 text-xs space-y-1`}>
            <div className="flex items-center justify-between">
              <div className="font-semibold text-[#161922]">
                {n.title || 'Client Note'}{' '}
                <button type="button" onClick={() => onViewClient(n.clientId)} className="text-[#9A762B] font-normal hover:underline">
                  · {n.clientName}
                </button>
              </div>
              <span className="font-mono text-[#686051]">{n.author} · {n.createdAt}</span>
            </div>
            <p className="text-[#4A453B]">{n.content}</p>
          </div>
        ))
      )}
    </div>
  );
}

const REPORT_TYPES = [
  'All Clients Report',
  'Active / Inactive Clients Report',
  'Client-wise Job Report',
  'Client-wise Submission Report',
  'Client Interview Report',
  'Client Placement Report',
  'Sales Executive Performance',
  'Client Follow-up Report',
  'Client Acquisition Report',
  'Client Activity Report',
  'Client Contact Report',
] as const;

type ReportType = (typeof REPORT_TYPES)[number];

export function ClientReportsModule({clients, perms}: SharedModuleProps) {
  const {contacts, requirements, submissions, interviews, placements} = useAts();
  const [selected, setSelected] = useState<ReportType>('All Clients Report');

  // Strict privacy: every report only aggregates records belonging to authorized `clients`
  const rows: Record<string, string | number | undefined>[] = useMemo(() => {
    switch (selected) {
      case 'Active / Inactive Clients Report':
        return clients.map((c) => ({
          'Client ID': c.clientCode || c.id,
          Company: c.companyName,
          Owner: c.assignedSalesExecutive || c.owner,
          Status: c.status || 'Active',
          Priority: c.accountPriority || 'High',
          'Contract End': c.contractEndDate || '—',
        }));
      case 'Client-wise Job Report':
        return clients.map((c) => {
          const jobs = requirements.filter((r) => r.client.toLowerCase().includes(c.companyName.toLowerCase()));
          return {
            'Client ID': c.clientCode || c.id,
            Company: c.companyName,
            'Total Jobs': jobs.length,
            Open: jobs.filter((j) => j.status === 'Open').length,
            Closed: jobs.filter((j) => j.status === 'Closed').length,
          };
        });
      case 'Client-wise Submission Report':
        return clients.map((c) => ({
          'Client ID': c.clientCode || c.id,
          Company: c.companyName,
          Submissions: submissions.filter((s) => s.client.toLowerCase().includes(c.companyName.toLowerCase())).length,
        }));
      case 'Client Interview Report':
        return interviews
          .filter((i) => recordMatchesAuthorizedClients(i.client, clients))
          .map((i) => ({
            'Interview ID': i.interviewCode || i.id,
            Client: i.client,
            Candidate: i.candidateName,
            Round: i.round,
            Date: i.date,
            Status: i.status,
          }));
      case 'Client Placement Report':
        return placements
          .filter((p) => recordMatchesAuthorizedClients(p.client, clients))
          .map((p) => ({
            Candidate: p.candidateName,
            Client: p.client,
            Role: p.reqTitle,
            'Start Date': p.startDate,
            ...(perms.canSeeBillRate ? {'Bill Rate': `$${p.billRate}/hr`} : {}),
            Status: p.invoiceStatus,
          }));
      case 'Sales Executive Performance': {
        const owners = Array.from(
          new Set(clients.map((c) => c.assignedSalesExecutive || c.owner).filter(Boolean))
        );
        return owners.map((exec) => {
          const owned = clients.filter((c) => (c.assignedSalesExecutive || c.owner) === exec);
          return {
            'Sales Executive': exec,
            'Clients Owned': owned.length,
            Active: owned.filter((c) => (c.status || 'Active') === 'Active').length,
            Draft: owned.filter((c) => c.status === 'Draft').length,
            'Active Jobs': owned.reduce((acc, c) => acc + (c.activeReqs || 0), 0),
          };
        });
      }
      case 'Client Follow-up Report':
        return clients.flatMap((c) =>
          (c.clientActivities || [])
            .filter((a) => Boolean(a.nextFollowUpDate))
            .map((a) => ({
              Client: c.companyName,
              Contact: a.contactPerson,
              'Follow-up Date': a.nextFollowUpDate,
              Employee: a.assignedEmployee,
              Status: a.status,
            }))
        );
      case 'Client Acquisition Report':
        return clients.map((c) => ({
          'Client ID': c.clientCode || c.id,
          Company: c.companyName,
          Owner: c.assignedSalesExecutive || c.owner,
          Source: c.clientSource || 'LinkedIn',
          'Acquisition Date': c.dateOfAcquisition || c.createdAt || '—',
          Relationship: c.relationshipType || 'New',
        }));
      case 'Client Activity Report':
        return clients.flatMap((c) =>
          (c.clientActivities || []).map((a) => ({
            Date: a.activityDate,
            Client: c.companyName,
            Type: a.activityType,
            Contact: a.contactPerson,
            Description: a.description,
            Status: a.status,
          }))
        );
      case 'Client Contact Report':
        return contacts
          .filter((ct) => !ct.isCompanyRecord && !ct.archived && contactBelongsToAuthorizedClients(ct, clients))
          .map((ct) => ({
            'Contact ID': ct.contactCode || ct.id,
            Name: ct.name,
            Company: ct.company,
            Role: ct.contactRole || ct.roleType,
            Email: ct.email,
            Phone: ct.phone,
            Status: ct.status || 'Active',
          }));
      default:
        return clients.map((c) => ({
          'Client ID': c.clientCode || c.id,
          Company: c.companyName,
          'Client Owner': c.assignedSalesExecutive || c.owner,
          Industry: c.industry,
          Type: c.clientType || 'Direct Client',
          'Primary POC': c.primaryContact,
          Status: c.status || 'Active',
        }));
    }
  }, [selected, clients, contacts, requirements, submissions, interviews, placements, perms.canSeeBillRate]);

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  const fileBase = selected.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <div className="space-y-4">
      <div className={`${CM_TOKENS.card} p-4 flex flex-wrap items-center justify-between gap-3`}>
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value as ReportType)}
          className={`${CM_TOKENS.select} max-w-sm`}
        >
          {REPORT_TYPES.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        {perms.canExport && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportCsv(
                  `${fileBase}.csv`,
                  rows.map((r) =>
                    Object.fromEntries(
                      Object.entries(r).map(([k, v]) => [k, v ?? ''])
                    ) as Record<string, string | number>
                  )
                )
              }
              className={CM_TOKENS.btnSecondary}
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button type="button" onClick={() => exportRowsToExcel(`${fileBase}.xls`, rows)} className={CM_TOKENS.btnPrimary}>
              <Download className="w-3.5 h-3.5 text-[#D4B475]" /> Export Excel
            </button>
          </div>
        )}
      </div>

      <div className={`${CM_TOKENS.card} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {headers.map((h) => <th key={h} className={CM_TOKENS.th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={Math.max(1, headers.length)} className="py-10 text-center text-xs text-[#686051]">No authorized records available for {selected}.</td></tr>
            ) : (
              rows.map((r, idx) => (
                <tr key={idx} className="hover:bg-[#FDFBF7]">
                  {headers.map((h) => <td key={h} className={`${CM_TOKENS.td} tabular-nums`}>{r[h] ?? '—'}</td>)}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
