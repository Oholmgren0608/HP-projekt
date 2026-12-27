import { Fragment, memo, type ReactNode } from "react";
import { parseMath, type MathNode } from "@/lib/math-text";

function draw(nodes: MathNode[]): ReactNode {
  return nodes.map((node, i) => {
    if (node.t === "text") return <Fragment key={i}>{node.src}</Fragment>;
    if (node.t === "sup") return <sup key={i}>{draw(node.body)}</sup>;
    if (node.t === "sqrt") {
      return (
        <span key={i} className="matte-rot">
          <svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0.5 12 L2.6 10.6 L5.4 19 L9.6 0.6" vectorEffect="non-scaling-stroke" />
          </svg>
          <span>{draw(node.body)}</span>
        </span>
      );
    }
    return (
      <span key={i} className="matte-brak">
        <span>{draw(node.num)}</span>
        <span>{draw(node.den)}</span>
      </span>
    );
  });
}

/**
 * Text med uppställda bråk, rötter och potenser. Skärmläsare får den ursprungliga
 * texten, t.ex. "(15 + x)/2". Text utan matematik skrivs ut som den är.
 */
export const MathText = memo(function MathText({ children }: { children: string }) {
  const nodes = parseMath(children);
  return nodes.map((node, i) =>
    node.t === "text" ? (
      <Fragment key={i}>{node.src}</Fragment>
    ) : (
      <span key={i} role="math" aria-label={node.src}>
        {draw([node])}
      </span>
    ),
  );
});
