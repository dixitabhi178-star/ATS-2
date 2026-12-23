import React, {useEffect, useMemo, useState} from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Database,
  DollarSign,
  Edit2,
  Eye,
  FileSignature,
  FileText,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CandidateResponseAction,
  JoiningStatus,
  OfferStatus,
  PaymentStatus,
  PlacementDocument,
  PlacementLifecycleStatus,
  PlacementManagementState,
  PlacementRecord,
  PlacementTabId,
  ReplacementStatus,
  SelectedCandidateRecord,
  VerificationChecklist,
  VerificationStatus,
} from '../../types/placementManagement';
import {InterviewManagementState} from '../../types/interviewManagement';
import {
  INITIAL_PLACEMENT_STATE,
  OFFER_STATUS_LIST,
  PLACEMENT_LIFECYCLE_STATUSES,
} from '../../data/placementManagementDefaults';
import {useAts} from '../../context/AtsContext';
import {PageHeader} from '../shared/UIPrimitives';
import {
  CreatePlacementModal,
  CreatePlacementPayload,
  formatMoney,
  JoiningVerificationModal,
  OfferLetterModal,
  PlacementBadge,
  ViewPlacementModal,
} from './placements/PlacementModals';
import {
  PlacementAlertsActivityTab,
  PlacementDocumentsTab,
  PlacementReplacementsTab,
  PlacementReportsTab,
  PlacementRevenueTab,
  PlacementSchemaApiTab,
} from './placements/PlacementAnalyticsTabs';

const STORAGE_KEY = 'careerbridge_placement_mgmt_v1';
const INTERVIEW_STORAGE_KEY = 'careerbridge_interview_mgmt_v1';

function nowStamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 8)}`;
}

function loadState(): PlacementManagementState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlacementManagementState;
      if (Array.isArray(parsed.placements) && Array.isArray(parsed.selectedCandidates)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to initial defaults
  }
  return INITIAL_PLACEMENT_STATE;
}

const TABS: {id: PlacementTabId; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'selected', label: 'Selected Candidates', icon: UserCheck},
  {id: 'all', label: 'All Placements', icon: Users},
  {id: 'offers', label: 'Offers & Approvals', icon: FileSignature},
  {id: 'joining', label: 'Joining & Verification', icon: ClipboardCheck},
  {id: 'revenue', label: 'Revenue', icon: DollarSign},
  {id: 'replacements', label: 'Replacements', icon: RefreshCw},
  {id: 'documents', label: 'Documents', icon: FileText},
  {id: 'reports', label: 'Reports', icon: BarChart3},
  {id: 'alerts', label: 'Alerts & Activity', icon: Bell},
  {id: 'schema-api', label: 'Schema & API', icon: Database},
];

export function PlacementManagementHub({
  initialTab = 'overview',
  hideTabBar = false,
}: {
  initialTab?: PlacementTabId;
  hideTabBar?: boolean;
} = {}) {
  const {placements: atsPlacements, updatePlacement: updateAtsPlacement, addApprovalRequest, notify, currentUser} = useAts();
  const [state, setState] = useState<PlacementManagementState>(() => loadState());
  const [activeTab, setActiveTab] = useState<PlacementTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedPrefill, setSelectedPrefill] = useState<SelectedCandidateRecord | null>(null);
  const [editPrefill, setEditPrefill] = useState<PlacementRecord | null>(null);
  const [viewTarget, setViewTarget] = useState<PlacementRecord | null>(null);
  const [offerTarget, setOfferTarget] = useState<PlacementRecord | null>(null);
  const [joiningTarget, setJoiningTarget] = useState<PlacementRecord | null>(null);
  const [selectedViewTarget, setSelectedViewTarget] = useState<SelectedCandidateRecord | null>(null);

  // Filters for All Placements tab (10 filters)
  const [fCode, setFCode] = useState('');
  const [fCandidate, setFCandidate] = useState('');
  const [fClient, setFClient] = useState('All');
  const [fRecruiter, setFRecruiter] = useState('All');
  const [fSales, setFSales] = useState('All');
  const [fManager, setFManager] = useState('All');
  const [fOfferStatus, setFOfferStatus] = useState<'All' | OfferStatus>('All');
  const [fJoiningStatus, setFJoiningStatus] = useState<'All' | JoiningStatus>('All');
  const [fStatus, setFStatus] = useState<'All' | PlacementLifecycleStatus>('All');
  const [fDateFrom, setFDateFrom] = useState('');
  const [fDateTo, setFDateTo] = useState('');

  // Quick sub-filter for Offers tab
  const [offerSubFilter, setOfferSubFilter] = useState<'All' | 'Pending Approval' | 'Accepted' | 'Rejected' | 'Released'>('All');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  const actor = currentUser?.name || 'Admin';
  const todayStr = new Date().toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);
  const weekAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().slice(0, 10);
  }, []);

  const syncFromInterviews = (silent = false) => {
    try {
      const raw = localStorage.getItem(INTERVIEW_STORAGE_KEY);
      if (!raw) return;
      const intState = JSON.parse(raw) as InterviewManagementState;
      const selected = (intState.interviews || []).filter((i) => i.status === 'Selected');
      if (selected.length === 0) {
        if (!silent) notify('No selected candidates found in Interview Management.', 'info');
        return;
      }
      let added = 0;
      setState((prev) => {
        const knownKeys = new Set([
          ...prev.selectedCandidates.map((s) => `${s.candidateId}|${s.jobId}`),
          ...prev.placements.map((p) => `${p.candidateId}|${p.jobId}`),
        ]);
        const newItems: SelectedCandidateRecord[] = [];
        selected.forEach((i) => {
          const key = `${i.candidateId}|${i.jobId}`;
          if (knownKeys.has(key)) return;
          knownKeys.add(key);
          added += 1;
          newItems.push({
            id: `sel-sync-${i.id}`,
            candidateId: i.candidateId,
            candidateName: i.candidateName,
            email: i.candidateEmail,
            phone: i.candidatePhone,
            currentLocation: 'Remote / US',
            resumeFile: i.resumeFile,
            totalExperience: i.experienceYears,
            currentEmployer: 'From Interview Pipeline',
            jobId: i.jobId,
            jobTitle: i.jobTitle,
            department: 'Engineering',
            jobLocation: i.location || 'Remote',
            employmentType: 'Full-Time',
            workMode: 'Hybrid',
            openings: 1,
            clientName: i.clientName,
            recruiter: i.recruiter,
            salesExecutive: 'Sales Executive A',
            placementManager: 'Priya Menon',
            finalInterviewDate: i.interviewDate || todayStr,
            selectionStatus: 'Selected',
            interviewHistorySummary: `Selected in ${i.roundName}${i.feedback ? ` · Rating ${i.feedback.overallRating}/5` : ''}`,
            source: 'Interview Sync',
          });
        });
        if (!newItems.length) return prev;
        return {...prev, selectedCandidates: [...newItems, ...prev.selectedCandidates]};
      });
      if (!silent) {
        notify(
          added > 0
            ? `Synced ${added} selected candidate(s) from Interview Management.`
            : 'All selected candidates from Interview Management are already synced.',
          'success'
        );
      }
    } catch {
      if (!silent) notify('Unable to read Interview Management data.', 'warning');
    }
  };

  useEffect(() => {
    syncFromInterviews(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nextPlacementCode = useMemo(() => {
    const maxNum = state.placements.reduce((m, p) => Math.max(m, Number(p.placementCode.replace(/\D/g, '')) || 0), 0);
    return `PLC-${String(maxNum + 1).padStart(3, '0')}`;
  }, [state.placements]);

  const kpis = useMemo(() => {
    const list = state.placements;
    return [
      {label: 'Total Placements', value: list.length, tone: 'text-slate-900'},
      {label: 'Placements Today', value: list.filter((p) => p.createdAt.startsWith(todayStr)).length, tone: 'text-blue-700'},
      {label: 'Placements This Week', value: list.filter((p) => p.createdAt.slice(0, 10) >= weekAgoStr).length, tone: 'text-blue-700'},
      {label: 'Placements This Month', value: list.filter((p) => p.createdAt.startsWith(monthPrefix)).length, tone: 'text-indigo-700'},
      {label: 'Pending Offers', value: list.filter((p) => ['Draft', 'Pending Approval'].includes(p.offer.offerStatus)).length, tone: 'text-amber-700'},
      {label: 'Offers Released', value: list.filter((p) => ['Released', 'Accepted', 'Rejected'].includes(p.offer.offerStatus)).length, tone: 'text-blue-700'},
      {label: 'Offers Accepted', value: list.filter((p) => p.offer.offerStatus === 'Accepted').length, tone: 'text-emerald-700'},
      {label: 'Offers Rejected', value: list.filter((p) => p.offer.offerStatus === 'Rejected').length, tone: 'text-rose-700'},
      {label: 'Joining Pending', value: list.filter((p) => ['Joining Pending', 'Joining Confirmed', 'Joining Rescheduled'].includes(p.joining.joiningStatus) && p.offer.offerStatus === 'Accepted').length, tone: 'text-amber-700'},
      {label: 'Candidates Joined', value: list.filter((p) => p.joining.joiningStatus === 'Joined').length, tone: 'text-emerald-700'},
      {label: 'Successful Placements', value: list.filter((p) => p.placementStatus === 'Completed').length, tone: 'text-emerald-700'},
      {label: 'Cancelled Placements', value: list.filter((p) => ['Cancelled', 'Did Not Join', 'Offer Rejected'].includes(p.placementStatus)).length, tone: 'text-rose-700'},
    ];
  }, [state.placements, todayStr, weekAgoStr, monthPrefix]);

  const clients = useMemo(() => Array.from(new Set(state.placements.map((p) => p.clientName))).sort(), [state.placements]);
  const recruiters = useMemo(() => Array.from(new Set(state.placements.map((p) => p.recruiter))).sort(), [state.placements]);
  const salesExecs = useMemo(() => Array.from(new Set(state.placements.map((p) => p.salesExecutive))).sort(), [state.placements]);
  const managers = useMemo(() => Array.from(new Set(state.placements.map((p) => p.placementManager))).sort(), [state.placements]);

  const filteredPlacements = useMemo(() => {
    return state.placements.filter((p) => {
      if (fCode.trim() && !p.placementCode.toLowerCase().includes(fCode.toLowerCase())) return false;
      if (fCandidate.trim() && !p.candidateName.toLowerCase().includes(fCandidate.toLowerCase()) && !p.candidateId.toLowerCase().includes(fCandidate.toLowerCase())) return false;
      if (fClient !== 'All' && p.clientName !== fClient) return false;
      if (fRecruiter !== 'All' && p.recruiter !== fRecruiter) return false;
      if (fSales !== 'All' && p.salesExecutive !== fSales) return false;
      if (fManager !== 'All' && p.placementManager !== fManager) return false;
      if (fOfferStatus !== 'All' && p.offer.offerStatus !== fOfferStatus) return false;
      if (fJoiningStatus !== 'All' && p.joining.joiningStatus !== fJoiningStatus) return false;
      if (fStatus !== 'All' && p.placementStatus !== fStatus) return false;
      if (fDateFrom && p.joining.expectedJoiningDate < fDateFrom) return false;
      if (fDateTo && p.joining.expectedJoiningDate > fDateTo) return false;
      return true;
    });
  }, [state.placements, fCode, fCandidate, fClient, fRecruiter, fSales, fManager, fOfferStatus, fJoiningStatus, fStatus, fDateFrom, fDateTo]);

  const jobStats = useMemo(() => {
    const map = new Map<string, {job: string; client: string; count: number; completed: number}>();
    state.placements.forEach((p) => {
      const k = `${p.jobId}`;
      const e = map.get(k) || {job: `${p.jobId} · ${p.jobTitle}`, client: p.clientName, count: 0, completed: 0};
      e.count += 1;
      if (p.placementStatus === 'Completed') e.completed += 1;
      map.set(k, e);
    });
    return Array.from(map.values());
  }, [state.placements]);

  const monthlySeries = useMemo(() => {
    const labels = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return labels.map((label, idx) => ({
      label,
      count: idx === 5 ? state.placements.length : Math.max(1, (idx % 3) + 2),
    }));
  }, [state.placements.length]);

  const maxMonthly = Math.max(1, ...monthlySeries.map((m) => m.count));

  const appendLog = (
    prev: PlacementManagementState,
    placementCode: string,
    candidateId: string,
    activityType: string,
    previousStatus: string,
    newStatus: string,
    remarks: string,
    ts: string
  ) => ({
    id: `pa-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    activityId: `ACT-${302 + prev.activityLogs.length}`,
    placementCode,
    candidateId,
    activityType,
    previousStatus,
    newStatus,
    updatedBy: actor,
    remarks,
    timestamp: ts,
  });

  const handleSavePlacement = (payload: CreatePlacementPayload) => {
    const ts = nowStamp();
    const calcFee =
      payload.feeType === 'Percentage of Annual Salary'
        ? Math.round((payload.offeredSalary * payload.feePercentOrUnits) / 100)
        : Math.round(payload.feePercentOrUnits || 15000);

    setState((prev) => {
      if (payload.existingId) {
        const existing = prev.placements.find((p) => p.id === payload.existingId);
        if (!existing) return prev;
        const updated = prev.placements.map((p) =>
          p.id === payload.existingId
            ? {
                ...p,
                candidateName: payload.candidateName,
                email: payload.email,
                phone: payload.phone,
                currentLocation: payload.currentLocation,
                resumeFile: payload.resumeFile,
                totalExperience: payload.totalExperience,
                currentEmployer: payload.currentEmployer,
                jobTitle: payload.jobTitle,
                clientName: payload.clientName,
                department: payload.department,
                jobLocation: payload.jobLocation,
                employmentType: payload.employmentType,
                workMode: payload.workMode,
                openings: payload.openings,
                recruiter: payload.recruiter,
                placementManager: payload.placementManager,
                selectionDate: payload.selectionDate,
                placementStatus: payload.placementStatus,
                offer: {
                  ...p.offer,
                  offeredDesignation: payload.offeredDesignation,
                  offeredSalary: payload.offeredSalary,
                  currency: payload.currency,
                  salaryType: payload.salaryType,
                  joiningBonus: payload.joiningBonus,
                  benefits: payload.benefits,
                  offerDate: payload.offerDate,
                  offerExpiryDate: payload.offerExpiryDate,
                  offerLetterFile: payload.offerLetterFile || p.offer.offerLetterFile,
                },
                joining: {
                  ...p.joining,
                  expectedJoiningDate: payload.expectedJoiningDate,
                  actualJoiningDate: payload.actualJoiningDate,
                },
                revenue: {
                  ...p.revenue,
                  feeType: payload.feeType,
                  feePercentOrUnits: payload.feePercentOrUnits,
                  recruitmentFee: calcFee,
                },
                updatedAt: ts,
              }
            : p
        );
        return {
          ...prev,
          placements: updated,
          activityLogs: [
            appendLog(prev, existing.placementCode, existing.candidateId, 'Placement Updated', existing.placementStatus, payload.placementStatus, 'Placement details updated.', ts),
            ...prev.activityLogs,
          ],
        };
      }

      const code = nextPlacementCode;
      const offerId = `OFR-${107 + prev.placements.length}`;
      const newPlacement: PlacementRecord = {
        id: `plc-${Date.now()}`,
        placementCode: code,
        candidateId: payload.candidateId,
        candidateName: payload.candidateName,
        email: payload.email,
        phone: payload.phone,
        currentLocation: payload.currentLocation,
        resumeFile: payload.resumeFile,
        totalExperience: payload.totalExperience,
        currentEmployer: payload.currentEmployer,
        jobId: payload.jobId,
        jobTitle: payload.jobTitle,
        clientName: payload.clientName,
        department: payload.department,
        jobLocation: payload.jobLocation,
        employmentType: payload.employmentType,
        workMode: payload.workMode,
        openings: payload.openings,
        recruiter: payload.recruiter,
        salesExecutive: payload.salesExecutive,
        placementManager: payload.placementManager,
        selectionDate: payload.selectionDate,
        placementStatus: payload.asDraft ? 'Offer Pending' : payload.placementStatus,
        offer: {
          offerId,
          offeredDesignation: payload.offeredDesignation,
          offeredSalary: payload.offeredSalary,
          currency: payload.currency,
          salaryType: payload.salaryType,
          joiningBonus: payload.joiningBonus,
          benefits: payload.benefits,
          offerDate: payload.offerDate,
          offerExpiryDate: payload.offerExpiryDate,
          offerLetterFile: payload.offerLetterFile,
          offerStatus: 'Draft',
          approval: {createdBy: actor},
        },
        joining: {
          expectedJoiningDate: payload.expectedJoiningDate,
          actualJoiningDate: payload.actualJoiningDate,
          joiningStatus: 'Joining Pending',
          hrContactPerson: 'Client HR',
          verificationStatus: 'Pending Verification',
          checklist: {
            candidateJoinedCompany: false,
            clientHrConfirmed: false,
            joiningDateVerified: false,
            employmentDetailsVerified: false,
            confirmationDocUploaded: false,
            recruiterInformed: false,
            placementManagerApproved: false,
          },
        },
        revenue: {
          feeType: payload.feeType,
          feePercentOrUnits: payload.feePercentOrUnits,
          recruitmentFee: calcFee,
          paymentStatus: 'Not Invoiced',
          amountPaid: 0,
        },
        replacement: {
          guaranteePeriodDays: 90,
          status: 'Not Applicable',
        },
        createdAt: ts,
        updatedAt: ts,
      };
      return {
        ...prev,
        placements: [newPlacement, ...prev.placements],
        selectedCandidates: payload.selectedSourceId
          ? prev.selectedCandidates.map((s) =>
              s.id === payload.selectedSourceId ? {...s, selectionStatus: 'Placement Created'} : s
            )
          : prev.selectedCandidates,
        notifications: [
          {
            id: `pn-${Date.now()}`,
            event: 'Placement Created',
            recipient: 'Placement Manager',
            placementCode: code,
            message: `${newPlacement.candidateName} placement created for ${newPlacement.jobTitle} (${newPlacement.clientName}).`,
            timestamp: ts,
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          appendLog(prev, code, newPlacement.candidateId, 'Placement Created', 'Selected', newPlacement.placementStatus, `Sales attribution locked to ${newPlacement.salesExecutive}.`, ts),
          ...prev.activityLogs,
        ],
      };
    });

    notify(payload.existingId ? 'Placement updated.' : 'Placement record created.', 'success');
  };

  const handleUpdateOffer = (
    placementId: string,
    upd: {
      offerStatus: OfferStatus;
      offerLetterFile?: string;
      approvalRemarks?: string;
      responseAction?: CandidateResponseAction;
      rejectionReason?: string;
      candidateRemarks?: string;
      note: string;
    }
  ) => {
    const ts = nowStamp();
    setState((prev) => {
      const target = prev.placements.find((p) => p.id === placementId);
      if (!target) return prev;
      let nextPlacementStatus = target.placementStatus;
      let nextJoiningStatus = target.joining.joiningStatus;
      if (upd.offerStatus === 'Pending Approval') nextPlacementStatus = 'Offer Approval';
      if (upd.offerStatus === 'Released') nextPlacementStatus = 'Offer Released';
      if (upd.offerStatus === 'Accepted') {
        nextPlacementStatus = 'Joining Pending';
        nextJoiningStatus = 'Joining Pending';
      }
      if (upd.offerStatus === 'Rejected') {
        nextPlacementStatus = 'Offer Rejected';
        nextJoiningStatus = 'Joining Cancelled';
      }

      const updated = prev.placements.map((p) =>
        p.id === placementId
          ? {
              ...p,
              placementStatus: nextPlacementStatus,
              offer: {
                ...p.offer,
                offerStatus: upd.offerStatus,
                offerLetterFile: upd.offerLetterFile ?? p.offer.offerLetterFile,
                approval: {
                  ...p.offer.approval,
                  approvedBy: upd.offerStatus === 'Approved' ? actor : p.offer.approval.approvedBy,
                  approvalDate: upd.offerStatus === 'Approved' ? todayStr : p.offer.approval.approvalDate,
                  approvalRemarks: upd.approvalRemarks ?? p.offer.approval.approvalRemarks,
                  decision: upd.offerStatus === 'Approved' ? 'Approved' : p.offer.approval.decision,
                },
                response: upd.responseAction
                  ? {
                      candidateId: p.candidateId,
                      offerId: p.offer.offerId,
                      responseDate: todayStr,
                      responseStatus: upd.responseAction,
                      rejectionReason: upd.rejectionReason,
                      candidateRemarks: upd.candidateRemarks,
                    }
                  : p.offer.response,
              },
              joining: {
                ...p.joining,
                joiningStatus: nextJoiningStatus,
                acceptanceDate: upd.offerStatus === 'Accepted' ? todayStr : p.joining.acceptanceDate,
              },
              updatedAt: ts,
            }
          : p
      );

      return {
        ...prev,
        placements: updated,
        notifications: [
          {
            id: `pn-${Date.now()}`,
            event: `Offer ${upd.offerStatus}`,
            recipient: upd.offerStatus === 'Released' ? 'Candidate' : 'Recruiter, Admin',
            placementCode: target.placementCode,
            message: `${target.candidateName} (${target.offer.offerId}): ${upd.note}`,
            timestamp: ts,
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          appendLog(prev, target.placementCode, target.candidateId, `Offer ${upd.offerStatus}`, target.placementStatus, nextPlacementStatus, upd.note, ts),
          ...prev.activityLogs,
        ],
      };
    });
    notify(upd.note, 'success');
  };

  const handleSaveJoining = (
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
  ) => {
    const ts = nowStamp();
    setState((prev) => {
      const target = prev.placements.find((p) => p.id === placementId);
      if (!target) return prev;
      let nextStatus = target.placementStatus;
      if (payload.verificationStatus === 'Verified') {
        nextStatus = 'Completed';
      } else if (payload.joiningStatus === 'Joined') {
        nextStatus = payload.verificationStatus === 'Under Review' ? 'Verification Pending' : 'Joined';
      } else if (payload.joiningStatus === 'Joining Confirmed') {
        nextStatus = 'Joining Confirmed';
      } else if (payload.joiningStatus === 'Did Not Join') {
        nextStatus = 'Did Not Join';
      } else if (payload.joiningStatus === 'Joining Cancelled') {
        nextStatus = 'Cancelled';
      }

      const guaranteeExpiry =
        payload.verificationStatus === 'Verified' && (payload.actualJoiningDate || payload.expectedJoiningDate)
          ? new Date(new Date(payload.actualJoiningDate || payload.expectedJoiningDate).getTime() + target.replacement.guaranteePeriodDays * 86400000)
              .toISOString()
              .slice(0, 10)
          : target.replacement.guaranteeExpiryDate;

      return {
        ...prev,
        placements: prev.placements.map((p) =>
          p.id === placementId
            ? {
                ...p,
                placementStatus: nextStatus,
                joining: {
                  ...p.joining,
                  expectedJoiningDate: payload.expectedJoiningDate,
                  actualJoiningDate: payload.actualJoiningDate,
                  joiningStatus: payload.joiningStatus,
                  hrContactPerson: payload.hrContactPerson,
                  joiningProofFile: payload.joiningProofFile ?? p.joining.joiningProofFile,
                  verificationStatus: payload.verificationStatus,
                  checklist: payload.checklist,
                },
                replacement: {
                  ...p.replacement,
                  guaranteeExpiryDate: guaranteeExpiry,
                  status: payload.verificationStatus === 'Verified' ? 'Active Guarantee' : p.replacement.status,
                },
                updatedAt: ts,
              }
            : p
        ),
        notifications: [
          {
            id: `pn-${Date.now()}`,
            event: payload.verificationStatus === 'Verified' ? 'Placement Verified' : 'Joining Updated',
            recipient: 'Placement Manager, Recruiter',
            placementCode: target.placementCode,
            message: `${target.candidateName}: ${payload.joiningStatus} · Verification ${payload.verificationStatus}.`,
            timestamp: ts,
            read: false,
          },
          ...prev.notifications,
        ],
        activityLogs: [
          appendLog(prev, target.placementCode, target.candidateId, payload.verificationStatus === 'Verified' ? 'Placement Verified' : 'Joining Updated', target.placementStatus, nextStatus, `Joining: ${payload.joiningStatus}, Verification: ${payload.verificationStatus}.`, ts),
          ...prev.activityLogs,
        ],
      };
    });
    notify(
      payload.verificationStatus === 'Verified'
        ? 'Placement verified and marked Completed!'
        : 'Joining & verification details saved.',
      'success'
    );
  };

  const handleStatusChange = (placementId: string, status: PlacementLifecycleStatus) => {
    const ts = nowStamp();
    setState((prev) => {
      const target = prev.placements.find((p) => p.id === placementId);
      if (!target) return prev;
      return {
        ...prev,
        placements: prev.placements.map((p) => (p.id === placementId ? {...p, placementStatus: status, updatedAt: ts} : p)),
        activityLogs: [
          appendLog(prev, target.placementCode, target.candidateId, 'Status Changed', target.placementStatus, status, 'Manual status update.', ts),
          ...prev.activityLogs,
        ],
      };
    });
    setViewTarget((prev) => (prev && prev.id === placementId ? {...prev, placementStatus: status} : prev));
    notify(`Placement status updated to ${status}.`, 'success');
  };

  const filteredOffers = useMemo(() => {
    if (offerSubFilter === 'All') return state.placements;
    return state.placements.filter((p) => p.offer.offerStatus === offerSubFilter);
  }, [state.placements, offerSubFilter]);

  const upcomingJoinings = useMemo(
    () =>
      state.placements
        .filter((p) => p.joining.joiningStatus !== 'Joined' && p.joining.joiningStatus !== 'Joining Cancelled' && p.joining.expectedJoiningDate >= todayStr)
        .sort((a, b) => a.joining.expectedJoiningDate.localeCompare(b.joining.expectedJoiningDate))
        .slice(0, 5),
    [state.placements, todayStr]
  );

  const pendingApprovalsCount = state.placements.filter((p) => p.offer.offerStatus === 'Pending Approval').length;
  const totalFeePipeline = state.placements.reduce((s, p) => s + (p.revenue.paymentStatus !== 'Cancelled' ? p.revenue.recruitmentFee : 0), 0);
  const totalCollected = state.placements.reduce((s, p) => s + p.revenue.amountPaid, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        meta="Admin · Offers, Joining & Revenue"
        title="Placement Management"
        subtitle="End-to-end post-selection pipeline covering final selections, offer approvals, candidate responses, joining verification, recruitment revenue, and replacement guarantees."
        action={
          <button
            type="button"
            onClick={() => {
              setSelectedPrefill(null);
              setEditPrefill(null);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" /> Create Placement
          </button>
        }
      />

      {!hideTabBar && (
        <div className="bg-white border border-slate-200 rounded-xl px-2 flex overflow-x-auto gap-1">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
                {t.id === 'selected' && state.selectedCandidates.filter((s) => s.selectionStatus === 'Selected').length > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800 tabular-nums">
                    {state.selectedCandidates.filter((s) => s.selectionStatus === 'Selected').length}
                  </span>
                )}
                {t.id === 'offers' && pendingApprovalsCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded bg-amber-100 text-amber-800 tabular-nums">
                    {pendingApprovalsCount}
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
          {/* 12 KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {kpis.map((k) => (
              <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
                <div className={`text-2xl font-bold mt-1 tabular-nums ${k.tone}`}>{k.value}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Monthly Placement Graph */}
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold text-slate-800">Monthly Placement Graph</h3>
                <span className="text-[11px] text-slate-400">H2 Trend</span>
              </div>
              <div className="grid grid-cols-6 gap-4 items-end h-40 pt-4">
                {monthlySeries.map((m, idx) => (
                  <div key={m.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-semibold text-slate-600 tabular-nums">{m.count}</span>
                    <div className="w-full max-w-[44px] flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-md ${idx === 5 ? 'bg-blue-600' : 'bg-slate-200'}`}
                        style={{height: `${Math.max(12, Math.round((m.count / maxMonthly) * 100))}%`}}
                      />
                    </div>
                    <span className={`text-[11px] ${idx === 5 ? 'font-bold text-blue-700' : 'text-slate-500'}`}>{m.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Revenue Overview */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-slate-800">Placement Revenue Overview</h3>
                <div className="text-3xl font-bold text-slate-900 mt-3 tabular-nums">{formatMoney(totalFeePipeline)}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Total active placement fee value</div>
              </div>
              <div className="space-y-2 border-t border-slate-100 pt-3 text-xs">
                <div className="flex justify-between"><span className="text-slate-500">Collected</span><strong className="text-emerald-700 tabular-nums">{formatMoney(totalCollected)}</strong></div>
                <div className="flex justify-between"><span className="text-slate-500">Pending</span><strong className="text-amber-700 tabular-nums">{formatMoney(Math.max(0, totalFeePipeline - totalCollected))}</strong></div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Upcoming Joining Dates */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-600" /> Upcoming Joining Dates
              </div>
              <div className="divide-y divide-slate-100">
                {upcomingJoinings.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">No upcoming joinings.</div>
                ) : (
                  upcomingJoinings.map((p) => (
                    <div key={p.id} className="px-4 py-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-slate-800">{p.candidateName}</div>
                        <div className="text-[11px] text-slate-500">{p.jobTitle} · {p.clientName}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-blue-700 tabular-nums">{p.joining.expectedJoiningDate}</div>
                        <PlacementBadge label={p.joining.joiningStatus} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Job-Wise Placement Stats */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 text-xs font-bold text-slate-800">Job-Wise Placement Statistics</div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr><th className="py-2 px-4">Job</th><th className="py-2 px-3">Client</th><th className="py-2 px-3 text-right">Placed</th><th className="py-2 px-4 text-right">Done</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {jobStats.map((j) => (
                    <tr key={j.job}>
                      <td className="py-2 px-4 font-semibold text-slate-800">{j.job}</td>
                      <td className="py-2 px-3 text-slate-600">{j.client}</td>
                      <td className="py-2 px-3 text-right">{j.count}</td>
                      <td className="py-2 px-4 text-right text-emerald-700 font-semibold">{j.completed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Preserved ATS Synced Placement Records */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 font-bold text-xs text-slate-800">
              Synced ATS Placement Records ({atsPlacements.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-3 px-5">Candidate &amp; Code</th>
                    <th className="py-3 px-4">Client &amp; Role</th>
                    <th className="py-3 px-4">Start Date</th>
                    <th className="py-3 px-4">Margin</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {atsPlacements.length === 0 ? (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-400">No legacy ATS placements recorded yet.</td></tr>
                  ) : (
                    atsPlacements.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-5">
                          <div className="font-bold text-slate-900">{p.candidateName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{p.placementCode || p.id}</div>
                        </td>
                        <td className="py-3 px-4">{p.client} · {p.reqTitle}</td>
                        <td className="py-3 px-4 tabular-nums">{p.startDate}</td>
                        <td className="py-3 px-4 font-mono text-emerald-700 font-semibold">{formatMoney(p.totalProjectedMargin)}</td>
                        <td className="py-3 px-4">
                          <select
                            value={p.placementStatus || 'Active'}
                            onChange={(e) => updateAtsPlacement(p.id, {placementStatus: e.target.value as typeof p.placementStatus})}
                            className="px-2 py-1 text-[11px] border border-slate-200 rounded-lg bg-white"
                          >
                            <option value="Active">Active</option>
                            <option value="Completed">Completed</option>
                            <option value="Replaced">Replaced</option>
                            <option value="Backed Out">Backed Out</option>
                          </select>
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              addApprovalRequest({
                                activity: 'Placement Approval',
                                authority: 'Recruitment Manager',
                                requestedBy: actor,
                                targetLabel: `${p.candidateName} — ${p.client}`,
                              })
                            }
                            className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100"
                          >
                            Request Approval
                          </button>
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

      {/* SELECTED CANDIDATES TAB */}
      {activeTab === 'selected' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800">Selected Candidates (Interview Management → Final Selected)</h3>
              <p className="text-[11px] text-slate-500">Convert selected candidates directly into tracked placements with offer and joining workflows.</p>
            </div>
            <button
              type="button"
              onClick={() => syncFromInterviews(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync from Interviews
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[1040px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-3">Candidate ID</th>
                  <th className="py-2.5 px-3">Candidate Name</th>
                  <th className="py-2.5 px-3">Job ID</th>
                  <th className="py-2.5 px-3">Job Title</th>
                  <th className="py-2.5 px-3">Client Name</th>
                  <th className="py-2.5 px-3">Recruiter</th>
                  <th className="py-2.5 px-3">Sales Executive</th>
                  <th className="py-2.5 px-3">Final Interview Date</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.selectedCandidates.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{s.candidateId}</td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {s.candidateName}
                      {s.source === 'Interview Sync' && <div className="text-[10px] text-blue-600">Synced from Interviews</div>}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600">{s.jobId}</td>
                    <td className="py-2.5 px-3 text-slate-700">{s.jobTitle}</td>
                    <td className="py-2.5 px-3 text-slate-700">{s.clientName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{s.recruiter}</td>
                    <td className="py-2.5 px-3 text-slate-600">{s.salesExecutive}</td>
                    <td className="py-2.5 px-3 tabular-nums text-slate-700">{s.finalInterviewDate}</td>
                    <td className="py-2.5 px-3"><PlacementBadge label={s.selectionStatus} /></td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button type="button" onClick={() => setSelectedViewTarget(s)} className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-200 rounded hover:bg-slate-50">View</button>
                        {s.selectionStatus === 'Selected' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditPrefill(null);
                                setSelectedPrefill(s);
                                setCreateOpen(true);
                              }}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                              Create Placement
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  selectedCandidates: prev.selectedCandidates.map((x) => (x.id === s.id ? {...x, selectionStatus: 'On Hold'} : x)),
                                }))
                              }
                              className="px-2 py-1 text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 rounded hover:bg-amber-100"
                            >
                              Hold
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  selectedCandidates: prev.selectedCandidates.map((x) => (x.id === s.id ? {...x, selectionStatus: 'Rejected'} : x)),
                                }))
                              }
                              className="px-2 py-1 text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 rounded hover:bg-rose-100"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ALL PLACEMENTS TAB */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input value={fCode} onChange={(e) => setFCode(e.target.value)} placeholder="Placement ID..." className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg" />
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                <input value={fCandidate} onChange={(e) => setFCandidate(e.target.value)} placeholder="Candidate name/ID..." className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg" />
              </div>
              <select value={fClient} onChange={(e) => setFClient(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"><option value="All">All Clients</option>{clients.map((c) => <option key={c} value={c}>{c}</option>)}</select>
              <select value={fRecruiter} onChange={(e) => setFRecruiter(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"><option value="All">All Recruiters</option>{recruiters.map((r) => <option key={r} value={r}>{r}</option>)}</select>
              <select value={fSales} onChange={(e) => setFSales(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"><option value="All">All Sales Execs</option>{salesExecs.map((s) => <option key={s} value={s}>{s}</option>)}</select>
              <select value={fManager} onChange={(e) => setFManager(e.target.value)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"><option value="All">All Managers</option>{managers.map((m) => <option key={m} value={m}>{m}</option>)}</select>
              <select value={fOfferStatus} onChange={(e) => setFOfferStatus(e.target.value as 'All' | OfferStatus)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"><option value="All">All Offer Statuses</option>{OFFER_STATUS_LIST.map((o) => <option key={o} value={o}>{o}</option>)}</select>
              <select value={fJoiningStatus} onChange={(e) => setFJoiningStatus(e.target.value as 'All' | JoiningStatus)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"><option value="All">All Joining Statuses</option>{(['Joining Pending', 'Joining Confirmed', 'Joining Rescheduled', 'Joined', 'Did Not Join', 'Joining Cancelled'] as JoiningStatus[]).map((j) => <option key={j} value={j}>{j}</option>)}</select>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value as 'All' | PlacementLifecycleStatus)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"><option value="All">All Placement Statuses</option>{PLACEMENT_LIFECYCLE_STATUSES.map((s) => <option key={s.status} value={s.status}>{s.status}</option>)}</select>
              <div className="flex gap-1.5">
                <input type="date" value={fDateFrom} onChange={(e) => setFDateFrom(e.target.value)} className="w-1/2 px-2 py-1.5 text-[11px] border border-slate-200 rounded-lg tabular-nums" title="Joining from" />
                <input type="date" value={fDateTo} onChange={(e) => setFDateTo(e.target.value)} className="w-1/2 px-2 py-1.5 text-[11px] border border-slate-200 rounded-lg tabular-nums" title="Joining to" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[1080px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3">Placement ID</th>
                    <th className="py-2.5 px-3">Candidate ID</th>
                    <th className="py-2.5 px-3">Candidate Name</th>
                    <th className="py-2.5 px-3">Job Title</th>
                    <th className="py-2.5 px-3">Client Name</th>
                    <th className="py-2.5 px-3">Recruiter</th>
                    <th className="py-2.5 px-3">Sales Executive</th>
                    <th className="py-2.5 px-3 text-right">Offered Salary</th>
                    <th className="py-2.5 px-3">Joining Date</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPlacements.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-blue-700">{p.placementCode}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500">{p.candidateId}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{p.candidateName}</td>
                      <td className="py-2.5 px-3 text-slate-700">{p.jobTitle}</td>
                      <td className="py-2.5 px-3 text-slate-700">{p.clientName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{p.recruiter}</td>
                      <td className="py-2.5 px-3 text-slate-600">{p.salesExecutive}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatMoney(p.offer.offeredSalary, p.offer.currency)}</td>
                      <td className="py-2.5 px-3 tabular-nums text-slate-700">{p.joining.actualJoiningDate || p.joining.expectedJoiningDate}</td>
                      <td className="py-2.5 px-3"><PlacementBadge label={p.placementStatus} /></td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-1">
                          <button type="button" onClick={() => setViewTarget(p)} title="View Placement" className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><Eye className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => { setSelectedPrefill(null); setEditPrefill(p); setCreateOpen(true); }} title="Edit Placement" className="p-1.5 rounded hover:bg-slate-100 text-slate-600"><Edit2 className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => setOfferTarget(p)} title="Manage Offer" className="p-1.5 rounded hover:bg-blue-50 text-blue-600"><FileSignature className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => setJoiningTarget(p)} title="Joining & Verify" className="p-1.5 rounded hover:bg-emerald-50 text-emerald-600"><ClipboardCheck className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* OFFERS & APPROVALS TAB */}
      {activeTab === 'offers' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['All', 'Pending Approval', 'Released', 'Accepted', 'Rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOfferSubFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  offerSubFilter === st ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[960px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-4">Offer / Placement</th>
                    <th className="py-2.5 px-3">Candidate</th>
                    <th className="py-2.5 px-3">Client &amp; Role</th>
                    <th className="py-2.5 px-3 text-right">Offered Salary</th>
                    <th className="py-2.5 px-3">Offer / Expiry</th>
                    <th className="py-2.5 px-3">Offer Status</th>
                    <th className="py-2.5 px-3">Candidate Response</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOffers.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        <div className="font-semibold text-blue-700">{p.offer.offerId}</div>
                        <div className="text-slate-400">{p.placementCode}</div>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{p.candidateName}</td>
                      <td className="py-2.5 px-3 text-slate-700">{p.clientName} · {p.jobTitle}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatMoney(p.offer.offeredSalary, p.offer.currency)}</td>
                      <td className="py-2.5 px-3 tabular-nums text-[11px] text-slate-600">{p.offer.offerDate}<br />Exp: {p.offer.offerExpiryDate}</td>
                      <td className="py-2.5 px-3"><PlacementBadge label={p.offer.offerStatus} /></td>
                      <td className="py-2.5 px-3 text-[11px] text-slate-600">{p.offer.response?.responseStatus || 'Awaiting response'}</td>
                      <td className="py-2.5 px-4 text-right">
                        <button type="button" onClick={() => setOfferTarget(p)} className="px-3 py-1.5 text-[11px] font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                          Manage / Approve
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* JOINING & VERIFICATION TAB */}
      {activeTab === 'joining' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800">Candidate Joining Tracking &amp; 7-Point Verification</h3>
            <p className="text-[11px] text-slate-500">Track accepted offers through Day-1 onboarding. Verifying all checks automatically marks the placement as Completed.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[980px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-4">Placement ID</th>
                  <th className="py-2.5 px-3">Candidate / Client</th>
                  <th className="py-2.5 px-3">Expected / Actual</th>
                  <th className="py-2.5 px-3">HR Contact</th>
                  <th className="py-2.5 px-3">Joining Status</th>
                  <th className="py-2.5 px-3">Checklist</th>
                  <th className="py-2.5 px-3">Verification</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.placements.map((p) => {
                  const done = Object.values(p.joining.checklist).filter(Boolean).length;
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-4 font-mono text-[11px] font-semibold text-blue-700">{p.placementCode}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{p.candidateName}</div>
                        <div className="text-[11px] text-slate-500">{p.clientName} · {p.jobTitle}</div>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-[11px]">
                        <div>Exp: {p.joining.expectedJoiningDate}</div>
                        <div className="text-slate-500">Act: {p.joining.actualJoiningDate || '—'}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">{p.joining.hrContactPerson}</td>
                      <td className="py-2.5 px-3"><PlacementBadge label={p.joining.joiningStatus} /></td>
                      <td className="py-2.5 px-3 font-semibold tabular-nums text-slate-700">{done}/7</td>
                      <td className="py-2.5 px-3"><PlacementBadge label={p.joining.verificationStatus} /></td>
                      <td className="py-2.5 px-4 text-right">
                        <button type="button" onClick={() => setJoiningTarget(p)} className="inline-flex items-center gap-1 px-3 py-1.5 text-[11px] font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Update / Verify
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REVENUE TAB */}
      {activeTab === 'revenue' && (
        <PlacementRevenueTab
          placements={state.placements}
          onGenerateInvoice={(id) => {
            const ts = nowStamp();
            const invNum = `INV-2026-${Math.floor(100 + Math.random() * 899)}`;
            setState((prev) => ({
              ...prev,
              placements: prev.placements.map((p) =>
                p.id === id
                  ? {
                      ...p,
                      revenue: {
                        ...p.revenue,
                        invoiceNumber: invNum,
                        invoiceDate: todayStr,
                        paymentDueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                        paymentStatus: 'Invoice Generated',
                      },
                      updatedAt: ts,
                    }
                  : p
              ),
            }));
            notify(`Invoice ${invNum} generated.`, 'success');
          }}
          onUpdatePayment={(id, status: PaymentStatus, amountPaid) => {
            const ts = nowStamp();
            setState((prev) => ({
              ...prev,
              placements: prev.placements.map((p) =>
                p.id === id ? {...p, revenue: {...p.revenue, paymentStatus: status, amountPaid}, updatedAt: ts} : p
              ),
            }));
            notify(`Payment status updated to ${status}.`, 'success');
          }}
        />
      )}

      {/* REPLACEMENTS TAB */}
      {activeTab === 'replacements' && (
        <PlacementReplacementsTab
          placements={state.placements}
          onUpdateReplacement={(id, status: ReplacementStatus, reason) => {
            const ts = nowStamp();
            setState((prev) => ({
              ...prev,
              placements: prev.placements.map((p) =>
                p.id === id
                  ? {
                      ...p,
                      replacement: {
                        ...p.replacement,
                        status,
                        reason,
                        requestDate: status === 'Replacement Requested' ? todayStr : p.replacement.requestDate,
                      },
                      updatedAt: ts,
                    }
                  : p
              ),
            }));
            notify(`Replacement status updated to ${status}.`, 'success');
          }}
        />
      )}

      {/* DOCUMENTS TAB */}
      {activeTab === 'documents' && (
        <PlacementDocumentsTab
          placements={state.placements}
          documents={state.documents}
          onAddDocument={(doc: Omit<PlacementDocument, 'id' | 'uploadedAt'>) => {
            const ts = nowStamp();
            setState((prev) => ({
              ...prev,
              documents: [{...doc, id: `doc-${Date.now()}`, uploadedAt: ts}, ...prev.documents],
            }));
            notify('Document uploaded to placement vault.', 'success');
          }}
        />
      )}

      {/* REPORTS TAB */}
      {activeTab === 'reports' && <PlacementReportsTab placements={state.placements} />}

      {/* ALERTS & ACTIVITY TAB */}
      {activeTab === 'alerts' && (
        <PlacementAlertsActivityTab
          notifications={state.notifications}
          activityLogs={state.activityLogs}
          onMarkAllRead={() =>
            setState((prev) => ({...prev, notifications: prev.notifications.map((n) => ({...n, read: true}))}))
          }
        />
      )}

      {/* SCHEMA & API TAB */}
      {activeTab === 'schema-api' && <PlacementSchemaApiTab />}

      {/* Modals */}
      {createOpen && (
        <CreatePlacementModal
          key={editPrefill?.id || selectedPrefill?.id || 'new-placement'}
          open={createOpen}
          onClose={() => {
            setCreateOpen(false);
            setSelectedPrefill(null);
            setEditPrefill(null);
          }}
          selectedPrefill={selectedPrefill}
          editPrefill={editPrefill}
          nextCode={nextPlacementCode}
          onSave={handleSavePlacement}
        />
      )}

      <ViewPlacementModal
        placement={viewTarget}
        documents={state.documents}
        logs={state.activityLogs}
        onClose={() => setViewTarget(null)}
        onEdit={(p) => { setSelectedPrefill(null); setEditPrefill(p); setCreateOpen(true); }}
        onOpenOffer={(p) => setOfferTarget(p)}
        onOpenJoining={(p) => setJoiningTarget(p)}
        onStatusChange={handleStatusChange}
      />

      {offerTarget && (
        <OfferLetterModal
          key={offerTarget.id}
          placement={offerTarget}
          onClose={() => setOfferTarget(null)}
          onUpdateOffer={handleUpdateOffer}
        />
      )}

      {joiningTarget && (
        <JoiningVerificationModal
          key={joiningTarget.id}
          placement={joiningTarget}
          onClose={() => setJoiningTarget(null)}
          onSave={handleSaveJoining}
        />
      )}

      {selectedViewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setSelectedViewTarget(null)}
        >
          <div
            className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedViewTarget.candidateName}</h3>
                <p className="text-slate-500">{selectedViewTarget.candidateId} · {selectedViewTarget.jobTitle} at {selectedViewTarget.clientName}</p>
              </div>
              <PlacementBadge label={selectedViewTarget.selectionStatus} />
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
              <div><strong>Email:</strong> {selectedViewTarget.email} · <strong>Phone:</strong> {selectedViewTarget.phone}</div>
              <div><strong>Experience:</strong> {selectedViewTarget.totalExperience} · <strong>Location:</strong> {selectedViewTarget.currentLocation}</div>
              <div><strong>Recruiter:</strong> {selectedViewTarget.recruiter} · <strong>Sales Owner:</strong> {selectedViewTarget.salesExecutive}</div>
              <div><strong>Interview History:</strong> {selectedViewTarget.interviewHistorySummary}</div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setSelectedViewTarget(null)} className="px-3 py-1.5 border border-slate-200 rounded-lg font-semibold">Close</button>
              {selectedViewTarget.selectionStatus === 'Selected' && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedViewTarget;
                    setSelectedViewTarget(null);
                    setEditPrefill(null);
                    setSelectedPrefill(target);
                    setCreateOpen(true);
                  }}
                  className="px-3 py-1.5 bg-blue-600 text-white rounded-lg font-semibold"
                >
                  Create Placement
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
