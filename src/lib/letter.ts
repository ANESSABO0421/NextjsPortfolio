import { site } from "@/lib/site";

/** What people write about. `need` finishes the sentence "I need …". */
export const topics = [
  { label: "A new project", need: "a new product built" },
  { label: "A full-time role", need: "a developer for our team" },
  { label: "An existing system", need: "help with a system we have" },
  { label: "Something else", need: "an answer to a question" },
] as const;

/** Opens the visitor's own mail app with everything filled in. Nothing is sent or stored by this site. */
export function openMail(subject: string, body: string) {
  window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
