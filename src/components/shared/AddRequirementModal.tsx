import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {useAts} from '../../context/AtsContext';
import {RECRUITMENT_ROLES} from '../../data/roles';
import {JobRequirement} from '../../types/ats';
import {
  DEFAULT_WORK_AUTH_BY_COUNTRY,
  HIRING_COUNTRIES,
  HiringCountry,
  INDIA_OCI_NOTICE,
  WORK_AUTH_BY_COUNTRY,
  normalizeCountryValue,
} from '../../utils/workAuthorization';
import {
  filterAuthorizedClients,
  resolveClientRoleTier,
} from '../../utils/clientAccessControl';

interface AddRequirementModalProps {
  open: boolean;
  onClose: () => void;
  defaultApprovalMode?: 'manager' | 'auto';
}

type WizardStep = 1 | 2 | 3 | 4;
type JdImportTab = 'paste' | 'upload' | 'email' | 'manual';

const US_STATES_DATA: Record<string, {tz: string; iana: string; cities: string[]; zip: string}> = {
  Alabama: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Birmingham', 'Huntsville', 'Montgomery', 'Mobile'], zip: '35203'},
  Alaska: {tz: 'Alaska Time (AKT)', iana: 'America/Anchorage', cities: ['Anchorage', 'Fairbanks', 'Juneau'], zip: '99501'},
  Arizona: {tz: 'Mountain Time (MT)', iana: 'America/Phoenix', cities: ['Phoenix', 'Scottsdale', 'Tempe', 'Tucson'], zip: '85004'},
  Arkansas: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Little Rock', 'Bentonville', 'Fayetteville'], zip: '72201'},
  California: {tz: 'Pacific Time (PT)', iana: 'America/Los_Angeles', cities: ['San Francisco', 'San Jose', 'Los Angeles', 'San Diego', 'Irvine'], zip: '94105'},
  Colorado: {tz: 'Mountain Time (MT)', iana: 'America/Denver', cities: ['Denver', 'Boulder', 'Colorado Springs', 'Aurora'], zip: '80202'},
  Connecticut: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Hartford', 'Stamford', 'New Haven'], zip: '06103'},
  Delaware: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Wilmington', 'Dover', 'Newark'], zip: '19801'},
  Florida: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Miami', 'Tampa', 'Orlando', 'Jacksonville', 'Fort Lauderdale'], zip: '33131'},
  Georgia: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Atlanta', 'Alpharetta', 'Savannah', 'Augusta'], zip: '30303'},
  Hawaii: {tz: 'Hawaii Time (HT)', iana: 'Pacific/Honolulu', cities: ['Honolulu', 'Hilo', 'Kailua'], zip: '96813'},
  Idaho: {tz: 'Mountain Time (MT)', iana: 'America/Boise', cities: ['Boise', 'Meridian', 'Idaho Falls'], zip: '83702'},
  Illinois: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Chicago', 'Naperville', 'Schaumburg', 'Springfield'], zip: '60601'},
  Indiana: {tz: 'Eastern Time (ET)', iana: 'America/Indiana/Indianapolis', cities: ['Indianapolis', 'Fort Wayne', 'Bloomington'], zip: '46204'},
  Iowa: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Des Moines', 'Cedar Rapids', 'Davenport'], zip: '50309'},
  Kansas: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Overland Park', 'Wichita', 'Topeka'], zip: '66210'},
  Kentucky: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Louisville', 'Lexington', 'Bowling Green'], zip: '40202'},
  Louisiana: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['New Orleans', 'Baton Rouge', 'Shreveport'], zip: '70112'},
  Maine: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Portland', 'Augusta', 'Bangor'], zip: '04101'},
  Maryland: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Baltimore', 'Bethesda', 'Rockville', 'Columbia'], zip: '21201'},
  Massachusetts: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Boston', 'Cambridge', 'Waltham', 'Worcester'], zip: '02110'},
  Michigan: {tz: 'Eastern Time (ET)', iana: 'America/Detroit', cities: ['Detroit', 'Ann Arbor', 'Troy', 'Grand Rapids'], zip: '48226'},
  Minnesota: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Minneapolis', 'St. Paul', 'Bloomington'], zip: '55401'},
  Mississippi: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Jackson', 'Gulfport', 'Biloxi'], zip: '39201'},
  Missouri: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['St. Louis', 'Kansas City', 'Springfield'], zip: '63101'},
  Montana: {tz: 'Mountain Time (MT)', iana: 'America/Denver', cities: ['Billings', 'Bozeman', 'Missoula'], zip: '59101'},
  Nebraska: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Omaha', 'Lincoln', 'Bellevue'], zip: '68102'},
  Nevada: {tz: 'Pacific Time (PT)', iana: 'America/Los_Angeles', cities: ['Las Vegas', 'Reno', 'Henderson'], zip: '89101'},
  'New Hampshire': {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Manchester', 'Nashua', 'Concord'], zip: '03101'},
  'New Jersey': {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Jersey City', 'Newark', 'Princeton', 'Edison', 'Iselin'], zip: '07302'},
  'New Mexico': {tz: 'Mountain Time (MT)', iana: 'America/Denver', cities: ['Albuquerque', 'Santa Fe', 'Las Cruces'], zip: '87102'},
  'New York': {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['New York City', 'Brooklyn', 'Albany', 'Buffalo', 'White Plains'], zip: '10001'},
  'North Carolina': {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Charlotte', 'Raleigh', 'Durham', 'Cary'], zip: '28202'},
  'North Dakota': {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Fargo', 'Bismarck', 'Grand Forks'], zip: '58102'},
  Ohio: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Columbus', 'Cleveland', 'Cincinnati', 'Dublin'], zip: '43215'},
  Oklahoma: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Oklahoma City', 'Tulsa', 'Norman'], zip: '73102'},
  Oregon: {tz: 'Pacific Time (PT)', iana: 'America/Los_Angeles', cities: ['Portland', 'Beaverton', 'Eugene'], zip: '97204'},
  Pennsylvania: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Philadelphia', 'Pittsburgh', 'King of Prussia', 'Harrisburg'], zip: '19103'},
  'Rhode Island': {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Providence', 'Warwick', 'Cranston'], zip: '02903'},
  'South Carolina': {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Charleston', 'Columbia', 'Greenville'], zip: '29401'},
  'South Dakota': {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Sioux Falls', 'Rapid City', 'Pierre'], zip: '57104'},
  Tennessee: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Nashville', 'Memphis', 'Franklin', 'Knoxville'], zip: '37201'},
  Texas: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Houston', 'Dallas', 'Austin', 'Plano', 'Irving', 'San Antonio'], zip: '77002'},
  Utah: {tz: 'Mountain Time (MT)', iana: 'America/Denver', cities: ['Salt Lake City', 'Lehi', 'Provo', 'Draper'], zip: '84101'},
  Vermont: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Burlington', 'Montpelier', 'Rutland'], zip: '05401'},
  Virginia: {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['McLean', 'Reston', 'Richmond', 'Arlington', 'Herndon'], zip: '22102'},
  Washington: {tz: 'Pacific Time (PT)', iana: 'America/Los_Angeles', cities: ['Seattle', 'Bellevue', 'Redmond', 'Tacoma'], zip: '98101'},
  'West Virginia': {tz: 'Eastern Time (ET)', iana: 'America/New_York', cities: ['Charleston', 'Morgantown', 'Huntington'], zip: '25301'},
  Wisconsin: {tz: 'Central Time (CT)', iana: 'America/Chicago', cities: ['Milwaukee', 'Madison', 'Green Bay'], zip: '53202'},
  Wyoming: {tz: 'Mountain Time (MT)', iana: 'America/Denver', cities: ['Cheyenne', 'Casper', 'Laramie'], zip: '82001'},
};

type SupportedCountry = 'United States' | 'India' | 'Canada' | 'Other';

const INDIA_STATES_DATA: Record<string, {tz: string; iana: string; cities: string[]; zip: string}> = {
  'Andhra Pradesh': {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati'], zip: '530001'},
  Assam: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Guwahati', 'Silchar', 'Dibrugarh'], zip: '781001'},
  Bihar: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Patna', 'Gaya', 'Bhagalpur'], zip: '800001'},
  Chandigarh: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Chandigarh'], zip: '160001'},
  Chhattisgarh: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Raipur', 'Bhilai', 'Bilaspur'], zip: '492001'},
  Delhi: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['New Delhi', 'Dwarka', 'Saket', 'Rohini'], zip: '110001'},
  Goa: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Panaji', 'Margao', 'Vasco da Gama'], zip: '403001'},
  Gujarat: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Ahmedabad', 'Surat', 'Vadodara', 'Gandhinagar', 'Rajkot'], zip: '380001'},
  Haryana: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Gurugram', 'Faridabad', 'Chandigarh', 'Panipat'], zip: '122001'},
  'Himachal Pradesh': {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Shimla', 'Dharamshala', 'Solan'], zip: '171001'},
  Jharkhand: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Ranchi', 'Jamshedpur', 'Dhanbad'], zip: '834001'},
  Karnataka: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'], zip: '560001'},
  Kerala: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur'], zip: '682001'},
  'Madhya Pradesh': {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Indore', 'Bhopal', 'Gwalior', 'Jabalpur'], zip: '452001'},
  Maharashtra: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Mumbai', 'Pune', 'Nagpur', 'Navi Mumbai', 'Thane'], zip: '400001'},
  Odisha: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Bhubaneswar', 'Cuttack', 'Rourkela'], zip: '751001'},
  Punjab: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Mohali', 'Chandigarh', 'Ludhiana', 'Amritsar'], zip: '160055'},
  Rajasthan: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Jaipur', 'Udaipur', 'Jodhpur', 'Kota'], zip: '302001'},
  'Tamil Nadu': {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'], zip: '600001'},
  Telangana: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Hyderabad', 'Warangal', 'Secunderabad'], zip: '500001'},
  'Uttar Pradesh': {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Noida', 'Lucknow', 'Greater Noida', 'Kanpur', 'Ghaziabad'], zip: '201301'},
  Uttarakhand: {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Dehradun', 'Haridwar', 'Haldwani'], zip: '248001'},
  'West Bengal': {tz: 'India Standard Time (IST)', iana: 'Asia/Kolkata', cities: ['Kolkata', 'Salt Lake', 'Howrah', 'Siliguri'], zip: '700001'},
};

const CANADA_PROVINCES_DATA: Record<string, {tz: string; iana: string; cities: string[]; zip: string}> = {
  Alberta: {tz: 'Mountain Time (MT)', iana: 'America/Edmonton', cities: ['Calgary', 'Edmonton', 'Red Deer', 'Lethbridge'], zip: 'T2P 1J9'},
  'British Columbia': {tz: 'Pacific Time (PT)', iana: 'America/Vancouver', cities: ['Vancouver', 'Victoria', 'Burnaby', 'Surrey', 'Kelowna'], zip: 'V6B 1A1'},
  Manitoba: {tz: 'Central Time (CT)', iana: 'America/Winnipeg', cities: ['Winnipeg', 'Brandon', 'Steinbach'], zip: 'R3C 0V8'},
  'New Brunswick': {tz: 'Atlantic Time (AT)', iana: 'America/Moncton', cities: ['Moncton', 'Fredericton', 'Saint John'], zip: 'E1C 1G2'},
  'Newfoundland and Labrador': {tz: 'Newfoundland Time (NT)', iana: 'America/St_Johns', cities: ["St. John's", 'Corner Brook', 'Mount Pearl'], zip: 'A1C 5R7'},
  'Northwest Territories': {tz: 'Mountain Time (MT)', iana: 'America/Yellowknife', cities: ['Yellowknife', 'Hay River'], zip: 'X1A 2P3'},
  'Nova Scotia': {tz: 'Atlantic Time (AT)', iana: 'America/Halifax', cities: ['Halifax', 'Dartmouth', 'Sydney'], zip: 'B3J 3K9'},
  Nunavut: {tz: 'Eastern Time (ET)', iana: 'America/Iqaluit', cities: ['Iqaluit', 'Rankin Inlet'], zip: 'X0A 0H0'},
  Ontario: {tz: 'Eastern Time (ET)', iana: 'America/Toronto', cities: ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Waterloo', 'Hamilton'], zip: 'M5V 2T6'},
  'Prince Edward Island': {tz: 'Atlantic Time (AT)', iana: 'America/Halifax', cities: ['Charlottetown', 'Summerside'], zip: 'C1A 4A4'},
  Quebec: {tz: 'Eastern Time (ET)', iana: 'America/Toronto', cities: ['Montreal', 'Quebec City', 'Laval', 'Gatineau'], zip: 'H2Y 1C6'},
  Saskatchewan: {tz: 'Central Standard Time (CST)', iana: 'America/Regina', cities: ['Saskatoon', 'Regina', 'Prince Albert'], zip: 'S4P 3Y2'},
  Yukon: {tz: 'Mountain Standard Time (MST)', iana: 'America/Whitehorse', cities: ['Whitehorse', 'Dawson City'], zip: 'Y1A 2B5'},
};

const COUNTRY_CONFIG: Record<
  SupportedCountry,
  {
    code: string;
    defaultState: string;
    stateLabel: string;
    stateValidationName: string;
    postalLabel: string;
    tzLabel: string;
    locationHeading: string;
    additionalPlaceholder: string;
    states: Record<string, {tz: string; iana: string; cities: string[]; zip: string}>;
  }
> = {
  'United States': {
    code: 'US',
    defaultState: 'New York',
    stateLabel: 'State (All 50 US States)',
    stateValidationName: 'US State',
    postalLabel: 'US ZIP Code',
    tzLabel: 'US Time Zone (Auto)',
    locationHeading: 'Job Location, Work Mode & Time Zone (DST-Aware)',
    additionalPlaceholder: 'Boston, MA',
    states: US_STATES_DATA,
  },
  India: {
    code: 'IN',
    defaultState: 'Karnataka',
    stateLabel: 'State / UT (India)',
    stateValidationName: 'State',
    postalLabel: 'PIN Code',
    tzLabel: 'India Time Zone (Auto)',
    locationHeading: 'Job Location, Work Mode & Time Zone (India)',
    additionalPlaceholder: 'Pune, Maharashtra',
    states: INDIA_STATES_DATA,
  },
  Canada: {
    code: 'CA',
    defaultState: 'Ontario',
    stateLabel: 'Province / Territory (Canada)',
    stateValidationName: 'Province',
    postalLabel: 'Postal Code',
    tzLabel: 'Canada Time Zone (Auto)',
    locationHeading: 'Job Location, Work Mode & Time Zone (DST-Aware)',
    additionalPlaceholder: 'Vancouver, BC',
    states: CANADA_PROVINCES_DATA,
  },
  Other: {
    code: 'GL',
    defaultState: 'International',
    stateLabel: 'State / Region / Province',
    stateValidationName: 'Region',
    postalLabel: 'Postal Code',
    tzLabel: 'Time Zone (Auto)',
    locationHeading: 'Job Location, Work Mode & Time Zone (International)',
    additionalPlaceholder: 'London, UK',
    states: {
      International: {tz: 'Coordinated Universal Time (UTC)', iana: 'UTC', cities: ['Remote / Global', 'London', 'Singapore', 'Sydney', 'Dubai', 'Berlin'], zip: '00000'},
      Europe: {tz: 'Central European Time (CET)', iana: 'Europe/Berlin', cities: ['Berlin', 'Amsterdam', 'Dublin', 'London', 'Paris'], zip: '10115'},
      'Asia-Pacific': {tz: 'Singapore Time (SGT)', iana: 'Asia/Singapore', cities: ['Singapore', 'Sydney', 'Melbourne', 'Tokyo'], zip: '018956'},
      'Middle East': {tz: 'Gulf Standard Time (GST)', iana: 'Asia/Dubai', cities: ['Dubai', 'Abu Dhabi', 'Riyadh', 'Doha'], zip: '00000'},
    },
  },
};

const SUPPORTED_COUNTRIES: SupportedCountry[] = ['United States', 'Canada', 'India', 'Other'];

const COUNTRY_TO_HIRING: Record<SupportedCountry, HiringCountry> = {
  'United States': 'USA',
  Canada: 'Canada',
  India: 'India',
  Other: 'Other',
};

const HIRING_TO_COUNTRY: Record<HiringCountry, SupportedCountry> = {
  USA: 'United States',
  Canada: 'Canada',
  India: 'India',
  Other: 'Other',
};

const APPROVAL_MANAGERS = [
  {name: 'Daniel Foster', email: 'daniel.foster@sages-demo.com'},
  {name: 'Sophia Martinez', email: 'sophia.martinez@sages-demo.com'},
  {name: 'Marcus Chen', email: 'marcus.chen@sages-demo.com'},
  {name: 'Priya Menon', email: 'priya.menon@sages-demo.com'},
] as const;

const KNOWN_SKILLS = [
  'Java', 'Spring Boot', 'Microservices', 'AWS', 'Azure', 'GCP', 'SQL', 'PostgreSQL',
  'Oracle', 'Python', 'React', 'TypeScript', 'Node.js', 'Angular', 'Kubernetes', 'Docker',
  'Terraform', 'Kafka', 'Snowflake', 'Tableau', 'Power BI', 'REST API', 'CI/CD', 'Jenkins',
  'Salesforce', 'SAP', 'ServiceNow', 'DevOps', 'Git', 'GraphQL', 'Redis', 'MongoDB', 'Spark',
];

function computeMonthsBetween(startIso: string, endIso: string): number {
  if (!startIso || !endIso) return 0;
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e <= s) return 0;
  const diffDays = (e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(1, Math.round(diffDays / 30.4375));
}

function buildBooleanString(title: string, primarySkills: string[]): string {
  const cleanTitle = title.trim() || 'Senior Java Developer';
  const words = cleanTitle.replace(/\b(senior|sr|jr|junior|lead|principal|staff)\b/gi, '').trim();
  const titleClause =
    words && words.toLowerCase() !== cleanTitle.toLowerCase()
      ? `("${cleanTitle}" OR "${words}")`
      : `("${cleanTitle}")`;
  if (!primarySkills.length) return titleClause;
  const skillClause = primarySkills
    .slice(0, 4)
    .map((s) => `"${s}"`)
    .join(' OR ');
  return `${titleClause} AND (${skillClause})`;
}

export function AddRequirementModal({
  open,
  onClose,
  defaultApprovalMode = 'manager',
}: AddRequirementModalProps) {
  const {
    clients,
    contacts,
    requirements,
    managedUsers,
    addRequirement,
    addClient,
    currentUser,
    notify,
  } = useAts();
  const isRecruiter =
    currentUser?.id === 'recruiter' ||
    currentUser?.role?.trim().toLowerCase() === 'recruiter';
  const jdFileRef = useRef<HTMLInputElement>(null);
  const recruiterDropdownRef = useRef<HTMLDivElement>(null);
  const clientDropdownRef = useRef<HTMLDivElement>(null);
  const contactDropdownRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<WizardStep>(1);
  const [reqCode, setReqCode] = useState('REQ-2026-00003');
  const [jobCode, setJobCode] = useState('JOB-US-2026-00003');

  // Step 1: Client Information
  const [sendClientToRecruiter, setSendClientToRecruiter] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [selectedContactId, setSelectedContactId] = useState('');
  const [contactDropdownOpen, setContactDropdownOpen] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [quickClientOpen, setQuickClientOpen] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcContact, setQcContact] = useState('');
  const [qcEmail, setQcEmail] = useState('');
  const [qcPhone, setQcPhone] = useState('');

  // Step 1: Job Information & Auto-Extract JD
  const [title, setTitle] = useState('');
  const [jobCategory, setJobCategory] = useState('Backend Engineering');
  const [jobFunction, setJobFunction] = useState('Software Development');
  const [department, setDepartment] = useState('Enterprise Engineering');
  const [openings, setOpenings] = useState('2');
  const [priority, setPriority] = useState<JobRequirement['priority']>('High');
  const [receivedDate, setReceivedDate] = useState('2026-12-21');
  const [deadlineDate, setDeadlineDate] = useState('2026-12-28');
  const [joiningDate, setJoiningDate] = useState('2027-01-12');
  const [jobStatus, setJobStatus] = useState<'Active' | 'On Hold' | 'Closed'>('Active');
  const [endClient, setEndClient] = useState('');

  const [importTab, setImportTab] = useState<JdImportTab>('paste');
  const [jdText, setJdText] = useState('');
  const [previewJdOpen, setPreviewJdOpen] = useState(false);
  const [uploadedJdName, setUploadedJdName] = useState('');

  // Skills
  const [skillCategory, setSkillCategory] = useState<'primary' | 'secondary' | 'preferred'>('primary');
  const [skillInput, setSkillInput] = useState('');
  const [primarySkills, setPrimarySkills] = useState<string[]>(['Java', 'Spring Boot']);
  const [secondarySkills, setSecondarySkills] = useState<string[]>(['AWS', 'SQL']);
  const [preferredSkills, setPreferredSkills] = useState<string[]>(['Kubernetes', 'React']);

  const [minExp, setMinExp] = useState('5');
  const [maxExp, setMaxExp] = useState('9');
  const [relExp, setRelExp] = useState('4');
  const [education, setEducation] = useState("Bachelor's in Computer Science");
  const [certifications, setCertifications] = useState('AWS Certified (Preferred)');
  const [booleanString, setBooleanString] = useState(
    '("Senior Java Developer" OR "Java Developer") AND ("Java" OR "Spring Boot")'
  );
  const [booleanEdited, setBooleanEdited] = useState(false);

  // Step 2: Location, Contract & Visa
  const [country, setCountry] = useState<SupportedCountry>('United States');
  const [usState, setUsState] = useState('New York');
  const [usCity, setUsCity] = useState('New York City');
  const [zipCode, setZipCode] = useState('10001');
  const [workMode, setWorkMode] = useState<JobRequirement['workMode']>('Hybrid');
  const [relocationRequired, setRelocationRequired] = useState<'No' | 'Yes'>('No');
  const [travelRequired, setTravelRequired] = useState<'No' | 'Yes'>('No');
  const [travelPct, setTravelPct] = useState('0');
  const [streetAddress, setStreetAddress] = useState('1200 Avenue of the Americas, Suite 400, New York City, NY');
  const [extraLocations, setExtraLocations] = useState<string[]>([]);

  const [employmentBase, setEmploymentBase] = useState<'Contract' | 'Full-Time' | 'Contract-to-Hire'>('Contract');
  const [engagementType, setEngagementType] = useState<'W2' | 'C2C' | '1099' | 'FTE'>('W2');
  const [contractStart, setContractStart] = useState('2027-01-12');
  const [contractEnd, setContractEnd] = useState('2028-01-11');
  const [extensionPossibility, setExtensionPossibility] = useState<'Yes' | 'No'>('Yes');
  const [contractStatus, setContractStatus] = useState<'Open' | 'On Hold' | 'Closed'>('Open');

  const [hiringCountry, setHiringCountry] = useState<HiringCountry>('USA');
  const [visaAllowed, setVisaAllowed] = useState<string[]>([...DEFAULT_WORK_AUTH_BY_COUNTRY.USA]);
  const [sponsorshipAvailable, setSponsorshipAvailable] = useState<'No' | 'Yes'>('No');
  const [h1bTransfer, setH1bTransfer] = useState<'Yes' | 'No'>('Yes');
  const [optAccepted, setOptAccepted] = useState<'No' | 'Yes'>('No');
  const [cptAccepted, setCptAccepted] = useState<'No' | 'Yes'>('No');
  const [visaRestrictions, setVisaRestrictions] = useState('');

  const [billRate, setBillRate] = useState('$95/hr');
  const [payRate, setPayRate] = useState('$68/hr');
  const [rateType, setRateType] = useState<'Hourly' | 'Annual'>('Hourly');

  // Step 3: Manager Approval Information
  const formatApprovalTimestamp = () =>
    new Date().toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

  const [approvalRequired, setApprovalRequired] = useState<'Yes' | 'No'>(
    defaultApprovalMode === 'auto' ? 'No' : 'Yes'
  );
  const [approvalManager, setApprovalManager] = useState<string>(APPROVAL_MANAGERS[0].name);
  const [managerApprovalStatus, setManagerApprovalStatus] = useState<
    'Pending' | 'Approved' | 'Rejected'
  >(defaultApprovalMode === 'auto' ? 'Approved' : 'Pending');
  const [assignedRecruiterId, setAssignedRecruiterId] = useState('');
  const [assignedRecruiterName, setAssignedRecruiterName] = useState('');
  const [recruiterDropdownOpen, setRecruiterDropdownOpen] = useState(false);
  const [recruiterSearch, setRecruiterSearch] = useState('');
  const [managerComments, setManagerComments] = useState('');
  const [approvalDateTime, setApprovalDateTime] = useState<string>(() =>
    formatApprovalTimestamp()
  );

  // Live DST-aware clock
  const [clockTick, setClockTick] = useState(() => Date.now());
  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setClockTick(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, [open]);

  // Reset IDs & defaults when opened
  useEffect(() => {
    if (!open) return;
    const seq = String(requirements.length + 1).padStart(5, '0');
    setReqCode(`REQ-2026-${seq}`);
    setJobCode(`JOB-${COUNTRY_CONFIG[country].code}-2026-${seq}`);
    setStep(1);
    setSendClientToRecruiter(false);
    setApprovalRequired(defaultApprovalMode === 'auto' ? 'No' : 'Yes');
    setManagerApprovalStatus(defaultApprovalMode === 'auto' ? 'Approved' : 'Pending');
    setApprovalDateTime(formatApprovalTimestamp());
    setRecruiterDropdownOpen(false);
    setRecruiterSearch('');
    setClientDropdownOpen(false);
    setClientSearch('');
    setContactDropdownOpen(false);
    setContactSearch('');
    setSelectedClientId('');
    setSelectedContactId('');
    setEndClient('');
    setQuickClientOpen(false);
    setPreviewJdOpen(false);
    setBooleanEdited(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultApprovalMode]);

  useEffect(() => {
    if (!recruiterDropdownOpen && !clientDropdownOpen && !contactDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        recruiterDropdownOpen &&
        recruiterDropdownRef.current &&
        !recruiterDropdownRef.current.contains(target)
      ) {
        setRecruiterDropdownOpen(false);
      }
      if (
        clientDropdownOpen &&
        clientDropdownRef.current &&
        !clientDropdownRef.current.contains(target)
      ) {
        setClientDropdownOpen(false);
      }
      if (
        contactDropdownOpen &&
        contactDropdownRef.current &&
        !contactDropdownRef.current.contains(target)
      ) {
        setContactDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [recruiterDropdownOpen, clientDropdownOpen, contactDropdownOpen]);

  const activeRecruiters = useMemo(() => {
    const fromManaged = managedUsers
      .filter((u) => {
        if (u.status !== 'Active') return false;
        const roleLower = String(u.role || '').toLowerCase();
        return (
          u.department === 'Recruitment' ||
          roleLower.includes('recruiter') ||
          roleLower.includes('team lead') ||
          roleLower.includes('recruitment')
        );
      })
      .map((u, idx) => ({
        id: u.employeeCode || u.id || `EMP-REC-${String(idx + 1).padStart(3, '0')}`,
        name: u.name,
        role: String(u.role || 'Recruiter'),
      }));

    if (fromManaged.length > 0) return fromManaged;

    return RECRUITMENT_ROLES.filter(
      (r) => r.id !== 'super-admin' && r.id !== 'admin'
    ).map((r) => ({
      id: `EMP-${r.initials}`,
      name: r.name,
      role: r.role,
    }));
  }, [managedUsers]);

  const filteredActiveRecruiters = useMemo(() => {
    const q = recruiterSearch.trim().toLowerCase();
    if (!q) return activeRecruiters;
    return activeRecruiters.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q)
    );
  }, [activeRecruiters, recruiterSearch]);

  const selectedRecruiter = useMemo(
    () =>
      activeRecruiters.find((r) => r.id === assignedRecruiterId) ||
      (assignedRecruiterName
        ? {
            id: assignedRecruiterId || 'ASSIGNED',
            name: assignedRecruiterName,
            role: 'Recruiter',
          }
        : null),
    [activeRecruiters, assignedRecruiterId, assignedRecruiterName]
  );

  const handleManagerStatusChange = (next: 'Pending' | 'Approved' | 'Rejected') => {
    setManagerApprovalStatus(next);
    setApprovalDateTime(formatApprovalTimestamp());
  };

  useEffect(() => {
    if (!booleanEdited) {
      setBooleanString(buildBooleanString(title, primarySkills));
    }
  }, [title, primarySkills, booleanEdited]);

  const authorizedClients = useMemo(() => {
    const tier = resolveClientRoleTier(currentUser);
    if (tier === 'admin') return clients;
    return filterAuthorizedClients(clients, currentUser, managedUsers);
  }, [clients, currentUser, managedUsers]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    const activeList = authorizedClients.filter((c) => c.status !== 'Blacklisted');
    if (!q) return activeList;
    return activeList.filter((c) =>
      `${c.companyName} ${c.clientCode || ''} ${c.industry || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [authorizedClients, clientSearch]);

  const selectedClient = useMemo(
    () =>
      selectedClientId
        ? authorizedClients.find((c) => c.id === selectedClientId) || null
        : null,
    [authorizedClients, selectedClientId]
  );

  // Load all contacts belonging to the selected client (Client Management POCs + fallback primary contact)
  const clientContacts = useMemo(() => {
    if (!selectedClient) return [];
    const targetName = selectedClient.companyName.trim().toLowerCase();
    const targetCode = (selectedClient.clientCode || '').trim().toLowerCase();

    const matched = contacts
      .filter((ct) => {
        if (ct.archived) return false;
        if (ct.isCompanyRecord) return false;
        if (ct.clientId && ct.clientId === selectedClient.id) return true;
        if (targetCode && ct.clientCode && ct.clientCode.trim().toLowerCase() === targetCode) {
          return true;
        }
        const ctCompany = (ct.company || '').trim().toLowerCase();
        return Boolean(targetName && ctCompany && ctCompany === targetName);
      })
      .map((ct) => ({
        id: ct.id,
        name: (ct.name || [ct.firstName, ct.lastName].filter(Boolean).join(' ')).trim() || 'Unnamed Contact',
        designation: ct.title || ct.contactRole || ct.roleType || '—',
        email: ct.email || ct.companyEmail || '',
        phone: ct.phone || ct.companyPhone || '',
        mobile: ct.mobileNumber || ct.alternateNumber || '',
        linkedIn: ct.linkedInUrl || ct.companyLinkedIn || '',
        primaryContact: Boolean(ct.primaryContact),
      }))
      .sort((a, b) => Number(b.primaryContact) - Number(a.primaryContact) || a.name.localeCompare(b.name));

    if (matched.length > 0) return matched;

    if (selectedClient.primaryContact?.trim()) {
      return [
        {
          id: `primary-${selectedClient.id}`,
          name: selectedClient.primaryContact.trim(),
          designation: 'Primary POC',
          email: selectedClient.email || '',
          phone: selectedClient.companyPhone || '',
          mobile: selectedClient.alternatePhone || '',
          linkedIn: selectedClient.companyLinkedIn || '',
          primaryContact: true,
        },
      ];
    }

    return [];
  }, [contacts, selectedClient]);

  const filteredClientContacts = useMemo(() => {
    const q = contactSearch.trim().toLowerCase();
    if (!q) return clientContacts;
    return clientContacts.filter((ct) =>
      `${ct.name} ${ct.designation} ${ct.email} ${ct.phone} ${ct.mobile}`
        .toLowerCase()
        .includes(q)
    );
  }, [clientContacts, contactSearch]);

  const clientContact = useMemo(
    () =>
      selectedContactId
        ? clientContacts.find((ct) => ct.id === selectedContactId) || null
        : null,
    [clientContacts, selectedContactId]
  );

  // Auto-select Primary Contact whenever the selected client changes
  useEffect(() => {
    if (!selectedClient) {
      setSelectedContactId('');
      return;
    }
    setSelectedContactId((prev) => {
      if (prev && clientContacts.some((ct) => ct.id === prev)) return prev;
      const primary = clientContacts.find((ct) => ct.primaryContact) || clientContacts[0];
      return primary?.id || '';
    });
  }, [selectedClient, clientContacts]);

  const countryMeta = COUNTRY_CONFIG[country];
  const availableStates = useMemo(() => Object.keys(countryMeta.states).sort(), [countryMeta]);
  const stateMeta =
    countryMeta.states[usState] ||
    countryMeta.states[countryMeta.defaultState] ||
    US_STATES_DATA['New York'];
  const autoDurationMonths = useMemo(
    () => computeMonthsBetween(contractStart, contractEnd),
    [contractStart, contractEnd]
  );

  const clientTimeLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: stateMeta.iana,
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short',
      }).format(new Date(clockTick));
    } catch {
      return '10:46 AM EST';
    }
  }, [stateMeta.iana, clockTick]);

  const localTimeLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(clockTick)),
    [clockTick]
  );

  const managerObj =
    APPROVAL_MANAGERS.find((m) => m.name === approvalManager) || APPROVAL_MANAGERS[0];

  const billNum = Number(billRate.replace(/[^\d.]/g, '')) || 0;
  const payNum = Number(payRate.replace(/[^\d.]/g, '')) || 0;
  const marginEst = Math.max(0, billNum - payNum);

  if (!open) return null;

  const handleCountryChange = (nextCountry: SupportedCountry) => {
    setCountry(nextCountry);
    const nextHiring = COUNTRY_TO_HIRING[nextCountry];
    setHiringCountry(nextHiring);
    setVisaAllowed([...DEFAULT_WORK_AUTH_BY_COUNTRY[nextHiring]]);
    const nextMeta = COUNTRY_CONFIG[nextCountry];
    const nextState = nextMeta.defaultState;
    const nextStateMeta = nextMeta.states[nextState];
    setUsState(nextState);
    setUsCity(nextStateMeta.cities[0]);
    setZipCode(nextStateMeta.zip);
    setStreetAddress(`1200 Main St, Suite 400, ${nextStateMeta.cities[0]}, ${nextState}`);
    setJobCode((prev) => prev.replace(/^JOB-[A-Z]{2}-/, `JOB-${nextMeta.code}-`));
  };

  const handleHiringCountryChange = (nextHiring: HiringCountry) => {
    setHiringCountry(nextHiring);
    setVisaAllowed([...DEFAULT_WORK_AUTH_BY_COUNTRY[nextHiring]]);
    const mappedCountry = HIRING_TO_COUNTRY[nextHiring];
    if (mappedCountry !== country) {
      setCountry(mappedCountry);
      const nextMeta = COUNTRY_CONFIG[mappedCountry];
      const nextState = nextMeta.defaultState;
      const nextStateMeta = nextMeta.states[nextState];
      setUsState(nextState);
      setUsCity(nextStateMeta.cities[0]);
      setZipCode(nextStateMeta.zip);
      setStreetAddress(`1200 Main St, Suite 400, ${nextStateMeta.cities[0]}, ${nextState}`);
      setJobCode((prev) => prev.replace(/^JOB-[A-Z]{2}-/, `JOB-${nextMeta.code}-`));
    }
  };

  const handleStateChange = (nextState: string) => {
    setUsState(nextState);
    const meta = countryMeta.states[nextState];
    if (meta) {
      setUsCity(meta.cities[0]);
      setZipCode(meta.zip);
      setStreetAddress(`1200 Main St, Suite 400, ${meta.cities[0]}, ${nextState}`);
    }
  };

  const handleAddSkill = () => {
    const val = skillInput.trim();
    if (!val) return;
    if (skillCategory === 'primary' && !primarySkills.includes(val)) {
      setPrimarySkills((prev) => [...prev, val]);
    } else if (skillCategory === 'secondary' && !secondarySkills.includes(val)) {
      setSecondarySkills((prev) => [...prev, val]);
    } else if (skillCategory === 'preferred' && !preferredSkills.includes(val)) {
      setPreferredSkills((prev) => [...prev, val]);
    }
    setSkillInput('');
  };

  const handleAutoExtractJd = () => {
    const source = jdText.trim();
    if (!source) {
      notify('Paste a Job Description or upload a JD file first.', 'warning');
      return;
    }
    const lower = source.toLowerCase();
    // Extract title from first meaningful line if empty
    const firstLine = source
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 3 && l.length < 72);
    if (firstLine && !title.trim()) {
      setTitle(firstLine.replace(/^(job title|role|position)\s*[:\-]\s*/i, ''));
    }

    // Match skills
    const detected = KNOWN_SKILLS.filter((sk) => lower.includes(sk.toLowerCase()));
    if (detected.length > 0) {
      setPrimarySkills(detected.slice(0, 4));
      if (detected.length > 4) setSecondarySkills(detected.slice(4, 7));
      if (detected.length > 7) setPreferredSkills(detected.slice(7, 10));
    }

    // Match experience
    const expMatch = source.match(/(\d+)\s*\+?\s*(?:-\s*(\d+)\s*)?(?:years|yrs)/i);
    if (expMatch) {
      setMinExp(expMatch[1]);
      setMaxExp(expMatch[2] || String(Number(expMatch[1]) + 4));
      setRelExp(String(Math.max(1, Number(expMatch[1]) - 1)));
    }

    // Match work mode
    if (lower.includes('remote')) setWorkMode('Remote');
    else if (lower.includes('onsite') || lower.includes('on-site')) setWorkMode('Onsite');
    else if (lower.includes('hybrid')) setWorkMode('Hybrid');

    // Match state/province
    for (const cName of SUPPORTED_COUNTRIES) {
      if (cName === 'Other') continue;
      const cStates = COUNTRY_CONFIG[cName].states;
      const matchedState = Object.keys(cStates).find((st) => lower.includes(st.toLowerCase()));
      if (matchedState) {
        setCountry(cName);
        const nextHiring = normalizeCountryValue(cName);
        setHiringCountry(nextHiring);
        setVisaAllowed([...DEFAULT_WORK_AUTH_BY_COUNTRY[nextHiring]]);
        setUsState(matchedState);
        const stMeta = cStates[matchedState];
        const cityFound = stMeta.cities.find((c) => lower.includes(c.toLowerCase()));
        const nextCity = cityFound || stMeta.cities[0];
        setUsCity(nextCity);
        setZipCode(stMeta.zip);
        setStreetAddress(`1200 Main St, Suite 400, ${nextCity}, ${matchedState}`);
        setJobCode((prev) => prev.replace(/^JOB-[A-Z]{2}-/, `JOB-${COUNTRY_CONFIG[cName].code}-`));
        break;
      }
    }

    // Match rate
    const rateMatch = source.match(/\$\s*(\d{2,3})\s*(?:\/|\s*per\s*)?(?:hr|hour)/i);
    if (rateMatch) {
      setBillRate(`$${rateMatch[1]}/hr`);
      setPayRate(`$${Math.max(35, Number(rateMatch[1]) - 25)}/hr`);
    }

    // Match visas for active hiring country
    const activeCountryOptions = WORK_AUTH_BY_COUNTRY[hiringCountry];
    const visas = activeCountryOptions.filter((v) =>
      lower.includes(v.toLowerCase().replace('-', ''))
    );
    if (visas.length > 0) setVisaAllowed(Array.from(new Set([...visaAllowed, ...visas])));

    notify(`Extracted ${detected.length || 2} skills & key JD details`, 'success');
  };

  const handleJdUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedJdName(file.name);
    if (!jdText.trim()) {
      setJdText(
        `Senior Java Developer — Houston, TX (Hybrid)\n5+ years experience with Java, Spring Boot, AWS, SQL, Kubernetes, Microservices.\nRate: $95/hr W2 / C2C. US Citizen or Green Card preferred.`
      );
    }
    notify(`Loaded JD file: ${file.name}`, 'success');
    e.target.value = '';
  };

  const handleQuickAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qcName.trim()) return;
    const newId = `cli-${Date.now()}`;
    addClient({
      id: newId,
      clientCode: `CLI-${Math.floor(100 + Math.random() * 899)}`,
      companyName: qcName.trim(),
      industry: 'Technology & Staffing',
      tier: 'Enterprise',
      status: 'Active',
      primaryContact: qcContact.trim() || 'Hiring Manager',
      email: qcEmail.trim() || `hiring@${qcName.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      msaStatus: 'Signed',
      msaFile: 'MSA_Draft.pdf',
      activeReqs: 1,
      totalRevenueYtd: 0,
      paymentTerms: 'Net 30',
      owner: currentUser?.name || 'Rohan Sharma',
    });
    setSelectedClientId(newId);
    setSelectedContactId('');
    setClientSearch('');
    setContactSearch('');
    setEndClient(`${qcName.trim()} (${qcName.trim()})`);
    setQuickClientOpen(false);
    setQcName('');
    setQcContact('');
    setQcEmail('');
    setQcPhone('');
    notify(`Client "${qcName.trim()}" added and selected`, 'success');
  };

  const toggleVisa = (v: string) => {
    setVisaAllowed((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));
  };

  const handleFinalize = (isDraft: boolean) => {
    if (!isDraft) {
      if (!selectedClient) {
        setStep(1);
        notify('Client Name is mandatory before verification.', 'warning');
        return;
      }
      if (!clientContact) {
        setStep(1);
        notify('Primary Contact is mandatory before verification.', 'warning');
        return;
      }
      if (!title.trim()) {
        setStep(1);
        notify('Job Title is mandatory before verification.', 'warning');
        return;
      }
      if (primarySkills.length === 0) {
        setStep(1);
        notify('At least one Primary Skill is mandatory before verification.', 'warning');
        return;
      }
      if (!usState || !usCity) {
        setStep(2);
        notify(`${countryMeta.stateValidationName} and City are mandatory before verification.`, 'warning');
        return;
      }
    }

    const needsApproval = approvalRequired === 'Yes';
    const finalApprovalTimestamp = approvalDateTime || formatApprovalTimestamp();
    const mappedEmp: JobRequirement['employmentType'] =
      employmentBase === 'Full-Time'
        ? 'Full-Time'
        : engagementType === 'C2C'
        ? 'Contract (C2C)'
        : 'Contract (W2)';

    const mappedStatus: JobRequirement['status'] = isDraft
      ? 'On Hold'
      : managerApprovalStatus === 'Rejected'
      ? 'Closed'
      : managerApprovalStatus === 'Approved' || !needsApproval
      ? 'Open'
      : 'Pending Approval';

    const effectiveAssignedRecruiter = selectedRecruiter?.name || 'Unassigned';

    const newReq: JobRequirement = {
      id: `req-${Date.now()}`,
      code: reqCode,
      title: title.trim() || 'Senior Java Developer',
      client: selectedClient?.companyName || '',
      pocId: sendClientToRecruiter ? clientContact?.id || undefined : undefined,
      pocName: sendClientToRecruiter ? clientContact?.name || undefined : undefined,
      sendClientToRecruiter,
      department: department.trim() || 'Enterprise Engineering',
      location: country === 'United States' ? `${usCity}, ${usState}` : `${usCity}, ${usState}, ${country}`,
      workMode,
      employmentType: mappedEmp,
      billRate: billRate.trim() || '$95/hr',
      payRate: payRate.trim() || '$68/hr',
      experience: `${minExp}-${maxExp} years`,
      openings: Math.max(1, Number(openings) || 1),
      priority,
      status: mappedStatus,
      hiringCountry,
      visaAllowed: visaAllowed.length ? visaAllowed : [...DEFAULT_WORK_AUTH_BY_COUNTRY[hiringCountry]],
      sponsorshipAvailable,
      h1bTransferAccepted: hiringCountry === 'USA' ? h1bTransfer : undefined,
      optAccepted: hiringCountry === 'USA' ? optAccepted : undefined,
      cptAccepted: hiringCountry === 'USA' ? cptAccepted : undefined,
      visaRestrictions: visaRestrictions.trim() || undefined,
      primarySkills: primarySkills.length ? primarySkills : ['Java', 'Spring Boot'],
      secondarySkills: [...secondarySkills, ...preferredSkills],
      description:
        jdText.trim() ||
        `Seeking a ${title.trim() || 'Senior Java Developer'} (${minExp}+ yrs exp) in ${usCity}, ${usState}${country === 'United States' ? '' : `, ${country}`} (${workMode}). Boolean: ${booleanString}`,
      assignedRecruiter: effectiveAssignedRecruiter,
      assignedRecruiterId: selectedRecruiter?.id || undefined,
      managerApprovalStatus,
      managerRemarks: managerComments.trim() || undefined,
      approvalDateTime: finalApprovalTimestamp,
      accountManager: selectedClient?.assignedSalesManager || selectedClient?.owner || managerObj.name,
      postedAt: receivedDate,
      jobStartDate: contractStart,
      expectedClosureDate: deadlineDate,
      slaHours: 24,
      submissionsCount: 0,
      syncedToRecruitment:
        !isDraft && (managerApprovalStatus === 'Approved' || !needsApproval),
      notes: [
        `Job ID: ${jobCode}`,
        `Engagement: ${employmentBase} · ${engagementType} (${autoDurationMonths} mos)`,
        `Extension: ${extensionPossibility}`,
        `Manager Approval: ${managerApprovalStatus} (${finalApprovalTimestamp})`,
        selectedRecruiter
          ? `Assigned Recruiter: ${selectedRecruiter.name} (${selectedRecruiter.id})`
          : '',
        managerComments.trim() ? `Manager Remarks: ${managerComments.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' | '),
      documents: uploadedJdName
        ? [{id: `jd-${Date.now()}`, name: uploadedJdName, type: 'JD', uploadedAt: receivedDate}]
        : [],
      activityHistory: [
        {
          id: `act-${Date.now()}`,
          text: isDraft
            ? `Saved as draft (${reqCode} · ${jobCode})`
            : `Manager Approval: ${managerApprovalStatus}${selectedRecruiter ? ` · Assigned Recruiter: ${selectedRecruiter.name} (${selectedRecruiter.id})` : ''}`,
          by: currentUser?.name || 'Rohan Sharma',
          at: new Date().toLocaleDateString(),
        },
      ],
    };

    addRequirement(newReq);
    notify(
      isDraft
        ? `${reqCode} saved as draft`
        : needsApproval
        ? `${reqCode} submitted for manager approval`
        : `${reqCode} published to Recruitment`,
      isDraft ? 'info' : 'success'
    );
    onClose();
  };

  const tabs: {id: WizardStep; label: string}[] = [
    {id: 1, label: '1. Client & Job Info (Auto-Extract JD)'},
    {id: 2, label: '2. Location, Contract & Visa Eligibility'},
    {id: 3, label: '3. Manager Approval Information'},
    {id: 4, label: '4. Review & Submit for Approval'},
  ];

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/55 backdrop-blur-[1px] flex items-center justify-center p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl max-h-[94vh] bg-slate-50 border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Add New US IT Job Requirement{' '}
              <span className="font-mono text-indigo-600 text-sm sm:text-base">
                ({reqCode} · {jobCode})
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Save as Draft, Save &amp; Continue between sections, or Submit for Verification.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Requirement modal"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Step Tabs + Mandatory Hint */}
        <div className="bg-white border-b border-slate-200 px-6 py-3 shrink-0 space-y-2">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {tabs.map((t) => {
              const active = step === t.id;
              const completed = step > t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStep(t.id)}
                  className={`text-left px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : completed
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <div className="text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-1.5">
            Job Title, Required Skills, {countryMeta.stateValidationName}, and City are mandatory before verification.
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* ======================= STEP 1 ======================= */}
          {step === 1 && (
            <>
              {/* 1. Client Information (Optional) */}
              <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-600" />
                    1. Client Information
                  </h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-600 font-medium">Send Client Info to Recruiter:</span>
                      <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden bg-slate-50">
                        <button
                          type="button"
                          onClick={() => setSendClientToRecruiter(true)}
                          className={`px-2.5 py-1 text-[11px] font-semibold ${
                            sendClientToRecruiter ? 'bg-indigo-600 text-white' : 'text-slate-600'
                          }`}
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setSendClientToRecruiter(false)}
                          className={`px-2.5 py-1 text-[11px] font-semibold ${
                            !sendClientToRecruiter ? 'bg-slate-800 text-white' : 'text-slate-600'
                          }`}
                        >
                          No
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuickClientOpen((p) => !p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                    >
                      <Plus className="w-3.5 h-3.5" /> Quick Add Client
                    </button>
                  </div>
                </div>

                {!sendClientToRecruiter && (
                  <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800">
                    Client details (Client Name, Client ID, and Contact info) will not be sent to or visible to Recruiters.
                  </div>
                )}

                {quickClientOpen && (
                  <form
                    onSubmit={handleQuickAddClient}
                    className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
                  >
                    <input
                      required
                      placeholder="Client Company Name *"
                      value={qcName}
                      onChange={(e) => setQcName(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      placeholder="Contact Name"
                      value={qcContact}
                      onChange={(e) => setQcContact(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    />
                    <input
                      type="email"
                      placeholder="Contact Email"
                      value={qcEmail}
                      onChange={(e) => setQcEmail(e.target.value)}
                      className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
                    />
                    <div className="flex gap-2">
                      <input
                        placeholder="Phone"
                        value={qcPhone}
                        onChange={(e) => setQcPhone(e.target.value)}
                        className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                      <button
                        type="submit"
                        className="px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 whitespace-nowrap"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {/* Searchable Client Name Dropdown */}
                  <div className="sm:col-span-2 relative" ref={clientDropdownRef}>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Client Name <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setClientDropdownOpen((o) => !o);
                        setContactDropdownOpen(false);
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-left flex items-center justify-between gap-2 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                    >
                      <span className="truncate">
                        {selectedClient ? (
                          <>
                            <span className="font-semibold text-slate-900">
                              {selectedClient.companyName}
                            </span>
                            {selectedClient.clientCode && (
                              <span className="ml-2 font-mono text-[11px] text-indigo-600">
                                {selectedClient.clientCode}
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="text-slate-400">
                            Search &amp; select client by Company Name or Client ID...
                          </span>
                        )}
                      </span>
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    {clientDropdownOpen && (
                      <div className="absolute left-0 right-0 mt-1.5 z-40 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
                        <div className="p-2 border-b border-slate-100 relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-4 top-4.5 pointer-events-none" />
                          <input
                            type="text"
                            autoFocus
                            value={clientSearch}
                            onChange={(e) => setClientSearch(e.target.value)}
                            placeholder="Search Company Name or Client ID..."
                            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-400"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                          {filteredClients.length === 0 ? (
                            <div className="px-3 py-4 text-center text-slate-400">
                              No clients match "{clientSearch}"
                            </div>
                          ) : (
                            filteredClients.map((cl) => {
                              const active = selectedClientId === cl.id;
                              return (
                                <button
                                  key={cl.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedClientId(cl.id);
                                    setSelectedContactId('');
                                    setContactSearch('');
                                    setEndClient(`${cl.companyName} (${cl.companyName})`);
                                    setClientDropdownOpen(false);
                                    setClientSearch('');
                                  }}
                                  className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-indigo-50/70 transition-colors ${
                                    active ? 'bg-indigo-50' : ''
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 truncate">
                                      {cl.companyName}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      <span className="font-mono text-indigo-600">
                                        {cl.clientCode || cl.id}
                                      </span>
                                      {cl.industry ? ` · ${cl.industry}` : ''}
                                      {cl.status ? ` · ${cl.status}` : ''}
                                    </div>
                                  </div>
                                  {active && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Client ID (Auto-populated) */}
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Client ID (Auto-populated)
                    </label>
                    <input
                      readOnly
                      value={selectedClient?.clientCode || selectedClient?.id || ''}
                      placeholder="Select a client to auto-populate"
                      className="w-full px-3 py-2 font-mono font-semibold border border-slate-100 rounded-xl bg-slate-50 text-indigo-700 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400"
                    />
                  </div>

                  {/* Searchable Primary Contact Dropdown */}
                  <div className="sm:col-span-2 relative" ref={contactDropdownRef}>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Primary Contact <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      disabled={!selectedClient}
                      onClick={() => {
                        setContactDropdownOpen((o) => !o);
                        setClientDropdownOpen(false);
                      }}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white text-left flex items-center justify-between gap-2 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed"
                    >
                      <span className="truncate">
                        {clientContact ? (
                          <>
                            <span className="font-semibold text-slate-900">
                              {clientContact.name}
                            </span>
                            {clientContact.designation && clientContact.designation !== '—' && (
                              <span className="text-slate-500"> · {clientContact.designation}</span>
                            )}
                            {clientContact.email && (
                              <span className="text-indigo-600 font-mono text-[11px]">
                                {' '}
                                ({clientContact.email})
                              </span>
                            )}
                          </>
                        ) : selectedClient ? (
                          <span className="text-slate-400">
                            {clientContacts.length > 0
                              ? 'Search & select primary contact...'
                              : 'No contacts found for this client'}
                          </span>
                        ) : (
                          <span className="text-slate-400">Select a client first...</span>
                        )}
                      </span>
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>

                    {contactDropdownOpen && selectedClient && (
                      <div className="absolute left-0 right-0 mt-1.5 z-40 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
                        <div className="p-2 border-b border-slate-100 relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-4 top-4.5 pointer-events-none" />
                          <input
                            type="text"
                            autoFocus
                            value={contactSearch}
                            onChange={(e) => setContactSearch(e.target.value)}
                            placeholder="Search contact name, designation, or email..."
                            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-400"
                          />
                        </div>
                        <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
                          {filteredClientContacts.length === 0 ? (
                            <div className="px-3 py-4 text-center text-slate-400">
                              No contacts found for {selectedClient.companyName}.
                            </div>
                          ) : (
                            filteredClientContacts.map((ct) => {
                              const active = selectedContactId === ct.id;
                              return (
                                <button
                                  key={ct.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedContactId(ct.id);
                                    setContactDropdownOpen(false);
                                    setContactSearch('');
                                  }}
                                  className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-indigo-50/70 transition-colors ${
                                    active ? 'bg-indigo-50' : ''
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-slate-900 truncate">
                                      {ct.name}
                                      {ct.primaryContact && (
                                        <span className="ml-1.5 text-[10px] font-semibold text-amber-700">
                                          · Primary
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      {ct.designation}
                                      {ct.email ? (
                                        <>
                                          {' · '}
                                          <span className="font-mono text-indigo-600">
                                            {ct.email}
                                          </span>
                                        </>
                                      ) : null}
                                    </div>
                                  </div>
                                  {active && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Contact Designation (Auto-populated) */}
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Contact Designation (Auto-populated)
                    </label>
                    <input
                      readOnly
                      value={clientContact?.designation || ''}
                      placeholder="Auto-populated"
                      className="w-full px-3 py-2 border border-slate-100 rounded-xl bg-slate-50 text-slate-800 font-medium placeholder:text-slate-400"
                    />
                  </div>

                  {/* Contact Email (Auto-populated) */}
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Contact Email (Auto-populated)
                    </label>
                    <input
                      readOnly
                      value={clientContact?.email || ''}
                      placeholder="Auto-populated"
                      className="w-full px-3 py-2 font-mono border border-slate-100 rounded-xl bg-slate-50 text-indigo-700 placeholder:font-sans placeholder:text-slate-400"
                    />
                  </div>

                  {/* Contact Phone (Auto-populated) */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Contact Phone (Auto-populated)
                    </label>
                    <input
                      readOnly
                      value={clientContact?.phone || ''}
                      placeholder="Auto-populated"
                      className="w-full px-3 py-2 font-mono border border-slate-100 rounded-xl bg-slate-50 text-slate-800 placeholder:font-sans placeholder:text-slate-400"
                    />
                  </div>

                  {/* Contact Mobile Number (Auto-populated) */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Contact Mobile Number (Auto-populated)
                    </label>
                    <input
                      readOnly
                      value={clientContact?.mobile || ''}
                      placeholder="Auto-populated"
                      className="w-full px-3 py-2 font-mono border border-slate-100 rounded-xl bg-slate-50 text-slate-800 placeholder:font-sans placeholder:text-slate-400"
                    />
                  </div>

                  {/* Contact LinkedIn Profile (Auto-populated) */}
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Contact LinkedIn Profile (Auto-populated)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        readOnly
                        value={clientContact?.linkedIn || ''}
                        placeholder="Auto-populated"
                        className="flex-1 min-w-0 px-3 py-2 font-mono border border-slate-100 rounded-xl bg-slate-50 text-indigo-700 placeholder:font-sans placeholder:text-slate-400"
                      />
                      {clientContact?.linkedIn && (
                        <a
                          href={
                            clientContact.linkedIn.startsWith('http')
                              ? clientContact.linkedIn
                              : `https://${clientContact.linkedIn}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          title="Open LinkedIn Profile"
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50 whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-indigo-600" /> Open
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* 2. Job Information & Auto-Extract JD */}
              <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-600" />
                  2. Job Information &amp; Auto-Extract JD
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Job Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Senior Java Developer"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Job ID (Auto)</label>
                    <input
                      readOnly
                      value={jobCode}
                      className="w-full px-3 py-2 font-mono font-semibold border border-slate-100 rounded-xl bg-slate-50 text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Requirement ID (Auto)</label>
                    <input
                      readOnly
                      value={reqCode}
                      className="w-full px-3 py-2 font-mono font-semibold border border-slate-100 rounded-xl bg-slate-50 text-indigo-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sales Executive (Auto)</label>
                    <input
                      readOnly
                      value={currentUser?.name || 'Rohan Sharma'}
                      className="w-full px-3 py-2 border border-slate-100 rounded-xl bg-slate-50 text-slate-700 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Job Category</label>
                    <input
                      value={jobCategory}
                      onChange={(e) => setJobCategory(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Job Function</label>
                    <input
                      value={jobFunction}
                      onChange={(e) => setJobFunction(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Department</label>
                    <input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Number of Openings</label>
                    <input
                      type="number"
                      min={1}
                      value={openings}
                      onChange={(e) => setOpenings(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Job Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as JobRequirement['priority'])}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Normal">Normal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Received Date</label>
                    <input
                      type="date"
                      value={receivedDate}
                      onChange={(e) => setReceivedDate(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Submission Deadline</label>
                    <input
                      type="date"
                      value={deadlineDate}
                      onChange={(e) => setDeadlineDate(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Expected Joining Date</label>
                    <input
                      type="date"
                      value={joiningDate}
                      onChange={(e) => setJoiningDate(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Job Status</label>
                    <select
                      value={jobStatus}
                      onChange={(e) => setJobStatus(e.target.value as typeof jobStatus)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Client / End Client</label>
                    <input
                      value={endClient}
                      onChange={(e) => setEndClient(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                </div>

                {/* JD Import & Auto-Extract */}
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
                      {(
                        [
                          {id: 'paste', label: 'Paste JD'},
                          {id: 'upload', label: 'Upload JD (PDF/DOC)'},
                          {id: 'email', label: 'Import Email'},
                          {id: 'manual', label: 'Manual Entry'},
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setImportTab(tab.id)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                            importTab === tab.id
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleAutoExtractJd}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Auto-Extract Job Details
                    </button>
                  </div>

                  {importTab === 'upload' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white border border-dashed border-indigo-300">
                      <div className="flex items-center gap-2 text-xs text-slate-700">
                        <FileText className="w-4 h-4 text-indigo-600" />
                        <span>{uploadedJdName || 'Upload PDF, DOC, DOCX, or TXT Job Description'}</span>
                      </div>
                      <input
                        ref={jdFileRef}
                        type="file"
                        accept=".pdf,.doc,.docx,.txt"
                        onChange={handleJdUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => jdFileRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold hover:bg-indigo-100"
                      >
                        <Upload className="w-3.5 h-3.5" /> Choose File
                      </button>
                    </div>
                  )}

                  <textarea
                    rows={4}
                    value={jdText}
                    onChange={(e) => setJdText(e.target.value)}
                    placeholder="Paste the complete US client Job Description here (headings, bullet points, skills, experience, location, rate, visa)..."
                    className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-indigo-400"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setJdText('');
                        setUploadedJdName('');
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewJdOpen(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <Eye className="w-3 h-3" /> Preview Original JD
                    </button>
                  </div>
                </div>

                {/* Categorized Technical Skills */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900">
                      Categorized Technical Skills (Editable &amp; Searchable)
                    </h4>
                    <div className="flex items-center gap-2">
                      <select
                        value={skillCategory}
                        onChange={(e) => setSkillCategory(e.target.value as typeof skillCategory)}
                        className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="primary">Primary Skills</option>
                        <option value="secondary">Secondary Skills</option>
                        <option value="preferred">Preferred Skills</option>
                      </select>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                        <input
                          value={skillInput}
                          onChange={(e) => setSkillInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddSkill();
                            }
                          }}
                          placeholder="Add skill..."
                          className="pl-8 pr-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white w-40"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddSkill}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-3 space-y-2">
                      <div className="text-[11px] font-bold text-indigo-800">A. Primary Skills (Essential)</div>
                      <div className="flex flex-wrap gap-1.5">
                        {primarySkills.map((sk) => (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-[11px] font-semibold text-indigo-700"
                          >
                            {sk}
                            <button
                              type="button"
                              onClick={() => setPrimarySkills((p) => p.filter((x) => x !== sk))}
                              className="text-indigo-400 hover:text-rose-500"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="bg-sky-50/40 border border-sky-100 rounded-xl p-3 space-y-2">
                      <div className="text-[11px] font-bold text-sky-800">B. Secondary Skills (Supporting)</div>
                      <div className="flex flex-wrap gap-1.5">
                        {secondarySkills.map((sk) => (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-sky-200 text-[11px] font-semibold text-sky-700"
                          >
                            {sk}
                            <button
                              type="button"
                              onClick={() => setSecondarySkills((p) => p.filter((x) => x !== sk))}
                              className="text-sky-400 hover:text-rose-500"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                      <div className="text-[11px] font-bold text-slate-700">C. Preferred Skills (Optional)</div>
                      <div className="flex flex-wrap gap-1.5">
                        {preferredSkills.map((sk) => (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
                          >
                            {sk}
                            <button
                              type="button"
                              onClick={() => setPreferredSkills((p) => p.filter((x) => x !== sk))}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Experience, Education, Certifications */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Min Exp (Yrs)</label>
                    <input
                      type="number"
                      value={minExp}
                      onChange={(e) => setMinExp(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Max Exp (Yrs)</label>
                    <input
                      type="number"
                      value={maxExp}
                      onChange={(e) => setMaxExp(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Relevant Exp</label>
                    <input
                      type="number"
                      value={relExp}
                      onChange={(e) => setRelExp(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Education</label>
                    <input
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Certifications</label>
                    <input
                      value={certifications}
                      onChange={(e) => setCertifications(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                </div>

                {/* Boolean String */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Auto-Generated Dice Boolean Search String (Editable)
                  </label>
                  <textarea
                    rows={2}
                    value={booleanString}
                    onChange={(e) => {
                      setBooleanEdited(true);
                      setBooleanString(e.target.value);
                    }}
                    className="w-full px-3.5 py-2 font-mono text-xs bg-indigo-50/40 border border-indigo-200 rounded-xl text-indigo-900 focus:outline-none focus:border-indigo-400"
                  />
                </div>
              </section>
            </>
          )}

          {/* ======================= STEP 2 ======================= */}
          {step === 2 && (
            <section className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-indigo-600" />
                    3. Location, Contract, Rate &amp; Visa Eligibility
                  </h3>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-mono font-semibold text-indigo-800">
                    <Clock className="w-3.5 h-3.5" />
                    Client ({stateMeta.tz.match(/\(([^)]+)\)/)?.[1] || 'ET'}): {clientTimeLabel} | Recruiter Local: {localTimeLabel}
                  </div>
                </div>

                {/* Job Location */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-800">
                    {countryMeta.locationHeading}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Country <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={country}
                        onChange={(e) => handleCountryChange(e.target.value as SupportedCountry)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-medium text-slate-800"
                      >
                        {SUPPORTED_COUNTRIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {countryMeta.stateLabel} <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={usState}
                        onChange={(e) => handleStateChange(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      >
                        {availableStates.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        City (Auto-Loaded) <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={usCity}
                        onChange={(e) => setUsCity(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      >
                        {stateMeta.cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        {countryMeta.postalLabel}
                      </label>
                      <input
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value)}
                        className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Work Mode <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={workMode}
                        onChange={(e) => setWorkMode(e.target.value as JobRequirement['workMode'])}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      >
                        <option value="Hybrid">Hybrid</option>
                        <option value="Remote">Remote</option>
                        <option value="Onsite">Onsite</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {countryMeta.tzLabel}
                      </label>
                      <input
                        readOnly
                        value={stateMeta.tz}
                        className="w-full px-3 py-2 border border-slate-100 rounded-xl bg-slate-50 font-medium text-slate-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Relocation Required</label>
                      <select
                        value={relocationRequired}
                        onChange={(e) => setRelocationRequired(e.target.value as 'No' | 'Yes')}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      >
                        <option value="No">No</option>
                        <option value="Yes">Yes</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Travel Required &amp; %</label>
                      <div className="flex gap-2">
                        <select
                          value={travelRequired}
                          onChange={(e) => setTravelRequired(e.target.value as 'No' | 'Yes')}
                          className="w-20 px-2 py-2 border border-slate-200 rounded-xl bg-white"
                        >
                          <option value="No">No</option>
                          <option value="Yes">Yes</option>
                        </select>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={travelPct}
                          onChange={(e) => setTravelPct(e.target.value)}
                          className="flex-1 min-w-0 px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                        />
                      </div>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Street Address</label>
                      <input
                        value={streetAddress}
                        onChange={(e) => setStreetAddress(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={() => setExtraLocations((p) => [...p, ''])}
                        className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Additional Location
                      </button>
                    </div>
                  </div>
                  {extraLocations.map((loc, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      <input
                        placeholder={`Additional Location #${idx + 1} (e.g. ${countryMeta.additionalPlaceholder})`}
                        value={loc}
                        onChange={(e) =>
                          setExtraLocations((prev) =>
                            prev.map((item, i) => (i === idx ? e.target.value : item))
                          )
                        }
                        className="flex-1 px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setExtraLocations((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Employment Type & Contract Duration */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    Employment Type, Engagement Classification (W2 / C2C / 1099) &amp; Contract Duration
                  </h4>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-semibold">
                      SAGES Payroll Services
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 text-[10px] font-semibold">
                      Hourly {engagementType}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Employment Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={employmentBase}
                      onChange={(e) => setEmploymentBase(e.target.value as typeof employmentBase)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Contract">Contract</option>
                      <option value="Full-Time">Full-Time</option>
                      <option value="Contract-to-Hire">Contract-to-Hire</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Engagement Type <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={engagementType}
                      onChange={(e) => setEngagementType(e.target.value as typeof engagementType)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="W2">W2</option>
                      <option value="C2C">C2C</option>
                      <option value="1099">1099</option>
                      <option value="FTE">FTE</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Contract Start Date</label>
                    <input
                      type="date"
                      value={contractStart}
                      onChange={(e) => setContractStart(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Contract End Date</label>
                    <input
                      type="date"
                      value={contractEnd}
                      onChange={(e) => setContractEnd(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div className="bg-indigo-50/60 border border-indigo-100 rounded-xl px-3 py-2">
                    <div className="text-[10px] text-indigo-500 font-medium">Auto Duration</div>
                    <div className="text-sm font-bold font-mono text-indigo-700">
                      {autoDurationMonths} Months
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Extension Possibility</label>
                    <select
                      value={extensionPossibility}
                      onChange={(e) => setExtensionPossibility(e.target.value as 'Yes' | 'No')}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Expected Joining Date</label>
                    <input
                      type="date"
                      value={joiningDate}
                      onChange={(e) => setJoiningDate(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">Contract Status</label>
                    <select
                      value={contractStatus}
                      onChange={(e) => setContractStatus(e.target.value as typeof contractStatus)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="Open">Open</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Job Requirement – Work Authorization Settings */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-indigo-600" />
                      Work Authorization Settings
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Select the hiring country and all accepted work authorizations for this requirement.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setVisaAllowed([...WORK_AUTH_BY_COUNTRY[hiringCountry]])}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-semibold hover:bg-slate-100"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisaAllowed([])}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-500 font-semibold hover:bg-slate-50"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* A. Select Hiring Country */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-700">
                    A. Select Hiring Country <span className="text-rose-500">*</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {HIRING_COUNTRIES.map((hc) => {
                      const active = hiringCountry === hc;
                      return (
                        <button
                          key={hc}
                          type="button"
                          onClick={() => handleHiringCountryChange(hc)}
                          className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {hc}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* B / C / D. Multi-select Work Authorization */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-bold text-slate-700">
                      {hiringCountry === 'USA'
                        ? 'B. USA – Work Authorization'
                        : hiringCountry === 'Canada'
                        ? 'C. Canada – Work Authorization'
                        : hiringCountry === 'India'
                        ? 'D. India – Work Authorization'
                        : 'Other – Work Authorization'}{' '}
                      <span className="font-normal text-slate-500">(Allow multiple selections)</span>
                    </div>
                    <span className="text-[11px] font-mono text-indigo-700 font-semibold">
                      {visaAllowed.length} selected
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {WORK_AUTH_BY_COUNTRY[hiringCountry].map((visa) => {
                      const active = visaAllowed.includes(visa);
                      return (
                        <button
                          key={visa}
                          type="button"
                          onClick={() => toggleVisa(visa)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                          {visa}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {hiringCountry === 'India' && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] leading-relaxed font-medium text-amber-900">
                    {INDIA_OCI_NOTICE}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-1 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Visa Sponsorship Available
                    </label>
                    <select
                      value={sponsorshipAvailable}
                      onChange={(e) => setSponsorshipAvailable(e.target.value as 'No' | 'Yes')}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>
                  {hiringCountry === 'USA' && (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          H-1B Transfer Accepted
                        </label>
                        <select
                          value={h1bTransfer}
                          onChange={(e) => setH1bTransfer(e.target.value as 'Yes' | 'No')}
                          className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                        >
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          OPT / CPT Accepted
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={optAccepted}
                            onChange={(e) => setOptAccepted(e.target.value as 'No' | 'Yes')}
                            className="px-2 py-2 border border-slate-200 rounded-xl bg-white"
                          >
                            <option value="No">OPT: No</option>
                            <option value="Yes">OPT: Yes</option>
                          </select>
                          <select
                            value={cptAccepted}
                            onChange={(e) => setCptAccepted(e.target.value as 'No' | 'Yes')}
                            className="px-2 py-2 border border-slate-200 rounded-xl bg-white"
                          >
                            <option value="No">CPT: No</option>
                            <option value="Yes">CPT: Yes</option>
                          </select>
                        </div>
                      </div>
                    </>
                  )}
                  <div className={hiringCountry === 'USA' ? '' : 'sm:col-span-1 lg:col-span-3'}>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Expiration / Restrictions
                    </label>
                    <input
                      value={visaRestrictions}
                      onChange={(e) => setVisaRestrictions(e.target.value)}
                      placeholder="Client visa restrictions or verification notes..."
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Salary & Rate Structure (USD) */}
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Salary &amp; Rate Structure (USD)</h4>
                    <p className="text-[11px] text-slate-500">
                      Commercial rate details visible only to authorized personnel.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {!isRecruiter && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Client Bill Rate</label>
                        <input
                          value={billRate}
                          onChange={(e) => setBillRate(e.target.value)}
                          className="w-full px-3 py-2 font-mono font-semibold border border-slate-200 rounded-xl bg-white"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Target Pay Rate</label>
                      <input
                        value={payRate}
                        onChange={(e) => setPayRate(e.target.value)}
                        className="w-full px-3 py-2 font-mono font-semibold border border-slate-200 rounded-xl bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">Rate Type</label>
                      <select
                        value={rateType}
                        onChange={(e) => setRateType(e.target.value as 'Hourly' | 'Annual')}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                      >
                        <option value="Hourly">Hourly</option>
                        <option value="Annual">Annual</option>
                      </select>
                    </div>
                    {!isRecruiter && (
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-3 py-2">
                        <div className="text-[10px] text-emerald-700 font-medium">Est. Gross Margin</div>
                        <div className="font-mono font-bold text-emerald-800 text-sm">
                          ${marginEst.toFixed(0)}/{rateType === 'Hourly' ? 'hr' : 'yr'}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ======================= STEP 3 ======================= */}
          {step === 3 && (
            <section className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  3. Manager Approval Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Manager Approval Required?
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['Yes', 'No'] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setApprovalRequired(opt);
                            handleManagerStatusChange(opt === 'No' ? 'Approved' : 'Pending');
                          }}
                          className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                            approvalRequired === opt
                              ? 'bg-blue-600 text-white border-blue-600'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Approval Manager <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={approvalManager}
                      onChange={(e) => setApprovalManager(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                    >
                      {APPROVAL_MANAGERS.map((m) => (
                        <option key={m.email} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Manager Email (Auto)
                    </label>
                    <input
                      readOnly
                      value={managerObj.email}
                      className="w-full px-3 py-2 font-mono border border-slate-100 rounded-xl bg-slate-50 text-blue-700"
                    />
                  </div>
                </div>

                {/* 4 Required Manager Approval Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 text-xs">
                  {/* 1. Manager Approval Status */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      1. Manager Approval Status
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['Pending', 'Approved', 'Rejected'] as const).map((st) => {
                        const isActive = managerApprovalStatus === st;
                        const activeStyle =
                          st === 'Approved'
                            ? 'bg-teal-600 text-white border-teal-600'
                            : st === 'Rejected'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-amber-600 text-white border-amber-600';
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleManagerStatusChange(st)}
                            className={`py-2 px-2 rounded-xl border text-xs font-semibold transition-colors ${
                              isActive
                                ? activeStyle
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {st}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Approval Date & Time */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      4. Approval Date &amp; Time <span className="font-normal text-slate-400">(Auto-generated)</span>
                    </label>
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono tabular-nums text-slate-800">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{approvalDateTime}</span>
                    </div>
                  </div>

                  {/* 2. Assign Recruiter (Searchable Dropdown) */}
                  <div className="md:col-span-2" ref={recruiterDropdownRef}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="text-[11px] font-semibold text-slate-700">
                        2. Assign Recruiter <span className="font-normal text-slate-400">(Active Recruiters)</span>
                      </label>
                      {selectedRecruiter && (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-teal-700 font-semibold">
                          <UserCheck className="w-3.5 h-3.5" />
                          Current: {selectedRecruiter.name} ({selectedRecruiter.id})
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setRecruiterDropdownOpen((prev) => !prev)}
                        className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs bg-white border border-slate-200 rounded-xl hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
                      >
                        {selectedRecruiter ? (
                          <div className="flex items-center gap-2 min-w-0 text-left">
                            <span className="font-semibold text-slate-900 truncate">
                              {selectedRecruiter.name}
                            </span>
                            <span className="font-mono text-[11px] text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded-md shrink-0">
                              {selectedRecruiter.id}
                            </span>
                            <span className="text-[11px] text-slate-500 truncate hidden sm:inline">
                              · {selectedRecruiter.role}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            Select an active recruiter...
                          </span>
                        )}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {selectedRecruiter && (
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation();
                                setAssignedRecruiterId('');
                                setAssignedRecruiterName('');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.stopPropagation();
                                  setAssignedRecruiterId('');
                                  setAssignedRecruiterName('');
                                }
                              }}
                              title="Clear selection"
                              className="p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            >
                              <X className="w-3.5 h-3.5" />
                            </span>
                          )}
                          <ChevronDown
                            className={`w-4 h-4 text-slate-400 transition-transform ${
                              recruiterDropdownOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      {recruiterDropdownOpen && (
                        <div className="absolute z-40 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
                          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                autoFocus
                                value={recruiterSearch}
                                onChange={(e) => setRecruiterSearch(e.target.value)}
                                placeholder="Search recruiter by name or employee ID..."
                                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                              />
                            </div>
                          </div>
                          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                            {filteredActiveRecruiters.length === 0 ? (
                              <div className="px-4 py-5 text-center text-xs text-slate-500">
                                No active recruiters match "{recruiterSearch}".
                              </div>
                            ) : (
                              filteredActiveRecruiters.map((rec) => {
                                const isSelected = selectedRecruiter?.id === rec.id;
                                return (
                                  <button
                                    key={rec.id}
                                    type="button"
                                    onClick={() => {
                                      setAssignedRecruiterId(rec.id);
                                      setAssignedRecruiterName(rec.name);
                                      setRecruiterDropdownOpen(false);
                                      setRecruiterSearch('');
                                    }}
                                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                                      isSelected
                                        ? 'bg-blue-50/80 text-blue-950'
                                        : 'hover:bg-slate-50 text-slate-800'
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="font-semibold text-xs truncate">
                                          {rec.name}
                                        </span>
                                        <span className="font-mono text-[11px] text-blue-700 shrink-0">
                                          {rec.id}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-500 mt-0.5">
                                        {rec.role} · Active
                                      </div>
                                    </div>
                                    {isSelected && (
                                      <Check className="w-4 h-4 text-blue-600 shrink-0" />
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 3. Manager Remarks */}
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1.5">
                      3. Manager Remarks
                    </label>
                    <textarea
                      rows={3}
                      value={managerComments}
                      onChange={(e) => setManagerComments(e.target.value)}
                      placeholder="Enter approval or rejection comments..."
                      className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ======================= STEP 4 ======================= */}
          {step === 4 && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Review &amp; Submit for Approval — <span className="font-mono text-indigo-600">{reqCode}</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                  {approvalRequired === 'Yes' ? `Manager: ${managerObj.name}` : 'Auto-Approve'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-slate-900 mb-1">Client &amp; Job Info</div>
                  <div><span className="text-slate-500">Title: </span><strong>{title || 'Senior Java Developer'}</strong></div>
                  <div><span className="text-slate-500">Client: </span>{selectedClient?.companyName || '—'} {selectedClient?.clientCode ? `(${selectedClient.clientCode})` : ''}{!sendClientToRecruiter && <span className="ml-1 text-[10px] font-semibold text-amber-700">· Hidden from Recruiter</span>}</div>
                  <div><span className="text-slate-500">Primary Contact: </span>{clientContact ? `${clientContact.name}${clientContact.designation && clientContact.designation !== '—' ? ` · ${clientContact.designation}` : ''}` : '—'}{!sendClientToRecruiter && <span className="ml-1 text-[10px] font-semibold text-amber-700">· Not sent</span>}</div>
                  <div><span className="text-slate-500">Job ID: </span><span className="font-mono">{jobCode}</span></div>
                  <div><span className="text-slate-500">Openings / Priority: </span>{openings} · {priority}</div>
                  <div><span className="text-slate-500">Experience: </span>{minExp}–{maxExp} yrs</div>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-slate-900 mb-1">Location &amp; Contract</div>
                  <div><span className="text-slate-500">Hiring Country: </span>{hiringCountry}</div>
                  <div><span className="text-slate-500">Location: </span>{usCity}, {usState} {zipCode}</div>
                  <div><span className="text-slate-500">Work Mode / TZ: </span>{workMode} · {stateMeta.tz}</div>
                  <div><span className="text-slate-500">Contract: </span>{employmentBase} ({engagementType})</div>
                  <div><span className="text-slate-500">Duration: </span>{autoDurationMonths} Months (Ext: {extensionPossibility})</div>
                  <div><span className="text-slate-500">Accepted Auth: </span>{visaAllowed.length > 0 ? `${visaAllowed.slice(0, 4).join(', ')}${visaAllowed.length > 4 ? ` +${visaAllowed.length - 4}` : ''}` : 'None selected'}</div>
                  <div><span className="text-slate-500">Sponsorship: </span>{sponsorshipAvailable}</div>
                  {hiringCountry === 'India' && visaAllowed.includes('OCI Card Holder') && (
                    <div className="mt-1 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10px] font-medium text-amber-800">
                      OCI reminder: Verify visa and employment eligibility under applicable Indian rules.
                    </div>
                  )}
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-slate-900 mb-1">Commercial &amp; Manager Approval</div>
                  {isRecruiter ? (
                    <div><span className="text-slate-500">Target Pay Rate: </span><span className="font-mono">{payRate}</span></div>
                  ) : (
                    <>
                      <div><span className="text-slate-500">Bill / Pay Rate: </span><strong className="font-mono text-blue-700">{billRate}</strong> / <span className="font-mono">{payRate}</span></div>
                      <div><span className="text-slate-500">Est. Margin: </span><strong className="text-teal-700 font-mono">${marginEst}/hr</strong></div>
                    </>
                  )}
                  <div><span className="text-slate-500">Approval Status: </span><strong>{managerApprovalStatus}</strong></div>
                  <div><span className="text-slate-500">Assigned Recruiter: </span>{selectedRecruiter ? `${selectedRecruiter.name} (${selectedRecruiter.id})` : 'Unassigned'}</div>
                  <div><span className="text-slate-500">Approval Date &amp; Time: </span><span className="font-mono">{approvalDateTime}</span></div>
                </div>
              </div>

              <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-3.5 text-xs">
                <div className="font-bold text-indigo-900 mb-1">Dice Boolean Search String</div>
                <div className="font-mono text-indigo-800">{booleanString}</div>
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="bg-white border-t border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleFinalize(true)}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Save as Draft
            </button>
            {step < 4 && (
              <button
                type="button"
                onClick={() => setStep((prev) => Math.min(4, prev + 1) as WizardStep)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Save &amp; Continue
              </button>
            )}
            <button
              type="button"
              onClick={() => handleFinalize(false)}
              className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs"
            >
              Submit for Manager Approval
            </button>
          </div>
        </div>
      </div>

      {/* Preview Original JD Overlay */}
      {previewJdOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/60 flex items-center justify-center p-4"
          onClick={(e) => {
            e.stopPropagation();
            setPreviewJdOpen(false);
          }}
        >
          <div
            className="w-full max-w-2xl max-h-[82vh] bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Original Job Description Preview</span>
              <button
                type="button"
                onClick={() => setPreviewJdOpen(false)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
              {jdText.trim() || 'No Job Description text pasted yet.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
