"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Stamp from "@/components/ui/stamp";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { CAPS, dayCount, nextPortion, review, spell, upcomingDays, type Request } from "@/lib/leave";
import { useToday } from "@/lib/use-today";
import css from "./leave-desk.module.css";

type Phase = "filling" | "climbing" | "approved" | "returned";

const DESKS = [
  { name: "Department head", stamp: "Seen", tilt: -7 },
  { name: "HR", stamp: "In quota", tilt: 5 },
  { name: "Admin", stamp: "Signed", tilt: -4 },
];

const wait = (seconds: number) => new Promise<void>((resolve) => gsap.delayedCall(seconds, resolve));

/**
 * A working miniature of the leave module he owns at XY-NEX. The visitor picks
 * days, the quota rules are checked for real, and the slip climbs three desks,
 * getting stamped at each one, or sent back by HR with the reason.
 */
export default function LeaveDesk() {
  const today = useToday();
  const days = useMemo(() => (today ? upcomingDays(new Date(today)) : []), [today]);
  const [name, setName] = useState("");
  const [request, setRequest] = useState<Request>({});
  const [phase, setPhase] = useState<Phase>("filling");
  const [stamped, setStamped] = useState(0);
  const [complaint, setComplaint] = useState<"name" | "days" | null>(null);
  const slip = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const landed = useRef<Element | null>(null);

  const verdict = useMemo(() => review(days, request), [days, request]);
  const dates = useMemo(() => spell(days, request), [days, request]);
  const returned = !verdict.approved && verdict.total > 0;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Each new stamp comes down hard, and the paper jumps.
  useEffect(() => {
    const sheet = slip.current;
    if (!sheet || prefersReducedMotion() || (stamped === 0 && phase !== "approved")) return;
    const marks = sheet.querySelectorAll<SVGElement>("[data-stamp]");
    const last = marks[marks.length - 1];
    if (!last || last === landed.current) return;
    landed.current = last;
    const heavy = phase === "approved";
    const timeline = gsap
      .timeline()
      .fromTo(last, { scale: heavy ? 2.6 : 2, opacity: 0 }, { scale: 1, opacity: 1, duration: heavy ? 0.22 : 0.16, ease: "stamp", transformOrigin: "50% 50%" })
      .fromTo(sheet, { y: 0, rotate: 0 }, { keyframes: { y: [0, heavy ? 9 : 4, -2, 0], rotate: [0, heavy ? -0.7 : 0.3, 0.1, 0] }, duration: heavy ? 0.42 : 0.26, ease: "power2.out" });
    return () => {
      timeline.progress(1);
    };
  }, [stamped, phase]);

  const apply = async (event: FormEvent) => {
    event.preventDefault();
    if (phase !== "filling") return;
    if (!name.trim()) {
      setComplaint("name");
      document.getElementById("leave-name")?.focus();
      return;
    }
    if (!verdict.total) {
      setComplaint("days");
      return;
    }
    setComplaint(null);
    setPhase("climbing");
    setStamped(0);
    await wait(0.45);
    for (let desk = 1; desk <= DESKS.length; desk++) {
      if (!alive.current) return;
      setStamped(desk);
      await wait(0.72);
      if (desk === 2 && returned) {
        setPhase("returned");
        return;
      }
    }
    if (alive.current) setPhase("approved");
  };

  const restart = (clear: boolean) => {
    setPhase("filling");
    setStamped(0);
    if (clear) setRequest({});
  };

  const download = async () => {
    const { downloadSlip } = await import("@/lib/paper/slip");
    await downloadSlip({ name: name.trim(), dates, total: dayCount(verdict.total) });
  };

  const locked = phase !== "filling";

  return (
    <section className={css.section} aria-labelledby="leave">
      <div className={css.inner}>
        <div className={css.words}>
          <h2 id="leave" className="shout">
            Need a day off?
          </h2>
          <p className="lead">
            This is the leave module I own at XY-NEX, shrunk to a single slip. Pick your days and send it up the chain: department head, HR, then admin.
          </p>
          <p>
            The real one handles six roles across two branches. The rules here are the same: {CAPS.month} paid days a month, {CAPS.year} a year, half
            days count as halves, and Sundays are already yours.
          </p>
        </div>

        <div className={css.pad} data-phase={phase}>
          <span className={css.copy} aria-hidden />
          <span className={css.copy} aria-hidden />
          <div ref={slip} className={css.slip}>
            <div className={css.top}>
              <h3 className="shout">Leave application</h3>
              <p lang="ml" className="malayalam">
                അവധി അപേക്ഷ
              </p>
            </div>
            <form onSubmit={apply} noValidate style={{ display: "contents" }}>
              <div className={css.name}>
                <label htmlFor="leave-name">Name</label>
                <input
                  id="leave-name"
                  className="hand"
                  autoComplete="given-name"
                  maxLength={26}
                  placeholder="Write your name"
                  value={name}
                  disabled={locked}
                  aria-invalid={complaint === "name"}
                  aria-describedby="leave-sum"
                  onChange={(event) => {
                    setName(event.target.value);
                    if (complaint === "name") setComplaint(null);
                  }}
                />
              </div>

              <fieldset className={css.days} disabled={locked}>
                <legend>
                  <b>Days wanted</b> <span className="small">Tap once for a full day, twice for a half</span>
                </legend>
                <div className={css.week}>
                  {days.map((day, i) => {
                    const portion = request[day.key] ?? 0;
                    const said = day.off ? "week off" : portion === 1 ? "full day" : portion === 0.5 ? "half day" : "not selected";
                    return (
                      <button
                        key={day.key}
                        type="button"
                        className={css.day}
                        disabled={day.off || locked}
                        data-off={day.off}
                        data-portion={portion}
                        aria-pressed={portion > 0}
                        onClick={() => {
                          setComplaint(null);
                          setRequest((current) => ({ ...current, [day.key]: nextPortion(portion) }));
                        }}
                      >
                        {(i === 0 || day.number === 1) && <i aria-hidden>{day.month.slice(0, 3)}</i>}
                        <span>{day.weekday} </span>
                        <b>{day.number}</b>
                        <span className="sr-only">
                          {" "}
                          {day.month}, {said}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <p id="leave-sum" className={css.sum} aria-live="polite">
                {complaint === "name" ? (
                  <span className={css.bad}>Write your name first, so they know who is leaving.</span>
                ) : complaint === "days" ? (
                  <span className={css.bad}>Pick at least one day.</span>
                ) : phase === "approved" ? (
                  <>
                    <strong>Approved.</strong> Enjoy {dates}. On paper, that was three desks and three signatures.
                  </>
                ) : phase === "returned" ? (
                  <span className={css.bad}>HR sent it back. {verdict.reason}</span>
                ) : verdict.total ? (
                  <>
                    <strong>{dayCount(verdict.total)}:</strong> {dates}.{" "}
                    {verdict.months.map((month) => `${month.name}, ${dayCount(month.asked).replace(/ days?$/, "")} of ${CAPS.month} used.`).join(" ")}
                  </>
                ) : (
                  <>You have {CAPS.month} paid days a month.</>
                )}
              </p>

              <div className={css.desks}>
                {DESKS.map((desk, i) => {
                  const sentBack = i === 1 && returned;
                  return (
                    <div key={desk.name} className={css.desk}>
                      {desk.name}
                      {stamped > i && (
                        <span data-stamp className={sentBack ? css.returned : undefined}>
                          <Stamp style={{ rotate: `${desk.tilt}deg` }}>{sentBack ? "Returned" : desk.stamp}</Stamp>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className={css.actions}>
                {phase === "approved" ? (
                  <>
                    <button type="button" className="button" onClick={download}>
                      Download the slip
                    </button>
                    <button type="button" className="button plain" onClick={() => restart(true)}>
                      Start again
                    </button>
                  </>
                ) : phase === "returned" ? (
                  <button type="button" className="button" onClick={() => restart(false)}>
                    Fix the dates
                  </button>
                ) : (
                  <button type="submit" className="button" disabled={phase === "climbing"}>
                    {phase === "climbing" ? "On its way up" : "Apply for leave"}
                  </button>
                )}
              </div>
            </form>
            {phase === "approved" && (
              <span data-stamp className={css.verdict}>
                <Stamp malayalam="അംഗീകരിച്ചു">Approved</Stamp>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
