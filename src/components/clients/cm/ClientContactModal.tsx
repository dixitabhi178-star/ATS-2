import React, {useEffect, useState} from 'react';
import {ClientAccount, ClientContact} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {Modal} from '../../shared/UIPrimitives';
import {
  CM_TOKENS,
  CONTACT_ROLES,
  CONTACT_TYPES,
  generateNextContactCode,
  SALES_EXECUTIVES,
  SALES_MANAGERS,
  SALES_TEAM_LEADS,
  todayIso,
} from './cmTheme';

interface ClientContactModalProps {
  open: boolean;
  onClose: () => void;
  client: ClientAccount | null;
  clients: ClientAccount[];
  editingContact?: ClientContact | null;
  onSaved?: (contact: ClientContact) => void;
}

export function ClientContactModal({
  open,
  onClose,
  client,
  clients,
  editingContact,
  onSaved,
}: ClientContactModalProps) {
  const {contacts, addContact, updateContact, updateClient, currentUser, notify} = useAts();

  const buildInitial = (selectedClient: ClientAccount | null, existing?: ClientContact | null) => {
    const names = (existing?.name || '').trim().split(/\s+/);
    return {
      clientId: existing?.clientId || selectedClient?.id || clients[0]?.id || '',
      contactCode: existing?.contactCode || generateNextContactCode(contacts),
      firstName: existing?.firstName || names[0] || '',
      lastName: existing?.lastName || names.slice(1).join(' ') || '',
      title: existing?.title || '',
      department: existing?.department || 'Human Resources',
      email: existing?.email || '',
      alternateEmail: existing?.alternateEmail || '',
      phone: existing?.phone || '',
      mobileNumber: existing?.mobileNumber || '',
      linkedInUrl: existing?.linkedInUrl || '',
      country: existing?.country || selectedClient?.country || '',
      state: existing?.state || selectedClient?.state || '',
      city: existing?.city || selectedClient?.city || '',
      address: existing?.address || selectedClient?.address || '',
      roleType: (existing?.roleType || 'Hiring Manager') as ClientContact['roleType'],
      contactRole: (existing?.contactRole ||
        (existing?.primaryContact ? 'Primary POC' : 'Secondary POC')) as NonNullable<
        ClientContact['contactRole']
      >,
      status: (existing?.status || 'Active') as NonNullable<ClientContact['status']>,
      primaryContact: existing?.primaryContact ? 'Yes' : 'No',
      preferredCommunication: (existing?.preferredCommunication || 'Email') as NonNullable<
        ClientContact['preferredCommunication']
      >,
      assignedSalesManager:
        existing?.assignedSalesManager ||
        selectedClient?.assignedSalesManager ||
        SALES_MANAGERS[0],
      assignedSalesTeamLead:
        existing?.assignedSalesTeamLead ||
        selectedClient?.assignedSalesTeamLead ||
        SALES_TEAM_LEADS[0],
      assignedSalesExecutive:
        existing?.assignedSalesExecutive ||
        selectedClient?.assignedSalesExecutive ||
        selectedClient?.owner ||
        currentUser?.name ||
        SALES_EXECUTIVES[0],
      createdBy: existing?.createdBy || currentUser?.name || 'Admin',
      createdAt: existing?.createdAt || todayIso(),
      notes: existing?.notes || '',
    };
  };

  const [form, setForm] = useState(() => buildInitial(client, editingContact));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitial(client, editingContact));
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client?.id, editingContact?.id]);

  const targetClient = clients.find((c) => c.id === form.clientId) || client || null;

  const persist = (addAnother: boolean) => {
    if (!targetClient) {
      setError('Please select a Client Account.');
      return;
    }
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('First Name and Last Name are required.');
      return;
    }
    if (!form.title.trim()) {
      setError('Designation / Job Title is required.');
      return;
    }
    if (!form.email.trim()) {
      setError('Official Email is required.');
      return;
    }
    setError('');
    const fullName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();
    const isPrimary = form.primaryContact === 'Yes' || form.contactRole === 'Primary POC';
    const locationStr = [form.city, form.state, form.country].filter(Boolean).join(', ');
    const now = todayIso();

    if (isPrimary) {
      contacts
        .filter(
          (ct) =>
            !ct.isCompanyRecord &&
            ct.id !== editingContact?.id &&
            (ct.clientId === targetClient.id ||
              ct.company.toLowerCase() === targetClient.companyName.toLowerCase()) &&
            ct.primaryContact
        )
        .forEach((ct) => {
          updateContact(ct.id, {primaryContact: false, pocPriority: 'Secondary'});
        });
      updateClient(targetClient.id, {primaryContact: fullName});
    }

    const payload: ClientContact = {
      id: editingContact?.id || `cnt-${Date.now()}`,
      contactCode: form.contactCode,
      clientId: targetClient.id,
      clientCode: targetClient.clientCode,
      isCompanyRecord: false,
      name: fullName,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      title: form.title.trim(),
      department: form.department.trim(),
      company: targetClient.companyName,
      industry: targetClient.industry,
      clientType: targetClient.clientType,
      email: form.email.trim(),
      alternateEmail: form.alternateEmail.trim(),
      companyEmail: targetClient.email,
      phone: form.phone.trim() || form.mobileNumber.trim(),
      mobileNumber: form.mobileNumber.trim(),
      companyPhone: targetClient.companyPhone,
      website: targetClient.website,
      companyLinkedIn: targetClient.companyLinkedIn,
      linkedInUrl: form.linkedInUrl.trim(),
      location: locationStr,
      country: form.country.trim(),
      state: form.state.trim(),
      city: form.city.trim(),
      address: form.address.trim(),
      roleType: form.roleType,
      contactRole: isPrimary ? 'Primary POC' : form.contactRole,
      pocPriority: isPrimary ? 'Primary' : 'Secondary',
      primaryContact: isPrimary,
      decisionMaker: form.contactRole === 'Decision Maker',
      preferredCommunication: form.preferredCommunication,
      assignedSalesManager: form.assignedSalesManager,
      assignedSalesTeamLead: form.assignedSalesTeamLead,
      assignedSalesExecutive: form.assignedSalesExecutive,
      status: form.status,
      createdBy: form.createdBy,
      createdAt: form.createdAt,
      lastContacted: editingContact?.lastContacted || now,
      owner: form.assignedSalesExecutive || currentUser?.name || 'Admin',
      notes: form.notes.trim(),
      history: [
        {
          id: `ch-${Date.now()}`,
          text: editingContact
            ? `Contact updated (${form.contactRole})`
            : `Contact created and linked to ${targetClient.clientCode || targetClient.companyName}`,
          by: currentUser?.name || 'Admin',
          at: now,
        },
        ...(editingContact?.history || []),
      ],
    };

    if (editingContact) {
      updateContact(editingContact.id, payload);
      notify(`Contact ${fullName} updated`, 'success');
    } else {
      addContact(payload);
      notify(`Contact ${fullName} linked to ${targetClient.companyName}`, 'success');
    }

    onSaved?.(payload);

    if (addAnother) {
      setForm(buildInitial(targetClient, null));
    } else {
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingContact ? `Edit Client Contact · ${form.contactCode}` : 'Add Client Contact (POC)'}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5 text-xs">
        {error && (
          <div className="px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] font-medium">
            {error}
          </div>
        )}

        {/* Section 1: Contact Information */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold text-[#9A762B] tracking-wide border-b border-[#E6E0D4] pb-1.5">
            01. Contact Information
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={CM_TOKENS.label}>Contact ID</label>
              <input value={form.contactCode} readOnly className={`${CM_TOKENS.input} font-mono bg-[#F4F0E7]`} />
            </div>
            <div className="sm:col-span-2">
              <label className={CM_TOKENS.label}>Company / Client Name *</label>
              <select
                value={form.clientId}
                onChange={(e) => setForm((p) => ({...p, clientId: e.target.value}))}
                className={CM_TOKENS.select}
                disabled={Boolean(client)}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.clientCode || 'CL'} · {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>First Name *</label>
              <input
                value={form.firstName}
                onChange={(e) => setForm((p) => ({...p, firstName: e.target.value}))}
                placeholder="John"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Last Name *</label>
              <input
                value={form.lastName}
                onChange={(e) => setForm((p) => ({...p, lastName: e.target.value}))}
                placeholder="Smith"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Designation / Job Title *</label>
              <input
                value={form.title}
                onChange={(e) => setForm((p) => ({...p, title: e.target.value}))}
                placeholder="VP of Talent Acquisition"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm((p) => ({...p, department: e.target.value}))}
                placeholder="Human Resources"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Official Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({...p, email: e.target.value}))}
                placeholder="john@company.com"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Alternate Email</label>
              <input
                type="email"
                value={form.alternateEmail}
                onChange={(e) => setForm((p) => ({...p, alternateEmail: e.target.value}))}
                placeholder="alternate@company.com"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Direct Phone Number</label>
              <input
                value={form.phone}
                onChange={(e) => setForm((p) => ({...p, phone: e.target.value}))}
                placeholder="+1 (555) 200-3000"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Mobile Number</label>
              <input
                value={form.mobileNumber}
                onChange={(e) => setForm((p) => ({...p, mobileNumber: e.target.value}))}
                placeholder="+1 (555) 200-3001"
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>LinkedIn Profile URL</label>
              <input
                value={form.linkedInUrl}
                onChange={(e) => setForm((p) => ({...p, linkedInUrl: e.target.value}))}
                placeholder="https://linkedin.com/in/..."
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Country</label>
              <input
                value={form.country}
                onChange={(e) => setForm((p) => ({...p, country: e.target.value}))}
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>State</label>
              <input
                value={form.state}
                onChange={(e) => setForm((p) => ({...p, state: e.target.value}))}
                className={CM_TOKENS.input}
              />
            </div>
            <div>
              <label className={CM_TOKENS.label}>City</label>
              <input
                value={form.city}
                onChange={(e) => setForm((p) => ({...p, city: e.target.value}))}
                className={CM_TOKENS.input}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={CM_TOKENS.label}>Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm((p) => ({...p, address: e.target.value}))}
                className={CM_TOKENS.input}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Classification */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold text-[#9A762B] tracking-wide border-b border-[#E6E0D4] pb-1.5">
            02. Contact Classification
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={CM_TOKENS.label}>Contact Type</label>
              <select
                value={form.roleType}
                onChange={(e) => setForm((p) => ({...p, roleType: e.target.value as ClientContact['roleType']}))}
                className={CM_TOKENS.select}
              >
                {CONTACT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Contact Role</label>
              <select
                value={form.contactRole}
                onChange={(e) => {
                  const val = e.target.value as NonNullable<ClientContact['contactRole']>;
                  setForm((p) => ({
                    ...p,
                    contactRole: val,
                    primaryContact: val === 'Primary POC' ? 'Yes' : p.primaryContact,
                  }));
                }}
                className={CM_TOKENS.select}
              >
                {CONTACT_ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Contact Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({...p, status: e.target.value as NonNullable<ClientContact['status']>}))}
                className={CM_TOKENS.select}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Primary Contact</label>
              <select
                value={form.primaryContact}
                onChange={(e) => setForm((p) => ({...p, primaryContact: e.target.value}))}
                className={CM_TOKENS.select}
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Preferred Communication</label>
              <select
                value={form.preferredCommunication}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    preferredCommunication: e.target.value as NonNullable<ClientContact['preferredCommunication']>,
                  }))
                }
                className={CM_TOKENS.select}
              >
                <option value="Email">Email</option>
                <option value="Phone">Phone</option>
                <option value="SMS">SMS</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Assignment */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold text-[#9A762B] tracking-wide border-b border-[#E6E0D4] pb-1.5">
            03. Assignment &amp; Record Metadata
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={CM_TOKENS.label}>Assigned Sales Manager</label>
              <select
                value={form.assignedSalesManager}
                onChange={(e) => setForm((p) => ({...p, assignedSalesManager: e.target.value}))}
                className={CM_TOKENS.select}
              >
                {SALES_MANAGERS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Assigned Sales Team Lead</label>
              <select
                value={form.assignedSalesTeamLead}
                onChange={(e) => setForm((p) => ({...p, assignedSalesTeamLead: e.target.value}))}
                className={CM_TOKENS.select}
              >
                {SALES_TEAM_LEADS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Assigned Sales Executive</label>
              <select
                value={form.assignedSalesExecutive}
                onChange={(e) => setForm((p) => ({...p, assignedSalesExecutive: e.target.value}))}
                className={CM_TOKENS.select}
              >
                {SALES_EXECUTIVES.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={CM_TOKENS.label}>Created By</label>
              <input value={form.createdBy} readOnly className={`${CM_TOKENS.input} bg-[#F4F0E7]`} />
            </div>
            <div>
              <label className={CM_TOKENS.label}>Created Date</label>
              <input value={form.createdAt} readOnly className={`${CM_TOKENS.input} font-mono bg-[#F4F0E7]`} />
            </div>
            <div className="sm:col-span-3">
              <label className={CM_TOKENS.label}>Notes</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((p) => ({...p, notes: e.target.value}))}
                placeholder="Communication preferences, availability, or hiring focus..."
                className={CM_TOKENS.input}
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E6E0D4]">
          <button type="button" onClick={onClose} className={CM_TOKENS.btnSecondary}>
            Cancel
          </button>
          {!editingContact && (
            <button type="button" onClick={() => persist(true)} className={CM_TOKENS.btnGold}>
              Save &amp; Add Another
            </button>
          )}
          <button type="button" onClick={() => persist(false)} className={CM_TOKENS.btnPrimary}>
            Save Contact
          </button>
        </div>
      </div>
    </Modal>
  );
}
