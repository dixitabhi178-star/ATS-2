import React, {useMemo, useState} from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Globe,
  Info,
  Linkedin,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {ClientAccount, ClientContact} from '../../types/ats';

export const INDUSTRY_OPTIONS = [
  'IT & Software',
  'Healthcare & Life Sciences',
  'Banking & Financial Services',
  'Manufacturing & Automotive',
  'Retail & E-Commerce',
  'Telecom & Networking',
  'Consulting & Professional Services',
  'Energy & Utilities',
  'Logistics & Supply Chain',
  'Media & Entertainment',
  'Education & EdTech',
  'Other',
];

export const CLIENT_TYPE_OPTIONS = [
  'Direct Client',
  'Implementation Partner',
  'MSP / VMS',
  'Staffing Agency',
  'Enterprise Account',
  'Startup / Mid-Market',
];

export const POC_DEPARTMENT_OPTIONS = [
  'Human Resources',
  'Talent Acquisition',
  'Engineering',
  'Product & Technology',
  'Operations',
  'Finance & Procurement',
  'Executive Leadership',
  'Sales & Business Development',
  'Other',
];

export const ACCOUNT_STATUS_OPTIONS: NonNullable<ClientAccount['status']>[] = [
  'Active',
  'Onboarding',
  'Prospect',
  'On Hold',
  'Inactive',
];

export const ACCOUNT_PRIORITY_OPTIONS: NonNullable<ClientAccount['accountPriority']>[] = [
  'High',
  'Strategic',
  'Medium',
  'Low',
];

export const CURRENCY_OPTIONS = ['INR', 'USD', 'EUR', 'GBP', 'SGD', 'AED', 'CAD', 'AUD'];

export const PAYMENT_TERMS_OPTIONS = [
  'Net 30',
  'Net 15',
  'Net 45',
  'Net 60',
  'Net 90',
  'Immediate',
  'Milestone Based',
];

export const AGREEMENT_STATUS_OPTIONS: ClientAccount['msaStatus'][] = [
  'Signed',
  'Pending',
  'Not Required',
];

export const COUNTRY_OPTIONS = [
  'India',
  'United States',
  'United Kingdom',
  'Canada',
  'Singapore',
  'Australia',
  'United Arab Emirates',
  'Germany',
  'Netherlands',
  'Other',
];

interface ClientAccountFormViewProps {
  editingClient?: ClientAccount | null;
  onCancel: () => void;
  onSaved: (clientId: string) => void;
}

const fieldCls =
  'w-full px-3.5 py-2.5 text-sm bg-[#10141C] border border-white/[0.10] rounded-lg text-[#F3F0E8] placeholder:text-[#6B7282] focus:outline-none focus:border-[#D4B475] focus:ring-1 focus:ring-[#D4B475]/40 transition-colors';

const selectCls =
  'w-full px-3.5 py-2.5 text-sm bg-[#10141C] border border-white/[0.10] rounded-lg text-[#F3F0E8] focus:outline-none focus:border-[#D4B475] focus:ring-1 focus:ring-[#D4B475]/40 transition-colors';

const labelCls = 'block text-xs font-medium text-[#C8CCD4] mb-1.5';

function SectionHeader({
  index,
  title,
  subtitle,
}: {
  index: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-white/[0.08]">
      <div>
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-xs font-semibold text-[#D4B475] tabular-nums tracking-wider">
            {index}
          </span>
          <span className="text-[#525A6B]" aria-hidden="true">
            /
          </span>
          <h2 className="text-[15px] font-semibold text-[#F3F0E8] tracking-tight">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="text-xs text-[#8C93A3] mt-1">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

export function ClientAccountFormView({
  editingClient,
  onCancel,
  onSaved,
}: ClientAccountFormViewProps) {
  const {
    currentUser,
    managedUsers,
    clients,
    contacts,
    addClient,
    updateClient,
    addContact,
    updateContact,
    addAuditLog,
  } = useAts();

  const isEditing = Boolean(editingClient);

  const existingPrimaryPoc = useMemo(() => {
    if (!editingClient) return null;
    return (
      contacts.find(
        (c) =>
          c.company.toLowerCase() === editingClient.companyName.toLowerCase() &&
          (c.primaryContact || c.pocPriority === 'Primary')
      ) ||
      contacts.find(
        (c) => c.company.toLowerCase() === editingClient.companyName.toLowerCase()
      ) ||
      null
    );
  }, [editingClient, contacts]);

  const previewAccountId = useMemo(() => {
    if (editingClient?.clientCode) return editingClient.clientCode;
    const year = new Date().getFullYear();
    const seq = String(clients.length + 1).padStart(4, '0');
    return `CLT-${year}-${seq}`;
  }, [editingClient, clients.length]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const createdByUser = editingClient?.createdBy || currentUser?.name || 'Sales Admin';

  // Sales Manager & Sales Team Lead options derived from managedUsers
  const salesManagers = useMemo(() => {
    const matched = managedUsers.filter(
      (u) =>
        u.status === 'Active' &&
        (u.department === 'Sales' ||
          /sales manager|director|vp|account manager|admin/i.test(u.role))
    );
    const names = Array.from(new Set(matched.map((u) => u.name)));
    if (names.length === 0) {
      return ['Vikram Malhotra', 'Sarah Jenkins', 'Ananya Sharma', 'Rajesh Nair'];
    }
    return names;
  }, [managedUsers]);

  const salesTeamLeads = useMemo(() => {
    const matched = managedUsers.filter(
      (u) =>
        u.status === 'Active' &&
        (u.department === 'Sales' || /team lead|lead|executive/i.test(u.role))
    );
    const names = Array.from(new Set(matched.map((u) => u.name)));
    if (names.length === 0) {
      return ['Meera Iyer', 'David Chen', 'Karan Kapoor', 'Priya Nair'];
    }
    return names;
  }, [managedUsers]);

  const [form, setForm] = useState(() => ({
    // 01 / Company Information
    companyName: editingClient?.companyName || '',
    industry: editingClient?.industry || 'IT & Software',
    clientType: editingClient?.clientType || 'Direct Client',
    website: editingClient?.website || '',
    companyLinkedIn: editingClient?.companyLinkedIn || '',
    officialEmail: editingClient?.email || '',
    companyPhone: editingClient?.companyPhone || '',

    // 02 / Registered Office Address
    streetAddress: editingClient?.address || '',
    country: editingClient?.country || '',
    state: editingClient?.state || '',
    city: editingClient?.city || '',
    postalCode: editingClient?.postalCode || '',

    // 03 / Primary Point of Contact (POC 01)
    pocName: existingPrimaryPoc?.name || editingClient?.primaryContact || '',
    pocDesignation: existingPrimaryPoc?.title || '',
    pocDepartment: existingPrimaryPoc?.department || 'Human Resources',
    pocEmail: existingPrimaryPoc?.email || editingClient?.email || '',
    pocPhone: existingPrimaryPoc?.phone || '',
    pocLinkedIn: existingPrimaryPoc?.linkedInUrl || '',

    // 04 / Account Ownership & Assignment
    salesManager: editingClient?.assignedSalesManager || editingClient?.owner || '',
    salesTeamLead: editingClient?.assignedSalesTeamLead || '',
    accountStatus: (editingClient?.status || 'Active') as NonNullable<ClientAccount['status']>,
    accountPriority: (editingClient?.accountPriority || 'High') as NonNullable<
      ClientAccount['accountPriority']
    >,

    // 05 / Commercial Information
    billingCurrency: editingClient?.billingCurrency || 'INR',
    paymentTerms: editingClient?.paymentTerms || 'Net 30',
    agreementStatus: (editingClient?.msaStatus === 'Pending' ||
    editingClient?.msaStatus === 'Not Required' ||
    editingClient?.msaStatus === 'Signed'
      ? editingClient.msaStatus
      : 'Signed') as ClientAccount['msaStatus'],

    // 06 / Additional Information
    notes: editingClient?.notes || '',
  }));

  const [errorMsg, setErrorMsg] = useState('');

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({...prev, [key]: value}));
    if (errorMsg) setErrorMsg('');
  };

  // Live reactive checklist
  const checklist = useMemo(() => {
    const companyDone =
      Boolean(form.companyName.trim()) &&
      Boolean(form.industry.trim()) &&
      Boolean(form.clientType.trim()) &&
      Boolean(form.officialEmail.trim()) &&
      Boolean(form.companyPhone.trim());

    const addressDone =
      Boolean(form.streetAddress.trim()) &&
      Boolean(form.country.trim()) &&
      Boolean(form.state.trim()) &&
      Boolean(form.city.trim());

    const pocDone =
      isEditing ||
      (Boolean(form.pocName.trim()) &&
        Boolean(form.pocDesignation.trim()) &&
        Boolean(form.pocEmail.trim()) &&
        Boolean(form.pocPhone.trim()));

    const ownershipDone = Boolean(form.salesManager.trim());
    const commercialDone = Boolean(form.billingCurrency) && Boolean(form.paymentTerms);

    return [
      {id: 'company', label: 'Company information', hint: 'Name, industry, type, email & phone', done: companyDone},
      {id: 'address', label: 'Registered office address', hint: 'Street, country, state & city', done: addressDone},
      {id: 'poc', label: 'Primary POC (POC 01)', hint: 'Full name, designation, email & phone', done: pocDone},
      {id: 'ownership', label: 'Account ownership', hint: 'Sales Manager assigned', done: ownershipDone},
      {id: 'commercial', label: 'Commercial information', hint: 'Currency, terms & MSA status', done: commercialDone},
    ];
  }, [form, isEditing]);

  const completedCount = checklist.filter((c) => c.done).length;
  const completionPct = Math.round((completedCount / checklist.length) * 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const missing: string[] = [];
    if (!form.companyName.trim()) missing.push('Company / Client Name');
    if (!form.industry.trim()) missing.push('Industry');
    if (!form.clientType.trim()) missing.push('Client Type');
    if (!form.officialEmail.trim()) missing.push('Official Email');
    if (!form.companyPhone.trim()) missing.push('Company Phone');
    if (!form.streetAddress.trim()) missing.push('Street Address');
    if (!form.country.trim()) missing.push('Country');
    if (!form.state.trim()) missing.push('State');
    if (!form.city.trim()) missing.push('City');
    if (!isEditing) {
      if (!form.pocName.trim()) missing.push('POC Full Name');
      if (!form.pocDesignation.trim()) missing.push('POC Designation');
      if (!form.pocEmail.trim()) missing.push('POC Email');
      if (!form.pocPhone.trim()) missing.push('POC Phone');
    }
    if (!form.salesManager.trim()) missing.push('Assign Sales Manager');

    if (missing.length > 0) {
      setErrorMsg(`Please complete required fields: ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` (+${missing.length - 4} more)` : ''}.`);
      return;
    }

    const nowStamp = new Date().toLocaleString();
    const safeCompany = form.companyName.trim();
    const msaFileName =
      editingClient?.msaFile || `${safeCompany.replace(/[^a-zA-Z0-9]+/g, '_')}_MSA.pdf`;

    const derivedTier: ClientAccount['tier'] =
      form.clientType === 'MSP / VMS'
        ? 'Strategic MSP'
        : form.clientType === 'Startup / Mid-Market'
        ? 'Mid-Market'
        : 'Enterprise';

    if (editingClient) {
      updateClient(editingClient.id, {
        companyName: safeCompany,
        industry: form.industry,
        clientType: form.clientType,
        website: form.website.trim(),
        companyLinkedIn: form.companyLinkedIn.trim(),
        email: form.officialEmail.trim(),
        companyPhone: form.companyPhone.trim(),
        address: form.streetAddress.trim(),
        country: form.country.trim(),
        state: form.state.trim(),
        city: form.city.trim(),
        postalCode: form.postalCode.trim(),
        primaryContact: form.pocName.trim() || editingClient.primaryContact,
        owner: form.salesManager,
        assignedSalesManager: form.salesManager,
        assignedSalesTeamLead: form.salesTeamLead,
        status: form.accountStatus,
        accountPriority: form.accountPriority,
        billingCurrency: form.billingCurrency,
        paymentTerms: form.paymentTerms,
        msaStatus: form.agreementStatus,
        tier: derivedTier,
        notes: form.notes.trim(),
        activityHistory: [
          {
            id: `act-${Date.now()}`,
            text: `Client account updated (Status: ${form.accountStatus}, Priority: ${form.accountPriority}, MSA: ${form.agreementStatus})`,
            by: currentUser?.name || 'Sales Executive',
            at: nowStamp,
          },
          ...(editingClient.activityHistory || []),
        ],
      });

      if (existingPrimaryPoc && form.pocName.trim()) {
        updateContact(existingPrimaryPoc.id, {
          name: form.pocName.trim(),
          title: form.pocDesignation.trim() || existingPrimaryPoc.title,
          department: form.pocDepartment,
          company: safeCompany,
          email: form.pocEmail.trim() || existingPrimaryPoc.email,
          phone: form.pocPhone.trim() || existingPrimaryPoc.phone,
          linkedInUrl: form.pocLinkedIn.trim(),
          owner: form.salesManager,
        });
      }

      onSaved(editingClient.id);
      return;
    }

    const newClientId = `cl-${Date.now()}`;
    const newClient: ClientAccount = {
      id: newClientId,
      clientCode: previewAccountId,
      companyName: safeCompany,
      industry: form.industry,
      clientType: form.clientType,
      website: form.website.trim(),
      companyLinkedIn: form.companyLinkedIn.trim(),
      companyPhone: form.companyPhone.trim(),
      address: form.streetAddress.trim(),
      country: form.country.trim(),
      state: form.state.trim(),
      city: form.city.trim(),
      postalCode: form.postalCode.trim(),
      tier: derivedTier,
      status: form.accountStatus,
      accountPriority: form.accountPriority,
      primaryContact: form.pocName.trim(),
      email: form.officialEmail.trim(),
      msaStatus: form.agreementStatus,
      msaFile: msaFileName,
      billingCurrency: form.billingCurrency,
      activeReqs: 0,
      totalRevenueYtd: 0,
      paymentTerms: form.paymentTerms,
      owner: form.salesManager,
      assignedSalesManager: form.salesManager,
      assignedSalesTeamLead: form.salesTeamLead,
      createdBy: createdByUser,
      createdAt: todayIso,
      notes: form.notes.trim(),
      documents:
        form.agreementStatus === 'Not Required'
          ? []
          : [
              {
                id: `doc-${Date.now()}`,
                name: msaFileName,
                type: 'PDF',
                category: 'MSA',
                status: form.agreementStatus === 'Signed' ? 'Signed' : 'Pending',
                uploadedBy: createdByUser,
                uploadedAt: todayIso,
              },
            ],
      activityHistory: [
        {
          id: `act-${Date.now()}-1`,
          text: `Primary POC added: ${form.pocName.trim()} (${form.pocDesignation.trim()}, ${form.pocDepartment})`,
          by: createdByUser,
          at: nowStamp,
        },
        {
          id: `act-${Date.now()}-2`,
          text: `Account created (${previewAccountId}) · Assigned to ${form.salesManager}${form.salesTeamLead ? ` / TL: ${form.salesTeamLead}` : ''}`,
          by: createdByUser,
          at: nowStamp,
        },
      ],
    };

    const newPoc: ClientContact = {
      id: `cnt-${Date.now()}`,
      contactCode: `POC-${Math.floor(1000 + Math.random() * 9000)}`,
      clientId: newClientId,
      clientCode: previewAccountId,
      isCompanyRecord: false,
      name: form.pocName.trim(),
      title: form.pocDesignation.trim(),
      department: form.pocDepartment,
      company: safeCompany,
      industry: form.industry,
      clientType: form.clientType,
      email: form.pocEmail.trim(),
      companyEmail: form.officialEmail.trim(),
      phone: form.pocPhone.trim(),
      companyPhone: form.companyPhone.trim(),
      website: form.website.trim(),
      linkedInUrl: form.pocLinkedIn.trim(),
      companyLinkedIn: form.companyLinkedIn.trim(),
      location: [form.city.trim(), form.state.trim(), form.country.trim()]
        .filter(Boolean)
        .join(', '),
      roleType: form.pocDepartment === 'Human Resources' ? 'HR Manager' : 'Hiring Manager',
      pocPriority: 'Primary',
      primaryContact: true,
      decisionMaker: true,
      status: form.accountStatus,
      lastContacted: todayIso,
      owner: form.salesManager,
      notes: `Initial primary contact registered during client onboarding (${previewAccountId}).`,
      history: [
        {
          id: `ch-${Date.now()}`,
          text: `Primary POC created with account ${previewAccountId}`,
          by: createdByUser,
          at: nowStamp,
        },
      ],
    };

    addClient(newClient);
    addContact(newPoc);
    addAuditLog(
      'Client Management',
      'Created',
      `${safeCompany} (${previewAccountId}) · Sales Manager: ${form.salesManager} · POC: ${form.pocName.trim()}`
    );

    onSaved(newClientId);
  };

  return (
    <div className="bg-[#0E1117] text-[#F3F0E8] rounded-2xl border border-[#D4B475]/20 overflow-hidden">
      {/* Midnight Charcoal + Champagne Gold Top Bar */}
      <div className="px-6 sm:px-8 py-5 border-b border-white/[0.08] bg-[#131720] flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#9AA0AE] mb-1.5">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-1.5 text-[#D4B475] hover:text-[#E5CE9A] font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Client Management
            </button>
            <span aria-hidden="true">/</span>
            <span className="truncate">{isEditing ? editingClient?.companyName : 'Create Account'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#F3F0E8]">
            {isEditing ? 'Edit Client Account' : 'New Client Account'}
          </h1>
          <p className="text-xs sm:text-[13px] text-[#9AA0AE] mt-1">
            Company information, registered address, primary point of contact, LinkedIn URLs, ownership, and commercial terms.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium text-[#D5D8DF] border border-white/[0.14] rounded-lg hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="client-account-complete-form"
            className="px-5 py-2 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C] transition-colors whitespace-nowrap shrink-0"
          >
            {isEditing ? 'Save Changes' : 'Create Client Account'}
          </button>
        </div>
      </div>

      {/* Form Body + Sticky Checklist */}
      <form
        id="client-account-complete-form"
        onSubmit={handleSubmit}
        noValidate
        className="p-6 sm:p-8"
      >
        {errorMsg && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-[#2A191B] border border-[#E11D48]/40 text-xs text-[#FDA4AF] flex items-center gap-2.5">
            <Info className="w-4 h-4 shrink-0 text-[#FB7185]" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Main 6-Section Form Column */}
          <div className="xl:col-span-8 space-y-6">
            {/* 01 / COMPANY INFORMATION */}
            <section className="bg-[#151922] border border-white/[0.08] rounded-xl p-6">
              <SectionHeader
                index="01"
                title="Company Information"
                subtitle="Core legal profile, web presence, and official communication channels."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    Company / Client Name <span className="text-[#D4B475]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.companyName}
                    onChange={(e) => setField('companyName', e.target.value)}
                    placeholder="e.g., Meridian Cloud Technologies Pvt. Ltd."
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    Industry <span className="text-[#D4B475]">*</span>
                  </label>
                  <select
                    required
                    value={form.industry}
                    onChange={(e) => setField('industry', e.target.value)}
                    className={selectCls}
                  >
                    {INDUSTRY_OPTIONS.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>
                    Client Type <span className="text-[#D4B475]">*</span>
                  </label>
                  <select
                    required
                    value={form.clientType}
                    onChange={(e) => setField('clientType', e.target.value)}
                    className={selectCls}
                  >
                    {CLIENT_TYPE_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Company Website</label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-[#6B7282] absolute left-3 top-3" />
                    <input
                      type="url"
                      value={form.website}
                      onChange={(e) => setField('website', e.target.value)}
                      placeholder="https://www.company.com"
                      className={`${fieldCls} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Company LinkedIn Page URL</label>
                  <div className="relative">
                    <Linkedin className="w-4 h-4 text-[#6B7282] absolute left-3 top-3" />
                    <input
                      type="url"
                      value={form.companyLinkedIn}
                      onChange={(e) => setField('companyLinkedIn', e.target.value)}
                      placeholder="https://linkedin.com/company/..."
                      className={`${fieldCls} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>
                    Official Email <span className="text-[#D4B475]">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#6B7282] absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={form.officialEmail}
                      onChange={(e) => setField('officialEmail', e.target.value)}
                      placeholder="hr@company.com"
                      className={`${fieldCls} pl-10 font-mono text-[13px]`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>
                    Company Phone <span className="text-[#D4B475]">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6B7282] absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      value={form.companyPhone}
                      onChange={(e) => setField('companyPhone', e.target.value)}
                      placeholder="+91 98765 43210"
                      className={`${fieldCls} pl-10 font-mono tabular-nums text-[13px]`}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 02 / REGISTERED OFFICE ADDRESS */}
            <section className="bg-[#151922] border border-white/[0.08] rounded-xl p-6">
              <SectionHeader
                index="02"
                title="Registered Office Address"
                subtitle="Primary corporate headquarters or billing location."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    Street Address <span className="text-[#D4B475]">*</span>
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#6B7282] absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={form.streetAddress}
                      onChange={(e) => setField('streetAddress', e.target.value)}
                      placeholder="Building, floor, street name, business park"
                      className={`${fieldCls} pl-10`}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>
                    Country <span className="text-[#D4B475]">*</span>
                  </label>
                  <select
                    required
                    value={form.country}
                    onChange={(e) => setField('country', e.target.value)}
                    className={selectCls}
                  >
                    <option value="">Select Country</option>
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>
                    State <span className="text-[#D4B475]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) => setField('state', e.target.value)}
                    placeholder="e.g., Karnataka / California"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    City <span className="text-[#D4B475]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setField('city', e.target.value)}
                    placeholder="e.g., Bengaluru / San Francisco"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Postal Code</label>
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={(e) => setField('postalCode', e.target.value)}
                    placeholder="e.g., 560102"
                    className={`${fieldCls} font-mono tabular-nums text-[13px]`}
                  />
                </div>
              </div>
            </section>

            {/* 03 / PRIMARY POINT OF CONTACT */}
            <section className="bg-[#151922] border border-white/[0.08] rounded-xl p-6">
              <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-white/[0.08]">
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#D4B475] tabular-nums tracking-wider">
                      03
                    </span>
                    <span className="text-[#525A6B]" aria-hidden="true">
                      /
                    </span>
                    <h2 className="text-[15px] font-semibold text-[#F3F0E8] tracking-tight">
                      Primary Point of Contact
                    </h2>
                  </div>
                  <p className="text-xs text-[#8C93A3] mt-1">
                    Key stakeholder responsible for hiring requirements and commercial alignment.
                  </p>
                </div>
                <span className="font-mono text-[11px] font-semibold text-[#D4B475] tracking-wider whitespace-nowrap shrink-0">
                  POC 01
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    POC Full Name {!isEditing && <span className="text-[#D4B475]">*</span>}
                  </label>
                  <input
                    type="text"
                    required={!isEditing}
                    value={form.pocName}
                    onChange={(e) => setField('pocName', e.target.value)}
                    placeholder="e.g., Aarav Mehta"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    Designation {!isEditing && <span className="text-[#D4B475]">*</span>}
                  </label>
                  <input
                    type="text"
                    required={!isEditing}
                    value={form.pocDesignation}
                    onChange={(e) => setField('pocDesignation', e.target.value)}
                    placeholder="e.g., Head of Talent Acquisition"
                    className={fieldCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Department</label>
                  <select
                    value={form.pocDepartment}
                    onChange={(e) => setField('pocDepartment', e.target.value)}
                    className={selectCls}
                  >
                    {POC_DEPARTMENT_OPTIONS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>
                    POC Email {!isEditing && <span className="text-[#D4B475]">*</span>}
                  </label>
                  <input
                    type="email"
                    required={!isEditing}
                    value={form.pocEmail}
                    onChange={(e) => setField('pocEmail', e.target.value)}
                    placeholder="name@company.com"
                    className={`${fieldCls} font-mono text-[13px]`}
                  />
                </div>

                <div>
                  <label className={labelCls}>
                    POC Phone {!isEditing && <span className="text-[#D4B475]">*</span>}
                  </label>
                  <input
                    type="tel"
                    required={!isEditing}
                    value={form.pocPhone}
                    onChange={(e) => setField('pocPhone', e.target.value)}
                    placeholder="+91 98111 22334"
                    className={`${fieldCls} font-mono tabular-nums text-[13px]`}
                  />
                </div>

                <div>
                  <label className={labelCls}>POC LinkedIn Profile URL</label>
                  <div className="relative">
                    <Linkedin className="w-4 h-4 text-[#6B7282] absolute left-3 top-3" />
                    <input
                      type="url"
                      value={form.pocLinkedIn}
                      onChange={(e) => setField('pocLinkedIn', e.target.value)}
                      placeholder="https://linkedin.com/in/..."
                      className={`${fieldCls} pl-10`}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-white/[0.06] flex items-center gap-2 text-xs text-[#9AA0AE]">
                <UserCheck className="w-3.5 h-3.5 text-[#D4B475] shrink-0" />
                <span>Additional contacts can be added after the account is created.</span>
              </div>
            </section>

            {/* 04 / ACCOUNT OWNERSHIP & ASSIGNMENT */}
            <section className="bg-[#151922] border border-white/[0.08] rounded-xl p-6">
              <SectionHeader
                index="04"
                title="Account Ownership & Assignment"
                subtitle="Assign internal sales leadership and define account operating status."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    Assign Sales Manager <span className="text-[#D4B475]">*</span>
                  </label>
                  <select
                    required
                    value={form.salesManager}
                    onChange={(e) => setField('salesManager', e.target.value)}
                    className={selectCls}
                  >
                    <option value="">Select Sales Manager</option>
                    {salesManagers.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Assign Sales Team Lead</label>
                  <select
                    value={form.salesTeamLead}
                    onChange={(e) => setField('salesTeamLead', e.target.value)}
                    className={selectCls}
                  >
                    <option value="">Select Sales Team Lead</option>
                    {salesTeamLeads.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Account Status</label>
                  <select
                    value={form.accountStatus}
                    onChange={(e) =>
                      setField(
                        'accountStatus',
                        e.target.value as NonNullable<ClientAccount['status']>
                      )
                    }
                    className={selectCls}
                  >
                    {ACCOUNT_STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Account Priority</label>
                  <select
                    value={form.accountPriority}
                    onChange={(e) =>
                      setField(
                        'accountPriority',
                        e.target.value as NonNullable<ClientAccount['accountPriority']>
                      )
                    }
                    className={selectCls}
                  >
                    {ACCOUNT_PRIORITY_OPTIONS.map((pr) => (
                      <option key={pr} value={pr}>
                        {pr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* 05 / COMMERCIAL INFORMATION */}
            <section className="bg-[#151922] border border-white/[0.08] rounded-xl p-6">
              <SectionHeader
                index="05"
                title="Commercial Information"
                subtitle="Billing currency, invoice terms, and Master Services Agreement status."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Billing Currency</label>
                  <select
                    value={form.billingCurrency}
                    onChange={(e) => setField('billingCurrency', e.target.value)}
                    className={selectCls}
                  >
                    {CURRENCY_OPTIONS.map((cur) => (
                      <option key={cur} value={cur}>
                        {cur}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Payment Terms</label>
                  <select
                    value={form.paymentTerms}
                    onChange={(e) => setField('paymentTerms', e.target.value)}
                    className={selectCls}
                  >
                    {PAYMENT_TERMS_OPTIONS.map((term) => (
                      <option key={term} value={term}>
                        {term}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={labelCls}>Agreement / MSA Status</label>
                  <div
                    role="radiogroup"
                    aria-label="Agreement or MSA Status"
                    className="grid grid-cols-3 gap-2 p-1 bg-[#10141C] border border-white/[0.10] rounded-lg"
                  >
                    {AGREEMENT_STATUS_OPTIONS.map((opt) => {
                      const active = form.agreementStatus === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setField('agreementStatus', opt)}
                          className={`py-2.5 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 ${
                            active
                              ? 'bg-[#D4B475] text-[#0E1117] font-semibold'
                              : 'text-[#B8BCC6] hover:text-[#F3F0E8] hover:bg-white/[0.04]'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* 06 / ADDITIONAL INFORMATION */}
            <section className="bg-[#151922] border border-white/[0.08] rounded-xl p-6">
              <SectionHeader
                index="06"
                title="Additional Information"
                subtitle="Hiring cadence, compliance requirements, billing instructions, or onboarding notes."
              />
              <div>
                <label className={labelCls}>Client Requirements / Notes</label>
                <textarea
                  rows={4}
                  value={form.notes}
                  onChange={(e) => setField('notes', e.target.value)}
                  placeholder="Share hiring volumes, key tech stacks, NDA requirements, invoicing guidelines, or SLA expectations..."
                  className={`${fieldCls} resize-y leading-relaxed`}
                />
              </div>
            </section>

            {/* Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-xs text-[#8C93A3]">
                Required fields are marked with <span className="text-[#D4B475]">*</span>. Account ID, creation date and created-by user are system-generated.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-5 py-2.5 text-xs font-medium text-[#D5D8DF] border border-white/[0.14] rounded-lg hover:bg-white/[0.06] transition-colors whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C] transition-colors whitespace-nowrap"
                >
                  {isEditing ? 'Save Client Account' : 'Create Client Account'}
                </button>
              </div>
            </div>
          </div>

          {/* Sticky Right-Side Checklist & System Metadata */}
          <aside className="xl:col-span-4 xl:sticky xl:top-6 space-y-5">
            <div className="bg-[#151922] border border-[#D4B475]/25 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#F3F0E8]">
                    Account creation checklist
                  </h3>
                  <p className="text-xs text-[#8C93A3] mt-0.5 tabular-nums">
                    {completedCount} of {checklist.length} sections ready
                  </p>
                </div>
                <span className="font-mono text-lg font-semibold text-[#D4B475] tabular-nums">
                  {completionPct}%
                </span>
              </div>

              {/* Clean Progress Track */}
              <div className="h-1.5 w-full bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4B475] transition-all duration-200"
                  style={{width: `${completionPct}%`}}
                />
              </div>

              <ul className="divide-y divide-white/[0.06]">
                {checklist.map((item) => (
                  <li key={item.id} className="py-3 first:pt-1 last:pb-1 flex items-start gap-3">
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#D4B475] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#525A6B] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-medium ${
                          item.done ? 'text-[#F3F0E8]' : 'text-[#9AA0AE]'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[#7A8294] mt-0.5">{item.hint}</div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* System-Generated Metadata */}
              <div className="pt-4 border-t border-white/[0.08] space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#D4B475]">
                  <Lock className="w-3 h-3" />
                  <span>System-generated on save</span>
                </div>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8C93A3]">Account ID</span>
                    <span className="font-mono tabular-nums text-[#F3F0E8] font-medium">
                      {previewAccountId}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8C93A3]">Creation Date</span>
                    <span className="font-mono tabular-nums text-[#F3F0E8]">
                      {editingClient?.createdAt || todayIso}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#8C93A3]">Created By</span>
                    <span className="text-[#F3F0E8] truncate max-w-[160px]">{createdByUser}</span>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex flex-col gap-2.5">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-xs font-semibold bg-[#D4B475] text-[#0E1117] rounded-lg hover:bg-[#E2C68C] transition-colors"
                >
                  {isEditing ? 'Save Client Account' : 'Create Client Account'}
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="w-full py-2 px-4 text-xs font-medium text-[#B8BCC6] border border-white/[0.12] rounded-lg hover:bg-white/[0.05] transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="bg-[#151922] border border-white/[0.08] rounded-xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F3F0E8]">
                <ShieldCheck className="w-4 h-4 text-[#D4B475]" />
                <span>After account creation</span>
              </div>
              <p className="text-xs text-[#8C93A3] leading-relaxed">
                This client immediately opens inside the Client Management workspace with Client Overview, POC Management, and Account Ownership.
              </p>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}
