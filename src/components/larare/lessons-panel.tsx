"use client";

import { useId, useState } from "react";
import { CalendarDays, Plus, Search, Target, Trash2 } from "lucide-react";
import { filterLessons, lessonAge, openQuestions, type LessonFilter } from "@/lib/larare/lesson-list";
import type { Lesson } from "@/lib/larare/lessons";
import type { LarareMode } from "@/lib/larare/types";
import { cn } from "@/lib/utils";

const FILTERS: { id: LessonFilter; label: string }[] = [
  { id: "alla", label: "Alla" },
  { id: "lektion", label: "Lektioner" },
  { id: "ovning", label: "Övningar" },
];

/** Listan över lektioner: starta ny, sök, filtrera och byt. */
export function LessonsPanel({
  lessons,
  activeId,
  now,
  onNew,
  planOpen,
  onPlan,
  onOpen,
  onDelete,
}: {
  lessons: Lesson[];
  activeId: string | null;
  now: number;
  onNew: (mode: LarareMode) => void;
  /** "Min plan" visas just nu. */
  planOpen: boolean;
  onPlan: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [filter, setFilter] = useState<LessonFilter>("alla");
  const [search, setSearch] = useState("");
  const searchId = useId();
  const shown = filterLessons(lessons, filter, search);
  const newClass =
    "flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-left text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--mist)]";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2 p-3">
        <div>
          <button type="button" className={newClass} onClick={() => onNew("lektion")}>
            <Plus className="size-4 text-[var(--brand)]" aria-hidden />
            Ny lektion
          </button>
          <button type="button" className={newClass} onClick={() => onNew("ovning")}>
            <Target className="size-4 text-[var(--brand)]" aria-hidden />
            Ny övning
          </button>
          <button
            type="button"
            aria-current={planOpen ? "true" : undefined}
            className={cn(newClass, planOpen && "bg-[var(--accent-soft)]")}
            onClick={onPlan}
          >
            <CalendarDays className="size-4 text-[var(--brand)]" aria-hidden />
            Min plan
          </button>
        </div>
        <div className="relative">
          <label htmlFor={searchId} className="sr-only">
            Sök bland lektioner
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--ink-muted)]" aria-hidden />
          <input
            id={searchId}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Sök"
            className="h-10 w-full rounded-md border border-[var(--line-strong)] bg-card pl-9 pr-3 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--ring)]"
          />
        </div>
        <div role="group" aria-label="Visa" className="grid grid-cols-3 rounded-md border border-[var(--line-strong)] p-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "min-h-9 rounded text-[13px] font-medium transition-colors",
                filter === f.id ? "bg-[var(--accent-soft)] text-[var(--brand)]" : "text-[var(--ink-muted)] hover:text-[var(--ink)]",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="px-6 py-4 text-sm text-[var(--ink-muted)]">
          {lessons.length === 0 ? "Dina lektioner sparas här, på den här enheten." : "Inget hittades."}
        </p>
      ) : (
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
          {shown.map((l) => {
            const active = l.id === activeId;
            return (
              <li key={l.id} className={cn("group flex items-center rounded-md", active ? "bg-[var(--accent-soft)]" : "hover:bg-[var(--mist)]")}>
                <button
                  type="button"
                  aria-current={active ? "true" : undefined}
                  onClick={() => onOpen(l.id)}
                  className="min-h-12 min-w-0 flex-1 rounded-md px-3 py-1.5 text-left"
                >
                  <span className="block truncate text-sm font-medium text-[var(--ink)]">{l.title}</span>
                  <span className="block truncate text-xs text-[var(--ink-muted)]">
                    {openQuestions(l).length > 0 ? "Väntar på ditt svar · " : ""}
                    {lessonAge(l.updatedAt, now)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(l.id)}
                  aria-label={`Ta bort ${l.title}`}
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-[var(--ink)] focus-visible:opacity-100 group-hover:opacity-100 lg:opacity-0"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
