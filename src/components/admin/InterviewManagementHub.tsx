import React, {useEffect, useMemo, useState} from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Database,
  Eye,
  GitBranch,
  History,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Star,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CancellationReason,
  InterviewFeedbackRecord,
  InterviewManagementState,
  InterviewRecordExt,
  InterviewRoundConfig,
  InterviewRoundType,
  InterviewTabId,
  ManagedInterviewStatus,
} from '../../types/interviewManagement';
import {
  INITIAL_INTERVIEW_STATE,
  INTERVIEW_STATUS_LIST,
} from '../../data/interviewManagementDefaults';
import {useAts} from '../../context/AtsContext';
import {PageHeader} from '../shared/UIPrimitives';
import {
  CancelInterviewModal,
  InterviewBadge,
  InterviewFeedbackModal,
  RescheduleInterviewModal,
  ScheduleInterviewModal,
  ScheduleInterviewPayload,
  ViewInterviewDetailsModal,
} from './interviews/InterviewModals';
import {
  InterviewCalendarTab,
  InterviewRemindersTab,
  InterviewReportsTab,
  InterviewSchemaApiTab,
} from './interviews/InterviewAnalyticsTabs';

const STORAGE_KEY = 'careerbridge_interview_mgmt_v1';

function nowStamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 8)}`;
}

function loadState(): InterviewManagementState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InterviewManagementState;
      if (Array.isArray(parsed.interviews) && Array.isArray(parsed.roundConfigs)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to defaults if storage is unavailable or corrupted
  }
  return INITIAL_INTERVIEW_STATE;
}

const TABS: {id: InterviewTabId; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'candidates', label: 'Interview Candidates', icon: Users},
  {id: 'rounds', label: 'Rounds Config', icon: GitBranch},
  {id: 'next-round', label: 'Next Round Queue', icon: ArrowRight},
  {id: 'calendar', label: 'Calendar', icon: Calendar},
  {id: 'reports', label: 'Reports', icon: BarChart3},
  {id: 'reminders', label: 'Reminders & Alerts', icon: Bell},
  {id: 'activity', label: 'Activity History', icon: History},
  {id: 'schema-api', label: 'Schema & API', icon: Database},
];

export function InterviewManagementHub({
  initialTab = 'overview',
  hideTabBar = false,
}: {
  initialTab?: InterviewTabId;
  hideTabBar?: boolean;
} = {}) {
  const {offers, updateOffer, notify, currentUser} = useAts();
  const [state, setState] = useState<InterviewManagementState>(() => loadState());
  const [activeTab, setActiveTab] = useState<InterviewTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Modals
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [schedulePrefill, setSchedulePrefill] = useState<InterviewRecordExt | null>(null);
  const [viewTarget, setViewTarget] = useState<InterviewRecordExt | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<InterviewRecordExt | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<InterviewRecordExt | null>(null);
  const [cancelTarget, setCancelTarget] = useState<InterviewRecordExt | null>(null);

  // Filters (Candidates Tab)
  const [searchName, setSearchName] = useState('');
  const [filterJobId, setFilterJobId] = useState('');
  const [filterClient, setFilterClient] = useState('All');
  const [filterRecruiter, setFilterRecruiter] = useState('All');
  const [filterRound, setFilterRound] = useState('All');
  const [filterStatus, setFilterStatus] = useState<'All' | ManagedInterviewStatus | 'Today'>('All');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');

  // New round form
  const [newRoundName, setNewRoundName] = useState('');
  const [newRoundType, setNewRoundType] = useState<InterviewRoundType>('Client Interview');
  const [newRoundInterviewer, setNewRoundInterviewer] = useState('');
  const [newRoundDuration, setNewRoundDuration] = useState(45);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const actor = currentUser?.name || 'Admin';
  const todayStr = new Date().toISOString().slice(0, 10);
  const weekAheadStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }, []);

  const kpis = useMemo(() => {
    const list = state.interviews;
    const total = list.length;
    const scheduled = list.filter((i) => i.status === 'Scheduled' || i.status === 'Confirmed' || i.status === 'Rescheduled').length;
    const today = list.filter((i) => i.interviewDate === todayStr && i.status !== 'Cancelled').length;
    const thisWeek = list.filter(
      (i) => i.interviewDate >= todayStr && i.interviewDate <= weekAheadStr && i.status !== 'Cancelled'
    ).length;
    const pending = list.filter((i) => i.status === 'Feedback Pending' || i.status === 'On Hold' || i.status === 'In Progress').length;
    const completed = list.filter((i) => i.status === 'Completed' || i.status === 'Selected' || i.status === 'Rejected').length;
    const selected = list.filter((i) => i.status === 'Selected').length;
    const rejected = list.filter((i) => i.status === 'Rejected').length;
    const nextRoundPending = list.filter((i) => i.awaitingScheduling).length;
    const cancelled = list.filter((i) => i.status === 'Cancelled').length;
    return [
      {label: 'Total Interviews', value: total, tone: 'text-slate-900'},
      {label: 'Interviews Scheduled', value: scheduled, tone: 'text-blue-700'},
      {label: 'Interviews Today', value: today, tone: 'text-indigo-700'},
      {label: 'Interviews This Week', value: thisWeek, tone: 'text-blue-700'},
      {label: 'Pending Interviews', value: pending, tone: 'text-amber-700'},
      {label: 'Completed Interviews', value: completed, tone: 'text-slate-900'},
      {label: 'Selected Candidates', value: selected, tone: 'text-emerald-700'},
      {label: 'Rejected Candidates', value: rejected, tone: 'text-rose-700'},
      {label: 'Next Round Pending', value: nextRoundPending, tone: 'text-amber-700'},
      {label: 'Cancelled Interviews', value: cancelled, tone: 'text-rose-700'},
    ];
  }, [state.interviews, todayStr, weekAheadStr]);

  const clients = useMemo(
    () => Array.from(new Set(state.interviews.map((i) => i.clientName))).sort(),
    [state.interviews]
  );
  const recruiters = useMemo(
    () => Array.from(new Set(state.interviews.map((i) => i.recruiter))).sort(),
    [state.interviews]
  );

  const filteredCandidates = useMemo(() => {
    return state.interviews.filter((i) => {
      if (searchName.trim()) {
        const q = searchName.toLowerCase();
        if (
          !i.candidateName.toLowerCase().includes(q) &&
          !i.interviewCode.toLowerCase().includes(q) &&
          !i.candidateId.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (filterJobId.trim() && !i.jobId.toLowerCase().includes(filterJobId.toLowerCase()) && !i.jobTitle.toLowerCase().includes(filterJobId.toLowerCase())) {
        return false;
      }
      if (filterClient !== 'All' && i.clientName !== filterClient) return false;
      if (filterRecruiter !== 'All' && i.recruiter !== filterRecruiter) return false;
      if (filterRound !== 'All' && String(i.roundNumber) !== filterRound) return false;
      if (filterStatus === 'Today') {
        if (i.interviewDate !== todayStr) return false;
      } else if (filterStatus !== 'All' && i.status !== filterStatus) {
        return false;
      }
      if (filterDateFrom && i.interviewDate < filterDateFrom) return false;
      if (filterDateTo && i.interviewDate > filterDateTo) return false;
      return true;
    });
  }, [
    state.interviews,
    searchName,
    filterJobId,
    filterClient,
    filterRecruiter,
    filterRound,
    filterStatus,
    filterDateFrom,
    filterDateTo,
    todayStr,
  ]);

  const activitySeries = useMemo(() => {
    const days: {label: string; date: string; count: number}[] = [];
    for (let offset = -3; offset <= 3; offset++) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const ds = d.toISOString().slice(0, 10);
      days.push({
        label: d.toLocaleDateString('en-US', {weekday: 'short'}),
        date: ds,
        count: state.interviews.filter((i) => i.interviewDate === ds).length,
      });
    }
    return days;
  }, [state.interviews]);

  const maxBar = Math.max(1, ...activitySeries.map((d) => d.count));

  const roundStats = useMemo(() => {
    const map = new Map<number, {name: string; total: number; selected: number}>();
    state.interviews.forEach((i) => {
      const cur = map.get(i.roundNumber) || {name: i.roundName, total: 0, selected: 0};
      cur.total += 1;
      if (i.status === 'Selected') cur.selected += 1;
      map.set(i.roundNumber, cur);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  }, [state.interviews]);

  const recruiterStats = useMemo(() => {
    const map = new Map<string, {name: string; total: number; selected: number; pending: number}>();
    state.interviews.forEach((i) => {
      const cur = map.get(i.recruiter) || {name: i.recruiter, total: 0, selected: 0, pending: 0};
      cur.total += 1;
      if (i.status === 'Selected') cur.selected += 1;
      if (i.status === 'Feedback Pending' || i.awaitingScheduling) cur.pending += 1;
      map.set(i.recruiter, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [state.interviews]);

  const clientStats = useMemo(() => {
    const map = new Map<string, {name: string; total: number; selected: number}>();
    state.interviews.forEach((i) => {
      const cur = map.get(i.clientName) || {name: i.clientName, total: 0, selected: 0};
      cur.total += 1;
      if (i.status === 'Selected') cur.selected += 1;
      map.set(i.clientName, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [state.interviews]);

  const upcomingInterviews = useMemo(
    () =>
      state.interviews
        .filter((i) => i.interviewDate >= todayStr && i.status !== 'Cancelled' && i.status !== 'Rejected')
        .sort((a, b) => `${a.interviewDate} ${a.interviewTime}`.localeCompare(`${b.interviewDate} ${b.interviewTime}`))
        .slice(0, 5),
    [state.interviews, todayStr]
  );

  const pendingFeedbackList = useMemo(
    () => state.interviews.filter((i) => i.status === 'Feedback Pending' || i.status === 'On Hold'),
    [state.interviews]
  );

  const nextRoundQueue = useMemo(
    () => state.interviews.filter((i) => i.awaitingScheduling && i.status !== 'Cancelled'),
    [state.interviews]
  );

  const nextCode = (list: InterviewRecordExt[]) => {
    const maxNum = list.reduce((m, i) => {
      const n = Number(i.interviewCode.replace(/\D/g, '')) || 0;
      return Math.max(m, n);
    }, 0);
    return `INT-${String(maxNum + 1).padStart(3, '0')}`;
  };

  const handleSaveSchedule = (payload: ScheduleInterviewPayload) => {
    const ts = nowStamp();
    setState((prev) => {
      if (payload.existingId) {
        const target = prev.interviews.find((i) => i.id === payload.existingId);
        const updated = prev.interviews.map((i) =>
          i.id === payload.existingId
            ? {
                ...i,
                ...payload,
                status: (payload.asDraft ? 'Scheduled' : 'Confirmed') as ManagedInterviewStatus,
                awaitingScheduling: false,
                candidateStageNote: payload.asDraft
                  ? `Draft Saved (Round ${payload.roundNumber})`
                  : `Interview Confirmed (Round ${payload.roundNumber})`,
                updatedAt: ts,
              }
            : i
        );
        const code = target?.interviewCode || payload.existingId;
        return {
          ...prev,
          interviews: updated,
          notifications: [
            {
              id: `in-${Date.now()}`,
              event: payload.asDraft ? 'Draft Updated' : 'Interview Confirmed',
              recipient: 'Candidate, Recruiter, Interviewer',
              interviewCode: code,
              message: `${payload.candidateName} confirmed for ${payload.roundName} on ${payload.interviewDate} at ${payload.interviewTime}.`,
              timestamp: ts,
              read: false,
            },
            ...prev.notifications,
          ],
          activityLogs: [
            {
              id: `ial-${Date.now()}`,
              interviewCode: code,
              action: payload.asDraft ? 'Draft Saved' : 'Slot Confirmed',
              by: actor,
              details: `${payload.candidateName} · ${payload.roundName} scheduled for ${payload.interviewDate} ${payload.interviewTime}.`,
              timestamp: ts,
            },
            ...prev.activityLogs,
          ],
        };
      }

      const code = nextCode(prev.interviews);
      const created: InterviewRecordExt = {
        id: `int-${Date.now()}`,
        interviewCode: code,
        candidateId: payload.candidateId,
        candidateName: payload.candidateName,
        candidateEmail: payload.candidateEmail,
        candidatePhone: payload.candidatePhone,
        resumeFile: payload.resumeFile,
        jobId: payload.jobId,
        jobTitle: payload.jobTitle,
        clientName: payload.clientName,
        requiredSkills: payload.requiredSkills,
        experienceYears: payload.experienceYears,
        recruiter: payload.recruiter,
        roundNumber: payload.roundNumber,
        roundName: payload.roundName,
        interviewType: payload.interviewType,
        interviewDate: payload.interviewDate,
        interviewTime: payload.interviewTime,
        timeZone: payload.timeZone,
        durationMinutes: payload.durationMinutes,
        interviewerName: payload.interviewerName,
        interviewerEmail: payload.interviewerEmail,
        meetingLink: payload.meetingLink,
        location: payload.location,
        instructions: payload.instructions,
        recruiterNotes: payload.recruiterNotes,
        clientRemarks: payload.clientRemarks,
        attachmentName: payload.attachmentName,
        status: 'Scheduled',
        candidateStageNote: payload.asDraft
          ? `Interview Draft (Round ${payload.roundNumber})`
          : `Interview Stage (Round ${payload.roundNumber})`,
        rescheduleHistory: [],
        createdAt: ts,
        updatedAt: ts,
      };
      return {
        ...prev,
        interviews: [created, ...prev.interviews],
        notifications: [
          {
            id: `in-${Date.now()}`,
            event: 'Interview Scheduled',
            recipient: 'Candidate, Recruiter',
            interviewCode: code,
            message: `${created.candidateName} scheduled for ${created.roundName} (${created.jobTitle} · ${created.clientName}) on ${created.interviewDate} at ${created.interviewTime}.`,
            timestamp: ts,
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          {
            id: `ial-${Date.now()}`,
            interviewCode: code,
            action: payload.asDraft ? 'Interview Draft Created' : 'Interview Scheduled',
            by: actor,
            details: `${created.candidateName} assigned to ${created.interviewerName} for ${created.roundName}.`,
            timestamp: ts,
          },
          ...prev.activityLogs,
        ],
      };
    });
    notify(payload.asDraft ? 'Interview draft saved.' : 'Interview scheduled and notifications queued.', 'success');
  };

  const createNextRoundRecord = (
    prev: InterviewManagementState,
    source: InterviewRecordExt,
    ts: string,
    reasonText: string
  ): {nextRecord: InterviewRecordExt | null; nextCfg: InterviewRoundConfig | null} => {
    const activeRounds = [...prev.roundConfigs]
      .filter((r) => r.status === 'Active')
      .sort((a, b) => a.roundNumber - b.roundNumber);
    const nextCfg = activeRounds.find((r) => r.roundNumber > source.roundNumber) || null;
    if (!nextCfg) return {nextRecord: null, nextCfg: null};

    const alreadyExists = prev.interviews.some(
      (i) =>
        i.candidateId === source.candidateId &&
        i.jobId === source.jobId &&
        i.roundNumber === nextCfg.roundNumber &&
        i.status !== 'Cancelled'
    );
    if (alreadyExists) return {nextRecord: null, nextCfg};

    const code = nextCode(prev.interviews);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextRecord: InterviewRecordExt = {
      id: `int-${Date.now() + 1}`,
      interviewCode: code,
      candidateId: source.candidateId,
      candidateName: source.candidateName,
      candidateEmail: source.candidateEmail,
      candidatePhone: source.candidatePhone,
      resumeFile: source.resumeFile,
      jobId: source.jobId,
      jobTitle: source.jobTitle,
      clientName: source.clientName,
      requiredSkills: source.requiredSkills,
      experienceYears: source.experienceYears,
      recruiter: source.recruiter,
      roundNumber: nextCfg.roundNumber,
      roundName: nextCfg.roundName,
      interviewType: nextCfg.interviewType,
      interviewDate: tomorrow.toISOString().slice(0, 10),
      interviewTime: '11:00',
      timeZone: source.timeZone,
      durationMinutes: nextCfg.durationMinutes,
      interviewerName: nextCfg.assignedInterviewer,
      interviewerEmail: nextCfg.interviewerEmail,
      meetingLink: '',
      location: 'Virtual (Pending Confirmation)',
      instructions: '',
      recruiterNotes: reasonText,
      clientRemarks: '',
      status: 'Scheduled',
      awaitingScheduling: true,
      candidateStageNote: `Next Round Assigned — Confirm Date`,
      previousRoundResult: `Selected (Round ${source.roundNumber}${source.feedback ? ` · ${source.feedback.overallRating}/5` : ''})`,
      rescheduleHistory: [],
      createdAt: ts,
      updatedAt: ts,
    };
    return {nextRecord, nextCfg};
  };

  const handleSubmitFeedback = (
    interviewId: string,
    fb: Omit<InterviewFeedbackRecord, 'id' | 'submittedAt'>
  ) => {
    const ts = nowStamp();
    let autoCreatedMsg = '';

    setState((prev) => {
      const source = prev.interviews.find((i) => i.id === interviewId);
      if (!source) return prev;

      const feedbackRecord: InterviewFeedbackRecord = {
        ...fb,
        id: `fb-${Date.now()}`,
        submittedAt: ts,
      };

      let nextStatus: ManagedInterviewStatus = source.status;
      let nextStage = source.candidateStageNote;
      if (fb.state === 'Submitted') {
        if (fb.decision === 'Selected' || fb.decision === 'Need Another Round') {
          nextStatus = 'Selected';
          nextStage = `Cleared Round ${source.roundNumber}`;
        } else if (fb.decision === 'Rejected') {
          nextStatus = 'Rejected';
          nextStage = `Closed — Rejected in Round ${source.roundNumber}`;
        } else {
          nextStatus = 'On Hold';
          nextStage = `On Hold — Awaiting Review (Round ${source.roundNumber})`;
        }
      } else if (fb.state === 'Review Requested') {
        nextStatus = 'On Hold';
        nextStage = `Feedback Review Requested (Round ${source.roundNumber})`;
      }

      const updatedSource: InterviewRecordExt = {
        ...source,
        feedback: feedbackRecord,
        status: nextStatus,
        candidateStageNote: nextStage,
        updatedAt: ts,
      };

      let interviews = prev.interviews.map((i) => (i.id === interviewId ? updatedSource : i));
      const newNotifs = [
        {
          id: `in-${Date.now()}`,
          event:
            fb.state !== 'Submitted'
              ? 'Feedback Draft Saved'
              : fb.decision === 'Rejected'
              ? 'Candidate Rejected'
              : fb.decision === 'Selected'
              ? 'Candidate Selected'
              : 'Feedback Submitted',
          recipient: fb.decision === 'Selected' ? 'Recruiter, Admin' : 'Recruiter',
          interviewCode: source.interviewCode,
          message: `${source.candidateName} (${source.roundName}): ${fb.decision} · Rating ${fb.overallRating}/5 (${fb.state}).`,
          timestamp: ts,
          read: false,
        },
      ];
      const newLogs = [
        {
          id: `ial-${Date.now()}`,
          interviewCode: source.interviewCode,
          action: `Feedback ${fb.state} (${fb.decision})`,
          by: fb.submittedBy,
          details: `Overall rating ${fb.overallRating}/5 for ${source.candidateName}.`,
          timestamp: ts,
        },
      ];

      if (
        fb.state === 'Submitted' &&
        (fb.decision === 'Selected' || fb.decision === 'Need Another Round')
      ) {
        const currentCfg = prev.roundConfigs.find((r) => r.roundNumber === source.roundNumber);
        if (!currentCfg || currentCfg.autoNextRound || fb.decision === 'Need Another Round') {
          const {nextRecord, nextCfg} = createNextRoundRecord(
            {...prev, interviews},
            updatedSource,
            ts,
            `Auto-created after Round ${source.roundNumber} decision: ${fb.decision}.`
          );
          if (nextRecord && nextCfg) {
            interviews = [nextRecord, ...interviews];
            autoCreatedMsg = ` Next round (${nextCfg.roundName}) auto-created awaiting slot confirmation.`;
            newNotifs.unshift({
              id: `in-${Date.now() + 2}`,
              event: 'Next Round Created',
              recipient: 'Recruiter, Interviewer',
              interviewCode: nextRecord.interviewCode,
              message: `${nextRecord.candidateName} auto-advanced to ${nextCfg.roundName}. Awaiting scheduling confirmation.`,
              timestamp: ts,
              read: false,
            });
            newLogs.unshift({
              id: `ial-${Date.now() + 2}`,
              interviewCode: nextRecord.interviewCode,
              action: 'Next Round Auto-Created',
              by: 'Workflow Automation',
              details: `${nextRecord.candidateName} moved from Round ${source.roundNumber} to ${nextCfg.roundName} (assigned to ${nextCfg.assignedInterviewer}).`,
              timestamp: ts,
            });
          } else if (!nextCfg) {
            interviews = interviews.map((i) =>
              i.id === interviewId
                ? {...i, candidateStageNote: 'Selected — Ready for Offer / Placement'}
                : i
            );
            newNotifs.unshift({
              id: `in-${Date.now() + 3}`,
              event: 'Final Selection',
              recipient: 'Candidate, Recruiter, Admin',
              interviewCode: source.interviewCode,
              message: `${source.candidateName} cleared the final round for ${source.jobTitle} (${source.clientName}).`,
              timestamp: ts,
              read: false,
            });
          }
        }
      }

      return {
        ...prev,
        interviews,
        notifications: [...newNotifs, ...prev.notifications],
        activityLogs: [...newLogs, ...prev.activityLogs],
      };
    });

    notify(`Feedback recorded.${autoCreatedMsg}`, 'success');
  };

  const handleMoveNextRound = (source: InterviewRecordExt) => {
    const ts = nowStamp();
    let created = false;
    setState((prev) => {
      const {nextRecord, nextCfg} = createNextRoundRecord(
        prev,
        source,
        ts,
        `Manually advanced from Round ${source.roundNumber} by ${actor}.`
      );
      if (!nextRecord || !nextCfg) return prev;
      created = true;
      return {
        ...prev,
        interviews: [nextRecord, ...prev.interviews],
        notifications: [
          {
            id: `in-${Date.now()}`,
            event: 'Next Round Created',
            recipient: 'Recruiter, Interviewer',
            interviewCode: nextRecord.interviewCode,
            message: `${nextRecord.candidateName} moved to ${nextCfg.roundName}. Awaiting scheduling confirmation.`,
            timestamp: ts,
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          {
            id: `ial-${Date.now()}`,
            interviewCode: nextRecord.interviewCode,
            action: 'Moved to Next Round',
            by: actor,
            details: `${nextRecord.candidateName} queued for ${nextCfg.roundName}.`,
            timestamp: ts,
          },
          ...prev.activityLogs,
        ],
      };
    });
    if (created) {
      notify('Next round created and queued for scheduling confirmation.', 'success');
    } else {
      notify('Candidate is either on the final round or already queued for the next round.', 'warning');
    }
  };

  const handleReschedule = (
    interviewId: string,
    payload: {
      newDate: string;
      newTime: string;
      reason: string;
      updatedInterviewer: string;
      updatedMeetingLink: string;
    }
  ) => {
    const ts = nowStamp();
    setState((prev) => {
      const target = prev.interviews.find((i) => i.id === interviewId);
      if (!target) return prev;
      const entry = {
        id: `rs-${Date.now()}`,
        previousDate: target.interviewDate,
        previousTime: target.interviewTime,
        newDate: payload.newDate,
        newTime: payload.newTime,
        reason: payload.reason,
        updatedInterviewer: payload.updatedInterviewer,
        changedBy: actor,
        changedAt: ts,
      };
      return {
        ...prev,
        interviews: prev.interviews.map((i) =>
          i.id === interviewId
            ? {
                ...i,
                interviewDate: payload.newDate,
                interviewTime: payload.newTime,
                interviewerName: payload.updatedInterviewer,
                meetingLink: payload.updatedMeetingLink,
                status: 'Rescheduled',
                awaitingScheduling: false,
                rescheduleHistory: [entry, ...i.rescheduleHistory],
                updatedAt: ts,
              }
            : i
        ),
        notifications: [
          {
            id: `in-${Date.now()}`,
            event: 'Interview Rescheduled',
            recipient: 'Candidate, Interviewer, Recruiter',
            interviewCode: target.interviewCode,
            message: `${target.candidateName} moved to ${payload.newDate} at ${payload.newTime}. Reason: ${payload.reason}.`,
            timestamp: ts,
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          {
            id: `ial-${Date.now()}`,
            interviewCode: target.interviewCode,
            action: 'Interview Rescheduled',
            by: actor,
            details: `${target.interviewDate} ${target.interviewTime} → ${payload.newDate} ${payload.newTime} (${payload.reason}).`,
            timestamp: ts,
          },
          ...prev.activityLogs,
        ],
      };
    });
    notify('Interview rescheduled and participants notified.', 'success');
  };

  const handleCancel = (interviewId: string, reason: CancellationReason, remarks: string) => {
    const ts = nowStamp();
    setState((prev) => {
      const target = prev.interviews.find((i) => i.id === interviewId);
      if (!target) return prev;
      return {
        ...prev,
        interviews: prev.interviews.map((i) =>
          i.id === interviewId
            ? {
                ...i,
                status: 'Cancelled',
                awaitingScheduling: false,
                cancellation: {reason, cancelledBy: actor, cancelledAt: ts, remarks},
                updatedAt: ts,
              }
            : i
        ),
        notifications: [
          {
            id: `in-${Date.now()}`,
            event: 'Interview Cancelled',
            recipient: 'Candidate, Interviewer, Recruiter',
            interviewCode: target.interviewCode,
            message: `${target.interviewCode} (${target.candidateName}) cancelled: ${reason}.`,
            timestamp: ts,
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          {
            id: `ial-${Date.now()}`,
            interviewCode: target.interviewCode,
            action: 'Interview Cancelled',
            by: actor,
            details: `Reason: ${reason}. ${remarks || 'Record retained for audit.'}`,
            timestamp: ts,
          },
          ...prev.activityLogs,
        ],
      };
    });
    notify('Interview cancelled. Record retained for audit history.', 'warning');
  };

  const handleSendInvite = (i: InterviewRecordExt) => {
    const ts = nowStamp();
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `in-${Date.now()}`,
          event: 'Calendar Invite Sent',
          recipient: `${i.candidateEmail}, ${i.interviewerEmail || 'Interviewer'}`,
          interviewCode: i.interviewCode,
          message: `Calendar invitation sent for ${i.interviewDate} at ${i.interviewTime} (${i.timeZone}).`,
          timestamp: ts,
          read: false,
        },
        ...prev.notifications,
      ],
    }));
    notify(`Calendar invitation dispatched for ${i.interviewCode}.`, 'success');
  };

  const handleAddRound = () => {
    if (!newRoundName.trim() || !newRoundInterviewer.trim()) return;
    const nextNum = state.roundConfigs.reduce((m, r) => Math.max(m, r.roundNumber), 0) + 1;
    const cfg: InterviewRoundConfig = {
      id: `rnd-${Date.now()}`,
      roundNumber: nextNum,
      roundName: newRoundName.trim().startsWith('Round') ? newRoundName.trim() : `Round ${nextNum} · ${newRoundName.trim()}`,
      interviewType: newRoundType,
      assignedInterviewer: newRoundInterviewer.trim(),
      interviewerEmail: `${newRoundInterviewer.trim().toLowerCase().replace(/\s+/g, '.')}@careerbridge.com`,
      durationMinutes: Number(newRoundDuration) || 45,
      feedbackRequired: true,
      approvalRequired: false,
      autoNextRound: false,
      status: 'Active',
    };
    setState((prev) => ({...prev, roundConfigs: [...prev.roundConfigs, cfg]}));
    setNewRoundName('');
    setNewRoundInterviewer('');
    notify(`Added ${cfg.roundName}.`, 'success');
  };

  const toggleRoundFlag = (
    id: string,
    field: 'feedbackRequired' | 'approvalRequired' | 'autoNextRound' | 'status'
  ) => {
    setState((prev) => ({
      ...prev,
      roundConfigs: prev.roundConfigs.map((r) => {
        if (r.id !== id) return r;
        if (field === 'status') return {...r, status: r.status === 'Active' ? 'Inactive' : 'Active'};
        return {...r, [field]: !r[field]};
      }),
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Recruitment Operations"
        title="Interview Management"
        subtitle="Centralized interview scheduling, configurable multi-round workflows, automated next-round advancement, feedback scorecards, calendar sync, and offer approvals."
        action={
          <button
            type="button"
            onClick={() => {
              setSchedulePrefill(null);
              setScheduleOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Schedule Interview
          </button>
        }
      />

      {!hideTabBar && (
        <div className="bg-white border border-slate-200 rounded-xl px-2 flex overflow-x-auto gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-blue-600 text-blue-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.id === 'next-round' && nextRoundQueue.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-800 tabular-nums">
                    {nextRoundQueue.length}
                  </span>
                )}
                {tab.id === 'reminders' && state.notifications.filter((n) => !n.read).length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-blue-100 text-blue-800 tabular-nums">
                    {state.notifications.filter((n) => !n.read).length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          {/* 10 KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {kpis.map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
                <div className={`text-2xl font-bold mt-1 tabular-nums ${k.tone}`}>{k.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Activity Graph */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-800">Interview Activity Graph (7-Day Window)</h3>
                <span className="text-[11px] text-slate-400">Daily scheduled count</span>
              </div>
              <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
                {activitySeries.map((d) => {
                  const pct = Math.max(8, Math.round((d.count / maxBar) * 100));
                  const isToday = d.date === todayStr;
                  return (
                    <div key={d.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-[11px] font-semibold text-slate-600 tabular-nums">{d.count}</span>
                      <div className="w-full max-w-[40px] flex-1 flex items-end">
                        <div
                          className={`w-full rounded-t-md transition-all ${isToday ? 'bg-blue-600' : 'bg-slate-200 hover:bg-blue-300'}`}
                          style={{height: `${pct}%`}}
                          title={`${d.date}: ${d.count}`}
                        />
                      </div>
                      <span className={`text-[11px] font-medium ${isToday ? 'text-blue-700 font-bold' : 'text-slate-500'}`}>
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Round-Wise Stats */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-slate-800">Round-Wise Interview Statistics</h3>
              <div className="space-y-2.5">
                {roundStats.map((r) => (
                  <div key={r.name} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-700 truncate pr-2">{r.name}</span>
                      <span className="text-slate-500 tabular-nums shrink-0">{r.total} ({r.selected} sel.)</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full"
                        style={{width: `${Math.min(100, (r.total / Math.max(1, state.interviews.length)) * 100)}%`}}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Recruiter-Wise Performance */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
                Recruiter-Wise Interview Performance
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 px-4">Recruiter</th>
                    <th className="py-2 px-3 text-right">Total</th>
                    <th className="py-2 px-3 text-right">Selected</th>
                    <th className="py-2 px-4 text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {recruiterStats.map((r) => (
                    <tr key={r.name}>
                      <td className="py-2.5 px-4 font-semibold text-slate-800">{r.name}</td>
                      <td className="py-2.5 px-3 text-right">{r.total}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-700 font-semibold">{r.selected}</td>
                      <td className="py-2.5 px-4 text-right text-amber-700">{r.pending}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Client-Wise Stats */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
                Client-Wise Interview Statistics
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 px-4">Client</th>
                    <th className="py-2 px-3 text-right">Interviews</th>
                    <th className="py-2 px-4 text-right">Selected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {clientStats.map((c) => (
                    <tr key={c.name}>
                      <td className="py-2.5 px-4 font-semibold text-slate-800">{c.name}</td>
                      <td className="py-2.5 px-3 text-right">{c.total}</td>
                      <td className="py-2.5 px-4 text-right text-emerald-700 font-semibold">{c.selected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Upcoming Interviews */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-blue-600" /> Upcoming Interviews
              </div>
              <div className="divide-y divide-slate-100">
                {upcomingInterviews.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">No upcoming interviews.</div>
                ) : (
                  upcomingInterviews.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => setViewTarget(i)}
                      className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 truncate">{i.candidateName}</span>
                        <span className="text-[11px] font-semibold text-blue-700 tabular-nums shrink-0">{i.interviewDate} {i.interviewTime}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">{i.roundName} · {i.clientName}</div>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Recent Interview Updates */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-blue-600" /> Recent Interview Updates
              </div>
              <div className="divide-y divide-slate-100">
                {state.activityLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="px-4 py-3 text-xs">
                    <div className="font-semibold text-slate-800">{log.action} · {log.interviewCode}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{log.details}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pending Feedback */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 text-amber-500" /> Pending Feedback ({pendingFeedbackList.length})
              </div>
              <div className="divide-y divide-slate-100">
                {pendingFeedbackList.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">All feedback submitted.</div>
                ) : (
                  pendingFeedbackList.map((i) => (
                    <div key={i.id} className="px-4 py-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 truncate">{i.candidateName}</div>
                        <div className="text-[11px] text-slate-500 truncate">{i.roundName} · {i.interviewerName}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeedbackTarget(i)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded-lg hover:bg-amber-100 shrink-0"
                      >
                        Add Feedback
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Preserved Offer Approvals section from existing AdminInterviewsPage */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-xs text-slate-800">
              Offer Approvals ({offers.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-3 px-5">Candidate</th>
                    <th className="py-3 px-4">Client &amp; Role</th>
                    <th className="py-3 px-4">Offered Rate</th>
                    <th className="py-3 px-4">Approval</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {offers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No offers pending approval.
                      </td>
                    </tr>
                  ) : (
                    offers.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 px-5 font-semibold text-slate-800">{o.candidateName}</td>
                        <td className="py-3 px-4 text-slate-600">{o.client} · {o.reqTitle}</td>
                        <td className="py-3 px-4 font-mono">{o.offeredPayRate}</td>
                        <td className="py-3 px-4">{o.approvalStatus || 'Pending Approval'}</td>
                        <td className="py-3 px-5 text-right">
                          {o.approvalStatus !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() => updateOffer(o.id, {approvalStatus: 'Approved'})}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Approve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* INTERVIEW CANDIDATES TAB */}
      {activeTab === 'candidates' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            {/* Quick status filter bar */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Today', 'Scheduled', 'Feedback Pending', 'Completed', 'Selected', 'Rejected', 'On Hold', 'Cancelled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                    filterStatus === st
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* 7 Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  placeholder="Candidate name or ID..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <input
                value={filterJobId}
                onChange={(e) => setFilterJobId(e.target.value)}
                placeholder="Job ID or title..."
                className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg"
              />
              <select value={filterClient} onChange={(e) => setFilterClient(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                <option value="All">All Clients</option>
                {clients.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={filterRecruiter} onChange={(e) => setFilterRecruiter(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                <option value="All">All Recruiters</option>
                {recruiters.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <select value={filterRound} onChange={(e) => setFilterRound(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white">
                <option value="All">All Rounds</option>
                {state.roundConfigs.map((r) => <option key={r.id} value={String(r.roundNumber)}>{r.roundName}</option>)}
              </select>
              <select
                value={filterStatus === 'Today' ? 'All' : filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'All' | ManagedInterviewStatus)}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="All">All Statuses</option>
                {INTERVIEW_STATUS_LIST.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg tabular-nums" title="Date from" />
              <input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg tabular-nums" title="Date to" />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Interview Candidates ({filteredCandidates.length})
              </span>
              <span className="text-[11px] text-slate-500">
                Interview status is tracked independently from candidate recruitment stage.
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1080px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3">Interview ID</th>
                    <th className="py-2.5 px-3">Candidate ID</th>
                    <th className="py-2.5 px-3">Candidate Name</th>
                    <th className="py-2.5 px-3">Job ID</th>
                    <th className="py-2.5 px-3">Job Title</th>
                    <th className="py-2.5 px-3">Client Name</th>
                    <th className="py-2.5 px-3">Recruiter</th>
                    <th className="py-2.5 px-3">Current Round</th>
                    <th className="py-2.5 px-3">Interview Date</th>
                    <th className="py-2.5 px-3">Interview Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="py-10 text-center text-slate-400">
                        No interview records match the current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredCandidates.map((i) => (
                      <tr key={i.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-blue-700">{i.interviewCode}</td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{i.candidateId}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{i.candidateName}</div>
                          {i.awaitingScheduling && (
                            <div className="text-[10px] font-semibold text-amber-700">Awaiting Slot Confirmation</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{i.jobId}</td>
                        <td className="py-2.5 px-3 text-slate-700">{i.jobTitle}</td>
                        <td className="py-2.5 px-3 text-slate-700">{i.clientName}</td>
                        <td className="py-2.5 px-3 text-slate-600">{i.recruiter}</td>
                        <td className="py-2.5 px-3 text-slate-700">Round {i.roundNumber}</td>
                        <td className="py-2.5 px-3 tabular-nums text-slate-700">
                          {i.interviewDate} <span className="text-slate-400">{i.interviewTime}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <InterviewBadge label={i.status} />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" onClick={() => setViewTarget(i)} title="View Interview" className="p-1.5 rounded hover:bg-slate-100 text-slate-600">
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSchedulePrefill(i);
                                setScheduleOpen(true);
                              }}
                              title="Schedule / Confirm Slot"
                              className="p-1.5 rounded hover:bg-blue-50 text-blue-600"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => setRescheduleTarget(i)} title="Reschedule Interview" className="p-1.5 rounded hover:bg-slate-100 text-slate-600">
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => setFeedbackTarget(i)} title="Update Feedback" className="p-1.5 rounded hover:bg-amber-50 text-amber-600">
                              <Star className="w-3.5 h-3.5" />
                            </button>
                            {i.status !== 'Cancelled' && i.status !== 'Rejected' && (
                              <button type="button" onClick={() => handleMoveNextRound(i)} title="Move to Next Round" className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600">
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {i.status !== 'Cancelled' && (
                              <button type="button" onClick={() => setCancelTarget(i)} title="Cancel Interview" className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ROUNDS CONFIG TAB */}
      {activeTab === 'rounds' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-800">Configurable Interview Rounds</h3>
              <p className="text-[11px] text-slate-500">Define default round workflow, assigned interviewers, feedback requirements, approval gates, and automatic next-round progression.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[820px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">#</th>
                    <th className="py-2.5 px-4">Round Name</th>
                    <th className="py-2.5 px-4">Interview Type</th>
                    <th className="py-2.5 px-4">Assigned Interviewer</th>
                    <th className="py-2.5 px-3 text-right">Duration</th>
                    <th className="py-2.5 px-3 text-center">Feedback Req.</th>
                    <th className="py-2.5 px-3 text-center">Approval Req.</th>
                    <th className="py-2.5 px-3 text-center">Auto Next Round</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.roundConfigs.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-bold text-slate-700 tabular-nums">{r.roundNumber}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">{r.roundName}</td>
                      <td className="py-3 px-4 text-slate-600">{r.interviewType}</td>
                      <td className="py-3 px-4 text-slate-700">
                        <div>{r.assignedInterviewer}</div>
                        <div className="text-[11px] text-slate-400">{r.interviewerEmail}</div>
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">{r.durationMinutes}m</td>
                      <td className="py-3 px-3 text-center">
                        <input type="checkbox" checked={r.feedbackRequired} onChange={() => toggleRoundFlag(r.id, 'feedbackRequired')} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" />
                      </td>
                      <td className="py-3 px-3 text-center">
                        <input type="checkbox" checked={r.approvalRequired} onChange={() => toggleRoundFlag(r.id, 'approvalRequired')} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" />
                      </td>
                      <td className="py-3 px-3 text-center">
                        <input type="checkbox" checked={r.autoNextRound} onChange={() => toggleRoundFlag(r.id, 'autoNextRound')} className="w-4 h-4 rounded border-slate-300 text-blue-600 cursor-pointer" />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => toggleRoundFlag(r.id, 'status')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                            r.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {r.status}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-800">Add Custom Interview Round</h4>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Round Name</label>
                <input value={newRoundName} onChange={(e) => setNewRoundName(e.target.value)} placeholder="e.g., System Design" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Type</label>
                <select value={newRoundType} onChange={(e) => setNewRoundType(e.target.value as InterviewRoundType)} className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white">
                  {['Initial Screening', 'Technical Interview', 'Manager Interview', 'HR Interview', 'Client Interview', 'Final Interview'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Interviewer</label>
                <input value={newRoundInterviewer} onChange={(e) => setNewRoundInterviewer(e.target.value)} placeholder="Panelist / Manager" className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg" />
              </div>
              <div className="flex gap-2">
                <input type="number" min={15} step={15} value={newRoundDuration} onChange={(e) => setNewRoundDuration(Number(e.target.value))} className="w-20 px-2.5 py-2 text-xs border border-slate-200 rounded-lg tabular-nums" />
                <button type="button" onClick={handleAddRound} className="flex-1 px-3 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  Add Round
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEXT ROUND AUTOMATION QUEUE TAB */}
      {activeTab === 'next-round' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-800">Automatic Next Round Decision Rules</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-lg bg-emerald-50/70 border border-emerald-200">
                <div className="font-bold text-emerald-800">Selected / Need Another Round</div>
                <p className="text-emerald-700 mt-1">Automatically creates the next active round record, assigns the configured interviewer, queues it here for date confirmation, and notifies the recruiter.</p>
              </div>
              <div className="p-3.5 rounded-lg bg-rose-50/70 border border-rose-200">
                <div className="font-bold text-rose-800">Rejected</div>
                <p className="text-rose-700 mt-1">Closes the candidate&apos;s interview pipeline for this job, records the scorecard permanently, and alerts the assigned recruiter.</p>
              </div>
              <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200">
                <div className="font-bold text-amber-800">Hold / Review Requested</div>
                <p className="text-amber-700 mt-1">Pauses automatic round creation until a recruiter or hiring manager reviews feedback and decides the next step.</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
              Awaiting Slot Confirmation ({nextRoundQueue.length})
            </div>
            {nextRoundQueue.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400">
                No candidates waiting for next-round scheduling confirmation.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {nextRoundQueue.map((i) => (
                  <div key={i.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold text-blue-700">{i.interviewCode}</span>
                        <span className="text-xs font-bold text-slate-900">{i.candidateName}</span>
                        <InterviewBadge label="Scheduled" />
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">
                        Queued for <strong>{i.roundName}</strong> · {i.jobTitle} ({i.clientName}) · Assigned: {i.interviewerName}
                      </div>
                      {i.previousRoundResult && (
                        <div className="text-[11px] text-emerald-700 mt-0.5">Previous: {i.previousRoundResult}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setViewTarget(i)}
                        className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSchedulePrefill(i);
                          setScheduleOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        <Calendar className="w-3.5 h-3.5" /> Confirm Date &amp; Time
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CALENDAR TAB */}
      {activeTab === 'calendar' && (
        <InterviewCalendarTab
          interviews={state.interviews}
          onScheduleNew={() => {
            setSchedulePrefill(null);
            setScheduleOpen(true);
          }}
          onReschedule={(i) => setRescheduleTarget(i)}
          onCancel={(i) => setCancelTarget(i)}
          onSendInvite={handleSendInvite}
          onView={(i) => setViewTarget(i)}
        />
      )}

      {/* REPORTS TAB */}
      {activeTab === 'reports' && <InterviewReportsTab interviews={state.interviews} />}

      {/* REMINDERS & NOTIFICATIONS TAB */}
      {activeTab === 'reminders' && (
        <InterviewRemindersTab
          reminders={state.reminders}
          notifications={state.notifications}
          onToggleReminder={(id, field) => {
            setState((prev) => ({
              ...prev,
              reminders: prev.reminders.map((r) => (r.id === id ? {...r, [field]: !r[field]} : r)),
            }));
          }}
          onMarkAllRead={() => {
            setState((prev) => ({
              ...prev,
              notifications: prev.notifications.map((n) => ({...n, read: true})),
            }));
          }}
        />
      )}

      {/* ACTIVITY HISTORY TAB */}
      {activeTab === 'activity' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">
            Interview Activity &amp; Audit History ({state.activityLogs.length})
          </div>
          <div className="divide-y divide-slate-100">
            {state.activityLogs.map((log) => (
              <div key={log.id} className="px-4 py-3 flex flex-wrap items-start justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-blue-700 mr-2">{log.interviewCode}</span>
                  <span className="font-bold text-slate-800">{log.action}</span>
                  <p className="text-slate-600 mt-0.5">{log.details}</p>
                </div>
                <div className="text-right text-[11px] text-slate-400 tabular-nums shrink-0">
                  <div>{log.by}</div>
                  <div>{log.timestamp}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SCHEMA & API TAB */}
      {activeTab === 'schema-api' && <InterviewSchemaApiTab />}

      {/* Modals */}
      {scheduleOpen && (
        <ScheduleInterviewModal
          key={schedulePrefill?.id || 'new-interview'}
          open={scheduleOpen}
          onClose={() => {
            setScheduleOpen(false);
            setSchedulePrefill(null);
          }}
          roundConfigs={state.roundConfigs}
          existingInterviews={state.interviews}
          prefill={schedulePrefill}
          onSave={handleSaveSchedule}
        />
      )}

      <ViewInterviewDetailsModal
        interview={viewTarget}
        onClose={() => setViewTarget(null)}
        onReschedule={(i) => setRescheduleTarget(i)}
        onCancel={(i) => setCancelTarget(i)}
        onFeedback={(i) => setFeedbackTarget(i)}
        onMoveNextRound={handleMoveNextRound}
        onConfirmSchedule={(i) => {
          setSchedulePrefill(i);
          setScheduleOpen(true);
        }}
      />

      {feedbackTarget && (
        <InterviewFeedbackModal
          key={feedbackTarget.id}
          interview={feedbackTarget}
          onClose={() => setFeedbackTarget(null)}
          onSubmit={handleSubmitFeedback}
        />
      )}

      {rescheduleTarget && (
        <RescheduleInterviewModal
          key={rescheduleTarget.id}
          interview={rescheduleTarget}
          existingInterviews={state.interviews}
          onClose={() => setRescheduleTarget(null)}
          onConfirm={handleReschedule}
        />
      )}

      {cancelTarget && (
        <CancelInterviewModal
          key={cancelTarget.id}
          interview={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onConfirm={handleCancel}
        />
      )}
    </div>
  );
}
