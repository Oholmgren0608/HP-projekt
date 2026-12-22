/**
 * Klättraren i det nya utseendet: en vuxen bergsklättrare i platta ytor, med
 * ljuset från vänster som i landskapet. Den är appens följeslagare och reagerar
 * på svar. Färgerna sätts per läge i fjall.css (--climber-*).
 */

/** ready = väntar, cheer = rätt svar, reflect = fel svar. */
export type ClimberPose = "ready" | "cheer" | "reflect";

const c = (name: string) => `var(--climber-${name})`;

const HEAD_TILT: Record<ClimberPose, number> = { ready: 0, cheer: 7, reflect: -15 };
const MOUTH: Record<ClimberPose, string> = {
  ready: "M87 70 Q91 72.5 96 70",
  cheer: "M86 69 Q91 74.5 97 69.5",
  reflect: "M87 71.5 Q91 70 95.5 71.5",
};
const FAR_ARM: Record<ClimberPose, { path: string; hand: [number, number] }> = {
  ready: { path: "M122 104 L139 134 L124 154", hand: [121, 154] },
  cheer: { path: "M122 104 L144 134 L128 164", hand: [126, 167] },
  reflect: { path: "M122 104 L143 132 L134 166", hand: [133, 172] },
};
const NEAR_ARM: Record<ClimberPose, { path: string; hand: [number, number] }> = {
  ready: { path: "M80 104 L60 136 L50 170", hand: [49, 178] },
  cheer: { path: "M80 106 L54 84 L46 48", hand: [45, 42] },
  reflect: { path: "M80 104 L62 138 L50 172", hand: [49, 179] },
};
/** Isyxan: var handen håller den, lutning och skaftlängd. */
const AXE: Record<ClimberPose, { x: number; y: number; angle: number; length: number }> = {
  ready: { x: 48, y: 186, angle: 3, length: 112 },
  cheer: { x: 40, y: 24, angle: -14, length: 88 },
  reflect: { x: 48, y: 186, angle: 3, length: 112 },
};

function Limb({ d, width, fill }: { d: string; width: number; fill: string }) {
  return (
    <path d={d} fill="none" stroke={fill} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  );
}

function Hand({ at }: { at: [number, number] }) {
  return <circle cx={at[0]} cy={at[1]} r={8.5} fill={c("trousers-shade")} />;
}

function Axe({ pose }: { pose: ClimberPose }) {
  const { x, y, angle, length } = AXE[pose];
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} strokeLinecap="round">
      <path d={`M0 -14 V${length}`} stroke="#c99a5e" strokeWidth={5} />
      <path d={`M0 ${length - 2} v12`} stroke={c("steel-shade")} strokeWidth={3} />
      <path d="M-31 -5 Q-16 -21 3 -20 L23 -19 L23 -11 L4 -11 Q-14 -13 -31 -5Z" fill={c("steel")} />
      <path d="M3 -20 L23 -19 L23 -11 L4 -11Z" fill={c("steel-shade")} />
    </g>
  );
}

function Pack() {
  return (
    <>
      <path d="M118 92 h20 q15 2 16 18 v48 q0 14 -14 14 h-24Z" fill={c("pack")} />
      <path d="M138 92 q15 2 16 18 v48 q0 14 -14 14 h-6Z" fill={c("pack-shade")} />
      <rect x={119} y={82} width={34} height={14} rx={7} fill="#ffc94d" />
    </>
  );
}

function Legs() {
  return (
    <>
      <path d="M88 310 L94 288 L108 282 L140 283 L156 296 L164 310Z" fill={c("stone")} />
      <path d="M140 283 L156 296 L164 310 H136 L130 294Z" fill={c("stone-shade")} />
      <path d="M94 288 L108 282 L140 283 L132 289 L116 287 L104 292Z" fill="var(--snow)" />
      <Limb d="M112 184 L128 226 L121 268" width={25} fill={c("trousers-shade")} />
      <path d="M108 262 h27 v14 q0 4 -4 4 h-34 q-4 0 -3 -5 q2 -6 14 -8Z" fill={c("boot")} />
      <path d="M94 278 h41 v5 h-41Z" fill={c("steel-shade")} />
      <Limb d="M88 184 L82 240 L80 290" width={26} fill={c("trousers")} />
      <Limb d="M95 184 L89 240 L87 290" width={11} fill={c("trousers-shade")} />
      <path d="M66 284 h28 v17 q0 4 -4 4 h-36 q-4 0 -3 -5 q2 -7 15 -9Z" fill={c("boot")} />
      <path d="M51 303 h43 v5 h-43Z" fill={c("steel-shade")} />
    </>
  );
}

function Torso() {
  return (
    <>
      <path
        d="M70 104 Q74 90 94 88 H110 Q128 90 132 106 L128 150 L129 188 Q100 197 72 188 L73 150Z"
        fill={c("jacket")}
      />
      <path d="M112 88 Q128 90 132 106 L128 150 L129 188 Q118 192 106 193 Q118 140 112 88Z" fill={c("jacket-shade")} />
      <path d="M98 96 L97 192" stroke={c("jacket-shade")} strokeWidth={2.4} />
      <path d="M72 168 Q100 177 129 168 V176 Q100 185 72 176Z" fill={c("pack-shade")} />
      <rect x={92} y={169} width={13} height={11} rx={2.5} fill={c("steel")} />
      <g fill="none" stroke={c("pack-shade")} strokeLinecap="round">
        <path d="M80 92 Q75 118 79 140 M119 92 Q124 118 121 140" strokeWidth={7} />
        <path d="M78 122 H121" strokeWidth={3.5} />
      </g>
      <path d="M80 180 q-13 5 -7 19 q8 8 12 -4" fill="none" stroke={c("steel")} strokeWidth={3.2} />
    </>
  );
}

function Head({ pose }: { pose: ClimberPose }) {
  return (
    <g transform={`rotate(${HEAD_TILT[pose]} 100 84)`}>
      <path d="M92 68 h18 v20 q-9 8 -18 0Z" fill={c("skin-shade")} />
      <path d="M84 84 Q100 74 118 84 L117 95 Q100 103 84 94Z" fill={c("pack-shade")} />
      <path d="M79 44 Q78 66 86 74 Q93 81 101 78 Q117 73 119 46Z" fill={c("skin")} />
      <path d="M106 45 H119 Q117 73 101 78 Q110 66 106 45Z" fill={c("skin-shade")} />
      <path d="M80 54 L75.5 62 L81 64Z" fill={c("skin")} />
      <path d={MOUTH[pose]} stroke="#7a3d2c" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <path d="M112 46 Q115 62 104 77" stroke={c("trousers")} strokeWidth={2.6} fill="none" />
      {/* Glasögonen */}
      <path
        d="M75 50 Q90 47 104 50 L118 47 V52 L104 56 Q103 63 96 62.5 Q91 62 90 57 Q88 61.5 82 61 Q76 60 75 50Z"
        fill="#1c2438"
      />
      <path d="M79 52 l5 -.5 -4 6Z M94 51.5 l6 .5 -6 6.5Z" fill="#7fb2ff" />
      {/* Hjälmen */}
      <path d="M72 47 Q71 21 99 20 Q126 21 126 48 Q112 43 98 43.5 Q84 44 72 47Z" fill={c("helmet")} />
      <path d="M102 20 Q126 22 126 48 Q118 45 109 44 Q113 30 102 20Z" fill={c("helmet-shade")} />
      <path
        d="M86 31 q4 -5 10 -5.5 M84 37 q5 -5 13 -5.5"
        stroke={c("helmet-shade")}
        strokeWidth={2.6}
        fill="none"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Hela figuren. Dekorativ: det den visar sägs alltid också i text. */
export function Climber({ pose = "ready", className }: { pose?: ClimberPose; className?: string }) {
  return (
    <svg viewBox="14 -14 152 326" className={className} data-pose={pose} aria-hidden="true" overflow="visible">
      <Legs />
      <Pack />
      <Limb d={FAR_ARM[pose].path} width={17} fill={c("jacket-shade")} />
      <Hand at={FAR_ARM[pose].hand} />
      <Torso />
      <Head pose={pose} />
      <Axe pose={pose} />
      <Limb d={NEAR_ARM[pose].path} width={18} fill={c("jacket")} />
      <Hand at={NEAR_ARM[pose].hand} />
    </svg>
  );
}

/** Bara huvud och axlar, till markören på leden. */
export function ClimberPortrait({ className }: { className?: string }) {
  return (
    <svg viewBox="58 10 84 84" className={className} aria-hidden="true">
      <Pack />
      <Torso />
      <Head pose="ready" />
    </svg>
  );
}
