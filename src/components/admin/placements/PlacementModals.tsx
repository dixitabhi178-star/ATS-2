import React, {useState} from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  Paperclip,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CandidateResponseAction,
  FeeType,
  JoiningStatus,
  OfferStatus,
  PlacementActivityLog,
  PlacementDocument,
  PlacementLifecycleStatus,
  PlacementRecord,
  SelectedCandidateRecord,
  VerificationChecklist,
  VerificationStatus,
} from '../../../types/placementManagement';
import {
  PLACEMENT_LIFECYCLE_STATUSES,
} from '../../../data/placementManagementDefaults';
import {Modal} from '../../shared/UIPrimitives';

export function formatMoney(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  } catch {
    return `${currency} ${amount || 0}`;
  }
}

export function placementBadgeClass(status: string): string {
  switch (status) {
    case 'Completed':
    case 'Verified':
    case 'Accepted':
    case 'Joined':
    case 'Paid':
    case 'Approved':
    case 'Replaced':
    case 'Active Guarantee':
    case 'Offer Accepted':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Offer Released':
    case 'Joining Confirmed':
    case 'Released':
    case 'Placement Created':
    case 'Selected':
    case 'Invoice Generated':
    case 'Under Review':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Pending Approval':
    case 'Offer Pending':
    case 'Offer Approval':
    case 'Joining Pending':
    case 'Joining Rescheduled':
    case 'Verification Pending':
    case 'Pending Verification':
    case 'Pending Payment':
    case 'Partially Paid':
    case 'On Hold':
    case 'Replacement Requested':
    case 'Replacement in Progress':
    case 'Extension Requested':
    case 'Clarification Requested':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Rejected':
    case 'Offer Rejected':
    case 'Cancelled':
    case 'Did Not Join':
    case 'Joining Cancelled':
    case 'Withdrawn':
    case 'Expired':
    case 'Overdue':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function PlacementBadge({label}: {label: string}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${placementBadgeClass(
        label
      )}`}
    >
      {label}
    </span>
  );
}

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';

export interface CreatePlacementPayload {
  existingId?: string;
  selectedSourceId?: string;
  candidateId: string;
  candidateName: string;
  email: string;
  phone: string;
  currentLocation: string;
  resumeFile: string;
  totalExperience: string;
  currentEmployer: string;
  jobId: string;
  jobTitle: string;
  clientName: string;
  department: string;
  jobLocation: string;
  employmentType: string;
  workMode: string;
  openings: number;
  offeredDesignation: string;
  offeredSalary: number;
  currency: string;
  salaryType: 'Annual' | 'Hourly' | 'Monthly';
  joiningBonus: number;
  benefits: string;
  offerDate: string;
  offerExpiryDate: string;
  offerLetterFile?: string;
  recruiter: string;
  salesExecutive: string;
  placementManager: string;
  selectionDate: string;
  expectedJoiningDate: string;
  actualJoiningDate?: string;
  placementStatus: PlacementLifecycleStatus;
  feeType: FeeType;
  feePercentOrUnits: number;
  asDraft: boolean;
}

export function CreatePlacementModal({
  open,
  onClose,
  selectedPrefill,
  editPrefill,
  nextCode,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  selectedPrefill?: SelectedCandidateRecord | null;
  editPrefill?: PlacementRecord | null;
  nextCode: string;
  onSave: (payload: CreatePlacementPayload) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const plus7 = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const plus21 = new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10);

  const [candidateId, setCandidateId] = useState(editPrefill?.candidateId || selectedPrefill?.candidateId || '');
  const [candidateName, setCandidateName] = useState(editPrefill?.candidateName || selectedPrefill?.candidateName || '');
  const [email, setEmail] = useState(editPrefill?.email || selectedPrefill?.email || '');
  const [phone, setPhone] = useState(editPrefill?.phone || selectedPrefill?.phone || '');
  const [currentLocation, setCurrentLocation] = useState(editPrefill?.currentLocation || selectedPrefill?.currentLocation || '');
  const [resumeFile, setResumeFile] = useState(editPrefill?.resumeFile || selectedPrefill?.resumeFile || '');
  const [totalExperience, setTotalExperience] = useState(editPrefill?.totalExperience || selectedPrefill?.totalExperience || '5 years');
  const [currentEmployer, setCurrentEmployer] = useState(editPrefill?.currentEmployer || selectedPrefill?.currentEmployer || '');

  const [jobId, setJobId] = useState(editPrefill?.jobId || selectedPrefill?.jobId || 'CBJ-012');
  const [jobTitle, setJobTitle] = useState(editPrefill?.jobTitle || selectedPrefill?.jobTitle || '');
  const [clientName, setClientName] = useState(editPrefill?.clientName || selectedPrefill?.clientName || '');
  const [department, setDepartment] = useState(editPrefill?.department || selectedPrefill?.department || 'Engineering');
  const [jobLocation, setJobLocation] = useState(editPrefill?.jobLocation || selectedPrefill?.jobLocation || 'Remote (US)');
  const [employmentType, setEmploymentType] = useState(editPrefill?.employmentType || selectedPrefill?.employmentType || 'Full-Time');
  const [workMode, setWorkMode] = useState(editPrefill?.workMode || selectedPrefill?.workMode || 'Hybrid');
  const [openings, setOpenings] = useState(editPrefill?.openings || selectedPrefill?.openings || 1);

  const [offeredDesignation, setOfferedDesignation] = useState(
    editPrefill?.offer.offeredDesignation || selectedPrefill?.jobTitle || ''
  );
  const [offeredSalary, setOfferedSalary] = useState(editPrefill?.offer.offeredSalary || 135000);
  const [currency, setCurrency] = useState(editPrefill?.offer.currency || 'USD');
  const [salaryType, setSalaryType] = useState<'Annual' | 'Hourly' | 'Monthly'>(
    editPrefill?.offer.salaryType || 'Annual'
  );
  const [joiningBonus, setJoiningBonus] = useState(editPrefill?.offer.joiningBonus || 0);
  const [benefits, setBenefits] = useState(editPrefill?.offer.benefits || 'Health, Dental, 401(k)');
  const [offerDate, setOfferDate] = useState(editPrefill?.offer.offerDate || today);
  const [offerExpiryDate, setOfferExpiryDate] = useState(editPrefill?.offer.offerExpiryDate || plus7);
  const [offerLetterFile, setOfferLetterFile] = useState(editPrefill?.offer.offerLetterFile || '');

  const [recruiter, setRecruiter] = useState(editPrefill?.recruiter || selectedPrefill?.recruiter || 'Recruiter A');
  const [salesExecutive, setSalesExecutive] = useState(
    editPrefill?.salesExecutive || selectedPrefill?.salesExecutive || 'Sales Executive A'
  );
  const [placementManager, setPlacementManager] = useState(
    editPrefill?.placementManager || selectedPrefill?.placementManager || 'Priya Menon'
  );
  const [selectionDate, setSelectionDate] = useState(
    editPrefill?.selectionDate || selectedPrefill?.finalInterviewDate || today
  );
  const [expectedJoiningDate, setExpectedJoiningDate] = useState(
    editPrefill?.joining.expectedJoiningDate || plus21
  );
  const [actualJoiningDate, setActualJoiningDate] = useState(editPrefill?.joining.actualJoiningDate || '');
  const [placementStatus, setPlacementStatus] = useState<PlacementLifecycleStatus>(
    editPrefill?.placementStatus || 'Placement Created'
  );
  const [feeType, setFeeType] = useState<FeeType>(editPrefill?.revenue.feeType || 'Percentage of Annual Salary');
  const [feePercentOrUnits, setFeePercentOrUnits] = useState(editPrefill?.revenue.feePercentOrUnits || 15);
  const [error, setError] = useState('');

  const handleSave = (asDraft: boolean) => {
    if (!candidateName.trim() || !jobTitle.trim() || !clientName.trim()) {
      setError('Candidate Name, Job Title, and Client Name are required.');
      return;
    }
    onSave({
      existingId: editPrefill?.id,
      selectedSourceId: selectedPrefill?.id,
      candidateId: candidateId.trim() || `CND-${Math.floor(300 + Math.random() * 500)}`,
      candidateName: candidateName.trim(),
      email: email.trim() || 'candidate@example.com',
      phone: phone.trim() || 'Not provided',
      currentLocation: currentLocation.trim() || 'Remote',
      resumeFile: resumeFile.trim() || 'Resume.pdf',
      totalExperience: totalExperience.trim() || 'N/A',
      currentEmployer: currentEmployer.trim() || 'N/A',
      jobId: jobId.trim() || 'CBJ-012',
      jobTitle: jobTitle.trim(),
      clientName: clientName.trim(),
      department: department.trim() || 'General',
      jobLocation: jobLocation.trim() || 'Remote',
      employmentType,
      workMode,
      openings: Number(openings) || 1,
      offeredDesignation: offeredDesignation.trim() || jobTitle.trim(),
      offeredSalary: Number(offeredSalary) || 0,
      currency,
      salaryType,
      joiningBonus: Number(joiningBonus) || 0,
      benefits: benefits.trim(),
      offerDate,
      offerExpiryDate,
      offerLetterFile: offerLetterFile || undefined,
      recruiter: recruiter.trim() || 'Recruiter A',
      salesExecutive: salesExecutive.trim() || 'Sales Executive A',
      placementManager: placementManager.trim() || 'Priya Menon',
      selectionDate,
      expectedJoiningDate,
      actualJoiningDate: actualJoiningDate || undefined,
      placementStatus: asDraft ? 'Offer Pending' : placementStatus,
      feeType,
      feePercentOrUnits: Number(feePercentOrUnits) || 0,
      asDraft,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editPrefill ? `Edit Placement · ${editPrefill.placementCode}` : `Create New Placement · ${nextCode}`}
      subtitle="Sales Executive attribution remains tied to the original job requirement."
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4">
        {error && (
          <div className="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section A · Candidate Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div><label className={labelCls}>Candidate ID</label><input value={candidateId} onChange={(e) => setCandidateId(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Candidate Name *</label><input value={candidateName} onChange={(e) => setCandidateName(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Mobile Number</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Current Location</label><input value={currentLocation} onChange={(e) => setCurrentLocation(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Resume File</label><input value={resumeFile} onChange={(e) => setResumeFile(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Total Experience</label><input value={totalExperience} onChange={(e) => setTotalExperience(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Current Employer</label><input value={currentEmployer} onChange={(e) => setCurrentEmployer(e.target.value)} className={inputCls} /></div>
          </div>
        </section>

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section B · Job Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div><label className={labelCls}>Job ID</label><input value={jobId} onChange={(e) => setJobId(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Job Title *</label><input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Client Name *</label><input value={clientName} onChange={(e) => setClientName(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Department</label><input value={department} onChange={(e) => setDepartment(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Job Location</label><input value={jobLocation} onChange={(e) => setJobLocation(e.target.value)} className={inputCls} /></div>
            <div>
              <label className={labelCls}>Employment Type</label>
              <select value={employmentType} onChange={(e) => setEmploymentType(e.target.value)} className={inputCls}>
                <option value="Full-Time">Full-Time</option>
                <option value="Contract">Contract</option>
                <option value="Contract-to-Hire">Contract-to-Hire</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Work Mode</label>
              <select value={workMode} onChange={(e) => setWorkMode(e.target.value)} className={inputCls}>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div><label className={labelCls}>Openings</label><input type="number" min={1} value={openings} onChange={(e) => setOpenings(Number(e.target.value))} className={inputCls} /></div>
          </div>
        </section>

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section C · Offer &amp; Fee Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div><label className={labelCls}>Offered Designation</label><input value={offeredDesignation} onChange={(e) => setOfferedDesignation(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Offered Salary</label><input type="number" value={offeredSalary} onChange={(e) => setOfferedSalary(Number(e.target.value))} className={inputCls} /></div>
            <div>
              <label className={labelCls}>Currency</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls}>
                <option value="USD">USD</option><option value="INR">INR</option><option value="EUR">EUR</option><option value="GBP">GBP</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Salary Type</label>
              <select value={salaryType} onChange={(e) => setSalaryType(e.target.value as 'Annual' | 'Hourly' | 'Monthly')} className={inputCls}>
                <option value="Annual">Annual</option><option value="Hourly">Hourly</option><option value="Monthly">Monthly</option>
              </select>
            </div>
            <div><label className={labelCls}>Joining Bonus</label><input type="number" value={joiningBonus} onChange={(e) => setJoiningBonus(Number(e.target.value))} className={inputCls} /></div>
            <div><label className={labelCls}>Offer Release Date</label><input type="date" value={offerDate} onChange={(e) => setOfferDate(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Offer Expiry Date</label><input type="date" value={offerExpiryDate} onChange={(e) => setOfferExpiryDate(e.target.value)} className={inputCls} /></div>
            <div>
              <label className={labelCls}>Offer Letter Upload</label>
              <label className="flex items-center gap-1.5 px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-white text-xs text-slate-600 cursor-pointer hover:border-blue-400">
                <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{offerLetterFile || 'Upload PDF'}</span>
                <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && setOfferLetterFile(e.target.files[0].name)} />
              </label>
            </div>
            <div className="sm:col-span-2"><label className={labelCls}>Benefits</label><input value={benefits} onChange={(e) => setBenefits(e.target.value)} className={inputCls} /></div>
            <div>
              <label className={labelCls}>Fee Type</label>
              <select value={feeType} onChange={(e) => setFeeType(e.target.value as FeeType)} className={inputCls}>
                <option value="Percentage of Annual Salary">% of Annual Salary</option>
                <option value="Fixed Fee">Fixed Fee</option>
                <option value="Contract Placement Fee">Contract Placement Fee</option>
                <option value="Custom Fee">Custom Fee</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>{feeType === 'Percentage of Annual Salary' ? 'Fee %' : 'Fee Amount'}</label>
              <input type="number" value={feePercentOrUnits} onChange={(e) => setFeePercentOrUnits(Number(e.target.value))} className={inputCls} />
            </div>
          </div>
        </section>

        <section className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-xs font-bold text-slate-800">Section D · Placement Information</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div><label className={labelCls}>Placement ID (Auto)</label><input value={editPrefill?.placementCode || nextCode} readOnly className={`${inputCls} bg-slate-100 text-slate-500 font-mono`} /></div>
            <div><label className={labelCls}>Recruiter Name</label><input value={recruiter} onChange={(e) => setRecruiter(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Sales Executive (Job Owner)</label><input value={salesExecutive} readOnly={Boolean(editPrefill)} onChange={(e) => setSalesExecutive(e.target.value)} className={`${inputCls} ${editPrefill ? 'bg-slate-100 text-slate-500' : ''}`} /></div>
            <div><label className={labelCls}>Placement Manager</label><input value={placementManager} onChange={(e) => setPlacementManager(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Selection Date</label><input type="date" value={selectionDate} onChange={(e) => setSelectionDate(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Expected Joining Date</label><input type="date" value={expectedJoiningDate} onChange={(e) => setExpectedJoiningDate(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Actual Joining Date</label><input type="date" value={actualJoiningDate} onChange={(e) => setActualJoiningDate(e.target.value)} className={inputCls} /></div>
            <div>
              <label className={labelCls}>Placement Status</label>
              <select value={placementStatus} onChange={(e) => setPlacementStatus(e.target.value as PlacementLifecycleStatus)} className={inputCls}>
                {PLACEMENT_LIFECYCLE_STATUSES.map((s) => (
                  <option key={s.status} value={s.status}>{s.status}</option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button>
          <button type="button" onClick={() => handleSave(true)} className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200">Save Draft</button>
          <button type="button" onClick={() => handleSave(false)} className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            {editPrefill ? 'Update Placement' : 'Create Placement'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function OfferLetterModal({
  placement,
  onClose,
  onUpdateOffer,
}: {
  placement: PlacementRecord | null;
  onClose: () => void;
  onUpdateOffer: (
    placementId: string,
    update: {
      offerStatus: OfferStatus;
      offerLetterFile?: string;
      approvalRemarks?: string;
      responseAction?: CandidateResponseAction;
      rejectionReason?: string;
      candidateRemarks?: string;
      note: string;
    }
  ) => void;
}) {
  const [letterFile, setLetterFile] = useState(placement?.offer.offerLetterFile || '');
  const [approvalRemarks, setApprovalRemarks] = useState(placement?.offer.approval.approvalRemarks || '');
  const [respAction, setRespAction] = useState<CandidateResponseAction>('Accepted');
  const [rejReason, setRejReason] = useState('');
  const [candRemarks, setCandRemarks] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  if (!placement) return null;

  const {offer} = placement;

  return (
    <Modal
      open={Boolean(placement)}
      onClose={onClose}
      title={`Offer Management · ${offer.offerId} (${placement.placementCode})`}
      subtitle={`${placement.candidateName} · ${offer.offeredDesignation} at ${placement.clientName}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <PlacementBadge label={offer.offerStatus} />
            <span className="text-xs font-semibold text-slate-800 tabular-nums">
              {formatMoney(offer.offeredSalary, offer.currency)} / {offer.salaryType}
            </span>
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums">
            Released {offer.offerDate} · Expires {offer.offerExpiryDate}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50/70 border border-slate-200 rounded-xl p-4">
          <div><span className="text-slate-500">Joining Bonus:</span> <strong className="text-slate-900">{formatMoney(offer.joiningBonus, offer.currency)}</strong></div>
          <div><span className="text-slate-500">Proposed Joining:</span> <strong className="text-slate-900 tabular-nums">{placement.joining.expectedJoiningDate}</strong></div>
          <div className="sm:col-span-2"><span className="text-slate-500">Benefits:</span> <span className="text-slate-800">{offer.benefits}</span></div>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-2 pt-1">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-dashed border-slate-300 rounded-lg bg-white text-xs text-slate-700 cursor-pointer hover:border-blue-400">
              <Paperclip className="w-3.5 h-3.5 text-slate-400" />
              <span>{letterFile || 'Upload Offer Letter PDF'}</span>
              <input type="file" className="hidden" onChange={(e) => e.target.files?.[0] && setLetterFile(e.target.files[0].name)} />
            </label>
            <button
              type="button"
              onClick={() => {
                const autoName = `Offer_${placement.candidateName.replace(/\s+/g, '_')}_${placement.clientName.replace(/\s+/g, '')}.pdf`;
                setLetterFile(autoName);
                setShowPreview(true);
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Generate Offer Letter
            </button>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              {showPreview ? 'Hide Preview' : 'Preview Offer'}
            </button>
          </div>
        </div>

        {showPreview && (
          <div className="bg-white border border-slate-300 rounded-xl p-5 text-xs space-y-2 shadow-inner">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <strong className="text-sm text-slate-900">CareerBridge USA · Formal Offer Letter Preview</strong>
              <span className="font-mono text-[11px] text-slate-500">{offer.offerId}</span>
            </div>
            <p className="text-slate-700">Dear <strong>{placement.candidateName}</strong>,</p>
            <p className="text-slate-600 leading-relaxed">
              We are pleased to extend this offer for the position of <strong>{offer.offeredDesignation}</strong> with{' '}
              <strong>{placement.clientName}</strong> at a compensation of{' '}
              <strong>{formatMoney(offer.offeredSalary, offer.currency)} ({offer.salaryType})</strong>
              {offer.joiningBonus > 0 ? ` plus a joining bonus of ${formatMoney(offer.joiningBonus, offer.currency)}` : ''}.
              Your proposed start date is <strong>{placement.joining.expectedJoiningDate}</strong>. This offer remains valid until{' '}
              <strong>{offer.offerExpiryDate}</strong>.
            </p>
            <p className="text-[11px] text-slate-400">File: {letterFile || 'Generated Preview'} · Benefits: {offer.benefits}</p>
          </div>
        )}

        {/* Approval Workflow */}
        <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4 space-y-2.5 text-xs">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-blue-600" /> HR Manager / Admin Offer Approval Workflow
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600">
            <div>Created By: <strong className="text-slate-900">{offer.approval.createdBy}</strong></div>
            <div>Approved By: <strong className="text-slate-900">{offer.approval.approvedBy || 'Pending'}</strong></div>
            <div>Approval Date: <strong className="text-slate-900">{offer.approval.approvalDate || '—'}</strong></div>
            <div>Status: <strong className="text-slate-900">{offer.approval.decision || offer.offerStatus}</strong></div>
          </div>
          <input
            value={approvalRemarks}
            onChange={(e) => setApprovalRemarks(e.target.value)}
            placeholder="Approval / rejection remarks..."
            className={inputCls}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onUpdateOffer(placement.id, {offerStatus: 'Pending Approval', offerLetterFile: letterFile || undefined, approvalRemarks, note: 'Submitted for HR Manager approval.'});
                onClose();
              }}
              className="px-3 py-1.5 text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-lg hover:bg-amber-100"
            >
              Request Approval
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateOffer(placement.id, {offerStatus: 'Approved', offerLetterFile: letterFile || undefined, approvalRemarks: approvalRemarks || 'Approved by HR Manager.', note: 'Offer approved and ready for release.'});
                onClose();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve Offer
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateOffer(placement.id, {offerStatus: 'Released', offerLetterFile: letterFile || undefined, approvalRemarks, note: 'Offer released to candidate portal.'});
                onClose();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Send className="w-3.5 h-3.5" /> {offer.offerStatus === 'Released' ? 'Resend Offer' : 'Send Offer'}
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateOffer(placement.id, {offerStatus: 'Withdrawn', offerLetterFile: letterFile || undefined, approvalRemarks, note: 'Offer withdrawn.'});
                onClose();
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded-lg hover:bg-rose-100"
            >
              <XCircle className="w-3.5 h-3.5" /> Withdraw Offer
            </button>
          </div>
        </div>

        {/* Candidate Response */}
        <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
          <div className="font-bold text-slate-800">Record Candidate Offer Response</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(['Accepted', 'Rejected', 'Clarification Requested', 'Extension Requested'] as CandidateResponseAction[]).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => setRespAction(a)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border ${
                  respAction === a ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {a}
              </button>
            ))}
          </div>
          {respAction === 'Rejected' && (
            <input value={rejReason} onChange={(e) => setRejReason(e.target.value)} placeholder="Rejection reason..." className={inputCls} />
          )}
          <input value={candRemarks} onChange={(e) => setCandRemarks(e.target.value)} placeholder="Candidate remarks..." className={inputCls} />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                const nextOfferStatus: OfferStatus =
                  respAction === 'Accepted'
                    ? 'Accepted'
                    : respAction === 'Rejected'
                    ? 'Rejected'
                    : 'Released';
                onUpdateOffer(placement.id, {
                  offerStatus: nextOfferStatus,
                  offerLetterFile: letterFile || undefined,
                  responseAction: respAction,
                  rejectionReason: rejReason.trim() || undefined,
                  candidateRemarks: candRemarks.trim() || undefined,
                  note: `Candidate response recorded: ${respAction}.`,
                });
                onClose();
              }}
              className="px-4 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              Record Response ({respAction})
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

const CHECKLIST_ITEMS: {key: keyof VerificationChecklist; label: string}[] = [
  {key: 'candidateJoinedCompany', label: 'Candidate joined company'},
  {key: 'clientHrConfirmed', label: 'Client HR confirmed joining'},
  {key: 'joiningDateVerified', label: 'Joining date verified'},
  {key: 'employmentDetailsVerified', label: 'Employment details verified'},
  {key: 'confirmationDocUploaded', label: 'Joining confirmation document uploaded'},
  {key: 'recruiterInformed', label: 'Recruiter informed'},
  {key: 'placementManagerApproved', label: 'Placement Manager approved'},
];

export function JoiningVerificationModal({
  placement,
  onClose,
  onSave,
}: {
  placement: PlacementRecord | null;
  onClose: () => void;
  onSave: (
    placementId: string,
    payload: {
      expectedJoiningDate: string;
      actualJoiningDate?: string;
      joiningStatus: JoiningStatus;
      hrContactPerson: string;
      joiningProofFile?: string;
      verificationStatus: VerificationStatus;
      checklist: VerificationChecklist;
    }
  ) => void;
}) {
  const [expectedDate, setExpectedDate] = useState(placement?.joining.expectedJoiningDate || '');
  const [actualDate, setActualDate] = useState(placement?.joining.actualJoiningDate || '');
  const [joiningStatus, setJoiningStatus] = useState<JoiningStatus>(placement?.joining.joiningStatus || 'Joining Pending');
  const [hrContact, setHrContact] = useState(placement?.joining.hrContactPerson || '');
  const [proofFile, setProofFile] = useState(placement?.joining.joiningProofFile || '');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    placement?.joining.verificationStatus || 'Pending Verification'
  );
  const [checklist, setChecklist] = useState<VerificationChecklist>(
    placement?.joining.checklist || {
      candidateJoinedCompany: false,
      clientHrConfirmed: false,
      joiningDateVerified: false,
      employmentDetailsVerified: false,
      confirmationDocUploaded: false,
      recruiterInformed: false,
      placementManagerApproved: false,
    }
  );

  if (!placement) return null;

  const checkedCount = Object.values(checklist).filter(Boolean).length;

  return (
    <Modal
      open={Boolean(placement)}
      onClose={onClose}
      title={`Joining & Verification · ${placement.placementCode}`}
      subtitle={`${placement.candidateName} · ${placement.jobTitle} at ${placement.clientName}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className={labelCls}>Expected Joining Date</label><input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Actual Joining Date</label><input type="date" value={actualDate} onChange={(e) => setActualDate(e.target.value)} className={inputCls} /></div>
          <div>
            <label className={labelCls}>Joining Status</label>
            <select value={joiningStatus} onChange={(e) => setJoiningStatus(e.target.value as JoiningStatus)} className={inputCls}>
              {(['Joining Pending', 'Joining Confirmed', 'Joining Rescheduled', 'Joined', 'Did Not Join', 'Joining Cancelled'] as JoiningStatus[]).map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div><label className={labelCls}>Client HR Contact Person</label><input value={hrContact} onChange={(e) => setHrContact(e.target.value)} className={inputCls} /></div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Joining Proof Document</label>
            <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-slate-300 rounded-lg bg-slate-50 text-xs text-slate-600 cursor-pointer hover:border-blue-400">
              <Paperclip className="w-3.5 h-3.5 text-slate-400" />
              <span>{proofFile || 'Upload joining confirmation letter / Day-1 email'}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setProofFile(f.name);
                    setChecklist((prev) => ({...prev, confirmationDocUploaded: true}));
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <ClipboardCheck className="w-4 h-4 text-blue-600" /> 7-Point Joining Verification Checklist
            </span>
            <span className="text-[11px] font-semibold text-blue-700 tabular-nums">{checkedCount}/7 verified</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CHECKLIST_ITEMS.map((item) => (
              <label key={item.key} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist[item.key]}
                  onChange={() => setChecklist((prev) => ({...prev, [item.key]: !prev[item.key]}))}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                {item.label}
              </label>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-600">Verification Status:</span>
              <select
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {(['Pending Verification', 'Under Review', 'Verified', 'Rejected'] as VerificationStatus[]).map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>
            <span className="text-[11px] text-slate-500">
              Setting status to <strong>Verified</strong> automatically completes this placement.
            </span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
          <button type="button" onClick={onClose} className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50">Cancel</button>
          <button
            type="button"
            onClick={() => {
              onSave(placement.id, {
                expectedJoiningDate: expectedDate,
                actualJoiningDate: actualDate || undefined,
                joiningStatus,
                hrContactPerson: hrContact,
                joiningProofFile: proofFile || undefined,
                verificationStatus,
                checklist,
              });
              onClose();
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Save Joining &amp; Verification
          </button>
        </div>
      </div>
    </Modal>
  );
}

export function ViewPlacementModal({
  placement,
  documents,
  logs,
  onClose,
  onEdit,
  onOpenOffer,
  onOpenJoining,
  onStatusChange,
}: {
  placement: PlacementRecord | null;
  documents: PlacementDocument[];
  logs: PlacementActivityLog[];
  onClose: () => void;
  onEdit: (p: PlacementRecord) => void;
  onOpenOffer: (p: PlacementRecord) => void;
  onOpenJoining: (p: PlacementRecord) => void;
  onStatusChange: (id: string, status: PlacementLifecycleStatus) => void;
}) {
  if (!placement) return null;

  const myDocs = documents.filter((d) => d.placementCode === placement.placementCode);
  const myLogs = logs.filter((l) => l.placementCode === placement.placementCode);

  return (
    <Modal
      open={Boolean(placement)}
      onClose={onClose}
      title={`${placement.placementCode} · ${placement.candidateName}`}
      subtitle={`${placement.jobTitle} · ${placement.clientName} · Job Owner: ${placement.salesExecutive}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2">
            <PlacementBadge label={placement.placementStatus} />
            <PlacementBadge label={placement.offer.offerStatus} />
            <PlacementBadge label={placement.joining.verificationStatus} />
          </div>
          <select
            value={placement.placementStatus}
            onChange={(e) => onStatusChange(placement.id, e.target.value as PlacementLifecycleStatus)}
            className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white font-semibold"
          >
            {PLACEMENT_LIFECYCLE_STATUSES.map((s) => (
              <option key={s.status} value={s.status}>{s.status}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-slate-800 mb-1">Candidate &amp; Attribution</div>
            <div>ID: <strong className="font-mono">{placement.candidateId}</strong></div>
            <div>Email / Phone: {placement.email} · {placement.phone}</div>
            <div>Location / Exp: {placement.currentLocation} · {placement.totalExperience}</div>
            <div>Recruiter: <strong>{placement.recruiter}</strong></div>
            <div>Sales Executive (Locked): <strong>{placement.salesExecutive}</strong></div>
            <div>Placement Manager: <strong>{placement.placementManager}</strong></div>
          </div>
          <div className="bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-slate-800 mb-1">Offer, Joining &amp; Revenue</div>
            <div>Offer: <strong>{placement.offer.offerId}</strong> · {formatMoney(placement.offer.offeredSalary, placement.offer.currency)} ({placement.offer.salaryType})</div>
            <div>Expected / Actual Joining: <strong className="tabular-nums">{placement.joining.expectedJoiningDate}</strong> / {placement.joining.actualJoiningDate || 'Pending'}</div>
            <div>HR Contact: {placement.joining.hrContactPerson}</div>
            <div>Recruitment Fee: <strong className="text-emerald-700">{formatMoney(placement.revenue.recruitmentFee, placement.offer.currency)}</strong> ({placement.revenue.paymentStatus})</div>
            <div>Guarantee: {placement.replacement.guaranteePeriodDays} days · {placement.replacement.status}</div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-blue-600" /> Linked Documents ({myDocs.length})
          </div>
          {myDocs.length === 0 ? (
            <div className="text-slate-400">No documents uploaded for this placement yet.</div>
          ) : (
            myDocs.map((d) => (
              <div key={d.id} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0">
                <span className="font-medium text-slate-800">{d.category}: {d.fileName} <span className="text-slate-400">({d.version})</span></span>
                <span className="text-[11px] text-slate-500">{d.accessScope}</span>
              </div>
            ))
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
          <div className="font-bold text-slate-800 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-slate-500" /> Placement Activity History ({myLogs.length})
          </div>
          {myLogs.length === 0 ? (
            <div className="text-slate-400">No recorded activity yet.</div>
          ) : (
            myLogs.map((l) => (
              <div key={l.id} className="flex items-start justify-between gap-2 py-1.5 border-b border-slate-100 last:border-b-0">
                <div>
                  <span className="font-semibold text-slate-800">{l.activityType}</span>
                  <span className="text-slate-500"> · {l.previousStatus} → {l.newStatus}</span>
                  <div className="text-[11px] text-slate-500">{l.remarks}</div>
                </div>
                <div className="text-right text-[11px] text-slate-400 tabular-nums shrink-0">{l.updatedBy}<br />{l.timestamp}</div>
              </div>
            ))
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200">
          <button type="button" onClick={() => { onClose(); onEdit(placement); }} className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50">Edit Placement</button>
          <button type="button" onClick={() => { onClose(); onOpenOffer(placement); }} className="px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100">Manage Offer</button>
          <button type="button" onClick={() => { onClose(); onOpenJoining(placement); }} className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">Joining &amp; Verify</button>
        </div>
      </div>
    </Modal>
  );
}
