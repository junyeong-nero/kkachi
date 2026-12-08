// Kkachi Home's 노트 tab (src/notes.ts): what it lists, finds and opens, and what it never shows.
import { afterAll, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { linksOf, listNotes, memoNote, noteGraph, parseNote, readNote, searchNotes, topicOf } from "../src/notes";

const dir = mkdtempSync(join(tmpdir(), "kk-notes-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const put = (path: string, text: string) => { mkdirSync(join(dir, path, ".."), { recursive: true }); writeFileSync(join(dir, path), text); };
const git = (...a: string[]) => Bun.spawnSync(["git", "-C", dir, ...a]);

put("AGENTS.md", "# rules\n");
put("README.md", "# catalog\n");
put("projects/jeju-trip/index.md", "---\ncreated: 2026-01-01\nupdated: 2026-03-02   # on every change\nstatus: active\ntags: [travel, \"jeju\"]\n---\n\n# 제주 여행\n\n3월 14일 출발, [계획](plan.md) 참고.\n");
put("areas/health/치과.md", "---\nupdated: 2026-02-01\nstatus: active\ntags:\n  - health\n  - travel\n---\n# 치과\n\n- 스케일링 예약 4월, 출국 전에 ([제주](../../projects/jeju-trip/index.md#일정))\n");
put("areas/personal-info/id-photo/secret.md", "# 여권\n");
put(".gitignore", "areas/personal-info/id-photo/\n");
git("init", "-q", "-b", "main"); git("add", "-A"); git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-qm", "seed");
put("inbox/idea.md", "아이디어: 여행 사진 정리\n"); // new, not committed yet: still a note

test("lists the notes, newest first, without the repo's rules, catalog or ignored files", () => {
  const notes = listNotes(dir);
  expect(notes.map((n) => n.path)).toEqual(["inbox/idea.md", "projects/jeju-trip/index.md", "areas/health/치과.md"]); // idea: no frontmatter, so the file's time
  expect(notes[1]).toEqual({ path: "projects/jeju-trip/index.md", title: "제주 여행", updated: "2026-03-02", status: "active", tags: ["travel", "jeju"], topic: "projects/jeju-trip" });
  expect(notes[2].tags).toEqual(["health", "travel"]); // a YAML list
  expect(notes[0].title).toBe("idea"); // no heading: its file name
});

test("finds notes with every word, title matches first, with the line that matched", () => {
  const hits = searchNotes(dir, "여행");
  expect(hits.map((h) => h.path)).toEqual(["projects/jeju-trip/index.md", "inbox/idea.md"]);
  expect(hits[1].line).toBe("아이디어: 여행 사진 정리");
  expect(searchNotes(dir, "출발")[0].line).toBe("3월 14일 출발, 계획 참고."); // a link as its words
  expect(searchNotes(dir, "여행 스케일링")).toEqual([]);
  expect(searchNotes(dir, "여권")).toEqual([]); // ignored
});

test("opens a listed note only, without its frontmatter and heading", () => {
  expect(readNote(dir, "projects/jeju-trip/index.md")?.body).toBe("3월 14일 출발, [계획](plan.md) 참고.\n");
  for (const p of ["AGENTS.md", "../etc/passwd", "areas/personal-info/id-photo/secret.md", "projects/jeju-trip"]) expect(readNote(dir, p)).toBeNull();
});

test("links between notes: where a note links to, and which notes link to it", () => {
  expect(linksOf("areas/health/a.md", "[x](../../projects/b.md) [y](c.md#top) [z](https://e.com/f.md) [w](/abs.md) [v](../../../out.md) [u](%ED%95%9C.md)"))
    .toEqual(["projects/b.md", "areas/health/c.md", "areas/health/한.md"]);
  expect(readNote(dir, "projects/jeju-trip/index.md")?.backlinks.map((n) => n.path)).toEqual(["areas/health/치과.md"]);
  expect(readNote(dir, "areas/health/치과.md")?.backlinks).toEqual([]);
});

test("a memo becomes an inbox note named for its time, its first line the heading", () => {
  const at = new Date("2026-12-07T05:32:00Z"); // 14:32 in Seoul
  expect(memoNote("우유 사기\n두유도", at, "Asia/Seoul", [])).toEqual({
    path: "inbox/2026-12-07-1432.md",
    content: "---\ncreated: 2026-12-07\nupdated: 2026-12-07\nstatus: active\n---\n\n# 우유 사기\n\n두유도\n",
  });
  expect(memoNote("한 줄", at, "Asia/Seoul", ["inbox/2026-12-07-1432.md"]).path).toBe("inbox/2026-12-07-1432-2.md");
  expect(memoNote("한 줄", at, "Asia/Seoul", []).content.endsWith("# 한 줄\n")).toBe(true);
  const long = "가".repeat(70);
  expect(memoNote(long, at, "Asia/Seoul", []).content).toContain(`# ${"가".repeat(60)}…\n\n${long}\n`);
  expect(memoNote("x", new Date("2026-12-07T15:05:00Z"), "Asia/Seoul", []).path).toBe("inbox/2026-12-08-0005.md"); // the next day there
});

test("a note's topic is where it is kept", () => {
  expect(topicOf("areas/health/fitness.md")).toBe("areas/health");
  expect(topicOf("resources/portfolio/a/b.md")).toBe("resources/portfolio");
  expect(topicOf("archive/projects/trip/plan.md")).toBe("archive/projects/trip");
  expect(topicOf("resources/sapporo.md")).toBe("resources/sapporo"); // a file of its own on a shelf
  expect(topicOf("resources/index.md")).toBe("resources");
  expect(topicOf("inbox/2026-12-07-1432.md")).toBe("inbox");
});

test("the library as a map: links between listed notes once a pair, topics named for their index note", () => {
  put("projects/jeju-trip/plan.md", "# 계획\n\n[돌아가기](index.md) [없는 노트](gone.md)\n");
  const g = noteGraph(dir);
  expect(g.links.map((l) => [...l].sort())).toEqual(expect.arrayContaining([
    ["areas/health/치과.md", "projects/jeju-trip/index.md"],
    ["projects/jeju-trip/index.md", "projects/jeju-trip/plan.md"],
  ]));
  expect(g.links).toHaveLength(2); // index ↔ plan once, nothing to gone.md
  const trip = g.topics.find((x) => x.id === "projects/jeju-trip");
  expect(trip).toMatchObject({ name: "제주 여행", count: 2, tags: ["jeju", "travel"] });
  expect(g.topics.find((x) => x.id === "areas/health")).toMatchObject({ name: "치과", count: 1 }); // no index note: its only note
  expect(g.topics.find((x) => x.id === "inbox")?.name).toBe(""); // a shelf: the app names it
});

test("a heading further down is not taken for the title's", () => {
  const n = parseNote("a/b.md", "intro\n\n# later\n");
  expect(n.title).toBe("later");
  expect(n.body).toBe("intro\n\n# later\n");
});
