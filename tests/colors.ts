// A small CSS colour evaluator for the token tests (tests/tokens.test.ts): what a custom property comes to,
// given the custom properties around it and light or dark. It reads what tokens.css uses: var() with a
// fallback, light-dark(), color-mix(in oklab, ...) with or without percentages, #rrggbb, oklch() with an
// alpha, white, black and transparent. Colours are OKLab with an alpha; contrast is WCAG's.
export type Color = { L: number; a: number; b: number; alpha: number };
export type Vars = Record<string, string>;
export type Mode = "light" | "dark";

// the custom properties of `selector { ... }` blocks, comments left out; nested blocks are not read
export function blocksOf(css: string) {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selector: selector.trim(),
    props: Object.fromEntries([...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map(([, k, v]) => [k, v.trim()])) as Vars,
  }));
}

// the arguments of a function call, split at the commas not inside brackets
function args(inner: string): string[] {
  const out: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && depth === 0) { out.push(inner.slice(start, i).trim()); start = i + 1; }
  }
  out.push(inner.slice(start).trim());
  return out;
}
const closing = (s: string, open: number) => {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")" && --depth === 0) return i;
  }
  throw new Error(`unbalanced: ${s}`);
};
// a function call that is the whole expression: its name and its arguments
const call = (s: string, name: string) => (s.startsWith(`${name}(`) && closing(s, name.length) === s.length - 1 ? args(s.slice(name.length + 1, -1)) : null);

// var() replaced by what it names (or its fallback when that is unset or `initial`), all the way down
export function resolve(expr: string, vars: Vars, depth = 0): string {
  if (depth > 20) throw new Error(`var() too deep: ${expr}`);
  const i = expr.indexOf("var(");
  if (i < 0) return expr;
  const end = closing(expr, i + 3), [name, ...rest] = args(expr.slice(i + 4, end));
  const set = vars[name] !== undefined && vars[name] !== "initial";
  if (!set && !rest.length) throw new Error(`${name} is not set`);
  const value = set ? vars[name] : rest.join(", ");
  return resolve(expr.slice(0, i) + resolve(value, vars, depth + 1) + expr.slice(end + 1), vars, depth + 1);
}

// sRGB (0..1, as written) to OKLab and back (Björn Ottosson's matrices)
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function fromRgb(r: number, g: number, b: number, alpha = 1): Color {
  const [R, G, B] = [r, g, b].map(toLinear);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return { L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s, alpha };
}
export function linearRgb({ L, a, b }: Color): number[] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((c) => Math.min(1, Math.max(0, c)));
}

function literal(s: string): Color {
  if (s === "white") return fromRgb(1, 1, 1);
  if (s === "black") return fromRgb(0, 0, 0);
  if (s === "transparent") return { L: 0, a: 0, b: 0, alpha: 0 };
  const hex = s.match(/^#([\da-f]{6})$/i);
  if (hex) return fromRgb(...([0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16) / 255) as [number, number, number]));
  const ok = s.match(/^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+)(%?))?\s*\)$/);
  if (ok) {
    const [L, C, h] = ok.slice(1, 4).map(Number), alpha = ok[4] === undefined ? 1 : Number(ok[4]) / (ok[5] ? 100 : 1);
    return { L, a: C * Math.cos((h * Math.PI) / 180), b: C * Math.sin((h * Math.PI) / 180), alpha };
  }
  throw new Error(`not a colour this test reads: ${s}`);
}

// color-mix(in oklab, ...): premultiplied by alpha, percentages summing under 100% leave it that transparent
function mix(parts: string[], mode: Mode): Color {
  const [space, ...colors] = parts;
  if (space !== "in oklab" || colors.length !== 2) throw new Error(`color-mix(${parts.join(", ")}): this test reads two colours in oklab`);
  const split = colors.map((c) => { const m = c.match(/^([\s\S]*?)\s+([\d.]+)%$/); return m ? { c: m[1], p: Number(m[2]) } : { c, p: undefined as number | undefined }; });
  let [p1, p2] = split.map((x) => x.p);
  if (p1 === undefined && p2 === undefined) [p1, p2] = [50, 50];
  else if (p1 === undefined) p1 = 100 - p2!;
  else if (p2 === undefined) p2 = 100 - p1;
  const sum = p1 + p2!, [w1, w2] = [p1 / sum, p2! / sum];
  const [x, y] = split.map((s) => evaluate(s.c, {}, mode));
  const alpha = x.alpha * w1 + y.alpha * w2;
  const avg = (k: "L" | "a" | "b") => (alpha ? (x[k] * x.alpha * w1 + y[k] * y.alpha * w2) / alpha : 0);
  return { L: avg("L"), a: avg("a"), b: avg("b"), alpha: alpha * Math.min(1, sum / 100) };
}

// what an expression comes to, after var() is resolved with these custom properties
export function evaluate(expr: string, vars: Vars, mode: Mode): Color {
  const s = resolve(expr, vars).trim();
  const ld = call(s, "light-dark");
  if (ld) return evaluate(ld[mode === "light" ? 0 : 1], {}, mode);
  const cm = call(s, "color-mix");
  if (cm) return mix(cm, mode);
  return literal(s);
}

// a colour with an alpha laid over an opaque one, as the browser paints it (in sRGB as written)
export function over(top: Color, under: Color): Color {
  if (top.alpha >= 1) return top;
  const [t, u] = [top, under].map((c) => linearRgb(c).map(toGamma));
  return fromRgb(...([0, 1, 2].map((i) => t[i] * top.alpha + u[i] * (1 - top.alpha)) as [number, number, number]));
}
const luminance = (c: Color) => { const [r, g, b] = linearRgb(c); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(fg: Color, bg: Color) {
  const [x, y] = [luminance(over(fg, bg)), luminance(bg)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
