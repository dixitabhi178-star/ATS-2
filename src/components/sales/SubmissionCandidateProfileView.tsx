import React, {useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  HelpCircle,
  History,
  MessageSquare,
  Send,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  CrmActivityItem,
  CrmAttachment,
  FinalDecisionOption,
  SubmissionRecord,
  SubmissionStatus,
} from '../../types/ats';
import {useAts} from '../../context/AtsContext';
import {
  FEEDBACK_OPTIONS,
  FEEDBACK_SOURCES,
  FEEDBACK_STAGES,
  FINAL_DECISION_OPTIONS,
  generateInterviewId,
  generateSubmissionId,
  getSubmissionStatusMeta,
  INFO_REQUEST_CATEGORIES,
  INTERVIEW_MODES,
  INTERVIEW_ROUNDS,
  nowDateTimeLabel,
  REJECTION_REASONS,
  TIMEZONE_OPTIONS,
} from '../../utils/submissionWorkflow';
import {exportCsv, Modal} from '../shared/UIPrimitives';

interface Props {
  submission: SubmissionRecord;
  onBack: () => void;
  initialAction?: 'approve' | 'history' | 'resume' | 'job' | 'candidate' | null;
}

type TabId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export function SubmissionCandidateProfileView({
  submission,
  onBack,
  initialAction = null,
}: Props) {
  const {
    candidates,
    requirements,
    interviews,
    offers,
    placements,
    contacts,
    updateSubmission,
    addInterview,
    addFollowUp,
    addOffer,
    recordDownload,
    pushNotification,
    currentUser,
    notify,
  } = useAts();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const feedbackFileRef = useRef<HTMLInputElement>(null);
  const decisionFileRef = useRef<HTMLInputElement>(null);
  const rejectFileRef = useRef<HTMLInputElement>(null);

  const candidate = candidates.find((c) => c.id === submission.candidateId);
  const req = requirements.find((r) => r.id === submission.reqId);
  const clientContacts = useMemo(() => {
    const word = submission.client.toLowerCase().split(' ')[0];
    const matches = contacts.filter((ct) => ct.company.toLowerCase().includes(word));
    return matches.length > 0 ? matches : contacts;
  }, [contacts, submission.client]);
  const clientContact = clientContacts[0];

  const linkedInterviews = useMemo(
    () =>
      interviews.filter(
        (i) =>
          i.candidateId === submission.candidateId &&
          (i.reqCode === submission.reqCode || i.client === submission.client)
      ),
    [interviews, submission.candidateId, submission.reqCode, submission.client]
  );

  const linkedOffers = useMemo(
    () =>
      offers.filter(
        (o) =>
          o.candidateId === submission.candidateId &&
          (o.reqCode === submission.reqCode || o.client === submission.client)
      ),
    [offers, submission.candidateId, submission.reqCode, submission.client]
  );

  const linkedPlacements = useMemo(
    () =>
      placements.filter(
        (p) =>
          p.candidateId === submission.candidateId &&
          (p.reqCode === submission.reqCode || p.client === submission.client)
      ),
    [placements, submission.candidateId, submission.reqCode, submission.client]
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const actorName = currentUser?.name || 'Sales Executive';
  const actorDesignation = currentUser?.role || 'Sales Executive';

  const initialTab: TabId =
    initialAction === 'history'
      ? 7
      : initialAction === 'resume'
      ? 6
      : initialAction === 'job'
      ? 5
      : 1;
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);

  // 1. Approve Candidate modal
  const [approveOpen, setApproveOpen] = useState(initialAction === 'approve');
  const [approveRemarks, setApproveRemarks] = useState(submission.submissionRemarks || '');
  const [approvePocName, setApprovePocName] = useState(
    submission.clientPocName || clientContact?.name || ''
  );
  const [approvePocEmail, setApprovePocEmail] = useState(
    submission.clientPocEmail || clientContact?.email || ''
  );
  const [approveConfirmStep, setApproveConfirmStep] = useState(false);

  // 1b. Submit to End Client modal
  const [endClientOpen, setEndClientOpen] = useState(false);
  const [endClientName, setEndClientName] = useState(
    submission.endClientName || ''
  );
  const [endClientPocName, setEndClientPocName] = useState(
    submission.endClientPocName || ''
  );
  const [endClientPocEmail, setEndClientPocEmail] = useState(
    submission.endClientPocEmail || ''
  );
  const [endClientRemarks, setEndClientRemarks] = useState(
    submission.endClientRemarks || ''
  );

  // 2. Schedule Client Interview modal
  const [schedOpen, setSchedOpen] = useState(false);
  const [schedRound, setSchedRound] = useState<string>(INTERVIEW_ROUNDS[1]);
  const [schedDate, setSchedDate] = useState(todayIso);
  const [schedTime, setSchedTime] = useState('10:30 AM');
  const [schedTimezone, setSchedTimezone] = useState<string>(TIMEZONE_OPTIONS[0]);
  const [schedMode, setSchedMode] = useState<'Online' | 'Telephone' | 'Face-to-face'>('Online');
  const [schedLink, setSchedLink] = useState('https://zoom.us/j/9948102211');
  const [schedInterviewer, setSchedInterviewer] = useState(
    clientContact?.name || req?.accountManager || 'Hiring Manager'
  );
  const [schedPoc, setSchedPoc] = useState(submission.clientPocName || clientContact?.name || '');
  const [schedInstructions, setSchedInstructions] = useState('');
  const [schedRemarks, setSchedRemarks] = useState('');

  // 3. Update Client Feedback modal
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [fbStage, setFbStage] = useState<string>(FEEDBACK_STAGES[1]);
  const [fbResult, setFbResult] = useState<string>(FEEDBACK_OPTIONS[0]);
  const [fbComments, setFbComments] = useState(submission.feedback || '');
  const [fbDate, setFbDate] = useState(todayIso);
  const [fbSource, setFbSource] = useState<string>(FEEDBACK_SOURCES[0]);
  const [fbDocs, setFbDocs] = useState<CrmAttachment[]>(submission.clientFeedbackDocs || []);
  const [fbRemarks, setFbRemarks] = useState('');
  const [fbNextFollowUp, setFbNextFollowUp] = useState(submission.nextFollowUpDate || '');

  // 4. Final Decision modal
  const [decisionOpen, setDecisionOpen] = useState(false);
  const [decisionValue, setDecisionValue] = useState<FinalDecisionOption>('Selected');
  const [decisionRemarks, setDecisionRemarks] = useState(submission.finalDecisionRemarks || '');
  const [decisionDate, setDecisionDate] = useState(todayIso);
  const [decisionSource, setDecisionSource] = useState<string>(FEEDBACK_SOURCES[0]);
  const [decisionDocs, setDecisionDocs] = useState<CrmAttachment[]>(
    submission.finalDecisionDocs || []
  );

  // 6. Request More Information modal
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoCategory, setInfoCategory] = useState<string>(INFO_REQUEST_CATEGORIES[0]);
  const [infoDetails, setInfoDetails] = useState('');
  const [infoReason, setInfoReason] = useState('');
  const [infoAssignedTo, setInfoAssignedTo] = useState(
    submission.recruiter || 'Recruitment Manager'
  );
  const [infoDeadline, setInfoDeadline] = useState(todayIso);
  const [infoRemarks, setInfoRemarks] = useState('');
  const [infoResponseNotes, setInfoResponseNotes] = useState('');

  // 7. Reject Candidate modal
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState<string>(REJECTION_REASONS[0]);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [rejectSource, setRejectSource] = useState<string>(FEEDBACK_SOURCES[0]);
  const [rejectDate, setRejectDate] = useState(todayIso);
  const [rejectDocs, setRejectDocs] = useState<CrmAttachment[]>(submission.rejectionDocs || []);

  const subCode = submission.submissionCode || submission.id;
  const fullName = candidate?.name || submission.candidateName;
  const email = candidate?.email || `${fullName.toLowerCase().replace(/\s+/g, '.')}@example.com`;
  const phone = candidate?.phone || '+1 (713) 555-0191';
  const location = submission.location || candidate?.location || req?.location || 'Houston, TX';
  const resumeFile =
    submission.resumeAttachment ||
    candidate?.resumeVersions[0]?.fileName ||
    `${fullName.replace(/\s+/g, '_')}_Resume.docx`;
  const statusMeta = getSubmissionStatusMeta(submission.status);

  const historyList: CrmActivityItem[] = submission.activityHistory || [
    {
      id: 'act-init',
      text: `Submission created and routed to Sales Team for ${submission.client}`,
      by: submission.recruiter,
      designation: 'Recruiter',
      category: 'Candidate Submission',
      currentStatus: statusMeta.value,
      at: submission.submittedAt,
    },
  ];

  const makeActivity = (
    text: string,
    opts?: {
      category?: string;
      previousStatus?: string;
      currentStatus?: string;
      remarks?: string;
      attachments?: string[];
    }
  ): CrmActivityItem => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text,
    by: actorName,
    designation: actorDesignation,
    category: opts?.category,
    previousStatus: opts?.previousStatus ?? statusMeta.value,
    currentStatus: opts?.currentStatus ?? statusMeta.value,
    remarks: opts?.remarks,
    attachments: opts?.attachments,
    at: nowDateTimeLabel(),
  });

  const appendAttachment = (
    fileList: FileList | null,
    typeLabel: string,
    setter: React.Dispatch<React.SetStateAction<CrmAttachment[]>>
  ) => {
    const f = fileList?.[0];
    if (!f) return;
    setter((prev) => [
      ...prev,
      {
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: f.name,
        type: typeLabel,
        uploadedAt: todayIso,
      },
    ]);
    notify(`Attached ${f.name}`, 'success');
  };

  const handleDownloadResume = () => {
    exportCsv(`${fullName.replace(/\s+/g, '_')}_resume.csv`, [
      {
        SubmissionID: subCode,
        Candidate: fullName,
        Email: email,
        Phone: phone,
        Location: location,
        JobTitle: submission.reqTitle,
        Client: submission.client,
        File: resumeFile,
      },
    ]);
    if (candidate) {
      recordDownload(candidate, resumeFile, 'DOCX');
    } else {
      notify(`Downloaded ${resumeFile}`, 'success');
    }
  };

  // 1. Approve Candidate (Submit to Client)
  const handleConfirmApprove = () => {
    const newCode =
      submission.submissionCode && submission.submissionCode.startsWith('SUB-')
        ? submission.submissionCode
        : generateSubmissionId();
    const stamp = nowDateTimeLabel();
    const remarksText = approveRemarks.trim() || 'Reviewed and approved for client submission.';
    const entry = makeActivity(
      `Approved & submitted to client ${submission.client} (ID: ${newCode})`,
      {
        category: 'Client Submission',
        previousStatus: statusMeta.value,
        currentStatus: 'Submitted to Client',
        remarks: remarksText,
        attachments: [resumeFile],
      }
    );

    updateSubmission(submission.id, {
      submissionCode: newCode,
      status: 'Submitted to Client',
      submittedBySales: actorName,
      submittedAtTime: stamp,
      approvedAt: stamp,
      clientPocName: approvePocName.trim() || clientContact?.name || 'Client POC',
      clientPocEmail: approvePocEmail.trim() || clientContact?.email || '',
      submissionRemarks: remarksText,
      activityHistory: [entry, ...historyList],
    });

    pushNotification(
      `Submitted to Client: ${fullName}`,
      `${newCode} approved by ${actorName} (Sales) and submitted to ${submission.client}. Notified ${submission.recruiter} and Recruitment Manager.`,
      'submission',
      'my-submissions'
    );

    setApproveConfirmStep(false);
    setApproveOpen(false);
    setActiveTab(7);
    notify(`${fullName} approved & submitted to client (${newCode})`, 'success');
  };

  // 1b. Submit to End Client
  const handleConfirmEndClientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEndClient = endClientName.trim();
    const endClientLabel = trimmedEndClient || submission.client || 'End Client';
    const newCode =
      submission.submissionCode && submission.submissionCode.startsWith('SUB-')
        ? submission.submissionCode
        : generateSubmissionId();
    const stamp = nowDateTimeLabel();
    const remarksText =
      endClientRemarks.trim() || `Profile submitted to end client${trimmedEndClient ? ` ${trimmedEndClient}` : ''}.`;
    const entry = makeActivity(
      trimmedEndClient
        ? `Submitted to End Client: ${trimmedEndClient} (ID: ${newCode})`
        : `Submitted to End Client (ID: ${newCode})`,
      {
        category: 'End Client Submission',
        previousStatus: statusMeta.value,
        currentStatus: 'Submitted to End Client',
        remarks: remarksText,
        attachments: [resumeFile],
      }
    );

    updateSubmission(submission.id, {
      submissionCode: newCode,
      status: 'Submitted to End Client',
      submittedBySales: actorName,
      endClientName: trimmedEndClient || undefined,
      endClientPocName: endClientPocName.trim() || undefined,
      endClientPocEmail: endClientPocEmail.trim() || undefined,
      endClientSubmittedAt: stamp,
      endClientRemarks: remarksText,
      activityHistory: [entry, ...historyList],
    });

    pushNotification(
      `Submitted to End Client: ${fullName}`,
      `${newCode} submitted to ${endClientLabel} by ${actorName}. Notified ${submission.recruiter} and Recruitment Manager.`,
      'submission',
      'my-submissions'
    );

    setEndClientOpen(false);
    setActiveTab(7);
    notify(
      trimmedEndClient
        ? `${fullName} submitted to end client (${trimmedEndClient})`
        : `${fullName} submitted to end client`,
      'success'
    );
  };

  // 2. Schedule Client Interview
  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const ivCode = generateInterviewId();
    const formatMap: Record<typeof schedMode, 'Zoom' | 'Phone' | 'Onsite'> = {
      Online: 'Zoom',
      Telephone: 'Phone',
      'Face-to-face': 'Onsite',
    };
    addInterview({
      id: `iv-${Date.now()}`,
      interviewCode: ivCode,
      candidateId: submission.candidateId,
      candidateName: fullName,
      reqCode: submission.reqCode,
      reqTitle: submission.reqTitle,
      client: submission.client,
      clientPocName: schedPoc || clientContact?.name || '',
      round: schedRound,
      date: schedDate,
      time: schedTime,
      timezone: schedTimezone,
      format: formatMap[schedMode],
      interviewMode: schedMode,
      meetingLink: schedLink,
      interviewer: schedInterviewer,
      recruiterName: submission.recruiter,
      assignedEmployee: actorName,
      instructions: schedInstructions,
      remarks: schedRemarks,
      status: 'Scheduled',
      outcome: 'Pending',
      feedback: schedRemarks || 'Scheduled from Sales All Submissions workflow.',
    });

    setSchedOpen(false);
    setActiveTab(7);
    notify(`Interview ${ivCode} scheduled & added to calendar`, 'success');
  };

  // 3. Update Client Feedback
  const handleSaveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    const comments = fbComments.trim();
    if (!comments) {
      notify('Please enter client feedback comments.', 'warning');
      return;
    }

    const derivedStatus: SubmissionStatus =
      fbResult === 'Rejected'
        ? 'Feedback Pending'
        : fbResult === 'On Hold'
        ? 'On Hold'
        : fbResult === 'More Information Required'
        ? 'Information Requested'
        : fbResult === 'Selected'
        ? 'Selected'
        : fbResult === 'Positive'
        ? 'Client Shortlisted'
        : 'Under Client Review';

    const entry = makeActivity(
      `Client feedback recorded (${fbStage} · ${fbResult} via ${fbSource})`,
      {
        category: 'Client Feedback',
        previousStatus: statusMeta.value,
        currentStatus: derivedStatus,
        remarks: `${comments}${fbRemarks.trim() ? ` | Remarks: ${fbRemarks.trim()}` : ''}`,
        attachments: fbDocs.map((d) => d.name),
      }
    );

    updateSubmission(submission.id, {
      status: derivedStatus,
      feedback: comments,
      clientFeedbackStage: fbStage,
      clientFeedbackResult: fbResult,
      clientFeedbackDate: fbDate,
      clientFeedbackSource: fbSource,
      clientFeedbackDocs: fbDocs,
      nextFollowUpDate: fbNextFollowUp || undefined,
      pendingVerificationType: 'feedback',
      activityHistory: [entry, ...historyList],
    });

    if (fbNextFollowUp) {
      addFollowUp({
        id: `fu-fb-${Date.now()}`,
        followUpCode: `FU-${Math.floor(1000 + Math.random() * 8999)}`,
        scope: 'Sales',
        title: `Feedback Follow-up: ${fullName} (${fbResult})`,
        person: clientContact?.name || submission.client,
        companyOrReq: `${submission.client} · ${submission.reqCode}`,
        dueDate: fbNextFollowUp,
        dueTime: '11:00 AM',
        priority: 'High',
        status: 'Pending',
        channel: fbSource === 'Phone call' ? 'Call' : fbSource === 'Meeting' ? 'Meeting' : 'Email',
        assignedTo: actorName,
        notes: comments,
      });
    }

    pushNotification(
      `Client Feedback Received: ${fullName}`,
      `${fbStage} — ${fbResult} via ${fbSource}. Pending Recruitment Team verification.`,
      'submission',
      'my-submissions'
    );

    setFeedbackOpen(false);
    setActiveTab(7);
    notify('Client feedback saved & Recruitment Team notified', 'success');
  };

  // 4. Final Decision
  const handleSaveDecision = (e: React.FormEvent) => {
    e.preventDefault();
    const remarks = decisionRemarks.trim();
    if (!remarks) {
      notify('Please enter client decision remarks.', 'warning');
      return;
    }

    const entry = makeActivity(
      `Final decision recorded: ${decisionValue} (awaiting recruitment verification)`,
      {
        category: 'Final Client Decision',
        previousStatus: statusMeta.value,
        currentStatus: statusMeta.value,
        remarks: `${remarks} | Source: ${decisionSource} | Date: ${decisionDate}`,
        attachments: decisionDocs.map((d) => d.name),
      }
    );

    updateSubmission(submission.id, {
      finalDecision: decisionValue,
      finalDecisionDate: decisionDate,
      finalDecisionSource: decisionSource,
      finalDecisionRemarks: remarks,
      finalDecisionDocs: decisionDocs,
      finalDecisionVerified: false,
      pendingVerificationType: 'final-decision',
      feedback: `Final Decision (${decisionValue}): ${remarks}`,
      activityHistory: [entry, ...historyList],
    });

    pushNotification(
      `Final Decision Received: ${fullName} (${decisionValue})`,
      `Recorded by ${actorName} for ${submission.client}. Awaiting verification from Recruitment Manager & ${submission.recruiter}.`,
      'submission',
      'my-submissions'
    );

    setDecisionOpen(false);
    setActiveTab(7);
    notify(`Final decision recorded — awaiting recruitment verification`, 'info');
  };

  const handleConfirmPendingVerification = () => {
    const kind = submission.pendingVerificationType;
    if (!kind) return;

    if (kind === 'feedback') {
      const entry = makeActivity('Recruitment Team verified client feedback update', {
        category: 'Recruitment Team Verification',
        previousStatus: statusMeta.value,
        currentStatus: statusMeta.value,
        remarks: submission.clientFeedbackResult || submission.feedback,
      });
      updateSubmission(submission.id, {
        pendingVerificationType: null,
        activityHistory: [entry, ...historyList],
      });
      notify('Client feedback verified & synced', 'success');
      return;
    }

    if (kind === 'rejection') {
      const entry = makeActivity(
        `Recruitment Team confirmed rejection: ${submission.rejectionReason || 'Client Rejected Profile'}`,
        {
          category: 'Recruitment Team Verification',
          previousStatus: statusMeta.value,
          currentStatus: 'Rejected',
          remarks: submission.rejectionReason,
        }
      );
      updateSubmission(submission.id, {
        status: 'Rejected',
        rejectionVerified: true,
        pendingVerificationType: null,
        activityHistory: [entry, ...historyList],
      });
      pushNotification(
        `Candidate Rejected: ${fullName}`,
        `Rejection confirmed for ${submission.reqCode} (${submission.client}). Reason: ${submission.rejectionReason || 'See history'}.`,
        'submission',
        'rejected-candidates'
      );
      notify(`${fullName} rejection confirmed`, 'warning');
      return;
    }

    if (kind === 'final-decision' && submission.finalDecision) {
      const d = submission.finalDecision;
      const nextStatus: SubmissionStatus =
        d === 'Selected'
          ? 'Selected'
          : d === 'Rejected'
          ? 'Rejected'
          : d === 'On Hold'
          ? 'On Hold'
          : d === 'More Information Required'
          ? 'Information Requested'
          : 'Interview Scheduled';

      const entry = makeActivity(
        `Recruitment Team confirmed final decision: ${d}`,
        {
          category: 'Recruitment Team Verification',
          previousStatus: statusMeta.value,
          currentStatus: nextStatus,
          remarks: submission.finalDecisionRemarks,
        }
      );

      updateSubmission(submission.id, {
        status: nextStatus,
        finalDecisionVerified: true,
        pendingVerificationType: null,
        activityHistory: [entry, ...historyList],
      });

      if (d === 'Selected') {
        const payNum = Number((submission.payRate || '80').replace(/[^0-9.]/g, '')) || 80;
        const billNum = Number((submission.billRate || '110').replace(/[^0-9.]/g, '')) || 110;
        addOffer({
          id: `off-${Date.now()}`,
          offerCode: `OFF-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
          candidateId: submission.candidateId,
          candidateName: fullName,
          reqCode: submission.reqCode,
          reqTitle: submission.reqTitle,
          client: submission.client,
          offeredPayRate: submission.payRate,
          billRate: submission.billRate,
          marginPerHour: Math.max(0, billNum - payNum),
          startDate: todayIso,
          status: 'Draft',
          approvalStatus: 'Pending Approval',
          candidateResponse: 'Awaiting',
          sentAt: todayIso,
          notes: submission.finalDecisionRemarks || 'Auto-created from verified Selected decision.',
        });
        pushNotification(
          `Candidate Selected: ${fullName}`,
          `Verified for ${submission.client} (${submission.reqCode}). Moved to Offer Management.`,
          'offer',
          'offered-candidates'
        );
      } else if (d === 'On Hold') {
        addFollowUp({
          id: `fu-hold-${Date.now()}`,
          followUpCode: `FU-${Math.floor(1000 + Math.random() * 8999)}`,
          scope: 'Sales',
          title: `On Hold Check-in: ${fullName}`,
          person: clientContact?.name || submission.client,
          companyOrReq: `${submission.client} · ${submission.reqCode}`,
          dueDate: todayIso,
          dueTime: '02:00 PM',
          priority: 'Medium',
          status: 'Pending',
          channel: 'Email',
          assignedTo: actorName,
          notes: submission.finalDecisionRemarks || 'Follow up on On Hold client decision.',
        });
      } else if (d === 'Rejected') {
        pushNotification(
          `Candidate Rejected: ${fullName}`,
          `Final decision confirmed as Rejected for ${submission.reqCode} (${submission.client}).`,
          'submission',
          'rejected-candidates'
        );
      } else if (d === 'Additional Interview Required') {
        setSchedOpen(true);
      } else if (d === 'More Information Required') {
        setInfoOpen(true);
      }

      notify(`Final decision "${d}" confirmed & routed`, 'success');
    }
  };

  // 6. Request More Information
  const handleSubmitInfoRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!infoDetails.trim() || !infoReason.trim()) {
      notify('Enter required information details and why it is needed.', 'warning');
      return;
    }

    const reqObj = {
      category: infoCategory,
      details: infoDetails.trim(),
      reason: infoReason.trim(),
      assignedTo: infoAssignedTo,
      deadline: infoDeadline,
      remarks: infoRemarks.trim(),
      status: 'Information Requested' as const,
      requestedBy: actorName,
      requestedAt: nowDateTimeLabel(),
    };

    const entry = makeActivity(
      `More information requested (${infoCategory}) — assigned to ${infoAssignedTo}`,
      {
        category: 'Information Request',
        previousStatus: statusMeta.value,
        currentStatus: 'Information Requested',
        remarks: `${infoDetails.trim()} | Reason: ${infoReason.trim()} | Deadline: ${infoDeadline}${infoRemarks.trim() ? ` | ${infoRemarks.trim()}` : ''}`,
      }
    );

    updateSubmission(submission.id, {
      status: 'Information Requested',
      infoRequest: reqObj,
      feedback: `Information Requested (${infoCategory}): ${infoDetails.trim()}`,
      activityHistory: [entry, ...historyList],
    });

    pushNotification(
      `More Information Requested: ${fullName}`,
      `${infoCategory} requested by ${actorName} (assigned to ${infoAssignedTo}, due ${infoDeadline}).`,
      'submission',
      'my-submissions'
    );

    setInfoDetails('');
    setInfoReason('');
    setInfoRemarks('');
    setInfoOpen(false);
    setActiveTab(7);
    notify(`Information request sent to ${infoAssignedTo}`, 'info');
  };

  const handleMarkInfoProvided = () => {
    if (!submission.infoRequest) return;
    const note = infoResponseNotes.trim() || 'Requested details updated on candidate profile.';
    const entry = makeActivity(
      `Requested information provided (${submission.infoRequest.category})`,
      {
        category: 'Information Provided',
        previousStatus: statusMeta.value,
        currentStatus: 'Information Provided',
        remarks: note,
      }
    );

    updateSubmission(submission.id, {
      status: 'Information Provided',
      infoRequest: {
        ...submission.infoRequest,
        status: 'Information Provided',
        responseNotes: note,
        providedAt: nowDateTimeLabel(),
      },
      activityHistory: [entry, ...historyList],
    });

    pushNotification(
      `Requested Information Provided: ${fullName}`,
      `${submission.infoRequest.category} updated for ${submission.reqCode}. Ready for Sales review.`,
      'submission',
      'all-submissions'
    );

    setInfoResponseNotes('');
    notify('Marked as Information Provided & Sales notified', 'success');
  };

  // 7. Reject Candidate
  const handleSubmitRejection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectRemarks.trim()) {
      notify('Please enter detailed rejection remarks.', 'warning');
      return;
    }

    const entry = makeActivity(
      `Rejection request submitted (${rejectReason}) — awaiting recruitment verification`,
      {
        category: 'Rejection Request',
        previousStatus: statusMeta.value,
        currentStatus: statusMeta.value,
        remarks: `${rejectRemarks.trim()} | Source: ${rejectSource} | Date: ${rejectDate}`,
        attachments: rejectDocs.map((d) => d.name),
      }
    );

    updateSubmission(submission.id, {
      rejectionReason: `${rejectReason}: ${rejectRemarks.trim()}`,
      rejectionSource: rejectSource,
      rejectionDate: rejectDate,
      rejectionDocs: rejectDocs,
      rejectionVerified: false,
      pendingVerificationType: 'rejection',
      feedback: `Rejection Pending Verification (${rejectReason}): ${rejectRemarks.trim()}`,
      activityHistory: [entry, ...historyList],
    });

    pushNotification(
      `Rejection Request Submitted: ${fullName}`,
      `Reason: ${rejectReason} (${submission.client}). Awaiting verification from Recruitment Manager & ${submission.recruiter}.`,
      'submission',
      'my-submissions'
    );

    setRejectRemarks('');
    setRejectOpen(false);
    setActiveTab(7);
    notify('Rejection request recorded — awaiting recruitment verification', 'warning');
  };

  const tabs: {id: TabId; label: string}[] = [
    {id: 1, label: '1. Personal Information'},
    {id: 2, label: '2. Professional Information'},
    {id: 3, label: '3. Visa & Availability'},
    {id: 4, label: '4. Compensation'},
    {id: 5, label: '5. Requirement & Feedback'},
    {id: 6, label: '6. Resume & Attachments'},
    {id: 7, label: `7. View History (${historyList.length})`},
  ];

  const supportingDocs = submission.supportingDocuments || candidate?.supportingDocuments || [];
  const allExtraDocs = [
    ...supportingDocs,
    ...(submission.clientFeedbackDocs || []),
    ...(submission.finalDecisionDocs || []),
    ...(submission.rejectionDocs || []),
  ];

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-4"
      onClick={onBack}
    >
      <div
        className="w-full max-w-6xl max-h-[92vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* DARK HEADER BAR */}
        <div className="bg-[#0B1224] px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300/90">
              <span>{subCode}</span>
              <span>·</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold border ${statusMeta.badgeClass}`}
              >
                {statusMeta.value}
              </span>
              <span>· Recruiter: {submission.recruiter}</span>
              {submission.submittedBySales && (
                <span>· Sales: {submission.submittedBySales}</span>
              )}
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5 truncate">
              {fullName} — {submission.reqTitle} ({submission.client})
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadResume}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download Resume
            </button>
            <button
              type="button"
              onClick={onBack}
              aria-label="Close submission details"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 7 HORIZONTAL TABS */}
        <div className="bg-white border-b border-slate-200 px-3 flex items-center overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-3.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-white">
          {/* Pending Verification Banner */}
          {submission.pendingVerificationType && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-amber-900 inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Awaiting Recruitment Team Verification (
                  {submission.pendingVerificationType === 'final-decision'
                    ? `Final Decision: ${submission.finalDecision}`
                    : submission.pendingVerificationType === 'rejection'
                    ? 'Rejection Request'
                    : 'Client Feedback'}
                  )
                </div>
                <div className="text-amber-800">
                  {submission.pendingVerificationType === 'final-decision'
                    ? submission.finalDecisionRemarks
                    : submission.pendingVerificationType === 'rejection'
                    ? submission.rejectionReason
                    : submission.feedback}
                </div>
              </div>
              <button
                type="button"
                onClick={handleConfirmPendingVerification}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold whitespace-nowrap shrink-0"
              >
                Confirm &amp; Update Status
              </button>
            </div>
          )}

          {/* Active Information Request Banner */}
          {submission.infoRequest?.status === 'Information Requested' && (
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-orange-900">
                  Information Requested: {submission.infoRequest.category} (Due:{' '}
                  {submission.infoRequest.deadline})
                </div>
                <span className="text-[11px] font-medium text-orange-700">
                  Assigned to {submission.infoRequest.assignedTo}
                </span>
              </div>
              <div className="text-orange-800">
                <span className="font-semibold">Needed:</span> {submission.infoRequest.details} ·{' '}
                <span className="font-semibold">Reason:</span> {submission.infoRequest.reason}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={infoResponseNotes}
                  onChange={(e) => setInfoResponseNotes(e.target.value)}
                  placeholder="Recruiter response / updated info notes..."
                  className="flex-1 px-3 py-2 border border-orange-200 rounded-xl bg-white"
                />
                <button
                  type="button"
                  onClick={handleMarkInfoProvided}
                  className="px-4 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-semibold whitespace-nowrap shrink-0"
                >
                  Mark Information Provided
                </button>
              </div>
            </div>
          )}

          {/* TAB CONTENT CARD */}
          <div className="border border-slate-200 rounded-2xl p-5 bg-white">
            {/* TAB 1: Personal Information */}
            {activeTab === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-5 text-xs">
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Full Name</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{fullName}</div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Email</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">{email}</div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Mobile Number</div>
                  <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">{phone}</div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Current Location</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{location}</div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Client Company</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{submission.client}</div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Client POC</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {submission.clientPocName || clientContact?.name || 'Not Assigned'}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Professional Information */}
            {activeTab === 2 && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Current Designation</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {candidate?.title || submission.reqTitle}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Current Company</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {candidate?.employmentHistory[0]?.company || 'Enterprise Consulting'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Total Experience</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {submission.experienceYears ?? candidate?.experienceYears ?? 5} Years
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <div className="text-[11px] text-slate-400">Education</div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5">
                      {submission.education ||
                        candidate?.educationLevel ||
                        (candidate?.education[0]
                          ? `${candidate.education[0].degree} — ${candidate.education[0].institution}`
                          : "Bachelor's in Computer Science")}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Source</div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5 uppercase">
                      {candidate?.boardSource || 'Dice'}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 mb-1.5">Technical Skills</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      submission.skills ||
                      candidate?.primarySkills || ['SQL', 'Business Analysis']
                    ).map((sk) => (
                      <span
                        key={sk}
                        className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: Visa & Availability */}
            {activeTab === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-5 text-xs">
                <div>
                  <div className="text-[11px] text-slate-400">Visa Status</div>
                  <div className="text-sm font-bold text-slate-900 mt-0.5">{submission.visa}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Last 4 Digits SSN</div>
                  <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                    {submission.ssnLast4 || candidate?.ssnLast4
                      ? `***-**-${submission.ssnLast4 || candidate?.ssnLast4}`
                      : 'Not Provided'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">MMDD (DOB)</div>
                  <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                    {submission.dobMmDd || candidate?.dobMmDd || 'Not Provided'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Notice Period / Availability</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {candidate?.availability || 'Immediate'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Relocation</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {candidate?.relocation || 'Open'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">RTR Consent</div>
                  <div className="text-sm font-bold text-emerald-700 mt-0.5">
                    {submission.rtrSigned ? 'Signed & Verified' : 'Pending'}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: Compensation */}
            {activeTab === 4 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-5 text-xs">
                <div>
                  <div className="text-[11px] text-slate-400">Pay Rate</div>
                  <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                    {submission.payRate}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Bill Rate</div>
                  <div className="text-sm font-bold font-mono text-indigo-600 mt-0.5">
                    {submission.billRate}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Expected Salary / Rate</div>
                  <div className="text-sm font-bold font-mono text-slate-900 mt-0.5">
                    {submission.expectedSalary || candidate?.expectedRate || submission.payRate}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Current Salary</div>
                  <div className="text-sm font-semibold font-mono text-slate-900 mt-0.5">
                    {candidate?.currentSalary || 'Not Provided'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Offered Salary</div>
                  <div className="text-sm font-semibold font-mono text-slate-900 mt-0.5">
                    {submission.offeredSalary || 'Pending Offer'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Employment Type</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {req?.employmentType || 'Contract (W2)'}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: Requirement & Feedback */}
            {activeTab === 5 && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-4">
                  <div>
                    <div className="text-[11px] text-slate-400">Requirement</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {submission.reqCode} · {submission.reqTitle}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Client Name &amp; POC</div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      {submission.client}
                      {submission.clientPocName ? ` (${submission.clientPocName})` : ''}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Current Status</div>
                    <div className="mt-1">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.value}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1">{statusMeta.description}</div>
                    </div>
                  </div>
                </div>
                {submission.submissionRemarks && (
                  <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3.5">
                    <div className="text-[11px] font-semibold text-emerald-800 mb-0.5">
                      Submission Approval Remarks ({submission.submittedBySales || actorName} ·{' '}
                      {submission.approvedAt || submission.submittedAt})
                    </div>
                    <div className="text-emerald-950">{submission.submissionRemarks}</div>
                  </div>
                )}
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-500">
                    Latest Client Feedback
                    {submission.clientFeedbackResult
                      ? ` · ${submission.clientFeedbackStage || ''} (${submission.clientFeedbackResult} via ${submission.clientFeedbackSource || 'Client'})`
                      : ''}
                  </div>
                  <div className="text-slate-800">{submission.feedback || 'No feedback yet.'}</div>
                  {submission.nextFollowUpDate && (
                    <div className="text-[11px] text-indigo-700 font-medium">
                      Next Follow-up: {submission.nextFollowUpDate}
                    </div>
                  )}
                  {submission.rejectionReason && (
                    <div className="text-rose-700 font-semibold mt-1">
                      Rejection Reason: {submission.rejectionReason}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 6: Resume & Attachments */}
            {activeTab === 6 && (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-slate-900 truncate">{resumeFile}</div>
                      <div className="text-[11px] text-slate-500">Primary Submission Resume</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        updateSubmission(submission.id, {resumeAttachment: f.name});
                        notify(`Attached ${f.name}`, 'success');
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100"
                    >
                      <Upload className="w-3.5 h-3.5" /> Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadResume}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </button>
                  </div>
                </div>
                {allExtraDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-emerald-600" />
                      <span className="font-mono font-semibold text-slate-800">{doc.name}</span>
                      <span className="text-[10px] text-slate-500">{doc.type}</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">{doc.uploadedAt}</span>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 7: Complete View History */}
            {activeTab === 7 && (
              <div className="space-y-5 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="text-[11px] text-slate-500">Interviews</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {linkedInterviews.length}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="text-[11px] text-slate-500">Offers</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {linkedOffers.length}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
                    <div className="text-[11px] text-slate-500">Placements</div>
                    <div className="text-lg font-bold text-slate-900 mt-0.5">
                      {linkedPlacements.length}
                    </div>
                  </div>
                </div>

                {linkedInterviews.length > 0 && (
                  <div>
                    <div className="font-bold text-slate-900 mb-2">
                      Scheduled Interviews ({linkedInterviews.length})
                    </div>
                    <div className="space-y-2">
                      {linkedInterviews.map((iv) => (
                        <div
                          key={iv.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-indigo-50/40 border border-indigo-100"
                        >
                          <div>
                            <div className="font-bold text-slate-900">
                              {iv.interviewCode ? `${iv.interviewCode} · ` : ''}
                              {iv.round}
                            </div>
                            <div className="text-slate-600">
                              {iv.date} · {iv.time}
                              {iv.timezone ? ` ${iv.timezone}` : ''} ·{' '}
                              {iv.interviewMode || iv.format} · Interviewer: {iv.interviewer}
                              {iv.clientPocName ? ` · POC: ${iv.clientPocName}` : ''}
                            </div>
                            {iv.instructions && (
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Instructions: {iv.instructions}
                              </div>
                            )}
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-indigo-200 text-indigo-700 font-semibold text-[11px]">
                            {iv.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="font-bold text-slate-900 mb-2">
                    Complete Activity &amp; Status History ({historyList.length})
                  </div>
                  <div className="space-y-2">
                    {historyList.map((act) => (
                      <div
                        key={act.id}
                        className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-semibold text-slate-900">
                            <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>{act.text}</span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-500">
                            {act.at}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 pl-5">
                          <span>
                            By: <strong className="text-slate-800">{act.by}</strong>
                            {act.designation ? ` (${act.designation})` : ''}
                          </span>
                          {act.category && (
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                              {act.category}
                            </span>
                          )}
                          {(act.previousStatus || act.currentStatus) && (
                            <span>
                              Status:{' '}
                              <span className="font-medium text-slate-700">
                                {act.previousStatus || '—'}
                              </span>{' '}
                              →{' '}
                              <span className="font-semibold text-indigo-700">
                                {act.currentStatus || '—'}
                              </span>
                            </span>
                          )}
                        </div>
                        {act.remarks && (
                          <div className="text-[11px] text-slate-600 pl-5">
                            Remarks: {act.remarks}
                          </div>
                        )}
                        {act.attachments && act.attachments.length > 0 && (
                          <div className="text-[11px] text-emerald-700 font-mono pl-5">
                            Attachments: {act.attachments.join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SALES PERSON ACTIONS PANEL */}
          <div className="border border-slate-200 rounded-2xl p-5 space-y-3 bg-white">
            <h3 className="text-sm font-bold text-slate-900">Sales Person Actions</h3>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setApproveConfirmStep(false);
                  setApproveOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                Approve Candidate (Submit to Client)
              </button>
              <button
                type="button"
                onClick={() => {
                  setEndClientName(submission.endClientName || '');
                  setEndClientPocName(submission.endClientPocName || '');
                  setEndClientPocEmail(submission.endClientPocEmail || '');
                  setEndClientRemarks(submission.endClientRemarks || '');
                  setEndClientOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Submit to End Client
              </button>
              <button
                type="button"
                onClick={() => setSchedOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Schedule Client Interview
              </button>
              <button
                type="button"
                onClick={() => {
                  setFbComments(submission.feedback || '');
                  setFeedbackOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Update Client Feedback
              </button>
              <button
                type="button"
                onClick={() => setDecisionOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Final Decision
              </button>
              <button
                type="button"
                onClick={() => setActiveTab(7)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <History className="w-3.5 h-3.5" />
                View History
              </button>
              <button
                type="button"
                onClick={() => setInfoOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Request More Information
              </button>
              <button
                type="button"
                onClick={() => setRejectOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <XCircle className="w-3.5 h-3.5" />
                Reject Candidate
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 1. APPROVE CANDIDATE (SUBMIT TO CLIENT) MODAL */}
      <Modal
        open={approveOpen}
        onClose={() => {
          setApproveConfirmStep(false);
          setApproveOpen(false);
        }}
        title={`Approve Candidate (Submit to Client) — ${fullName}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div>
              <span className="text-slate-400">Candidate:</span>{' '}
              <strong className="text-slate-900">{fullName}</strong>
            </div>
            <div>
              <span className="text-slate-400">Contact:</span>{' '}
              <span className="font-mono text-slate-800">{email} · {phone}</span>
            </div>
            <div>
              <span className="text-slate-400">Resume:</span>{' '}
              <span className="font-mono text-slate-800">{resumeFile}</span>
            </div>
            <div>
              <span className="text-slate-400">Experience:</span>{' '}
              <strong className="text-slate-900">
                {submission.experienceYears ?? candidate?.experienceYears ?? 5} years
              </strong>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-400">Skills:</span>{' '}
              <span className="text-slate-800">
                {(submission.skills || candidate?.primarySkills || []).join(', ') || 'Not listed'}
              </span>
            </div>
            <div>
              <span className="text-slate-400">Current / Expected Salary:</span>{' '}
              <span className="font-mono text-slate-800">
                {candidate?.currentSalary || 'N/A'} /{' '}
                {submission.expectedSalary || candidate?.expectedRate || submission.payRate}
              </span>
            </div>
            <div>
              <span className="text-slate-400">Notice Period / Availability:</span>{' '}
              <span className="text-slate-800">{candidate?.availability || 'Immediate'}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-400">Requirement &amp; Client:</span>{' '}
              <strong className="text-slate-900">
                {submission.reqCode} · {submission.reqTitle} ({submission.client})
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Client POC Name</span>
              <input
                value={approvePocName}
                onChange={(e) => setApprovePocName(e.target.value)}
                placeholder="Enter client POC name"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Client POC Email</span>
              <input
                value={approvePocEmail}
                onChange={(e) => setApprovePocEmail(e.target.value)}
                placeholder="poc@client.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Submission Remarks</span>
            <textarea
              rows={3}
              value={approveRemarks}
              onChange={(e) => setApproveRemarks(e.target.value)}
              placeholder="Add verification notes and highlights for the client..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>

          {approveConfirmStep && (
            <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 text-teal-900">
              Confirm submission of <strong>{fullName}</strong> to{' '}
              <strong>{submission.client}</strong>. Sales approval will be recorded, status
              will change to <strong>Submitted to Client</strong>, and notifications will be sent to{' '}
              <strong>{submission.recruiter}</strong> and the Recruitment Manager.
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setApproveConfirmStep(false);
                setApproveOpen(false);
              }}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold"
            >
              Cancel
            </button>
            {!approveConfirmStep ? (
              <button
                type="button"
                onClick={() => setApproveConfirmStep(true)}
                className="px-4 py-2 bg-teal-600 text-white rounded-xl font-semibold hover:bg-teal-700 transition-colors"
              >
                Approve Candidate (Submit to Client)
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmApprove}
                className="px-4 py-2 bg-teal-700 text-white rounded-xl font-semibold hover:bg-teal-800 transition-colors"
              >
                Confirm Submission
              </button>
            )}
          </div>
        </div>
      </Modal>

      {/* 1b. SUBMIT TO END CLIENT MODAL */}
      <Modal
        open={endClientOpen}
        onClose={() => setEndClientOpen(false)}
        title={`Submit to End Client — ${fullName}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleConfirmEndClientSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div>
              <span className="text-slate-400">Candidate:</span>{' '}
              <strong className="text-slate-900">{fullName}</strong>
            </div>
            <div>
              <span className="text-slate-400">Submission ID:</span>{' '}
              <span className="font-mono font-semibold text-blue-700">{subCode}</span>
            </div>
            <div>
              <span className="text-slate-400">Vendor / Client:</span>{' '}
              <span className="font-semibold text-slate-800">{submission.client}</span>
            </div>
            <div>
              <span className="text-slate-400">Resume:</span>{' '}
              <span className="font-mono text-slate-800">{resumeFile}</span>
            </div>
            <div className="sm:col-span-2">
              <span className="text-slate-400">Job Requirement:</span>{' '}
              <strong className="text-slate-900">
                {submission.reqCode} · {submission.reqTitle}
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="sm:col-span-2 space-y-1">
              <span className="font-semibold text-slate-700">End Client Name</span>
              <input
                value={endClientName}
                onChange={(e) => setEndClientName(e.target.value)}
                placeholder="Enter end client company name (optional)"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">End Client POC Name</span>
              <input
                value={endClientPocName}
                onChange={(e) => setEndClientPocName(e.target.value)}
                placeholder="Enter end client POC name"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">End Client POC Email</span>
              <input
                type="email"
                value={endClientPocEmail}
                onChange={(e) => setEndClientPocEmail(e.target.value)}
                placeholder="poc@endclient.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Submission Remarks</span>
            <textarea
              rows={3}
              value={endClientRemarks}
              onChange={(e) => setEndClientRemarks(e.target.value)}
              placeholder="Add notes, rate confirmation, or highlights for the end client..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </label>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-blue-900">
            Status will change to <strong>Submitted to End Client</strong>, the end client details will be saved to <strong>View History</strong>, and notifications will be sent to <strong>{submission.recruiter}</strong> and the Recruitment Manager.
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEndClientOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Submit to End Client
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. SCHEDULE CLIENT INTERVIEW MODAL */}
      <Modal
        open={schedOpen}
        onClose={() => setSchedOpen(false)}
        title={`Schedule Client Interview — ${fullName}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveSchedule} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Interview Round</span>
            <select
              value={schedRound}
              onChange={(e) => setSchedRound(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              {INTERVIEW_ROUNDS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Interview Mode</span>
            <select
              value={schedMode}
              onChange={(e) => setSchedMode(e.target.value as typeof schedMode)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              {INTERVIEW_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Interview Date</span>
            <input
              type="date"
              required
              value={schedDate}
              onChange={(e) => setSchedDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Interview Time</span>
            <input
              required
              value={schedTime}
              onChange={(e) => setSchedTime(e.target.value)}
              placeholder="10:30 AM"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Timezone</span>
            <select
              value={schedTimezone}
              onChange={(e) => setSchedTimezone(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Client POC</span>
            <select
              value={schedPoc}
              onChange={(e) => setSchedPoc(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value="">Select Client POC</option>
              {clientContacts.map((ct) => (
                <option key={ct.id} value={ct.name}>
                  {ct.name} ({ct.title})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Meeting Link or Location</span>
            <input
              required
              value={schedLink}
              onChange={(e) => setSchedLink(e.target.value)}
              placeholder="https://zoom.us/j/... or office address"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Client Interviewer Name</span>
            <input
              required
              value={schedInterviewer}
              onChange={(e) => setSchedInterviewer(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Interview Instructions</span>
            <textarea
              rows={2}
              value={schedInstructions}
              onChange={(e) => setSchedInstructions(e.target.value)}
              placeholder="Join 5 minutes early, bring valid photo ID, prepare live coding setup..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Remarks</span>
            <textarea
              rows={2}
              value={schedRemarks}
              onChange={(e) => setSchedRemarks(e.target.value)}
              placeholder="Internal notes or scheduling remarks..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSchedOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700"
            >
              Save &amp; Schedule Interview
            </button>
          </div>
        </form>
      </Modal>

      {/* 3. UPDATE CLIENT FEEDBACK MODAL */}
      <Modal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        title={`Update Client Feedback — ${fullName}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveFeedback} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Feedback Stage</span>
            <select
              value={fbStage}
              onChange={(e) => setFbStage(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              {FEEDBACK_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Feedback Result</span>
            <select
              value={fbResult}
              onChange={(e) => setFbResult(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              {FEEDBACK_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Client Feedback Date</span>
            <input
              type="date"
              required
              value={fbDate}
              onChange={(e) => setFbDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Feedback Source</span>
            <select
              value={fbSource}
              onChange={(e) => setFbSource(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              {FEEDBACK_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Client Feedback Comments</span>
            <textarea
              rows={3}
              required
              value={fbComments}
              onChange={(e) => setFbComments(e.target.value)}
              placeholder="Enter detailed feedback received from client..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Next Follow-up Date</span>
            <input
              type="date"
              value={fbNextFollowUp}
              onChange={(e) => setFbNextFollowUp(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <div className="space-y-1">
            <span className="font-semibold text-slate-700 block">Feedback Document</span>
            <input
              ref={feedbackFileRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                appendAttachment(e.target.files, 'Client Feedback Doc', setFbDocs);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => feedbackFileRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Document ({fbDocs.length})
            </button>
          </div>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Additional Remarks</span>
            <textarea
              rows={2}
              value={fbRemarks}
              onChange={(e) => setFbRemarks(e.target.value)}
              placeholder="Additional internal remarks..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFeedbackOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-teal-700 text-white rounded-xl font-semibold hover:bg-teal-800"
            >
              Submit Feedback
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. FINAL DECISION MODAL */}
      <Modal
        open={decisionOpen}
        onClose={() => setDecisionOpen(false)}
        title={`Final Decision — ${fullName}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveDecision} className="space-y-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
            Review Summary: <strong>{subCode}</strong> · Interviews:{' '}
            <strong>{linkedInterviews.length}</strong> · Latest Feedback:{' '}
            <strong>{submission.clientFeedbackResult || submission.feedback || 'None'}</strong>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Final Decision</span>
              <select
                value={decisionValue}
                onChange={(e) => setDecisionValue(e.target.value as FinalDecisionOption)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                {FINAL_DECISION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.value} → {opt.nextAction}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Decision Date</span>
              <input
                type="date"
                required
                value={decisionDate}
                onChange={(e) => setDecisionDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Decision Source</span>
              <select
                value={decisionSource}
                onChange={(e) => setDecisionSource(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                {FEEDBACK_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </label>
            <div className="space-y-1">
              <span className="font-semibold text-slate-700 block">Client Confirmation</span>
              <input
                ref={decisionFileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  appendAttachment(e.target.files, 'Client Decision Confirmation', setDecisionDocs);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => decisionFileRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700"
              >
                <Upload className="w-3.5 h-3.5" /> Upload Confirmation ({decisionDocs.length})
              </button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Client Decision Remarks</span>
            <textarea
              rows={3}
              required
              value={decisionRemarks}
              onChange={(e) => setDecisionRemarks(e.target.value)}
              placeholder="Enter final client decision remarks..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>

          <div className="bg-purple-50 border border-purple-200 rounded-xl p-3 text-[11px] text-purple-900">
            Next Action after Recruitment Verification:{' '}
            <strong>
              {FINAL_DECISION_OPTIONS.find((o) => o.value === decisionValue)?.nextAction}
            </strong>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDecisionOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-purple-700 text-white rounded-xl font-semibold hover:bg-purple-800"
            >
              Submit Final Decision
            </button>
          </div>
        </form>
      </Modal>

      {/* 6. REQUEST MORE INFORMATION MODAL */}
      <Modal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title={`Request More Information — ${fullName}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmitInfoRequest} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Information Category</span>
            <select
              value={infoCategory}
              onChange={(e) => setInfoCategory(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              {INFO_REQUEST_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Assign To</span>
            <select
              value={infoAssignedTo}
              onChange={(e) => setInfoAssignedTo(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
            >
              <option value={submission.recruiter}>Recruiter ({submission.recruiter})</option>
              <option value="Recruitment Manager">Recruitment Manager</option>
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Required Information Details</span>
            <textarea
              rows={2}
              required
              value={infoDetails}
              onChange={(e) => setInfoDetails(e.target.value)}
              placeholder="Specify exactly what missing candidate or job information is needed..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="font-semibold text-slate-700">Why Information Is Required</span>
            <input
              required
              value={infoReason}
              onChange={(e) => setInfoReason(e.target.value)}
              placeholder="e.g., Requested by hiring manager before scheduling final round"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Response Deadline</span>
            <input
              type="date"
              required
              value={infoDeadline}
              onChange={(e) => setInfoDeadline(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-slate-700">Remarks</span>
            <input
              value={infoRemarks}
              onChange={(e) => setInfoRemarks(e.target.value)}
              placeholder="Optional remarks..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setInfoOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-amber-600 text-white rounded-xl font-semibold hover:bg-amber-700"
            >
              Submit Request
            </button>
          </div>
        </form>
      </Modal>

      {/* 7. REJECT CANDIDATE MODAL */}
      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject Candidate — ${fullName}`}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmitRejection} className="space-y-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600">
            Candidate: <strong>{fullName}</strong> · History Events:{' '}
            <strong>{historyList.length}</strong> · Feedback:{' '}
            <strong>{submission.clientFeedbackResult || submission.feedback || 'None'}</strong>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Rejection Reason</span>
              <select
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                {REJECTION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Rejection Source</span>
              <select
                value={rejectSource}
                onChange={(e) => setRejectSource(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
              >
                {FEEDBACK_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-700">Rejection Date</span>
              <input
                type="date"
                required
                value={rejectDate}
                onChange={(e) => setRejectDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </label>
            <div className="space-y-1">
              <span className="font-semibold text-slate-700 block">Supporting Documents</span>
              <input
                ref={rejectFileRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  appendAttachment(e.target.files, 'Rejection Supporting Doc', setRejectDocs);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => rejectFileRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100 font-semibold text-slate-700"
              >
                <Upload className="w-3.5 h-3.5" /> Upload Document ({rejectDocs.length})
              </button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="font-semibold text-slate-700">Detailed Rejection Remarks</span>
            <textarea
              rows={3}
              required
              value={rejectRemarks}
              onChange={(e) => setRejectRemarks(e.target.value)}
              placeholder="Provide detailed rejection remarks from client or authorized review..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectOpen(false)}
              className="px-4 py-2 border border-slate-200 rounded-xl font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-rose-600 text-white rounded-xl font-semibold hover:bg-rose-700"
            >
              Submit Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
