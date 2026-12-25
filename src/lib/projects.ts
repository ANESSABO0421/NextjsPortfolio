export interface ProjectModule {
  title: string;
  description: string;
  points?: string[];
}

export interface ProjectPerson {
  role: string;
  scope: string;
}

export interface Project {
  id: string;
  name: string;
  /** Where the name breaks when it is set as large as the screen. */
  lines?: string[];
  /** What it is, in words a client would use. */
  kind: string;
  /** One plain sentence or two: who it is for and what it does. */
  summary: string;
  /** For search engines and link previews. */
  description: string;
  about: string;
  /** Its colour, wherever it appears. */
  stock: string;
  year: string;
  role: string;
  team: string;
  place: string;
  link?: { href: string; label: string };
  /** The full-length film. `sound` when it has a soundtrack. */
  film: { src: string; sound?: boolean };
  figures?: { value: string; label: string }[];
  /** Two lines for the scene where the old forms turn into the film. */
  paper?: string[];
  built: string[];
  modules?: ProjectModule[];
  people?: ProjectPerson[];
  stack: string[];
}

export interface ProjectDetail extends Project {
  index: number;
  next: Project;
}

/** Every project has a short silent loop and a poster, cut from its own film. */
export const loopOf = (id: string) => `/film/${id}.mp4`;
export const posterOf = (id: string) => `/film/${id}.jpg`;

// In the order they are shown. The last one leads back to the first.
const projects: Project[] = [
  {
    id: "d-aide-nexus",
    name: "D-AIDE Nexus",
    lines: ["D-AIDE", "Nexus"],
    kind: "Admissions and university processing ERP",
    summary:
      "Takes a student from a learning centre’s admission form to a university enrollment number, with documents, payments and checks in one place.",
    description:
      "D-AIDE Nexus is a multi-role admission ERP for an education partner network, covering documents, payments, bank reconciliation, verification and university submission.",
    about:
      "An education partner network needed learning-centre admissions and university processing in the same place. Centres admit students through a one-page form that saves itself, upload documents and payment receipts, and submit for review. Staff verify the documents, match receipts to imported bank statements, export verified students in each university’s Excel format, and record the enrollment numbers that come back.",
    stock: "#ffb52e",
    year: "2026",
    role: "Full-stack development",
    team: "Built with one other developer, as a team of two",
    place: "Kerala, India",
    film: { src: "/video/D-Aide-Nexus.mp4" },
    built: [
      "A one-page admission form that saves itself, says exactly what each section still needs, and previews files in place.",
      "Receipt screenshots are read automatically, then matched to bank credits by reference and amount, with duplicates caught.",
      "A guided checklist for verifying documents and payments, with every decision kept in an audit log.",
      "Each university gets its own Excel format and document bundle, and enrollment numbers come back in by import.",
    ],
    modules: [
      {
        title: "Catalogue builder",
        description: "A step-by-step builder for universities, boards, courses, specialisations, sessions, fees and required documents.",
        points: ["Single-file Excel import, checked row by row before anything is saved.", "Codes for catalogue entries are generated, not typed."],
      },
      {
        title: "One-page admission form",
        description: "Every section saves itself, so a learning centre can work through an application in one place and in any order.",
        points: ["Locked sections explain exactly what is missing.", "Required documents are highlighted, and files preview in place."],
      },
      {
        title: "Payments and bank reconciliation",
        description: "OCR reads the amount, UTR, date and payer from receipt screenshots, which cuts manual payment entry.",
        points: ["Bank statements import from PDF, scanned PDF, Excel, CSV and images.", "Credits are matched to receipts by reference and amount, with duplicate detection."],
      },
      {
        title: "Verification",
        description: "A guided checklist for staff to approve or return each document and payment.",
        points: ["A full audit log, so any decision can be traced later."],
      },
      {
        title: "University processing",
        description: "Export templates for each university, with a drag-and-drop column editor and a live preview.",
        points: [
          "Each batch produces an Excel sheet and a zip of documents, organised by university, course and application.",
          "Enrollment numbers go in one at a time or in bulk from Excel.",
        ],
      },
      {
        title: "Roles and security",
        description: "Super Admin, Admin and centre roles, with session authentication, bcrypt and data scoped to each centre.",
        points: ["Private, versioned file storage on Backblaze B2 through the S3 API, opened with signed links.", "PostgreSQL on Neon with Drizzle ORM, and Upstash Redis for caching and sessions."],
      },
      {
        title: "Architecture and testing",
        description: "An npm-workspaces monorepo with shared Zod schemas and TypeScript types, deployed on Render.",
        points: ["Backend tests run in Vitest against in-memory PostgreSQL through PGlite.", "Browser workflows are tested with Playwright."],
      },
    ],
    stack: [
      "Next.js", "React.js", "TypeScript", "TanStack Query", "Tailwind CSS", "shadcn/ui", "GSAP",
      "Node.js", "Express.js", "Zod", "bcrypt", "PostgreSQL", "Neon", "Drizzle ORM", "Redis", "Upstash",
      "Backblaze B2", "S3 API", "PaddleOCR", "Tesseract.js", "SheetJS", "ExcelJS",
      "Vitest", "PGlite", "Playwright", "Render",
    ],
  },
  {
    id: "obsera",
    name: "Obsera",
    kind: "Operations platform for an academy group",
    summary: "Replaced an academy group’s legacy software. Admissions, payroll, attendance, leave and studio bookings across three regional offices.",
    description:
      "Obsera is an ERP and operations platform for an educational academy group, covering admissions, fee ledgers, attendance, leave, payroll and studio bookings across Calicut, Malappuram and Kasargod.",
    about:
      "Obsera runs an academy group with six brands, among them ALANS Academy, XY-NEX and Aide, from offices in Calicut, Malappuram and Kasargod. It replaced the group’s old academy software and brought student admissions, fee ledgers, faculty recording sessions, field marketing, attendance, leave and payroll into one system.",
    stock: "#ff9ec4",
    year: "2026",
    role: "Full-stack architecture and development",
    team: "XY-NEX and ALANS",
    place: "Kerala, India",
    film: { src: "/video/obsera-ad-film.mp4" },
    paper: ["Every form,", "one app."],
    figures: [
      { value: "8,757+", label: "admission records" },
      { value: "81", label: "employees" },
      { value: "6", label: "academy brands" },
      { value: "3", label: "regional offices" },
    ],
    built: [
      "Admissions and fee ledgers for several brands, with split fee buckets, EMI tracking and an accountant’s check before a seat is confirmed.",
      "Attendance that needs both the office Wi-Fi and a GPS position inside the branch’s perimeter.",
      "Leave that climbs three desks: department head, HR manager, then CEO or super admin.",
      "Bookings for three recording studios, with slides and notes verified before hours count towards pay.",
      "Private file storage, opened only through links that expire after 15 minutes.",
      "Jobs that close forgotten check-ins at 11 pm and warn about instalments before they are due.",
    ],
    modules: [
      {
        title: "Admissions and fee ledger",
        description: "One admission engine for six academy brands, with separate admission and course fees and one to four instalments.",
        points: [
          "Fee structures and instalment plans set per brand.",
          "An accountant verifies the payment before the admission is confirmed.",
          "Reminders go out three, two and one day before an instalment is due.",
          "Student documents and IDs carry QR codes, and receipts are generated as PDFs.",
        ],
      },
      {
        title: "Attendance",
        description: "Checks an employee’s GPS position against the office perimeter in Calicut, Malappuram or Kasargod, alongside the company Wi-Fi.",
        points: ["A radius of 50 to 100 metres around each office.", "Late check-ins need a reason, reviewed by HR and an admin.", "Open sessions are closed automatically at 11 pm."],
      },
      {
        title: "Faculty and recording studios",
        description: "Faculty book Studio 1, 2 or 3 by subject and module. The production head checks slides and notes before the hours go to payroll.",
        points: ["A booking calendar that locks slots and prevents clashes.", "Slides and class notes are required before sign-off.", "Hourly pay and travel allowance are worked out from the approved hours."],
      },
      {
        title: "Leave",
        description: "A leave request moves from department head to HR manager to super admin, with quotas enforced along the way.",
        points: ["Monthly and annual paid-leave allowances.", "Half days, full days and medical attachments.", "Approved leave updates attendance and payroll by itself."],
      },
      {
        title: "Payroll",
        description: "Monthly pay slips for salaried staff and hourly payouts for studio faculty.",
        points: ["Net pay from base salary, unpaid leave and advances.", "Studio hours added up per instructor.", "Pay slips as PDFs, downloadable from the employee portal."],
      },
      {
        title: "Marketing and centre leads",
        description: "Tracks school and college tie-ups through eight stages, from first contact to certification.",
        points: ["Field visits and telecalling follow-ups, assigned and queued.", "Monthly targets for leads, visits and certifications."],
      },
      {
        title: "Notices and email",
        description: "Notices that staff have to acknowledge, and email campaigns to students in batches.",
        points: ["Mail filtered by academy, course and batch.", "Queued sending with live progress."],
      },
      {
        title: "Security and storage",
        description: "Aadhaar copies, CVs and payment proofs live in private storage and open through 15-minute links.",
        points: ["API hardening with Helmet, input sanitising and rate limits.", "JWT authentication, with Socket.io messages scoped by region and user."],
      },
    ],
    people: [
      { role: "Admin and CEO", scope: "Sees everything: policies, office perimeters, audit logs and payroll approval." },
      { role: "HR manager", scope: "Onboarding, attendance, holidays per branch, leave reviews and payroll calculations." },
      { role: "Accountant", scope: "Verifies fee payments, confirms admissions and finalises salaries." },
      { role: "Department heads", scope: "Production, sales and marketing heads, each with their own approvals and targets." },
      { role: "Employees and field staff", scope: "Daily check-in, tasks, admission forms, sales reports and centre visits." },
      { role: "Faculty", scope: "Book studios, log the syllabus, submit notes and slides, and follow their earnings." },
      { role: "Referral agents", scope: "Partners outside the company who submit applications and track commission." },
    ],
    stack: ["React.js", "TypeScript", "Vite", "Tailwind CSS", "Recharts", "Node.js", "Express.js", "MongoDB", "Socket.io", "node-cron", "JWT", "Backblaze B2"],
  },
  {
    id: "spendova",
    name: "Spendova",
    kind: "Expense tracker for iOS and Android",
    summary: "An expense tracker you talk to. Say what you spent, and Gemini turns the history into something readable.",
    description: "Spendova is a cross-platform React Native expense tracker with entry by voice, spending insights from Gemini and analytics by category.",
    about:
      "Spendova is an income and expense tracker built with React Native and Expo. You can speak a transaction instead of typing it, and the Gemini API turns raw spending history into readable insights and a breakdown by category. The Express and MongoDB API runs on Render, and the mobile builds are made with Expo.",
    stock: "#ff9478",
    year: "2026",
    role: "Mobile app and REST API",
    team: "Solo project",
    place: "Kerala, India",
    film: { src: "/film/spendova-full.mp4", sound: true },
    built: [
      "Transactions entered by voice, with on-device speech recognition through Expo.",
      "Spending insights written by the Gemini API, and analytics by category.",
      "An Express and MongoDB API on Render, serving mobile builds made with Expo.",
    ],
    stack: ["React Native", "Expo", "expo-speech-recognition", "Node.js", "Express.js", "MongoDB", "Gemini API", "Render"],
  },
  {
    id: "malappuram-fc",
    name: "Malappuram FC Ultras",
    lines: ["Malappuram", "FC Ultras"],
    kind: "Community platform for football supporters",
    summary: "The supporters’ site for Malappuram FC. The club updates standings, fixtures, galleries and news itself.",
    description: "Malappuram FC Ultras is a football community platform with admin-controlled standings, fixtures, galleries and news, built with Next.js and the MERN stack.",
    about:
      "A home for the Malappuram FC Ultras, delivered end to end through SkiaFlow. League standings, fixtures, galleries and news all come from an admin panel, so the club can publish without touching code. Cached responses keep the public pages fast on match days.",
    stock: "#cdbfff",
    year: "2026",
    role: "Full-stack development",
    team: "SkiaFlow",
    place: "Malappuram, Kerala",
    link: { href: "https://www.ultrasmalappuram.com/", label: "Visit the site" },
    film: { src: "/video/Ultrasmalappuram.mp4" },
    built: [
      "Standings, fixtures, galleries and news, all managed by the club.",
      "Cached API responses, so public pages stay quick when everyone checks the score.",
      "JWT authentication and role-based access for the admin panel.",
    ],
    stack: ["Next.js", "React.js", "Tailwind CSS", "Node.js", "Express.js", "MongoDB", "JWT", "Vercel"],
  },
  {
    id: "kriscorp",
    name: "KrisCorp",
    kind: "Website for a construction company",
    summary: "A construction company’s showroom, built to be found on Google and to turn visitors into enquiries.",
    description: "KrisCorp is a construction company website with project showcases, enquiry management and lead generation, built with Next.js, Node.js, MongoDB and GSAP.",
    about:
      "A client website for a construction company, delivered through SkiaFlow. It shows the work, takes enquiries and brings in leads. Built as a search-friendly Next.js site with GSAP motion throughout, deployed on Vercel and still maintained after launch.",
    stock: "#93e2b2",
    year: "2026",
    role: "Full-stack development and SEO",
    team: "SkiaFlow",
    place: "Kerala, India",
    link: { href: "https://kriscorp-website.vercel.app/", label: "Visit the site" },
    film: { src: "/video/Kriscorp.mp4" },
    built: [
      "Project showcases, with enquiries collected and managed in one place.",
      "Routes and metadata arranged for search, deployed on Vercel.",
      "Scroll and reveal animation across the site with GSAP.",
    ],
    stack: ["Next.js", "React.js", "Tailwind CSS", "GSAP", "Node.js", "MongoDB", "Vercel"],
  },
  {
    id: "devpulse",
    name: "DevPulse",
    kind: "Code reviews by AI",
    summary: "Paste code, get a scored review from Claude, and come back later to see how it has changed.",
    description: "DevPulse is a code review platform that uses the Claude API for automated quality analysis, structured scores and a review history.",
    about:
      "DevPulse sends code through the Claude API and returns a structured review: a score, findings in order of priority, and a history for each user. Role-based access separates reviewers from admins, and CI/CD runs on Render.",
    stock: "#8fd4ff",
    year: "2026",
    role: "Full-stack development and AI integration",
    team: "Solo project",
    place: "Kerala, India",
    link: { href: "https://github.com/ANESSABO0421/devpulse-ai-code-analyzer", label: "Read the code" },
    film: { src: "/video/Devpulse.mp4" },
    built: [
      "Automated code quality analysis through the Claude API.",
      "Structured scores and a review history for every user.",
      "Separate reviewer and admin roles, with CI/CD on Render.",
    ],
    stack: ["Next.js", "TypeScript", "Node.js", "Express.js", "MongoDB", "Claude API", "Render"],
  },
  {
    // The address stays /work/synapse so existing links keep working.
    id: "synapse",
    name: "Synapsis",
    kind: "Management system for a volunteer unit",
    summary: "Runs an NSS (National Service Scheme) unit. Group chat, payments and certificates, with a dashboard for each role.",
    description: "Synapsis is a management portal for an NSS unit, with JWT authentication, real-time group chat, Stripe payments and automated PDF certificates.",
    about:
      "Synapsis is a management portal for a National Service Scheme unit. Members, volunteers and administrators each get their own dashboard from a single codebase, with group chat over Socket.io, payments through Stripe and certificates generated as PDFs.",
    stock: "#ffdd3c",
    year: "2026",
    role: "Full-stack development and real-time systems",
    team: "Solo project",
    place: "Kerala, India",
    link: { href: "https://github.com/ANESSABO0421/Synapsis-NSS-Management-System", label: "Read the code" },
    film: { src: "/film/synapse-full.mp4", sound: true },
    built: [
      "One portal for several roles, each with a dashboard scoped to what they need.",
      "Group chat in real time over Socket.io, with messages kept to their rooms.",
      "Stripe payments and certificates generated automatically as PDFs.",
    ],
    stack: ["React.js", "Node.js", "Express.js", "MongoDB", "Socket.io", "Stripe API", "PDFKit", "JWT"],
  },
];

export const allProjects: readonly Project[] = projects;
/** "seven" */
export const projectCount = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][projects.length] ?? String(projects.length);
export const projectIds = projects.map((project) => project.id);

export function getProject(id: string): ProjectDetail | undefined {
  const i = projects.findIndex((project) => project.id === id);
  if (i < 0) return undefined;
  return { ...projects[i], index: i, next: projects[(i + 1) % projects.length] };
}
