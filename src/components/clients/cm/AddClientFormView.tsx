import React, {useRef, useState} from 'react';
import {ArrowLeft, Building2, Upload, X} from 'lucide-react';
import {ClientAccount, CrmAttachment} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {
  AGREEMENT_STATUSES,
  CLIENT_PRIORITIES,
  CLIENT_SOURCES,
  CLIENT_STATUSES,
  CLIENT_TYPES,
  CM_TOKENS,
  COMPANY_SIZES,
  CURRENCIES,
  generateNextClientCode,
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
  const {clients, addClient, updateClient, currentUser, notify} = useAts();
  const logoInputRef = useRef<HTMLInputElement>(null);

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

    // B. Account Management Information
    owner: editingClient?.owner || currentUser?.name || SALES_EXECUTIVES[0],
    assignedSalesManager: editingClient?.assignedSalesManager || SALES_MANAGERS[0],
    assignedSalesTeamLead: editingClient?.assignedSalesTeamLead || SALES_TEAM_LEADS[0],
    assignedSalesExecutive:
      editingClient?.assignedSalesExecutive || editingClient?.owner || SALES_EXECUTIVES[0],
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

    // D. Additional Information
    gstNumber: editingClient?.gstNumber || '',
    panNumber: editingClient?.panNumber || '',
    registrationNumber: editingClient?.registrationNumber || '',
    ndaDocument: editingClient?.ndaDocument || '',
    msaDocument: editingClient?.msaDocument || editingClient?.msaFile || '',
    serviceAgreement: editingClient?.serviceAgreement || '',
    otherAttachmentName: '',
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

  const handleSubmit = (nextAction: 'profile' | 'add-contact' | 'add-job') => {
    if (!form.companyName.trim()) {
      setError('Company / Client Name is required.');
      return;
    }
    if (!form.industry.trim()) {
      setError('Industry is required.');
      return;
    }
    setError('');
    const now = todayIso();
    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: ClientAccount = {
      id: editingClient?.id || `cli-${Date.now()}`,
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
      status: form.status,
      accountPriority: form.accountPriority,
      relationshipType: form.relationshipType,
      clientSource: form.clientSource,
      dateOfAcquisition: form.dateOfAcquisition,
      contractStartDate: form.contractStartDate,
      contractEndDate: form.contractEndDate,
      primaryContact: editingClient?.primaryContact || 'Unassigned',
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
      owner: form.assignedSalesExecutive || form.owner,
      secondaryAccountManager: form.secondaryAccountManager,
      assignedSalesManager: form.assignedSalesManager,
      assignedSalesTeamLead: form.assignedSalesTeamLead,
      assignedSalesExecutive: form.assignedSalesExecutive,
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
      createdBy: editingClient?.createdBy || currentUser?.name || 'Admin',
      createdAt: editingClient?.createdAt || now,
      documents: attachments,
      clientActivities: editingClient?.clientActivities || [],
      clientNotes: editingClient?.clientNotes || [],
      activityHistory: [
        {
          id: `ah-${Date.now()}`,
          text: editingClient
            ? `Client account updated (${form.status})`
            : `Client ${form.clientCode} registered and company profile synced`,
          by: currentUser?.name || 'Admin',
          at: now,
        },
        ...(editingClient?.activityHistory || []),
      ],
    };

    if (editingClient) {
      updateClient(editingClient.id, payload);
      notify(`${payload.companyName} updated`, 'success');
    } else {
      addClient(payload);
    }

    onSaved(payload, nextAction);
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
            aria-label="Back to All Clients"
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
          <button type="button" onClick={() => handleSubmit('add-contact')} className={CM_TOKENS.btnSecondary}>
            Save &amp; Add Contact
          </button>
          <button type="button" onClick={() => handleSubmit('add-job')} className={CM_TOKENS.btnGold}>
            Save &amp; Add Job
          </button>
          <button type="button" onClick={() => handleSubmit('profile')} className={CM_TOKENS.btnPrimary}>
            Save Client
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
            A. Company / Client Information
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
            <label className={CM_TOKENS.label}>Company Category</label>
            <input
              value={form.companyCategory}
              onChange={(e) => setForm((p) => ({...p, companyCategory: e.target.value}))}
              placeholder="Enterprise SaaS, FinTech..."
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Company Website</label>
            <input
              value={form.website}
              onChange={(e) => setForm((p) => ({...p, website: e.target.value}))}
              placeholder="https://company.com"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Company LinkedIn URL</label>
            <input
              value={form.companyLinkedIn}
              onChange={(e) => setForm((p) => ({...p, companyLinkedIn: e.target.value}))}
              placeholder="https://linkedin.com/company/..."
              className={CM_TOKENS.input}
            />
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
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Complete Company Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm((p) => ({...p, address: e.target.value}))}
              placeholder="Street, Suite, Landmark..."
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={CM_TOKENS.label}>Company Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({...p, description: e.target.value}))}
              placeholder="Overview of the client organization, products, and hiring focus..."
              className={CM_TOKENS.input}
            />
          </div>
        </div>
      </section>

      {/* B. Account Management Information */}
      <section className={`${CM_TOKENS.card} p-6 space-y-5`}>
        <h2 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-3">
          B. Account Management Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={CM_TOKENS.label}>Account Owner</label>
            <input
              value={form.owner}
              onChange={(e) => setForm((p) => ({...p, owner: e.target.value}))}
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Sales Manager</label>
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
            <label className={CM_TOKENS.label}>Sales Team Lead</label>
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
            <label className={CM_TOKENS.label}>Secondary Account Manager</label>
            <input
              value={form.secondaryAccountManager}
              onChange={(e) => setForm((p) => ({...p, secondaryAccountManager: e.target.value}))}
              className={CM_TOKENS.input}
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
            <label className={CM_TOKENS.label}>Client Relationship Type</label>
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
            <label className={CM_TOKENS.label}>Date of Acquisition</label>
            <input
              type="date"
              value={form.dateOfAcquisition}
              onChange={(e) => setForm((p) => ({...p, dateOfAcquisition: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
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
            <label className={CM_TOKENS.label}>Billing Currency</label>
            <select
              value={form.billingCurrency}
              onChange={(e) => setForm((p) => ({...p, billingCurrency: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Agreement Status</label>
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
      </section>

      {/* C. Client Business Information */}
      <section className={`${CM_TOKENS.card} p-6 space-y-5`}>
        <h2 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-3">
          C. Client Business Information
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
            <label className={CM_TOKENS.label}>Expected Monthly Requirements</label>
            <input
              value={form.expectedMonthlyRequirements}
              onChange={(e) => setForm((p) => ({...p, expectedMonthlyRequirements: e.target.value}))}
              placeholder="5–10 roles/month"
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
          <div className="sm:col-span-3">
            <label className={CM_TOKENS.label}>Client Hiring Process</label>
            <input
              value={form.clientHiringProcess}
              onChange={(e) => setForm((p) => ({...p, clientHiringProcess: e.target.value}))}
              placeholder="Initial screening, technical evaluation, hiring manager debrief..."
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Interview Process</label>
            <textarea
              rows={2}
              value={form.interviewProcess}
              onChange={(e) => setForm((p) => ({...p, interviewProcess: e.target.value}))}
              placeholder="Round 1 Technical, Round 2 Client Panel, Final Offer..."
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Submission Requirements</label>
            <textarea
              rows={2}
              value={form.submissionRequirements}
              onChange={(e) => setForm((p) => ({...p, submissionRequirements: e.target.value}))}
              placeholder="Formatted resume, RTR, visa copy, rate confirmation..."
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={CM_TOKENS.label}>Special Instructions</label>
            <textarea
              rows={2}
              value={form.specialInstructions}
              onChange={(e) => setForm((p) => ({...p, specialInstructions: e.target.value}))}
              placeholder="SLA expectations, exclusivity windows, or onboarding notes..."
              className={CM_TOKENS.input}
            />
          </div>
        </div>
      </section>

      {/* D. Additional Information */}
      <section className={`${CM_TOKENS.card} p-6 space-y-5`}>
        <h2 className="text-sm font-bold text-[#161922] border-b border-[#E6E0D4] pb-3">
          D. Additional Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={CM_TOKENS.label}>GST Number</label>
            <input
              value={form.gstNumber}
              onChange={(e) => setForm((p) => ({...p, gstNumber: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>PAN Number</label>
            <input
              value={form.panNumber}
              onChange={(e) => setForm((p) => ({...p, panNumber: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Company Registration Number</label>
            <input
              value={form.registrationNumber}
              onChange={(e) => setForm((p) => ({...p, registrationNumber: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Tags (comma-separated)</label>
            <input
              value={form.tagsInput}
              onChange={(e) => setForm((p) => ({...p, tagsInput: e.target.value}))}
              placeholder="Key Account, FinTech, Fast Hiring"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>NDA Document</label>
            <input
              type="file"
              onChange={(e) => handleDocUpload('NDA', e)}
              className="block w-full text-[11px] text-[#4A453B] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#161922] file:text-[#F8F6F1] file:text-[11px] file:font-semibold hover:file:bg-[#232836]"
            />
            {form.ndaDocument && <p className="text-[11px] text-[#686051] mt-1 truncate">{form.ndaDocument}</p>}
          </div>
          <div>
            <label className={CM_TOKENS.label}>MSA Document</label>
            <input
              type="file"
              onChange={(e) => handleDocUpload('MSA', e)}
              className="block w-full text-[11px] text-[#4A453B] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#161922] file:text-[#F8F6F1] file:text-[11px] file:font-semibold hover:file:bg-[#232836]"
            />
            {form.msaDocument && <p className="text-[11px] text-[#686051] mt-1 truncate">{form.msaDocument}</p>}
          </div>
          <div>
            <label className={CM_TOKENS.label}>Service Agreement</label>
            <input
              type="file"
              onChange={(e) => handleDocUpload('Service Agreement', e)}
              className="block w-full text-[11px] text-[#4A453B] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#161922] file:text-[#F8F6F1] file:text-[11px] file:font-semibold hover:file:bg-[#232836]"
            />
            {form.serviceAgreement && <p className="text-[11px] text-[#686051] mt-1 truncate">{form.serviceAgreement}</p>}
          </div>
          <div>
            <label className={CM_TOKENS.label}>Other Attachments</label>
            <input
              type="file"
              onChange={(e) => handleDocUpload('Other Documents', e)}
              className="block w-full text-[11px] text-[#4A453B] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#161922] file:text-[#F8F6F1] file:text-[11px] file:font-semibold hover:file:bg-[#232836]"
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
          <div className="sm:col-span-2 lg:col-span-4">
            <label className={CM_TOKENS.label}>Internal Notes</label>
            <textarea
              rows={3}
              value={form.internalNotes}
              onChange={(e) => setForm((p) => ({...p, internalNotes: e.target.value}))}
              placeholder="Confidential commercial notes, relationship history, or reminders..."
              className={CM_TOKENS.input}
            />
          </div>
        </div>
      </section>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className={CM_TOKENS.btnSecondary}>
          Cancel
        </button>
        <button type="button" onClick={() => handleSubmit('add-contact')} className={CM_TOKENS.btnSecondary}>
          Save &amp; Add Contact
        </button>
        <button type="button" onClick={() => handleSubmit('add-job')} className={CM_TOKENS.btnGold}>
          Save &amp; Add Job
        </button>
        <button type="button" onClick={() => handleSubmit('profile')} className={CM_TOKENS.btnPrimary}>
          Save Client
        </button>
      </div>
    </div>
  );
}
