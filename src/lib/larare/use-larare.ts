import { useEffect, useRef, useState } from "react";
import { loadQuestions } from "@/lib/content/questions-provider";
import { loadCountedSrs } from "@/lib/error-srs";
import { todayKey } from "@/lib/exam-date";
import type { ScoreInput } from "@/lib/hp-scores";
import { loadCountedHistory } from "@/lib/progress-history";
import { restartText } from "@/lib/restart";
import { loadRestart } from "@/lib/restart-store";
import type { ScoreProfile } from "@/lib/score-profile";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { buildLearnerContext } from "./context";
import { loadCountedKnowledge } from "./knowledge";
import { deleteLesson, loadLessons, saveLesson, type Lesson } from "./lessons";
import { calendarText, createPlan, keepPlan, lessonFinishesPass, setPass, summarizePlan, type PlanPass } from "./plan";
import { loadPlan, planBasis, savePlan, updatePlan } from "./plan-store";
import { suggestNext, type Suggestion } from "./suggestion";
import type { LarareDelprov, LarareMode, StudieplanInput } from "./types";

function newId() {
  return `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function firstMessage(mode: LarareMode, delprov: LarareDelprov | null, topic: string): string {
  if (mode === "planering") return `Gör en studieplan åt mig.${topic ? ` ${topic}` : ""}`;
  if (mode === "ovning") {
    return delprov
      ? `Jag vill öva på ${SUBTEST_BY_ID[delprov].short}.${topic ? ` ${topic}` : ""}`
      : `Jag vill öva. Välj delprov utifrån var jag är svagast.${topic ? ` ${topic}` : ""}`;
  }
  if (topic) return delprov ? `${SUBTEST_BY_ID[delprov].short}: ${topic}` : topic;
  return delprov
    ? `Jag vill bli bättre på ${SUBTEST_BY_ID[delprov].short}. Ta reda på vad jag behöver.`
    : "Jag vet inte riktigt vad jag behöver. Hjälp mig hitta något att jobba med.";
}

function lessonTitle(mode: LarareMode, delprov: LarareDelprov | null, topic: string): string {
  if (mode === "planering") return "Studieplan";
  if (topic) return topic.length > 60 ? `${topic.slice(0, 57)}…` : topic;
  if (mode === "ovning") return delprov ? `Övning: ${SUBTEST_BY_ID[delprov].short}` : "Övning";
  return delprov ? `Lektion: ${SUBTEST_BY_ID[delprov].short}` : "Lektion";
}

/** Lektionerna och studieplanen hos Sherpan. Delas av webben och iOS-appen. */
export function useLarare({ profile, scores }: { profile: ScoreProfile | null; scores: ScoreInput | null }) {
  const [bankReady, setBankReady] = useState(false);
  // Lektionerna ligger i webbläsaren och visas först när inloggningen är klar.
  const [lessons, setLessons] = useState<Lesson[]>(loadLessons);
  const [now, setNow] = useState(() => Date.now());
  const [activeId, setActiveId] = useState<string | null>(null);
  /**
   * Lektioner som öppnats ligger kvar (dolda), så att ett svar som strömmar in
   * och ett påbörjat utkast överlever ett byte. Ordningen är fast: flyttas en
   * vy i sidan tappar den sin rullning.
   */
  const [opened, setOpened] = useState<string[]>([]);
  /** Det eleven har valt på startsidan, eller null innan hen har valt. */
  const [mode, setMode] = useState<LarareMode | null>(null);
  const [plan, setPlan] = useState(loadPlan);
  const [planOpen, setPlanOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [kvar, setKvar] = useState<number | null>(null);
  const deleted = useRef(new Set<string>());

  useEffect(() => {
    let cancelled = false;
    void loadQuestions().then(() => {
      if (!cancelled) setBankReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function open(id: string) {
    setOpened((ids) => (ids.includes(id) ? ids : [...ids, id]));
    setActiveId(id);
    setPlanOpen(false);
    setListOpen(false);
    setNow(Date.now());
  }

  function change(next: Lesson) {
    // Ett svar kan komma efter att lektionen togs bort; spara den inte igen.
    if (deleted.current.has(next.id)) return;
    // Läs lagringen, inte tillståndet: ett svar kan ha strömmat länge.
    const before = loadLessons().find((l) => l.id === next.id);
    setLessons(saveLesson(next));
    const pass = next.passId ? loadPlan()?.pass.find((p) => p.id === next.passId) : undefined;
    if (pass && !pass.klar && lessonFinishesPass(next, pass) && !lessonFinishesPass(before, pass)) {
      setPlan(updatePlan((p) => setPass(p, pass.id, { klar: todayKey() }, new Date().toISOString())));
    }
    setNow(Date.now());
  }

  function remove(id: string) {
    deleted.current.add(id);
    setLessons(deleteLesson(id));
    setOpened((ids) => ids.filter((i) => i !== id));
    if (activeId === id) setActiveId(null);
  }

  function openPlan() {
    setPlan(loadPlan());
    setActiveId(null);
    setPlanOpen(true);
    setListOpen(false);
    setNow(Date.now());
  }

  function approvePlan(input: StudieplanInput) {
    const at = new Date();
    setPlan(
      savePlan(
        createPlan(input, loadPlan(), planBasis(profile, loadCountedHistory()), { id: newId(), today: todayKey(at), now: at.toISOString() }),
      ),
    );
  }

  function adjustPlan(reason?: string) {
    if (!plan) {
      startNew("planering");
      return;
    }
    start("planering", null, "", {
      message: reason ? `${reason} Se över min studieplan och föreslå vad som bör ändras.` : "Jag vill ändra min studieplan. Fråga mig vad som ska ändras.",
    });
  }

  function startPass(pass: PlanPass) {
    if (pass.lektionId && lessons.some((l) => l.id === pass.lektionId)) {
      open(pass.lektionId);
      return;
    }
    const id = start(pass.typ, pass.delprov, pass.titel, { title: pass.titel, passId: pass.id });
    setPlan(updatePlan((p) => setPass(p, pass.id, { lektionId: id }, new Date().toISOString())));
  }

  function togglePass(pass: PlanPass) {
    setPlan(updatePlan((p) => setPass(p, pass.id, { klar: pass.klar ? null : todayKey() }, new Date().toISOString())));
  }

  function startNew(nextMode: LarareMode | null) {
    setMode(nextMode);
    setActiveId(null);
    setPlanOpen(false);
    setListOpen(false);
  }

  function start(
    mode: LarareMode,
    delprov: LarareDelprov | null,
    topic: string,
    extra: { title?: string; message?: string; passId?: string } = {},
  ): string {
    const saved = loadPlan();
    const context = buildLearnerContext({
      profile,
      history: loadCountedHistory(),
      srs: loadCountedSrs(),
      knowledge: loadCountedKnowledge(),
      focus: delprov,
      topic,
      plan: saved && summarizePlan(saved),
      restart: restartText(loadRestart()),
      calendar: mode === "planering" ? calendarText(todayKey(), scores?.examDate ?? null) : undefined,
    });
    const at = new Date().toISOString();
    const lesson: Lesson = {
      id: newId(),
      mode,
      title: extra.title ?? lessonTitle(mode, delprov, topic),
      context,
      messages: [{ role: "user", content: extra.message ?? firstMessage(mode, delprov, topic) }],
      plan: null,
      ...(extra.passId ? { passId: extra.passId } : {}),
      answers: {},
      picked: {},
      pending: {},
      createdAt: at,
      updatedAt: at,
    };
    change(lesson);
    open(lesson.id);
    return lesson.id;
  }

  function suggestion(): Suggestion {
    return suggestNext({
      lessons,
      plan,
      knowledge: loadCountedKnowledge(),
      history: loadCountedHistory(),
      profile,
      today: todayKey(new Date(now)),
      now,
    });
  }

  function follow(s: Suggestion) {
    if (s.typ === "fortsatt") open(s.lessonId);
    else if (s.typ === "pass") startPass(s.pass);
    else start(s.mode, s.delprov, s.topic, { title: s.titel });
  }

  function keep() {
    setPlan(updatePlan((p) => keepPlan(p, planBasis(profile, loadCountedHistory()), todayKey(), new Date().toISOString())));
  }

  return {
    bankReady,
    lessons,
    now,
    activeId,
    opened,
    mode,
    setMode,
    plan,
    planOpen,
    listOpen,
    setListOpen,
    kvar,
    setKvar,
    open,
    change,
    remove,
    openPlan,
    approvePlan,
    adjustPlan,
    startPass,
    togglePass,
    startNew,
    start,
    suggestion,
    follow,
    keep,
    /** Elevens resultat just nu, att jämföra planen med. */
    basis: () => planBasis(profile, loadCountedHistory()),
    canResume: (pass: PlanPass) => Boolean(pass.lektionId && lessons.some((l) => l.id === pass.lektionId)),
  };
}
