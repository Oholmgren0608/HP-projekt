import { addDays, daysBetween, isDateKey, mondayOf, upcomingExamDates } from "@/lib/exam-date";
import { SUBTESTS } from "@/lib/subtests";
import type { Lesson } from "./lessons";
import { LARARE_DELPROV, type StudieplanInput, type StudieplanPass } from "./types";

/**
 * Studieplanen som Sherpan föreslår och eleven godkänner. Bara rena funktioner:
 * lagringen ligger i plan-store.ts, så att synkens merge.ts kan använda reglerna
 * utan en cirkulär import. Datum är "YYYY-MM-DD" (se exam-date.ts).
 */
export const PLAN_KEY = "hp-lift-larare-plan-v1";

/** Så långt fram planeras enskilda pass; resten är grova drag (`senare`). */
export const PLAN_DAYS = 14;
export const MAX_PASSES = 28;
/** Gjorda pass från en tidigare plan ligger kvar så här länge. */
const KEEP_DONE_DAYS = 14;

export type PlanPass = StudieplanPass & {
  id: string;
  /** Dagen passet gjordes, eller null. */
  klar: string | null;
  /** Lektionen som startades från passet (finns bara på den enheten). */
  lektionId?: string;
  /** Passet missades och har fått en senare dag. */
  flyttad?: boolean;
  /** ISO-tid för senaste ändringen; avgör vid synk. */
  andrad: string;
};

/** Resultaten som planen byggde på, för att märka när de har ändrats. */
export type PlanBasis = {
  poang: string | null;
  ovning: Record<string, { procent: number; antal: number }>;
};

export type StudyPlan = Omit<StudieplanInput, "pass"> & {
  id: string;
  pass: PlanPass[];
  /** Dagen planen senast godkändes eller behölls. */
  granskad: string;
  underlag: PlanBasis;
  updatedAt: string;
};

const isStr = (v: unknown): v is string => typeof v === "string";
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function isPass(v: unknown): v is StudieplanPass {
  return (
    isObj(v) &&
    isDateKey(v.datum) &&
    (LARARE_DELPROV as readonly unknown[]).includes(v.delprov) &&
    (v.typ === "lektion" || v.typ === "ovning") &&
    isStr(v.titel) &&
    v.titel.trim().length > 0 &&
    Number.isInteger(v.minuter) &&
    (v.minuter as number) >= 5 &&
    (v.minuter as number) <= 240 &&
    isStr(v.varfor)
  );
}

const isLater = (v: unknown): v is { period: string; fokus: string } => isObj(v) && isStr(v.period) && isStr(v.fokus);
const byDate = (a: { datum: string }, b: { datum: string }) => a.datum.localeCompare(b.datum);

/** Kontrollerar modellens förslag. Felet går tillbaka till Sherpan, som får rätta det. */
export function parsePlanInput(i: Record<string, unknown>): StudieplanInput | { error: string } {
  if (!isStr(i.mal) || !i.mal.trim() || !isStr(i.tillganglighet)) return { error: "Planen behöver mal och tillganglighet." };
  if (i.provdatum !== null && !isDateKey(i.provdatum)) return { error: "provdatum ska vara YYYY-MM-DD eller null." };
  if (!Array.isArray(i.pass) || i.pass.length === 0 || i.pass.length > MAX_PASSES) {
    return { error: `Planen ska ha 1–${MAX_PASSES} pass.` };
  }
  const wrong = i.pass.findIndex((p) => !isPass(p));
  if (wrong >= 0) return { error: `Pass ${wrong + 1} är ogiltigt. Datum ska vara YYYY-MM-DD och minuter 5–240.` };
  if (!Array.isArray(i.senare) || !i.senare.every(isLater)) return { error: "senare ska vara en lista med period och fokus." };
  const pass = (i.pass as StudieplanPass[])
    .map(({ datum, delprov, typ, titel, minuter, varfor }) => ({
      datum, delprov, typ, minuter,
      titel: titel.trim().slice(0, 120),
      varfor: varfor.trim().slice(0, 300),
    }))
    .sort(byDate);
  const provdatum = i.provdatum as string | null;
  if (provdatum && pass[pass.length - 1].datum > provdatum) return { error: `Inget pass får ligga efter provet ${provdatum}.` };
  return {
    mal: i.mal.trim().slice(0, 300),
    provdatum,
    tillganglighet: i.tillganglighet.trim().slice(0, 300),
    pass,
    senare: (i.senare as { period: string; fokus: string }[])
      .slice(0, 12)
      .map((s) => ({ period: s.period.slice(0, 100), fokus: s.fokus.slice(0, 300) })),
  };
}

/** Datum som inte går att planera i dag. Prövas bara när förslaget kommer, inte när ett gammalt samtal visas. */
export function planDateError(plan: StudieplanInput, today: string): string | null {
  const last = addDays(today, PLAN_DAYS);
  const bad = plan.pass.find((p) => p.datum < today || p.datum > last);
  return bad ? `Passet ${bad.datum} ligger utanför planen. I dag är det ${today}; lägg alla pass från i dag till och med ${last}.` : null;
}

/** Den godkända planen. Nyligen gjorda pass följer med från den förra. */
export function createPlan(
  input: StudieplanInput,
  previous: StudyPlan | null,
  basis: PlanBasis,
  meta: { id: string; today: string; now: string },
): StudyPlan {
  const kept = (previous?.pass ?? []).filter((p) => p.klar && p.klar >= addDays(meta.today, -KEEP_DONE_DAYS));
  const fresh = input.pass.map((p, i): PlanPass => ({ ...p, id: `${meta.id}-${i}`, klar: null, andrad: meta.now }));
  return { ...input, id: meta.id, pass: [...kept, ...fresh].sort(byDate), granskad: meta.today, underlag: basis, updatedAt: meta.now };
}

export function parsePlan(value: unknown): StudyPlan | null {
  if (!isObj(value) || !isStr(value.id) || !isStr(value.updatedAt) || !isDateKey(value.granskad)) return null;
  if (!isStr(value.mal) || !isStr(value.tillganglighet) || !Array.isArray(value.pass)) return null;
  if (value.provdatum !== null && !isDateKey(value.provdatum)) return null;
  const u = value.underlag;
  if (!isObj(u) || !(u.poang === null || isStr(u.poang)) || !isObj(u.ovning)) return null;
  const pass = value.pass.filter(
    (p): p is PlanPass => isObj(p) && isStr(p.id) && isStr(p.andrad) && (p.klar === null || isDateKey(p.klar)) && isPass(p),
  );
  return {
    ...(value as unknown as StudyPlan),
    pass,
    senare: Array.isArray(value.senare) ? value.senare.filter(isLater) : [],
  };
}

const weekday = (date: string) => daysBetween(mondayOf(date), date);

/**
 * Missade pass flyttas fram: de ogjorda passen tar i ordning de dagar som är
 * kvar, och de sista får nästa lediga dag på planens veckodagar. Så blir det
 * aldrig fler pass på en dag än planerat. Pass som inte hinns före provet utgår.
 */
export function rollForward(plan: StudyPlan, today: string): StudyPlan {
  const open = plan.pass.filter((p) => !p.klar).sort(byDate);
  if (!open.some((p) => p.datum < today)) return plan;
  const slots = open.map((p) => p.datum).filter((d) => d >= today);
  const days = new Set(plan.pass.map((p) => weekday(p.datum)));
  let day = slots.length > 0 ? addDays(slots[slots.length - 1], 1) : today;
  while (slots.length < open.length) {
    if (days.has(weekday(day))) slots.push(day);
    day = addDays(day, 1);
  }
  const moved = open
    .map((p, i) => (p.datum === slots[i] ? p : { ...p, datum: slots[i], flyttad: p.flyttad || p.datum < today }))
    .filter((p) => !plan.provdatum || p.datum <= plan.provdatum);
  return { ...plan, pass: [...plan.pass.filter((p) => p.klar), ...moved].sort(byDate) };
}

export function setPass(plan: StudyPlan, passId: string, change: Partial<Pick<PlanPass, "klar" | "lektionId">>, now: string): StudyPlan {
  if (!plan.pass.some((p) => p.id === passId)) return plan;
  return { ...plan, updatedAt: now, pass: plan.pass.map((p) => (p.id === passId ? { ...p, ...change, andrad: now } : p)) };
}

/** Är arbetet i lektionen klart, så att passet kan bockas av? */
export function lessonFinishesPass(lesson: Lesson | undefined, pass: Pick<StudieplanPass, "minuter">): boolean {
  if (!lesson) return false;
  if (lesson.mode === "lektion") return Boolean(lesson.plan && lesson.plan.aktuellt_steg >= lesson.plan.steg.length);
  const answered = Object.keys(lesson.picked).filter((id) => lesson.answers[id]).length;
  // Ungefär fem minuter per uppgift med genomgång.
  return answered >= Math.min(10, Math.max(3, Math.ceil(pass.minuter / 5)));
}

/** Varför planen bör ses över, eller null. `slut`: det finns snart inget kvar att behålla. */
export function reviewReason(plan: StudyPlan, today: string, basis: PlanBasis): { text: string; slut: boolean } | null {
  const left = plan.pass.filter((p) => !p.klar).length;
  if (left === 0) return { text: "Alla pass i planen är avklarade.", slut: true };
  if (basis.poang !== plan.underlag.poang && basis.poang !== null) return { text: "Du har lagt in nya HP-resultat.", slut: false };
  const changed = SUBTESTS.find((s) => {
    const after = basis.ovning[s.id];
    const before = plan.underlag.ovning[s.id];
    if (!after || after.antal - (before?.antal ?? 0) < 10) return false;
    return !before || Math.abs(after.procent - before.procent) >= 10;
  });
  if (changed) return { text: `Dina resultat i ${changed.short} har ändrats.`, slut: false };
  if (mondayOf(today) > mondayOf(plan.granskad)) return { text: "En ny vecka har börjat.", slut: false };
  return null;
}

export function keepPlan(plan: StudyPlan, basis: PlanBasis, today: string, now: string): StudyPlan {
  return { ...plan, granskad: today, underlag: basis, updatedAt: now };
}

/** Synk: den senast ändrade planen vinner. Är det samma plan avgörs varje pass för sig. */
export function mergePlans(local: StudyPlan | null, remote: StudyPlan | null): StudyPlan | null {
  if (!local || !remote) return local ?? remote;
  const [newer, older] = local.updatedAt >= remote.updatedAt ? [local, remote] : [remote, local];
  if (newer.id !== older.id) return newer;
  const other = new Map(older.pass.map((p) => [p.id, p]));
  return {
    ...newer,
    pass: newer.pass
      .map((p) => {
        const o = other.get(p.id);
        return o && o.andrad > p.andrad ? o : p;
      })
      .sort(byDate),
  };
}

const dayName = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("sv-SE", { weekday: "long", timeZone: "UTC" });

/** "fredag 25 dec." */
export function formatPlanDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return `${dayName(date)} ${d.toLocaleDateString("sv-SE", { day: "numeric", month: "short", timeZone: "UTC" })}`;
}

/** Datumen som Sherpan får planera på, med veckodag så att den slipper räkna ut dem. */
export function calendarText(today: string, examDate: string | null): string {
  const days = Array.from({ length: PLAN_DAYS + 1 }, (_, i) => addDays(today, i)).map((d) => `${dayName(d)} ${d}`);
  const exam =
    examDate && examDate >= today
      ? `Elevens provdatum: ${examDate} (${daysBetween(today, examDate)} dagar kvar).`
      : `Eleven har inte valt provdatum. Kommande prov: ${upcomingExamDates(today).map((e) => e.date).join(", ") || "inga kända"}.`;
  return `I dag är det ${days[0]}.\nDagar som går att planera: ${days.join(", ")}.\n${exam}`;
}

/** Planen som text i Sherpans underlag. */
export function summarizePlan(plan: StudyPlan): string {
  const row = (p: PlanPass) =>
    `- ${p.klar ? `gjort ${p.klar}` : p.datum}: ${p.delprov}, ${p.typ}, ${p.minuter} min, ${p.titel}${!p.klar && p.flyttad ? " (missat och framflyttat)" : ""}`;
  return [
    `Mål: ${plan.mal}`,
    `Tid: ${plan.tillganglighet}`,
    "Gjorda pass:",
    ...plan.pass.filter((p) => p.klar).slice(-10).map(row),
    "Kommande pass:",
    ...plan.pass.filter((p) => !p.klar).slice(0, 14).map(row),
  ].join("\n");
}
