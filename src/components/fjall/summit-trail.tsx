"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { BarChart3, BookOpen, FileText, RotateCcw, Sparkles, type LucideIcon } from "lucide-react";
import { Goat, GoatPortrait } from "@/components/fjall/goat";
import { Scene, SummitPeak, type SceneSky } from "@/components/fjall/landscape";
import {
  follow,
  markerGoal,
  pointAt,
  progressAt,
  trailPath,
  trailPoints,
  type Point,
  type Stop,
} from "@/components/fjall/trail-geometry";

/** Ett föremål framför fjället i ledens kort. */
function Item({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="40 78 120 120" className="absolute bottom-[9%] left-1/2 h-[62%] w-auto -translate-x-1/2" aria-hidden="true">
      {children}
    </svg>
  );
}

const BOOK = (
  <Item>
    <path d="M100 140 q-22 -13 -48 -7 v47 q26 -6 48 7Z" fill="#fff6dc" />
    <path d="M100 140 q22 -13 48 -7 v47 q-26 -6 -48 7Z" fill="#f1e2b8" />
    <path
      d="M61 145 q14 -2 29 4 M61 156 q14 -2 29 4 M61 167 q14 -2 29 4 M139 145 q-14 -2 -29 4 M139 156 q-14 -2 -29 4"
      stroke="#b9a77c"
      strokeWidth={2.6}
      fill="none"
      strokeLinecap="round"
    />
  </Item>
);

const MAP = (
  <Item>
    <path d="M54 134 l30 -9 32 9 30 -9 v50 l-30 9 -32 -9 -30 9Z" fill="#fff6dc" />
    <path d="M84 125 l32 9 v50 l-32 -9Z" fill="#f1e2b8" />
    <path
      d="M62 164 q14 -22 28 -8 t26 -6 18 -12"
      fill="none"
      stroke="#e8694a"
      strokeWidth={3}
      strokeDasharray="1 7"
      strokeLinecap="round"
    />
    <path d="M66 146 l8 -11 8 11Z M118 168 l9 -13 9 13Z" fill="#7bbf95" />
    <path d="M130 134 l8 8 m0 -8 l-8 8" stroke="#e8694a" strokeWidth={3.4} strokeLinecap="round" />
  </Item>
);

const MAGNIFIER = (
  <Item>
    <g transform="translate(-28 -8)">
      <path d="M139 163 l22 26" stroke="#8a5a34" strokeWidth={10} strokeLinecap="round" />
      <circle cx={126} cy={146} r={24} fill="#d9f0ff" opacity={0.85} />
      <circle cx={126} cy={146} r={24} fill="none" stroke="#f2b632" strokeWidth={7} />
      <path d="M113 138 q5 -9 14 -9" stroke="#fff" strokeWidth={4.5} fill="none" strokeLinecap="round" />
    </g>
  </Item>
);

const STOPWATCH = (
  <Item>
    <path d="M93 92 h14 v12 h-14Z" fill="#a87a42" />
    <rect x={86} y={84} width={28} height={11} rx={5} fill="#ffc94d" />
    <circle cx={100} cy={146} r={44} fill="#3f7de8" />
    <path d="M100 102 a44 44 0 0 1 0 88Z" fill="#2a5cb8" />
    <circle cx={100} cy={146} r={33} fill="#fffaf0" />
    <path d="M100 146 V113 A33 33 0 0 1 131 157Z" fill="#ffd97a" />
    <path d="M100 146 V122 M100 146 L115 152" stroke="#22283a" strokeWidth={5} strokeLinecap="round" />
  </Item>
);

type Step = {
  href: string;
  sky: SceneSky;
  picture: ReactNode;
  title: string;
  text: string;
  action: string;
  icon: LucideIcon;
};

const STEPS: readonly Step[] = [
  {
    href: "/larare",
    sky: "lilac",
    picture: BOOK,
    title: "Sherpan",
    text: "Din AI-lärare tar reda på vad du redan kan och går igenom ett moment i taget.",
    action: "Starta en lektion",
    icon: Sparkles,
  },
  {
    href: "/ova",
    sky: "mint",
    picture: MAP,
    title: "Öva delprov",
    text: "Välj delprov och öva i egen takt, med en förklaring till varje fråga.",
    action: "Börja öva",
    icon: BookOpen,
  },
  {
    href: "/#repetition",
    sky: "sun",
    picture: MAGNIFIER,
    title: "Dagens repetition",
    text: "Frågor du har missat kommer tillbaka tills de sitter.",
    action: "Repetera",
    icon: RotateCcw,
  },
  {
    href: "/prov",
    sky: "sky",
    picture: STOPWATCH,
    title: "Prov",
    text: "Gör ett helt provpass på 55 minuter eller ett snabbprov på 20.",
    action: "Gör ett prov",
    icon: FileText,
  },
  {
    href: "/resultat",
    sky: "peach",
    picture: <Goat pose="cheer" className="absolute bottom-[3%] left-1/2 h-[84%] w-auto -translate-x-1/2" />,
    title: "Poäng",
    text: "Fyll i dina resultat och se vilka delprov du ska lägga tiden på.",
    action: "Se dina poäng",
    icon: BarChart3,
  },
];

/** Samma brytpunkt som @container fjall-trail i fjall.css. */
const WIDE = 700;
const SAMPLES = 400;

/**
 * "Vägen till toppen": appens delar längs en led. Geten följer med när
 * man skrollar, och varje nod tänds när den är passerad. Utan JavaScript, eller
 * innan leden har mätts, visas bara korten.
 */
export function SummitTrail() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const paths = [...root.querySelectorAll<SVGPathElement>("[data-trail]")];
    const walked = root.querySelector<SVGPathElement>("[data-walked]");
    const glow = root.querySelector<SVGPathElement>("[data-glow]");
    const intro = root.querySelector<HTMLElement>("[data-intro]");
    const summit = root.querySelector<HTMLElement>("[data-summit]");
    const summitArt = summit?.querySelector("svg");
    const marker = root.querySelector<HTMLElement>("[data-marker]");
    const cards = [...root.querySelectorAll<HTMLElement>("[data-step]")];
    const nodes = [...root.querySelectorAll<HTMLElement>("[data-node]")];
    if (!walked || !glow || !intro || !summit || !summitArt || !marker) return;

    let samples: Point[] = [];
    let nodeHeights: number[] = [];
    let stops: Stop[] = [];
    let length = 0;
    let frame = 0;
    let progress = 0;
    let lastTime = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const goal = () => {
      const left = document.documentElement.scrollHeight - 60 - window.innerHeight - window.scrollY;
      const y = window.innerHeight * 0.6 - root.getBoundingClientRect().top;
      return markerGoal(stops, y, y + left);
    };
    const draw = () => {
      const [x, y] = pointAt(samples, progress);
      marker.style.transform = `translate(${x}px, ${y}px)`;
      for (const path of [walked, glow]) path.style.strokeDashoffset = String(length * (1 - progress));
      nodes.forEach((node, i) => {
        node.dataset.reached = String(y >= nodeHeights[i] - 4);
      });
    };
    const step = (time: number) => {
      frame = 0;
      if (samples.length === 0) return;
      const next = goal();
      // Efter en paus är förra bildrutan gammal, och då ska markören ändå börja mjukt.
      progress = reducedMotion.matches ? next : follow(progress, next, Math.min(time - lastTime, 34));
      lastTime = time;
      draw();
      if (progress !== next) schedule();
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(step);
    };

    const measure = () => {
      const rect = root.getBoundingClientRect();
      if (rect.width === 0) return;
      const top = (el: Element) => el.getBoundingClientRect().top - rect.top;
      const { points, nodes: nodeIndex } = trailPoints({
        width: rect.width,
        start: top(intro) + intro.offsetHeight + 28,
        end: top(summitArt) + summitArt.getBoundingClientRect().height * 0.14,
        steps: cards.map((card) => ({ top: top(card), height: card.offsetHeight })),
        narrow: rect.width < WIDE,
      });
      const d = trailPath(points);
      paths.forEach((path) => path.setAttribute("d", d));
      length = walked.getTotalLength();
      for (const path of [walked, glow]) path.style.strokeDasharray = `${length}`;
      samples = Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const point = walked.getPointAtLength((length * i) / SAMPLES);
        return [point.x, point.y] as const;
      });
      nodeHeights = nodeIndex.map((i) => points[i][1]);
      stops = [points[0][1], ...nodeHeights, points[points.length - 1][1]].map((y) => [y, progressAt(samples, y)]);
      nodes.forEach((node, i) => {
        const [x, y] = points[nodeIndex[i]];
        node.style.transform = `translate(${x}px, ${y}px)`;
      });
      root.dataset.measured = "true";
      progress = goal();
      draw();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={rootRef} className="fjall-trail group/trail" aria-labelledby="fjall-trail-title">
      <svg aria-hidden="true">
        <path data-trail stroke="var(--line)" strokeWidth={20} />
        <path data-trail stroke="var(--trail-dots)" strokeWidth={5} strokeDasharray="0.1 16" />
      </svg>
      {/* Guldet växer i varje bildruta. I ett eget lager ritas inte resten av leden om, vilket märks i Safari. */}
      <svg aria-hidden="true" className="will-change-transform">
        <path data-trail data-glow stroke="var(--gold-glow)" strokeWidth={20} />
        <path data-trail data-walked stroke="var(--gold)" strokeWidth={9} />
      </svg>

      <div data-intro className="relative text-center">
        <h2 id="fjall-trail-title" className="text-3xl sm:text-4xl">
          Vägen till toppen
        </h2>
        <p className="mt-2 text-[17px] font-medium text-[var(--ink-soft)]">Fem steg från första lektionen till ditt mål.</p>
      </div>

      {STEPS.map((step) => (
        <article key={step.href} data-step className="fjall-step">
          {/* Bilden leder till samma sida som knappen, så den hoppas över med tangentbord. */}
          <Link href={step.href} className="scene" tabIndex={-1} aria-hidden="true">
            <Scene sky={step.sky} />
            {step.picture}
          </Link>
          <div className="relative">
            <h3 className="text-2xl sm:text-3xl">{step.title}</h3>
            <p className="mb-4 mt-2 max-w-[40ch] text-[17px] font-medium text-[var(--ink-soft)]">{step.text}</p>
            <Link href={step.href} className="fjall-btn">
              {step.action}
            </Link>
          </div>
        </article>
      ))}

      <div data-summit className="fjall-summit" aria-hidden="true">
        <svg viewBox="0 0 620 200">
          <SummitPeak />
        </svg>
      </div>

      <div aria-hidden="true" className="opacity-0 group-data-[measured=true]/trail:opacity-100">
        {STEPS.map(({ href, icon: Icon }) => (
          <span key={href} data-node className="fjall-node">
            <Icon className="size-[21px]" strokeWidth={2} />
          </span>
        ))}
        <span data-marker className="fjall-marker">
          <GoatPortrait className="size-full" />
        </span>
      </div>
    </section>
  );
}
