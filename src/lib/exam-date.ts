/**
 * Provdatum och antalet veckor till provet.
 *
 * Veckorna räknas ur två datum i ScoreInput: provdatumet och planStart
 * (måndagen i veckan då provdatumet sparades). Antalet är kalenderveckorna från
 * planStart till och med provveckan, högst 16. Ligger provet längre bort är
 * planStart en senare måndag. "Planen" i namnen nedan är den perioden, inte
 * veckoplanen, som är borttagen.
 *
 * Alla datum är "YYYY-MM-DD" i lokal kalender. Räkningen sker i UTC på de
 * strängarna, så att sommartid aldrig flyttar en vecka.
 */

/** Högsta antalet veckor i en plan (samma tak som i hp-scores.ts och score-profile.ts). */
export const MAX_PLAN_WEEKS = 16;

/**
 * Anmälan till ett prov. Datumen är "YYYY-MM-DD" och klockslagen "HH:MM";
 * klockslaget utelämnas när inget är publicerat.
 */
export type ExamRegistration = {
  /** "vårprovet" eller "höstprovet" */
  exam: string;
  opens: string;
  opensAt?: string;
  closes: string;
  closesAt?: string;
};

export type ExamDate = { date: string; label: string; registration?: ExamRegistration };

/**
 * Kommande högskoleprov, bekräftade av Oscar 2026-11-06 (vårprovet 2027 även
 * mot Örebro universitets sida). Lägg till nya datum när UHR publicerar dem;
 * passerade datum visas inte.
 *
 * Anmälan våren 2027: https://www.hogskoleprov.nu/ (läst 2027-01-01).
 * Anmälan hösten 2027: UHR:s kalender, som inte anger någon öppningstid.
 */
export const HP_EXAM_DATES: ReadonlyArray<ExamDate> = [
  {
    date: "2027-04-10",
    label: "Våren 2027",
    registration: {
      exam: "vårprovet",
      opens: "2027-01-07",
      opensAt: "08:00",
      closes: "2027-01-14",
      closesAt: "23:59",
    },
  },
  {
    date: "2027-10-24",
    label: "Hösten 2027",
    registration: { exam: "höstprovet", opens: "2027-08-17", closes: "2027-08-24" },
  },
];

const DAY_MS = 86_400_000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Är värdet ett giltigt datum på formen YYYY-MM-DD? */
export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const t = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === value;
}

function toDay(date: string): number {
  return Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
}

function fromDay(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** Datumet i lokal kalender, dagens om inget anges. */
export function todayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(date: string, days: number): string {
  return fromDay(toDay(date) + days);
}

export function daysBetween(from: string, to: string): number {
  return toDay(to) - toDay(from);
}

/** Måndagen i veckan som datumet ligger i. */
export function mondayOf(date: string): string {
  const day = toDay(date);
  // 1970-01-01 var en torsdag: (dag + 3) % 7 = 0 betyder måndag.
  const weekday = (((day + 3) % 7) + 7) % 7;
  return fromDay(day - weekday);
}

/**
 * Planens första måndag när planen skapas `today` inför provet `examDate`:
 * den här veckan, eller en senare måndag om provet ligger mer än 16 veckor bort.
 */
export function planStartFor(examDate: string, today: string): string {
  const thisWeek = mondayOf(today);
  const earliest = addDays(mondayOf(examDate), -7 * (MAX_PLAN_WEEKS - 1));
  return earliest > thisWeek ? earliest : thisWeek;
}

/** Antal veckor i planen: från startveckan till och med provveckan (1–16). */
export function planWeekCount(planStart: string, examDate: string): number {
  const weeks = Math.floor(daysBetween(mondayOf(planStart), mondayOf(examDate)) / 7) + 1;
  return Math.max(1, Math.min(MAX_PLAN_WEEKS, weeks));
}

/**
 * Vilken vecka i planen `today` ligger i. 0 = planen har inte börjat än;
 * efter provveckan blir det sista veckan.
 */
export function currentPlanWeek(planStart: string, examDate: string, today: string): number {
  const offset = Math.floor(daysBetween(mondayOf(planStart), mondayOf(today)) / 7);
  if (offset < 0) return 0;
  return Math.min(offset + 1, planWeekCount(planStart, examDate));
}

/** Kalenderveckor kvar till provet, den här veckan och provveckan inräknade. 0 efter provet. */
export function weeksLeft(examDate: string, today: string): number {
  if (today > examDate) return 0;
  return Math.floor(daysBetween(mondayOf(today), mondayOf(examDate)) / 7) + 1;
}

/** Måndag–söndag för planens vecka nummer `week`. */
export function planWeekRange(planStart: string, week: number): { start: string; end: string } {
  const start = addDays(mondayOf(planStart), 7 * (week - 1));
  return { start, end: addDays(start, 6) };
}

const MONTHS = ["jan", "feb", "mars", "apr", "maj", "juni", "juli", "aug", "sep", "okt", "nov", "dec"];
const MONTHS_LONG = [
  "januari", "februari", "mars", "april", "maj", "juni",
  "juli", "augusti", "september", "oktober", "november", "december",
];

function parts(date: string): { y: number; m: number; d: number } {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d };
}

/** "7 januari" */
function formatDayMonth(date: string): string {
  const { m, d } = parts(date);
  return `${d} ${MONTHS_LONG[m - 1]}`;
}

/** "10 april 2027" */
export function formatDateLong(date: string): string {
  const { y, m, d } = parts(date);
  return `${d} ${MONTHS_LONG[m - 1]} ${y}`;
}

/** "9–15 nov" eller "30 nov–6 dec" */
export function formatWeekRange(range: { start: string; end: string }): string {
  const a = parts(range.start);
  const b = parts(range.end);
  if (a.m === b.m) return `${a.d}–${b.d} ${MONTHS[b.m - 1]}`;
  return `${a.d} ${MONTHS[a.m - 1]}–${b.d} ${MONTHS[b.m - 1]}`;
}

/** Kommande prov (provdagen idag räknas), i datumordning. */
export function upcomingExamDates(today: string): ExamDate[] {
  return HP_EXAM_DATES.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
}

export type NextExamInfo = {
  /** "99 dagar till provet" */
  countdown: string;
  /** Om anmälan, så länge den inte har stängt. */
  registration: string | null;
};

/** Vad som ska visas om nästa prov just nu, eller null om inget datum är känt. */
export function nextExamInfo(now: Date): NextExamInfo | null {
  const today = todayKey(now);
  const next = upcomingExamDates(today)[0];
  if (!next) return null;

  const days = daysBetween(today, next.date);
  const countdown =
    days === 0 ? "Provet är i dag" : `${days} ${days === 1 ? "dag" : "dagar"} till provet`;

  return { countdown, registration: registrationText(next.registration, now) };
}

function registrationText(reg: ExamRegistration | undefined, now: Date): string | null {
  if (!reg) return null;
  const today = todayKey(now);
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const clock = (value?: string) => (value ? ` kl. ${value.replace(":", ".")}` : "");

  if (today < reg.opens || (today === reg.opens && reg.opensAt && time < reg.opensAt)) {
    const when = `${formatDayMonth(reg.opens)}${clock(reg.opensAt)}`;
    return `Anmälan till ${reg.exam} öppnar ${when}.`;
  }
  if (today > reg.closes) return null;
  const until = `${formatDayMonth(reg.closes)}${clock(reg.closesAt)}`;
  return `Anmälan till ${reg.exam} är öppen till och med ${until}.`;
}
