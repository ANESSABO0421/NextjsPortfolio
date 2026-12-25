import { siDocker, siExpress, siMongodb, siNextdotjs, siNodedotjs, siPostgresql, siReact, siRedux, siSocketdotio, siTailwindcss, siTypescript } from "simple-icons";
import { roles } from "@/lib/experience";
import { allProjects } from "@/lib/projects";

export interface Tool {
  /** Must match the spelling used in project and role `stack` arrays. */
  name: string;
  /** Official mark, a 24 × 24 path from Simple Icons. */
  mark: string;
  note: string;
}

export const elements: Tool[] = [
  { name: "MongoDB", mark: siMongodb.path, note: "Aggregation pipelines for alumni and analytics data, compound indexes to speed up busy queries." },
  { name: "Express.js", mark: siExpress.path, note: "JWT and role-based access in middleware, large controllers split into services." },
  { name: "React.js", mark: siReact.path, note: "ERP and HRMS dashboards with a view per role, and 6,000+ lines refactored into components." },
  { name: "Node.js", mark: siNodedotjs.path, note: "APIs for web and mobile clients, scheduled jobs for reminders and attendance." },
  { name: "Next.js", mark: siNextdotjs.path, note: "Client websites and community platforms, rendered on the server and easy to find." },
  { name: "TypeScript", mark: siTypescript.path, note: "Shared types between API and interface, safer refactors in bigger codebases." },
  { name: "React Native", mark: siReact.path, note: "An expense tracker you talk to, and ERP forms on phones." },
  { name: "Tailwind CSS", mark: siTailwindcss.path, note: "Responsive layouts and consistent design tokens." },
  { name: "Socket.io", mark: siSocketdotio.path, note: "Live notifications, presence and group chat, kept to their rooms." },
  { name: "PostgreSQL", mark: siPostgresql.path, note: "Relational schemas, joins and indexed queries." },
  { name: "Redux Toolkit", mark: siRedux.path, note: "Predictable state for data-heavy ERP screens." },
  { name: "Docker", mark: siDocker.path, note: "The same setup on every machine." },
];

// Counted from the projects and jobs themselves, so it can never disagree with them.
export const usage = Object.fromEntries(
  elements.map((tool) => [
    tool.name,
    {
      projects: allProjects.filter((project) => project.stack.includes(tool.name)).map((project) => project.name),
      jobs: roles.filter((role) => role.stack.includes(tool.name)).length,
    },
  ]),
);
