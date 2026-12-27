/**
 * Bråk, rötter och potenser i frågebankens löpande text, t.ex. "(15 + x)/2",
 * "√(5/9)" och "2^x". Bara säkra mönster tolkas; enheter (km/h), läsår (2018/19)
 * och ord med snedstreck lämnas som text. `src` är alltid den ursprungliga texten.
 */
export type MathNode =
  | { t: "text"; src: string }
  | { t: "frac"; src: string; num: MathNode[]; den: MathNode[] }
  | { t: "sqrt"; src: string; body: MathNode[] }
  | { t: "sup"; src: string; body: MathNode[] };

const NUMBER = /(?:\d{1,3}(?: \d{3})+|\d+)(?:,\d+)?/y;
const LETTERS = /[a-zA-Zπ]+/y;
const SUPERSCRIPT = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˣʸᵃᵇᵐ°!]+/y;
const WORD = /[\p{L}\p{N}]/u;
/** Bokstäver som står för ett tal när de skrivs ihop, t.ex. xy, abc och πr. */
const PRODUCT = /^[abcdhknpqrstvwxyzπ]{1,3}$/;
const UNITS = new Set(["km", "h", "s", "m", "kr", "kg", "g", "l", "mg", "min", "st", "cm", "mm", "dm", "ha", "W", "ml", "dl", "cl", "t"]);

type Factor = { end: number; nodes: MathNode[]; group: MathNode[] | null; letters: string | null };

function sticky(re: RegExp, s: string, at: number): string | null {
  re.lastIndex = at;
  return re.exec(s)?.[0] ?? null;
}

function closing(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")" && --depth === 0) return i;
    else if (s[i] === "\n") return -1;
  }
  return -1;
}

const text = (src: string): MathNode => ({ t: "text", src });

/** Ett tal, en variabel, en parentes eller en rot, med eventuell potens. */
function factorAt(s: string, at: number, first: boolean): Factor | null {
  let end: number;
  let nodes: MathNode[];
  let group: MathNode[] | null = null;
  let letters: string | null = null;

  if (s[at] === "(") {
    const close = closing(s, at);
    if (close <= at + 1) return null;
    group = parseMath(s.slice(at + 1, close));
    end = close + 1;
    nodes = [text("("), ...group, text(")")];
  } else if (s[at] === "√") {
    const inner = s[at + 1] === "√" ? null : factorAt(s, at + 1, true);
    if (!inner) return null;
    end = inner.end;
    // √x² är roten ur x², men en potens skriven med ^ efter roten tolkas inte.
    nodes = [{ t: "sqrt", src: s.slice(at, end), body: inner.group && !SUP_AFTER.test(s.slice(at, end)) ? inner.group : inner.nodes }];
    return { end, nodes, group: null, letters: null };
  } else {
    const number = first ? sticky(NUMBER, s, at) : null;
    letters = number ? null : sticky(LETTERS, s, at);
    if (letters && !(letters.length === 1 || PRODUCT.test(letters) || UNITS.has(letters) || /^[A-Z]{2}$/.test(letters))) return null;
    const found = number ?? letters;
    if (!found) return null;
    end = at + found.length;
    nodes = [text(found)];
  }

  const raised = sticky(SUPERSCRIPT, s, end);
  if (raised) {
    end += raised.length;
    nodes.push(text(raised));
    group = null;
  }
  if (s[end] === "^") {
    const minus = s[end + 1] === "−" ? 1 : 0;
    const exponent = exponentAt(s, end + 1 + minus);
    if (!exponent) return null;
    nodes.push({ t: "sup", src: s.slice(end, exponent.end), body: minus ? [text("−"), ...exponent.body] : exponent.body });
    end = exponent.end;
    group = null;
  }
  return { end, nodes, group, letters };
}

/** En rot vars parentes följs av en potens: √(x)² skrivs med parentesen kvar. */
const SUP_AFTER = /\)[^)]+$/;

function exponentAt(s: string, at: number): { end: number; body: MathNode[] } | null {
  if (s[at] === "(") {
    const close = closing(s, at);
    return close > at + 1 ? { end: close + 1, body: parseMath(s.slice(at + 1, close)) } : null;
  }
  const simple = /(?:\d+|[a-z])/y;
  const found = sticky(simple, s, at);
  return found ? { end: at + found.length, body: [text(found)] } : null;
}

type Product = { end: number; nodes: MathNode[]; inner: MathNode[]; unit: boolean; longUnit: boolean; single: boolean; plainNumber: string | null; capitals: boolean };

function productAt(s: string, at: number): Product | null {
  const factors: Factor[] = [];
  let end = at;
  for (;;) {
    const factor = factorAt(s, end, factors.length === 0);
    if (!factor) break;
    factors.push(factor);
    end = factor.end;
  }
  if (factors.length === 0) return null;
  const nodes = factors.flatMap((f) => f.nodes);
  const only = factors.length === 1 ? factors[0] : null;
  const letters = factors.map((f) => f.letters).filter((l) => l !== null);
  const numeric = /^[\d ,]+/.exec(s.slice(at, end))?.[0] ?? "";
  return {
    end,
    nodes,
    inner: only?.group ?? nodes,
    unit: letters.length === 1 && UNITS.has(letters[0]) && s.slice(at + numeric.length, end).replace(/[²³]/g, "") === letters[0],
    longUnit: letters.some((l) => l.length > 1 && UNITS.has(l)),
    single: only !== null,
    plainNumber: only && numeric.length === end - at ? numeric : null,
    capitals: letters.some((l) => /^[A-Z]{2}$/.test(l)),
  };
}

/** 2018/19, 1911/15 och 2008/2009 är år, inte bråk. */
function isYears(num: string | null, den: string | null): boolean {
  if (!num || !den || !/^(1[6-9]|20)\d\d$/.test(num)) return false;
  if (den.length === 4) return Number(den) === Number(num) + 1;
  return den.length === 2 && (Number(den) > Number(num.slice(2)) || den === "00");
}

function fractionAt(s: string, at: number): { end: number; node: MathNode } | null {
  const num = productAt(s, at);
  if (!num || s[num.end] !== "/") return null;
  const den = productAt(s, num.end + 1);
  if (!den) return null;
  const next = s[den.end] ?? "";
  if (WORD.test(next) || next === "/" || next === "^" || next === "√" || (next === "-" && WORD.test(s[den.end + 1] ?? ""))) return null;
  if ((num.unit && den.unit) || num.longUnit || den.longUnit) return null;
  // AB/CD och AB/2 är sträckor, men en förkortning mot en variabel är det inte.
  if (num.capitals !== den.capitals && !den.plainNumber) return null;
  // 1/2x kan läsas på två sätt, så det står kvar som i provet.
  if (!den.single && /^\d/.test(s.slice(num.end + 1))) return null;
  if (isYears(num.plainNumber, den.plainNumber)) return null;
  return { end: den.end, node: { t: "frac", src: s.slice(at, den.end), num: num.inner, den: den.inner } };
}

export function parseMath(s: string): MathNode[] {
  const out: MathNode[] = [];
  let plain = 0;
  let at = 0;
  const push = (from: number, node: MathNode, end: number) => {
    if (from > plain) out.push(text(s.slice(plain, from)));
    out.push(node);
    plain = end;
    at = end;
  };
  while (at < s.length) {
    const before = s[at - 1] ?? "";
    const starts = !WORD.test(before) && before !== "/" && before !== "^";
    const fraction = starts ? fractionAt(s, at) : null;
    if (fraction) {
      push(at, fraction.node, fraction.end);
      continue;
    }
    if (s[at] === "√") {
      const root = factorAt(s, at, true);
      if (root) {
        push(at, root.nodes[0], root.end);
        continue;
      }
    }
    if (s[at] === "^" && /[\p{L}\p{N})]/u.test(before)) {
      const minus = s[at + 1] === "−" ? 1 : 0;
      const exponent = exponentAt(s, at + 1 + minus);
      if (exponent) {
        const body = minus ? [text("−"), ...exponent.body] : exponent.body;
        push(at, { t: "sup", src: s.slice(at, exponent.end), body }, exponent.end);
        continue;
      }
    }
    // Ett helt tal eller ord hoppas över på en gång, så att "160 000/3" inte läses som "000/3".
    const word = sticky(NUMBER, s, at) ?? sticky(/\p{L}+/uy, s, at);
    at += starts && word ? word.length : 1;
  }
  if (plain < s.length) out.push(text(s.slice(plain)));
  return out;
}

/** Texten tillbaka, för test och för uppläsning. */
export const mathSource = (nodes: MathNode[]): string => nodes.map((n) => n.src).join("");
