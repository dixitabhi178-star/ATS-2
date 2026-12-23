import {Candidate, JobRequirement} from '../types/ats';

export type HiringCountry = 'USA' | 'Canada' | 'India' | 'Other';

export const HIRING_COUNTRIES: HiringCountry[] = ['USA', 'Canada', 'India', 'Other'];

export const COUNTRY_DROPDOWN_OPTIONS: string[] = [
  'USA',
  'Canada',
  'India',
  'United Kingdom',
  'Australia',
  'Singapore',
  'Germany',
  'United Arab Emirates',
  'Netherlands',
  'Mexico',
  'Other',
];

export const NATIONALITY_OPTIONS: string[] = [
  'American',
  'Canadian',
  'Indian',
  'British',
  'Australian',
  'Singaporean',
  'German',
  'Mexican',
  'Chinese',
  'Filipino',
  'Other',
];

export const VISA_STATUS_OPTIONS: string[] = [
  'Not Applicable (Citizen / PR)',
  'Active / Valid',
  'Expiring Soon (< 90 days)',
  'Renewal / Extension Filed',
  'Transfer In Progress',
  'Pending Approval',
  'Expired',
  'Unknown / Needs Verification',
];

export const USA_WORK_AUTH_OPTIONS: string[] = [
  'US Citizen',
  'Green Card (Permanent Resident)',
  'H-1B',
  'H-4 EAD',
  'L-1',
  'L-2 EAD',
  'E-3',
  'TN',
  'F-1 OPT',
  'STEM OPT',
  'CPT',
  'J-1',
  'Asylum EAD',
  'Other EAD',
  'Sponsorship Required',
];

export const CANADA_WORK_AUTH_OPTIONS: string[] = [
  'Canadian Citizen',
  'Canadian Permanent Resident (PR)',
  'Open Work Permit',
  'Employer-Specific Work Permit',
  'PGWP (Post-Graduation Work Permit)',
  'Spousal Open Work Permit',
  'International Mobility Program (IMP)',
  'LMIA-Based Work Permit',
  'Bridging Open Work Permit (BOWP)',
  'IEC Work Permit',
  'Study Permit – Work Eligible',
  'Refugee / Protected Person – Work Eligible',
  'Other',
  'Sponsorship Required',
];

export const INDIA_WORK_AUTH_OPTIONS: string[] = [
  'Indian Citizen',
  'OCI Card Holder',
  'Employment Visa',
  'Business Visa',
  'Other Valid Work Authorization',
  'Work Authorization Required',
];

export const OTHER_WORK_AUTH_OPTIONS: string[] = [
  'Citizen / Permanent Resident',
  'Valid Work Permit',
  'Employment Visa',
  'Other',
  'Sponsorship Required',
];

export const WORK_AUTH_BY_COUNTRY: Record<HiringCountry, string[]> = {
  USA: USA_WORK_AUTH_OPTIONS,
  Canada: CANADA_WORK_AUTH_OPTIONS,
  India: INDIA_WORK_AUTH_OPTIONS,
  Other: OTHER_WORK_AUTH_OPTIONS,
};

export const DEFAULT_WORK_AUTH_BY_COUNTRY: Record<HiringCountry, string[]> = {
  USA: ['US Citizen', 'Green Card (Permanent Resident)'],
  Canada: ['Canadian Citizen', 'Canadian Permanent Resident (PR)'],
  India: ['Indian Citizen'],
  Other: ['Valid Work Permit'],
};

export const INDIA_OCI_NOTICE =
  'Important: OCI is not equivalent to Indian citizenship and does not automatically provide unrestricted employment rights. Visa and employment eligibility must be verified under applicable Indian rules.';

const SPONSORSHIP_AUTH_LABELS = new Set([
  'sponsorship required',
  'work authorization required',
]);

const UNRESTRICTED_AUTH_LABELS = new Set([
  'us citizen',
  'green card (permanent resident)',
  'green card',
  'canadian citizen',
  'canadian permanent resident (pr)',
  'indian citizen',
  'citizen / permanent resident',
]);

const AUTH_ALIASES: Record<string, string> = {
  usc: 'us citizen',
  'u.s. citizen': 'us citizen',
  gc: 'green card (permanent resident)',
  'green card': 'green card (permanent resident)',
  'permanent resident': 'green card (permanent resident)',
  h1b: 'h-1b',
  'h1-b': 'h-1b',
  'h-1b transfer': 'h-1b',
  h4ead: 'h-4 ead',
  'h4 ead': 'h-4 ead',
  l2ead: 'l-2 ead',
  'l2 ead': 'l-2 ead',
  l1: 'l-1',
  e3: 'e-3',
  'tn visa': 'tn',
  opt: 'f-1 opt',
  'f1 opt': 'f-1 opt',
  'f-1 stem opt': 'stem opt',
  'opt/cpt': 'f-1 opt',
  j1: 'j-1',
  ead: 'other ead',
  'canadian pr': 'canadian permanent resident (pr)',
  pr: 'canadian permanent resident (pr)',
  pgwp: 'pgwp (post-graduation work permit)',
  bowp: 'bridging open work permit (bowp)',
  imp: 'international mobility program (imp)',
  oci: 'oci card holder',
  'oci card': 'oci card holder',
};

export function normalizeCountryValue(value?: string): HiringCountry {
  const low = (value || '').trim().toLowerCase();
  if (!low) return 'USA';
  if (low === 'usa' || low === 'us' || low.includes('united states')) return 'USA';
  if (low === 'canada' || low === 'ca') return 'Canada';
  if (low === 'india' || low === 'in') return 'India';
  return 'Other';
}

export function normalizeWorkAuthLabel(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  return AUTH_ALIASES[cleaned] || cleaned;
}

export function inferHiringCountryFromLocation(location?: string): HiringCountry {
  const low = (location || '').toLowerCase();
  if (
    low.includes('india') ||
    /\b(bengaluru|bangalore|hyderabad|pune|mumbai|chennai|noida|gurugram|gurgaon|kolkata|delhi|ahmedabad|kochi|karnataka|maharashtra|telangana|tamil nadu)\b/.test(
      low
    )
  ) {
    return 'India';
  }
  if (
    low.includes('canada') ||
    /\b(toronto|vancouver|montreal|ottawa|calgary|edmonton|winnipeg|waterloo|mississauga|ontario|british columbia|quebec|alberta|manitoba|nova scotia)\b/.test(
      low
    )
  ) {
    return 'Canada';
  }
  if (
    low.includes('usa') ||
    low.includes('united states') ||
    low.includes('remote') ||
    /\b(tx|ca|ny|nj|il|wa|va|ga|nc|fl|ma|oh|pa|co|az|mi|mn|mo|ut|md|or|ct|tn|in|texas|california|new york|new jersey|illinois|washington|virginia|georgia|florida|massachusetts|ohio|pennsylvania|colorado|arizona)\b/.test(
      low
    )
  ) {
    return 'USA';
  }
  return 'USA';
}

export function inferHiringCountryFromJob(req: JobRequirement): HiringCountry {
  if (req.hiringCountry) return req.hiringCountry;
  const authText = (req.visaAllowed || []).join(' ').toLowerCase();
  if (authText.includes('canadian') || authText.includes('pgwp') || authText.includes('lmia')) {
    return 'Canada';
  }
  if (authText.includes('indian') || authText.includes('oci') || authText.includes('employment visa')) {
    return 'India';
  }
  return inferHiringCountryFromLocation(req.location);
}

export function getCandidateWorkAuthTypes(candidate: Candidate): string[] {
  if (candidate.workAuthorizationTypes && candidate.workAuthorizationTypes.length > 0) {
    return candidate.workAuthorizationTypes;
  }
  const raw = candidate.workAuthorization;
  if (!raw) return ['US Citizen'];
  if (raw === 'OPT/CPT') return ['F-1 OPT', 'CPT'];
  if (raw === 'H1-B') return ['H-1B'];
  if (raw === 'Green Card') return ['Green Card (Permanent Resident)'];
  if (raw === 'TN Visa') return ['TN'];
  return [raw];
}

export function inferCandidateCurrentCountry(candidate: Candidate): string {
  if (candidate.currentCountry) return candidate.currentCountry;
  return inferHiringCountryFromLocation(candidate.location);
}

export function inferCandidateSponsorshipRequired(candidate: Candidate): 'Yes' | 'No' {
  if (candidate.sponsorshipRequired) return candidate.sponsorshipRequired;
  const types = getCandidateWorkAuthTypes(candidate).map(normalizeWorkAuthLabel);
  if (types.some((t) => SPONSORSHIP_AUTH_LABELS.has(t))) return 'Yes';
  if (types.some((t) => UNRESTRICTED_AUTH_LABELS.has(t) || t === 'tn')) return 'No';
  return 'Yes';
}

export function isUnrestrictedAuth(label: string): boolean {
  return UNRESTRICTED_AUTH_LABELS.has(normalizeWorkAuthLabel(label));
}

export function isSponsorshipAuth(label: string): boolean {
  return SPONSORSHIP_AUTH_LABELS.has(normalizeWorkAuthLabel(label));
}

export type EligibilityStatus = 'Match' | 'Review' | 'Mismatch';

export interface EligibilityCriterion {
  key: 'country' | 'workAuth' | 'visaValidity' | 'sponsorship' | 'location';
  label: string;
  status: EligibilityStatus;
  summary: string;
  detail: string;
}

export interface EligibilityEvaluation {
  overallStatus: 'Eligible' | 'Needs Review' | 'Not Eligible';
  score: number;
  jobCountry: HiringCountry;
  candidateHiringCountry: string;
  candidateCurrentCountry: string;
  jobAcceptedAuth: string[];
  candidateAuthTypes: string[];
  criteria: EligibilityCriterion[];
  warnings: string[];
}

export interface CandidateEligibilityOverrides {
  currentCountry?: string;
  hiringCountry?: HiringCountry;
  workAuthorizationTypes?: string[];
  visaExpiryDate?: string;
  visaStatus?: string;
  sponsorshipRequired?: 'Yes' | 'No';
  location?: string;
  relocationRequired?: 'Yes' | 'No';
  currentlyAuthorizedToWork?: 'Yes' | 'No' | 'Pending Verification';
  workAuthVerificationStatus?: 'Pending' | 'Verified' | 'Rejected';
}

export function evaluateCandidateEligibility(
  candidate: Candidate,
  req: JobRequirement,
  overrides?: CandidateEligibilityOverrides
): EligibilityEvaluation {
  const jobCountry = inferHiringCountryFromJob(req);
  const candidateCurrentCountry = overrides?.currentCountry || inferCandidateCurrentCountry(candidate);
  const candidateHiringCountry =
    overrides?.hiringCountry || candidate.hiringCountry || normalizeCountryValue(candidateCurrentCountry);
  const candidateAuthTypes =
    overrides?.workAuthorizationTypes && overrides.workAuthorizationTypes.length > 0
      ? overrides.workAuthorizationTypes
      : getCandidateWorkAuthTypes(candidate);
  const jobAcceptedAuth = req.visaAllowed && req.visaAllowed.length > 0 ? req.visaAllowed : [];
  const visaExpiry = overrides?.visaExpiryDate ?? candidate.visaExpiryDate ?? '';
  const visaStatus = overrides?.visaStatus ?? candidate.visaStatus ?? '';
  const sponsorshipRequired = overrides?.sponsorshipRequired ?? inferCandidateSponsorshipRequired(candidate);
  const candLocation = (overrides?.location ?? candidate.location ?? '').trim();
  const relocRequired =
    overrides?.relocationRequired ??
    candidate.relocationRequired ??
    (candidate.relocation === 'Open' ? 'No' : 'Yes');
  const authorizedFlag = overrides?.currentlyAuthorizedToWork ?? candidate.currentlyAuthorizedToWork;
  const verificationStatus = overrides?.workAuthVerificationStatus ?? candidate.workAuthVerificationStatus;

  const warnings: string[] = [];

  // 1. Job Hiring Country
  const normalizedCurrent = normalizeCountryValue(candidateCurrentCountry);
  const countryMatch =
    jobCountry === 'Other' ||
    candidateHiringCountry === jobCountry ||
    normalizedCurrent === jobCountry;
  const countryCriterion: EligibilityCriterion = countryMatch
    ? {
        key: 'country',
        label: 'Hiring Country',
        status: 'Match',
        summary: `${jobCountry} Aligned`,
        detail: `Job: ${jobCountry} · Candidate target: ${candidateHiringCountry} (current: ${candidateCurrentCountry})`,
      }
    : {
        key: 'country',
        label: 'Hiring Country',
        status: 'Review',
        summary: 'Cross-Border Review',
        detail: `Job hires in ${jobCountry}, while candidate is in ${candidateCurrentCountry} (target: ${candidateHiringCountry}).`,
      };

  // 2. Work Authorization
  const normalizedJobAuth = jobAcceptedAuth.map(normalizeWorkAuthLabel);
  const normalizedCandAuth = candidateAuthTypes.map(normalizeWorkAuthLabel);
  const jobNoRestriction = normalizedJobAuth.some(
    (v) => v.includes('no specific restriction') || v === 'any'
  );
  const matchedAuth = candidateAuthTypes.filter((ca) => {
    const nCand = normalizeWorkAuthLabel(ca);
    return normalizedJobAuth.some((ja) => {
      if (ja === nCand) return true;
      // Handle legacy OPT/CPT grouping
      if (ja === 'f-1 opt' && (nCand === 'stem opt' || nCand === 'cpt')) return false;
      if (nCand === 'f-1 opt' && ja === 'opt/cpt') return true;
      return ja.includes(nCand) || nCand.includes(ja);
    });
  });

  const hasOci = normalizedCandAuth.some((a) => a.includes('oci'));
  if (hasOci && jobCountry === 'India') {
    warnings.push(INDIA_OCI_NOTICE);
  }

  let workAuthCriterion: EligibilityCriterion;
  if (verificationStatus === 'Rejected' || authorizedFlag === 'No') {
    workAuthCriterion = {
      key: 'workAuth',
      label: 'Work Authorization',
      status: 'Mismatch',
      summary: verificationStatus === 'Rejected' ? 'Verification Rejected' : 'Not Authorized',
      detail: `Candidate: ${candidateAuthTypes.join(', ')} · Job accepts: ${jobAcceptedAuth.join(', ') || 'Not specified'}.`,
    };
  } else if (jobNoRestriction || matchedAuth.length > 0) {
    if (hasOci && jobCountry === 'India') {
      workAuthCriterion = {
        key: 'workAuth',
        label: 'Work Authorization',
        status: 'Review',
        summary: 'OCI Requires Verification',
        detail: `Matched ${matchedAuth.join(', ')}, but OCI does not confer automatic unrestricted employment rights in India.`,
      };
    } else if (authorizedFlag === 'Pending Verification') {
      workAuthCriterion = {
        key: 'workAuth',
        label: 'Work Authorization',
        status: 'Review',
        summary: 'Pending Verification',
        detail: `Candidate lists ${candidateAuthTypes.join(', ')}; authorization verification is pending.`,
      };
    } else {
      workAuthCriterion = {
        key: 'workAuth',
        label: 'Work Authorization',
        status: 'Match',
        summary: matchedAuth.length > 0 ? `Accepted (${matchedAuth[0]})` : 'No Restriction',
        detail: `Candidate: ${candidateAuthTypes.join(', ')} · Job accepts: ${jobAcceptedAuth.join(', ')}.`,
      };
    }
  } else {
    workAuthCriterion = {
      key: 'workAuth',
      label: 'Work Authorization',
      status: 'Mismatch',
      summary: 'Not in Accepted List',
      detail: `Candidate: ${candidateAuthTypes.join(', ')} · Job accepts: ${jobAcceptedAuth.join(', ') || 'Not specified'}.`,
    };
  }

  // 3. Visa Validity
  const allUnrestricted = candidateAuthTypes.length > 0 && candidateAuthTypes.every(isUnrestrictedAuth);
  let visaValidityCriterion: EligibilityCriterion;
  if (allUnrestricted || visaStatus === 'Not Applicable (Citizen / PR)') {
    visaValidityCriterion = {
      key: 'visaValidity',
      label: 'Visa Validity',
      status: 'Match',
      summary: 'No Expiry (Citizen / PR)',
      detail: `${candidateAuthTypes.join(', ')} does not require periodic visa renewal.`,
    };
  } else if (visaStatus === 'Expired') {
    visaValidityCriterion = {
      key: 'visaValidity',
      label: 'Visa Validity',
      status: 'Mismatch',
      summary: 'Visa Expired',
      detail: visaExpiry ? `Expired on ${visaExpiry}.` : 'Candidate visa status is marked Expired.',
    };
  } else if (visaExpiry) {
    const expDate = new Date(visaExpiry);
    const daysLeft = Math.ceil((expDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (Number.isNaN(daysLeft)) {
      visaValidityCriterion = {
        key: 'visaValidity',
        label: 'Visa Validity',
        status: 'Review',
        summary: 'Verify Expiry Date',
        detail: `Entered date: ${visaExpiry}.`,
      };
    } else if (daysLeft < 0) {
      visaValidityCriterion = {
        key: 'visaValidity',
        label: 'Visa Validity',
        status: 'Mismatch',
        summary: 'Visa Expired',
        detail: `Expired ${Math.abs(daysLeft)} days ago (${visaExpiry}).`,
      };
    } else if (daysLeft <= 90) {
      warnings.push(`Candidate visa expires in ${daysLeft} days (${visaExpiry}). Verify extension/renewal eligibility.`);
      visaValidityCriterion = {
        key: 'visaValidity',
        label: 'Visa Validity',
        status: 'Review',
        summary: `Expiring in ${daysLeft}d`,
        detail: `Expiry date: ${visaExpiry}. Extension or transfer timeline should be confirmed.`,
      };
    } else {
      visaValidityCriterion = {
        key: 'visaValidity',
        label: 'Visa Validity',
        status: 'Match',
        summary: `Valid (${daysLeft}d left)`,
        detail: `Expiry date: ${visaExpiry}${visaStatus ? ` · Status: ${visaStatus}` : ''}.`,
      };
    }
  } else {
    visaValidityCriterion = {
      key: 'visaValidity',
      label: 'Visa Validity',
      status: 'Review',
      summary: 'Expiry Date Missing',
      detail: `Temporary status (${candidateAuthTypes.join(', ')}) — add visa expiry date to confirm validity.`,
    };
  }

  // 4. Sponsorship Requirements
  const jobOffersSponsorship =
    req.sponsorshipAvailable === 'Yes' || normalizedJobAuth.some(isSponsorshipAuth);
  let sponsorshipCriterion: EligibilityCriterion;
  if (sponsorshipRequired === 'No') {
    sponsorshipCriterion = {
      key: 'sponsorship',
      label: 'Sponsorship',
      status: 'Match',
      summary: 'Not Required',
      detail: 'Candidate does not require employer visa sponsorship.',
    };
  } else if (jobOffersSponsorship) {
    sponsorshipCriterion = {
      key: 'sponsorship',
      label: 'Sponsorship',
      status: 'Match',
      summary: 'Sponsorship Supported',
      detail: 'Candidate requires sponsorship and this job supports sponsorship.',
    };
  } else if (req.sponsorshipAvailable === 'No') {
    sponsorshipCriterion = {
      key: 'sponsorship',
      label: 'Sponsorship',
      status: 'Mismatch',
      summary: 'Sponsorship Unavailable',
      detail: 'Candidate requires sponsorship, but this requirement explicitly marks sponsorship as No.',
    };
  } else {
    sponsorshipCriterion = {
      key: 'sponsorship',
      label: 'Sponsorship',
      status: 'Review',
      summary: 'Confirm With Client',
      detail: 'Candidate requires sponsorship; job sponsorship policy is not confirmed yet.',
    };
  }

  // 5. Location & Relocation
  const jobCity = (req.location.split(',')[0] || '').trim().toLowerCase();
  const jobState = (req.location.split(',')[1] || '').trim().toLowerCase();
  const candLocLow = candLocation.toLowerCase();
  const sameCity = Boolean(jobCity && candLocLow.includes(jobCity));
  const sameState = Boolean(jobState && candLocLow.includes(jobState));
  const isRemote = req.workMode === 'Remote';

  let locationCriterion: EligibilityCriterion;
  if (isRemote && countryMatch) {
    locationCriterion = {
      key: 'location',
      label: 'Location & Relocation',
      status: 'Match',
      summary: 'Remote Role Match',
      detail: `Job is Remote in ${req.location}; candidate is based in ${candLocation || 'unspecified'}.`,
    };
  } else if (sameCity) {
    locationCriterion = {
      key: 'location',
      label: 'Location & Relocation',
      status: 'Match',
      summary: 'Same City',
      detail: `Candidate (${candLocation}) matches job location (${req.location}, ${req.workMode}).`,
    };
  } else if (candidate.relocation === 'Open' || relocRequired === 'Yes') {
    locationCriterion = {
      key: 'location',
      label: 'Location & Relocation',
      status: sameState ? 'Match' : 'Review',
      summary: sameState ? 'Same Region / Relocatable' : 'Relocation Needed',
      detail: `Candidate (${candLocation}) vs Job (${req.location}, ${req.workMode}) · Relocation: ${relocRequired === 'Yes' ? 'Required / Willing' : candidate.relocation}.`,
    };
  } else {
    locationCriterion = {
      key: 'location',
      label: 'Location & Relocation',
      status: 'Mismatch',
      summary: 'Location Mismatch',
      detail: `Job is ${req.workMode} in ${req.location}, and candidate (${candLocation}) is ${candidate.relocation}.`,
    };
  }

  const criteria = [
    countryCriterion,
    workAuthCriterion,
    visaValidityCriterion,
    sponsorshipCriterion,
    locationCriterion,
  ];

  const weights: Record<EligibilityStatus, number> = {
    Match: 100,
    Review: 60,
    Mismatch: 15,
  };
  const score = Math.round(
    criteria.reduce((sum, item) => sum + weights[item.status], 0) / criteria.length
  );

  const hasMismatch = criteria.some((c) => c.status === 'Mismatch');
  const hasReview = criteria.some((c) => c.status === 'Review');
  const overallStatus: EligibilityEvaluation['overallStatus'] = hasMismatch
    ? 'Not Eligible'
    : hasReview
    ? 'Needs Review'
    : 'Eligible';

  return {
    overallStatus,
    score,
    jobCountry,
    candidateHiringCountry,
    candidateCurrentCountry,
    jobAcceptedAuth,
    candidateAuthTypes,
    criteria,
    warnings,
  };
}
