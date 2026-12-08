// Kkachi Home's 노트 tab: the notes in the memory repo. Core reads the files itself, as src/vocabulary.ts
// does; a memo written in the app is saved by the memory service (src/server.ts), which commits it. Only
// notes git knows are shown (tracked, or new and not ignored), so git-ignored private folders never are.
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { dirname, join as joinPosix, normalize } from "node:path/posix"; // repo paths use "/", also on Windows

const SPECIAL = new Set(["AGENTS.md", "README.md", "vocabulary.md"]); // the repo's rules, catalog and terms

export type Note = { path: string; title: string; updated: string; status: string; tags: string[]; topic: string };
export type Topic = { id: string; name: string; count: number; updated: string; tags: string[] };

export function notePaths(dir: string): string[] {
  // -z: paths as they are (Korean names are not quoted)
  const p = Bun.spawnSync(["git", "-C", dir, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "*.md"]);
  if (p.exitCode !== 0) return [];
  const files = p.stdout.toString().split("\0").filter((f) => f && !SPECIAL.has(f) && existsSync(join(dir, f)));
  return [...new Set(files)]; // a file changed and not committed is listed twice
}

// Frontmatter fields (created, updated, status, title) and the Markdown after it.
export function parseNote(path: string, text: string, mtime = new Date()) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  const front = m?.[1] ?? "";
  let body = m ? text.slice(m[0].length) : text;
  const field = (k: string) => front.match(new RegExp(`^${k}:[ \\t]*(.*?)[ \\t]*(?:#.*)?$`, "m"))?.[1]?.replace(/^["']|["']$/g, "") ?? "";
  const h1 = body.match(/^\s*# (.+?)\s*$/m);
  const name = path.replace(/(\/index)?\.md$/, "").split("/").pop() ?? path;
  const title = field("title") || h1?.[1] || name;
  if (h1 && /^\s*$/.test(body.slice(0, h1.index))) body = body.slice((h1.index ?? 0) + h1[0].length); // the page shows the title itself
  return { path, title, updated: field("updated") || mtime.toISOString().slice(0, 10), status: field("status"), tags: tagsOf(front), topic: topicOf(path), body: body.replace(/^\s+/, "") };
}

// The frontmatter's tags: `tags: [a, b]`, `tags: a, b`, or a YAML list under `tags:`.
function tagsOf(front: string): string[] {
  const line = front.match(/^tags:[ \t]*(.*?)[ \t]*$/m);
  if (!line) return [];
  const items = line[1]
    ? line[1].replace(/^\[|\]$/g, "").split(",")
    : (front.slice((line.index ?? 0) + line[0].length).match(/^(?:\r?\n[ \t]*-[ \t]*.*)+/)?.[0] ?? "").split(/\r?\n/).map((l) => l.replace(/^[ \t]*-/, ""));
  return [...new Set(items.map((t) => t.trim().replace(/^["']|["']$/g, "")).filter(Boolean))];
}

/** What a note is about, by where it is kept (AGENTS.md): the folder under its shelf (`areas/health`), under
 * the original shelf for archive/ (`archive/projects/trip`), a file of its own directly on a shelf
 * (`resources/sapporo`), the shelf for its index.md, and all of inbox/ together. */
export function topicOf(path: string): string {
  const parts = path.split("/"), file = parts.pop() ?? "";
  if (parts[0] === "inbox") return "inbox";
  const depth = parts[0] === "archive" ? 3 : 2;
  if (parts.length >= depth) return parts.slice(0, depth).join("/");
  return file === "index.md" ? parts.join("/") : [...parts, file.replace(/\.md$/, "")].join("/");
}

function load(dir: string, path: string) {
  const file = join(dir, path);
  return parseNote(path, readFileSync(file, "utf8"), statSync(file).mtime);
}
const info = ({ path, title, updated, status, tags, topic }: Note): Note => ({ path, title, updated, status, tags, topic });
const newest = (a: Note, b: Note) => b.updated.localeCompare(a.updated) || a.path.localeCompare(b.path);

/** Every note, newest first. */
export const listNotes = (dir: string): Note[] => notePaths(dir).map((p) => info(load(dir, p))).sort(newest);

// A line of Markdown as words: links as their text, no marks, table cells apart.
const plain = (line: string) => line
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|__|`/g, "")
  .replace(/^[-*>|]\s*|\s*\|$/g, "").replace(/\s*\|\s*/g, " · ");

/** Notes with all the words (case-insensitive, also inside longer Korean words), best first, each with its first matching line. */
export function searchNotes(dir: string, query: string): (Note & { line: string })[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits = [];
  for (const p of notePaths(dir)) {
    const n = load(dir, p), title = n.title.toLowerCase(), text = n.body.toLowerCase(), path = p.toLowerCase();
    if (!words.every((w) => title.includes(w) || text.includes(w) || path.includes(w))) continue;
    const score = words.reduce((s, w) => s + (title.includes(w) ? 10 : 0) + (path.includes(w) ? 3 : 0) + text.split(w).length - 1, 0);
    const line = n.body.split("\n").find((l) => !/^\s*#/.test(l) && words.some((w) => l.toLowerCase().includes(w)))?.trim() ?? "";
    hits.push({ ...info(n), line: plain(line).slice(0, 160), score });
  }
  return hits.sort((a, b) => b.score - a.score || newest(a, b)).slice(0, 30).map(({ score, ...h }) => h);
}

/** The notes a note links to: relative Markdown links (`[plan](../trip/plan.md)`, AGENTS.md), as repo paths. */
export function linksOf(path: string, body: string): string[] {
  const out = new Set<string>();
  for (const [, link] of body.matchAll(/\]\(([^)\s#]+\.md)(?:#[^)\s]*)?\)/g)) {
    if (/^[a-z][a-z0-9+.-]*:|^\//i.test(link)) continue;
    let to: string;
    try { to = normalize(joinPosix(dirname(path), decodeURI(link))); } catch { continue; }
    if (!to.startsWith("..")) out.add(to);
  }
  return [...out];
}

/** One note with its Markdown and the notes that link to it, or null for anything that is not a note listed above. */
export function readNote(dir: string, path: string) {
  const paths = notePaths(dir);
  if (!paths.includes(path)) return null;
  const backlinks = paths.filter((p) => p !== path).map((p) => load(dir, p)).filter((n) => linksOf(n.path, n.body).includes(path)).map(info).sort(newest);
  return { ...load(dir, path), backlinks };
}

/** The library as a map: every note, the links between them (once a pair, only between notes listed),
 * and the topics, each named for its index note (or its only note; a shelf without one has no name),
 * with its notes' tags, most used first. */
export function noteGraph(dir: string) {
  const all = notePaths(dir).map((p) => load(dir, p));
  const known = new Set(all.map((n) => n.path)), seen = new Set<string>(), links: [string, string][] = [];
  for (const n of all) for (const to of linksOf(n.path, n.body)) {
    const pair = [n.path, to].sort().join("\0");
    if (to === n.path || !known.has(to) || seen.has(pair)) continue;
    seen.add(pair); links.push([n.path, to]);
  }
  const notes = all.map(info).sort(newest), byTopic = new Map<string, Note[]>();
  for (const n of notes) byTopic.set(n.topic, [...(byTopic.get(n.topic) ?? []), n]);
  const topics: Topic[] = [...byTopic].map(([id, here]) => {
    const head = here.find((n) => n.path === `${id}/index.md` || n.path === `${id}.md`) ?? (here.length === 1 && id.includes("/") ? here[0] : undefined);
    const count = new Map<string, number>();
    for (const t of here.flatMap((n) => n.tags)) count.set(t, (count.get(t) ?? 0) + 1);
    const tags = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
    return { id, name: head?.title ?? (id.includes("/") ? id.split("/").pop()! : ""), count: here.length, updated: here[0].updated, tags };
  }).sort((a, b) => b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id));
  return { notes, links, topics };
}

/** A memo written in the app, as a new note for inbox/ (the librarian sorts it later): its path, free
 * among `taken`, named for when it was written, and its text with the repo's frontmatter. */
export function memoNote(text: string, now: Date, timeZone: string, taken: string[]) {
  const part = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone, hourCycle: "h23", ...o }).format(now);
  const day = part({ year: "numeric", month: "2-digit", day: "2-digit" }), time = part({ hour: "2-digit", minute: "2-digit" }).replace(":", "");
  let path = `inbox/${day}-${time}.md`;
  for (let i = 2; taken.includes(path); i++) path = `inbox/${day}-${time}-${i}.md`;
  const words = text.trim().replace(/\r\n/g, "\n");
  const [first, ...rest] = words.split("\n");
  const short = first.length > 60 ? `${first.slice(0, 60).trimEnd()}…` : first;
  const body = short === first ? rest.join("\n").trim() : words; // a heading cut short: the whole memo under it
  return { path, content: `---\ncreated: ${day}\nupdated: ${day}\nstatus: active\n---\n\n# ${short}\n${body ? `\n${body}\n` : ""}` };
}
