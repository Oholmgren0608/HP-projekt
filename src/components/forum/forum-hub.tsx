"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, Loader2, Search, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Goat } from "@/components/fjall/goat";
import { PageTop } from "@/components/fjall/page-top";
import { MathText } from "@/components/math-text";
import {
  fetchIsModerator,
  fetchModeratorReports,
  fetchMyReputation,
  fetchReputationTop,
  fetchThreads,
  forumKindInfo,
  reputationLevel,
  resolveReport,
  type ForumReportRow,
  type ForumReputationRow,
  type ForumSort,
  type ForumThreadSummary,
  type MyReputation,
} from "@/lib/forum";
import { PRACTICE_OPTIONS } from "@/lib/practice-options";
import { SUBTESTS } from "@/lib/subtests";
import { formatRelativeTime } from "@/lib/format";
import { useAuth } from "@/lib/supabase/auth-context";
import { cn } from "@/lib/utils";

const SORTS: { id: ForumSort; label: string }[] = [
  { id: "new", label: "Nyast" },
  { id: "popular", label: "Populära" },
  { id: "unanswered", label: "Obesvarade" },
];

const KINDS = PRACTICE_OPTIONS.filter((option) => SUBTESTS.some((subtest) => subtest.kind === option.id));

const GUIDE = [
  <>
    <strong>Öva</strong> tills du fastnar.
  </>,
  <>
    Tryck på <strong>Behöver du hjälp?</strong> under svaret och skriv vad du undrar.
  </>,
  <>
    Rösta upp bra förklaringar och markera det <strong>bästa svaret</strong>.
  </>,
];

/** Blogg / frågeforum: lista över diskussioner kopplade till quizfrågor. */
export function ForumHub() {
  const { user } = useAuth();
  const [sort, setSort] = useState<ForumSort>("new");
  const [kind, setKind] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [threads, setThreads] = useState<ForumThreadSummary[]>([]);
  const [reputation, setReputation] = useState<ForumReputationRow[]>([]);
  const [myReputation, setMyReputation] = useState<MyReputation | null>(null);
  const [reports, setReports] = useState<ForumReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Enkel sökfördröjning så att varje tangenttryck inte blir ett anrop.
  // OBS: sätt bara loading när sökordet faktiskt ändras - annars släcker
  // timern spinnern efter att hämtningen redan hunnit bli klar.
  useEffect(() => {
    const nästa = search.trim();
    if (nästa === query) return;
    const id = setTimeout(() => {
      setQuery(nästa);
      setLoading(true);
    }, 300);
    return () => clearTimeout(id);
  }, [search, query]);

  useEffect(() => {
    let cancelled = false;
    void fetchThreads({ sort, kind, search: query, limit: 50 }).then((rows) => {
      if (cancelled) return;
      setThreads(rows);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [sort, kind, query]);

  useEffect(() => {
    let cancelled = false;
    void fetchReputationTop(8).then((rows) => {
      if (!cancelled) setReputation(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Eget rykte + moderatorernas anmälningskö (bara för moderatorer).
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void (async () => {
      const eget = await fetchMyReputation(user.id);
      if (cancelled) return;
      setMyReputation(eget);
      if (await fetchIsModerator(user.id)) {
        const kö = await fetchModeratorReports();
        if (!cancelled) setReports(kö);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const choose = (change: () => void) => {
    change();
    setLoading(true);
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageTop title="Förstå varför svaret är rätt">
        Fråga om uppgifter du tycker är svåra och hjälp andra att förstå sina.
      </PageTop>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <section aria-label="Diskussioner" className="kort overflow-hidden">
          <div className="space-y-3 p-4 sm:p-6">
            <label className="relative block">
              <span className="sr-only">Sök bland diskussioner</span>
              <Search
                size={18}
                aria-hidden
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Sök på fråga eller ord…"
                className="fjall-input pl-11"
              />
            </label>
            <div role="group" aria-label="Sortera" className="flex flex-wrap gap-2">
              {SORTS.map((option) => (
                <FilterChip key={option.id} active={sort === option.id} onClick={() => choose(() => setSort(option.id))}>
                  {option.label}
                </FilterChip>
              ))}
            </div>
            <div role="group" aria-label="Delprov" className="-m-1 flex gap-2 overflow-x-auto p-1 sm:flex-wrap">
              <FilterChip active={kind === null} onClick={() => choose(() => setKind(null))}>
                Alla
              </FilterChip>
              {KINDS.map((option) => (
                <FilterChip
                  key={option.id}
                  active={kind === option.id}
                  title={option.title}
                  onClick={() => choose(() => setKind(kind === option.id ? null : option.id))}
                >
                  {option.label}
                </FilterChip>
              ))}
            </div>
          </div>

          {loading ? (
            <p role="status" className="flex items-center gap-2 border-t border-[var(--line)] p-6 text-[var(--ink-muted)]">
              <Loader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden />
              Hämtar diskussioner…
            </p>
          ) : threads.length === 0 ? (
            <div className="space-y-1 border-t border-[var(--line)] p-6 sm:py-10">
              <h2 className="text-lg font-semibold text-[var(--ink)]">Inga diskussioner här än</h2>
              <p className="text-[var(--ink-soft)]">
                {query
                  ? "Inget matchade sökningen. Prova ett annat ord eller välj ett annat delprov."
                  : "Rätta en fråga och tryck på ”Behöver du hjälp?” för att starta den första."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
              {threads.map((thread) => (
                <ThreadRow key={thread.id} thread={thread} />
              ))}
            </ul>
          )}
        </section>

        <aside aria-label="Om forumet" className="space-y-6">
          {reports.length > 0 ? (
            <section className="kort border-[var(--energy-ink)]/40 p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--ink)]">
                <ShieldCheck size={20} className="text-[var(--energy-ink)]" aria-hidden />
                Anmälningar ({reports.length})
              </h2>
              <ul className="mt-3 space-y-3">
                {reports.map((report) => (
                  <li key={report.report_id} className="space-y-1.5 border-t border-[var(--line)] pt-3 first:border-t-0 first:pt-0">
                    <p className="text-sm text-[var(--ink-muted)]">
                      {report.question_id} · anmäld av {report.reporter_name}
                    </p>
                    <p className="font-semibold text-[var(--ink)]">{report.reason}</p>
                    <p className="line-clamp-2 text-sm text-[var(--ink-muted)]">{report.body}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/forum/fraga/${encodeURIComponent(report.question_id)}`}
                        className="basis-full text-sm font-medium text-[var(--brand)] underline-offset-2 hover:underline"
                      >
                        Öppna tråden
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          void resolveReport(report.report_id, "handled").then(() =>
                            setReports((rows) => rows.filter((r) => r.report_id !== report.report_id)),
                          );
                        }}
                        className="fjall-btn fjall-btn-sm"
                      >
                        Hanterad
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void resolveReport(report.report_id, "dismissed").then(() =>
                            setReports((rows) => rows.filter((r) => r.report_id !== report.report_id)),
                          );
                        }}
                        className="fjall-btn fjall-btn-sm"
                      >
                        Avvisa
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="kort relative p-5 sm:p-6">
            <Goat className="absolute -top-9 right-4 h-28 w-24" />
            <h2 className="pr-28 text-xl font-semibold leading-tight text-[var(--ink)]">Fastnat på en fråga?</h2>
            <ol className="mt-7">
              {GUIDE.map((step, i) => (
                <li key={i} className="relative flex gap-3 pb-4 text-[15px] leading-6 text-[var(--ink-soft)]">
                  {i < GUIDE.length - 1 ? (
                    <span aria-hidden className="absolute bottom-0 left-[10px] top-7 border-l-4 border-dotted border-[var(--gold)]" />
                  ) : null}
                  <span
                    aria-hidden
                    className="mx-0.5 mt-0.5 size-5 shrink-0 rounded-full border-[3px] border-card bg-[var(--gold)] outline-2 outline-[var(--gold)]"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <Link href="/ova" className="fjall-btn fjall-btn-primary w-full">
              Öva nu
            </Link>
          </section>

          {user && myReputation ? (
            <section className="kort p-5 sm:p-6">
              <h2 className="text-xl font-semibold text-[var(--ink)]">Ditt rykte</h2>
              <p className="mt-1 flex items-baseline gap-2 text-[var(--ink-soft)]">
                <span className="font-[family-name:var(--font-display)] text-4xl font-semibold tabular-nums text-[var(--ink)]">
                  {myReputation.points}
                </span>
                poäng
              </p>
              <p className="mt-1 text-sm text-[var(--ink-muted)]">
                {reputationLevel(myReputation.points).label} · {myReputation.upvotes_received} {myReputation.upvotes_received === 1 ? "uppröst" : "uppröster"} ·{" "}
                {myReputation.best_answers} bästa svar
              </p>
            </section>
          ) : null}

          <section className="kort p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-[var(--ink)]">Hjälpsamma medlemmar</h2>
            {reputation.length === 0 ? (
              <p className="mt-2 text-[15px] text-[var(--ink-soft)]">Ingen har fått rykte än. Rösta upp ett bra svar så syns det här.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {reputation.map((row) => (
                  <li key={row.user_id} className="flex items-center gap-3">
                    <Avatar userId={row.user_id} name={row.display_name} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-[var(--ink)]">{row.display_name}</span>
                      <span className="block text-sm text-[var(--ink-muted)]">{reputationLevel(row.points).label}</span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-[var(--ink-soft)]">{row.points} p</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-4 text-sm text-[var(--ink-muted)]">En uppröst ger 2 poäng och bästa svar 15.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function FilterChip({ active, title, onClick, children }: { active: boolean; title?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      title={title}
      onClick={onClick}
      className={cn(
        "min-h-11 shrink-0 rounded-lg border-2 px-3 text-[15px] font-bold transition-colors",
        active
          ? "border-[var(--brand)] bg-[var(--accent-soft)] text-[var(--brand)]"
          : "border-[var(--line-strong)] bg-card text-[var(--ink-soft)] hover:border-[var(--brand)]",
      )}
    >
      {children}
    </button>
  );
}

/** En diskussion: antal svar till vänster, i guld när ingen har svarat än. */
function ThreadRow({ thread }: { thread: ForumThreadSummary }) {
  const answers = Math.max(0, thread.post_count - 1);
  const waiting = answers === 0 && !thread.solved;

  return (
    <li>
      <Link
        href={`/forum/fraga/${encodeURIComponent(thread.question_id)}`}
        className="group flex items-center gap-4 p-4 transition-colors hover:bg-[var(--accent-soft)] focus-visible:-outline-offset-4 sm:px-6 sm:py-5"
      >
        <span
          className={cn(
            "grid size-14 shrink-0 place-content-center rounded-lg text-center",
            waiting ? "bg-[var(--gold)] text-[var(--on-gold)]" : "bg-[var(--mist)] text-[var(--ink-soft)]",
          )}
        >
          <span className="font-[family-name:var(--font-display)] text-xl font-semibold leading-6 tabular-nums">{answers}</span>
          <span className="text-xs leading-4">svar</span>
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold leading-snug text-[var(--ink)] group-hover:text-[var(--brand)]">
            <MathText>{thread.title}</MathText>
          </h2>
          {thread.preview ? <span className="mt-0.5 line-clamp-2 text-[15px] text-[var(--ink-soft)]">{thread.preview}</span> : null}
          <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[var(--ink-muted)]">
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[13px] font-bold text-[var(--brand)]">
              {forumKindInfo(thread.kind).short}
            </span>
            {thread.solved ? (
              <span className="font-bold text-[var(--brand)]">Löst</span>
            ) : waiting ? (
              <span className="font-bold text-[var(--ink)]">Väntar på svar</span>
            ) : null}
            {thread.score > 0 ? <span>{thread.score === 1 ? "1 röst" : `${thread.score} röster`}</span> : null}
            <span>{thread.author_name}</span>
            <span>{formatRelativeTime(thread.last_activity_at)}</span>
          </span>
        </div>
        <ChevronRight className="size-5 shrink-0 text-[var(--ink-muted)] group-hover:text-[var(--brand)]" aria-hidden />
      </Link>
    </li>
  );
}
