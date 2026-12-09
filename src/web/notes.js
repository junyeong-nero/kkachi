// Kkachi Home's 노트 beyond the list (.impeccable/design-full.md, Notes), loaded after app.js and home.js
// and using their helpers: the notes by topic (the folder each is kept in, and their tags) and as a graph
// (their links, and the notes of a topic together); a topic or a tag as a page; and on a note's page its
// topic, its tags, its neighbours and 이 노트로 대화. The data: /api/notes/graph (src/notes.ts, noteGraph).
"use strict";

const SHELF_ORDER = ["projects", "areas", "resources", "inbox", "archive"];
const shelfKey = (path) => (SHELVES[path.split("/")[0]] ? path.split("/")[0] : "other");
const FOLDER_PATH = "folder";

// ---- the library: every note, its links and topics, read again at most once a minute ----
let library = null, libraryAt = 0, libraryLoading = null;
function loadLibrary(fresh = false) {
  if (library && !fresh && Date.now() - libraryAt < 60_000) return Promise.resolve(library);
  libraryLoading ??= fetch("/api/notes/graph").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((g) => {
    libraryLoading = null;
    if (!g) return library;
    libraryAt = Date.now();
    const byTopic = new Map(), near = new Map(g.notes.map((n) => [n.path, new Set()]));
    for (const n of g.notes) { byTopic.set(n.topic, [...(byTopic.get(n.topic) ?? []), n]); noteTitles.set(n.path, n.title); }
    for (const [a, b] of g.links) { near.get(a)?.add(b); near.get(b)?.add(a); }
    library = { ...g, byTopic, near, byPath: new Map(g.notes.map((n) => [n.path, n])), topic: new Map(g.topics.map((x) => [x.id, x])) };
    return library;
  });
  return libraryLoading;
}
const topicName = (x) => x.name || t(SHELVES[x.id] ?? x.id);

// ---- 노트's modes: 목록, 주제, 그래프, remembered on this device ----
const notesMode = () => localStorage.getItem("kkachi.notesMode") || "list";
function setNotesMode(mode) {
  localStorage.setItem("kkachi.notesMode", mode);
  $("tab-notes").dataset.mode = mode;
  libraryShown();
}
for (const input of document.querySelectorAll("input[name=notes-mode]")) {
  input.checked = input.value === notesMode();
  input.addEventListener("change", () => setNotesMode(input.value));
}
$("tab-notes").dataset.mode = notesMode();
// 노트 shown, or its mode changed: the topics or the graph, read again when old.
function libraryShown() {
  if (notesMode() === "list" || page() !== "notes") return;
  loadLibrary().then(() => { if (notesMode() === "topics") renderTopics(); else if (notesMode() === "graph") renderLibraryGraph(); });
}

// ---- 주제: the tags on more than one note, then each shelf's topics ----
let topicsDrawn = 0;
function renderTopics() {
  const box = $("notes-topics");
  if (!library) { box.replaceChildren(el("div", "loading", "불러오지 못했어요")); return; }
  if (topicsDrawn === libraryAt) return; // redrawing under a finger loses the tap
  topicsDrawn = libraryAt;
  const count = new Map();
  for (const tag of library.notes.flatMap((n) => n.tags)) count.set(tag, (count.get(tag) ?? 0) + 1);
  const tags = [...count].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const parts = [];
  if (tags.length) parts.push(text("h2", "", "태그"), tagRow(tags, "notes"));
  for (const shelf of SHELF_ORDER) {
    const here = library.topics.filter((x) => x.id.split("/")[0] === shelf);
    if (here.length) parts.push(text("h2", "", SHELVES[shelf]), groupOf(here.map((x) => topicRow(x))));
  }
  if (!parts.length) parts.push(el("div", "loading", "아직 노트가 없어요. 기억해 둘 것을 까치에게 말해 보세요"));
  box.replaceChildren(...parts);
}
// A topic in a list: one with a single note opens that note, one with more opens the topic.
function topicRow(x) {
  const notes = library.byTopic.get(x.id) ?? [], one = notes.length === 1;
  const sub = one ? day(x.updated) : t("노트 {n}개 · {day}", { n: x.count, day: day(x.updated) });
  return navRow(one ? NOTE_PATH : FOLDER_PATH, topicName(x), sub, () => (one ? openNote(notes[0].path) : openTopic(x.id)));
}
function tagRow(tags, from) {
  const row = el("div", "tag-row");
  for (const [tag, n] of tags) {
    const b = el("button", "chip"); b.type = "button";
    b.append(`#${tag}`);
    if (n) b.append(text("small", "", String(n)));
    b.addEventListener("click", () => openTag(tag, from));
    row.append(b);
  }
  return row;
}

// ---- a topic or a tag as a page: its notes, 이 주제로 대화, and its notes as a small graph ----
const openTag = (tag, from = page()) => openTopic(`#${tag}`, from);
function openTopic(id, from = page()) {
  openPage("topic", id, from);
  const body = $("devices-body");
  body.replaceChildren(backButton(), el("div", "loading", "불러오는 중…"));
  loadLibrary().then((L) => {
    if (page() !== "topic" || opened !== id) return; // another was opened meanwhile
    const tag = id.startsWith("#") ? id.slice(1) : null, x = tag ? null : L?.topic.get(id);
    const notes = !L ? [] : tag ? L.notes.filter((n) => n.tags.includes(tag)) : L.byTopic.get(id) ?? [];
    if (!notes.length) { body.replaceChildren(backButton(), text("h1", "", "주제를 열지 못했어요"), text("p", "lede", "옮겨졌거나 지워졌을 수 있어요.")); return; }
    const name = tag ? `#${tag}` : topicName(x);
    const back = Object.assign(() => openTopic(id, from), { word: name }); // a note opened here comes back here
    const shelves = [...new Set(notes.map((n) => t(shelfOf(n.path))))].join(", ");
    const parts = [backButton(), text("h1", "", name), text("p", "lede", t("{shelves} · 노트 {n}개", { shelves, n: notes.length }))];
    parts.push(actions(button(tag ? "이 태그로 대화" : "이 주제로 대화", () => startChatWith({ label: name, paths: notes.map((n) => n.path) }), "play primary")));
    const others = tag ? [] : x.tags.map((tg) => [tg, 0]);
    if (others.length) parts.push(tagRow(others, back));
    parts.push(groupOf(notes.map((n) => noteRow(n, tag ? `${t(shelfOf(n.path))} · ${day(n.updated)}` : day(n.updated), back))));
    if (notes.length > 2) { // two notes are a list (above), not a picture
      const keep = new Set(notes.map((n) => n.path));
      const box = el("div", "graph small");
      parts.push(text("h2", "", "연결된 노트"), box);
      requestAnimationFrame(() => drawGraph(box, notes.map((n) => ({ id: n.path, title: n.title })), edgesAmong(L, keep), { small: true, open: (p) => openNote(p, back) }));
    }
    body.replaceChildren(...parts);
  });
}

// ---- a note's page (openNote in app.js): 이 노트로 대화, its topic and tags; its neighbours as a graph ----
function noteTools(n, from) {
  const row = el("div", "note-tools");
  row.append(button("이 노트로 대화", () => startChatWith({ label: n.title, paths: [n.path] }), "play primary"));
  // 홈에 고정: a 핀 노트 widget for it (widgets/note.js), or 홈에서 빼기 when it is there
  const pin = button(isPinned(n.path) ? "홈에서 빼기" : "홈에 고정", () => {
    if (isPinned(n.path)) unpinNote(n.path); else pinNote(n.path);
    pin.textContent = t(isPinned(n.path) ? "홈에서 빼기" : "홈에 고정");
  });
  row.append(pin);
  const back = Object.assign(() => openNote(n.path, from), { word: short(n.title, 12) });
  loadLibrary().then((L) => {
    const x = L?.topic.get(n.topic);
    if (x && x.count > 1 && opened === n.path) {
      const b = el("button", "chip"); b.type = "button";
      b.textContent = `${topicName(x)} ›`; b.setAttribute("aria-label", t("주제: {name}", { name: topicName(x) }));
      b.addEventListener("click", () => openTopic(x.id, back));
      row.append(b);
    }
    if (n.tags?.length) row.append(...tagRow(n.tags.map((tg) => [tg, 0]), back).children);
  });
  return row;
}
function noteNeighbours(n, from) {
  const section = el("section", "near");
  section.hidden = true;
  loadLibrary().then((L) => {
    if (!L || opened !== n.path) return;
    const linked = [...(L.near.get(n.path) ?? [])];
    const sameTopic = (L.byTopic.get(n.topic) ?? []).map((x) => x.path).filter((p) => p !== n.path && !linked.includes(p)).slice(0, 8);
    const keep = new Set([n.path, ...linked.slice(0, 16), ...sameTopic]);
    if (keep.size < 2) return;
    const back = Object.assign(() => openNote(n.path, from), { word: short(n.title, 12) });
    if (keep.size < 4) { // one or two neighbours are a list, not a picture: those not already listed under it as linking here
      const rows = [...keep].filter((p) => p !== n.path && !n.backlinks.some((b) => b.path === p)).map((p) => L.byPath.get(p)).filter(Boolean);
      if (!rows.length) return;
      section.append(text("h2", "", "연결된 노트"), groupOf(rows.map((x) => noteRow(x, `${t(shelfOf(x.path))} · ${day(x.updated)}`, back))));
      section.hidden = false;
      return;
    }
    const box = el("div", "graph small");
    section.append(text("h2", "", "연결된 노트"), box);
    section.hidden = false;
    const nodes = [...keep].map((p) => ({ id: p, title: L.byPath.get(p)?.title ?? noteName(p) }));
    requestAnimationFrame(() => drawGraph(box, nodes, edgesAmong(L, keep, n.path), { small: true, center: n.path, open: (p) => (p === n.path ? null : openNote(p, back)) }));
  });
  return section;
}
const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

// ---- 그래프 ----
let graphDrawn = 0;
function renderLibraryGraph() {
  const box = $("notes-graph");
  if (!library) { box.replaceChildren(el("div", "loading", "불러오지 못했어요")); return; }
  if (graphDrawn === libraryAt) return;
  graphDrawn = libraryAt;
  const graph = el("div", "graph"), legend = el("div", "graph-legend");
  for (const s of SHELF_ORDER) {
    if (!library.notes.some((n) => shelfKey(n.path) === s)) continue;
    const i = el("i"); i.style.background = `var(--shelf-${s})`;
    const item = el("span"); item.append(i, t(SHELVES[s])); legend.append(item);
  }
  box.replaceChildren(graph, legend, text("p", "note", "노트를 누르면 열려요. 끌어서 옮기고, 두 손가락이나 휠로 확대해요."));
  const keep = new Set(library.notes.map((n) => n.path));
  drawGraph(graph, library.notes.map((n) => ({ id: n.path, title: n.title })), edgesAmong(library, keep), { open: (p) => openNote(p, "notes") });
}
// The lines among some notes: their links, and each topic's notes to its index note (or its newest).
function edgesAmong(L, keep, center = null) {
  const out = [], pairs = new Set();
  const add = (a, b, kind) => { const k = [a, b].sort().join("\0"); if (a !== b && keep.has(a) && keep.has(b) && !pairs.has(k)) { pairs.add(k); out.push({ a, b, kind }); } };
  for (const [a, b] of L.links) add(a, b, "link");
  for (const [id, notes] of L.byTopic) {
    if (id === "inbox" || notes.length < 2) continue;
    const head = center && notes.some((n) => n.path === center) ? center : (notes.find((n) => n.path === `${id}/index.md`) ?? notes[0]).path;
    for (const n of notes) add(head, n.path, "topic");
  }
  return out;
}

// Laid out by force (Fruchterman–Reingold), from a fixed spiral: the same notes land the same way each
// time. Linked notes pull together, notes near each other push apart (only near: pushed by all the
// others, a note without links flew far off and the rest shrank to a dot), and a pull to the middle
// keeps the notes without links round the rest.
function layout(nodes, edges, center) {
  const n = nodes.length, k = 44, at = new Map(nodes.map((d, i) => [d.id, i]));
  nodes.forEach((d, i) => { const a = i * 2.39996, r = k * 0.8 * Math.sqrt(i + 1); d.x = Math.cos(a) * r; d.y = Math.sin(a) * r; });
  const E = edges.map((e) => [at.get(e.a), at.get(e.b), e.kind === "link" ? 1 : 0.6]);
  const c = center ? at.get(center) : -1;
  const rounds = 300, far = (k * 4) ** 2, dx = new Float64Array(n), dy = new Float64Array(n);
  for (let r = 0; r < rounds; r++) {
    dx.fill(0); dy.fill(0);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      let x = nodes[i].x - nodes[j].x, y = nodes[i].y - nodes[j].y, d2 = x * x + y * y;
      if (d2 > far) continue;
      if (d2 < 0.01) { x = 0.1; y = 0.1 * (i - j); d2 = 0.01 + y * y; }
      const f = (k * k) / d2; // k²/d away, along the line between
      dx[i] += x * f; dy[i] += y * f; dx[j] -= x * f; dy[j] -= y * f;
    }
    for (const [a, b, w] of E) {
      const x = nodes[a].x - nodes[b].x, y = nodes[a].y - nodes[b].y, f = (Math.hypot(x, y) / k) * w; // d²/k together
      dx[a] -= x * f; dy[a] -= y * f; dx[b] += x * f; dy[b] += y * f;
    }
    const step = k * 2 * (1 - r / rounds) + 0.5;
    for (let i = 0; i < n; i++) {
      dx[i] -= nodes[i].x * 0.08; dy[i] -= nodes[i].y * 0.08;
      const d = Math.hypot(dx[i], dy[i]) || 1, m = Math.min(d, step);
      nodes[i].x += (dx[i] / d) * m; nodes[i].y += (dy[i] / d) * m;
    }
    if (c >= 0) { nodes[c].x = 0; nodes[c].y = 0; }
  }
  // The notes no line reaches are set out in rows under the rest. Left where the others pushed them, far out on
  // every side, they made the whole fit small: the linked notes were a knot in the middle of an empty box.
  const joined = new Set(E.flatMap(([a, b]) => [a, b])), loose = nodes.filter((_, i) => !joined.has(i));
  if (!loose.length || loose.length === n) return;
  const rest = nodes.filter((_, i) => joined.has(i)), xs = rest.map((d) => d.x);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), under = Math.max(...rest.map((d) => d.y)) + k * 1.5;
  const across = Math.max(4, Math.floor((x1 - x0) / k) + 1), left = (x0 + x1) / 2 - ((Math.min(across, loose.length) - 1) * k) / 2;
  loose.forEach((d, i) => { d.x = left + (i % across) * k; d.y = under + Math.floor(i / across) * k; });
}

const SVG_NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs = {}) => { const n = document.createElementNS(SVG_NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
// A graph in a box. Big (노트's 그래프): dragged to move, pinched or wheeled to zoom, the names of the most
// linked notes at first and the rest when near, a pointer over a note lights it and its lines. Small (a
// note's or a topic's): fitted, every name shown, the page scrolls through it. A tap opens a note.
function drawGraph(box, nodes, edges, { small = false, center = null, open }) {
  layout(nodes, edges, center);
  const deg = new Map();
  for (const e of edges) { deg.set(e.a, (deg.get(e.a) ?? 0) + 1); deg.set(e.b, (deg.get(e.b) ?? 0) + 1); }
  const svg = svgEl("svg", { role: "img", "aria-label": t("노트 {n}개와 그 사이의 연결", { n: nodes.length }) });
  const view = svgEl("g"), lines = svgEl("g"), dots = svgEl("g");
  const byId = new Map(nodes.map((d) => [d.id, d]));
  // named before zooming in: the six most linked (more would overlap at a phone's width)
  const hubs = new Set([...deg].filter(([, n]) => n >= 3).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id]) => id));
  for (const e of edges) {
    const a = byId.get(e.a), b = byId.get(e.b);
    e.el = svgEl("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: e.kind, "vector-effect": "non-scaling-stroke" });
    lines.append(e.el);
  }
  for (const d of nodes) {
    const links = deg.get(d.id) ?? 0;
    d.r = d.id === center ? 8 : Math.min(3.5 + Math.sqrt(links) * 1.7, 10);
    const g = svgEl("g", { class: `node s-${shelfKey(d.id)}${d.id === center ? " center" : ""}`, transform: `translate(${d.x} ${d.y})` });
    d.dot = svgEl("circle"); d.label = svgEl("text");
    d.label.textContent = short(d.title, small ? 12 : 16);
    d.wide = [...d.label.textContent].reduce((w, ch) => w + (ch > "\u2e7f" ? 12 : 7), 0); // about how wide its name is, at 12px
    g.append(d.dot, d.label);
    g.dataset.id = d.id;
    d.el = g; dots.append(g);
  }
  // the order names are given room in: the note itself, then the more linked first
  const ranked = [...nodes].sort((a, b) => (b.id === center) - (a.id === center) || (deg.get(b.id) ?? 0) - (deg.get(a.id) ?? 0));
  view.append(lines, dots); svg.append(view);
  box.replaceChildren(svg);

  // where the view is: moved by tx, ty and scaled by s; names keep their size on screen, and a dot is never
  // under 6px across. A name is shown when it is one to show now (the note itself and the six most linked; all
  // of them when near, or in a small graph) and runs into none shown already: under its dot, or over it when
  // another name is in the way there; with no room either way, the less linked waits for a closer look. Of the
  // two places it takes one that covers no other dot, when there is one.
  let s = 1, tx = 0, ty = 0, fitS = 1, moved = false, named = 0;
  const apply = () => {
    view.setAttribute("transform", `translate(${tx} ${ty}) scale(${s})`);
    dots.setAttribute("font-size", (12 / s).toFixed(2));
    if (s === named) return; // moved, not zoomed: the dots and names stay as they are
    named = s;
    const near = small || s > fitS * 1.8, taken = [];
    const meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    const dotsAt = nodes.map((d) => { const r = Math.max(d.r, 3 / s) * s; return [d.x * s - r, d.y * s - r, d.x * s + r, d.y * s + r]; });
    const clear = (at) => !taken.some((b) => meet(at, b)), open = (at) => clear(at) && !dotsAt.some((b) => meet(at, b));
    for (const d of ranked) {
      const r = Math.max(d.r, 3 / s), x = d.x * s - d.wide / 2 - 3, x1 = x + d.wide + 6; // its name on screen is 12px tall
      const under = [x, (d.y + r) * s + 2, x1, (d.y + r) * s + 17], over = [x, (d.y - r) * s - 17, x1, (d.y - r) * s - 2];
      const at = !(near || hubs.has(d.id) || d.id === center) ? null : [under, over].find(open) ?? [under, over].find(clear) ?? null;
      if (at) taken.push(at);
      d.dot.setAttribute("r", r.toFixed(2));
      d.label.setAttribute("y", (at === over ? -r - 5 / s : r + 13 / s).toFixed(2));
      d.el.classList.toggle("named", !!at);
    }
  };
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const xs = nodes.map((d) => d.x), ys = nodes.map((d) => d.y), pad = 36;
    const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad + 12;
    s = fitS = Math.min(w / (x1 - x0), h / (y1 - y0), small ? 1.6 : 2);
    tx = w / 2 - ((x0 + x1) / 2) * s; ty = h / 2 - ((y0 + y1) / 2) * s;
    apply();
  };
  fit();
  new ResizeObserver(() => { if (!moved) fit(); }).observe(box);

  // a pointer over a note: it and its lines lit, the rest faint
  const light = (id) => {
    svg.classList.toggle("focus", !!id);
    for (const d of nodes) d.el.classList.toggle("on", !!id && d.id === id);
    for (const e of edges) {
      const on = !!id && (e.a === id || e.b === id);
      e.el.classList.toggle("on", on);
      if (on) byId.get(e.a === id ? e.b : e.a).el.classList.add("on");
    }
  };
  svg.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") light(e.target.closest?.(".node")?.dataset.id ?? null); });
  svg.addEventListener("pointerleave", () => light(null));

  const pts = new Map();
  let downOn = null, travel = 0, pinch = null;
  const local = (e) => { const b = svg.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const zoomAt = (p, to) => {
    const next = Math.min(Math.max(to, fitS * 0.5), fitS * 6);
    tx = p.x - ((p.x - tx) * next) / s; ty = p.y - ((p.y - ty) * next) / s; s = next;
    moved = true; apply();
  };
  // the note at a point: the nearest dot within a fingertip (22px), since a dot is a few pixels across
  const noteAt = (p) => nodes.reduce((best, d) => { const far = Math.hypot(d.x * s + tx - p.x, d.y * s + ty - p.y); return far < best.far ? { far, id: d.id } : best; }, { far: 22, id: null }).id;
  svg.addEventListener("pointerdown", (e) => {
    downOn = noteAt(local(e)); travel = 0;
    if (small) return;
    svg.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, local(e));
    if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s }; }
  });
  svg.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    const p = local(e), last = pts.get(e.pointerId);
    pts.set(e.pointerId, p);
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      zoomAt({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, pinch.s * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.d));
      travel = Infinity;
    } else if (pts.size === 1) {
      tx += p.x - last.x; ty += p.y - last.y; travel += Math.abs(p.x - last.x) + Math.abs(p.y - last.y);
      if (travel > 6) { moved = true; apply(); }
    }
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (e.type === "pointerup" && !pts.size && travel <= 6 && downOn) open(downOn);
    if (!pts.size) downOn = null;
  };
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", up);
  if (small) return;
  svg.addEventListener("wheel", (e) => { e.preventDefault(); zoomAt(local(e), s * Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  const again = iconButton("fit_screen", "전체 보기", () => { moved = false; fit(); });
  again.classList.add("fit");
  box.append(again);
}
