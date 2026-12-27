/**
 * Fjällgeten i det nya utseendet: en tecknad get i profil med stort huvud, stort
 * öga, korta ben och mörk kontur. Hornen och skägget visar att den är vuxen. Platta ytor med ljuset från vänster som i landskapet. Den är appens följeslagare och
 * reagerar på svar. Färgerna sätts per läge i fjall.css (--goat-*).
 */

import type { ReactNode } from "react";

/** ready = väntar, cheer = rätt svar, reflect = fel svar. */
export type GoatPose = "ready" | "cheer" | "reflect";

const c = (name: string) => `var(--goat-${name})`;

/** Halsen vrids kring bogen och huvudet kring nacken, i grader. Positivt lyfter. */
const NECK: Record<GoatPose, number> = { ready: 0, cheer: 9, reflect: -24 };
const HEAD: Record<GoatPose, number> = { ready: 0, cheer: 7, reflect: -10 };
const EAR: Record<GoatPose, number> = { ready: 0, cheer: -14, reflect: 26 };
const MOUTH: Record<GoatPose, string> = {
  ready: "M39 87 Q50 93 63 84",
  cheer: "M39 86 Q52 97 66 81",
  reflect: "M39 89 Q49 88 59 90",
};
const BROW: Record<GoatPose, string> = {
  ready: "M67 46 Q77 40 88 45",
  cheer: "M67 43 Q78 35 89 42",
  reflect: "M66 43 Q77 43 89 51",
};

function Rock() {
  return (
    <>
      <path d="M62 290 L74 262 L98 253 L160 256 L226 252 L244 266 L256 290Z" fill={c("stone")} />
      <path d="M226 252 L244 266 L256 290 H196 L186 268Z" fill={c("stone-shade")} />
      <path d="M74 262 L98 253 L160 256 L226 252 L234 258 L190 263 L150 261 L112 266Z" fill="var(--snow)" />
    </>
  );
}

/** Klöven är delad och sitter snett framåt, med tån åt vänster. */
function Hoof({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-7 0 H7 L8 12 H-12Z" fill={c("hoof")} />
      <path d="M-1 3 L-4 12" stroke={c("stone")} strokeWidth={1.4} />
    </g>
  );
}

function FarLegs() {
  return (
    <g fill={c("far")}>
      <path d="M116 168 L142 168 L137 206 Q138 212 135 218 L134 246 H122 L123 218 Q119 211 121 204Z" />
      <Hoof x={128} y={245} />
      <path d="M176 160 L212 164 Q206 188 197 200 Q199 208 196 216 L191 244 H179 L184 212 Q176 190 176 160Z" />
      <Hoof x={185} y={243} />
    </g>
  );
}

function NearFrontLeg({ raised }: { raised: boolean }) {
  if (raised) {
    return (
      <>
        <path d="M98 150 L130 158 Q124 184 104 198 Q96 203 90 200 L83 222 L73 219 L79 194 Q80 186 88 182Z" fill={c("coat")} />
        <path d="M90 200 L83 222 L73 219 L79 194 Q84 200 90 200Z" fill={c("sock")} />
        <g transform="translate(77 219) rotate(20)">
          <Hoof x={0} y={0} />
        </g>
      </>
    );
  }
  return (
    <>
      <path d="M94 150 L128 158 Q122 184 116 202 Q118 211 114 219 L112 248 H99 L101 219 Q97 211 100 202 Q94 178 94 150Z" fill={c("coat")} />
      <path d="M118 156 L128 158 Q122 184 116 202 Q118 211 114 219 L112 248 H107 L109 218 Q111 184 118 156Z" fill={c("coat-shade")} />
      <path d="M101 216 H115 L112 248 H99Z" fill={c("sock")} />
      <Hoof x={106} y={247} />
    </>
  );
}

function NearHindLeg() {
  return (
    <>
      <path
        d="M188 128 Q222 118 231 146 Q235 170 220 186 Q217 194 223 203 Q226 210 222 218 L216 248 H203 L208 216 Q202 206 199 194 Q184 180 182 158Z"
        fill={c("coat")}
      />
      <path
        d="M222 128 Q232 136 232 154 Q233 172 220 186 Q217 194 223 203 Q226 210 222 218 L216 248 H211 L216 214 Q214 202 211 194 Q212 182 220 168 Q227 150 222 128Z"
        fill={c("coat-shade")}
      />
      <path d="M208 215 H222.5 L216 248 H203Z" fill={c("sock")} />
      <Hoof x={210} y={247} />
    </>
  );
}

function Body() {
  return (
    <>
      <path d="M224 124 Q234 108 246 108 Q244 116 246 122 Q240 134 228 138Z" fill={c("coat-shade")} />
      <path
        d="M104 110 Q128 106 152 114 Q190 108 214 118 Q232 128 231 152 Q229 172 212 180 L203 180 L196 184 L188 180 L178 185 L169 182 L158 188 L149 185 L138 190 L129 186 L116 188 Q94 176 92 146Z"
        fill={c("coat")}
      />
      {/* Skuggad buk med ragg */}
      <path
        d="M112 168 Q150 178 184 166 Q204 162 214 150 Q222 168 212 180 L203 180 L196 184 L188 180 L178 185 L169 182 L158 188 L149 185 L138 190 L129 186 L116 188Z"
        fill={c("coat-shade")}
      />
      {/* Mörk ål längs ryggen */}
      <path d="M126 108 Q140 109 152 114 Q190 108 214 118 Q222 122 226 130 Q208 120 190 119 Q166 118 152 121 Q138 116 126 108Z" fill={c("far")} />
    </>
  );
}

function Neck() {
  return (
    <>
      <path
        d="M80 78 Q84 52 104 52 Q120 58 126 82 Q132 102 154 116 Q152 146 128 160 L118 174 L112 164 L104 176 L99 162 L90 168 Q82 138 88 112 Q88 94 80 78Z"
        fill={c("coat")}
      />
      <path d="M104 52 Q120 58 126 82 Q132 102 154 116 Q152 138 136 152 Q134 124 118 106 Q112 74 104 52Z" fill={c("coat-shade")} />
      {/* Ljus bringa */}
      <path d="M84 92 Q98 96 100 116 Q102 140 112 164 L104 176 L99 162 L90 168 Q82 138 88 112 Q88 102 84 92Z" fill={c("light")} />
    </>
  );
}

function Scarf() {
  return (
    <>
      <path d="M85 104 Q104 114 129 94 L135 105 Q110 127 86 117Z" fill={c("scarf")} />
      <path d="M112 109 Q122 104 129 94 L135 105 Q125 116 113 120Z" fill={c("scarf-shade")} />
      <path d="M124 104 L136 101 L149 128 L141 127 L137 133Z" fill={c("scarf")} />
      <path d="M130 103 L136 101 L149 128 L141 127Z" fill={c("scarf-shade")} />
    </>
  );
}

/** Hornen är nedskalade kring roten så att de inte tar över det stora huvudet. */
const HORN = "translate(94 47) scale(0.8) translate(-94 -47)";

/** Hornets årsringar, från roten och utåt. */
const RIDGES = "M85 30 L99 34 M91 13 L104 21 M109 -1 L117 11 M130 -5 L132 8";

function Head({ pose }: { pose: GoatPose }) {
  return (
    <>
      {/* Bortre hornet */}
      <g transform={HORN}>
        <path d="M92 46 Q92 8 126 -2 Q156 -8 180 20 Q154 6 132 12 Q108 20 106 48Z" fill={c("horn-shade")} />
      </g>
      {/* Skägget */}
      <path d="M58 91 Q66 97 76 92 Q78 110 70 130 Q67 120 64 122 Q58 106 58 91Z" fill={c("coat-shade")} />
      <path d="M58 91 Q64 95 69 95 Q70 108 64 122 Q58 106 58 91Z" fill={c("light")} />
      {/* Huvudet */}
      <path
        d="M84 44 Q98 40 108 50 Q114 66 104 80 Q94 90 80 91 L58 95 Q44 97 38 90 Q33 84 37 77 Q52 66 64 55 Q74 46 84 44Z"
        fill={c("coat")}
      />
      <path d="M108 50 Q114 66 104 80 Q94 90 80 91 L58 95 Q50 96 44 94 Q66 88 80 80 Q98 70 100 45 Q105 46 108 50Z" fill={c("coat-shade")} />
      {/* Mörk strimma från ögat mot mulen, som hos en gemsfärgad get */}
      <path d="M80 56 Q66 63 52 78 Q48 80 46 78 Q58 64 72 54 Q78 52 80 56Z" fill={c("far")} />
      <path d="M37 77 Q43 72 49 74 Q53 82 50 94 Q42 95 38 90 Q33 84 37 77Z" fill={c("light")} />
      <path d="M40 79 q4 -2 5 2" stroke={c("hoof")} strokeWidth={2.6} fill="none" strokeLinecap="round" />
      <path d={MOUTH[pose]} stroke={c("hoof")} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      {/* Ögat: stort och runt, med getens liggande pupill */}
      <ellipse cx={78} cy={61} rx={12} ry={13} fill={c("hoof")} />
      <ellipse cx={77.5} cy={61} rx={10.4} ry={11.4} fill="#fffaf0" />
      <circle cx={74.5} cy={62} r={7.4} fill={c("eye")} />
      <rect x={69} y={58.5} width={11} height={7.5} rx={3.75} fill="#1d1614" />
      <circle cx={77.5} cy={58} r={2.6} fill="#fff" />
      <path d={BROW[pose]} stroke={c("far")} strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* Närmaste hornet */}
      <g transform={HORN}>
      <path d="M82 46 Q78 6 114 -5 Q146 -12 170 18 Q144 2 122 10 Q100 20 99 47Q90 42 82 46Z" fill={c("horn")} />
      <path d="M99 47 Q100 20 122 10 Q144 2 170 18 Q144 7 125 15 Q107 24 104 48Z" fill={c("horn-shade")} />
      <path d={RIDGES} stroke={c("horn-shade")} strokeWidth={3.6} strokeLinecap="round" />
      </g>
      <g transform={`rotate(${EAR[pose]} 102 54)`}>
        <path d="M100 50 Q118 42 136 52 Q124 66 102 61Z" fill={c("coat")} />
        <path d="M106 54 Q118 48 130 53 Q120 60 106 58Z" fill={c("far")} />
      </g>
    </>
  );
}

function NeckAndHead({ pose }: { pose: GoatPose }) {
  return (
    <g transform={`rotate(${NECK[pose]} 124 140)`}>
      <Neck />
      <g transform={`rotate(${HEAD[pose]} 100 66) translate(104 84) scale(1.5) translate(-104 -84)`}>
        <Head pose={pose} />
      </g>
      <Scarf />
    </g>
  );
}

/** Benen är hoptryckta mot marken och kroppen nedflyttad lika mycket. */
function Figure({ pose }: { pose: GoatPose }) {
  return (
    <>
      <g transform="translate(0 259) scale(1 0.72) translate(0 -259)">
        <FarLegs />
      </g>
      <g transform={SHORTER}>
        <Body />
      </g>
      <g transform="translate(0 259) scale(1 0.72) translate(0 -259)">
        <NearHindLeg />
        <NearFrontLeg raised={pose === "cheer"} />
      </g>
      <g transform={SHORTER}>
        <NeckAndHead pose={pose} />
      </g>
    </>
  );
}
const SHORTER = "translate(0 28)";

/** Konturen: samma figur en gång till underst, med en tjock mörk linje runt varje del. */
function Outline({ children }: { children: ReactNode }) {
  return (
    <g stroke={c("outline")} strokeWidth={7} strokeLinejoin="round">
      {children}
    </g>
  );
}

/** Hela figuren. Dekorativ: det den visar sägs alltid också i text. */
export function Goat({ pose = "ready", className }: { pose?: GoatPose; className?: string }) {
  return (
    <svg viewBox="-10 -26 270 316" className={className} data-pose={pose} aria-hidden="true" overflow="visible">
      <Rock />
      <Outline>
        <Figure pose={pose} />
      </Outline>
      <Figure pose={pose} />
    </svg>
  );
}

/** Huvud och hals utan egen ruta, till loggans märke. Ritas i GoatPortraits koordinater. */
export function GoatBust() {
  const bust = (
    <g transform={SHORTER}>
      <NeckAndHead pose="ready" />
    </g>
  );
  return (
    <>
      <Outline>{bust}</Outline>
      {bust}
    </>
  );
}

/** Bara huvud och hals, till markören på leden. */
export function GoatPortrait({ className }: { className?: string }) {
  return (
    <svg viewBox="-22 -36 196 196" className={className} aria-hidden="true">
      <Outline>
        <Figure pose="ready" />
      </Outline>
      <Figure pose="ready" />
    </svg>
  );
}
