import {JobRequirement} from '../types/ats';
import {JobAssignmentRecord} from '../types/jobAssignmentWorkflow';
import {ManagedJobRecord} from '../types/jobManagement';

export type LastActiveOption = 'Last 7 days' | 'Last 30 days' | 'Last 90 days' | 'Any time';
export type EmploymentTypeOption = 'Any' | 'Full-time' | 'Contract (C2C)' | 'Contract (W2)';

export interface JdSearchSource {
  id: string;
  code: string;
  title: string;
  client: string;
  location: string;
  workMode?: string;
  employmentType?: string;
  experience?: string;
  experienceMin?: number;
  priority?: string;
  slaHours?: number;
  primarySkills: string[];
  secondarySkills: string[];
  description: string;
  sourceLabel: 'Requirement' | 'Assigned Job' | 'Client Job';
}

export interface ParsedSearchCriteria {
  query: string;
  jobTitle: string;
  skills: string[];
  location: string;
  radius: string;
  minYears: string;
  lastActive: LastActiveOption;
  employmentType: EmploymentTypeOption;
}

const KNOWN_JD_SKILLS = [
  'Java 17', 'Java', 'Spring Boot', 'Microservices', 'Kafka', 'Hibernate', 'J2EE',
  'Python', 'FastAPI', 'Django', 'Flask', 'PySpark', 'Pandas',
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Angular', 'Vue', 'Node.js', 'Tailwind CSS',
  'SQL', 'PostgreSQL', 'MySQL', 'Oracle', 'MongoDB', 'Redis', 'Snowflake', 'Databricks', 'BigQuery',
  'AWS', 'Azure', 'GCP', 'Kubernetes', 'Docker', 'Terraform', 'Jenkins', 'CI/CD', 'DevOps', 'Linux',
  'Tableau', 'Power BI', 'ETL', 'Apache Spark', 'Airflow', 'Data Analysis', 'Data Engineering',
  'Business Analysis', 'Requirements Gathering', 'Stakeholder Management', 'Business Process Analysis',
  'Selenium', 'Playwright', 'Cypress', 'API Testing', 'TestNG', 'JUnit', 'QA Automation',
  'Salesforce', 'Apex', 'Lightning Web Components', 'SOQL', 'Workday', 'SAP',
  'REST API', 'GraphQL', 'Git', 'Agile', 'Scrum', 'Jira', 'Figma', 'UX/UI', 'Product Management',
];

const US_STATE_NAMES: Record<string, string> = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA',
  colorado: 'CO', connecticut: 'CT', delaware: 'DE', florida: 'FL', georgia: 'GA',
  hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA', kansas: 'KS',
  kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD', massachusetts: 'MA',
  michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT',
  nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM',
  'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', ohio: 'OH', oklahoma: 'OK',
  oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
  'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT',
  virginia: 'VA', washington: 'WA', 'west virginia': 'WV', wisconsin: 'WI', wyoming: 'WY',
};

function dedupeSkills(skills: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of skills) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export function extractSkillsFromText(text: string): string[] {
  if (!text.trim()) return [];
  const lower = text.toLowerCase();
  const matched: string[] = [];
  for (const skill of KNOWN_JD_SKILLS) {
    const sk = skill.toLowerCase();
    // Use word-boundary matching for short alphanumeric tokens like Java, SQL, AWS, Git
    if (sk.length <= 4 && /^[a-z0-9]+$/i.test(sk)) {
      const re = new RegExp(`\\b${sk}\\b`, 'i');
      if (re.test(text)) matched.push(skill);
    } else if (lower.includes(sk)) {
      matched.push(skill);
    }
  }
  // Avoid listing both "Java 17" and "Java" redundantly when "Java 17" is already present
  return dedupeSkills(
    matched.filter((skill) => {
      if (skill.toLowerCase() === 'java' && matched.some((m) => m.toLowerCase() === 'java 17')) {
        return false;
      }
      return true;
    })
  );
}

export function extractMinYears(
  experienceMin?: number,
  experienceText?: string,
  jdText?: string,
  title?: string
): string {
  if (typeof experienceMin === 'number' && Number.isFinite(experienceMin) && experienceMin > 0) {
    return String(Math.round(experienceMin));
  }
  const combined = `${experienceText || ''} ${jdText || ''}`;
  const rangeMatch = combined.match(/\b(\d{1,2})\s*(?:\+|plus|-|–|to)\s*\d{0,2}\s*(?:years?|yrs?)\b/i);
  if (rangeMatch?.[1]) return rangeMatch[1];

  const minMatch = combined.match(/\b(?:at\s+least|minimum(?:\s+of)?|min\.?)\s*(\d{1,2})\s*(?:years?|yrs?)\b/i);
  if (minMatch?.[1]) return minMatch[1];

  const simpleMatch = combined.match(/\b(\d{1,2})\s*(?:years?|yrs?)\b/i);
  if (simpleMatch?.[1]) return simpleMatch[1];

  const t = (title || '').toLowerCase();
  if (/\b(principal|architect|director|staff)\b/.test(t)) return '8';
  if (/\b(senior|sr\.?|lead)\b/.test(t)) return '5';
  if (/\b(junior|jr\.?|entry|intern)\b/.test(t)) return '1';
  return '3';
}

export function extractLocation(locationField?: string, jdText?: string, workMode?: string): string {
  const direct = (locationField || '').trim();
  if (direct) return direct;

  if (jdText) {
    const cityState = jdText.match(/\b([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?),\s*([A-Z]{2})\b/);
    if (cityState) return `${cityState[1]}, ${cityState[2]}`;

    const labeled = jdText.match(/\b(?:location|based\s+in|city)\s*[:\-]\s*([^\n,;]+(?:,\s*[A-Za-z\s]+)?)/i);
    if (labeled?.[1]) {
      const val = labeled[1].trim();
      const lower = val.toLowerCase();
      for (const [name, abbr] of Object.entries(US_STATE_NAMES)) {
        if (lower.endsWith(name)) {
          const cityPart = val.slice(0, val.length - name.length).replace(/,\s*$/, '').trim();
          return cityPart ? `${cityPart}, ${abbr}` : abbr;
        }
      }
      return val;
    }

    if (/\bremote\b/i.test(jdText)) return 'Remote';
  }

  if (workMode && workMode.toLowerCase() === 'remote') return 'Remote';
  return '';
}

export function extractRadius(location: string, workMode?: string, jdText?: string): string {
  if (jdText) {
    const radiusMatch = jdText.match(/\b(?:within|radius(?:\s+of)?)\s*(\d{1,3})\s*(?:mi|miles?)\b/i);
    if (radiusMatch?.[1]) return radiusMatch[1];
  }
  const combined = `${location} ${workMode || ''}`.toLowerCase();
  if (combined.includes('remote') && !/,/.test(location)) return '0';
  if (combined.includes('onsite') || combined.includes('on-site')) return '25';
  if (combined.includes('hybrid')) return '50';
  return location.trim() ? '50' : '';
}

export function extractEmploymentType(
  employmentTypeField?: string,
  jdText?: string
): EmploymentTypeOption {
  const combined = `${employmentTypeField || ''} ${jdText || ''}`.toLowerCase();
  const hasC2C = /\b(c2c|corp[\s-]to[\s-]corp|contract[\s-]to[\s-]hire)\b/.test(combined);
  const hasW2 = /\bw-?2\b/.test(combined);
  const hasFullTime = /\b(full[\s-]?time|fte|permanent)\b/.test(combined);

  // If the structured field explicitly names one type, respect it first
  const explicit = (employmentTypeField || '').toLowerCase();
  if (explicit.includes('c2c')) return 'Contract (C2C)';
  if (explicit.includes('w2')) return 'Contract (W2)';
  if (explicit.includes('full')) return 'Full-time';

  // Free text: if both W2 and C2C are accepted, keep 'Any'
  if (hasC2C && hasW2) return 'Any';
  if (hasC2C) return 'Contract (C2C)';
  if (hasW2) return 'Contract (W2)';
  if (hasFullTime) return 'Full-time';
  return 'Any';
}

export function extractLastActive(
  priority?: string,
  slaHours?: number,
  jdText?: string
): LastActiveOption {
  const text = (jdText || '').toLowerCase();
  if (/\b(immediate|asap|urgent|start\s+today|hot\s+requirement)\b/.test(text)) {
    return 'Last 7 days';
  }
  const prio = (priority || '').toLowerCase();
  if (prio === 'high' || (typeof slaHours === 'number' && slaHours <= 24)) {
    return 'Last 30 days';
  }
  if (prio === 'low') {
    return 'Any time';
  }
  return 'Last 90 days';
}

export function extractJobTitleFromText(jdText: string): string {
  const labeled = jdText.match(/\b(?:job\s*title|role|position|title)\s*[:\-]\s*([^\n|]+)/i);
  if (labeled?.[1]) return labeled[1].trim().slice(0, 80);

  const firstLine = jdText
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l.length >= 3 && l.length <= 70 && !/^(about|summary|overview|description|responsibilities)/i.test(l));
  return firstLine || '';
}

export function buildBooleanQuery(title: string, skills: string[]): string {
  const parts: string[] = [];
  const cleanTitle = title.trim();
  if (cleanTitle) {
    parts.push(`("${cleanTitle}")`);
  }
  const topSkills = skills.slice(0, 4);
  if (topSkills.length === 1) {
    parts.push(`("${topSkills[0]}")`);
  } else if (topSkills.length === 2) {
    parts.push(`("${topSkills[0]}" AND "${topSkills[1]}")`);
  } else if (topSkills.length >= 3) {
    parts.push(`("${topSkills[0]}" AND "${topSkills[1]}")`);
    const extra = topSkills.slice(2).map((s) => `"${s}"`).join(' OR ');
    parts.push(`(${extra})`);
  }
  return parts.join(' AND ');
}

export function buildSearchCriteriaFromJd(jd: JdSearchSource): ParsedSearchCriteria {
  const combinedText = `${jd.title}\n${jd.description}`;
  const extracted = extractSkillsFromText(combinedText);
  const skills = dedupeSkills([...jd.primarySkills, ...jd.secondarySkills, ...extracted]);
  const location = extractLocation(jd.location, jd.description, jd.workMode);
  const radius = extractRadius(location, jd.workMode, jd.description);
  const minYears = extractMinYears(jd.experienceMin, jd.experience, jd.description, jd.title);
  const lastActive = extractLastActive(jd.priority, jd.slaHours, jd.description);
  const employmentType = extractEmploymentType(jd.employmentType, jd.description);
  const query = buildBooleanQuery(jd.title, skills);

  return {
    query,
    jobTitle: jd.title,
    skills,
    location,
    radius,
    minYears,
    lastActive,
    employmentType,
  };
}

export function parseFreeTextJdToCriteria(jdText: string): ParsedSearchCriteria {
  const title = extractJobTitleFromText(jdText);
  const skills = extractSkillsFromText(jdText);
  const location = extractLocation('', jdText);
  const workMode = /\bremote\b/i.test(jdText)
    ? 'Remote'
    : /\bonsite|on-site\b/i.test(jdText)
    ? 'Onsite'
    : /\bhybrid\b/i.test(jdText)
    ? 'Hybrid'
    : undefined;
  const radius = extractRadius(location, workMode, jdText);
  const minYears = extractMinYears(undefined, undefined, jdText, title);
  const lastActive = extractLastActive(undefined, undefined, jdText);
  const employmentType = extractEmploymentType(undefined, jdText);
  const query = buildBooleanQuery(title, skills);

  return {
    query,
    jobTitle: title,
    skills,
    location,
    radius,
    minYears,
    lastActive,
    employmentType,
  };
}

export function buildJdCatalog(
  requirements: JobRequirement[],
  jobAssignments: JobAssignmentRecord[],
  clientJobs: ManagedJobRecord[]
): JdSearchSource[] {
  const catalog: JdSearchSource[] = [];
  const seenKeys = new Set<string>();

  const findClientJobMatch = (title: string, clientName: string, code: string) => {
    const t = title.trim().toLowerCase();
    const c = clientName.trim().toLowerCase();
    const k = code.trim().toLowerCase();
    return clientJobs.find(
      (j) =>
        j.jobCode.toLowerCase() === k ||
        (j.jobTitle.toLowerCase() === t &&
          (!c || j.companyName.toLowerCase().includes(c.split(' ')[0]) || j.clientName.toLowerCase().includes(c.split(' ')[0]))) ||
        j.jobTitle.toLowerCase() === t
    );
  };

  for (const r of requirements) {
    const key = r.code.toLowerCase();
    seenKeys.add(key);
    catalog.push({
      id: r.id,
      code: r.code,
      title: r.title,
      client: r.client,
      location: r.location,
      workMode: r.workMode,
      employmentType: r.employmentType,
      experience: r.experience,
      priority: r.priority,
      slaHours: r.slaHours,
      primarySkills: r.primarySkills || [],
      secondarySkills: r.secondarySkills || [],
      description: [r.description, r.notes].filter(Boolean).join('\n'),
      sourceLabel: 'Requirement',
    });
  }

  for (const a of jobAssignments) {
    const key = a.jobCode.toLowerCase();
    if (seenKeys.has(key)) continue;
    const reqMatch = requirements.find(
      (r) => r.id === a.jobId || r.code.toLowerCase() === key
    );
    const cjMatch = findClientJobMatch(a.jobTitle, a.clientName, a.jobCode);
    seenKeys.add(key);
    catalog.push({
      id: a.jobId || a.id,
      code: a.jobCode,
      title: a.jobTitle,
      client: a.clientName,
      location: reqMatch?.location || cjMatch?.jobLocation || '',
      workMode: reqMatch?.workMode || cjMatch?.workMode,
      employmentType: reqMatch?.employmentType || cjMatch?.employmentType,
      experience: reqMatch?.experience,
      experienceMin: cjMatch?.experienceMin,
      priority: a.priority || reqMatch?.priority || cjMatch?.priority,
      slaHours: reqMatch?.slaHours,
      primarySkills: reqMatch?.primarySkills || cjMatch?.requiredSkills || [],
      secondarySkills: reqMatch?.secondarySkills || [],
      description: [
        reqMatch?.description || cjMatch?.jobDescription || '',
        a.instructions,
        a.remarks,
        cjMatch?.additionalNotes || '',
      ]
        .filter(Boolean)
        .join('\n'),
      sourceLabel: 'Assigned Job',
    });
  }

  for (const j of clientJobs) {
    const key = j.jobCode.toLowerCase();
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    catalog.push({
      id: j.id,
      code: j.jobCode,
      title: j.jobTitle,
      client: j.companyName || j.clientName,
      location: j.jobLocation,
      workMode: j.workMode,
      employmentType: j.employmentType,
      experienceMin: j.experienceMin,
      priority: j.priority,
      primarySkills: j.requiredSkills || [],
      secondarySkills: [],
      description: [j.jobDescription, j.additionalNotes].filter(Boolean).join('\n'),
      sourceLabel: 'Client Job',
    });
  }

  return catalog;
}
