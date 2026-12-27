"use client";

import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowBigDown,
  ArrowBigUp,
  ArrowDown,
  ArrowLeft,
  BadgeCheck,
  CornerDownRight,
  Flag,
  Loader2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { loadQuestions } from "@/lib/content/questions-provider";
import { kindBadge, type ChoiceQuestion } from "@/lib/practice";
import { QuizOptions } from "@/components/quiz/quiz-options";
import { QuestionView } from "@/components/question-view";
import { Explanation } from "@/components/answer-feedback";
import { excerpt } from "@/lib/review";
import { useAuth } from "@/lib/supabase/auth-context";
import { LoginPanel } from "@/components/auth/login-panel";
import {
  createPost,
  deletePost,
  fetchPosts,
  fetchThreadForQuestion,
  forumKindInfo,
  markBestAnswer,
  postQuestion,
  reportPost,
  votePost,
  type ForumPost,
  type ForumThreadMeta,
} from "@/lib/forum";
import { buildTree, type PostNode } from "@/lib/forum-tree";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX_INDENT = 3;

/** Hämtar frågan, tråden och alla inlägg i ett svep (rör inget state). */
async function readThread(questionId: string): Promise<{
  question: ChoiceQuestion | null;
  meta: ForumThreadMeta | null;
  posts: ForumPost[];
}> {
  const bank = await loadQuestions();
  const question = bank.questions.find((q) => q.id === questionId) ?? null;
  const meta = await fetchThreadForQuestion(questionId);
  const posts = meta ? await fetchPosts(meta.id) : [];
  return { question, meta, posts };
}

/** Trådsidan: frågan, diskussionen och alla svar. */
export function ForumThreadScreen({ questionId }: { questionId: string }) {
  const { user } = useAuth();
  const [question, setQuestion] = useState<ChoiceQuestion | null>(null);
  const [thread, setThread] = useState<ForumThreadMeta | null>(null);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const next = await readThread(questionId);
    setQuestion(next.question);
    setThread(next.meta);
    setPosts(next.posts);
  }, [questionId]);

  useEffect(() => {
    let cancelled = false;
    void readThread(questionId)
      .then((next) => {
        if (cancelled) return;
        setQuestion(next.question);
        setThread(next.meta);
        setPosts(next.posts);
        setLoading(false);
      })
      .catch((e) => {
        console.warn("[forum] kunde inte läsa tråden:", e);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [questionId]);

  const info = forumKindInfo(thread?.kind ?? question?.kind ?? "");
  const tree = useMemo(() => buildTree(posts), [posts]);
  // Rubriken sparas förkortad, så när frågan finns visas den i sin helhet under rubriken.
  const titel = question ? `Diskussion om en ${kindBadge(question.kind)}-fråga` : (thread?.title ?? questionId);
  // Samma gräns som i listan: frågan ensam är obesvarad, med svar är den inte det.
  const antalInlägg = posts.filter((p) => !p.is_deleted).length;
  const ärTrådstartare = Boolean(user && thread && user.id === thread.created_by);
  const ärModerator = Boolean(thread?.is_moderator);

  async function handlePost(parentId: string | null) {
    if (!user) return;
    const text = body.trim();
    if (!text) {
      setError("Skriv något först.");
      return;
    }
    setBusy(true);
    setError(null);
    const ok = thread
      ? await createPost({ threadId: thread.id, parentId, body: text })
      : await postQuestion({
          questionId,
          kind: question?.kind ?? "okand",
          title: question ? excerpt(question).slice(0, 200) : questionId,
          body: text,
        });
    setBusy(false);
    if (!ok) {
      setError("Kunde inte spara inlägget. Försök igen om en stund.");
      return;
    }
    setBody("");
    setReplyTo(null);
    await reload();
  }

  async function handleVote(post: ForumPost, value: -1 | 1) {
    if (!user) return;
    const next = post.my_vote === value ? 0 : value;
    await votePost(post.id, next);
    await reload();
  }

  async function handleBest(post: ForumPost) {
    await markBestAnswer(post.id, !post.is_best);
    await reload();
  }

  async function handleDelete(post: ForumPost) {
    const säker = window.confirm(
      post.is_mine ? "Ta bort ditt inlägg?" : "Ta bort inlägget som moderator?",
    );
    if (!säker) return;
    await deletePost(post.id);
    await reload();
  }

  async function handleReport(post: ForumPost) {
    if (!reportReason.trim()) {
      setError("Beskriv kort varför inlägget är olämpligt.");
      return;
    }
    setBusy(true);
    const ok = await reportPost(post.id, reportReason.trim());
    setBusy(false);
    setReportingId(null);
    setReportReason("");
    setError(ok ? null : "Kunde inte skicka anmälan.");
    if (ok) window.alert("Tack! Anmälan är skickad till moderatorerna.");
  }

  if (loading) {
    return (
      <div className="kort flex items-center gap-2 p-6 text-sm text-[var(--ink-muted)]">
        <Loader2 size={16} className="animate-spin" aria-hidden />
        Hämtar diskussionen…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        href="/forum"
        className="inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-[var(--ink-soft)] transition-colors hover:text-[var(--brand)]"
      >
        <ArrowLeft size={18} aria-hidden />
        Alla diskussioner
      </Link>

      {/* Frågan */}
      <section className="kort p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div>
            <h1 className="text-2xl font-semibold text-[var(--ink)] sm:text-3xl">{titel}</h1>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              {info.blockLabel} · {questionId}
            </p>
          </div>
          <a href="#diskussion" className="fjall-btn fjall-btn-sm">
            <ArrowDown size={16} aria-hidden />
            Till diskussionen
          </a>
        </div>

        {question ? (
          <>
            <div className="mt-5">
              <QuestionView question={question}>
                <QuizOptions
                  questionId={question.id}
                  options={question.options}
                  selected={null}
                  correctIndex={question.correctIndex}
                />
                <div className="pt-2">
                  <Explanation question={question} chosen={null} />
                </div>
              </QuestionView>
            </div>
            <p className="mt-4 text-[15px]">
              <Link
                href={`/ova/${question.kind}`}
                className="font-bold text-[var(--brand)] underline-offset-2 hover:underline"
              >
                Öva mer på {kindBadge(question.kind)} →
              </Link>
            </p>
          </>
        ) : (
          <p className="mt-3 text-sm text-[var(--ink-muted)]">
            Frågan finns inte i den lokala frågebanken (den kan komma från ett importerat prov), men
            diskussionen fungerar precis som vanligt.
          </p>
        )}
      </section>

      {/* Diskussionen */}
      <section id="diskussion" aria-labelledby="diskussion-rubrik" className="scroll-mt-20 space-y-4 pt-3">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 id="diskussion-rubrik" className="text-2xl font-semibold text-[var(--ink)]">
            Diskussion
          </h2>
          <span className="text-[15px] text-[var(--ink-muted)]">{antalInlägg} inlägg</span>
          {thread?.best_post_id ? (
            <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-bold text-[var(--brand)]">Löst</span>
          ) : antalInlägg === 1 ? (
            <span className="rounded-lg bg-[var(--gold)] px-2.5 py-1 text-sm font-bold text-[var(--on-gold)]">Väntar på svar</span>
          ) : null}
          {ärModerator ? (
            <span className="inline-flex items-center gap-1 text-sm text-[var(--ink-muted)]">
              <ShieldCheck size={16} aria-hidden />
              Moderator
            </span>
          ) : null}
        </header>

        {posts.length === 0 ? (
          <p className="kort p-5 text-[var(--ink-soft)] sm:p-6">
            Ingen har skrivit här än. Beskriv vad du tycker är svårt med uppgiften. Någon annan undrar oftast samma sak.
          </p>
        ) : (
          <ul className="space-y-4">
            {tree.map((node) => (
              <PostItem
                key={node.id}
                node={node}
                depth={0}
                user={user?.id ?? null}
                kanMarkera={ärTrådstartare || ärModerator}
                ärModerator={ärModerator}
                replyTo={replyTo}
                setReplyTo={setReplyTo}
                body={body}
                setBody={setBody}
                busy={busy}
                reportingId={reportingId}
                setReportingId={setReportingId}
                reportReason={reportReason}
                setReportReason={setReportReason}
                onVote={handleVote}
                onBest={handleBest}
                onDelete={handleDelete}
                onReport={handleReport}
                onReply={handlePost}
              />
            ))}
          </ul>
        )}

        {/* Skriv ett inlägg */}
        {user ? (
          <div className="kort p-5 sm:p-6">
            <label htmlFor="forum-body" className="font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--ink)]">
              {thread ? "Skriv ett inlägg" : "Ställ din fråga"}
            </label>
            <textarea
              id="forum-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              maxLength={4000}
              placeholder={
                thread
                  ? "Dela med dig av en förklaring eller ställ en följdfråga…"
                  : "Vad är det du inte förstår? Beskriv hur du tänker så blir det lättare att hjälpa dig."
              }
              className="fjall-input mt-2 resize-y"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm tabular-nums text-[var(--ink-muted)]">{body.trim().length}/4000</span>
              <button
                type="button"
                disabled={busy || body.trim().length === 0}
                onClick={() => void handlePost(null)}
                className={cn("fjall-btn", !replyTo && "fjall-btn-primary")}
              >
                {busy ? "Skickar…" : thread ? "Publicera" : "Starta diskussionen"}
              </button>
            </div>
            {error ? <p className="mt-2 text-sm text-[var(--destructive)]">{error}</p> : null}
          </div>
        ) : (
          <div className="kort p-5 sm:p-6">
            <h3 className="text-xl font-semibold text-[var(--ink)]">{thread ? "Svara i diskussionen" : "Ställ den första frågan"}</h3>
            <div className="mt-2 max-w-sm">
              <LoginPanel compact note="Logga in eller skapa konto för att skriva och rösta." />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function PostItem({
  node,
  depth,
  user,
  kanMarkera,
  ärModerator,
  replyTo,
  setReplyTo,
  body,
  setBody,
  busy,
  reportingId,
  setReportingId,
  reportReason,
  setReportReason,
  onVote,
  onBest,
  onDelete,
  onReport,
  onReply,
}: {
  node: PostNode;
  depth: number;
  user: string | null;
  kanMarkera: boolean;
  ärModerator: boolean;
  replyTo: string | null;
  setReplyTo: (id: string | null) => void;
  body: string;
  setBody: (v: string) => void;
  busy: boolean;
  reportingId: string | null;
  setReportingId: (id: string | null) => void;
  reportReason: string;
  setReportReason: (v: string) => void;
  onVote: (post: ForumPost, value: -1 | 1) => Promise<void>;
  onBest: (post: ForumPost) => Promise<void>;
  onDelete: (post: ForumPost) => Promise<void>;
  onReport: (post: ForumPost) => Promise<void>;
  onReply: (parentId: string) => Promise<void>;
}) {
  const score = node.up_votes - node.down_votes;
  const svarar = replyTo === node.id;
  const anmäler = reportingId === node.id;

  const quiet =
    "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-bold text-[var(--ink-muted)] transition-colors hover:bg-[var(--mist)] hover:text-[var(--ink)]";
  const vote = "flex size-10 items-center justify-center rounded-lg transition-colors enabled:hover:bg-[var(--mist)] disabled:opacity-40";

  return (
    <li className={cn(depth === 0 && "kort p-5 sm:p-6", depth === 0 && node.is_best && "border-[var(--brand)]")}>
      <article className={cn(depth > 0 && node.is_best && "rounded-lg border-2 border-[var(--brand)] p-4")}>
        {node.is_best ? (
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-sm font-bold text-[var(--brand)]">
            <BadgeCheck size={18} aria-hidden />
            Bästa svar
          </p>
        ) : null}
        <header className="flex items-center gap-3">
          {node.is_deleted ? null : <Avatar userId={node.author_id} name={node.author_name} size="md" reportable />}
          <div className="min-w-0 leading-tight">
            <p className="flex flex-wrap items-center gap-x-2 font-bold text-[var(--ink)]">
              {node.author_name}
              {node.is_op ? <span className="text-sm font-semibold text-[var(--brand)]">Frågeställare</span> : null}
            </p>
            <p className="mt-0.5 text-sm text-[var(--ink-muted)]">
              {formatRelativeTime(node.created_at)}
              {node.is_deleted ? " · borttaget" : null}
            </p>
          </div>
        </header>

        <p
          className={cn(
            "mt-3 max-w-[68ch] whitespace-pre-wrap break-words text-[17px] leading-7",
            node.is_deleted ? "italic text-[var(--ink-muted)]" : "text-[var(--ink)]",
          )}
        >
          {node.body}
        </p>

        {!node.is_deleted ? (
          <div className="-ml-2 mt-2 flex flex-wrap items-center gap-x-1">
            <div className="mr-1 flex items-center">
              <button
                type="button"
                disabled={!user || node.is_mine}
                onClick={() => void onVote(node, 1)}
                aria-label="Rösta upp"
                aria-pressed={node.my_vote === 1}
                className={cn(vote, node.my_vote === 1 ? "bg-[var(--accent-soft)] text-[var(--brand)]" : "text-[var(--ink-soft)]")}
              >
                <ArrowBigUp size={22} aria-hidden />
              </button>
              <span className="min-w-7 text-center font-bold tabular-nums text-[var(--ink)]">
                {score}
                <span className="sr-only"> i röster</span>
              </span>
              <button
                type="button"
                disabled={!user || node.is_mine}
                onClick={() => void onVote(node, -1)}
                aria-label="Rösta ned"
                aria-pressed={node.my_vote === -1}
                className={cn(vote, node.my_vote === -1 ? "bg-[var(--mist)] text-[var(--ink)]" : "text-[var(--ink-soft)]")}
              >
                <ArrowBigDown size={22} aria-hidden />
              </button>
            </div>

            {user && depth < MAX_INDENT + 1 ? (
              <button
                type="button"
                aria-expanded={svarar}
                onClick={() => {
                  setReplyTo(svarar ? null : node.id);
                  setBody("");
                }}
                className={cn(quiet, "text-[var(--brand)] hover:text-[var(--brand)]")}
              >
                <CornerDownRight size={16} aria-hidden />
                Svara
              </button>
            ) : null}

            {kanMarkera && !node.is_mine ? (
              <button type="button" onClick={() => void onBest(node)} className={quiet}>
                <BadgeCheck size={16} aria-hidden />
                {node.is_best ? "Ångra bästa svar" : "Markera bästa svar"}
              </button>
            ) : null}

            {user ? (
              <button
                type="button"
                aria-expanded={anmäler}
                onClick={() => {
                  setReportingId(anmäler ? null : node.id);
                  setReportReason("");
                }}
                className={quiet}
              >
                <Flag size={16} aria-hidden />
                Anmäl
              </button>
            ) : null}

            {node.is_mine || ärModerator ? (
              <button type="button" onClick={() => void onDelete(node)} className={cn(quiet, "hover:text-[var(--destructive)]")}>
                <Trash2 size={16} aria-hidden />
                Ta bort
              </button>
            ) : null}
          </div>
        ) : null}

        {anmäler ? (
          <div className="mt-3 space-y-2 rounded-lg border border-[var(--line)] bg-[var(--mist)] p-3">
            <label htmlFor={`report-${node.id}`} className="text-sm font-bold text-[var(--ink)]">
              Varför anmäler du inlägget?
            </label>
            <textarea
              id={`report-${node.id}`}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              rows={2}
              maxLength={500}
              className="fjall-input resize-y"
              placeholder="T.ex. stötande språk, spam eller helt felaktig förklaring."
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportingId(null)}
                className="fjall-btn fjall-btn-sm"
              >
                Avbryt
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onReport(node)}
                className="fjall-btn fjall-btn-sm fjall-btn-danger"
              >
                Skicka anmälan
              </button>
            </div>
          </div>
        ) : null}

        {svarar ? (
          <div className="mt-3 space-y-2">
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={3}
              maxLength={4000}
              autoFocus
              className="fjall-input resize-y"
              placeholder={`Svara ${node.author_name}…`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                className="fjall-btn fjall-btn-sm"
              >
                Avbryt
              </button>
              <button
                type="button"
                disabled={busy || body.trim().length === 0}
                onClick={() => void onReply(node.id)}
                className="fjall-btn fjall-btn-sm fjall-btn-primary"
              >
                Svara
              </button>
            </div>
          </div>
        ) : null}
      </article>

      {node.children.length > 0 ? (
        <ul className={cn("mt-5 space-y-5", depth < MAX_INDENT && "border-l-2 border-[var(--line)] pl-4 sm:ml-4 sm:pl-6")}>
          {node.children.map((child) => (
            <PostItem
              key={child.id}
              node={child}
              depth={depth + 1}
              user={user}
              kanMarkera={kanMarkera}
              ärModerator={ärModerator}
              replyTo={replyTo}
              setReplyTo={setReplyTo}
              body={body}
              setBody={setBody}
              busy={busy}
              reportingId={reportingId}
              setReportingId={setReportingId}
              reportReason={reportReason}
              setReportReason={setReportReason}
              onVote={onVote}
              onBest={onBest}
              onDelete={onDelete}
              onReport={onReport}
              onReply={onReply}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}
