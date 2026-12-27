import type { ScoreProfile } from "@/lib/score-profile";
import type { HistoryEvent } from "@/lib/progress-history";
import { cumulativeKindStats } from "@/lib/progress-history";
import type { SrsCard } from "@/lib/error-srs";
import { formatNorm } from "@/lib/hp-scores";
import { SUBTESTS } from "@/lib/subtests";
import { MAX_CONTEXT_CHARS } from "./request";
import { summarizeKnowledge, type KnowledgeMap } from "./knowledge";

/**
 * Elevens underlag till läraren: inmatade HP-poäng och prioriteringar,
 * övningsresultat per delprov, felkort i repetitionen och kunskapskartan.
 * Ren funktion så att den går att testa; sidan samlar in datan.
 */
export function buildLearnerContext(input: {
  profile: ScoreProfile | null;
  history: readonly HistoryEvent[];
  srs: Record<string, SrsCard>;
  knowledge: KnowledgeMap;
  /** Delprov eleven valde för lektionen, om något. */
  focus?: string | null;
  /** Elevens egen beskrivning av vad lektionen ska handla om. */
  topic?: string;
  /** Sparad studieplan som text (summarizePlan). */
  plan?: string | null;
  /** Dagens datum och provdatum (calendarText), bara när eleven planerar. */
  calendar?: string;
  /** När eleven började om mätningen (restartText), om det har hänt. */
  restart?: string | null;
}): string {
  const parts: string[] = [];

  if (input.focus || input.topic) {
    const lines = ["## Elevens val för den här lektionen"];
    if (input.focus) lines.push(`Delprov: ${input.focus}`);
    if (input.topic) lines.push(`Eleven skrev: "${input.topic.slice(0, 500)}"`);
    parts.push(lines.join("\n"));
  }

  if (input.calendar) parts.push(`## Datum\n${input.calendar}`);
  if (input.plan) parts.push(`## Studieplan (godkänd av eleven)\n${input.plan}`);

  if (input.restart) parts.push(`## Omstart\n${input.restart}`);

  if (input.profile) {
    const p = input.profile;
    const rows = p.delprovScores.map((d) => `- ${d.id}: ${d.correct}/${d.total}`).join("\n");
    parts.push(
      `## Senaste HP-resultat (inmatat av eleven)\nNormerat: kvant ${formatNorm(p.profile.previousQuant)}, verbal ${formatNorm(p.profile.previousVerbal)}, snitt ${formatNorm(p.profile.overall)}.\nFokus enligt appen: ${p.focusIds.join(", ")}.\n${rows}`,
    );
  } else {
    parts.push("## Senaste HP-resultat\nEleven har inte matat in några resultat.");
  }

  const stats = cumulativeKindStats(input.history);
  const practice = SUBTESTS.map((s) => {
    const row = stats.get(s.kind);
    if (!row || row.total < 1) return null;
    return `- ${s.id}: ${Math.round((row.correct / row.total) * 100)} % rätt av ${Math.round(row.total)} frågor`;
  }).filter((r): r is string => r !== null);
  parts.push(
    practice.length > 0
      ? `## Övning i appen\n${practice.join("\n")}`
      : "## Övning i appen\nEleven har inte övat i appen än.",
  );

  const srsByKind = new Map<string, number>();
  for (const card of Object.values(input.srs)) srsByKind.set(card.kind, (srsByKind.get(card.kind) ?? 0) + 1);
  if (srsByKind.size > 0) {
    const rows = SUBTESTS.filter((s) => srsByKind.has(s.kind)).map((s) => `${s.id} ${srsByKind.get(s.kind)}`);
    parts.push(`## Felkort i repetitionen (frågor eleven missat)\n${rows.join(", ")}`);
  }

  parts.push(`## Kunskapskarta (det tidigare lektioner har sett)\n${summarizeKnowledge(input.knowledge)}`);

  const text = parts.join("\n\n");
  return text.length > MAX_CONTEXT_CHARS ? `${text.slice(0, MAX_CONTEXT_CHARS - 20)}\n[avkortat]` : text;
}
