"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { LoginPanel } from "@/components/auth/login-panel";
import { useScores } from "@/components/scores-context";
import { useAuth } from "@/lib/supabase/auth-context";
import { loadQuestions } from "@/lib/content/questions-provider";
import { loadHistory } from "@/lib/progress-history";
import { loadSrs } from "@/lib/error-srs";
import { buildLearnerContext } from "@/lib/larare/context";
import { loadKnowledge } from "@/lib/larare/knowledge";
import { deleteLesson, loadLessons, saveLesson, type Lesson } from "@/lib/larare/lessons";
import { LARARE_DELPROV, type LarareDelprov, type LarareMode } from "@/lib/larare/types";
import { SUBTEST_BY_ID } from "@/lib/subtests";
import { LessonView } from "./lesson-view";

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
  const [activeId, setActiveId] = useState<string | null>(null);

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

  const active = lessons.find((l) => l.id === activeId) ?? null;

  if (active) {
    return (
      <LessonView
        key={active.id}
        lesson={active}
        onChange={(next) => setLessons(saveLesson(next))}
        onBack={() => setActiveId(null)}
      />
    );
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
    setLessons(saveLesson(lesson));
    setActiveId(lesson.id);
  }

  return (
    <div className="space-y-8 sm:space-y-10">
      <div>
        <h1 className="font-[family-name:var(--font-display)] font-semibold text-3xl tracking-tight text-[var(--ink)] sm:text-4xl">
          Sherpan
        </h1>
        <p className="mt-2 max-w-2xl text-[var(--ink-muted)]">
          Din AI-lärare börjar med att ta reda på vad du redan kan. Sedan går ni igenom ett steg i taget, med en
          fråga före och efter varje steg. Det Sherpan lär sig om dig sparas till nästa gång.
        </p>
      </div>

      <StartPanel disabled={!bankReady} onStart={start} />

      {lessons.length > 0 ? (
        <section>
          <h2 className="font-[family-name:var(--font-display)] font-semibold text-lg text-[var(--ink)]">
            Tidigare lektioner
          </h2>
          <ul className="mt-3 divide-y divide-[var(--line)] rounded-[10px] border border-[var(--line)] bg-card">
            {lessons.map((l) => (
              <li key={l.id} className="flex items-center gap-2 px-2">
                <button
                  type="button"
                  onClick={() => setActiveId(l.id)}
                  className="flex min-h-12 flex-1 flex-col items-start justify-center px-2 py-2 text-left"
                >
                  <span className="font-medium text-[var(--ink)]">{l.title}</span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {l.mode === "ovning" ? "Övning" : "Lektion"} ·{" "}
                    {new Date(l.updatedAt).toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setLessons(deleteLesson(l.id))}
                  aria-label={`Ta bort ${l.title}`}
                  className="inline-flex size-11 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--mist)] hover:text-[var(--ink)]"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function StartPanel({
  disabled,
  onStart,
}: {
  disabled: boolean;
  onStart: (mode: LarareMode, delprov: LarareDelprov | null, topic: string) => void;
}) {
  const [mode, setMode] = useState<LarareMode>("lektion");
  const [delprov, setDelprov] = useState<LarareDelprov | null>(null);
  const [topic, setTopic] = useState("");

  const chip = (selected: boolean) =>
    `inline-flex min-h-10 items-center rounded-md border px-3 text-sm font-medium transition-colors ${
      selected
        ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--brand)]"
        : "border-[var(--line-strong)] text-[var(--ink)] hover:bg-[var(--mist)]"
    }`;

  return (
    <section className="rounded-[10px] border border-[var(--line)] bg-card p-5 sm:p-6">
      <h2 className="font-[family-name:var(--font-display)] font-semibold text-lg text-[var(--ink)]">Ny lektion</h2>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium text-[var(--ink-muted)]">Vad vill du göra?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={chip(mode === "lektion")} aria-pressed={mode === "lektion"} onClick={() => setMode("lektion")}>
            Lära mig något
          </button>
          <button type="button" className={chip(mode === "ovning")} aria-pressed={mode === "ovning"} onClick={() => setMode("ovning")}>
            Öva på uppgifter
          </button>
        </div>
      </fieldset>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium text-[var(--ink-muted)]">Delprov (valfritt)</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {LARARE_DELPROV.map((id) => (
            <button
              key={id}
              type="button"
              className={chip(delprov === id)}
              aria-pressed={delprov === id}
              onClick={() => setDelprov(delprov === id ? null : id)}
            >
              {SUBTEST_BY_ID[id].short}
            </button>
          ))}
        </div>
      </fieldset>

      <label htmlFor="larare-topic" className="mt-4 block text-sm font-medium text-[var(--ink-muted)]">
        {mode === "lektion" ? "Vad vill du lära dig? (valfritt)" : "Något särskilt? (valfritt)"}
      </label>
      <textarea
        id="larare-topic"
        value={topic}
        onChange={(e) => setTopic(e.target.value.slice(0, 500))}
        rows={2}
        placeholder={mode === "lektion" ? "Till exempel: hur man snabbt avgör NOG-uppgifter" : "Till exempel: bara procentuppgifter"}
        className="mt-2 w-full rounded-lg border border-[var(--line-strong)] bg-card px-3 py-2.5 text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--ring)]"
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => onStart(mode, delprov, topic.trim())}
        className="mt-4 inline-flex min-h-11 items-center rounded-md bg-[var(--brand)] px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-[var(--brand-deep)] disabled:opacity-50"
      >
        {disabled ? "Laddar frågebanken …" : "Starta"}
      </button>
    </section>
  );
}
