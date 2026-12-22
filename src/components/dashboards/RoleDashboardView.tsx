import React, {useMemo, useState} from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Send,
  Trophy,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import {AnySectionId, RoleAccount} from '../../types/ats';
import {useAts} from '../../context/AtsContext';

export function RoleDashboardView({user}: {user: RoleAccount}) {
  const {
    candidates,
    requirements,
    submissions,
    interviews,
    placements,
    tasks,
    followUps,
    automationLogs,
    boardCredits,
    setActiveSection,
  } = useAts();

  const [activityTick, setActivityTick] = useState(0);
  const isSales = user.department === 'Sales';
  const isTrainee = !isSales && user.level === 1;

  const totalCandidates = candidates.length;
  const shortlistedCount = candidates.filter(
    (c) => c.shortlisted || c.stage === 'Shortlisted'
  ).length;
  const pendingTasksCount = tasks.filter((t) => !t.done).length;
  const diceCredits = boardCredits.dice ?? user.diceCredits ?? 39;

  const overviewStats = useMemo(
    () => [
      {
        value: requirements.length,
        label: 'Assigned Jobs',
        cls: 'bg-indigo-50/70 border-indigo-200/80 text-indigo-700',
        target: 'my-requirements' as AnySectionId,
      },
      {
        value: totalCandidates,
        label: 'Total Candidates',
        cls: 'bg-sky-50/70 border-sky-200/80 text-sky-700',
        target: 'my-candidates' as AnySectionId,
      },
      {
        value: shortlistedCount,
        label: 'Shortlisted',
        cls: 'bg-emerald-50/70 border-emerald-200/80 text-emerald-700',
        target: 'shortlisted' as AnySectionId,
      },
      {
        value: submissions.length,
        label: 'Sales Submissions',
        cls: 'bg-purple-50/70 border-purple-200/80 text-purple-700',
        target: 'my-submissions' as AnySectionId,
      },
      {
        value: interviews.length,
        label: 'Interviews',
        cls: 'bg-amber-50/70 border-amber-200/80 text-amber-700',
        target: 'interview-management' as AnySectionId,
      },
      {
        value: placements.length,
        label: 'Placements',
        cls: 'bg-teal-50/70 border-teal-200/80 text-teal-700',
        target: 'my-placements' as AnySectionId,
      },
    ],
    [requirements.length, totalCandidates, shortlistedCount, submissions.length, interviews.length, placements.length]
  );

  const todaysActivities = [
    {label: 'Pending candidate calls', target: 'follow-ups' as AnySectionId},
    {label: 'Resume screening', target: 'dice-search' as AnySectionId},
    {label: 'Sales submission deadlines', target: 'my-submissions' as AnySectionId},
    {label: 'Upcoming interviews', target: 'interview-management' as AnySectionId},
    {label: 'Pending follow-ups', target: 'follow-ups' as AnySectionId},
    {label: 'Overdue tasks', target: 'my-tasks' as AnySectionId},
  ];

  const quickStatCards = [
    {
      label: 'Assigned Jobs',
      value: requirements.length,
      icon: Briefcase,
      cardCls: 'bg-indigo-50/60 border-indigo-200/70 hover:border-indigo-300',
      iconCls: 'bg-indigo-100 text-indigo-700',
      target: 'my-requirements' as AnySectionId,
    },
    {
      label: 'My Candidates',
      value: candidates.filter((c) => c.ownerRecruiter === user.name).length,
      icon: Users,
      cardCls: 'bg-emerald-50/60 border-emerald-200/70 hover:border-emerald-300',
      iconCls: 'bg-emerald-100 text-emerald-700',
      target: 'my-candidates' as AnySectionId,
    },
    {
      label: 'Submissions',
      value: submissions.length,
      icon: Send,
      cardCls: 'bg-sky-50/60 border-sky-200/70 hover:border-sky-300',
      iconCls: 'bg-sky-100 text-sky-700',
      target: 'my-submissions' as AnySectionId,
    },
    {
      label: 'Interviews',
      value: interviews.length,
      icon: UserCheck,
      cardCls: 'bg-purple-50/60 border-purple-200/70 hover:border-purple-300',
      iconCls: 'bg-purple-100 text-purple-700',
      target: 'interview-management' as AnySectionId,
    },
    {
      label: 'Placements',
      value: placements.length,
      icon: Trophy,
      cardCls: 'bg-amber-50/60 border-amber-200/70 hover:border-amber-300',
      iconCls: 'bg-amber-100 text-amber-700',
      target: 'my-placements' as AnySectionId,
    },
    {
      label: 'Pending Tasks',
      value: Math.max(pendingTasksCount, followUps.filter((f) => f.status !== 'Completed').length),
      icon: Clock,
      cardCls: 'bg-rose-50/60 border-rose-200/70 hover:border-rose-300',
      iconCls: 'bg-rose-100 text-rose-700',
      target: 'my-tasks' as AnySectionId,
    },
  ];

  const pipelinePeak = Math.max(
    totalCandidates,
    submissions.length,
    interviews.length,
    placements.length,
    1
  );
  const pipelineBars = [
    {
      label: 'New Applicants',
      count: totalCandidates,
      pct: Math.round((totalCandidates / pipelinePeak) * 100),
      barCls: 'bg-indigo-600',
    },
    {
      label: 'Screening',
      count: candidates.filter((c) => c.stage === 'Screened').length,
      pct: Math.round(
        (candidates.filter((c) => c.stage === 'Screened').length / pipelinePeak) * 100
      ),
      barCls: 'bg-sky-500',
    },
    {
      label: 'Shortlisted',
      count: shortlistedCount,
      pct: Math.round((shortlistedCount / pipelinePeak) * 100),
      barCls: 'bg-amber-500',
    },
    {
      label: 'Submitted',
      count: submissions.length,
      pct: Math.round((submissions.length / pipelinePeak) * 100),
      barCls: 'bg-indigo-500',
    },
    {
      label: 'Interview',
      count: interviews.length,
      pct: Math.round((interviews.length / pipelinePeak) * 100),
      barCls: 'bg-violet-500',
    },
    {
      label: 'Placed / Hired',
      count: placements.length,
      pct: Math.round((placements.length / pipelinePeak) * 100),
      barCls: 'bg-emerald-600',
    },
  ];

  const recentFeed = useMemo(() => {
    void activityTick;
    return automationLogs.slice(0, 5).map((log, idx) => ({
      id: log.id,
      text: log.rule,
      time: log.time,
      dot: idx === 0 ? 'bg-emerald-500' : 'bg-indigo-500',
    }));
  }, [automationLogs, activityTick]);

  const todaysTaskRows = useMemo(
    () =>
      tasks
        .filter((t) => !t.done)
        .slice(0, 4)
        .map((t) => ({
          title: t.title,
          meta: t.dueDate || 'Due Today',
          tag: t.priority || 'Task',
          target: 'my-tasks' as AnySectionId,
        })),
    [tasks]
  );

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-5">
      {/* Blue Gradient Workspace Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-700 text-white px-6 py-5 sm:px-7 sm:py-6 shadow-sm">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold tracking-wide">
              {user.badgeText} · {user.tier}
            </span>
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-white/20 border border-white/25 flex items-center justify-center text-sm font-bold shrink-0">
                {user.initials}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-medium text-white/85">
                  {greeting}, {user.name}
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
                  {user.dashboardTitle}
                </h1>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              {user.dashboardSubtitle} ({totalCandidates.toLocaleString()} candidates across 6 job boards)
            </p>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection((user.primaryCtaTarget || 'dice-search') as AnySectionId)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold bg-white text-slate-900 rounded-xl hover:bg-slate-50 transition-colors shadow-xs whitespace-nowrap"
            >
              <Zap className="w-4 h-4 text-indigo-600" />
              <span>{isTrainee ? 'Practice Resume Search' : user.primaryCtaLabel}</span>
              <ArrowRight className="w-4 h-4 text-slate-700" />
            </button>
            <div className="text-xs text-white/85 tabular-nums pr-1">
              Dice Credits: <strong className="text-white">{diceCredits}</strong> / 100
            </div>
          </div>
        </div>
      </section>

      {/* Recruitment Dashboard — Overview Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 tracking-tight">
              {isTrainee ? 'Recruitment Trainee Dashboard — Overview' : `${user.role} Dashboard — Overview`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete workspace overview · Live synced figures (click any card to open)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('training-learning')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-full transition-colors whitespace-nowrap shrink-0"
          >
            Open Training &amp; Learning <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 6 Pastel Overview KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {overviewStats.map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={() => setActiveSection(stat.target)}
              className={`text-left border rounded-xl p-4 transition-all hover:shadow-xs ${stat.cls}`}
            >
              <div className="text-2xl font-bold tabular-nums leading-none">{stat.value}</div>
              <div className="text-xs font-semibold text-slate-800 mt-2 truncate">{stat.label}</div>
            </button>
          ))}
        </div>

        {/* Today's Activities Box */}
        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Today&apos;s Activities
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {todaysActivities.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setActiveSection(item.target)}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Pastel Quick-Stat Icon Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {quickStatCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => setActiveSection(card.target)}
              className={`text-left border rounded-2xl p-4 space-y-4 transition-all hover:shadow-xs ${card.cardCls}`}
            >
              <div className="flex items-center justify-between">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.iconCls}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div>
                <div className="text-2xl font-bold tabular-nums text-slate-900 leading-none">
                  {card.value}
                </div>
                <div className="text-xs font-medium text-slate-600 mt-1.5">{card.label}</div>
              </div>
            </button>
          );
        })}
      </section>

      {/* Bottom 3-Column Analytics & Feed Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
        {/* Pipeline & Conversion Charts */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between shadow-2xs">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Pipeline &amp; Conversion Charts</h3>
          </div>
          <div className="space-y-3.5 flex-1">
            {pipelineBars.map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{row.label}</span>
                  <span className="font-bold tabular-nums text-slate-900">
                    {row.count.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.barCls}`}
                    style={{width: `${row.pct}%`}}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col shadow-2xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <h3 className="text-sm font-bold text-slate-900">Recent Activity</h3>
            </div>
            <button
              type="button"
              onClick={() => setActivityTick((t) => t + 1)}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
            >
              Refresh
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {recentFeed.length === 0 ? (
              <div className="h-full min-h-[120px] flex items-center justify-center text-xs text-slate-400">
                No recent activity yet.
              </div>
            ) : (
              recentFeed.map((item) => (
                <div
                  key={item.id}
                  className="bg-slate-50/80 border border-slate-100 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5"
                >
                  <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${item.dot}`} />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 leading-snug">{item.text}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{item.time}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Today's Tasks */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col shadow-2xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-900">Today&apos;s Tasks</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('my-tasks')}
              className="text-xs font-semibold text-indigo-600 hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {todaysTaskRows.length === 0 ? (
              <div className="h-full min-h-[120px] flex items-center justify-center text-xs text-slate-400">
                No tasks scheduled for today.
              </div>
            ) : (
              todaysTaskRows.map((t) => (
                <button
                  key={t.title}
                  type="button"
                  onClick={() => setActiveSection(t.target)}
                  className="w-full text-left bg-slate-50/80 border border-slate-100 hover:border-slate-200 rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{t.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{t.meta}</div>
                  </div>
                  <span className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-white border border-slate-200 rounded-lg whitespace-nowrap shrink-0">
                    {t.tag}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
