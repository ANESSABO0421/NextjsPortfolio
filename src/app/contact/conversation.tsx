"use client";

import { useState } from "react";
import { site } from "@/lib/site";
import CopyEmail from "@/components/ui/copy-email";

const topics = ["A new project", "A full-time role", "Help with an existing system", "Something else"];

/** Writes the visitor's email for them, then hands it to their own mail app. */
export default function Conversation() {
  const [topic, setTopic] = useState(topics[0]);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [tried, setTried] = useState(false);
  const [opened, setOpened] = useState(false);

  const nameMissing = tried && !name.trim();
  const messageMissing = tried && !message.trim();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (!name.trim() || !message.trim()) {
      document.getElementById(!name.trim() ? "name" : "message")?.focus();
      return;
    }
    const from = company.trim() ? `${name.trim()}, ${company.trim()}` : name.trim();
    const subject = encodeURIComponent(`${topic}, from ${from}`);
    const body = encodeURIComponent(`Hi Anees,\n\n${message.trim()}\n\n${from}`);
    window.location.href = `mailto:${site.email}?subject=${subject}&body=${body}`;
    setOpened(true);
  };

  return (
    <main id="main" className="write on-dark">
      <div className="wrap">
        <h1 className="display headline">What are we building?</h1>
        <div className="cols">
          <form onSubmit={submit} noValidate className="grid gap-6">
            <fieldset>
              <legend>It’s about</legend>
              <div className="topics">
                {topics.map((item) => (
                  <label key={item}>
                    <input type="radio" name="topic" checked={topic === item} onChange={() => setTopic(item)} />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="field">
                <label htmlFor="name">Your name</label>
                <input
                  id="name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={nameMissing}
                  aria-describedby={nameMissing ? "name-err" : undefined}
                />
                {nameMissing && <p id="name-err" className="err">Add your name so I know who’s writing.</p>}
              </div>
              <div className="field">
                <label htmlFor="company">Company or college (optional)</label>
                <input id="company" autoComplete="organization" value={company} onChange={(e) => setCompany(e.target.value)} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="message">What do you need?</label>
              <textarea
                id="message"
                rows={6}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                aria-invalid={messageMissing}
                aria-describedby={messageMissing ? "message-err" : undefined}
              />
              {messageMissing && <p id="message-err" className="err">Write a line or two about what you need.</p>}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <button type="submit" className="btn">
                Open in my email app
              </button>
              <p role="status" className="max-w-[34ch]">
                {opened
                  ? `Your email app should be open. If it isn’t, write to ${site.email}.`
                  : "I’ll fill in the email. You press send."}
              </p>
            </div>
          </form>

          <div className="grid gap-10">
            <div className="ticket" aria-hidden>
              <p className="text-[1.6rem] font-extrabold leading-none">One way to Kerala</p>
              <dl>
                <div>
                  <dt>From</dt>
                  <dd>{name.trim() || "You"}{company.trim() && `, ${company.trim()}`}</dd>
                </div>
                <div>
                  <dt>To</dt>
                  <dd>{site.name}</dd>
                </div>
                <div>
                  <dt>For</dt>
                  <dd>{topic}</dd>
                </div>
              </dl>
            </div>
            <div>
              <p className="text-[1.25em] font-bold [overflow-wrap:anywhere]">
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </p>
              <p className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                <CopyEmail />
                <a className="link" href={site.phoneHref}>{site.phone}</a>
                <a className="link" href={site.socials.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
