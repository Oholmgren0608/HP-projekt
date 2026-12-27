import type { ReactNode } from "react";
import { Goat } from "@/components/fjall/goat";
import { Cloud, SkyOrb, Stars, SummitPeak, Tree } from "@/components/fjall/landscape";

/** Från hälften rätt jublar geten. Under det står den lugnt kvar: ett svagt pass är också ett steg uppåt. */
const CHEER_FROM = 0.5;

/** Passets resultat framme vid toppen, med geten bredvid flaggan. */
export function ResultScene({
  label,
  correct,
  total,
  children,
}: {
  label: string;
  correct: number;
  total: number;
  children?: ReactNode;
}) {
  const share = total ? correct / total : 0;
  return (
    <div className="fjall-result">
      <svg viewBox="0 0 900 240" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <Stars visible={({ cx, cy }) => cx > 470 && cx < 900 && cy < 130} />
        <SkyOrb x={520} y={58} scale={0.42} />
        <Cloud x={620} y={92} scale={0.5} />
        <Cloud x={850} y={54} scale={0.55} />
        <g transform="translate(420 70) scale(.86)">
          <SummitPeak />
        </g>
        <path d="M0 214 Q240 160 470 198 T900 190 V240 H0Z" fill="var(--hill-1)" />
        <Tree x={474} y={212} scale={0.6} />
        <Tree x={510} y={218} scale={0.42} />
        <path d="M0 232 Q300 200 560 218 T900 212 V240 H0Z" fill="var(--hill-2)" />
      </svg>
      <Goat pose={share >= CHEER_FROM ? "cheer" : "ready"} className="fjall-result-goat" />
      <div className="fjall-result-text">
        <h2 className="text-base font-semibold text-[var(--hero-soft)]">{label}</h2>
        <p className="font-[family-name:var(--font-display)] text-5xl font-semibold tabular-nums text-[var(--hero-ink)]">
          {correct}/{total}
          <span className="ml-2 text-2xl text-[var(--hero-soft)]">{Math.round(share * 100)} %</span>
        </p>
        {children ? <p className="mt-1 font-semibold text-[var(--hero-soft)]">{children}</p> : null}
      </div>
    </div>
  );
}
