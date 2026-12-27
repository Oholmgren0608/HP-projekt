import type { ReactNode } from "react";
import { Cloud, SkyOrb, Stars, Tree } from "@/components/fjall/landscape";
import { cn } from "@/lib/utils";

/**
 * Himlen och berget bakom startsidornas rubrik. Den tonar ut i sidans färg och
 * ligger bakom korten, så den tar ingen egen höjd.
 */
function PageSky({ center }: { center: boolean }) {
  return (
    <div className="fjall-sky" aria-hidden="true">
      <svg viewBox="0 0 1200 320" preserveAspectRatio="xMaxYMin slice">
        <defs>
          <linearGradient id="fjall-sky-peak" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "var(--peak-1)" }} />
            <stop offset="1" style={{ stopColor: "var(--peak-2)" }} />
          </linearGradient>
        </defs>
        <Stars visible={({ cx, cy }) => cy < 150 && (cx > 800 || cy < 28)} />
        {/* En centrerad rubrik tar plats i mitten, så där står solen till vänster. */}
        <g className="fjall-sky-orb">
          <SkyOrb x={center ? 270 : 894} y={center ? 76 : 62} scale={0.42} />
        </g>
        <Cloud x={center ? 350 : 770} y={center ? 130 : 96} scale={0.5} />
        <Cloud x={1150} y={62} scale={0.62} />
        <path d="M560 236 Q700 176 790 196 Q850 140 910 176 Q960 160 1010 236Z" fill="var(--far-hill)" />
        <path d="M880 250 L960 136 Q980 112 996 92 L1030 48 Q1044 30 1058 48 L1094 96 Q1108 90 1122 110 L1200 214 V250Z" fill="url(#fjall-sky-peak)" />
        <path
          d="M1058 48 L1094 96 Q1108 90 1122 110 L1200 214 V250 H1092 Q1116 196 1084 156 Q1056 118 1044 38 Q1052 40 1058 48Z"
          fill="var(--peak-shade)"
          opacity={0.7}
        />
        <path
          d="M996 92 L1030 48 Q1044 30 1058 48 L1094 96 Q1082 106 1074 96 L1062 114 Q1050 90 1040 104 L1026 122 Q1016 100 1002 112 Q994 118 982 110Z"
          fill="var(--snow)"
        />
        <path d="M1044 36 V8" stroke="var(--pole)" strokeWidth={3} strokeLinecap="round" />
        <path d="M1046 8 q11 -5 22 1 q-4 7 1 14 q-11 -5 -23 0Z" fill="var(--flag)" />
        <path d="M0 262 Q300 196 620 236 T1200 196 V320 H0Z" fill="var(--hill-1)" />
        <Tree x={846} y={232} scale={0.62} />
        <Tree x={884} y={238} scale={0.42} />
        <Tree x={1168} y={218} scale={0.6} />
        <path d="M0 300 Q320 232 660 268 T1200 246 V320 H0Z" fill="var(--hill-2)" />
      </svg>
    </div>
  );
}

/** Startsidornas rubrik på himlen. Pågående pass, chatten och långa texter har den inte. */
export function PageTop({ title, center = false, children }: { title: string; center?: boolean; children?: ReactNode }) {
  return (
    <header className={cn("relative", center ? "text-center" : "md:min-h-36")}>
      <PageSky center={center} />
      <h1 className="text-3xl font-semibold text-[var(--hero-ink)] sm:text-4xl">{title}</h1>
      {children ? (
        <p className={cn("mt-3 font-semibold text-[var(--hero-soft)]", center ? "mx-auto max-w-xl" : "max-w-[34rem]")}>{children}</p>
      ) : null}
    </header>
  );
}
