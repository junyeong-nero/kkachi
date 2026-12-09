// 핀 노트: one note kept on 홈, its title and its first lines; a tap opens it. Pinned from the note's page
// (홈에 고정, notes.js), as many as wanted, each its own widget. The first widget in a file of its own:
// how one is made is in docs/widgets.md.
"use strict";

const PIN_PATH = "keep"; // a push pin (Material Symbols' name for it)

// A note's Markdown as a few plain lines: no headings' marks, links as their words, tables' cells apart.
const plainLines = (md) => md.split("\n")
  .map((l) => l.replace(/^\s*#+\s*/, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|__|`/g, "").replace(/^\s*[-*>]\s+/, "· ").replace(/^\|?\s*:?-{2,}.*$/, "").replace(/\s*\|\s*/g, "  ").trim())
  .filter(Boolean);

const pinId = (path) => `note:${path}`;
const isPinned = (path) => dashLayout().some((x) => x.id === pinId(path));
function pinNote(path) {
  addToDash({ id: pinId(path), type: "note", size: "wide", config: { path } });
  toast("홈에 고정했어요");
}
function unpinNote(path) {
  saveDash(dashLayout().filter((x) => x.id !== pinId(path)));
  drawDash();
  toast("홈에서 뺐어요");
}

registerWidget({
  id: "note", name: "핀 노트", note: "노트 하나를 홈에 두고 첫 줄들을 봐요. 노트 화면의 홈에 고정으로 더해요", icon: PIN_PATH,
  sizes: ["wide", "large", "small"], multi: true,
  options: { view: { name: "보기", choices: { body: "본문", outline: "목차" }, sizes: ["wide", "large"] } },
  add: { label: "노트 고르기", go: () => showTab("notes") },
  // false: no such note now (404), which is not the same as one that could not be read (null)
  load: ({ path }) => (path ? fetch(`/api/note?path=${encodeURIComponent(path)}`).then((r) => (r.ok ? r.json() : r.status === 404 ? false : null)) : Promise.resolve(null)),
  render(size, item) {
    const path = item.config?.path, n = path ? dash.items[item.id] : null;
    if (!path) return { key: "none", body: [wLabel("note"), wFill(), wText("w-sub", "노트를 고르면 여기 보여요")] }; // its preview in 위젯 추가
    if (n === undefined) return { key: "loading", body: [wLabel("note", noteName(path)), wText("w-sub w-empty", "불러오는 중…")] };
    if (n === false) return { key: "gone", body: [wLabel("note"), wText("w-sub w-empty", "노트를 열지 못했어요. 옮겨졌거나 지워졌을 수 있어요")] };
    if (!n) return failed("note");
    const open = () => openNote(path, "home"), key = [n.title, n.updated, n.body.length, size];
    const head = [wLabel("note", `${t(shelfOf(path))} · ${day(n.updated)}`), wText("w-mid w-clip", n.title)];
    if (size === "small") return { key, open, body: [...head, wFill()] };
    // 목차: its headings under the title, the smaller ones set in; a note without any shows its first lines
    const heads = n.body.split("\n").filter((l) => /^#{2,3}\s/.test(l));
    if (optionOf(item, "view") === "outline" && heads.length) {
      return { key, open, body: [...head, wList(heads.slice(0, size === "large" ? 9 : 2).map((l) => text("div", l.startsWith("###") ? "w-sub w-sub-head" : "", plainLines(l)[0] ?? "")))] };
    }
    const lines = el("div", "w-excerpt w-fill");
    lines.style.setProperty("--lines", size === "large" ? 11 : 3);
    lines.textContent = plainLines(n.body).slice(0, 14).join("\n");
    return { key, open, body: [...head, lines] };
  },
});
