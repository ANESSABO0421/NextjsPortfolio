/**
 * The rules of the leave desk, in miniature. Same shape as the real module:
 * week-offs never count, half days count as halves, and paid leave is capped
 * per month and per year.
 */

export const CAPS = { month: 2, year: 12 } as const;
export type Portion = 0 | 0.5 | 1;

export interface Day {
  key: string;
  date: Date;
  weekday: string;
  number: number;
  month: string;
  /** Sundays are off already. */
  off: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The next `count` days, starting tomorrow. */
export function upcomingDays(from: Date, count = 14): Day[] {
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1 + i);
    return {
      key: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      date,
      weekday: date.toLocaleDateString("en-IN", { weekday: "short" }),
      number: date.getDate(),
      month: date.toLocaleDateString("en-IN", { month: "long" }),
      off: date.getDay() === 0,
    };
  });
}

/** Tap once for a full day, twice for a half, three times to put it back. */
export const nextPortion = (portion: Portion): Portion => (portion === 0 ? 1 : portion === 1 ? 0.5 : 0);

export type Request = Record<string, Portion>;

export interface Verdict {
  total: number;
  /** Days asked for in each month, in calendar order. */
  months: { name: string; asked: number; over: boolean }[];
  approved: boolean;
  /** Why HR sent it back, if it did. */
  reason?: string;
}

export function review(days: Day[], request: Request): Verdict {
  const months: Verdict["months"] = [];
  let total = 0;
  for (const day of days) {
    const portion = day.off ? 0 : (request[day.key] ?? 0);
    if (!portion) continue;
    total += portion;
    const month = months.find((entry) => entry.name === day.month);
    if (month) month.asked += portion;
    else months.push({ name: day.month, asked: portion, over: false });
  }
  for (const month of months) month.over = month.asked > CAPS.month;
  const over = months.find((month) => month.over);
  return {
    total,
    months,
    approved: total > 0 && !over && total <= CAPS.year,
    reason: over ? `${dayCount(over.asked)} asked for in ${over.name}. The cap is ${CAPS.month} a month.` : undefined,
  };
}

/** 0.5 → "½ day", 1 → "1 day", 2.5 → "2½ days". */
export function dayCount(value: number) {
  const whole = Math.floor(value);
  const half = value % 1 ? "½" : "";
  return `${whole || !half ? whole : ""}${half} ${value > 1 || value === 0 ? "days" : "day"}`;
}

/** "28, 29 (half) December and 2 January" */
export function spell(days: Day[], request: Request) {
  const months: { name: string; list: string[] }[] = [];
  for (const day of days) {
    const portion = day.off ? 0 : (request[day.key] ?? 0);
    if (!portion) continue;
    const text = `${day.number}${portion === 0.5 ? " (half)" : ""}`;
    const month = months.find((entry) => entry.name === day.month);
    if (month) month.list.push(text);
    else months.push({ name: day.month, list: [text] });
  }
  return months.map((month) => `${month.list.join(", ")} ${month.name}`).join(" and ");
}
