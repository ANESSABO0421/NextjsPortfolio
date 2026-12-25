"use client";

import { useState, type FormEvent } from "react";
import { openMail, topics } from "@/lib/letter";
import { site } from "@/lib/site";
import css from "./contact.module.css";

/**
 * Writes the email and hands it to the visitor's own mail app, so nothing is
 * sent or stored by this site. If no mail app opens, the text can be copied.
 */
export default function ContactForm() {
  const [topic, setTopic] = useState<string>(topics[0].label);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [tried, setTried] = useState(false);
  const [opened, setOpened] = useState(false);
  const [copied, setCopied] = useState(false);

  const nameMissing = tried && !name.trim();
  const messageMissing = tried && !message.trim();
  const from = company.trim() ? `${name.trim()}, ${company.trim()}` : name.trim();
  const letter = `Hi Anees,\n\n${message.trim()}\n\n${from}`;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!name.trim() || !message.trim()) {
      document.getElementById(name.trim() ? "message" : "name")?.focus();
      return;
    }
    openMail(`${topic}, from ${from}`, letter);
    setOpened(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <form className={css.form} onSubmit={submit} noValidate>
      <fieldset className={css.topics}>
        <legend>What is it about?</legend>
        <div>
          {topics.map(({ label }) => (
            <label key={label}>
              <input type="radio" name="topic" checked={topic === label} onChange={() => setTopic(label)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className={css.pair}>
        <div className={css.field}>
          <label htmlFor="name">Your name</label>
          <input id="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} aria-invalid={nameMissing} aria-describedby={nameMissing ? "name-error" : undefined} />
          {nameMissing && (
            <p id="name-error" className={css.error}>
              Add your name so I know who is writing.
            </p>
          )}
        </div>
        <div className={css.field}>
          <label htmlFor="company">
            Company <span>(optional)</span>
          </label>
          <input id="company" autoComplete="organization" value={company} onChange={(event) => setCompany(event.target.value)} />
        </div>
      </div>
      <div className={css.field}>
        <label htmlFor="message">Your message</label>
        <textarea id="message" rows={6} placeholder="What it should do, when you need it, and a rough budget if you have one." value={message} onChange={(event) => setMessage(event.target.value)} aria-invalid={messageMissing} aria-describedby={messageMissing ? "message-error" : undefined} />
        {messageMissing && (
          <p id="message-error" className={css.error}>
            Write a line or two about what you need.
          </p>
        )}
      </div>
      <div className={css.send}>
        <button type="submit" className="button">
          Open in my mail app
        </button>
        <p role="status">
          {opened ? (
            <>
              Your mail app should be open with the message ready. If it isn’t,{" "}
              <button type="button" className="link" onClick={copy}>
                {copied ? "copied" : "copy the message"}
              </button>{" "}
              and send it to {site.email}.
            </>
          ) : (
            "Nothing is sent until you press send in your own mail."
          )}
        </p>
      </div>
    </form>
  );
}
