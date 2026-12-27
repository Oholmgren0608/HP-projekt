import { Fragment, memo, type ReactNode } from "react";
import { parseInline, parseMarkdown } from "@/lib/larare/markdown";

/** Texten tolkas i `lib/larare/markdown.ts` och blir React-element, så ingen HTML från modellen når sidan. */
function inline(text: string, keyPrefix: string): ReactNode[] {
  return parseInline(text).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.kind === "strong") return <strong key={key}>{part.text}</strong>;
    if (part.kind === "em") return <em key={key}>{part.text}</em>;
    if (part.kind === "code") {
      return (
        <code key={key} className="rounded bg-[var(--mist)] px-1 py-0.5 text-[0.95em]">
          {part.text}
        </code>
      );
    }
    return part.text;
  });
}

/** memo: hela samtalet ritas om för varje bit som strömmar in, men tidigare svar är oförändrade. */
export const Markdown = memo(function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-3 leading-relaxed text-[var(--ink)]">
      {parseMarkdown(text).map((b, i) => {
        const key = `b${i}`;
        if (b.kind === "h") {
          return (
            <p key={key} className="font-semibold">
              {inline(b.text, key)}
            </p>
          );
        }
        if (b.kind === "ul" || b.kind === "ol") {
          const List = b.kind === "ul" ? "ul" : "ol";
          return (
            <List key={key} className={`space-y-1 pl-5 ${b.kind === "ul" ? "list-disc" : "list-decimal"}`}>
              {b.items.map((item, j) => (
                <li key={`${key}-${j}`}>{inline(item, `${key}-${j}`)}</li>
              ))}
            </List>
          );
        }
        return (
          <p key={key}>
            {b.lines.map((l, j) => (
              <Fragment key={`${key}-${j}`}>
                {j > 0 ? <br /> : null}
                {inline(l, `${key}-${j}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
});
