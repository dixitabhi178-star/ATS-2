import React, {useState} from 'react';
import {
  Bookmark,
  Download,
  ExternalLink,
  History,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import {JOB_BOARDS} from '../../data/roles';
import {useAts} from '../../context/AtsContext';
import {RecruitmentSecurityPolicy} from '../../types/ats';
import {EmptyState, PageHeader, StatusText} from '../shared/UIPrimitives';

export function JobBoardSourcesPage() {
  const {candidates, boardCredits, setActiveSection} = useAts();

  return (
    <div className="space-y-5">
      <PageHeader
        meta="External Sourcing · Job Boards"
        title="Job Board Sources"
        subtitle="Manage connected job boards, check sourcing credits, track candidate sources, and launch external resume searches."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {JOB_BOARDS.map((b) => {
          const count = candidates.filter((c) => c.boardSource === b.key).length;
          const credits = boardCredits[b.key];
          return (
            <div key={b.key} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg text-white text-xs font-bold flex items-center justify-center ${b.dotBg}`}>
                    {b.abbr}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{b.label}</h3>
                    <StatusText label="Connected" tone="positive" />
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-500">{credits} credits</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
                <span>Candidates Sourced</span>
                <span className="font-bold text-slate-900 tabular-nums">{count}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSection(b.section)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open {b.label} Search
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SavedAndHistoryPage() {
  const {candidates, downloadHistory, searchHistory, openCandidateModal} = useAts();
  const [tab, setTab] = useState<'shortlisted' | 'downloads' | 'searches'>('shortlisted');

  const shortlisted = candidates.filter((c) => c.shortlisted);

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Workspace Archives"
        title="Saved & History"
        subtitle="Review shortlisted candidates, resume & profile download history, and past search filters."
      />
      <div className="flex gap-2">
        {[
          {id: 'shortlisted' as const, label: `Shortlisted (${shortlisted.length})`, icon: Bookmark},
          {id: 'downloads' as const, label: `Download History (${downloadHistory.length})`, icon: Download},
          {id: 'searches' as const, label: `Search History (${searchHistory.length})`, icon: History},
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border ${
                tab === t.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'shortlisted' && (
        shortlisted.length === 0 ? (
          <EmptyState title="No shortlisted candidates" description="Shortlist candidates from Search or Candidates to keep them pinned here." />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {shortlisted.map((c) => (
              <div key={c.id} className="p-4 flex items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-semibold text-slate-900">{c.name}</div>
                  <div className="text-xs text-slate-500">{c.title} · {c.location}</div>
                </div>
                <button
                  type="button"
                  onClick={() => openCandidateModal(c.id)}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Open Profile
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'downloads' && (
        downloadHistory.length === 0 ? (
          <EmptyState title="No download history" description="Resume and candidate profile downloads will be tracked automatically." />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">File</th>
                  <th className="py-3 px-4">Format</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Downloaded At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {downloadHistory.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{d.candidateName}</td>
                    <td className="py-3 px-4 text-slate-700">{d.fileName}</td>
                    <td className="py-3 px-4">{d.format}</td>
                    <td className="py-3 px-4 uppercase text-slate-500">{d.board}</td>
                    <td className="py-3 px-4 tabular-nums text-slate-500">{d.downloadedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {tab === 'searches' && (
        searchHistory.length === 0 ? (
          <EmptyState title="No search history" description="Your resume and candidate searches will appear here automatically." />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
            {searchHistory.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{s.query}</div>
                  <div className="text-slate-500 uppercase">{s.board} · {s.location || 'Any location'}</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="font-semibold text-slate-800">{s.resultsCount} results</div>
                  <div className="text-slate-400">{s.runAt}</div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

export function RecManagerSecurityPage() {
  const {recruitmentSecurityPolicy, updateRecruitmentSecurityPolicy, activeSessions, auditLogs} = useAts();

  const toggles: {key: keyof RecruitmentSecurityPolicy; label: string; desc: string}[] = [
    {key: 'rbacEnabled', label: 'Role-Based Access Control (RBAC)', desc: 'Restrict modules according to Recruitment Manager, Team Lead, and Recruiter roles.'},
    {key: 'designationPermissions', label: 'Designation-Based Permissions', desc: 'Enforce permissions aligned to the 7-tier recruitment designation hierarchy.'},
    {key: 'departmentIsolation', label: 'Department-Based Permissions', desc: 'Isolate recruitment records from unauthorized external departments.'},
    {key: 'teamRestrictions', label: 'Team-Based Access Restrictions', desc: 'Team Leads access only their assigned team members and candidates.'},
    {key: 'candidateDataProtection', label: 'Candidate Data Protection', desc: 'Protect candidate contact details and confidential documents.'},
    {key: 'clientPocProtection', label: 'Client & POC Data Protection', desc: 'Restrict bulk client/POC access and edits to authorized owners.'},
    {key: 'resumeDownloadRestriction', label: 'Resume Download Restrictions', desc: 'Log and control all resume download activity.'},
    {key: 'mfaRequired', label: 'Require MFA Authentication', desc: 'Enforce multi-factor login verification for department accounts.'},
    {key: 'ipRestrictionEnabled', label: 'IP Restriction Controls', desc: 'Restrict login access to approved corporate IP ranges.'},
    {key: 'autoRevokeOnExit', label: 'Automatic Access Revocation', desc: 'Immediately revoke credentials upon employee deactivation or exit.'},
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Recruitment Governance"
        title="Security & Access Control"
        subtitle="Manage RBAC, data protection, MFA, IP restrictions, active sessions, and immutable audit logs."
      />

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ShieldCheck className="w-4 h-4 text-indigo-600" /> Access &amp; Data Protection Policies
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {toggles.map((t) => (
            <label key={t.key} className="flex items-start justify-between gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50/60">
              <div>
                <div className="text-xs font-semibold text-slate-900">{t.label}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{t.desc}</div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(recruitmentSecurityPolicy[t.key])}
                onChange={(e) => updateRecruitmentSecurityPolicy({[t.key]: e.target.checked})}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
            </label>
          ))}
        </div>
        {recruitmentSecurityPolicy.ipRestrictionEnabled && (
          <div className="pt-2 max-w-md">
            <label className="block text-xs font-medium text-slate-700 mb-1">Allowed Corporate IPs</label>
            <input
              value={recruitmentSecurityPolicy.allowedIps}
              onChange={(e) => updateRecruitmentSecurityPolicy({allowedIps: e.target.value})}
              placeholder="e.g. 203.0.113.0/24, 198.51.100.12"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" /> Active Sessions ({activeSessions.filter((s) => s.active).length})
          </h3>
          {activeSessions.filter((s) => s.active).length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No other active sessions recorded.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {activeSessions.filter((s) => s.active).map((s) => (
                <div key={s.id} className="py-2 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{s.userName} ({s.role})</div>
                    <div className="text-slate-500">{s.device} · {s.ipAddress}</div>
                  </div>
                  <StatusText label="Active" tone="positive" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Recent Audit Logs ({auditLogs.length})</h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No audit events recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs max-h-64 overflow-y-auto">
              {auditLogs.slice(0, 12).map((a) => (
                <div key={a.id} className="py-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="font-medium text-slate-900">{a.recordLabel}</div>
                    <div className="text-slate-500">{a.module} · {a.action} · {a.actor}</div>
                  </div>
                  <span className="text-slate-400 tabular-nums shrink-0">{a.timestamp}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
