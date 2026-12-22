import {Candidate, OnlineStatus} from '../types/ats';

const FIRST_NAMES = [
  'Aarav', 'Abigail', 'Adam', 'Adrian', 'Aisha', 'Aiden', 'Akash', 'Alan', 'Alex', 'Alice',
  'Alicia', 'Allison', 'Amanda', 'Amber', 'Amelia', 'Amit', 'Ananya', 'Andrea', 'Andrew', 'Angela',
  'Anita', 'Anna', 'Anthony', 'Arjun', 'Ashley', 'Austin', 'Ava', 'Avery', 'Barbara', 'Benjamin',
  'Blake', 'Brandon', 'Brian', 'Brianna', 'Brittany', 'Brooke', 'Caleb', 'Cameron', 'Carlos', 'Caroline',
  'Carter', 'Catherine', 'Charles', 'Charlotte', 'Chloe', 'Christian', 'Christopher', 'Claire', 'Clara', 'Colin',
  'Connor', 'Courtney', 'Daniel', 'Danielle', 'David', 'Deepak', 'Derek', 'Diana', 'Diego', 'Dominic',
  'Dylan', 'Edward', 'Elena', 'Eli', 'Elijah', 'Elizabeth', 'Ella', 'Emily', 'Emma', 'Eric',
  'Erica', 'Erin', 'Ethan', 'Eva', 'Evan', 'Evelyn', 'Evelyna', 'Faith', 'Felix', 'Gabriel',
  'Gavin', 'George', 'Grace', 'Grant', 'Gregory', 'Hannah', 'Harper', 'Harrison', 'Heather', 'Henry',
  'Hunter', 'Ian', 'Isaac', 'Isabella', 'Isaiah', 'Jack', 'Jackson', 'Jacob', 'Jade', 'James',
];

const LAST_NAMES = [
  'Adams', 'Agarwal', 'Allen', 'Alvarez', 'Anderson', 'Bailey', 'Baker', 'Banerjee', 'Barnes', 'Bell',
  'Bennett', 'Bhatia', 'Brooks', 'Brown', 'Bryant', 'Butler', 'Campbell', 'Carter', 'Castillo', 'Chakraborty',
  'Chandra', 'Chaudhary', 'Chen', 'Clark', 'Coleman', 'Collins', 'Cook', 'Cooper', 'Cox', 'Cruz',
  'Das', 'Davis', 'Desai', 'Diaz', 'Edwards', 'Ellis', 'Evans', 'Fisher', 'Flores', 'Ford',
  'Foster', 'Garcia', 'Garg', 'Gomez', 'Gonzalez', 'Gordon', 'Graham', 'Grant', 'Gray', 'Green',
  'Griffin', 'Gupta', 'Hall', 'Hamilton', 'Harris', 'Harrison', 'Hayes', 'Henderson', 'Hernandez', 'Hill',
  'Howard', 'Hughes', 'Iyer', 'Jackson', 'Jain', 'James', 'Jenkins', 'Jha', 'Johnson', 'Jones',
  'Jordan', 'Joshi', 'Kapoor', 'Kelly', 'Khan', 'Kim', 'King', 'Kumar', 'Lee', 'Lewis',
  'Long', 'Lopez', 'Malhotra', 'Martin', 'Martinez', 'Mehta', 'Miller', 'Mishra', 'Mitchell', 'Moore',
  'Morales', 'Morgan', 'Morris', 'Murphy', 'Myers', 'Nair', 'Nelson', 'Nguyen', 'Ortiz', 'Patel',
];

const ROLE_PROFILES: {
  title: string;
  primarySkills: string[];
  secondarySkills: string[];
  preferredSkills: string[];
  certifications: string[];
  summaryLead: string;
  rateRange: [number, number];
}[] = [
  {
    title: 'Senior Business Analyst',
    primarySkills: ['Business Analysis', 'SQL', 'Tableau', 'Requirements Gathering', 'Stakeholder Management'],
    secondarySkills: ['JIRA', 'Confluence', 'Agile', 'Scrum', 'Excel'],
    preferredSkills: ['Process Improvement', 'Documentation', 'Data Analysis'],
    certifications: ['CBAP', 'PMI-PBA'],
    summaryLead: 'Translates complex business requirements into clear technical specifications, dashboards, and measurable process improvements.',
    rateRange: [65, 92],
  },
  {
    title: 'Lead Data Analyst',
    primarySkills: ['Data Analysis', 'SQL', 'Tableau', 'Power BI', 'Python'],
    secondarySkills: ['Snowflake', 'DAX', 'Data Modeling', 'Statistics', 'ETL'],
    preferredSkills: ['Data Interpretation & Reporting', 'Stakeholder Management', 'Business Analysis'],
    certifications: ['Microsoft PL-300', 'Tableau Desktop Specialist'],
    summaryLead: 'Delivers executive KPI reporting, SQL analytics pipelines, and self-service BI dashboards across enterprise datasets.',
    rateRange: [68, 95],
  },
  {
    title: 'Senior Java Full Stack Developer',
    primarySkills: ['Java', 'Spring Boot', 'Microservices', 'React', 'SQL'],
    secondarySkills: ['Kafka', 'AWS', 'Docker', 'Kubernetes', 'REST API'],
    preferredSkills: ['TypeScript', 'CI/CD', 'PostgreSQL'],
    certifications: ['AWS Certified Developer', 'Oracle Certified Java SE'],
    summaryLead: 'Designs high-throughput Spring Boot microservices and responsive React applications deployed on cloud-native infrastructure.',
    rateRange: [75, 108],
  },
  {
    title: 'Cloud Data Engineer',
    primarySkills: ['Python', 'SQL', 'Snowflake', 'Apache Spark', 'AWS'],
    secondarySkills: ['Airflow', 'dbt', 'Terraform', 'Redshift', 'ETL'],
    preferredSkills: ['Data Analysis', 'Kafka', 'GCP'],
    certifications: ['SnowPro Core', 'AWS Data Engineer'],
    summaryLead: 'Builds fault-tolerant batch and streaming data pipelines enabling enterprise analytics and ML feature stores.',
    rateRange: [78, 112],
  },
  {
    title: 'Business Intelligence Developer',
    primarySkills: ['Tableau', 'Power BI', 'SQL', 'Data Analysis', 'ETL'],
    secondarySkills: ['SSIS', 'SSRS', 'Snowflake', 'Oracle', 'Data Warehousing'],
    preferredSkills: ['Business Process Analysis', 'KPI Design', 'Python'],
    certifications: ['Tableau Certified Data Analyst', 'AZ-900'],
    summaryLead: 'Specializes in dimensional modeling, automated ETL workflows, and interactive executive BI reporting suites.',
    rateRange: [64, 88],
  },
  {
    title: 'Frontend React Engineer',
    primarySkills: ['React', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'Next.js'],
    secondarySkills: ['Redux', 'GraphQL', 'Jest', 'Cypress', 'REST API'],
    preferredSkills: ['Accessibility', 'Web Performance', 'Figma'],
    certifications: ['Meta Front-End Developer'],
    summaryLead: 'Creates accessible, performant React and TypeScript interfaces with modular component architectures.',
    rateRange: [70, 100],
  },
  {
    title: 'DevOps & Platform Engineer',
    primarySkills: ['AWS', 'Kubernetes', 'Terraform', 'Docker', 'CI/CD'],
    secondarySkills: ['Jenkins', 'GitHub Actions', 'Linux', 'Prometheus', 'Grafana'],
    preferredSkills: ['Python', 'Ansible', 'Helm'],
    certifications: ['CKA', 'AWS Solutions Architect'],
    summaryLead: 'Automates multi-region cloud infrastructure, Kubernetes operations, and zero-downtime deployment pipelines.',
    rateRange: [78, 115],
  },
  {
    title: 'QA Automation Lead',
    primarySkills: ['Selenium', 'Playwright', 'TypeScript', 'API Testing', 'SQL'],
    secondarySkills: ['Postman', 'Cypress', 'JIRA', 'CI/CD', 'TestNG'],
    preferredSkills: ['Performance Testing', 'JMeter', 'Agile'],
    certifications: ['ISTQB CTAL'],
    summaryLead: 'Leads shift-left automation frameworks across UI, API, and regression suites for enterprise releases.',
    rateRange: [58, 82],
  },
  {
    title: 'Technical Product Manager',
    primarySkills: ['Product Management', 'Agile', 'Stakeholder Management', 'SQL', 'Roadmapping'],
    secondarySkills: ['JIRA', 'Analytics', 'A/B Testing', 'Requirements Gathering', 'UX Collaboration'],
    preferredSkills: ['Tableau', 'OKRs', 'Customer Discovery'],
    certifications: ['CSPO', 'PMC-III'],
    summaryLead: 'Drives platform roadmaps from discovery through launch by aligning engineering, data, and executive stakeholders.',
    rateRange: [76, 110],
  },
  {
    title: 'Salesforce Solutions Architect',
    primarySkills: ['Salesforce', 'Apex', 'Lightning Web Components', 'SOQL', 'Integrations'],
    secondarySkills: ['Sales Cloud', 'Service Cloud', 'MuleSoft', 'Flow Builder', 'REST API'],
    preferredSkills: ['CPQ', 'Data Migration', 'Agile'],
    certifications: ['Salesforce Application Architect', 'PD1'],
    summaryLead: 'Architects scalable multi-cloud Salesforce implementations, automated flows, and ERP/CRM integrations.',
    rateRange: [85, 125],
  },
];

const LOCATIONS: {city: string; tz: string}[] = [
  {city: 'Houston, TX', tz: 'CST'},
  {city: 'Austin, TX', tz: 'CST'},
  {city: 'Dallas, TX', tz: 'CST'},
  {city: 'Chicago, IL', tz: 'CST'},
  {city: 'New York, NY', tz: 'EST'},
  {city: 'Atlanta, GA', tz: 'EST'},
  {city: 'Charlotte, NC', tz: 'EST'},
  {city: 'Boston, MA', tz: 'EST'},
  {city: 'San Jose, CA', tz: 'PST'},
  {city: 'Seattle, WA', tz: 'PST'},
  {city: 'Denver, CO', tz: 'MST'},
  {city: 'Phoenix, AZ', tz: 'MST'},
  {city: 'San Francisco, CA', tz: 'PST'},
  {city: 'Raleigh, NC', tz: 'EST'},
  {city: 'Jersey City, NJ', tz: 'EST'},
  {city: 'Columbus, OH', tz: 'EST'},
  {city: 'Minneapolis, MN', tz: 'CST'},
  {city: 'Tampa, FL', tz: 'EST'},
  {city: 'Detroit, MI', tz: 'EST'},
  {city: 'Irving, TX', tz: 'CST'},
];

const WORK_AUTHS: Candidate['workAuthorization'][] = [
  'US Citizen',
  'Green Card',
  'H1-B',
  'OPT/CPT',
  'TN Visa',
];

const RELOCATIONS: Candidate['relocation'][] = ['Open', 'Remote Only', 'Local Only'];

const AVAILABILITIES = [
  'Immediate',
  '1 week notice',
  '2 weeks notice',
  '30 days notice',
];

const ONLINE_STATUSES: OnlineStatus[] = [
  'Online Now',
  'Recently Active',
  'Offline',
  'Inactive',
];

const LAST_ACTIVE_LABELS: Record<OnlineStatus, string[]> = {
  'Online Now': ['Active now', '2 min ago', '5 min ago'],
  'Recently Active': ['18 min ago', '42 min ago', '2 hrs ago', 'Yesterday'],
  Offline: ['2 days ago', '4 days ago', '6 days ago'],
  Inactive: ['12 days ago', '19 days ago', '28 days ago'],
};

const EDUCATION_LEVELS = [
  "Master's in Computer Science",
  "Master's in Data Analytics",
  "Bachelor's in Computer Science",
  "Bachelor's in Information Systems",
  'MBA in Business Analytics',
  "Bachelor's in Engineering",
];

const UNIVERSITIES = [
  {name: 'University of Texas at Austin', location: 'Austin, TX'},
  {name: 'Georgia Institute of Technology', location: 'Atlanta, GA'},
  {name: 'University of Illinois Urbana-Champaign', location: 'Champaign, IL'},
  {name: 'Arizona State University', location: 'Tempe, AZ'},
  {name: 'University of Houston', location: 'Houston, TX'},
  {name: 'Northeastern University', location: 'Boston, MA'},
  {name: 'University of Washington', location: 'Seattle, WA'},
  {name: 'Rutgers University', location: 'New Brunswick, NJ'},
  {name: 'North Carolina State University', location: 'Raleigh, NC'},
  {name: 'University of Colorado Boulder', location: 'Boulder, CO'},
];

const EMPLOYERS = [
  'Northstar Financial Group',
  'BluePeak Health Systems',
  'Redwood Logistics Corp',
  'HarborTech Solutions',
  'Summit Cloud Analytics',
  'Crestline Retail Group',
  'Oakridge Energy Services',
  'Beacon Digital Systems',
  'Clearwater Insurance Partners',
  'Silverline Telecommunications',
];

function buildDiceCandidates(count: number): Candidate[] {
  const list: Candidate[] = new Array(count);

  for (let i = 0; i < count; i++) {
    // Bijective mapping across 100 x 100 pairs => guaranteed 1,000 unique names
    const firstIdx = i % FIRST_NAMES.length;
    const block = Math.floor(i / FIRST_NAMES.length);
    const lastIdx = (i * 7 + block * 13) % LAST_NAMES.length;
    const first = FIRST_NAMES[firstIdx];
    const last = LAST_NAMES[lastIdx];
    const name = `${first} ${last}`;
    const initials = `${first[0]}${last[0]}`.toUpperCase();
    const slug = `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, '');

    const role = ROLE_PROFILES[i % ROLE_PROFILES.length];
    const loc = LOCATIONS[(i * 3 + block) % LOCATIONS.length];
    const workAuth = WORK_AUTHS[(i * 2 + block) % WORK_AUTHS.length];
    const relocation = RELOCATIONS[(i + block) % RELOCATIONS.length];
    const onlineStatus = ONLINE_STATUSES[i % 10 < 2 ? 0 : i % 10 < 5 ? 1 : i % 10 < 8 ? 2 : 3];
    const activePool = LAST_ACTIVE_LABELS[onlineStatus];
    const lastActive = activePool[i % activePool.length];

    const experienceYears = 3 + ((i * 3) % 13); // 3..15 yrs
    const rate = role.rateRange[0] + ((i * 5) % (role.rateRange[1] - role.rateRange[0] + 1));
    const currentSalaryK = 92 + ((i * 7) % 78); // $92k..$169k
    const matchPercent = 72 + ((i * 11) % 27); // 72..98%

    const updatedDay = 1 + ((i * 5) % 21); // Dec 01..Dec 21, 2026
    const profileUpdated = `2026-12-${String(updatedDay).padStart(2, '0')}`;
    const numId = String(i + 1).padStart(4, '0');
    const id = `dice-${numId}`;

    const eduLevel = EDUCATION_LEVELS[i % EDUCATION_LEVELS.length];
    const uni = UNIVERSITIES[i % UNIVERSITIES.length];
    const emp1 = EMPLOYERS[i % EMPLOYERS.length];
    const emp2 = EMPLOYERS[(i + 3) % EMPLOYERS.length];
    const startYr1 = 2022 - (i % 3);
    const startYr2 = startYr1 - (2 + (i % 3));
    const gradYear = String(2026 - experienceYears - 1);

    const phoneArea = 210 + ((i * 17) % 690);
    const phoneMid = 200 + ((i * 13) % 780);
    const phoneEnd = 1000 + ((i * 29) % 8999);

    list[i] = {
      id,
      name,
      initials,
      title: role.title,
      location: loc.city,
      timeZone: loc.tz,
      email: `${slug}.${numId}@dice-talent.example.com`,
      phone: `(${phoneArea}) ${phoneMid}-${phoneEnd}`,
      linkedInUrl: `https://linkedin.com/in/${slug}-${numId}`,
      boardSource: 'dice',
      stage: 'Sourced',
      onlineStatus,
      lastActive,
      profileUpdated,
      experienceYears,
      educationLevel: eduLevel,
      workAuthorization: workAuth,
      availability: AVAILABILITIES[i % AVAILABILITIES.length],
      expectedRate: `$${rate}/hr`,
      currentSalary: `$${currentSalaryK},000/yr`,
      relocation,
      matchPercent,
      shortlisted: false,
      viewed: false,
      summary: `${experienceYears}+ years as a ${role.title}. ${role.summaryLead}`,
      primarySkills: role.primarySkills,
      secondarySkills: role.secondarySkills,
      preferredSkills: role.preferredSkills,
      certifications: role.certifications,
      employmentHistory: [
        {
          company: emp1,
          role: role.title,
          period: `${startYr1} – Present`,
          location: loc.city,
          highlights: [
            `Delivered core initiatives using ${role.primarySkills.slice(0, 3).join(', ')}.`,
            'Partnered with cross-functional business and engineering teams to meet SLA milestones.',
          ],
        },
        {
          company: emp2,
          role: role.title.replace(/^(Senior |Lead )/, ''),
          period: `${startYr2} – ${startYr1}`,
          location: loc.city,
          highlights: [
            `Implemented scalable workflows leveraging ${role.secondarySkills.slice(0, 3).join(', ')}.`,
            'Improved reporting turnaround and operational reliability across stakeholder groups.',
          ],
        },
      ],
      education: [
        {
          institution: uni.name,
          degree: eduLevel,
          year: gradYear,
          location: uni.location,
        },
      ],
      resumeVersions: [
        {
          id: `rv-${numId}`,
          fileName: `${first}_${last}_Resume_2026.pdf`,
          uploadedAt: profileUpdated,
          format: 'PDF',
          sizeKb: 180 + ((i * 19) % 240),
          note: 'Imported from Dice resume search',
          summary: `${role.title} with ${experienceYears} years experience in ${role.primarySkills.slice(0, 3).join(', ')}.`,
        },
      ],
      profileChanges: [],
      notes: [],
      communications: [],
      ownerRecruiter: 'Unassigned',
    };
  }

  return list;
}

export const SEED_DICE_CANDIDATES: Candidate[] = buildDiceCandidates(1000);

export const DICE_SEED_MAP: ReadonlyMap<string, Candidate> = new Map(
  SEED_DICE_CANDIDATES.map((c) => [c.id, c])
);
