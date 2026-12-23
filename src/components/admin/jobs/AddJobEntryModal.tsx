import React, {useEffect, useState} from 'react';
import {FileText, Lock, Upload, X} from 'lucide-react';
import {
  JobDocumentItem,
  JobMgmtEmploymentType,
  JobMgmtPriority,
  JobMgmtWorkMode,
  ManagedJobRecord,
} from '../../../types/jobManagement';
import {SALES_EXECUTIVES} from '../../../data/jobManagementDefaults';
import {Modal} from '../../shared/UIPrimitives';

const inputCls =
  'w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900';
const labelCls = 'block text-[11px] font-semibold text-slate-600 mb-1';
const sectionCls = 'bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-3';

export function AddJobEntryModal({
  open,
  onClose,
  nextJobCode,
  editingJob,
  defaultSalesUserId,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  nextJobCode: string;
  editingJob?: ManagedJobRecord | null;
  defaultSalesUserId: string;
  onSave: (
    jobData: Omit<ManagedJobRecord, 'id' | 'createdAt' | 'createdDate' | 'updatedAt' | 'activityLogs'>,
    mode: 'draft' | 'submit',
    existingId?: string
  ) => void;
}) {
  const defaultExec =
    SALES_EXECUTIVES.find((e) => e.salesUserId === defaultSalesUserId) || SALES_EXECUTIVES[0];

  const [form, setForm] = useState({
    // Section A
    clientName: '',
    companyName: '',
    clientContactPerson: '',
    clientEmail: '',
    clientPhone: '',
    clientLocation: '',
    accountManager: defaultExec.name,
    // Section B
    jobTitle: '',
    jobCode: nextJobCode,
    jobCategory: 'Software Engineering',
    jobDescription: '',
    skillsText: '',
    experienceMin: 3,
    experienceMax: 6,
    openings: 1,
    employmentType: 'Contract (C2C)' as JobMgmtEmploymentType,
    workMode: 'Hybrid' as JobMgmtWorkMode,
    jobLocation: '',
    salaryMin: 95000,
    salaryMax: 130000,
    clientBillRate: '',
    priority: 'High' as JobMgmtPriority,
    // Section C
    jobReceivedDate: new Date().toISOString().slice(0, 10),
    submissionDeadline: '',
    interviewProcess: '1 Technical + 1 Hiring Manager Round',
    requiredJoiningDate: '',
    visaRequirements: 'USC / GC / H1-B',
    workAuthorization: 'Authorized to work in US',
    educationRequirements: 'BS in Computer Science or equivalent',
    certifications: '',
    additionalNotes: '',
    // Section E
    salesUserId: defaultExec.salesUserId,
    salesExecutiveName: defaultExec.name,
    salesTeamLeader: defaultExec.teamLeader,
    jobSource: 'Direct Client Portal',
    salesRemarks: '',
  });

  const [documents, setDocuments] = useState<JobDocumentItem[]>([]);

  useEffect(() => {
    if (!open) return;
    if (editingJob) {
      setForm({
        clientName: editingJob.clientName,
        companyName: editingJob.companyName,
        clientContactPerson: editingJob.clientContactPerson,
        clientEmail: editingJob.clientEmail,
        clientPhone: editingJob.clientPhone,
        clientLocation: editingJob.clientLocation,
        accountManager: editingJob.accountManager,
        jobTitle: editingJob.jobTitle,
        jobCode: editingJob.jobCode,
        jobCategory: editingJob.jobCategory,
        jobDescription: editingJob.jobDescription,
        skillsText: editingJob.requiredSkills.join(', '),
        experienceMin: editingJob.experienceMin,
        experienceMax: editingJob.experienceMax,
        openings: editingJob.openings,
        employmentType: editingJob.employmentType,
        workMode: editingJob.workMode,
        jobLocation: editingJob.jobLocation,
        salaryMin: editingJob.salaryMin,
        salaryMax: editingJob.salaryMax,
        clientBillRate: editingJob.clientBillRate,
        priority: editingJob.priority,
        jobReceivedDate: editingJob.jobReceivedDate,
        submissionDeadline: editingJob.submissionDeadline,
        interviewProcess: editingJob.interviewProcess,
        requiredJoiningDate: editingJob.requiredJoiningDate,
        visaRequirements: editingJob.visaRequirements,
        workAuthorization: editingJob.workAuthorization,
        educationRequirements: editingJob.educationRequirements,
        certifications: editingJob.certifications,
        additionalNotes: editingJob.additionalNotes,
        salesUserId: editingJob.salesUserId,
        salesExecutiveName: editingJob.salesExecutiveName,
        salesTeamLeader: editingJob.salesTeamLeader,
        jobSource: editingJob.jobSource,
        salesRemarks: editingJob.salesRemarks,
      });
      setDocuments(editingJob.documents || []);
    } else {
      const exec =
        SALES_EXECUTIVES.find((e) => e.salesUserId === defaultSalesUserId) || SALES_EXECUTIVES[0];
      setForm({
        clientName: '',
        companyName: '',
        clientContactPerson: '',
        clientEmail: '',
        clientPhone: '',
        clientLocation: '',
        accountManager: exec.name,
        jobTitle: '',
        jobCode: nextJobCode,
        jobCategory: 'Software Engineering',
        jobDescription: '',
        skillsText: '',
        experienceMin: 3,
        experienceMax: 6,
        openings: 1,
        employmentType: 'Contract (C2C)',
        workMode: 'Hybrid',
        jobLocation: '',
        salaryMin: 95000,
        salaryMax: 130000,
        clientBillRate: '',
        priority: 'High',
        jobReceivedDate: new Date().toISOString().slice(0, 10),
        submissionDeadline: '',
        interviewProcess: '1 Technical + 1 Hiring Manager Round',
        requiredJoiningDate: '',
        visaRequirements: 'USC / GC / H1-B',
        workAuthorization: 'Authorized to work in US',
        educationRequirements: 'BS in Computer Science or equivalent',
        certifications: '',
        additionalNotes: '',
        salesUserId: exec.salesUserId,
        salesExecutiveName: exec.name,
        salesTeamLeader: exec.teamLeader,
        jobSource: 'Direct Client Portal',
        salesRemarks: '',
      });
      setDocuments([]);
    }
  }, [open, editingJob, nextJobCode, defaultSalesUserId]);

  const handleFileAdd = (
    category: JobDocumentItem['category'],
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocuments((prev) => [
      ...prev,
      {
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        fileName: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        uploadedAt: new Date().toISOString().slice(0, 10),
      },
    ]);
    e.target.value = '';
  };

  const handleSave = (mode: 'draft' | 'submit') => {
    if (!form.jobTitle.trim() || !form.clientName.trim()) return;
    const skills = form.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onSave(
      {
        jobCode: form.jobCode,
        clientName: form.clientName.trim(),
        companyName: form.companyName.trim() || form.clientName.trim(),
        clientContactPerson: form.clientContactPerson.trim(),
        clientEmail: form.clientEmail.trim(),
        clientPhone: form.clientPhone.trim(),
        clientLocation: form.clientLocation.trim(),
        accountManager: form.accountManager.trim(),
        jobTitle: form.jobTitle.trim(),
        jobCategory: form.jobCategory,
        jobDescription: form.jobDescription.trim(),
        requiredSkills: skills,
        experienceMin: Number(form.experienceMin) || 0,
        experienceMax: Number(form.experienceMax) || 0,
        openings: Math.max(1, Number(form.openings) || 1),
        employmentType: form.employmentType,
        workMode: form.workMode,
        jobLocation: form.jobLocation.trim() || form.clientLocation.trim(),
        salaryMin: Number(form.salaryMin) || 0,
        salaryMax: Number(form.salaryMax) || 0,
        clientBillRate: form.clientBillRate.trim(),
        priority: form.priority,
        jobReceivedDate: form.jobReceivedDate,
        submissionDeadline: form.submissionDeadline,
        interviewProcess: form.interviewProcess,
        requiredJoiningDate: form.requiredJoiningDate,
        visaRequirements: form.visaRequirements,
        workAuthorization: form.workAuthorization,
        educationRequirements: form.educationRequirements,
        certifications: form.certifications,
        additionalNotes: form.additionalNotes,
        documents,
        salesUserId: editingJob ? editingJob.salesUserId : form.salesUserId,
        salesExecutiveName: editingJob
          ? editingJob.salesExecutiveName
          : form.salesExecutiveName,
        salesTeamLeader: form.salesTeamLeader,
        jobSource: form.jobSource,
        salesRemarks: form.salesRemarks,
        approvalStatus: editingJob
          ? mode === 'submit'
            ? 'Pending Approval'
            : editingJob.approvalStatus
          : mode === 'submit'
          ? 'Pending Approval'
          : 'Draft',
        jobStatus: editingJob
          ? mode === 'submit'
            ? 'Pending Approval'
            : editingJob.jobStatus
          : mode === 'submit'
          ? 'Pending Approval'
          : 'Draft',
        assignedRecruiters: editingJob?.assignedRecruiters || [],
        recruitmentTeamLeader: editingJob?.recruitmentTeamLeader || 'Team Lead',
        assignmentDate: editingJob?.assignmentDate,
        targetSubmissionDate: editingJob?.targetSubmissionDate,
        approvedBy: editingJob?.approvedBy,
        approvedAt: editingJob?.approvedAt,
        approvalHours: editingJob?.approvalHours,
        approvalRemarks: editingJob?.approvalRemarks,
      },
      mode,
      editingJob?.id
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingJob ? `Edit Job Requirement · ${editingJob.jobCode}` : 'Add New Job Requirement'}
      subtitle="Structured 5-section Sales Executive job intake form with draft saving and manager approval submission."
      maxWidth="max-w-4xl"
    >
      <div className="space-y-4 text-xs">
        {/* Section A: Client Information */}
        <div className={sectionCls}>
          <h4 className="text-xs font-bold text-slate-900">Section A · Client Information</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Client Name *</label>
              <input
                required
                value={form.clientName}
                onChange={(e) => setForm({...form, clientName: e.target.value})}
                placeholder="e.g. ABC Tech"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Company Name</label>
              <input
                value={form.companyName}
                onChange={(e) => setForm({...form, companyName: e.target.value})}
                placeholder="Legal company name"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Client Contact Person</label>
              <input
                value={form.clientContactPerson}
                onChange={(e) => setForm({...form, clientContactPerson: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Client Email</label>
              <input
                type="email"
                value={form.clientEmail}
                onChange={(e) => setForm({...form, clientEmail: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Client Phone</label>
              <input
                value={form.clientPhone}
                onChange={(e) => setForm({...form, clientPhone: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Client Location</label>
              <input
                value={form.clientLocation}
                onChange={(e) => setForm({...form, clientLocation: e.target.value})}
                placeholder="City, State"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Account Manager</label>
              <input
                value={form.accountManager}
                onChange={(e) => setForm({...form, accountManager: e.target.value})}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Section B: Job Information */}
        <div className={sectionCls}>
          <h4 className="text-xs font-bold text-slate-900">Section B · Job Information</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Job Title *</label>
              <input
                required
                value={form.jobTitle}
                onChange={(e) => setForm({...form, jobTitle: e.target.value})}
                placeholder="e.g. Senior Java Developer"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Job ID (Auto-generated)</label>
              <input
                readOnly
                value={form.jobCode}
                className={`${inputCls} font-mono bg-slate-100 text-slate-600`}
              />
            </div>
            <div>
              <label className={labelCls}>Job Category</label>
              <input
                value={form.jobCategory}
                onChange={(e) => setForm({...form, jobCategory: e.target.value})}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className={labelCls}>Job Description</label>
              <textarea
                rows={3}
                value={form.jobDescription}
                onChange={(e) => setForm({...form, jobDescription: e.target.value})}
                placeholder="Key responsibilities, team context, and project goals..."
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Required Skills (comma-separated)</label>
              <input
                value={form.skillsText}
                onChange={(e) => setForm({...form, skillsText: e.target.value})}
                placeholder="Java, Spring Boot, AWS, PostgreSQL"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Number of Openings</label>
              <input
                type="number"
                min={1}
                value={form.openings}
                onChange={(e) => setForm({...form, openings: Number(e.target.value)})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Experience Min (yrs)</label>
              <input
                type="number"
                min={0}
                value={form.experienceMin}
                onChange={(e) => setForm({...form, experienceMin: Number(e.target.value)})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Experience Max (yrs)</label>
              <input
                type="number"
                min={0}
                value={form.experienceMax}
                onChange={(e) => setForm({...form, experienceMax: Number(e.target.value)})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Employment Type</label>
              <select
                value={form.employmentType}
                onChange={(e) =>
                  setForm({...form, employmentType: e.target.value as JobMgmtEmploymentType})
                }
                className={inputCls}
              >
                <option>Full-Time</option>
                <option>Contract (C2C)</option>
                <option>Contract (W2)</option>
                <option>Contract-to-Hire</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Work Mode</label>
              <select
                value={form.workMode}
                onChange={(e) => setForm({...form, workMode: e.target.value as JobMgmtWorkMode})}
                className={inputCls}
              >
                <option>Remote</option>
                <option>Hybrid</option>
                <option>Onsite</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Job Location</label>
              <input
                value={form.jobLocation}
                onChange={(e) => setForm({...form, jobLocation: e.target.value})}
                placeholder="Austin, TX / Remote"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Job Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({...form, priority: e.target.value as JobMgmtPriority})}
                className={inputCls}
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Salary Min ($/yr)</label>
              <input
                type="number"
                value={form.salaryMin}
                onChange={(e) => setForm({...form, salaryMin: Number(e.target.value)})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Salary Max ($/yr)</label>
              <input
                type="number"
                value={form.salaryMax}
                onChange={(e) => setForm({...form, salaryMax: Number(e.target.value)})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Client Bill Rate / Budget</label>
              <input
                value={form.clientBillRate}
                onChange={(e) => setForm({...form, clientBillRate: e.target.value})}
                placeholder="e.g. $85/hr or 20% Fee"
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Section C: Requirement Details */}
        <div className={sectionCls}>
          <h4 className="text-xs font-bold text-slate-900">Section C · Requirement Details</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Job Received Date</label>
              <input
                type="date"
                value={form.jobReceivedDate}
                onChange={(e) => setForm({...form, jobReceivedDate: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Submission Deadline</label>
              <input
                type="date"
                value={form.submissionDeadline}
                onChange={(e) => setForm({...form, submissionDeadline: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Required Joining Date</label>
              <input
                type="date"
                value={form.requiredJoiningDate}
                onChange={(e) => setForm({...form, requiredJoiningDate: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Interview Process</label>
              <input
                value={form.interviewProcess}
                onChange={(e) => setForm({...form, interviewProcess: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Visa Requirements</label>
              <input
                value={form.visaRequirements}
                onChange={(e) => setForm({...form, visaRequirements: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Work Authorization</label>
              <input
                value={form.workAuthorization}
                onChange={(e) => setForm({...form, workAuthorization: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Education Requirements</label>
              <input
                value={form.educationRequirements}
                onChange={(e) => setForm({...form, educationRequirements: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Certifications</label>
              <input
                value={form.certifications}
                onChange={(e) => setForm({...form, certifications: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Additional Notes</label>
              <input
                value={form.additionalNotes}
                onChange={(e) => setForm({...form, additionalNotes: e.target.value})}
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Section D: Document Upload */}
        <div className={sectionCls}>
          <h4 className="text-xs font-bold text-slate-900">Section D · Document Upload</h4>
          <div className="flex flex-wrap gap-2">
            {(
              [
                'Job Description PDF',
                'Client Requirement Document',
                'Supporting Attachment',
              ] as JobDocumentItem['category'][]
            ).map((cat) => (
              <label
                key={cat}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-blue-600" />
                Upload {cat}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.png,.jpg"
                  onChange={(e) => handleFileAdd(cat, e)}
                  className="hidden"
                />
              </label>
            ))}
          </div>
          {documents.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{doc.fileName}</div>
                      <div className="text-[10px] text-slate-500">
                        {doc.category} · {doc.sizeKb} KB
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDocuments((prev) => prev.filter((d) => d.id !== doc.id))}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section E: Sales Information */}
        <div className={sectionCls}>
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900">Section E · Sales Information</h4>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
              <Lock className="w-3 h-3" /> sales_user_id locked after creation
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Sales Executive Name (Auto-filled)</label>
              <select
                disabled={Boolean(editingJob)}
                value={form.salesUserId}
                onChange={(e) => {
                  const found = SALES_EXECUTIVES.find((x) => x.salesUserId === e.target.value);
                  if (found) {
                    setForm({
                      ...form,
                      salesUserId: found.salesUserId,
                      salesExecutiveName: found.name,
                      salesTeamLeader: found.teamLeader,
                      accountManager: found.name,
                    });
                  }
                }}
                className={`${inputCls} ${editingJob ? 'bg-slate-100 text-slate-500' : ''}`}
              >
                {SALES_EXECUTIVES.map((exec) => (
                  <option key={exec.salesUserId} value={exec.salesUserId}>
                    {exec.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Sales Employee ID (Immutable)</label>
              <input
                readOnly
                value={form.salesUserId}
                className={`${inputCls} font-mono bg-slate-100 text-slate-600`}
              />
            </div>
            <div>
              <label className={labelCls}>Sales Team Leader</label>
              <input
                value={form.salesTeamLeader}
                onChange={(e) => setForm({...form, salesTeamLeader: e.target.value})}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Job Source</label>
              <select
                value={form.jobSource}
                onChange={(e) => setForm({...form, jobSource: e.target.value})}
                className={inputCls}
              >
                <option>Direct Client Portal</option>
                <option>LinkedIn Outreach</option>
                <option>Account Expansion</option>
                <option>Client Referral</option>
                <option>MSP Vendor Portal</option>
                <option>Inbound Web</option>
                <option>Cold Outbound</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Sales Remarks</label>
              <input
                value={form.salesRemarks}
                onChange={(e) => setForm({...form, salesRemarks: e.target.value})}
                placeholder="Urgency, client preferences, submission tips..."
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!form.jobTitle.trim() || !form.clientName.trim()}
            onClick={() => handleSave('draft')}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 disabled:opacity-40"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={!form.jobTitle.trim() || !form.clientName.trim()}
            onClick={() => handleSave('submit')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-40"
          >
            Submit for Approval
          </button>
        </div>
      </div>
    </Modal>
  );
}
