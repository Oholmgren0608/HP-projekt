"use client";

import { PageTop } from "@/components/fjall/page-top";
import { PanelLeft } from "lucide-react";
import { LoginPanel } from "@/components/auth/login-panel";
import { useScores } from "@/components/scores-context";
import { useAuth } from "@/lib/supabase/auth-context";
import { todayKey } from "@/lib/exam-date";
import { useLarare } from "@/lib/larare/use-larare";
import { Drawer } from "./drawer";
import { LessonView } from "./lesson-view";
import { LessonsPanel } from "./lessons-panel";
import { PlanView } from "./plan-view";
import { StartView } from "./start-view";

export function LarareApp() {
  const { user, loading } = useAuth();
  const larare = useLarare(useScores());
  const { bankReady, lessons, now, activeId, opened, mode, setMode, plan, planOpen, listOpen, setListOpen, kvar, setKvar } = larare;

  if (loading) {
    return (
      <div className="space-y-8 sm:space-y-10">
        <div className="h-8 w-48 animate-pulse rounded-lg bg-[var(--mist)]" />
        <div className="kort h-40 animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl space-y-6 text-center">
        <PageTop center title="Sherpan">
          Din AI-lärare, som tar reda på vad du redan kan och sedan går igenom ett moment i taget, med frågor
          längs vägen. Logga in för att använda Sherpan.
        </PageTop>
        <LoginPanel />
      </div>
    );
  }

  function remove(id: string) {
    const title = lessons.find((l) => l.id === id)?.title ?? "lektionen";
    if (window.confirm(`Ta bort "${title}"? Det går inte att ångra.`)) larare.remove(id);
  }

  const panel = (
    <LessonsPanel
      lessons={lessons}
      activeId={activeId}
      now={now}
      onNew={() => larare.startNew(null)}
      planOpen={activeId === null && planOpen}
      onPlan={larare.openPlan}
      onOpen={larare.open}
      onDelete={remove}
    />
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
              onChange={larare.change}
              kvar={kvar}
              onKvar={setKvar}
              listButton={listButton}
              hasPlan={plan !== null}
              onSavePlan={larare.approvePlan}
              onOpenPlan={larare.openPlan}
            />
          ) : null;
        })}
        {activeId === null && planOpen ? (
          <PlanView
            plan={plan}
            basis={larare.basis()}
            today={todayKey(new Date(now))}
            ready={bankReady}
            listButton={listButton}
            onAdjust={larare.adjustPlan}
            onKeep={larare.keep}
            onStart={larare.startPass}
            onToggle={larare.togglePass}
            canResume={larare.canResume}
          />
        ) : null}
        {activeId === null && !planOpen ? (
          <>
            <div className="px-2 pt-1 lg:hidden">{listButton}</div>
            <StartView
              suggestion={larare.suggestion()}
              onFollow={larare.follow}
              mode={mode}
              onMode={setMode}
              ready={bankReady}
              onStart={larare.start}
            />
          </>
        ) : null}
      </div>
    </div>
  );
}
