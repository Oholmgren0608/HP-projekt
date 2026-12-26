"use client";

import { useEffect, useRef, useState } from "react";
import { PanelLeft } from "lucide-react";
import { LoginPanel } from "@/components/auth/login-panel";
import { useScores } from "@/components/scores-context";
import { useAuth } from "@/lib/supabase/auth-context";
import { loadQuestions } from "@/lib/content/questions-provider";
import { loadHistory } from "@/lib/progress-history";
import { loadSrs } from "@/lib/error-srs";
import { buildLearnerContext } from "@/lib/larare/context";
import { loadKnowledge } from "@/lib/larare/knowledge";
import { deleteLesson, loadLessons, saveLesson, type Lesson } from "@/lib/larare/lessons";
import type { LarareDelprov, LarareMode } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { Drawer } from "./drawer";
import { LessonView } from "./lesson-view";
import { LessonsPanel } from "./lessons-panel";
import { StartView } from "./start-view";

function newId() {
  return `l${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function firstMessage(mode: LarareMode, delprov: LarareDelprov | null, topic: string): string {
  if (mode === "ovning") {
    return delprov
      ? `Jag vill öva på ${delprov}.${topic ? ` ${topic}` : ""}`
      : `Jag vill öva. Välj delprov utifrån var jag är svagast.${topic ? ` ${topic}` : ""}`;
  }
  if (topic) return delprov ? `${delprov}: ${topic}` : topic;
  return delprov
    ? `Jag vill bli bättre på ${delprov}. Ta reda på vad jag behöver.`
    : "Jag vet inte riktigt vad jag behöver. Hjälp mig hitta något att jobba med.";
}

function lessonTitle(mode: LarareMode, delprov: LarareDelprov | null, topic: string): string {
  if (topic) return topic.length > 60 ? `${topic.slice(0, 57)}…` : topic;
  if (mode === "ovning") return delprov ? `Övning: ${SUBTEST_BY_ID[delprov].short}` : "Övning";
  return delprov ? `Lektion: ${SUBTEST_BY_ID[delprov].short}` : "Lektion";
}

export function LarareApp() {
  const { user, loading } = useAuth();
  const { profile } = useScores();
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
  const [mode, setMode] = useState<LarareMode>("lektion");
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

  if (loading) {
    return (
      <div className="space-y-8 sm:space-y-10">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--mist)]" />
        <div className="h-40 animate-pulse rounded-[10px] bg-card" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <h1 className="font-[family-name:var(--font-display)] font-semibold text-2xl text-[var(--ink)]">Sherpan</h1>
        <p className="text-[var(--ink-muted)]">
          Din AI-lärare, som tar reda på vad du redan kan och sedan går igenom ett moment i taget, med frågor
          längs vägen. Logga in för att använda Sherpan.
        </p>
        <LoginPanel />
      </div>
    );
  }

  function open(id: string) {
    setOpened((ids) => (ids.includes(id) ? ids : [...ids, id]));
    setActiveId(id);
    setListOpen(false);
    setNow(Date.now());
  }

  function change(next: Lesson) {
    // Ett svar kan komma efter att lektionen togs bort; spara den inte igen.
    if (deleted.current.has(next.id)) return;
    setLessons(saveLesson(next));
    setNow(Date.now());
  }

  function remove(id: string) {
    const title = lessons.find((l) => l.id === id)?.title ?? "lektionen";
    if (!window.confirm(`Ta bort "${title}"? Det går inte att ångra.`)) return;
    deleted.current.add(id);
    setLessons(deleteLesson(id));
    setOpened((ids) => ids.filter((i) => i !== id));
    if (activeId === id) setActiveId(null);
  }

  function startNew(nextMode: LarareMode) {
    setMode(nextMode);
    setActiveId(null);
    setListOpen(false);
  }

  function start(mode: LarareMode, delprov: LarareDelprov | null, topic: string) {
    const context = buildLearnerContext({
      profile,
      history: loadHistory(),
      srs: loadSrs(),
      knowledge: loadKnowledge(),
      focus: delprov,
      topic,
    });
    const at = new Date().toISOString();
    const lesson: Lesson = {
      id: newId(),
      mode,
      title: lessonTitle(mode, delprov, topic),
      context,
      messages: [{ role: "user", content: firstMessage(mode, delprov, topic) }],
      plan: null,
      answers: {},
      picked: {},
      pending: {},
      createdAt: at,
      updatedAt: at,
    };
    change(lesson);
    open(lesson.id);
  }

  const panel = (
    <LessonsPanel lessons={lessons} activeId={activeId} now={now} onNew={startNew} onOpen={open} onDelete={remove} />
  );
  const listButton = (
    <button
      type="button"
      onClick={() => setListOpen(true)}
      aria-label="Visa lektioner"
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--mist)] hover:text-[var(--ink)] lg:hidden"
    >
      <PanelLeft className="size-5" aria-hidden />
    </button>
  );

  return (
    <div className="flex h-full min-h-0">
      <aside aria-label="Lektioner" className="hidden w-64 shrink-0 border-r border-[var(--line)] lg:block">
        {panel}
      </aside>
      <Drawer open={listOpen} onClose={() => setListOpen(false)} side="left" label="Lektioner">
        {panel}
      </Drawer>

      <div className="flex min-w-0 flex-1 flex-col">
        {opened.map((id) => {
          const lesson = lessons.find((l) => l.id === id);
          return lesson ? (
            <LessonView
              key={id}
              lesson={lesson}
              visible={id === activeId}
              bankReady={bankReady}
              onChange={change}
              kvar={kvar}
              onKvar={setKvar}
              listButton={listButton}
            />
          ) : null;
        })}
        {activeId === null ? (
          <>
            <div className="px-2 pt-1 lg:hidden">{listButton}</div>
            <StartView mode={mode} onMode={setMode} ready={bankReady} onStart={start} />
          </>
        ) : null}
      </div>
    </div>
  );
}
