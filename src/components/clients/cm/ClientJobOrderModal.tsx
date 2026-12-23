import React, {useEffect, useMemo, useState} from 'react';
import {ClientAccount, JobRequirement} from '../../../types/ats';
import {useAts} from '../../../context/AtsContext';
import {Modal} from '../../shared/UIPrimitives';
import {
  clientMatchesContact,
  CM_TOKENS,
  generateNextCode,
  getClientPermissions,
  RECRUITERS_LIST,
  RECRUITMENT_MANAGERS,
  RECRUITMENT_TEAM_LEADS,
  SALES_MANAGERS,
  todayIso,
} from './cmTheme';

interface ClientJobOrderModalProps {
  open: boolean;
  onClose: () => void;
  client: ClientAccount | null;
  clients: ClientAccount[];
}

export function ClientJobOrderModal({
  open,
  onClose,
  client,
  clients,
}: ClientJobOrderModalProps) {
  const {
    contacts,
    requirements,
    addRequirement,
    updateClient,
    currentUser,
    notify,
  } = useAts();
  const perms = getClientPermissions(currentUser);

  const buildInitial = (target: ClientAccount | null) => ({
    clientId: target?.id || clients[0]?.id || '',
    jobCode: generateNextCode('JOB', requirements.length),
    pocId: '',
    jobTitle: '',
    description: '',
    department: target?.industry || 'IT & Software',
    skills: target?.preferredSkills || '',
    experience: '5+ years',
    openings: '1',
    employmentType: 'Contract (C2C)' as JobRequirement['employmentType'],
    workLocation: [target?.city, target?.state].filter(Boolean).join(', ') || 'Remote',
    workMode: 'Hybrid' as 'Remote' | 'Hybrid' | 'Onsite',
    workAuthorization: 'USC / GC / H1B / OPT',
    salaryRange: target?.averageSalaryRange || '',
    billRate: target?.contractRate || '$85/hr',
    payRate: '$65/hr',
    contractDuration: '6 Months',
    startDate: todayIso(),
    endDate: '',
    deadline: '',
    priority: 'High' as 'High' | 'Medium' | 'Normal',
    status: 'Open' as JobRequirement['status'],
    salesManager: (target?.assignedSalesManager || SALES_MANAGERS[0]) as string,
    recruitmentManager: (target?.assignedRecruitmentManager || RECRUITMENT_MANAGERS[0]) as string,
    teamLead: RECRUITMENT_TEAM_LEADS[0] as string,
    recruiter: RECRUITERS_LIST[0] as string,
  });

  const [form, setForm] = useState(() => buildInitial(client));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setForm(buildInitial(client));
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, client?.id]);

  const targetClient = clients.find((c) => c.id === form.clientId) || client || null;

  const clientPocs = useMemo(() => {
    if (!targetClient) return [];
    return contacts.filter((ct) => !ct.isCompanyRecord && !ct.archived && clientMatchesContact(targetClient, ct));
  }, [contacts, targetClient]);

  const handleSave = (assignRecruiter: boolean) => {
    if (!targetClient) {
      setError('Please select a Client Account.');
      return;
    }
    if (!form.jobTitle.trim()) {
      setError('Job Title is required.');
      return;
    }
    setError('');

    const selectedPoc = clientPocs.find((p) => p.id === form.pocId);
    const skillList = form.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newReq: JobRequirement = {
      id: `req-${Date.now()}`,
      code: form.jobCode,
      title: form.jobTitle.trim(),
      client: targetClient.companyName,
      department: form.department.trim() || 'Engineering',
      location: form.workLocation.trim() || 'Remote',
      workMode: form.workMode,
      employmentType: form.employmentType,
      billRate: form.billRate.trim() || '$85/hr',
      payRate: form.payRate.trim() || '$65/hr',
      salaryBudget: form.salaryRange.trim(),
      experience: form.experience.trim() || '5+ years',
      openings: Math.max(1, Number(form.openings) || 1),
      priority: form.priority,
      status: form.status,
      visaAllowed: form.workAuthorization.split('/').map((v) => v.trim()).filter(Boolean),
      primarySkills: skillList.slice(0, 5),
      secondarySkills: skillList.slice(5),
      description: form.description.trim() || `Role for ${targetClient.companyName}.`,
      assignedRecruiter: assignRecruiter ? form.recruiter : 'Unassigned',
      assignedTeamLead: assignRecruiter ? form.teamLead : undefined,
      assignedRecruiters: assignRecruiter ? [form.recruiter] : [],
      pocId: selectedPoc?.id,
      pocName: selectedPoc?.name || targetClient.primaryContact,
      accountManager: targetClient.assignedSalesExecutive || targetClient.owner || currentUser?.name || 'Sales Executive',
      postedAt: todayIso(),
      jobStartDate: form.startDate,
      expectedClosureDate: form.deadline || form.endDate,
      slaHours: form.priority === 'High' ? 24 : 48,
      submissionsCount: 0,
      syncedToRecruitment: assignRecruiter || form.status === 'Open',
      notes: [
        `Client ID: ${targetClient.clientCode || targetClient.id}`,
        `Duration: ${form.contractDuration}`,
        form.endDate ? `End Date: ${form.endDate}` : '',
        `Sales Manager: ${form.salesManager}`,
        `Recruitment Manager: ${form.recruitmentManager}`,
      ]
        .filter(Boolean)
        .join(' | '),
      activityHistory: [
        {
          id: `ja-${Date.now()}`,
          text: assignRecruiter
            ? `Job created & assigned to ${form.recruiter} (TL: ${form.teamLead})`
            : `Job created under ${targetClient.companyName}`,
          by: currentUser?.name || 'Admin',
          at: todayIso(),
        },
      ],
    };

    addRequirement(newReq);
    updateClient(targetClient.id, {
      activeReqs: (targetClient.activeReqs || 0) + (form.status === 'Open' ? 1 : 0),
      activityHistory: [
        {
          id: `ca-${Date.now()}`,
          text: `Job Order ${form.jobCode} (${form.jobTitle.trim()}) created`,
          by: currentUser?.name || 'Admin',
          at: todayIso(),
        },
        ...(targetClient.activityHistory || []),
      ],
    });
    notify(
      assignRecruiter
        ? `Job ${form.jobCode} saved & assigned to ${form.recruiter}`
        : `Job ${form.jobCode} saved under ${targetClient.companyName}`,
      'success'
    );
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Client Job Order" maxWidth="max-w-3xl">
      <div className="space-y-4 text-xs">
        {error && (
          <div className="px-3 py-2 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={CM_TOKENS.label}>Job ID</label>
            <input value={form.jobCode} readOnly className={`${CM_TOKENS.input} font-mono bg-[#F4F0E7]`} />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Client Name</label>
            <select
              value={form.clientId}
              onChange={(e) => setForm((p) => ({...p, clientId: e.target.value, pocId: ''}))}
              disabled={Boolean(client)}
              className={CM_TOKENS.select}
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.clientCode || 'CL'} · {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Client Contact / POC</label>
            <select
              value={form.pocId}
              onChange={(e) => setForm((p) => ({...p, pocId: e.target.value}))}
              className={CM_TOKENS.select}
            >
              <option value="">
                {targetClient?.primaryContact ? `Default: ${targetClient.primaryContact}` : 'Select Client POC'}
              </option>
              {clientPocs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.contactRole || p.roleType})
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Job Title *</label>
            <input
              value={form.jobTitle}
              onChange={(e) => setForm((p) => ({...p, jobTitle: e.target.value}))}
              placeholder="Senior Java Developer"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Job Category</label>
            <input
              value={form.department}
              onChange={(e) => setForm((p) => ({...p, department: e.target.value}))}
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-3">
            <label className={CM_TOKENS.label}>Job Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({...p, description: e.target.value}))}
              placeholder="Core responsibilities, technical scope, and expectations..."
              className={CM_TOKENS.input}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={CM_TOKENS.label}>Required Skills (comma-separated)</label>
            <input
              value={form.skills}
              onChange={(e) => setForm((p) => ({...p, skills: e.target.value}))}
              placeholder="Java, Spring Boot, Microservices, AWS, SQL"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Experience Required</label>
            <input
              value={form.experience}
              onChange={(e) => setForm((p) => ({...p, experience: e.target.value}))}
              placeholder="5–8 years"
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Open Positions</label>
            <input
              type="number"
              min={1}
              value={form.openings}
              onChange={(e) => setForm((p) => ({...p, openings: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Employment Type</label>
            <select
              value={form.employmentType}
              onChange={(e) => setForm((p) => ({...p, employmentType: e.target.value as JobRequirement['employmentType']}))}
              className={CM_TOKENS.select}
            >
              <option value="Contract (C2C)">Contract (C2C)</option>
              <option value="Contract (W2)">Contract (W2)</option>
              <option value="Full-Time">Full-Time</option>
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Work Mode</label>
            <select
              value={form.workMode}
              onChange={(e) => setForm((p) => ({...p, workMode: e.target.value as 'Remote' | 'Hybrid' | 'Onsite'}))}
              className={CM_TOKENS.select}
            >
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">On-site</option>
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Work Location</label>
            <input
              value={form.workLocation}
              onChange={(e) => setForm((p) => ({...p, workLocation: e.target.value}))}
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Work Authorization</label>
            <input
              value={form.workAuthorization}
              onChange={(e) => setForm((p) => ({...p, workAuthorization: e.target.value}))}
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Salary Range</label>
            <input
              value={form.salaryRange}
              onChange={(e) => setForm((p) => ({...p, salaryRange: e.target.value}))}
              placeholder="$110k – $140k"
              className={CM_TOKENS.input}
            />
          </div>
          {perms.canSeeBillRate && (
            <div>
              <label className={CM_TOKENS.label}>Bill Rate</label>
              <input
                value={form.billRate}
                onChange={(e) => setForm((p) => ({...p, billRate: e.target.value}))}
                className={`${CM_TOKENS.input} font-mono`}
              />
            </div>
          )}
          <div>
            <label className={CM_TOKENS.label}>Pay Rate</label>
            <input
              value={form.payRate}
              onChange={(e) => setForm((p) => ({...p, payRate: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Contract Duration</label>
            <input
              value={form.contractDuration}
              onChange={(e) => setForm((p) => ({...p, contractDuration: e.target.value}))}
              className={CM_TOKENS.input}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Job Start Date</label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm((p) => ({...p, startDate: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Job End Date</label>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm((p) => ({...p, endDate: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Submission Deadline</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm((p) => ({...p, deadline: e.target.value}))}
              className={`${CM_TOKENS.input} font-mono`}
            />
          </div>
          <div>
            <label className={CM_TOKENS.label}>Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm((p) => ({...p, priority: e.target.value as 'High' | 'Medium' | 'Normal'}))}
              className={CM_TOKENS.select}
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Normal">Low</option>
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Job Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({...p, status: e.target.value as JobRequirement['status']}))}
              className={CM_TOKENS.select}
            >
              <option value="Open">Open</option>
              <option value="On Hold">On Hold</option>
              <option value="Closed">Closed</option>
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Assigned Sales Manager</label>
            <select
              value={form.salesManager}
              onChange={(e) => setForm((p) => ({...p, salesManager: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {SALES_MANAGERS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Assigned Recruitment Manager</label>
            <select
              value={form.recruitmentManager}
              onChange={(e) => setForm((p) => ({...p, recruitmentManager: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {RECRUITMENT_MANAGERS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Assigned Team Lead</label>
            <select
              value={form.teamLead}
              onChange={(e) => setForm((p) => ({...p, teamLead: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {RECRUITMENT_TEAM_LEADS.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={CM_TOKENS.label}>Assigned Recruiter</label>
            <select
              value={form.recruiter}
              onChange={(e) => setForm((p) => ({...p, recruiter: e.target.value}))}
              className={CM_TOKENS.select}
            >
              {RECRUITERS_LIST.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#E6E0D4]">
          <button type="button" onClick={onClose} className={CM_TOKENS.btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={() => handleSave(true)} className={CM_TOKENS.btnGold}>
            Save &amp; Assign Recruiter
          </button>
          <button type="button" onClick={() => handleSave(false)} className={CM_TOKENS.btnPrimary}>
            Save Job
          </button>
        </div>
      </div>
    </Modal>
  );
}
