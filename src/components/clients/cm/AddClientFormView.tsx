import React, {useMemo, useRef, useState} from 'react';
import {ArrowLeft, Building2, Lock, Upload, X} from 'lucide-react';
import {ClientAccount, ClientContact, CrmAttachment} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {
  resolveAutoOwnership,
  resolveClientRoleTier,
} from '../../../utils/clientAccessControl';
import {
  AGREEMENT_STATUSES,
  CLIENT_PRIORITIES,
  CLIENT_SOURCES,
  CLIENT_STATUSES,
  CLIENT_TYPES,
  CM_TOKENS,
  COMPANY_SIZES,
  CONTACT_ROLES,
  CURRENCIES,
  formatDateTimeNow,
  generateNextClientCode,
  generateNextContactCode,
  HIRING_TYPES,
  INDUSTRIES,
  PAYMENT_TERMS_LIST,
  RELATIONSHIP_TYPES,
  SALES_EXECUTIVES,
  SALES_MANAGERS,
  SALES_TEAM_LEADS,
  todayIso,
} from './cmTheme';

interface AddClientFormViewProps {
  editingClient?: ClientAccount | null;
  onCancel: () => void;
  onSaved: (client: ClientAccount, nextAction: 'profile' | 'add-contact' | 'add-job') => void;
}

export function AddClientFormView({
  editingClient,
  onCancel,
  onSaved,
}: AddClientFormViewProps) {
  const {
    clients,
    contacts,
    managedUsers,
    addClient,
    updateClient,
    addContact,
    currentUser,
    notify,
  } = useAts();
  const logoInputRef = useRef<HTMLInputElement>(null);

  const roleTier = useMemo(() => resolveClientRoleTier(currentUser), [currentUser]);
  const isOwnerLocked = roleTier === 'sales-exec' || roleTier === 'sales-team-lead';
  const canOverrideHierarchy = roleTier === 'admin' || roleTier === 'sales-manager';

  const autoOwn = useMemo(
    () => resolveAutoOwnership(currentUser, managedUsers),
    [currentUser, managedUsers]
  );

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

  const initialCreatedTimestamp = useMemo(
    () => editingClient?.createdAt || formatDateTimeNow(),
    [editingClient?.createdAt]
  );

  const [form, setForm] = useState({
    // A. Company / Client Information
    clientCode: editingClient?.clientCode || generateNextClientCode(clients),
    companyName: editingClient?.companyName || '',
    industry: editingClient?.industry || INDUSTRIES[0],
    clientType: editingClient?.clientType || CLIENT_TYPES[0],
    companyCategory: editingClient?.companyCategory || '',
    website: editingClient?.website || '',
    companyLinkedIn: editingClient?.companyLinkedIn || '',
    email: editingClient?.email || '',
    companyPhone: editingClient?.companyPhone || '',
    alternatePhone: editingClient?.alternatePhone || '',
    companySize: editingClient?.companySize || COMPANY_SIZES[1],
    annualRevenue: editingClient?.annualRevenue || '',
    country: editingClient?.country || 'United States',
    state: editingClient?.state || '',
    city: editingClient?.city || '',
    postalCode: editingClient?.postalCode || '',
    address: editingClient?.address || '',
    description: editingClient?.description || '',
    companyLogoUrl: editingClient?.companyLogoUrl || '',
    status: (editingClient?.status || 'Active') as NonNullable<ClientAccount['status']>,

    // Primary Contact / POC (inline capture on creation)
    pocName: editingClient?.primaryContact && editingClient.primaryContact !== 'Unassigned' ? editingClient.primaryContact : '',
    pocRole: 'Primary POC',
    pocEmail: '',
    pocPhone: '',

    // B. Account Management Information (auto-assigned and locked for Sales Persons)
    owner: editingClient?.owner || autoOwn.ownerName,
    assignedSalesManager: editingClient?.assignedSalesManager || autoOwn.salesManager,
    assignedSalesTeamLead: editingClient?.assignedSalesTeamLead || autoOwn.salesTeamLead,
    assignedSalesExecutive:
      editingClient?.assignedSalesExecutive || editingClient?.owner || autoOwn.ownerName,
    secondaryAccountManager: editingClient?.secondaryAccountManager || '',
    clientSource: (editingClient?.clientSource || 'LinkedIn') as NonNullable<ClientAccount['clientSource']>,
    accountPriority: (editingClient?.accountPriority || 'High') as NonNullable<ClientAccount['accountPriority']>,
    relationshipType: (editingClient?.relationshipType || 'New') as NonNullable<ClientAccount['relationshipType']>,
    dateOfAcquisition: editingClient?.dateOfAcquisition || todayIso(),
    contractStartDate: editingClient?.contractStartDate || todayIso(),
    contractEndDate: editingClient?.contractEndDate || '',
    paymentTerms: editingClient?.paymentTerms || 'Net 30',
    billingCurrency: editingClient?.billingCurrency || 'USD',
    msaStatus: (editingClient?.msaStatus || 'Pending') as ClientAccount['msaStatus'],

    // C. Client Business Information
    businessType: editingClient?.businessType || '',
    hiringType: (editingClient?.hiringType || 'Contract') as NonNullable<ClientAccount['hiringType']>,
    hiringLocations: editingClient?.hiringLocations || '',
    requiredJobCategories: editingClient?.requiredJobCategories || '',
    preferredSkills: editingClient?.preferredSkills || '',
    expectedMonthlyRequirements: editingClient?.expectedMonthlyRequirements || '',
    averageSalaryRange: editingClient?.averageSalaryRange || '',
    contractRate: editingClient?.contractRate || '',
    clientHiringProcess: editingClient?.clientHiringProcess || '',
    interviewProcess: editingClient?.interviewProcess || '',
    submissionRequirements: editingClient?.submissionRequirements || '',
    specialInstructions: editingClient?.specialInstructions || '',

    // D. Additional Information / Notes
    gstNumber: editingClient?.gstNumber || '',
    panNumber: editingClient?.panNumber || '',
    registrationNumber: editingClient?.registrationNumber || '',
    ndaDocument: editingClient?.ndaDocument || '',
    msaDocument: editingClient?.msaDocument || editingClient?.msaFile || '',
    serviceAgreement: editingClient?.serviceAgreement || '',
    internalNotes: editingClient?.internalNotes || editingClient?.notes || '',
    tagsInput: (editingClient?.tags || []).join(', '),
  });

  const [attachments, setAttachments] = useState<CrmAttachment[]>(
    editingClient?.documents || []
  );
  const [error, setError] = useState('');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((p) => ({...p, companyLogoUrl: reader.result as string}));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDocUpload = (
    category: 'NDA' | 'MSA' | 'Service Agreement' | 'Other Documents',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const now = todayIso();
    const doc: CrmAttachment = {
      id: `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: file.name,
      type: file.type || 'PDF',
      category,
      status: 'Signed',
      uploadedBy: currentUser?.name || 'Admin',
      uploadedAt: now,
      expiryDate: form.contractEndDate || undefined,
      version: 'v1.0',
      versions: [
        {
          version: 'v1.0',
          fileName: file.name,
          uploadedBy: currentUser?.name || 'Admin',
          uploadedAt: now,
          note: 'Uploaded during client registration',
        },
      ],
    };
    setAttachments((prev) => [doc, ...prev]);
    if (category === 'NDA') setForm((p) => ({...p, ndaDocument: file.name}));
    if (category === 'MSA') setForm((p) => ({...p, msaDocument: file.name}));
    if (category === 'Service Agreement') setForm((p) => ({...p, serviceAgreement: file.name}));
    e.target.value = '';
  };

  const handleSave = (targetStatus: 'Draft' | 'Active') => {
    if (!form.companyName.trim()) {
      setError('Company / Client Name is required.');
      return;
    }
    if (!form.industry.trim()) {
      setError('Industry is required.');
      return;
    }
    setError('');
    const nowIso = todayIso();
    const nowStamp = formatDateTimeNow();
    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const lockedOwner = editingClient
      ? canOverrideHierarchy
        ? form.assignedSalesExecutive || form.owner
        : editingClient.assignedSalesExecutive || editingClient.owner
      : isOwnerLocked
      ? autoOwn.ownerName
      : form.assignedSalesExecutive || autoOwn.ownerName;

    const lockedManager = editingClient
      ? canOverrideHierarchy
        ? form.assignedSalesManager
        : editingClient.assignedSalesManager || autoOwn.salesManager
      : isOwnerLocked
      ? autoOwn.salesManager
      : form.assignedSalesManager || autoOwn.salesManager;

    const lockedTeamLead = editingClient
      ? canOverrideHierarchy
        ? form.assignedSalesTeamLead
        : editingClient.assignedSalesTeamLead || autoOwn.salesTeamLead
      : isOwnerLocked
      ? autoOwn.salesTeamLead
      : form.assignedSalesTeamLead || autoOwn.salesTeamLead;

    const clientId = editingClient?.id || `cli-${Date.now()}`;
    const resolvedStatus: NonNullable<ClientAccount['status']> =
      targetStatus === 'Draft'
        ? 'Draft'
        : editingClient?.status && editingClient.status !== 'Draft'
        ? form.status
        : 'Active';

    const payload: ClientAccount = {
      id: clientId,
      clientCode: form.clientCode,
      companyName: form.companyName.trim(),
      industry: form.industry,
      clientType: form.clientType,
      companyCategory: form.companyCategory.trim(),
      businessType: form.businessType.trim(),
      description: form.description.trim(),
      website: form.website.trim(),
      companyLinkedIn: form.companyLinkedIn.trim(),
      companyPhone: form.companyPhone.trim(),
      alternatePhone: form.alternatePhone.trim(),
      companyLogoUrl: form.companyLogoUrl,
      annualRevenue: form.annualRevenue.trim(),
      address: form.address.trim(),
      country: form.country.trim(),
      state: form.state.trim(),
      city: form.city.trim(),
      postalCode: form.postalCode.trim(),
      gstNumber: form.gstNumber.trim(),
      panNumber: form.panNumber.trim(),
      registrationNumber: form.registrationNumber.trim(),
      companySize: form.companySize,
      tier:
        form.companySize === '1000+' || form.relationshipType === 'Strategic'
          ? 'Enterprise'
          : form.clientType === 'MSP'
          ? 'Strategic MSP'
          : 'Mid-Market',
      status: resolvedStatus,
      accountPriority: form.accountPriority,
      relationshipType: form.relationshipType,
      clientSource: form.clientSource,
      dateOfAcquisition: form.dateOfAcquisition,
      contractStartDate: form.contractStartDate,
      contractEndDate: form.contractEndDate,
      primaryContact: form.pocName.trim() || editingClient?.primaryContact || 'Unassigned',
      email: form.email.trim(),
      msaStatus: form.msaStatus,
      msaFile: form.msaDocument || editingClient?.msaFile || 'Pending',
      ndaDocument: form.ndaDocument,
      msaDocument: form.msaDocument,
      serviceAgreement: form.serviceAgreement,
      billingCurrency: form.billingCurrency,
      paymentTerms: form.paymentTerms,
      activeReqs: editingClient?.activeReqs || 0,
      totalRevenueYtd: editingClient?.totalRevenueYtd || 0,
      outstandingAmount: editingClient?.outstandingAmount || 0,
      owner: lockedOwner,
      ownerId: editingClient?.ownerId || autoOwn.ownerId,
      secondaryAccountManager: form.secondaryAccountManager,
      assignedSalesManager: lockedManager,
      assignedSalesTeamLead: lockedTeamLead,
      assignedSalesExecutive: lockedOwner,
      hiringType: form.hiringType,
      hiringLocations: form.hiringLocations.trim(),
      requiredJobCategories: form.requiredJobCategories.trim(),
      preferredSkills: form.preferredSkills.trim(),
      expectedMonthlyRequirements: form.expectedMonthlyRequirements.trim(),
      averageSalaryRange: form.averageSalaryRange.trim(),
      contractRate: form.contractRate.trim(),
      clientHiringProcess: form.clientHiringProcess.trim(),
      interviewProcess: form.interviewProcess.trim(),
      submissionRequirements: form.submissionRequirements.trim(),
      specialInstructions: form.specialInstructions.trim(),
      internalNotes: form.internalNotes.trim(),
      notes: form.internalNotes.trim(),
      tags,
      createdBy: editingClient?.createdBy || autoOwn.ownerName,
      createdById: editingClient?.createdById || autoOwn.ownerId,
      createdAt: editingClient?.createdAt || nowStamp,
      documents: attachments,
      clientActivities: editingClient?.clientActivities || [],
      clientNotes: editingClient?.clientNotes || [],
      ownershipHistory: editingClient?.ownershipHistory,
      activityHistory: [
        {
          id: `ah-${Date.now()}`,
          text: editingClient
            ? `Client account updated (${resolvedStatus})`
            : targetStatus === 'Draft'
            ? `Client ${form.clientCode} saved as Draft`
            : `Client ${form.clientCode} submitted and assigned to ${lockedOwner}`,
          by: currentUser?.name || autoOwn.ownerName,
          at: nowIso,
        },
        ...(editingClient?.activityHistory || []),
      ],
    };

    if (editingClient) {
      updateClient(editingClient.id, payload);
      notify(
        `${payload.companyName} ${targetStatus === 'Draft' ? 'saved as draft' : 'updated'}`,
        'success'
      );
    } else {
      addClient(payload);
      if (form.pocName.trim()) {
        const contactPayload: ClientContact = {
          id: `cnt-${Date.now()}`,
          contactCode: generateNextContactCode(contacts),
          clientId,
          clientCode: payload.clientCode,
          name: form.pocName.trim(),
          company: payload.companyName,
          title: form.pocRole || 'Primary POC',
          email: form.pocEmail.trim() || payload.email,
          phone: form.pocPhone.trim() || payload.companyPhone || '',
          roleType: 'Hiring Manager',
          contactRole: form.pocRole as ClientContact['contactRole'],
          primaryContact: true,
          status: 'Active',
          createdAt: nowIso,
          lastContacted: nowIso,
          owner: lockedOwner,
        };
        addContact(contactPayload);
      }
      if (targetStatus === 'Draft') {
        notify(`${payload.companyName} saved as Draft`, 'info');
      }
    }

    onSaved(payload, 'profile');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E6E0D4]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className={CM_TOKENS.btnSecondary}
            aria-label="Back to Clients"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div>
            <p className="text-xs text-[#686051]">
              Client Management · {editingClient ? `Edit Account · ${form.clientCode}` : `New Account · ${form.clientCode}`}
            </p>
            <h1 className="text-xl font-bold text-[#161922] tracking-tight">
              {editingClient ? `Edit Client — ${editingClient.companyName}` : 'Add New Client'}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onCancel} className={CM_TOKENS.btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={() => handleSave('Draft')} className={CM_TOKENS.btnSecondary}>
            Save as Draft
          </button>
          <button type="button" onClick={() => handleSave('Active')} className={CM_TOKENS.btnPrimary}>
            Save &amp; Submit
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#991B1B]">
          {error}
        </div>
      )}

      {/* A. Company / Client Information */}
      <section className={`${CM_TOKENS.card} p-6 space-y-5`}>
        <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
          <h2 className="text-sm font-bold text-[#161922]">
            A. Company / Client Information &amp; Primary Contact
          </h2>
          <span className="text-xs font-mono text-[#9A762B] font-semibold">
            {form.clientCode}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-2">
          <div className="w-16 h-16 rounded-xl border border-[#E6E0D4] bg-[#F8F6F1] flex items-center justify-center overflow-hidden shrink-0">
            {form.companyLogoUrl ? (
              <img
                src={form.companyLogoUrl}
                alt="Company logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <Building2 className="w-6 h-6 text-[#9A762B]" />
            )}
          </div>
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#161922]">Company Logo</div>
            <div className="flex items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className={CM_TOKENS.btnSecondary}
              >
                <Upload className="w-3.5 h-3.5" /> Upload Logo
              </button>
              {form.companyLogoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({...p, companyLogoUrl: ''}))}
                  className={CM_TOKENS.btnGhost}
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={CM_TOKENS.label}>Client ID (Auto-generated)</label>
            <input value={form.clientCode} readOnly className={`${CM_TOKENS.input} font-mono bg-[#F4F0E7]`} />
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Company / Client Name *</label>
            <input
              value={form.companyName}
              onChange={(e) => setForm((p) => ({...p, companyName: e.target.value}))}
              placeholder="ABC Technologies Inc."
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Industry *</label>
            <select
              value={form.industry}
              onChange={(e) => setForm((p) => ({...p, industry: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {INDUSTRIES.map((i) => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Client Type</label>
            <select
              value={form.clientType}
              onChange={(e) => setForm((p) => ({...p, clientType: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {CLIENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Official Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({...p, email: e.target.value}))}
              placeholder="contact@company.com"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Company Phone</label>
            <input
              value={form.companyPhone}
              onChange={(e) => setForm((p) => ({...p, companyPhone: e.target.value}))}
              placeholder="+1 (555) 123-4567"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Website</label>
            <input
              value={form.website}
              onChange={(e) => setForm((p) => ({...p, website: e.target.value}))}
              placeholder="https://company.com"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Company LinkedIn</label>
            <input
              value={form.companyLinkedIn}
              onChange={(e) => setForm((p) => ({...p, companyLinkedIn: e.target.value}))}
              placeholder="https://linkedin.com/company/..."
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Client Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm((p) => ({...p, address: e.target.value}))}
              placeholder="Street, Suite, Landmark..."
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Client Status</label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm((p) => ({...p, status: e.target.value as NonNullable<ClientAccount['status']>}))
              }
              className={CM_TOKENS.select}
            >
              {CLIENT_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Primary Contact / POC inline subsection */}
          <div className="sm:col-span-2 lg:col-span-4 pt-3 border-t border-[#EFEAE0]">
            <div className="text-xs font-bold text-[#161922] mb-3">
              Primary Contact / POC
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={CM_TOKENS.label}>Contact Name</label>
                <input
                  value={form.pocName}
                  onChange={(e) => setForm((p) => ({...p, pocName: e.target.value}))}
                  placeholder="Jane Doe"
                  className={CM_TOKENS.input}
                />
              </div>
              <div>
                <label className={CM_TOKENS.label}>Contact Role</label>
                <select
                  value={form.pocRole}
                  onChange={(e) => setForm((p) => ({...p, pocRole: e.target.value}))}
                  className={CM_TOKENS.select}
                >
                  {CONTACT_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={CM_TOKENS.label}>POC Email</label>
                <input
                  type="email"
                  value={form.pocEmail}
                  onChange={(e) => setForm((p) => ({...p, pocEmail: e.target.value}))}
                  placeholder="jane.doe@company.com"
                  className={CM_TOKENS.input}
                />
              </div>
              <div>
                <label className={CM_TOKENS.label}>POC Phone</label>
                <input
                  value={form.pocPhone}
                  onChange={(e) => setForm((p) => ({...p, pocPhone: e.target.value}))}
                  placeholder="+1 (555) 987-6543"
                  className={CM_TOKENS.input}
                />
              </div>
            </div>
          </div>

          <div>
            <label className={CM_TOKENS.label}>Company Category</label>
            <input
              value={form.companyCategory}
              onChange={(e) => setForm((p) => ({...p, companyCategory: e.target.value}))}
              placeholder="Enterprise SaaS, FinTech..."
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Alternate Phone</label>
            <input
              value={form.alternatePhone}
              onChange={(e) => setForm((p) => ({...p, alternatePhone: e.target.value}))}
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Company Size</label>
            <select
              value={form.companySize}
              onChange={(e) => setForm((p) => ({...p, companySize: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {COMPANY_SIZES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Annual Revenue</label>
            <input
              value={form.annualRevenue}
              onChange={(e) => setForm((p) => ({...p, annualRevenue: e.target.value}))}
              placeholder="$50M – $100M"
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
          <div>
            <label className={CM_TOKENS.label}>ZIP / Postal Code</label>
            <input
              value={form.postalCode}
              onChange={(e) => setForm((p) => ({...p, postalCode: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={CM_TOKENS.label}>Notes</label>
            <textarea
              rows={3}
              value={form.internalNotes}
              onChange={(e) => setForm((p) => ({...p, internalNotes: e.target.value}))}
              placeholder="Additional information, relationship context, or reminders..."
              className={CM_TOKENS.input}
            />
          </div>
        </div>
      </section>

      {/* B. Automatic Client Ownership & Account Management */}
      <section className={`${CM_TOKENS.card} p-6 space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E0D4] pb-3">
          <h2 className="text-sm font-bold text-[#161922]">
            B. Client Ownership &amp; Account Management
          </h2>
          {isOwnerLocked && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A762B]">
              <Lock className="w-3.5 h-3.5" /> Auto-assigned &amp; locked to your account
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={CM_TOKENS.label}>Client Owner (Auto)</label>
            {canOverrideHierarchy ? (
              <select
                value={form.assignedSalesExecutive}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    assignedSalesExecutive: e.target.value,
                    owner: e.target.value,
                  }))
                }
                className={CM_TOKENS.select}
              >
                {salesExecOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            ) : (
              <input
                value={editingClient ? editingClient.owner : autoOwn.ownerName}
                readOnly
                className={`${CM_TOKENS.input} bg-[#F4F0E7] text-[#4A453B] cursor-not-allowed`}
              />
            )}
          </div>
          <div>
            <label className={CM_TOKENS.label}>Created By (Auto)</label>
            <input
              value={editingClient?.createdBy || autoOwn.ownerName}
              readOnly
              className={`${CM_TOKENS.input} bg-[#F4F0E7] text-[#4A453B] cursor-not-allowed`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Sales Manager</label>
            {canOverrideHierarchy ? (
              <select
                value={form.assignedSalesManager}
                onChange={(e) => setForm((p) => ({...p, assignedSalesManager: e.target.value}))}
                className={CM_TOKENS.select}
              >
                {salesManagerOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            ) : (
              <input
                value={editingClient?.assignedSalesManager || autoOwn.salesManager}
                readOnly
                className={`${CM_TOKENS.input} bg-[#F4F0E7] text-[#4A453B] cursor-not-allowed`}
              />
            )}
          </div>
          <div>
            <label className={CM_TOKENS.label}>Sales Team Lead</label>
            {canOverrideHierarchy ? (
              <select
                value={form.assignedSalesTeamLead}
                onChange={(e) => setForm((p) => ({...p, assignedSalesTeamLead: e.target.value}))}
                className={CM_TOKENS.select}
              >
                {salesTeamLeadOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            ) : (
              <input
                value={editingClient?.assignedSalesTeamLead || autoOwn.salesTeamLead}
                readOnly
                className={`${CM_TOKENS.input} bg-[#F4F0E7] text-[#4A453B] cursor-not-allowed`}
              />
            )}
          </div>
          <div>
            <label className={CM_TOKENS.label}>Created Date &amp; Time (Auto)</label>
            <input
              value={initialCreatedTimestamp}
              readOnly
              className={`${CM_TOKENS.input} font-mono bg-[#F4F0E7] text-[#4A453B] cursor-not-allowed`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Client Source</label>
            <select
              value={form.clientSource}
              onChange={(e) =>
                setForm((p) => ({...p, clientSource: e.target.value as NonNullable<ClientAccount['clientSource']>}))
              }
              className={CM_TOKENS.select}
            >
              {CLIENT_SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Client Priority</label>
            <select
              value={form.accountPriority}
              onChange={(e) =>
                setForm((p) => ({...p, accountPriority: e.target.value as NonNullable<ClientAccount['accountPriority']>}))
              }
              className={CM_TOKENS.select}
            >
              {CLIENT_PRIORITIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Relationship Type</label>
            <select
              value={form.relationshipType}
              onChange={(e) =>
                setForm((p) => ({...p, relationshipType: e.target.value as NonNullable<ClientAccount['relationshipType']>}))
              }
              className={CM_TOKENS.select}
            >
              {RELATIONSHIP_TYPES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Contract Start Date</label>
            <input
              type="date"
              value={form.contractStartDate}
              onChange={(e) => setForm((p) => ({...p, contractStartDate: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Contract End Date</label>
            <input
              type="date"
              value={form.contractEndDate}
              onChange={(e) => setForm((p) => ({...p, contractEndDate: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Payment Terms</label>
            <select
              value={form.paymentTerms}
              onChange={(e) => setForm((p) => ({...p, paymentTerms: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {PAYMENT_TERMS_LIST.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Billing Currency / Agreement</label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={form.billingCurrency}
                onChange={(e) => setForm((p) => ({...p, billingCurrency: e.target.value}))}
                className={CM_TOKENS.select}
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={form.msaStatus}
                onChange={(e) => setForm((p) => ({...p, msaStatus: e.target.value as ClientAccount['msaStatus']}))}
                className={CM_TOKENS.select}
              >
                {AGREEMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* C. Client Business Information */}
      <section className={`${CM_TOKENS.card} p-6 space-y-5`}>
        <h2 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-3">
          C. Hiring &amp; Business Preferences (Optional)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={CM_TOKENS.label}>Business Type</label>
            <input
              value={form.businessType}
              onChange={(e) => setForm((p) => ({...p, businessType: e.target.value}))}
              placeholder="B2B, Enterprise IT..."
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Hiring Type</label>
            <select
              value={form.hiringType}
              onChange={(e) =>
                setForm((p) => ({...p, hiringType: e.target.value as NonNullable<ClientAccount['hiringType']>}))
              }
              className={CM_TOKENS.select}
            >
              {HIRING_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Hiring Locations</label>
            <input
              value={form.hiringLocations}
              onChange={(e) => setForm((p) => ({...p, hiringLocations: e.target.value}))}
              placeholder="Austin, Dallas, Remote"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Required Job Categories</label>
            <input
              value={form.requiredJobCategories}
              onChange={(e) => setForm((p) => ({...p, requiredJobCategories: e.target.value}))}
              placeholder="Cloud, Data, Full-Stack"
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Preferred Skills</label>
            <input
              value={form.preferredSkills}
              onChange={(e) => setForm((p) => ({...p, preferredSkills: e.target.value}))}
              placeholder="Java, Python, AWS, React, SQL"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Average Salary Range</label>
            <input
              value={form.averageSalaryRange}
              onChange={(e) => setForm((p) => ({...p, averageSalaryRange: e.target.value}))}
              placeholder="$110k – $150k"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Contract Rate</label>
            <input
              value={form.contractRate}
              onChange={(e) => setForm((p) => ({...p, contractRate: e.target.value}))}
              placeholder="$80 – $110/hr"
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>NDA / MSA Documents</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="file"
                onChange={(e) => handleDocUpload('NDA', e)}
                aria-label="Upload NDA"
                className="block w-full text-[11px] text-[#4A453B] file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-[#161922] file:text-[#F8F6F1] file:text-[11px] file:font-semibold"
              />
              <input
                type="file"
                onChange={(e) => handleDocUpload('MSA', e)}
                aria-label="Upload MSA"
                className="block w-full text-[11px] text-[#4A453B] file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-[#161922] file:text-[#F8F6F1] file:text-[11px] file:font-semibold"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Tags (comma-separated)</label>
            <input
              value={form.tagsInput}
              onChange={(e) => setForm((p) => ({...p, tagsInput: e.target.value}))}
              placeholder="Key Account, FinTech, Fast Hiring"
              className={CM_TOKENS.input}
            />
          </div>
          {attachments.length > 0 && (
            <div className="sm:col-span-2 lg:col-span-4 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#4A453B]">Attached Documents ({attachments.length})</div>
              <div className="divide-y divide-[#EFEAE0] border border-[#E6E0D4] rounded-lg bg-[#FDFBF7]">
                {attachments.map((doc) => (
                  <div key={doc.id} className="px-3 py-2 flex items-center justify-between text-xs">
                    <span className="text-[#161922] truncate">
                      {doc.name} <span className="text-[#686051]">· {doc.category || doc.type} · {doc.uploadedAt}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((d) => d.id !== doc.id))}
                      className="text-[#991B1B] hover:underline ml-2"
                      aria-label={`Remove ${doc.name}`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className={CM_TOKENS.btnSecondary}>
          Cancel
        </button>
        <button type="button" onClick={() => handleSave('Draft')} className={CM_TOKENS.btnSecondary}>
          Save as Draft
        </button>
        <button type="button" onClick={() => handleSave('Active')} className={CM_TOKENS.btnPrimary}>
          Save &amp; Submit
        </button>
      </div>
    </div>
  );
}
