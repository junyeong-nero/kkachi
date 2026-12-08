// The design tokens (src/web/tokens.css): in every theme, light and dark, every colour pair the app shows
// words or icons on is readable, and stays so on 리퀴드 글래스 where the glow behind it is strongest; the
// themes are the ones settings.ts allows and 외형 names; and the device page, kept apart so it runs on its
// own, mixes the same dark colours.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { blocksOf, contrast, evaluate, over, type Color, type Mode, type Vars } from "./colors";

const root = join(import.meta.dir, "..");
const blocks = blocksOf(readFileSync(join(root, "src/web/tokens.css"), "utf8"));
const props = (selector: string) => blocks.find((b) => b.selector === selector)?.props ?? {};
const themes = blocks.filter((b) => /\[data-look=[\w-]+\]$/.test(b.selector)).map((b) => ({ id: b.selector.match(/\[data-look=([\w-]+)\]$/)![1], props: b.props }));
// a theme's custom properties as the page has them: the tokens, the mixes, the theme's own (and the glass)
const varsOf = (theme: Vars, glass = false): Vars => ({ ...props(":root"), ...props(":root, [data-look]"), ...theme, ...(glass ? props("[data-glass]") : {}) });
const color = (vars: Vars, name: string, mode: Mode) => evaluate(`var(${name})`, vars, mode);

// [words or icon, what it is on, at least]: 4.5 for words, 3 for icons and large marks (WCAG 1.4.3, 1.4.11)
const NEEDS: [string, string, number][] = [
  ["--text", "--bg", 4.5], ["--text", "--surface", 4.5], ["--text", "--raised", 4.5], ["--muted", "--bg", 4.5], ["--muted", "--surface", 4.5],
  ["--accent", "--bg", 4.5],          // links in replies
  ["--accent", "--surface", 3],       // the tab in use, a chosen radio, the composer's border while typing
  ["--accent", "--accent-soft", 4.5], // a remembered chip: accent words on accent-soft
  ["--text", "--accent-soft", 4.5],   // chosen words
  ["--accent-ink", "--accent", 4.5],  // the mic while recording
  ["--button-ink", "--button", 4.5],
  ["--danger", "--bg", 4.5], ["--danger", "--surface", 4.5],
];
// on the glass: the words straight on the wall, and on a pane of each kind laid over it, without the glow and
// under it at its strongest
const GLASS_WORDS: [string, number][] = [["--text", 4.5], ["--muted", 4.5], ["--accent", 4.5], ["--danger", 4.5]];

const fail = (what: string, ratio: number, min: number) => `${what} is ${ratio.toFixed(2)}:1, needs ${min}:1`;

test("there are themes, 까치 first and on the page by default, each with its three colours both ways", () => {
  expect(themes[0].id).toBe("kkachi");
  expect(blocks.some((b) => b.selector === ":root, [data-look=kkachi]")).toBe(true);
  for (const t of themes) for (const k of ["--l-bg", "--l-ink", "--l-accent", "--d-bg", "--d-ink", "--d-accent"]) expect(`${t.id} ${k} ${k in t.props}`).toBe(`${t.id} ${k} true`);
});

test("the themes are the ones settings.ts allows and 외형 names, in the same order", () => {
  const allowed = readFileSync(join(root, "src/settings.ts"), "utf8").match(/LOOKS = \[([^\]]*)\]/)![1];
  const named = readFileSync(join(root, "src/web/app.js"), "utf8").match(/LOOK_NAME = \{([^}]*)\}/)![1];
  const ids = themes.map((t) => t.id);
  expect([...allowed.matchAll(/"([\w-]+)"/g)].map((m) => m[1])).toEqual(ids);
  expect([...named.matchAll(/"?([\w-]+)"?\s*:/g)].map((m) => m[1])).toEqual(ids);
});

for (const theme of themes) {
  for (const mode of ["light", "dark"] as const) {
    test(`${theme.id} reads in ${mode}`, () => {
      const vars = varsOf(theme.props), problems: string[] = [];
      for (const [fg, bg, min] of NEEDS) {
        const ratio = contrast(color(vars, fg, mode), color(vars, bg, mode));
        if (ratio < min) problems.push(fail(`${fg} on ${bg}`, ratio, min));
      }
      expect(problems).toEqual([]);
    });
    test(`${theme.id} reads on the glass in ${mode}`, () => {
      const vars = varsOf(theme.props, true), problems: string[] = [];
      const wall = color(vars, "--wall", mode), lit = over(color(vars, "--glow", mode), wall);
      const grounds: [string, Color][] = [["the wall", wall], ["the wall in the glow", lit]];
      for (const pane of ["--bg", "--surface"]) for (const [where, under] of [["the wall", wall], ["the glow", lit]] as const) grounds.push([`${pane} over ${where}`, over(color(vars, pane, mode), under)]);
      for (const [fg, min] of GLASS_WORDS) {
        for (const [where, ground] of grounds) {
          const ratio = contrast(color(vars, fg, mode), ground);
          if (ratio < min) problems.push(fail(`${fg} on ${where}`, ratio, min));
        }
      }
      expect(problems).toEqual([]);
    });
  }
}

test("the device page mixes the app's dark colours, in every theme", () => {
  const page = readFileSync(join(root, "services/devices/device.html"), "utf8");
  const own = blocksOf(page.match(/<style>([\s\S]*?)<\/style>/)![1]);
  const pageProps = (selector: string) => own.find((b) => b.selector === selector)?.props ?? {};
  const close = (a: Color, b: Color) => ["L", "a", "b", "alpha"].every((k) => Math.abs(a[k as keyof Color] - b[k as keyof Color]) < 1e-6);
  const problems: string[] = [];
  for (const theme of themes) {
    const selector = theme.id === "kkachi" ? ":root, [data-look=kkachi]" : `[data-look=${theme.id}]`;
    const theirs: Vars = { ...pageProps(":root"), ...pageProps(":root, [data-look]"), ...pageProps(selector) };
    for (const k of ["--bg", "--surface", "--line", "--text", "--muted", "--accent", "--accent-soft", "--accent-ring", "--accent-ink", "--danger", "--ok"]) {
      let same = false;
      try { same = close(evaluate(`var(${k})`, theirs, "dark"), color(varsOf(theme.props), k, "dark")); } catch {}
      if (!same) problems.push(`${theme.id} ${k}`);
    }
  }
  expect(problems).toEqual([]);
});
