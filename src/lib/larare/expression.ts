/**
 * Räknar ut funktionsuttryck i x från läraren ("2x + 1", "x^2 - 3", "sqrt(x)")
 * utan eval: uttrycket tolkas tecken för tecken och bara det som står här går
 * att skriva. Kastar ExpressionError med ett svenskt felmeddelande.
 */
export class ExpressionError extends Error {}

type Fn = (x: number) => number;

const FUNCTIONS: Record<string, (v: number) => number> = {
  sqrt: Math.sqrt,
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  lg: Math.log10,
  ln: Math.log,
};

const MAX_LENGTH = 120;

function tokenize(source: string): string[] {
  const text = source
    .toLowerCase()
    .replace(/^\s*(y|[fgh]\s*\(\s*x\s*\))\s*=/, "")
    .replace(/[−–]/g, "-")
    .replace(/[·×]/g, "*")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/√/g, "sqrt")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = text.match(/\d+(?:\.\d+)?|sqrt|abs|sin|cos|tan|lg|ln|pi|π|x|[-+*/^()]|[^ ]/g) ?? [];
  for (const t of tokens) {
    if (!/^(\d+(\.\d+)?|sqrt|abs|sin|cos|tan|lg|ln|pi|π|x|[-+*/^()])$/.test(t)) {
      throw new ExpressionError(`Uttrycket innehåller "${t}", som inte går att rita.`);
    }
  }
  return tokens;
}

export function compileExpression(source: string): Fn {
  if (source.length > MAX_LENGTH) throw new ExpressionError("Uttrycket är för långt.");
  const tokens = tokenize(source);
  let i = 0;
  const peek = () => tokens[i];
  const startsFactor = (t: string | undefined) => t !== undefined && /^(\d|x$|\($|pi$|π$|[a-z]{2,4}$)/.test(t);

  function sum(): Fn {
    let left = product();
    while (peek() === "+" || peek() === "-") {
      const op = tokens[i++];
      const a = left;
      const b = product();
      left = op === "+" ? (x) => a(x) + b(x) : (x) => a(x) - b(x);
    }
    return left;
  }
  function product(): Fn {
    let left = signed();
    for (;;) {
      const op = peek();
      if (op !== "*" && op !== "/" && !startsFactor(op)) return left;
      if (op === "*" || op === "/") i++;
      const a = left;
      const b = op === "*" || op === "/" ? signed() : power();
      left = op === "/" ? (x) => a(x) / b(x) : (x) => a(x) * b(x);
    }
  }
  function signed(): Fn {
    if (peek() === "-") {
      i++;
      const v = signed();
      return (x) => -v(x);
    }
    if (peek() === "+") {
      i++;
      return signed();
    }
    return power();
  }
  function power(): Fn {
    const base = atom();
    if (peek() !== "^") return base;
    i++;
    const exponent = signed();
    return (x) => Math.pow(base(x), exponent(x));
  }
  function group(): Fn {
    if (tokens[i++] !== "(") throw new ExpressionError("En parentes saknas i uttrycket.");
    const inner = sum();
    if (tokens[i++] !== ")") throw new ExpressionError("En parentes saknas i uttrycket.");
    return inner;
  }
  function atom(): Fn {
    const t = peek();
    if (t === undefined) throw new ExpressionError("Uttrycket är inte färdigt.");
    if (t === "(") return group();
    i++;
    if (t === "x") return (x) => x;
    if (t === "pi" || t === "π") return () => Math.PI;
    if (/^\d/.test(t)) {
      const n = Number(t);
      return () => n;
    }
    const fn = Object.hasOwn(FUNCTIONS, t) ? FUNCTIONS[t] : undefined;
    if (!fn) throw new ExpressionError(`"${t}" står på fel plats i uttrycket.`);
    // sqrt2 och √2 utan parentes gäller bara nästa tal eller x.
    const arg = peek() === "(" ? group() : atom();
    return (x) => fn(arg(x));
  }

  const result = sum();
  if (i !== tokens.length) throw new ExpressionError(`"${tokens[i]}" står på fel plats i uttrycket.`);
  return result;
}
