import Link from "next/link";

/** Ritade delar av fjället. Färgerna sätts per läge i fjall.css. */

export function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <rect x={-4} y={-12} width={8} height={14} fill="var(--trunk)" />
      <path d="M0 -84 L20 -50 H11 L28 -26 H17 L34 -6 H-34 L-17 -26 H-28 L-11 -50 H-20Z" fill="var(--tree-1)" />
      <path d="M0 -84 L20 -50 H11 L28 -26 H17 L34 -6 H4 Q10 -44 0 -84Z" fill="var(--tree-2)" />
      <path d="M0 -84 L9 -69 Q2 -64 -9 -69Z" fill="var(--snow)" />
    </g>
  );
}

export function Cloud({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M-70 14 Q-74 -10 -46 -10 Q-40 -34 -14 -30 Q4 -48 26 -28 Q54 -32 56 -6 Q76 -4 72 14Z"
      fill="var(--cloud)"
    />
  );
}

/** Leden upp till flaggan. Varje stopp ligger exakt på en punkt i den. */
const TRAIL =
  "M548 574 C640 568 786 574 786 524 S616 492 616 446 S772 420 772 372 S678 348 678 304 S764 262 765 200";

type Stop = {
  href: string;
  label: string;
  x: number;
  y: number;
  /** Skyltens bredd, så att texten får plats utan att mätas i webbläsaren. */
  width: number;
  /** Vilken sida av leden skylten står på i den breda och den smala bilden. */
  wide: 1 | -1;
  narrow: 1 | -1;
};

export const TRAIL_STOPS: readonly Stop[] = [
  { href: "/larare", label: "Sherpan", x: 786, y: 524, width: 86, wide: 1, narrow: -1 },
  { href: "/ova", label: "Öva delprov", x: 616, y: 446, width: 116, wide: -1, narrow: 1 },
  { href: "/#repetition", label: "Dagens repetition", x: 772, y: 372, width: 160, wide: 1, narrow: -1 },
  { href: "/prov", label: "Prov", x: 678, y: 304, width: 60, wide: -1, narrow: -1 },
  { href: "/resultat", label: "Poäng", x: 765, y: 200, width: 72, wide: 1, narrow: -1 },
];

function TrailStop({ stop, side }: { stop: Stop; side: 1 | -1 }) {
  const { x, y, width } = stop;
  const left = side > 0 ? x + 20 : x - 20 - width;
  return (
    <Link href={stop.href} className="fjall-stop">
      <rect className="hit" x={side > 0 ? x - 16 : left} y={y - 24} width={width + 36} height={48} />
      <rect className="label" x={left} y={y - 17} width={width} height={34} rx={12} />
      <circle cx={x} cy={y} r={11} />
      <text x={left + width / 2} y={y + 1}>
        {stop.label}
      </text>
    </Link>
  );
}

const STARS = Array.from({ length: 46 }, (_, i) => ({
  cx: (i * 257) % 1200,
  cy: (i * 131) % 300,
  r: 1 + (i % 3) * 0.7,
}));

type Star = (typeof STARS)[number];

/** Nattens stjärnor, på de platser som `visible` godkänner. */
export function Stars({ visible }: { visible: (star: Star) => boolean }) {
  return (
    <g className="fjall-night" fill="#fff">
      {STARS.filter(visible).map((star) => (
        <circle key={`${star.cx}-${star.cy}`} {...star} />
      ))}
    </g>
  );
}

/** Stjärnor bakom rubriken och texten skulle se ut som skräp i texten. */
const behindText = ({ cx, cy }: Star, narrow: boolean) => (narrow ? cy < 150 : cx < 640 && cy > 40);

/** Sol på dagen, måne på natten. */
export function SkyOrb({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="fjall-day" fill="#ffe08a">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M-8 -70 L0 -98 L8 -70Z" transform={`rotate(${i * 30})`} />
        ))}
      </g>
      <circle r={52} fill="var(--orb)" />
      <g className="fjall-night" fill="#ded3a6">
        <circle cx={-16} cy={-12} r={9} />
        <circle cx={16} cy={14} r={12} />
        <circle cx={14} cy={-20} r={5} />
      </g>
    </g>
  );
}

/**
 * `id` skiljer tonernas namn åt: den breda och den smala bilden finns i sidan
 * samtidigt, och en dold bilds toner går inte att använda i den synliga.
 */
function Mountains({ id, narrow = false }: { id: string; narrow?: boolean }) {
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-aurora`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6fffc1" stopOpacity={0} />
          <stop offset="0.55" stopColor="#6fffc1" stopOpacity={0.5} />
          <stop offset="1" stopColor="#8f7bff" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={`${id}-peak`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--peak-1)" }} />
          <stop offset="1" style={{ stopColor: "var(--peak-2)" }} />
        </linearGradient>
      </defs>
      <Stars visible={(star) => !behindText(star, narrow)} />
      <g className="fjall-night">
        <path
          d="M-160 270 Q140 40 420 150 T820 70 T1360 170 V310 Q960 200 800 210 T420 270 T-160 380Z"
          fill={`url(#${id}-aurora)`}
        />
      </g>
      {narrow ? <SkyOrb x={785} y={184} scale={0.5} /> : <SkyOrb x={698} y={104} scale={1} />}
      <Cloud x={150} y={330} />
      <Cloud x={560} y={232} scale={0.8} />
      <Cloud x={1040} y={120} scale={1.1} />

      <path d="M-240 470 Q60 330 150 372 Q240 250 340 330 Q430 270 520 372 L620 460 V640 H-240Z" fill="var(--far-hill)" />
      <path
        d="M150 372 Q240 250 340 330 Q318 336 300 324 Q280 346 256 326 Q226 352 204 340 Q176 362 150 372Z"
        fill="var(--snow)"
        opacity={0.8}
      />

      <path
        d="M470 640 L600 420 Q640 372 668 330 L742 210 Q766 172 790 208 L842 292 Q864 280 886 314 L980 450 L1090 560 V640Z"
        fill={`url(#${id}-peak)`}
      />
      <path
        d="M790 208 L842 292 Q864 280 886 314 L980 450 L1090 560 V640 H860 Q900 560 842 470 Q800 400 812 320 Q800 262 772 190 Q782 194 790 208Z"
        fill="var(--peak-shade)"
        opacity={0.7}
      />
      <path
        d="M742 210 Q766 172 790 208 L842 292 Q824 306 812 290 L796 318 Q780 282 764 304 L744 334 Q728 300 708 318 Q694 330 676 318Z"
        fill="var(--snow)"
      />
      <path d="M790 208 L842 292 Q824 306 812 290 L800 312 Q796 250 772 190 Q782 194 790 208Z" fill="var(--snow-shade)" />
      <path d="M766 184 V146" stroke="var(--pole)" strokeWidth={4} strokeLinecap="round" />
      <path d="M768 147 q16 -8 32 1 q-6 10 1 20 q-16 -7 -33 1Z" fill="var(--flag)" />

      <path d="M-240 560 Q160 440 400 500 T820 500 Q1020 440 1440 480 V640 H-240Z" fill="var(--hill-1)" />
      <Tree x={70} y={540} scale={1.25} />
      <Tree x={150} y={556} scale={0.9} />
      <Tree x={462} y={528} scale={0.8} />
      <Tree x={1140} y={520} scale={1.3} />
      <Tree x={1068} y={540} scale={0.8} />
      <path d="M-240 600 Q220 500 560 560 T1440 520 V700 H-240Z" fill="var(--hill-2)" />

      <g fill="none" strokeLinecap="round">
        <path d={TRAIL} stroke="var(--trail-bed)" strokeWidth={15} />
        <path d={TRAIL} stroke="var(--gold)" strokeWidth={7} strokeDasharray="0.1 14" />
      </g>
    </g>
  );
}

/**
 * Fjället på Översikten, med leden och länkar till appens delar. Den breda
 * bilden täcker hela ytan; den smala visar hela toppen och så mycket landskap
 * runt om som får plats. fjall.css visar en av dem.
 */
export function HeroLandscape() {
  return (
    <>
      <svg viewBox="0 0 1200 620" preserveAspectRatio="xMidYMax slice" className="fjall-land-wide" role="group" aria-label="Leden till toppen">
        <Mountains id="fjall-wide" />
        {TRAIL_STOPS.map((stop) => (
          <TrailStop key={stop.href} stop={stop} side={stop.wide} />
        ))}
      </svg>
      <svg viewBox="484 130 400 500" preserveAspectRatio="xMidYMax meet" className="fjall-land-narrow" role="group" aria-label="Leden till toppen">
        <Mountains id="fjall-narrow" narrow />
        {TRAIL_STOPS.map((stop) => (
          <TrailStop key={stop.href} stop={stop} side={stop.narrow} />
        ))}
      </svg>
    </>
  );
}

export type SceneSky = "sky" | "mint" | "sun" | "lilac" | "peach";

/** Den lilla fjällbilden bakom ett föremål i ledens kort. */
export function Scene({ sky }: { sky: SceneSky }) {
  return (
    <svg viewBox="0 0 460 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full" aria-hidden="true">
      <rect width={460} height={300} fill={`var(--scene-${sky})`} />
      <circle cx={396} cy={72} r={20} fill="var(--orb)" />
      <Cloud x={92} y={78} scale={0.5} />
      <Cloud x={285} y={48} scale={0.36} />
      <path
        d="M0 222 Q55 126 110 180 Q166 78 239 174 Q313 102 368 168 Q423 132 460 186 V300 H0Z"
        fill="var(--scene-rock)"
        opacity={0.5}
      />
      <path d="M0 258 Q115 204 230 246 T460 228 V300 H0Z" fill="var(--scene-ground)" />
      <Tree x={46} y={279} scale={0.7} />
      <Tree x={87} y={294} scale={0.48} />
      <Tree x={414} y={282} scale={0.78} />
      <Tree x={373} y={297} scale={0.46} />
    </svg>
  );
}

/** Ledens topp med flaggan, i en bild som är 620 bred och 200 hög. */
export function SummitPeak() {
  return (
    <>
      <path
        d="M0 200 Q90 150 150 158 L232 74 Q250 52 270 60 L298 30 Q310 16 322 30 L356 70 Q374 62 392 86 L468 160 Q540 150 620 200Z"
        fill="var(--peak-1)"
      />
      <path
        d="M310 22 Q318 24 322 30 L356 70 Q374 62 392 86 L468 160 Q540 150 620 200 H360 Q392 150 346 104 Q318 70 310 22Z"
        fill="var(--peak-2)"
      />
      <path
        d="M270 60 L298 30 Q310 16 322 30 L356 70 Q342 84 330 74 L316 96 Q304 72 290 88 L268 100 Q262 78 250 74 Q258 58 270 60Z"
        fill="var(--snow)"
      />
      <path d="M310 24 V-54" stroke="var(--pole)" strokeWidth={5} strokeLinecap="round" />
      <path d="M313 -53 q18 -9 36 1 q-6 11 1 22 q-18 -8 -37 1Z" fill="var(--flag)" />
    </>
  );
}

/** Kullarna ovanför sidfoten. */
export function Valley() {
  return (
    <svg viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax slice" className="block h-[150px] w-full" aria-hidden="true">
      <path d="M0 110 Q180 40 380 92 T760 76 T1200 96 V150 H0Z" fill="var(--hill-1)" />
      <Tree x={930} y={118} scale={0.5} />
      <Tree x={330} y={112} scale={0.55} />
      <path d="M0 132 Q300 84 620 122 T1200 116 V151 H0Z" fill="var(--valley)" />
      <Tree x={120} y={132} scale={0.9} />
      <Tree x={178} y={136} scale={0.6} />
      <Tree x={1010} y={130} />
      <Tree x={1072} y={134} scale={0.66} />
    </svg>
  );
}
