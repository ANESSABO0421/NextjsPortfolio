"use client";

import { useState } from "react";
import { allProjects } from "@/lib/projects";
import { roles } from "@/lib/experience";
import { elements } from "@/lib/skills";
import TransitionLink from "@/components/ui/transition-link";

// Some stacks write "React" and "Express" without the suffix.
const uses = (stack: string[], name: string) => stack.includes(name) || stack.includes(name.replace(/\.js$/, ""));

const tools = elements
  .map((element) => {
    const projects = allProjects.filter((project) => uses(project.stack, element.name));
    const jobs = roles.filter((role) => uses(role.stack, element.name));
    return { ...element, projects, jobs, count: projects.length + jobs.length };
  })
  .sort((a, b) => b.count - a.count);

const most = tools[0].count;

/** Every tool, set at a size that comes straight from how often it was used. */
export default function Skills() {
  const [selected, setSelected] = useState(tools[0].name);
  const tool = tools.find((item) => item.name === selected) ?? tools[0];

  return (
    <section id="skills" aria-labelledby="tools-title" className="tools">
      <div className="wrap">
        <h2 id="tools-title" className="lead max-w-[36ch] font-bold">
          The bigger the word, the more projects and jobs I’ve used it on. Pick one to see where.
        </h2>
        <div className="tool-words display">
          {tools.map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={item.name === tool.name}
              style={{ ["--s" as string]: (2 + (item.count / most) * 5).toFixed(2) }}
              onClick={() => setSelected(item.name)}
              onPointerEnter={(event) => event.pointerType === "mouse" && setSelected(item.name)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="readout" aria-live="polite">
          <div>
            <p className="text-[1.5em] font-extrabold leading-tight">{tool.name}</p>
            {tool.usedFor.map((use) => (
              <p key={use}>{use}</p>
            ))}
          </div>
          <div>
            {tool.projects.length > 0 && (
              <p>
                <b>On projects:</b>{" "}
                {tool.projects.map((project, i) => (
                  <span key={project.id}>
                    {i > 0 && ", "}
                    <TransitionLink href={`/work/${project.id}`} label={project.listTitle} className="underline underline-offset-4">
                      {project.listTitle}
                    </TransitionLink>
                  </span>
                ))}
              </p>
            )}
            {tool.jobs.length > 0 && (
              <p>
                <b>At work:</b> {tool.jobs.map((job) => job.short).join(", ")}
              </p>
            )}
            {tool.count === 0 && <p>Not on a project listed here yet.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
