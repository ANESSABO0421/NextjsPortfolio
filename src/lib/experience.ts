/** Year and month, January = 1. */
export type Month = readonly [year: number, month: number];

export interface Role {
  id: string;
  company: string;
  title: string;
  location: string;
  from: Month;
  /** Left out while he still works there. */
  to?: Month;
  points: string[];
  stack: string[];
}

// Oldest first, the way a register fills up.
export const roles: Role[] = [
  {
    id: "softroniics",
    company: "Softroniics",
    title: "MERN stack developer, intern",
    location: "Perinthalmanna",
    from: [2025, 5],
    to: [2025, 11],
    points: [
      "Shipped full-stack features end to end, from API design to the interface.",
      "Added JWT authentication, role-based access and modular middleware, compound indexes on busy MongoDB queries, and Socket.io broadcasting.",
    ],
    stack: ["React.js", "Node.js", "Express.js", "MongoDB", "JWT", "Socket.io"],
  },
  {
    id: "necttos",
    company: "Necttos",
    title: "Full-stack developer",
    location: "Pattambi",
    from: [2025, 11],
    to: [2026, 4],
    points: [
      "Built a transfer certificate module with Node.js and PDFKit that removed the manual work completely.",
      "Built the React frontend of an ERP across five and more modules: data-heavy tables, dashboards, multi-step forms, and alumni management on MongoDB aggregation pipelines.",
      "Designed REST APIs shared by the web app and React Native, and fixed a form bug that let empty values overwrite saved records.",
    ],
    stack: ["React.js", "React Native", "Node.js", "MongoDB", "PDFKit"],
  },
  {
    id: "skiaflow",
    company: "SkiaFlow",
    title: "Founder and full-stack developer",
    location: "Remote",
    from: [2026, 4],
    points: [
      "Founded a freelance studio and delivered two client products end to end: Malappuram FC Ultras and KrisCorp.",
      "Handle all of it, from requirements and REST APIs to deployment on Vercel and Render, and maintenance after launch.",
    ],
    stack: ["Next.js", "React.js", "Node.js", "Express.js", "MongoDB", "Vercel"],
  },
  {
    id: "xynex",
    company: "XY-NEX and Alans Academy",
    title: "Full-stack developer",
    location: "Kozhikode",
    from: [2026, 7],
    points: [
      "Own the leave module of a multi-tenant HRMS: six roles, two branches, and approvals that go from department head to HR to admin.",
      "Built the quota engine behind it, with monthly and annual caps, half days and week-offs, and resolved more than 15 production defects.",
      "Took 6,000+ lines of monolithic React apart into 50+ components, hooks and providers, and split a 571-line controller into services.",
      "Added Socket.io notifications with rooms and presence, and scheduled jobs for reminders and closing attendance.",
    ],
    stack: ["React.js", "Node.js", "Express.js", "MongoDB", "Socket.io", "node-cron"],
  },
];

export const education = {
  degree: "B.Sc. Computer Science",
  school: "GEMS Arts & Science College, Ramapuram",
  university: "Calicut University",
  period: "2022 to 2025",
};

/** Months since year 0, so two months can be compared and subtracted. */
export const monthIndex = ([year, month]: Month) => year * 12 + month - 1;

const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const monthName = ([year, month]: Month) => `${names[month - 1]} ${year}`;
export const monthInitial = (index: number) => names[((index % 12) + 12) % 12][0];
