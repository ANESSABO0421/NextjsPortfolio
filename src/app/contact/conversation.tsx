"use client";

import { useRef, useState } from "react";
import { site } from "@/lib/site";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { useClock } from "@/lib/use-clock";
import CopyEmail from "@/components/ui/copy-email";

const topics = ["a new project", "a full-time role", "help with an existing system", "something else"];

/**
 * The form reads as one sentence the visitor completes. On send it writes the
 * email for them and hands it to their own mail app.
 */
export default function Conversation() {
  const ref = useRef<HTMLElement>(null);
  const clock = useClock();
  const [topic, setTopic] = useState(topics[0]);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [tried, setTried] = useState(false);
  const [opened, setOpened] = useState(false);

  const nameMissing = tried && !name.trim();
  const messageMissing = tried && !message.trim();

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(ref);
      gsap
        .timeline({ delay: 0.3 })
        .from(q(".ct-title .ln > span"), { yPercent: 115, duration: 1.3, ease: "expo.out", stagger: 0.08 })
        .from(q(".ct-form .ed-ln, .ct-side .ed-ln"), { x: -14, autoAlpha: 0, duration: 0.6, ease: "expo.out", stagger: 0.025 }, 0.45);
    },
    { scope: ref },
  );

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    if (!name.trim() || !message.trim()) {
      document.getElementById(!name.trim() ? "name" : "message")?.focus();
      return;
    }
    const from = company.trim() ? `${name.trim()}, ${company.trim()}` : name.trim();
    const label = topic[0].toUpperCase() + topic.slice(1);
    const subject = encodeURIComponent(`${label}, from ${from}`);
    const body = encodeURIComponent(`Hi Anees,\n\n${message.trim()}\n\n${from}`);
    window.location.href = `mailto:${site.email}?subject=${subject}&body=${body}`;
    setOpened(true);
  };

  return (
    <main ref={ref} id="main" className="ct">
      <header className="ct-head">
        <p className="cs-label mono">{"// contact"}</p>
        <h1 className="ct-title">
          <span className="ln">
            <span>Tell me what</span>
          </span>
          <span className="ln">
            <span>
              you&rsquo;re <em className="serif acc">building.</em>
            </span>
          </span>
        </h1>
      </header>

      <div className="ct-grid">
        <form onSubmit={submit} noValidate className="ct-form">
          <div className="ed ct-ed">
            <div className="ed-bar mono">
              <span className="ed-dots" aria-hidden><i /><i /><i /></span>
              <span className="ed-tab">hello.ts</span>
              <span className="ed-path dim">unsaved</span>
            </div>
            <div className="ed-body mono">
              <div className="ed-ln"><span className="ed-no" aria-hidden>1</span><span className="ed-code"><span className="k">import</span> {"{ send }"} <span className="k">from</span> <span className="s">&quot;@anees/inbox&quot;</span>;</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>2</span><span className="ed-code"> </span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>3</span><span className="ed-code"><span className="k">const</span> <span className="v">message</span> = {"{"}</span></div>
              <div className="ed-ln" data-bad={nameMissing}>
                <span className="ed-no" aria-hidden>4</span>
                <span className="ed-code">
                  {"  "}<label htmlFor="name" className="p">name</label>: <span className="s">&quot;</span>
                  <input
                    id="name"
                    className="ct-in s"
                    autoComplete="name"
                    placeholder="your name"
                    value={name}
                    size={Math.max(9, name.length + 1)}
                    onChange={(e) => setName(e.target.value)}
                    aria-invalid={nameMissing}
                    aria-describedby={nameMissing ? "name-err" : undefined}
                  />
                  <span className="s">&quot;</span>,
                </span>
              </div>
              <div className="ed-ln">
                <span className="ed-no" aria-hidden>5</span>
                <span className="ed-code">
                  {"  "}<label htmlFor="company" className="p">company</label>: <span className="s">&quot;</span>
                  <input
                    id="company"
                    className="ct-in s"
                    autoComplete="organization"
                    placeholder="optional"
                    value={company}
                    size={Math.max(8, company.length + 1)}
                    onChange={(e) => setCompany(e.target.value)}
                  />
                  <span className="s">&quot;</span>,
                </span>
              </div>
              <div className="ed-ln">
                <span className="ed-no" aria-hidden>6</span>
                <span className="ed-code ct-topics" role="radiogroup" aria-label="It’s about">
                  {"  "}<span className="p">about</span>:{" "}
                  {topics.map((item, i) => (
                    <span key={item}>
                      {i > 0 && <span className="c"> | </span>}
                      <label>
                        <input type="radio" name="topic" checked={topic === item} onChange={() => setTopic(item)} />
                        <span className="s">&quot;{item}&quot;</span>
                      </label>
                    </span>
                  ))}
                  ,
                </span>
              </div>
              <div className="ed-ln">
                <span className="ed-no" aria-hidden>7</span>
                <span className="ed-code">{"  "}<label htmlFor="message" className="p">body</label>: <span className="s">`</span></span>
              </div>
              <div className="ed-ln" data-bad={messageMissing}>
                <span className="ed-no" aria-hidden>8</span>
                <textarea
                  id="message"
                  className="ct-body"
                  rows={5}
                  placeholder="stack, deadline, rough budget — whatever you have. bullet points are fine."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  aria-invalid={messageMissing}
                  aria-describedby={messageMissing ? "message-err" : undefined}
                />
              </div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>9</span><span className="ed-code">{"  "}<span className="s">`</span>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>10</span><span className="ed-code">{"};"}</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>11</span><span className="ed-code"> </span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>12</span><span className="ed-code"><span className="k">await</span> <span className="v">send</span>(message); <span className="c">{"// opens your mail app, nothing sends until you hit send"}</span></span></div>
            </div>
            <div className="ed-foot mono">
              {nameMissing || messageMissing ? (
                <p className="ct-err">
                  {nameMissing && <span id="name-err">✖ error: name is required. </span>}
                  {messageMissing && <span id="message-err">✖ error: body is empty.</span>}
                </p>
              ) : (
                <p role="status" className="dim">
                  {opened ? `✓ mail app opened. if not, write to ${site.email}` : "● ready"}
                </p>
              )}
              <button type="submit" className="ct-run" data-cursor="Run">
                ▶ run send()
              </button>
            </div>
          </div>
        </form>

        <aside className="ct-side">
          <div className="ed">
            <div className="ed-bar mono">
              <span className="ed-dots" aria-hidden><i /><i /><i /></span>
              <span className="ed-tab">contact.json</span>
            </div>
            <div className="ed-body mono ct-json">
              <div className="ed-ln"><span className="ed-no" aria-hidden>1</span><span className="ed-code">{"{"}</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>2</span><span className="ed-code">{"  "}<span className="p">&quot;status&quot;</span>: <span className="s">&quot;open to work&quot;</span>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>3</span><span className="ed-code">{"  "}<span className="p">&quot;email&quot;</span>: <a className="s" href={`mailto:${site.email}`}>&quot;{site.email}&quot;</a>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>4</span><span className="ed-code">{"  "}<span className="p">&quot;phone&quot;</span>: <a className="s" href={site.phoneHref}>&quot;{site.phone}&quot;</a>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>5</span><span className="ed-code">{"  "}<span className="p">&quot;tz&quot;</span>: <span className="s">&quot;{clock} IST&quot;</span>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>6</span><span className="ed-code">{"  "}<span className="p">&quot;based&quot;</span>: <span className="s">&quot;{site.region}&quot;</span>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>7</span><span className="ed-code">{"  "}<span className="p">&quot;links&quot;</span>: {"{"}</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>8</span><span className="ed-code">{"    "}<span className="p">&quot;linkedin&quot;</span>: <a className="s" href={site.socials.linkedin} target="_blank" rel="noopener noreferrer">&quot;/in/anees&quot;</a>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>9</span><span className="ed-code">{"    "}<span className="p">&quot;github&quot;</span>: <a className="s" href={site.socials.github} target="_blank" rel="noopener noreferrer">&quot;@ANESSABO0421&quot;</a>,</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>10</span><span className="ed-code">{"    "}<span className="p">&quot;resume&quot;</span>: <a className="s" href={site.resume} download={site.resumeFileName}>&quot;resume.pdf&quot;</a></span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>11</span><span className="ed-code">{"  }"}</span></div>
              <div className="ed-ln"><span className="ed-no" aria-hidden>12</span><span className="ed-code">{"}"}</span></div>
            </div>
          </div>
          <CopyEmail />
        </aside>
      </div>
    </main>
  );
}
