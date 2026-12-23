import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  Bell,
  Calendar as CalendarIcon,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Database,
  Download,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Shield,
  Smartphone,
  XCircle,
} from 'lucide-react';
import {
  InterviewNotificationLog,
  InterviewRecordExt,
  InterviewReminderRule,
} from '../../../types/interviewManagement';
import {
  INTERVIEW_API_ENDPOINTS,
  INTERVIEW_DB_TABLES,
  INTERVIEW_NOTIFICATION_MATRIX,
  INTERVIEW_RBAC_MATRIX,
  INTERVIEW_TECH_STACK,
  INTERVIEWS_CORE_FIELDS,
} from '../../../data/interviewManagementDefaults';
import {exportCsv} from '../../shared/UIPrimitives';
import {InterviewBadge} from './InterviewModals';

/* =====================================================================
 * STEP 9: INTERVIEW CALENDAR (Daily / Weekly / Monthly + Availability)
 * ===================================================================== */
export function InterviewCalendarTab({
  interviews,
  onScheduleNew,
  onReschedule,
  onCancel,
  onSendInvite,
  onView,
}: {
  interviews: InterviewRecordExt[];
  onScheduleNew: () => void;
  onReschedule: (i: InterviewRecordExt) => void;
  onCancel: (i: InterviewRecordExt) => void;
  onSendInvite: (i: InterviewRecordExt) => void;
  onView: (i: InterviewRecordExt) => void;
}) {
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [anchorDate, setAnchorDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [interviewerFilter, setInterviewerFilter] = useState('All');

  const interviewers = useMemo(
    () => Array.from(new Set(interviews.map((i) => i.interviewerName).filter(Boolean))).sort(),
    [interviews]
  );

  const visibleInterviews = useMemo(
    () =>
      interviews.filter((i) =>
        interviewerFilter === 'All' ? true : i.interviewerName === interviewerFilter
      ),
    [interviews, interviewerFilter]
  );

  const shiftAnchor = (days: number) => {
    const d = new Date(`${anchorDate}T00:00:00`);
    d.setDate(d.getDate() + days);
    setAnchorDate(d.toISOString().slice(0, 10));
  };

  const weekDays = useMemo(() => {
    const base = new Date(`${anchorDate}T00:00:00`);
    const day = base.getDay();
    const diff = base.getDate() - day + (day === 0 ? -6 : 1);
    const start = new Date(base);
    start.setDate(diff);
    return Array.from({length: 7}).map((_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return d.toISOString().slice(0, 10);
    });
  }, [anchorDate]);

  const monthCells = useMemo(() => {
    const base = new Date(`${anchorDate}T00:00:00`);
    const first = new Date(base.getFullYear(), base.getMonth(), 1);
    const startOffset = (first.getDay() + 6) % 7; // Mon = 0
    const daysInMonth = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const cells: (string | null)[] = Array.from({length: startOffset}).map(() => null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(
        `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      );
    }
    return cells;
  }, [anchorDate]);

  const conflictKeys = useMemo(() => {
    const counts = new Map<string, number>();
    interviews.forEach((i) => {
      if (i.status === 'Cancelled' || !i.interviewDate || !i.interviewTime) return;
      const key = `${i.interviewDate}|${i.interviewTime}|${i.interviewerName.toLowerCase()}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return counts;
  }, [interviews]);

  const dailyList = visibleInterviews
    .filter((i) => i.interviewDate === anchorDate)
    .sort((a, b) => a.interviewTime.localeCompare(b.interviewTime));

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
            {(['daily', 'weekly', 'monthly'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 text-xs font-semibold capitalize ${
                  viewMode === m ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftAnchor(viewMode === 'daily' ? -1 : viewMode === 'weekly' ? -7 : -30)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg tabular-nums"
            />
            <button
              type="button"
              onClick={() => shiftAnchor(viewMode === 'daily' ? 1 : viewMode === 'weekly' ? 7 : 30)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <select
            value={interviewerFilter}
            onChange={(e) => setInterviewerFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
          >
            <option value="All">All Interviewers</option>
            {interviewers.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={onScheduleNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-3.5 h-3.5" /> Schedule Interview
        </button>
      </div>

      {viewMode === 'daily' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <CalendarIcon className="w-3.5 h-3.5 text-blue-600" /> Schedule for {anchorDate}
            </span>
            <span className="text-[11px] text-slate-500 tabular-nums">{dailyList.length} interview(s)</span>
          </div>
          {dailyList.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No interviews booked for this date.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dailyList.map((i) => {
                const isConflict =
                  (conflictKeys.get(`${i.interviewDate}|${i.interviewTime}|${i.interviewerName.toLowerCase()}`) || 0) > 1;
                return (
                  <div key={i.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700 tabular-nums">
                        {i.interviewTime}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button type="button" onClick={() => onView(i)} className="text-xs font-bold text-slate-900 hover:text-blue-700">
                            {i.interviewCode} · {i.candidateName}
                          </button>
                          <InterviewBadge label={i.status} />
                          {isConflict && (
                            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                              Conflict
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {i.roundName} · {i.jobTitle} ({i.clientName}) · Interviewer: {i.interviewerName} ({i.durationMinutes}m)
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => onSendInvite(i)} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200">
                        <Send className="w-3 h-3" /> Send Invite
                      </button>
                      <button type="button" onClick={() => onReschedule(i)} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50">
                        <RefreshCw className="w-3 h-3" /> Reschedule
                      </button>
                      {i.status !== 'Cancelled' && (
                        <button type="button" onClick={() => onCancel(i)} className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-rose-50 border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-100">
                          <XCircle className="w-3 h-3" /> Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
          {weekDays.map((day) => {
            const items = visibleInterviews
              .filter((i) => i.interviewDate === day)
              .sort((a, b) => a.interviewTime.localeCompare(b.interviewTime));
            const label = new Date(`${day}T00:00:00`).toLocaleDateString('en-US', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
            });
            const isToday = day === new Date().toISOString().slice(0, 10);
            return (
              <div
                key={day}
                className={`bg-white border rounded-xl p-3 min-h-[160px] flex flex-col gap-2 ${
                  isToday ? 'border-blue-400 ring-1 ring-blue-100' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className={`text-[11px] font-bold ${isToday ? 'text-blue-700' : 'text-slate-700'}`}>
                    {label}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">{items.length}</span>
                </div>
                {items.length === 0 ? (
                  <span className="text-[11px] text-slate-300 mt-2">Free</span>
                ) : (
                  items.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => onView(i)}
                      className="text-left p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-blue-300 transition-colors"
                    >
                      <div className="text-[11px] font-bold text-slate-800 truncate">{i.candidateName}</div>
                      <div className="text-[10px] text-slate-500 flex items-center gap-1 tabular-nums">
                        <Clock className="w-2.5 h-2.5" /> {i.interviewTime} · R{i.roundNumber}
                      </div>
                      <div className="mt-1">
                        <InterviewBadge label={i.status} />
                      </div>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'monthly' && (
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="grid grid-cols-7 gap-2 mb-2 text-[11px] font-bold text-slate-500 text-center">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {monthCells.map((cell, idx) => {
              if (!cell) return <div key={`empty-${idx}`} className="h-20 bg-slate-50/50 rounded-lg" />;
              const items = visibleInterviews.filter((i) => i.interviewDate === cell);
              const isToday = cell === new Date().toISOString().slice(0, 10);
              return (
                <div
                  key={cell}
                  className={`h-24 border rounded-lg p-1.5 flex flex-col gap-1 overflow-hidden ${
                    isToday ? 'border-blue-400 bg-blue-50/30' : 'border-slate-200 bg-white'
                  }`}
                >
                  <span className={`text-[11px] font-semibold tabular-nums ${isToday ? 'text-blue-700' : 'text-slate-600'}`}>
                    {Number(cell.slice(8))}
                  </span>
                  <div className="space-y-0.5 overflow-y-auto">
                    {items.map((i) => (
                      <button
                        key={i.id}
                        type="button"
                        onClick={() => onView(i)}
                        className="w-full text-left px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-medium truncate hover:bg-blue-100"
                      >
                        {i.interviewTime} {i.candidateName}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
 * STEP 13: INTERVIEW MANAGEMENT REPORTS + ROUND CONVERSION TABLE
 * ===================================================================== */
export function InterviewReportsTab({interviews}: {interviews: InterviewRecordExt[]}) {
  const byRound = useMemo(() => {
    const map = new Map<number, {round: string; conducted: number; selected: number; rejected: number; nextRound: number}>();
    interviews.forEach((i) => {
      const existing = map.get(i.roundNumber) || {
        round: i.roundName,
        conducted: 0,
        selected: 0,
        rejected: 0,
        nextRound: 0,
      };
      existing.conducted += 1;
      if (i.status === 'Selected') existing.selected += 1;
      if (i.status === 'Rejected') existing.rejected += 1;
      if (i.awaitingScheduling || (i.feedback?.decision === 'Selected' && i.roundNumber < 5)) {
        existing.nextRound += 1;
      }
      map.set(i.roundNumber, existing);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  }, [interviews]);

  const byRecruiter = useMemo(() => {
    const map = new Map<string, {recruiter: string; total: number; selected: number; rejected: number; pending: number; cancelled: number}>();
    interviews.forEach((i) => {
      const e = map.get(i.recruiter) || {recruiter: i.recruiter, total: 0, selected: 0, rejected: 0, pending: 0, cancelled: 0};
      e.total += 1;
      if (i.status === 'Selected') e.selected += 1;
      if (i.status === 'Rejected') e.rejected += 1;
      if (i.status === 'Feedback Pending' || i.status === 'Scheduled') e.pending += 1;
      if (i.status === 'Cancelled' || i.status === 'No Show') e.cancelled += 1;
      map.set(i.recruiter, e);
    });
    return Array.from(map.values());
  }, [interviews]);

  const byClient = useMemo(() => {
    const map = new Map<string, {client: string; total: number; selected: number; rejected: number; cancelled: number}>();
    interviews.forEach((i) => {
      const e = map.get(i.clientName) || {client: i.clientName, total: 0, selected: 0, rejected: 0, cancelled: 0};
      e.total += 1;
      if (i.status === 'Selected') e.selected += 1;
      if (i.status === 'Rejected') e.rejected += 1;
      if (i.status === 'Cancelled') e.cancelled += 1;
      map.set(i.clientName, e);
    });
    return Array.from(map.values());
  }, [interviews]);

  const summaryReports = [
    {title: 'Daily Interview Report', value: interviews.filter((i) => i.interviewDate === new Date().toISOString().slice(0, 10)).length, note: 'Scheduled today'},
    {title: 'Selection Rate Report', value: `${interviews.length ? Math.round((interviews.filter((i) => i.status === 'Selected').length / interviews.length) * 100) : 0}%`, note: 'Selected vs total'},
    {title: 'Rejection Report', value: interviews.filter((i) => i.status === 'Rejected').length, note: 'Closed after interview'},
    {title: 'Cancelled Interviews', value: interviews.filter((i) => i.status === 'Cancelled').length, note: 'Audit retained'},
    {title: 'No-Show Report', value: interviews.filter((i) => i.status === 'No Show').length, note: 'Missed attendance'},
    {title: 'Pending Feedback Report', value: interviews.filter((i) => i.status === 'Feedback Pending').length, note: 'Awaiting scorecard'},
  ];

  const handleExportAll = () => {
    exportCsv(
      'interview-management-report.csv',
      interviews.map((i) => ({
        InterviewID: i.interviewCode,
        CandidateID: i.candidateId,
        CandidateName: i.candidateName,
        JobID: i.jobId,
        JobTitle: i.jobTitle,
        Client: i.clientName,
        Recruiter: i.recruiter,
        Round: i.roundName,
        Type: i.interviewType,
        Date: i.interviewDate,
        Time: i.interviewTime,
        Interviewer: i.interviewerName,
        Status: i.status,
        FeedbackDecision: i.feedback?.decision || '',
        OverallRating: i.feedback?.overallRating ?? '',
      }))
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Interview Reports &amp; Conversion Analytics</h2>
          <p className="text-xs text-slate-500">Nine operational reports covering daily, round, recruiter, client, selection, rejection, cancellation, no-show, and pending feedback.</p>
        </div>
        <button
          type="button"
          onClick={handleExportAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV Report
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {summaryReports.map((r) => (
          <div key={r.title} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-semibold text-slate-500">{r.title}</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{r.value}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{r.note}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
          Round-Wise Interview Conversion Table
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Interview Round</th>
                <th className="py-2.5 px-4 text-right">Conducted</th>
                <th className="py-2.5 px-4 text-right">Selected</th>
                <th className="py-2.5 px-4 text-right">Rejected</th>
                <th className="py-2.5 px-4 text-right">Moved Next Round</th>
                <th className="py-2.5 px-4 text-right">Conversion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {byRound.map((r) => {
                const rate = r.conducted ? Math.round(((r.selected + r.nextRound) / r.conducted) * 100) : 0;
                return (
                  <tr key={r.round}>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">{r.round}</td>
                    <td className="py-2.5 px-4 text-right">{r.conducted}</td>
                    <td className="py-2.5 px-4 text-right text-emerald-700 font-semibold">{r.selected}</td>
                    <td className="py-2.5 px-4 text-right text-rose-700">{r.rejected}</td>
                    <td className="py-2.5 px-4 text-right text-blue-700">{r.nextRound}</td>
                    <td className="py-2.5 px-4 text-right font-semibold">{rate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
            Recruiter-Wise Interview Report
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Recruiter</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Selected</th>
                  <th className="py-2.5 px-3 text-right">Rejected</th>
                  <th className="py-2.5 px-3 text-right">Pending</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {byRecruiter.map((r) => (
                  <tr key={r.recruiter}>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">{r.recruiter}</td>
                    <td className="py-2.5 px-3 text-right">{r.total}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">{r.selected}</td>
                    <td className="py-2.5 px-3 text-right text-rose-700">{r.rejected}</td>
                    <td className="py-2.5 px-3 text-right text-amber-700">{r.pending}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
            Client-Wise Interview Report
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Client</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Selected</th>
                  <th className="py-2.5 px-3 text-right">Rejected</th>
                  <th className="py-2.5 px-3 text-right">Cancelled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {byClient.map((c) => (
                  <tr key={c.client}>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">{c.client}</td>
                    <td className="py-2.5 px-3 text-right">{c.total}</td>
                    <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">{c.selected}</td>
                    <td className="py-2.5 px-3 text-right text-rose-700">{c.rejected}</td>
                    <td className="py-2.5 px-3 text-right text-slate-500">{c.cancelled}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEPS 10 & 14: REMINDER SYSTEM & NOTIFICATION INTEGRATION
 * ===================================================================== */
export function InterviewRemindersTab({
  reminders,
  notifications,
  onToggleReminder,
  onMarkAllRead,
}: {
  reminders: InterviewReminderRule[];
  notifications: InterviewNotificationLog[];
  onToggleReminder: (id: string, field: 'enabled' | 'email' | 'sms' | 'whatsapp' | 'inApp') => void;
  onMarkAllRead: () => void;
}) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100">
          <h3 className="text-xs font-bold text-slate-800">Automated Interview Reminder Schedule</h3>
          <p className="text-[11px] text-slate-500">Configure 24-hour, 1-hour, and 15-minute reminders dispatched across Email, SMS, WhatsApp, and In-App notifications.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Reminder Trigger</th>
                <th className="py-2.5 px-4 text-center">Active</th>
                <th className="py-2.5 px-4 text-center"><span className="inline-flex items-center gap-1"><Mail className="w-3 h-3" /> Email</span></th>
                <th className="py-2.5 px-4 text-center"><span className="inline-flex items-center gap-1"><Smartphone className="w-3 h-3" /> SMS</span></th>
                <th className="py-2.5 px-4 text-center"><span className="inline-flex items-center gap-1"><MessageSquare className="w-3 h-3" /> WhatsApp</span></th>
                <th className="py-2.5 px-4 text-center"><span className="inline-flex items-center gap-1"><Bell className="w-3 h-3" /> In-App</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reminders.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4 font-semibold text-slate-800">{r.label}</td>
                  {(['enabled', 'email', 'sms', 'whatsapp', 'inApp'] as const).map((field) => (
                    <td key={field} className="py-3 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={r[field]}
                        onChange={() => onToggleReminder(r.id, field)}
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
            10-Event Notification Routing Matrix
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 px-4">Event</th>
                <th className="py-2 px-4">Recipients</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {INTERVIEW_NOTIFICATION_MATRIX.map((row) => (
                <tr key={row.event}>
                  <td className="py-2 px-4 font-semibold text-slate-800">{row.event}</td>
                  <td className="py-2 px-4 text-slate-600">{row.recipient}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Live Notification Feed ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-800"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
            {notifications.map((n) => (
              <div key={n.id} className={`p-3.5 text-xs ${n.read ? 'bg-white' : 'bg-blue-50/40'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-800">{n.event} · {n.interviewCode}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">{n.timestamp}</span>
                </div>
                <p className="text-slate-600 mt-0.5">{n.message}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">To: {n.recipient}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * STEPS 15–20: DATABASE SCHEMA, API ENDPOINTS, RBAC & WORKFLOW
 * ===================================================================== */
export function InterviewSchemaApiTab() {
  const workflowSteps = [
    'Candidate Submitted',
    'Interview Scheduled',
    'Interview Conducted',
    'Feedback Submitted',
    'Decision Recorded',
    'Auto Next Round / Close',
    'Final Round Selected',
    'Move to Offer & Placement',
  ];

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-xs font-bold text-slate-800">End-to-End Interview Automation Workflow</h3>
        <div className="flex flex-wrap items-center gap-2">
          {workflowSteps.map((step, idx) => (
            <React.Fragment key={step}>
              <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800">
                <span className="text-blue-600 mr-1.5 tabular-nums">{idx + 1}.</span>
                {step}
              </div>
              {idx < workflowSteps.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-blue-600" /> Reference Database Schema (12 Tables)
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 px-4">Table</th>
                <th className="py-2 px-4">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {INTERVIEW_DB_TABLES.map((t) => (
                <tr key={t.name}>
                  <td className="py-2 px-4 font-mono text-[11px] font-semibold text-blue-700">{t.name}</td>
                  <td className="py-2 px-4 text-slate-600">{t.purpose}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/60">
            <div className="text-[11px] font-bold text-slate-700 mb-1.5">
              Core Fields on `interviews` ({INTERVIEWS_CORE_FIELDS.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {INTERVIEWS_CORE_FIELDS.map((f) => (
                <span key={f} className="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-700">
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-blue-600" /> Role-Based Access Control (RBAC)
            </div>
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 px-4">Permission</th>
                  <th className="py-2 px-3">Admin</th>
                  <th className="py-2 px-3">Recruiter</th>
                  <th className="py-2 px-3">Interviewer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {INTERVIEW_RBAC_MATRIX.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-2 px-4 font-semibold text-slate-800">{row.feature}</td>
                    <td className="py-2 px-3 text-emerald-700 font-semibold">{row.admin}</td>
                    <td className="py-2 px-3 text-slate-600">{row.recruiter}</td>
                    <td className="py-2 px-3 text-slate-500">{row.interviewer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
              Recommended Production Architecture
            </div>
            <table className="w-full text-left text-xs">
              <tbody className="divide-y divide-slate-100">
                {INTERVIEW_TECH_STACK.map((row) => (
                  <tr key={row.component}>
                    <td className="py-2 px-4 font-semibold text-slate-800 w-44">{row.component}</td>
                    <td className="py-2 px-4 text-slate-600">{row.technology}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
          REST API Endpoints Reference ({INTERVIEW_API_ENDPOINTS.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2 px-4">Group</th>
                <th className="py-2 px-3">Method</th>
                <th className="py-2 px-4">Endpoint</th>
                <th className="py-2 px-4">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {INTERVIEW_API_ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`}>
                  <td className="py-2 px-4 font-semibold text-slate-700">{ep.group}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                        ep.method === 'GET'
                          ? 'bg-emerald-50 text-emerald-700'
                          : ep.method === 'POST'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {ep.method}
                    </span>
                  </td>
                  <td className="py-2 px-4 font-mono text-[11px] text-slate-800">{ep.path}</td>
                  <td className="py-2 px-4 text-slate-600">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
