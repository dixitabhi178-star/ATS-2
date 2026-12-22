import React from 'react';
import {AlertTriangle, Coins, Lock, Search} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {
  canModifyDiceCredits,
  formatDisplayDate,
  getAvailableCredits,
  getEffectiveCreditStatus,
} from '../../utils/diceCredits';

export function RecruiterDiceCreditCard() {
  const {
    getCurrentRecruiterCreditAccount,
    diceCreditSettings,
    setActiveSection,
  } = useAts();

  const alloc = getCurrentRecruiterCreditAccount();

  if (!alloc) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Dice Credit Balance</h2>
            <p className="text-xs text-slate-500">
              No individual Dice credit allocation assigned to your account yet. Contact Admin.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const remaining = getAvailableCredits(alloc);
  const status = getEffectiveCreditStatus(alloc, diceCreditSettings.lowCreditThresholdPercent);
  const usedPct =
    alloc.allocatedCredits > 0
      ? Math.min(100, Math.round((alloc.usedCredits / alloc.allocatedCredits) * 100))
      : 0;

  const bannerMessage =
    status === 'Expired'
      ? 'Your Dice credits have expired.'
      : status === 'Suspended'
      ? 'Your Dice credits are suspended by Admin.'
      : status === 'Low Balance'
      ? 'Your Dice credits are running low.'
      : status === 'Exhausted'
      ? 'No Dice credits remaining. Request a top-up from Admin.'
      : null;

  const statusToneClass =
    status === 'Active'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'Low Balance'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-rose-50 text-rose-700 border-rose-200';

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-slate-900">Dice Credit Balance</h2>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusToneClass}`}>
                {status}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {alloc.recruiterName} ({alloc.employeeId}) · {alloc.allocationType} allocation
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveSection('dice-search')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 self-start sm:self-auto"
        >
          <Search className="w-3.5 h-3.5" /> Search by Dice
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Monthly Allocated</div>
          <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {alloc.allocatedCredits.toLocaleString()}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Used Credits</div>
          <div className="text-xl font-bold text-blue-700 font-mono tabular-nums mt-1">
            {alloc.usedCredits.toLocaleString()}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Available Credits</div>
          <div
            className={`text-xl font-bold font-mono tabular-nums mt-1 ${
              remaining <= 0 ? 'text-rose-700' : status === 'Low Balance' ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {remaining.toLocaleString()}
          </div>
        </div>
        <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5">
          <div className="text-[11px] font-medium text-slate-500">Expiry Date</div>
          <div className="text-sm font-bold text-slate-900 mt-1.5">
            {formatDisplayDate(alloc.validUntil)}
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>
            Billing rules: Search {diceCreditSettings.searchCost} cr · View {diceCreditSettings.profileViewCost} cr · Download {diceCreditSettings.resumeDownloadCost} cr
          </span>
          <span className="font-mono font-semibold text-slate-700 tabular-nums">
            {usedPct}% used
          </span>
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              status === 'Expired' || status === 'Suspended' || usedPct >= 90
                ? 'bg-rose-500'
                : status === 'Low Balance' || usedPct >= 65
                ? 'bg-amber-500'
                : 'bg-blue-600'
            }`}
            style={{width: `${usedPct}%`}}
          />
        </div>
      </div>

      {bannerMessage && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{bannerMessage}</span>
        </div>
      )}
    </section>
  );
}

export function TeamDiceCreditOverviewCard({title = 'Team Dice Credit Usage'}: {title?: string}) {
  const {currentUser, diceCreditAllocations, diceCreditSettings} = useAts();
  const canModify = canModifyDiceCredits(currentUser, diceCreditSettings);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Coins className="w-4 h-4 text-indigo-600" />
            {title}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {canModify
              ? 'Authorized access granted by Admin.'
              : 'Read-only visibility for authorized team leadership. Only Admin can modify credit allocations.'}
          </p>
        </div>
        {!canModify && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold self-start">
            <Lock className="w-3 h-3" /> Read-Only
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[600px]">
          <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold text-slate-600 uppercase">
            <tr>
              <th className="py-2.5 px-3">Recruiter</th>
              <th className="py-2.5 px-3">Team Lead</th>
              <th className="py-2.5 px-3 text-right">Monthly Credits</th>
              <th className="py-2.5 px-3 text-right">Used</th>
              <th className="py-2.5 px-3 text-right">Remaining</th>
              <th className="py-2.5 px-3">Expiry</th>
              <th className="py-2.5 px-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {diceCreditAllocations.map((a) => {
              const eff = getEffectiveCreditStatus(a, diceCreditSettings.lowCreditThresholdPercent);
              const badgeCls =
                eff === 'Active'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : eff === 'Low Balance'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200';
              return (
                <tr key={a.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{a.recruiterName}</div>
                    <div className="text-[11px] font-mono text-slate-500">{a.employeeId}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600">{a.teamLead}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                    {a.allocatedCredits.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                    {a.usedCredits.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700 tabular-nums">
                    {getAvailableCredits(a).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {formatDisplayDate(a.validUntil)}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border whitespace-nowrap ${badgeCls}`}>
                      {eff}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
