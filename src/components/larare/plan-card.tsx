import { Check } from "lucide-react";
import type { LektionsplanInput } from "@/lib/larare/types";

/** Lektionens mål och steg (verktyget lektionsplan). */
export function PlanCard({ plan }: { plan: LektionsplanInput }) {
  return (
    <section className="rounded-[10px] border border-[var(--line)] bg-card p-4 sm:p-5">
      <p className="text-[13px] font-medium text-[var(--ink-muted)]">Lektionens plan</p>
      <p className="mt-1 font-semibold text-[var(--ink)]">{plan.mal}</p>
      <ol className="mt-3 space-y-1.5">
        {plan.steg.map((steg, i) => {
          const done = i < plan.aktuellt_steg;
          const current = i === plan.aktuellt_steg;
          return (
            <li key={`${i}-${steg}`} className="flex items-start gap-2 text-sm">
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                  done
                    ? "bg-[var(--brand)] text-primary-foreground"
                    : current
                      ? "border-2 border-[var(--brand)] text-[var(--brand)]"
                      : "border border-[var(--line-strong)] text-[var(--ink-muted)]"
                }`}
                aria-hidden
              >
                {done ? <Check className="size-3" /> : i + 1}
              </span>
              <span className={current ? "font-medium text-[var(--ink)]" : "text-[var(--ink-muted)]"}>
                {steg}
                {current ? <span className="sr-only"> (pågår)</span> : done ? <span className="sr-only"> (klart)</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
