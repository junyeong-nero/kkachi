// Kkachi Home's 홈 (.impeccable/design-full.md, 홈): the first screen, loaded after app.js and using its
// helpers. First what matters most and cannot be moved: a box that starts a new conversation (typed,
// spoken, with photos), kept at the top while 홈 scrolls, and the conversation going on and the earlier
// ones (apart from starting one). Then widgets on a grid, as on an iPhone's home screen: two cells across on a phone, three or four
// as the grid is wider (an iPad, a computer; index.html);
// a widget is small (one cell), wide (two across) or large (two by two). Which ones, their sizes and their
// order are kept on this device. One held down (or right-clicked) lifts with a menu: its sizes, 위젯 편집
// (its size and how it lays out what it shows), 홈 편집, 위젯 제거; held and moved on, it is dragged in 홈 편집. How everything looks is the theme's (외형). In 홈 편집 (or with the edit button) they shake: dragged
// to move, tapped to edit, − takes one off, the corner button changes its size, + opens 위젯 추가.
"use strict";

const SIZES = { small: "작게", wide: "넓게", large: "크게" };
const ICONS = {
  clock: "schedule", weather: "partly_cloudy_day", calendar: "calendar_month", chat: "chat_bubble", memo: "edit_note",
  devices: "smartphone", notes: "description", projects: "folder", inbox: "inbox", place: "location_on",
}; // Material Symbols' names (symbols.js)
// ---- the widgets (docs/widgets.md): each is one registerWidget({...}); the built-in ones are below, others
// in widgets/*.js, loaded after this file and before 홈 is drawn.
//   id, name and note (위젯 추가), icon (its label's path), sizes (the first is the default),
//   needs: shared data it shows (keys of SOURCES), read once for all the widgets that need it,
//   load(config): data of its own, read for each placed one (dash.items[its id]),
//   multi: more than one on 홈, each with its config; add: { label, go } in 위젯 추가 when adding needs a choice,
//   render(size, item) → { key (redrawn when it changes), body, open (a tap), cls },
//   options: { key: { name, choices: { value: words }, sizes } }: how it lays out what it shows, chosen in 위젯 편집
//     at the sizes listed (all when none are), kept in item.config (the first choice is the default),
//   settings() → what it needs set, as a part of 설정 › 위젯.
const WIDGETS = {};
function registerWidget(w) { WIDGETS[w.id] = w; }
const SOURCES = { notes: ["/api/notes", (r) => r?.notes ?? null], weather: ["/api/weather", (r) => r], calendar: ["/api/calendar", (r) => r] };
const DEFAULT_DASH = [["clock", "small"], ["weather", "small"], ["calendar", "wide"], ["devices", "small"], ["notes", "small"], ["projects", "wide"]];

// 홈's widgets in order, each { id (this one), type, size, config }, kept on this device. The older form,
// [type, size], is read as it was; a type no longer known is left out.
function dashLayout() {
  try {
    const l = JSON.parse(localStorage.getItem("kkachi.dash"));
    if (Array.isArray(l)) {
      const items = l.map((x) => (Array.isArray(x) ? { id: x[0], type: x[0], size: x[1] } : x));
      return items.filter((x, i) => WIDGETS[x.type]?.sizes.includes(x.size) && items.findIndex((y) => y.id === x.id) === i);
    }
  } catch {}
  return DEFAULT_DASH.map(([type, size]) => ({ id: type, type, size }));
}
const saveDash = (l) => localStorage.setItem("kkachi.dash", JSON.stringify(l));
// What a placed widget has chosen for one of its options (item.config), or the first choice.
function optionOf(item, key) {
  const choices = Object.keys(WIDGETS[item.type].options?.[key]?.choices ?? {});
  return choices.includes(item.config?.[key]) ? item.config[key] : choices[0];
}
function addToDash(item) { saveDash([item, ...dashLayout().filter((x) => x.id !== item.id)]); drawDash(); loadDash(); }
// One placed widget changed (its size or options), and drawn again where it is.
function changeItem(id, change) {
  let item = null;
  saveDash(dashLayout().map((x) => (x.id === id ? (item = change(x)) : x)));
  const old = $("dash-grid")?.querySelector(`:scope > .w[data-id="${CSS.escape(id)}"]`);
  if (old && item) { const n = tile(item); old.replaceWith(n); fillTile(n); }
  return item;
}
// Taken off at once, with 되돌리기 for a moment: back where it was, as it was set.
function removeItem(id) {
  const was = dashLayout();
  saveDash(was.filter((x) => x.id !== id));
  $("dash-grid")?.querySelector(`:scope > .w[data-id="${CSS.escape(id)}"]`)?.remove();
  toast("위젯을 뺐어요", () => { saveDash(was); drawDash(); loadDash(); });
}

// What the widgets show: undefined while loading, null when it could not be read. items: each placed
// widget's own data, by its id.
const dash = { notes: undefined, chats: undefined, weather: undefined, calendar: undefined, items: {} };
let dashEditing = false, dashLoaded = 0, swallowClick = false;

function showDash() {
  tab = "home"; opened = null; document.body.dataset.view = "home";
  if (!$("dash-grid")) drawDash();
  loadDash(); fillDash(); markCurrent();
}

// fresh: 홈 pulled down to refresh, so the server reads anew what is more than a minute old (the weather, the
// calendar). Settles when everything has been read.
async function loadDash(fresh = false) {
  const items = dashLayout(), needs = new Set(items.flatMap((x) => WIDGETS[x.type].needs ?? []));
  const get = (url) => fetch(fresh ? `${url}${url.includes("?") ? "&" : "?"}fresh=1` : url).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  dashLoaded = Date.now();
  const jobs = [get("/api/conversations").then((r) => (dash.chats = r))]; // the top of 홈
  for (const name of needs) { const [url, pick] = SOURCES[name]; jobs.push(get(url).then((r) => (dash[name] = pick(r)))); }
  for (const x of items) { const w = WIDGETS[x.type]; if (w.load) jobs.push(w.load(x.config ?? {}).catch(() => null).then((d) => (dash.items[x.id] = d))); }
  for (const j of jobs) j.then(() => { fillDash(); if (page() === "weather") renderWeatherPage(); if (page() === "calendar") renderCalendarPage(); });
  return Promise.allSettled(jobs);
}

// ---- 당겨서 새로고침: 홈 pulled down from its top by a finger, as on an iPhone. The page follows the finger with
// growing resistance, and above it a spinner's ticks come in one by one, clockwise from the top; past the point
// where letting go refreshes, the spinner swells a little (and a phone that can ticks). Let go there and the
// page springs back to rest just below the spinner, which turns while 홈 is read again (the weather and the
// calendar asked for anew); then it shrinks away and the page springs home. Let go before, and it just springs
// home. Not while the widgets shake, with the keyboard up or over a sheet.
const PTR_AT = 64, PTR_REST = 52, PTR_MAX = 128; // letting go past PTR_AT refreshes; it rests at PTR_REST; it goes no further than PTR_MAX
const ptrSpinner = el("div", "ptr", `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) =>
  `<line x1="12" y1="2.6" x2="12" y2="6.8" transform="rotate(${i * 30} 12 12)" style="--i: ${i}; --o: ${(1 - ((12 - i) % 12) * 0.07).toFixed(2)}"/>`).join("")}</svg>`);
const ptrSaid = el("span", "sr-only");
ptrSpinner.setAttribute("aria-hidden", "true"); ptrSaid.setAttribute("aria-live", "polite");
$("dash").prepend(ptrSpinner, ptrSaid);
const ptr = { state: "idle", x: 0, y: 0, pull: 0, past: false }; // idle, ready (touched at the top), pulling, refreshing
const rubber = (d) => PTR_MAX * (1 - Math.exp(-d / (PTR_MAX * 1.35))); // the further, the harder
function pullTo(y, settle = false) {
  ptr.pull = y;
  const body = $("dash-body"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const move = !settle ? "none" : still ? "transform 1ms" : y ? "transform 520ms cubic-bezier(.3, 1.3, .5, 1)" : "transform 460ms cubic-bezier(.32, .72, 0, 1)";
  for (const n of [body, ptrSpinner]) n.style.transition = move;
  body.style.transform = y ? `translateY(${y}px)` : "";
  ptrSpinner.style.transform = `translateY(${Math.max(0, y / 2 - 15)}px)`; // in the middle of the gap
  ptrSpinner.style.setProperty("--p", Math.min(1, y / PTR_AT).toFixed(3));
  const past = y >= PTR_AT;
  if (settle || past === ptr.past) return;
  ptr.past = past;
  if (!past) return;
  navigator.vibrate?.(8);
  if (!still) ptrSpinner.firstChild.animate([{ scale: 1 }, { scale: 1.24, offset: 0.4 }, { scale: 1 }], { duration: 360, easing: "cubic-bezier(.3, 1.5, .5, 1)" });
}
async function refreshDash() {
  ptr.state = "refreshing";
  pullTo(PTR_REST, true);
  ptrSpinner.classList.add("spin");
  const started = performance.now();
  await Promise.allSettled([loadDash(true), loadDevices()]);
  await new Promise((done) => setTimeout(done, Math.max(0, 700 - (performance.now() - started)))); // seen turning, not flashed
  const failed = dash.chats === null; // the server did not answer
  ptrSpinner.classList.add("done");
  pullTo(0, true);
  ptrSaid.textContent = t(failed ? "새로고침하지 못했어요" : "홈을 새로 불러왔어요");
  if (failed) couldNot("새로고침하지 못했어요", reach === "down" ? null : { status: 502 }, refreshDash); // home did not answer, or answered (its devices came) without this
  setTimeout(() => { ptrSpinner.classList.remove("spin", "done"); ptr.state = "idle"; }, 480);
}
{
  const pane = $("dash");
  pane.addEventListener("touchstart", (e) => {
    if (ptr.state !== "idle" || dashEditing || e.touches.length !== 1 || pane.scrollTop > 0 || document.body.classList.contains("kb") || document.querySelector("dialog[open]")) return;
    ptr.state = "ready"; ptr.x = e.touches[0].clientX; ptr.y = e.touches[0].clientY;
  }, { passive: true });
  pane.addEventListener("touchmove", (e) => {
    if (ptr.state !== "idle" && (dashEditing || document.querySelector("dialog[open]"))) return letGo(e); // a widget held, then moved
    const touch = e.touches[0];
    if (ptr.state === "ready") { // decided at the first move: the browser scrolls if that one is not stopped
      const dx = touch.clientX - ptr.x, dy = touch.clientY - ptr.y;
      if (dy <= 0 || Math.abs(dx) > dy || pane.scrollTop > 0) { ptr.state = "idle"; return; } // a scroll, or sideways
      ptr.state = "pulling"; ptr.past = false;
    }
    if (ptr.state !== "pulling") return;
    e.preventDefault(); // drawn down, not scrolled (nor bounced)
    pullTo(rubber(Math.max(0, touch.clientY - ptr.y)));
  }, { passive: false });
  const letGo = (e) => {
    if (ptr.state === "ready") ptr.state = "idle";
    if (ptr.state !== "pulling") return;
    if (ptr.pull >= PTR_AT && e.type === "touchend") { refreshDash(); return; }
    ptr.state = "idle";
    pullTo(0, true);
  };
  pane.addEventListener("touchend", letGo);
  pane.addEventListener("touchcancel", letGo);
}

// ---- drawing: the bar over the grid, the grid, and each widget's content ----
function drawDash() {
  const grid = el("div", "dash-grid");
  grid.id = "dash-grid";
  for (const item of dashLayout()) grid.append(tile(item));
  const fit = el("div", "dash-fit");
  fit.append(grid);
  // the top: the ask box and the conversations, one over the other; side by side on a wide screen (index.html).
  // In 홈 편집 a − takes it off, as a widget's does; 위젯 추가 puts it back.
  const resume = el("div", "group resume"), dock = el("div", "ask-dock"), top = el("div", "dash-top");
  const off = el("button", "w-remove top-remove", `<i>${icon("remove")}</i>`);
  off.type = "button"; off.setAttribute("aria-label", t("대화 빼기"));
  off.addEventListener("click", () => { showTop(false); toast("대화를 뺐어요", () => showTop(true)); });
  resume.id = "dash-resume";
  dock.append(askBox ??= makeAskBox(), off);
  top.append(dock, resume);
  top.hidden = !topShown();
  $("dash-body").replaceChildren(el("div", "main-top"), top, fit);
  drawDashTop();
  fillDash();
}
// 홈's top (the ask box and the conversations) is kept or taken off on this device, as the widgets are.
const topShown = () => localStorage.getItem("kkachi.dashTop") !== "off";
function showTop(on) {
  if (on) localStorage.removeItem("kkachi.dashTop"); else localStorage.setItem("kkachi.dashTop", "off");
  const top = $("dash-body").querySelector(".dash-top");
  if (top) top.hidden = !on;
}

// ---- the top of 홈: a new conversation, the one going on ----
let askBox = null, topDrawn = "";
const MIC_PATH = "mic";
const EDIT_PATH = "edit_square"; // a square and a pen: 홈 편집
const GEAR_PATH = "settings";
const PHOTO_PATH = "photo_camera";
function makeAskBox() {
  const form = el("form", "ask"), area = el("textarea"), tools = el("div", "ask-tools");
  // photos, as in the conversation's text box: picked or taken, waiting above the words until sent
  const photos = [], shelf = el("div", "ask-photos");
  const pick = el("label", "ask-photo", `<input type="file" accept="image/*" multiple>${icon(PHOTO_PATH)}`);
  pick.setAttribute("aria-label", t("사진 첨부: 찍거나 골라서 물어보세요"));
  const showPhotos = () => { shelf.replaceChildren(...photoThumbs(photos, showPhotos)); grow(); };
  pick.querySelector("input").addEventListener("change", async (e) => { await takePhotos(e.target, photos); showPhotos(); });
  area.rows = 1; area.placeholder = t("까치에게 새로 물어보기"); area.setAttribute("aria-label", t("새 대화로 물어보기")); area.enterKeyHint = "send";
  const speak = el("button", "ask-mic", icon(MIC_PATH)), go = el("button", "ask-send", icon("arrow_upward"));
  speak.type = "button"; speak.setAttribute("aria-label", t("말로 새 대화 시작"));
  go.type = "submit"; go.setAttribute("aria-label", t("새 대화로 보내기")); go.disabled = true;
  const grow = () => { area.style.height = "auto"; area.style.height = `${Math.min(area.scrollHeight, 168)}px`; go.disabled = !area.value.trim() && !photos.length; };
  area.addEventListener("input", grow);
  area.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); form.requestSubmit(); } });
  const ask = async () => {
    const words = area.value.trim();
    if ((!words && !photos.length) || go.disabled) return;
    if (readAloud()) audioOut(); // this tap is the gesture iOS needs before the reply is read aloud
    go.disabled = true;
    if (await freshConversation(ask)) {
      const images = photos.splice(0);
      area.value = ""; showPhotos(); area.blur(); showChat(); ready(); sendMessage(words, images);
    } else go.disabled = false;
  };
  form.addEventListener("submit", (e) => { e.preventDefault(); ask(); });
  // Spoken: the mic opens now, in this tap (iOS wants it), and the new conversation opens around it; what
  // is heard lands in its text box to check before sending, as in the conversation.
  speak.addEventListener("pointerdown", async (e) => {
    e.preventDefault();
    const typed = area.value.trim();
    startRecording();
    if (!(await freshConversation())) return;
    if (typed) { addToDraft(typed); area.value = ""; }
    if (photos.length) { attached.push(...photos.splice(0)); renderAttachments(); }
    showPhotos();
    showChat();
  });
  speak.addEventListener("contextmenu", (e) => e.preventDefault());
  tools.append(pick, speak, go);
  form.append(shelf, area, tools);
  return form;
}
// 대화 has the same box over its list, kept at its top as 홈's is: a new conversation from there too.
$("chats-ask").append(makeAskBox());
const chev = () => el("span", "chev", icon("chevron_right"));
function navRow(path, name, sub, go) {
  const b = el("button", "device item nav", '<span><span class="name"></span><span class="sub"></span></span>');
  b.type = "button";
  b.querySelector(".name").textContent = name;
  b.querySelector(".sub").textContent = sub;
  b.prepend(el("span", "pic", icon(path)));
  b.append(chev());
  b.addEventListener("click", go);
  return b;
}
function fillTop() {
  const c = dash.chats;
  const key = JSON.stringify([c, LANG]);
  if (key === topDrawn) return;
  topDrawn = key;
  // the conversation going on, and the earlier ones: never the same tap as starting one
  const rows = [];
  const now = c?.list.find((x) => x.id === c.current);
  if (now) rows.push(navRow(ICONS.chat, now.title, t("이어서 말하기 · {when}", { when: clock(now.t) }), () => showChat()));
  if (c?.list.length) rows.push(navRow("history", t("지난 대화"), t("{n}개", { n: c.list.length }), () => showTab("chats")));
  $("dash-resume").replaceChildren(...rows);
  $("dash-resume").hidden = !rows.length;
}
function drawDashTop() {
  const top = $("dash-body").querySelector(".main-top");
  if (dashEditing) top.replaceChildren(iconButton("add", "위젯 추가", openGallery), text("h1", "", "홈"), button("완료", () => editDash(false), "play primary"));
  else { // 편집 in words, as the other pages' buttons are: the square and pen is a new chat in other apps
    const edit = button("편집", () => editDash(true));
    edit.setAttribute("aria-label", t("홈 편집"));
    top.replaceChildren(text("h1", "", "홈"), edit, iconButton(GEAR_PATH, "설정", () => openPage("settings")));
  }
}
function editDash(on) {
  dashEditing = on;
  $("dash").classList.toggle("editing", on);
  drawDashTop();
}
// Tapping between the widgets while they shake ends it, as on an iPhone. The click that ends a hold is not a tap.
$("dash").addEventListener("pointerdown", () => (swallowClick = false), true);
$("dash").addEventListener("click", (e) => {
  if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); return; }
  if (dashEditing && !e.target.closest(".w, .main-top, .top-remove")) editDash(false);
}, true);

// A placed widget (or its preview in 위젯 추가): the item it shows is kept on the element.
function tile(item, preview = false) {
  const { id, type, size } = item, w = el("section", `w w-${size}`), name = t(WIDGETS[type].name);
  w.item = item; w.dataset.id = id; w.dataset.type = type; w.dataset.size = size;
  w.setAttribute("aria-label", name);
  w.append(el("div", "w-in"));
  if (preview) return w;
  const remove = el("button", "w-remove", `<i>${icon("remove")}</i>`);
  remove.type = "button"; remove.setAttribute("aria-label", t("{name} 빼기", { name }));
  remove.addEventListener("click", () => removeItem(id));
  w.append(remove);
  const sizes = WIDGETS[type].sizes;
  if (sizes.length > 1) {
    const next = sizes[(sizes.indexOf(size) + 1) % sizes.length];
    const resize = el("button", "w-size", `<i>${icon("open_in_full")}</i>`);
    resize.type = "button"; resize.setAttribute("aria-label", t("{name} 크기: {size}. 누르면 {next}", { name, size: t(SIZES[size]), next: t(SIZES[next]) }));
    resize.addEventListener("click", () => changeItem(id, (x) => ({ ...x, size: next })));
    w.append(resize);
  }
  press(w);
  return w;
}

function fillDash() {
  if (!["home", "widgets"].includes(page()) && !document.querySelector("dialog.looker")) return; // 홈, 위젯 추가, or the previews in 테마 고르기 (looks.js)
  if ($("dash-resume")) fillTop();
  for (const w of document.querySelectorAll("#dash-grid > .w, .gallery-item .w, .look-screen .w")) fillTile(w);
}
function fillTile(w) {
  const item = w.item, r = WIDGETS[item.type].render(item.size, item);
  const size = item.size;
  const key = JSON.stringify([size, item.config ?? null, r.key]); // what it has chosen to show, too
  if (w.dataset.key === key) return; // redrawing under a finger loses the tap
  w.dataset.key = key;
  const inner = w.querySelector(".w-in");
  inner.className = r.cls ? `w-in ${r.cls}` : "w-in";
  inner.replaceChildren(...r.body);
  if (r.open) { inner.setAttribute("role", "button"); inner.tabIndex = 0; } else { inner.removeAttribute("role"); inner.removeAttribute("tabindex"); }
  inner.onclick = r.open ? (e) => { if (!dashEditing && !e.target.closest("button, textarea, input, a")) r.open(); } : null;
  inner.onkeydown = r.open ? (e) => { if ((e.key === "Enter" || e.key === " ") && e.target === inner) { e.preventDefault(); r.open(); } } : null;
}
setInterval(() => {
  if (page() !== "home" || document.visibilityState !== "visible") return;
  fillDash(); // the clock
  if (Date.now() - dashLoaded > 10 * 60_000) loadDash(); // weather and calendar are read again on the server's own schedule
}, 10_000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && page() === "home") { loadDash(); fillDash(); } });

// ---- holding, dragging ----
// The pointer, or its touch, among an event's (start: where it went down, its pointerId and touch identifier).
// A touch is followed by its touch events too: they keep going to the widget first touched, while its
// pointer may be cancelled once the menu covers it.
const pointOf = (e, start) => (e.pointerId === start.id ? e : [...(e.changedTouches ?? [])].find((x) => x.identifier === start.touch));
function press(w) {
  let timer = 0, start = null, drag = null, dragged = false, touch;
  w.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (e.button !== 0 || e.target.closest(".w-remove, .w-size") || (!dashEditing && e.target.closest("textarea, input"))) return;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType === "touch" ? touch : undefined };
    if (!dashEditing) timer = setTimeout(() => { timer = 0; const s = start; start = null; swallowClick = true; navigator.vibrate?.(10); openHold(w); if (holder?.open) held(s); }, 500);
  });
  w.addEventListener("touchstart", (e) => { touch = e.changedTouches[0].identifier; if (start) start.touch = touch; }, { passive: true }); // after pointerdown, or before
  // Held, it lifts with its menu; moved on without letting go, past a few pixels, the menu goes, 홈 is
  // edited and the widget follows, as on an iPhone. Let go first, the menu stays. Followed on the document:
  // the menu covers the finger.
  const held = (s) => {
    const move = (e) => {
      const p = pointOf(e, s);
      if (!p) return;
      if (!holder.open) return off(); // closed another way (Esc)
      if (e.type === "touchmove") e.preventDefault(); // nor scrolled
      if (Math.hypot(p.clientX - s.x, p.clientY - s.y) <= 10) return;
      off(); holder.close(); editDash(true);
      drag = dragged = true; dragging(w, p, s, () => (drag = false));
    };
    const up = (e) => { if (pointOf(e, s) && !(e.type === "pointercancel" && s.touch !== undefined)) off(); };
    const on = [["pointermove", move], ["touchmove", move], ["pointerup", up], ["pointercancel", up], ["touchend", up], ["touchcancel", up]];
    const off = () => { for (const [type, f] of on) document.removeEventListener(type, f, true); };
    for (const [type, f] of on) document.addEventListener(type, f, { capture: true, passive: false });
  };
  // while they shake, a tap (not a drag) opens 위젯 편집, as on an iPhone
  w.addEventListener("click", (e) => { if (dashEditing && !dragged && !e.target.closest("button")) openWidgetEdit(w.item.id); });
  w.addEventListener("pointermove", (e) => {
    if (!start || drag || e.pointerId !== start.id) return; // dragged, dragging() follows the pointer itself
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (timer) { if (moved > 8) { clearTimeout(timer); timer = 0; start = null; } return; } // a scroll, not a hold
    if (dashEditing && moved > 6) { drag = dragged = true; dragging(w, e, start, () => (drag = false)); }
  });
  const end = () => { clearTimeout(timer); timer = 0; start = null; };
  w.addEventListener("pointerup", end);
  w.addEventListener("pointercancel", end);
  w.addEventListener("touchmove", (e) => { if (dashEditing) e.preventDefault(); }, { passive: false }); // while they shake, a finger moves a widget, not the page
  w.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!dashEditing && !e.target.closest("textarea, input")) { clearTimeout(timer); timer = 0; start = null; openHold(w); } }); // a right click, or a menu key
}

// ---- held down: the widget lifts over 홈, blurred behind, with a menu as on an iPhone (its sizes, 위젯 편집,
// 홈 편집, 위젯 제거); 위젯 편집 is a sheet with the widget as it will look, its size and how it lays out what it
// shows (its options). Both are one <dialog>: the rest is out of reach and Esc closes it. ----
const SIZE_PATH = { small: "crop_square", wide: "rectangle", large: "crop_square" }; // small's square drawn smaller (index.html)
const INFO_PATH = "info";
const REMOVE_PATH = "do_not_disturb_on";
let holder = null;
function holdLayer(kind, label) {
  if (!holder) {
    holder = el("dialog", "hold");
    let armed = false; // the finger that held the widget lifts over this: not a tap outside
    holder.addEventListener("pointerdown", (e) => (armed = e.target === holder));
    holder.addEventListener("click", (e) => { if (armed && e.target === holder) holder.close(); armed = false; });
    holder.addEventListener("close", () => { // comes a moment later: 위젯 편집 may be open in it again by then
      if (holder.open) return;
      holder.replaceChildren();
      if (holder.back?.isConnected) holder.back.focus({ preventScroll: true });
    });
    document.body.append(holder);
  }
  if (holder.open) holder.close();
  holder.className = `hold ${kind}`;
  holder.setAttribute("aria-label", label);
  holder.back = document.activeElement;
  return holder;
}
// Held down, a thing lifts where it is over the page blurred behind, with a menu under it (or over it): a widget
// (openHold), a conversation in 대화 (app.js). entries: each [its words, its icon, what it does, its class];
// first(d): what the menu starts with.
function liftMenu(node, name, entries, first = () => []) {
  const r = node.getBoundingClientRect(), d = holdLayer("held", name);
  const ghost = node.cloneNode(true), menu = el("div", "hold-menu");
  ghost.classList.add("ghost"); ghost.inert = true;
  Object.assign(ghost.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", name);
  menu.append(...first(d), ...entries.map(([words, path, go, cls = ""]) => {
    const b = el("button", cls, icon(path));
    b.type = "button"; b.setAttribute("role", "menuitem");
    b.prepend(text("span", "", words));
    b.addEventListener("click", () => { d.close(); go(); });
    return b;
  }));
  d.replaceChildren(ghost, menu);
  d.showModal();
  // the menu under the widget, or over it; a widget too tall for either moves up to make room. It lines up
  // with the widget's nearer edge (its size before it grows in).
  const m = { width: menu.offsetWidth, height: menu.offsetHeight }, gap = 10, pad = 12;
  const right = r.left + r.width / 2 > innerWidth / 2;
  let top = r.top, menuTop = r.bottom + gap;
  if (menuTop + m.height > innerHeight - pad) {
    if (r.top - gap - m.height >= pad) menuTop = r.top - gap - m.height;
    else { top = Math.max(pad, innerHeight - pad - m.height - gap - r.height); menuTop = Math.min(top + r.height + gap, innerHeight - pad - m.height); }
  }
  menu.style.top = `${menuTop}px`;
  menu.style.left = `${Math.min(Math.max(pad, right ? r.right - m.width : r.left), innerWidth - pad - m.width)}px`;
  menu.style.transformOrigin = `${menuTop < top ? "bottom" : "top"} ${right ? "right" : "left"}`;
  requestAnimationFrame(() => (ghost.style.translate = `0 ${top - r.top}px`));
}
function openHold(w) {
  if (dashEditing || !w.isConnected) return;
  const item = w.item, sizes = Object.keys(SIZES).filter((s) => WIDGETS[item.type].sizes.includes(s));
  liftMenu(w, t(WIDGETS[item.type].name), [["위젯 편집", INFO_PATH, () => openWidgetEdit(item.id)], ["홈 편집", EDIT_PATH, () => editDash(true)], ["위젯 제거", REMOVE_PATH, () => removeItem(item.id), "danger"]], (d) => {
    if (sizes.length < 2) return [];
    const row = el("div", "hold-sizes");
    row.setAttribute("role", "group"); row.setAttribute("aria-label", t("크기"));
    for (const s of sizes) {
      const b = el("button", `size-${s}`, icon(SIZE_PATH[s]));
      b.type = "button"; b.setAttribute("role", "menuitemradio"); b.setAttribute("aria-checked", String(s === item.size)); b.setAttribute("aria-label", t(SIZES[s]));
      b.addEventListener("click", () => { d.close(); if (s !== item.size) changeItem(item.id, (x) => ({ ...x, size: s })); });
      row.append(b);
    }
    return [row];
  });
}
// A row held half a second, or right-clicked, opens its menu (a conversation in 대화); `held` on it then tells
// its click that the hold's end is not a tap. A finger that moves on is scrolling.
function holdable(node, open) {
  let timer = 0, at = null;
  const end = () => { clearTimeout(timer); timer = 0; };
  node.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    at = { x: e.clientX, y: e.clientY }; node.held = false;
    timer = setTimeout(() => { timer = 0; node.held = true; navigator.vibrate?.(10); open(); }, 500);
  });
  node.addEventListener("pointermove", (e) => { if (timer && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 8) end(); });
  for (const type of ["pointerup", "pointercancel", "pointerleave"]) node.addEventListener(type, end);
  node.addEventListener("contextmenu", (e) => { e.preventDefault(); end(); open(); });
}
function openWidgetEdit(id) {
  const first = dashLayout().find((x) => x.id === id);
  if (!first) return;
  const w = WIDGETS[first.type], name = t(w.name), d = holdLayer("editing", t("{name} 편집", { name }));
  const sheet = el("div", "w-edit"), fit = el("div", "dash-fit w-edit-preview"), grid = el("div", "dash-grid"), options = el("div");
  sheet.tabIndex = -1; sheet.autofocus = true; // opened, the sheet has the focus; Tab goes on to its choices
  fit.append(grid); fit.inert = true; // as it will look, not to tap
  const show = (item) => { const p = tile(item, true); grid.replaceChildren(p); fillTile(p); };
  // a choice as a segment: its words, what is chosen now, and the change it makes (a size may bring others)
  const choose = (label, choices, now, how) => {
    const seg = el("div", `segment${Object.keys(choices).length === 2 ? " two" : ""}`), key = `w-edit-${label}`;
    seg.setAttribute("role", "radiogroup"); seg.setAttribute("aria-label", t(label));
    for (const [value, words] of Object.entries(choices)) {
      const l = el("label"), r = el("input");
      r.type = "radio"; r.name = key; r.checked = value === now;
      r.addEventListener("change", () => { const item = changeItem(id, (x) => how(x, value)); if (item) { show(item); drawOptions(item); } });
      l.append(r, t(words));
      seg.append(l);
    }
    return [text("h2", "", label), seg];
  };
  // how it lays out what it shows, at the size it is now; what other sizes have, said under them
  const drawOptions = (item) => {
    const all = Object.entries(w.options ?? {}), here = all.filter(([, o]) => !o.sizes || o.sizes.includes(item.size));
    const elsewhere = [...new Set(all.filter(([, o]) => !here.some(([, x]) => x === o)).flatMap(([, o]) => o.sizes))];
    options.replaceChildren(...here.flatMap(([key, o]) => choose(o.name, o.choices, optionOf(item, key), (x, v) => ({ ...x, config: { ...x.config, [key]: v } }))),
      ...(elsewhere.length ? [text("p", "note", t("{sizes}에서 보여 줄 것을 더 고를 수 있어요", { sizes: elsewhere.map((s) => t(SIZES[s])).join("·") }))] : []));
  };
  const parts = [text("h1", "", w.name), fit];
  if (w.sizes.length > 1) parts.push(...choose("크기", Object.fromEntries(w.sizes.map((s) => [s, SIZES[s]])), first.size, (x, size) => ({ ...x, size })));
  parts.push(options, actions(button("완료", () => d.close(), "play primary")));
  sheet.append(...parts);
  d.replaceChildren(sheet);
  show(first);
  drawOptions(first);
  d.showModal();
}
// Where each widget sits, as the grid lays them out (index.html: grid-auto-flow dense): in order, each in the
// first cells from the top left where it fits. { r, c, w, h } in cells.
const SPAN = { small: [1, 1], wide: [2, 1], large: [2, 2] };
function gridSlots(sizes, cols) {
  const taken = [], free = (r, c, w, h) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (taken[y]?.[x]) return false; return true; };
  return sizes.map((size) => {
    const [w, h] = SPAN[size];
    for (let r = 0; ; r++) for (let c = 0; c + w <= cols; c++) if (free(r, c, w, h)) {
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) (taken[y] ??= [])[x] = true;
      return { r, c, w, h };
    }
  });
}
// Widgets that moved in the grid glide there from where they were (rects: where each was on screen); lift:
// the scale it had held up, over the others as it lands.
function glide(rects, lift = "") {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const [n, was] of rects) {
    const now = n.getBoundingClientRect(), dx = was.left + was.width / 2 - (now.left + now.width / 2), dy = was.top + was.height / 2 - (now.top + now.height / 2);
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    const up = lift ? [{ scale: lift, zIndex: 3 }, { zIndex: 3 }] : [{}, {}];
    n.animate([{ transform: `translate(${dx}px, ${dy}px)`, ...up[0] }, { transform: "none", ...up[1] }], { duration: 240, easing: "cubic-bezier(.32, .72, 0, 1)", id: "glide" });
  }
}
const stopGlide = (n) => n.getAnimations().forEach((a) => a.id === "glide" && a.cancel());

// The widget follows the finger, and the others make room: it takes the place in the order that puts its
// cells under the finger (or nearest it), worked out from the layout rather than moved and measured, so it
// cannot swing between two orders. Near the top or bottom of the screen the page scrolls. The pointer is
// followed on the document: moving the widget in the grid loses its pointer capture, and the finger may
// outrun it or be lifted over the tab bar (a touch by its touch events too: pointOf). done: called once it is let go.
function dragging(w, e, start, done) {
  const grid = $("dash-grid"), scroller = $("dash");
  stopGlide(w); // picked up again as it lands
  const r = w.getBoundingClientRect(), grab = { x: start.x - r.left, y: start.y - r.top };
  let px = e.clientX, py = e.clientY, raf = 0;
  w.classList.add("dragging");
  try { w.setPointerCapture(e.pointerId); } catch {}
  const place = () => {
    w.style.transform = "";
    const n = w.getBoundingClientRect();
    w.style.transform = `translate(${px - grab.x - n.left}px, ${py - grab.y - n.top}px)`;
  };
  // The orders it could take: put anywhere in the order, or trading places with another (one the grid moved
  // up into a gap, beside a wide one, is reached only so).
  const reorder = () => {
    const items = [...grid.children], others = items.filter((x) => x !== w), orders = [];
    for (let i = 0; i <= others.length; i++) orders.push([...others.slice(0, i), w, ...others.slice(i)]);
    for (const x of others) orders.push(items.map((n) => (n === w ? x : n === x ? w : n)));
    const g = grid.getBoundingClientRect(), css = getComputedStyle(grid), gap = parseFloat(css.columnGap);
    const cols = css.gridTemplateColumns.split(" ").length, cell = (g.width - gap * (cols - 1)) / cols, row = parseFloat(css.gridAutoRows);
    const off = (order) => { // how far the finger is from the widget's cells in that order
      const i = order.indexOf(w), s = gridSlots(order.map((x) => x.item.size), cols)[i], left = g.left + s.c * (cell + gap), top = g.top + s.r * (row + gap);
      return Math.hypot(Math.max(left - px, 0, px - (left + s.w * cell + (s.w - 1) * gap)), Math.max(top - py, 0, py - (top + s.h * row + (s.h - 1) * gap)));
    };
    const here = off(items);
    if (!here) return;
    let best = null, bestOff = here;
    for (const o of orders) { const d = off(o); if (d < bestOff) { best = o; bestOff = d; } }
    if (!best || (bestOff && bestOff > here - 16)) return; // under the finger, or clearly nearer: not for a tremble
    const was = others.map((n) => { const b = n.getBoundingClientRect(); stopGlide(n); return [n, b]; });
    best.forEach((n, i) => { if (grid.children[i] !== n) grid.children[i].before(n); });
    glide(was);
  };
  const tick = () => {
    const b = scroller.getBoundingClientRect(), v = py < b.top + 70 ? -8 : py > b.bottom - 70 ? 8 : 0;
    if (v) { scroller.scrollTop += v; reorder(); place(); }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  place();
  const follow = (e) => { const p = pointOf(e, start); if (p) { px = p.clientX; py = p.clientY; reorder(); place(); } };
  const drop = (e) => {
    if (!pointOf(e, start) || (e.type === "pointercancel" && start.touch !== undefined)) return; // a touch ends with its touchend
    for (const [type, f] of on) document.removeEventListener(type, f, true);
    cancelAnimationFrame(raf);
    const held = w.getBoundingClientRect(), scale = getComputedStyle(w).scale;
    w.classList.remove("dragging"); w.style.transform = "";
    glide([[w, held]], scale); // from the finger into its place
    saveDash([...grid.children].map((x) => x.item));
    swallowClick = true; // the click a mouse makes as it is let go, maybe outside the widget, is not a tap
    done();
  };
  const on = [["pointermove", follow], ["pointerup", drop], ["pointercancel", drop], ["touchmove", follow], ["touchend", drop], ["touchcancel", drop]];
  for (const [type, f] of on) document.addEventListener(type, f, true);
}

// ---- what each widget shows: { key (redrawn when it changes), body, open (a tap), cls } ----
const wLabel = (id, words = WIDGETS[id].name, path = WIDGETS[id]?.icon ?? ICONS[id]) => { const l = el("div", "w-label", icon(path)); l.append(text("span", "", words)); return l; };
const wText = (cls, s) => text("div", cls, s);
const wFill = () => el("div", "w-fill");
const wList = (rows) => { const l = el("div", "w-list w-fill"); l.append(...rows); return l; };
const loading = (id) => ({ key: "loading", body: [wLabel(id), wText("w-sub w-empty", "불러오는 중…")] });
const failed = (id) => ({ key: "failed", body: [wLabel(id), wText("w-sub w-empty", "불러오지 못했어요"), button("다시 시도", readAgain, "play w-again")] });
// 다시 시도 in a widget that could not be read (and on the weather's page): what failed says 불러오는 중… for a moment
// and is read again (failing again at once, it is seen to have tried).
function readAgain() {
  for (const name of Object.keys(SOURCES)) if (dash[name] === null) dash[name] = undefined;
  for (const id of Object.keys(dash.items)) if (dash.items[id] === null) dash.items[id] = undefined;
  fillDash();
  if (page() === "weather") renderWeatherPage();
  setTimeout(() => loadDash(), 300);
}
const rowsFit = (size) => (size === "large" ? 8 : 3);
const locale = () => (LANG === "en" ? "en-US" : "ko-KR");
const timeOf = (d) => d.toLocaleTimeString(locale(), { hour: "numeric", minute: "2-digit" });
const dateOf = (d, o = { month: "long", day: "numeric", weekday: "long" }) => d.toLocaleDateString(locale(), o);
const localDay = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const sameDay = (a, b) => a.toDateString() === b.toDateString();
function dayWord(d, short = false) { // short: in a widget, where a row is narrow (its month only when not this one)
  const today = new Date(), tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const thisMonth = d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
  return sameDay(d, today) ? t("오늘") : sameDay(d, tomorrow) ? t("내일") : dateOf(d, short && thisMonth ? { day: "numeric", weekday: "short" } : { month: short ? "short" : "long", day: "numeric", weekday: "short" });
}
const noteButton = (n, sub) => {
  const b = el("button");
  b.type = "button";
  if (sub) b.append(text("span", "w-sub", sub));
  b.append(n.title);
  b.addEventListener("click", () => openNote(n.path, "home"));
  return b;
};
const openNotesTab = () => showTab("notes");

// Weather codes (WMO, as Open-Meteo gives them) as words and a picture.
const WX_PATH = {
  sun: "clear_day", moon: "clear_night", partly: "partly_cloudy_day", cloud: "cloud", rain: "rainy", snow: "weather_snowy", fog: "foggy", thunder: "thunderstorm",
};
function wx(code, day = true) {
  const [words, kind] = code === 0 ? ["맑음", day ? "sun" : "moon"] : code === 1 ? ["대체로 맑음", day ? "partly" : "moon"] : code === 2 ? ["구름 조금", day ? "partly" : "moon"]
    : code === 3 ? ["흐림", "cloud"] : code === 45 || code === 48 ? ["안개", "fog"] : code >= 51 && code <= 57 ? ["이슬비", "rain"] : code >= 61 && code <= 67 ? ["비", "rain"]
    : code >= 71 && code <= 77 ? ["눈", "snow"] : code >= 80 && code <= 82 ? ["소나기", "rain"] : code === 85 || code === 86 ? ["눈 소나기", "snow"] : code >= 95 ? ["뇌우", "thunder"] : ["", "cloud"];
  return { words: t(words), svg: icon(WX_PATH[kind]) };
}
const hourWord = (hh) => (LANG === "en" ? hh : `${Number(hh.slice(0, 2))}시`);
function hoursStrip(hours, n) {
  const s = el("div", "w-hours");
  for (const h of hours.slice(0, n)) { const c = el("span", "", `<span>${hourWord(h.t)}</span>${wx(h.code, h.day).svg}<span>${h.temp}°</span>`); s.append(c); }
  return s;
}

function analogFace(d) {
  const ha = ((d.getHours() % 12) + d.getMinutes() / 60) * 30, ma = d.getMinutes() * 6;
  let ticks = "";
  for (let i = 0; i < 12; i++) ticks += `<line x1="50" y1="${i % 3 ? 9 : 7}" x2="50" y2="13" stroke="currentColor" stroke-opacity="${i % 3 ? 0.35 : 0.8}" stroke-width="${i % 3 ? 1.5 : 2.5}" stroke-linecap="round" transform="rotate(${i * 30} 50 50)"/>`;
  return `<svg class="w-face" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="var(--bg)"/>${ticks}`
    + `<line x1="50" y1="50" x2="50" y2="28" stroke="currentColor" stroke-width="5" stroke-linecap="round" transform="rotate(${ha} 50 50)"/>`
    + `<line x1="50" y1="50" x2="50" y2="16" stroke="currentColor" stroke-width="3" stroke-linecap="round" transform="rotate(${ma} 50 50)"/>`
    + `<circle cx="50" cy="50" r="3.5" fill="var(--bg)" stroke="currentColor" stroke-width="2"/></svg>`;
}

// ---- the built-in widgets ----
// the time in digits, its 오전/오후 (AM/PM) set small, where the language puts it
const digitalTime = (d) => new Intl.DateTimeFormat(locale(), { hour: "numeric", minute: "2-digit" }).formatToParts(d)
  .map((p) => (p.type === "dayPeriod" ? `<span class="w-period">${p.value}</span>` : p.value)).join("").trim();
registerWidget({
  id: "clock", name: "시계", note: "지금 시각과 날짜", icon: ICONS.clock, sizes: ["small", "wide"],
  options: { face: { name: "종류", choices: { analog: "아날로그", digital: "디지털" } } },
  render(size, item) {
    const now = new Date(), kind = optionOf(item, "face"), key = `${now.getHours()}:${now.getMinutes()}:${kind}`;
    if (kind === "digital") {
      const time = el("div", "w-big", digitalTime(now));
      time.setAttribute("aria-label", timeOf(now));
      return { key, cls: "w-digital", body: [wText("w-sub", dateOf(now, size === "small" ? { month: "short", day: "numeric", weekday: "short" } : undefined)), wFill(), time] };
    }
    const face = el("div", "w-fill", analogFace(now));
    face.setAttribute("role", "img"); face.setAttribute("aria-label", timeOf(now));
    if (size === "small") return { key, cls: "w-clockface", body: [face] };
    const left = el("div", "w-clock-words");
    left.append(wText("w-big", timeOf(now)), wText("w-sub", dateOf(now)));
    left.style.alignSelf = "center";
    const row = el("div", "w-row");
    row.append(left, face);
    return { key, body: [row] };
  },
});

registerWidget({
  id: "weather", name: "날씨", note: "지금 날씨와 몇 시간 뒤, 며칠 뒤. Open-Meteo 에서 받아요", icon: ICONS.weather, sizes: ["small", "wide", "large"], needs: ["weather"],
  options: { forecast: { name: "예보", choices: { hours: "시간별", days: "며칠" }, sizes: ["wide", "large"] } },
  settings: () => weatherSettings(),
  render(size, item) {
    const w = dash.weather;
    if (w === undefined) return loading("weather");
    if (!w) return failed("weather");
    const now = wx(w.now.code, w.now.day), open = () => openWeather(), days = optionOf(item, "forecast") === "days";
    const head = el("div");
    head.append(wLabel("weather", w.place.name, ICONS.place), wText("w-big", `${w.now.temp}°`));
    const cond = el("div", "w-cond", now.svg); cond.append(text("span", "", now.words));
    const range = wText("w-sub", t("최고 {max}° 최저 {min}°", { max: w.today.max, min: w.today.min }));
    const key = [w.place.name, w.now, w.today, size !== "small" && (days ? w.days : w.hours.slice(0, 6)), size === "large" && w.days];
    if (size === "small") return { key, open, body: [head, wFill(), cond, range] };
    const right = el("div"); right.style.textAlign = "right";
    cond.style.justifyContent = "flex-end";
    right.append(cond, range);
    const top = el("div", "w-row"); top.style.flex = "none"; top.append(head, right);
    if (days) return { key, open, body: size === "wide" ? [top, wFill(), daysStrip(w.days)] : [top, dayRanges(w.days)] };
    const body = [top, wFill(), hoursStrip(w.hours, 6)];
    if (size === "large") body.push(wList(w.days.slice(1, 6).map((d) => {
      const r = el("div", "w-cond");
      r.append(text("span", "", dayWord(localDay(d.date))));
      r.lastChild.style.flex = "1";
      r.insertAdjacentHTML("beforeend", wx(d.code).svg);
      r.append(text("span", "w-sub", `${d.min}° / ${d.max}°`));
      return r;
    })));
    return { key, open, body };
  },
});

registerWidget({
  id: "calendar", name: "일정", note: "가장 가까운 다음 일정들. 누르면 달력과 일정 추가. Google 캘린더나 iCal 주소로 연결해요", icon: ICONS.calendar, sizes: ["small", "wide", "large"], needs: ["calendar"],
  options: { view: { name: "보기", choices: { list: "목록", next: "다음 일정" }, sizes: ["wide", "large"] } },
  settings: () => calendarSettings(),
  render(size, item) {
    const c = dash.calendar, open = () => openCalendar();
    if (c === undefined) return loading("calendar");
    if (!c) return { ...failed("calendar"), open };
    const now = new Date();
    const dateBlock = el("div");
    dateBlock.append(wText("w-label", dateOf(now, { weekday: "long" })), wText("w-big", String(now.getDate())));
    if (!c.connected) return { key: "none", open, body: [dateBlock, wFill(), wText("w-mid", "캘린더 연결"), wText("w-sub", "설정에서 연결하면 일정이 보여요")] };
    const events = c.events.filter((e) => (e.allDay ? localDay(e.end) > new Date(now.getFullYear(), now.getMonth(), now.getDate()) : Date.parse(e.end || e.start) > now.getTime() || Date.parse(e.start) > now.getTime()));
    const key = [now.toDateString(), events];
    if (size === "small") {
      const next = events[0];
      return { key, open, body: [dateBlock, wFill(), ...(next ? [text("div", "w-sub", eventWhen(next, true)), text("div", "w-clip", next.title)] : [wText("w-sub", "다가오는 일정이 없어요")])] };
    }
    const eventRow = (e) => { const r = el("div"); r.append(text("span", "w-sub", eventWhen(e, true)), e.title); return r; };
    if (optionOf(item, "view") === "next") { // the next one large, then what comes after it
      const [next, ...later] = events, main = el("div", "w-next");
      if (next) main.append(text("div", "w-sub", eventWhen(next, true)), text("div", "w-mid w-clip", next.title));
      else main.append(wText("w-sub", "다가오는 일정이 없어요"));
      if (size === "wide") {
        const row = el("div", "w-row"), side = el("div", "w-next-side");
        dateBlock.style.flex = "none"; dateBlock.style.minWidth = "64px";
        side.append(main, wFill());
        if (later[0]) side.append(text("div", "w-sub w-then", t("그다음 · {when} {title}", { when: eventWhen(later[0], true), title: later[0].title })));
        row.append(dateBlock, side);
        return { key, open, body: [row] };
      }
      return { key, open, body: [dateBlock, main, ...(later.length ? [wList(later.map(eventRow))] : [wFill()])] };
    }
    // the soonest ones, however far off, as many as it has room for (wList shows whole rows only)
    const list = wList(events.map(eventRow));
    if (!events.length) list.append(wText("w-sub", "다가오는 일정이 없어요"));
    if (size === "wide") {
      const row = el("div", "w-row");
      dateBlock.style.flex = "none"; dateBlock.style.minWidth = "64px";
      row.append(dateBlock, list);
      return { key, open, body: [row] };
    }
    return { key, open, body: [dateBlock, list] };
  },
});

registerWidget({
  id: "memo", name: "메모", note: "떠오른 것을 바로 적어 정리 전에 넣어요", icon: ICONS.memo, sizes: ["small", "wide"], needs: ["notes"],
  render(size) {
    const inbox = dash.notes?.filter((n) => n.path.startsWith("inbox/")).length;
    if (size === "small") {
      return { key: inbox ?? "", open: () => openMemo("home"), body: [wLabel("memo"), wFill(), wText("w-mid", "메모 쓰기"), wText("w-sub", inbox ? t("정리 전 {n}개", { n: inbox }) : t("정리 전에 넣어요"))] };
    }
    const area = el("textarea");
    area.placeholder = t("떠오른 것을 적어 두세요"); area.setAttribute("aria-label", t("메모"));
    const put = async () => {
      const words = area.value.trim();
      if (!words) { area.focus(); return; }
      save.disabled = true;
      const r = await post("/api/notes/memo", { text: words });
      save.disabled = false;
      if (!r.ok) { couldNot("저장하지 못했어요", r, put); return; }
      area.value = ""; area.blur();
      toast("정리 전에 넣었어요", () => undoMemo(r.path, () => (area.value = words)));
      loadNotes(); loadDash();
    };
    const save = button("저장", put, "play primary");
    area.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); save.click(); } });
    return { key: "editor", cls: "w-memo", body: [wLabel("memo"), area, save] }; // never redrawn: it keeps what is being written
  },
});

registerWidget({
  id: "devices", name: "기기", note: "안 쓰는 폰과 태블릿이 켜져 있는지", icon: ICONS.devices, sizes: ["small", "wide", "large"], // app.js reads the devices
  options: { show: { name: "보여 줄 기기", choices: { all: "모두", online: "켜진 것만" }, sizes: ["wide", "large"] } },
  render(size, item) {
    const all = devices.filter((d) => d.allowed), on = all.filter((d) => d.online);
    const key = [listed, all.map((d) => [d.id, d.name, d.online, d.armed, d.kind]), size];
    if (!listed) return { key, body: [wLabel("devices"), wText("w-sub w-empty", "기기 목록을 불러오지 못했어요")] };
    if (!all.length) return { key, open: () => openPage("add", null, "home"), body: [wLabel("devices"), wFill(), wText("w-mid", "기기 추가"), wText("w-sub", "안 쓰는 폰이 방의 눈과 귀가 돼요")] };
    if (size === "small") {
      const dots = el("div", "w-dots");
      for (const d of all.slice(0, 12)) dots.append(el("span", `dot ${!d.online ? "off" : d.armed ? "ok" : "wait"}`));
      // under the figure, what it comes to in words: read alone, "0/1" over "켜져 있어요" said the opposite
      const words = all.length === 1 ? (on.length ? "켜져 있어요" : "꺼져 있어요") : on.length === all.length ? "모두 켜져 있어요" : on.length ? t("{n}대 켜져 있어요", { n: on.length }) : "모두 꺼져 있어요";
      return { key, open: () => showTab("devices"), body: [wLabel("devices"), wFill(), wText("w-big", `${on.length}/${all.length}`), wText("w-sub", words), dots] };
    }
    const grid = el("div", "w-devs"), shown = optionOf(item, "show") === "online" ? on : all;
    if (!shown.length) return { key, open: () => showTab("devices"), body: [wLabel("devices", t("기기 {on}/{all} 켜짐", { on: on.length, all: all.length })), wText("w-sub w-empty", "켜진 기기가 없어요")] };
    for (const d of shown.slice(0, size === "large" ? 8 : 4)) {
      const b = el("button", d.online ? "" : "off");
      b.type = "button";
      const words = el("span"); words.style.minWidth = "0";
      words.append(text("span", "name", d.name), text("span", "w-sub", shortState(d)));
      words.lastChild.style.whiteSpace = "nowrap";
      b.append(picture(d.kind), words);
      b.addEventListener("click", () => openPage("device", d.id, "home"));
      grid.append(b);
    }
    return { key, body: [wLabel("devices", t("기기 {on}/{all} 켜짐", { on: on.length, all: all.length })), grid] };
  },
});

registerWidget({
  id: "notes", name: "노트", note: "까치가 쓴 노트 보관함과 최근 노트", icon: ICONS.notes, sizes: ["small", "wide", "large"], needs: ["notes"],
  options: { view: { name: "보기", choices: { recent: "최근 노트", shelves: "보관함" } } },
  render(size, item) {
    const n = dash.notes;
    if (n === undefined) return loading("notes");
    if (!n) return failed("notes");
    const live = n.filter((x) => !x.path.startsWith("archive/")), key = [n.length, live.slice(0, 8).map((x) => [x.path, x.title, x.updated]), size];
    if (optionOf(item, "view") === "shelves") { // how many on each shelf, in the graph's colours; large: the latest under them
      const shelves = el("div", "w-shelves");
      for (const s of ["projects", "areas", "resources", "inbox"]) {
        const cell = el("div"), name = el("span", "w-sub");
        name.append(el("i"), t(SHELVES[s]));
        name.firstChild.style.background = `var(--shelf-${s})`;
        cell.append(name, text("span", "w-mid", String(n.filter((x) => x.path.startsWith(`${s}/`)).length)));
        shelves.append(cell);
      }
      const body = [wLabel("notes", t("노트 {n}개", { n: n.length })), shelves];
      if (size === "large") body.push(wList(live.slice(0, 4).map((x) => noteButton(x, day(x.updated)))));
      return { key, open: openNotesTab, body };
    }
    if (size === "small") return { key, open: openNotesTab, body: [wLabel("notes"), wFill(), wText("w-big", String(n.length)), wText("w-sub w-clip", live[0] ? t("최근: {title}", { title: live[0].title }) : t("아직 없어요"))] };
    return { key, open: openNotesTab, body: [wLabel("notes", t("노트 {n}개", { n: n.length })), wList(live.slice(0, rowsFit(size)).map((x) => noteButton(x, day(x.updated))))] };
  },
});

registerWidget({
  id: "projects", name: "진행 중인 프로젝트", note: "끝나지 않은 프로젝트", icon: ICONS.projects, sizes: ["wide", "large", "small"], needs: ["notes"],
  render(size) {
    const n = dash.notes;
    if (n === undefined) return loading("projects");
    if (!n) return failed("projects");
    const list = n.filter((x) => x.path.startsWith("projects/") && !/^(done|archived)$/.test(x.status)), key = [list.slice(0, 8).map((x) => [x.path, x.title]), size];
    if (size === "small") return { key, open: openNotesTab, body: [wLabel("projects", "프로젝트"), wFill(), wText("w-big", String(list.length)), wText("w-sub w-clip", list[0]?.title ?? t("진행 중인 프로젝트가 없어요"))] };
    return { key, body: [wLabel("projects"), list.length ? wList(list.slice(0, rowsFit(size)).map((x) => noteButton(x))) : wText("w-sub w-empty", "진행 중인 프로젝트가 없어요")] };
  },
});

registerWidget({
  id: "inbox", name: "정리 전", note: "아직 제자리를 찾지 못한 노트와 메모", icon: ICONS.inbox, sizes: ["small", "wide"], needs: ["notes"],
  render(size) {
    const n = dash.notes;
    if (n === undefined) return loading("inbox");
    if (!n) return failed("inbox");
    const list = n.filter((x) => x.path.startsWith("inbox/")), key = [list.map((x) => [x.path, x.title]), size];
    if (size === "small") return { key, open: list.length ? () => openNote(list[0].path, "home") : openNotesTab, body: [wLabel("inbox"), wFill(), wText("w-big", String(list.length)), wText("w-sub w-clip", list[0]?.title ?? t("모두 정리됐어요"))] };
    return { key, body: [wLabel("inbox"), list.length ? wList(list.slice(0, rowsFit(size)).map((x) => noteButton(x, day(x.updated)))) : wText("w-sub w-empty", "비어 있어요. 모두 정리됐어요")] };
  },
});

// the next days across, as the hours are: the day, its weather, the high and (muted) the low
function daysStrip(days) {
  const s = el("div", "w-hours");
  for (const d of days.slice(1, 6)) s.append(el("span", "", `<span>${localDay(d.date).toLocaleDateString(locale(), { weekday: "short" })}</span>${wx(d.code).svg}<span>${d.max}° <i class="w-lo">${d.min}°</i></span>`));
  return s;
}
// the next days down, each its low to high as a bar on the scale of them all (as an iPhone's weather does)
function dayRanges(days) {
  const next = days.slice(1, 6), lo = Math.min(...next.map((d) => d.min)), hi = Math.max(...next.map((d) => d.max)), span = Math.max(1, hi - lo);
  return wList(next.map((d) => {
    const r = el("div", "w-range");
    r.append(text("span", "", dayWord(localDay(d.date), true)));
    r.insertAdjacentHTML("beforeend", wx(d.code).svg);
    const bar = el("span", "bar", "<i></i>");
    bar.firstChild.style.left = `${((d.min - lo) / span) * 100}%`; bar.firstChild.style.right = `${((hi - d.max) / span) * 100}%`;
    r.append(text("span", "w-sub", `${d.min}°`), bar, text("span", "", `${d.max}°`));
    return r;
  }));
}

function eventWhen(e, withDay) {
  if (e.allDay) {
    const s = localDay(e.start), today = new Date(), d = s < today && localDay(e.end) > today ? today : s;
    return withDay ? dayWord(d, true) : t("하루 종일"); // in a widget a day with no time is the whole day: the room is the title's
  }
  const s = new Date(e.start);
  return withDay && !sameDay(s, new Date()) ? `${dayWord(s, true)} ${timeOf(s)}` : timeOf(s);
}

// ---- 위젯 추가: the widgets not on 홈 (and those that can be there more than once), each at the size
// chosen, to add at the top; one that needs a choice first (a note to pin) says where to make it ----
function openGallery() {
  openPage("widgets", null, "home");
  const have = new Set(dashLayout().map((x) => x.type));
  const items = Object.keys(WIDGETS).filter((id) => !have.has(id) || WIDGETS[id].multi).map((id) => {
    const item = el("section", "gallery-item"), w = WIDGETS[id];
    let size = w.sizes[0];
    const fit = el("div", "dash-fit"), grid = el("div", "dash-grid");
    fit.append(grid);
    const show = () => { const p = tile({ id: `preview-${id}`, type: id, size, config: {} }, true); grid.replaceChildren(p); fillTile(p); };
    item.append(text("h2", "", w.name), text("p", "note", w.note));
    if (w.sizes.length > 1) {
      const seg = el("div", `segment${w.sizes.length === 2 ? " two" : ""}`);
      seg.setAttribute("role", "radiogroup"); seg.setAttribute("aria-label", t("{name} 크기", { name: t(w.name) }));
      for (const s of w.sizes) {
        const l = el("label"), r = el("input");
        r.type = "radio"; r.name = `size-${id}`; r.checked = s === size;
        r.addEventListener("change", () => { size = s; show(); });
        l.append(r, t(SIZES[s]));
        seg.append(l);
      }
      item.append(seg);
    }
    item.append(fit, actions(w.add ? button(w.add.label, w.add.go, "play primary") : button("홈에 추가", () => {
      addToDash({ id, type: id, size });
      closePage();
      $("dash").scrollTop = 0;
    }, "play primary")));
    show();
    return item;
  });
  // what the previews show and 홈 has not read (a widget not on it): read now
  const missing = new Set(Object.keys(WIDGETS).filter((id) => !have.has(id)).flatMap((id) => WIDGETS[id].needs ?? []).filter((name) => dash[name] === undefined));
  for (const name of missing) { const [url, pick] = SOURCES[name]; fetch(url).then((x) => (x.ok ? x.json() : null)).catch(() => null).then((r) => { dash[name] = pick(r); fillDash(); }); }
  // 홈's top, taken off: back at the top of 홈 (a picture of its box, not to use)
  if (!topShown()) {
    const item = el("section", "gallery-item"), ask = el("div", "ask look-ask", `<div class="look-ph"></div><div class="ask-tools"><span class="ask-photo">${icon(PHOTO_PATH)}</span><span class="ask-mic">${icon(MIC_PATH)}</span><span class="ask-send">${icon("arrow_upward")}</span></div>`);
    ask.querySelector(".look-ph").textContent = t("까치에게 새로 물어보기");
    ask.inert = true;
    item.append(text("h2", "", "대화"), text("p", "note", "새로 물어보는 입력창과 지금 대화, 지난 대화. 홈 맨 위에 놓여요"), ask,
      actions(button("홈에 추가", () => { showTop(true); closePage(); $("dash").scrollTop = 0; }, "play primary")));
    items.unshift(item);
  }
  $("devices-body").replaceChildren(backButton(), text("h1", "", "위젯 추가"), text("p", "lede", items.length ? "홈에 둘 위젯과 크기를 고르세요. 크기는 홈에서도 바꿀 수 있어요." : "모든 위젯이 홈에 있어요."), ...items);
}

// ---- the weather page: now, the next hours and days (the place is set in 설정 › 위젯) ----
function openWeather() { openPage("weather", null, "home"); renderWeatherPage(); }
function renderWeatherPage() {
  const w = dash.weather, parts = [backButton(), text("h1", "", w?.place.name ?? t("날씨"))];
  if (w === undefined) parts.push(el("div", "loading", "불러오는 중…"));
  else if (!w) parts.push(text("p", "lede", "날씨를 불러오지 못했어요."), actions(button("다시 시도", readAgain), button("위치 바꾸기", () => openWidgetSettings(Object.assign(openWeather, { word: "날씨" })))));
  else {
    const now = wx(w.now.code, w.now.day), block = el("div", "now-weather", now.svg), words = el("div");
    words.append(wText("w-big", `${w.now.temp}°`), wText("w-sub", `${now.words} · ${t("최고 {max}° 최저 {min}°", { max: w.today.max, min: w.today.min })}`));
    block.append(words);
    const hours = el("div", "hours"), strip = hours.appendChild(el("div", "hours-in")); // the strip scrolls inside its surface (index.html)
    for (const h of w.hours) strip.append(el("span", "", `<span>${hourWord(h.t)}</span>${wx(h.code, h.day).svg}<span>${h.temp}°</span>`));
    const days = groupOf(w.days.map((d) => {
      const r = row(dayWord(localDay(d.date)), `${d.min}° / ${d.max}°`);
      r.classList.add("cap");
      r.prepend(el("span", "wx", wx(d.code).svg));
      return r;
    }));
    parts.push(block, hours, text("h2", "", "며칠 동안"), days);
  }
  $("devices-body").replaceChildren(...parts);
}

// ---- 설정 › 위젯: what the widgets need, apart from the pages that show them: each widget's settings()
// (the weather's place, the calendar: Google Calendar or an iCal address). Shown as what it is now in 설정's list. ----
function widgetSum() {
  const place = saved?.place?.name ?? dash.weather?.place.name ?? t("시간대 도시");
  const google = (dash.calendar?.source ?? (googleCal?.signedIn && saved?.calendarSource)) === "google";
  return `${place}, ${t(google ? "Google 캘린더" : dash.calendar?.connected || saved?.calendarUrl ? "캘린더 연결됨" : "캘린더 없음")}`;
}
// From a widget's page: 설정 opened on 위젯, going back to that page.
function openWidgetSettings(back) { openPage("settings", null, back); showCat("widgets"); }
let placeQuery = "", placeResults = null, placeTimer = 0;
// Google Calendar's sign-in and calendars (/api/calendar/google, which asks Google): read when 설정 › 위젯
// opens, not each time it is drawn again (a city typed). undefined: not read yet; null: could not.
let googleCal;
async function renderWidgetSettings(opened = false) {
  saved ??= await fetch("/api/settings").then((r) => r.json()).then((j) => j.settings).catch(() => null);
  const draw = () => $("widget-settings").replaceChildren(...Object.values(WIDGETS).flatMap((w) => w.settings?.() ?? []));
  draw();
  if (!opened && googleCal !== undefined) return;
  googleCal = await fetch("/api/calendar/google").then((r) => (r.ok ? r.json() : null)).catch(() => null);
  draw();
}
// One of a few to choose, as a voice is (음성 › 목소리); `group` names the radio group.
function pickRow(group, name, sub, on, choose) {
  const r = el("label", "pick", `<input type="radio" name="${group}"><span><span class="name"></span><span class="sub"></span></span>`);
  r.querySelector(".name").textContent = name; r.querySelector(".sub").textContent = sub;
  const input = r.querySelector("input"); input.checked = on;
  input.addEventListener("change", choose);
  return r;
}
function weatherSettings() {
  const parts = [];
  // the weather's place: the place picked, or the time zone's city; then this device's own place, and a
  // search for another city
  const pick = (...a) => pickRow("weather-place", ...a);
  const rows = [];
  if (saved?.place) rows.push(pick(saved.place.name, t("고른 위치"), true, () => {}));
  rows.push(pick(t("시간대 도시"), !saved?.place && dash.weather ? dash.weather.place.name : t("서버 시간대의 도시"), !saved?.place, () => setPlace(null)));
  const here = el("button", "pick", `${icon("my_location")}<span><span class="name"></span><span class="sub"></span></span>`);
  here.type = "button";
  here.querySelector(".name").textContent = t("이 기기의 위치로");
  here.querySelector(".sub").textContent = t("위치 권한을 물어요");
  here.addEventListener("click", () => {
    if (!navigator.geolocation) { toast("위치를 쓸 수 없어요"); return; }
    navigator.geolocation.getCurrentPosition((p) => setPlace({ name: t("저장한 위치"), lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) }), () => toast("위치를 쓸 수 없어요"), { timeout: 10_000 });
  });
  rows.push(here);
  const search = el("input", "search-field");
  search.type = "search"; search.placeholder = t("다른 도시 찾기"); search.value = placeQuery; search.id = "place-search"; search.setAttribute("aria-label", t("다른 도시 찾기")); search.enterKeyHint = "search";
  search.addEventListener("input", () => {
    placeQuery = search.value;
    clearTimeout(placeTimer);
    placeTimer = setTimeout(async () => {
      const q = placeQuery.trim();
      placeResults = q ? (await fetch(`/api/weather/places?q=${encodeURIComponent(q)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null))?.places ?? [] : null;
      await renderWidgetSettings();
      const s = $("place-search"); s?.focus(); s?.setSelectionRange(s.value.length, s.value.length);
    }, 300);
  });
  parts.push(text("h2", "", "날씨 위치"), groupOf(rows), search);
  if (placeResults) {
    const found = placeResults.length ? groupOf(placeResults.map((p) => {
      const [name, ...rest] = p.name.split(", ");
      const b = el("button", "device item", '<span><span class="name"></span><span class="sub"></span></span>');
      b.type = "button"; b.querySelector(".name").textContent = name; b.querySelector(".sub").textContent = rest.join(", ");
      b.prepend(el("span", "pic", icon(ICONS.place)));
      b.addEventListener("click", () => setPlace({ ...p, name }));
      return b;
    })) : el("div", "loading", "찾는 곳이 없어요");
    found.classList.add("found");
    parts.push(found);
  }
  parts.push(text("p", "note", "날씨는 Open-Meteo(open-meteo.com)에서 받아요. 고른 위치가 그쪽으로 나가요."));
  return parts;
}
// the calendar: where from (Google Calendar, when it is signed in to in 계정, or an iCal address), and then
// Google's calendars to show, or the address: connected (where to, and 연결 해제) or to connect
function calendarSettings() {
  const parts = [text("h2", "", "캘린더")];
  if (googleCal === undefined) return [...parts, el("div", "loading", "불러오는 중…")];
  let host = "";
  try { host = new URL((saved?.calendarUrl ?? "").replace(/^webcal:/i, "https:")).host; } catch {}
  if (googleCal?.signedIn) {
    const google = saved?.calendarSource !== "ical", pick = (...a) => pickRow("calendar-source", ...a);
    parts.push(groupOf([
      pick(t("Google 캘린더"), t("계정의 Google 로그인으로 읽어요"), google, () => setCalendar({ calendarSource: "google" })),
      pick(t("iCal 주소"), host || t("주소를 붙여 넣어 연결해요"), !google, () => setCalendar({ calendarSource: "ical" })),
    ]));
    if (google) {
      const all = googleCal.calendars, chosen = saved?.googleCalendars ?? [];
      if (!all) return [...parts, unread("캘린더 목록을 불러오지 못했어요", () => { googleCal = undefined; renderWidgetSettings(); })]; // asked of Google again
      // none chosen yet: the ones shown in Google Calendar
      const on = new Set(all.filter((c) => (chosen.length ? chosen.includes(c.id) : c.shown)).map((c) => c.id));
      parts.push(text("h2", "", "보여 줄 캘린더"), groupOf(all.map((c) => {
        const r = row(c.name, "");
        r.querySelector(".name").translate = false; // the user's own names
        r.append(switchFor(on.has(c.id), c.name, (v) => {
          if (v) on.add(c.id); else on.delete(c.id);
          if (!on.size) { on.add(c.id); toast("캘린더를 하나는 골라 주세요"); renderWidgetSettings(); return; }
          setCalendar({ googleCalendars: all.filter((x) => on.has(x.id)).map((x) => x.id) });
        }));
        return r;
      })), text("p", "note", "다가오는 일정을 10분마다 읽어요. 처음에는 Google 캘린더에서 보이게 해 둔 캘린더들이에요. 달력에서 더한 일정은 기본 캘린더에 들어가요."));
      return parts;
    }
  }
  if (saved?.calendarUrl) {
    const on = row(t("캘린더 연결됨"), host, { label: "연결 해제", click: () => setCalendar({ calendarUrl: "" }, "연결을 끊었어요") });
    on.classList.add("cap"); on.prepend(el("span", "pic", icon(ICONS.calendar)));
    parts.push(groupOf([on]), text("p", "note", "다가오는 일정을 10분마다 읽어요. 다른 캘린더로 바꾸려면 연결을 해제하고 새 주소를 넣으세요."));
    return parts;
  }
  const input = el("input");
  input.type = "url"; input.placeholder = "https://…/basic.ics"; input.autocomplete = "off"; input.spellcheck = false;
  const go = button("연결", () => {
    const url = input.value.trim();
    if (!/^(https?|webcal):\/\/\S+$/i.test(url)) { toast("iCal 주소가 아니에요"); input.focus(); return; }
    setCalendar({ calendarUrl: url, calendarSource: "ical" }, "연결했어요");
  }, "play primary");
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); go.click(); } });
  const form = el("div", "form");
  form.append(field("iCal 주소", input), actions(go));
  parts.push(groupOf([form]), text("p", "note", "Google 캘린더는 설정 › 내 캘린더 › 캘린더 통합의 'iCal 형식의 비공개 주소'를 붙여 넣으세요. Apple 과 Outlook 캘린더의 공유 주소도 돼요. 이 주소를 아는 사람은 일정을 볼 수 있으니 남에게 보여 주지 마세요."));
  if (!googleCal?.signedIn) parts.push(text("p", "note", "설정 › 계정에서 Google 에 캘린더를 골라 로그인하면 주소 없이 Google 캘린더를 읽어요."));
  return parts;
}
// A calendar setting saved (`done`: what to say), and the calendar read again with it.
async function setCalendar(patch, done) {
  if (!(await saveWidgetSetting(patch, () => setCalendar(patch, done)))) return;
  if (done) toast(done);
  dash.calendar = undefined; fillDash();
  dash.calendar = await fetch("/api/calendar").then((x) => (x.ok ? x.json() : null)).catch(() => null);
  fillDash();
}
// Saved, then 설정 › 위젯 drawn again with it; not saved, drawn again as it was, what was chosen going back (again: what
// was being done, to try again).
async function saveWidgetSetting(patch, again) {
  const r = await post("/api/settings", patch);
  if (r.ok) saved = r.settings ?? { ...saved, ...patch }; else couldNot("저장하지 못했어요", r, again);
  await renderWidgetSettings();
  return r.ok;
}
async function setPlace(place) {
  placeQuery = ""; placeResults = null;
  if (!(await saveWidgetSetting({ place }, () => setPlace(place)))) return;
  dash.weather = undefined; fillDash();
  dash.weather = await fetch("/api/weather").then((x) => (x.ok ? x.json() : null)).catch(() => null);
  fillDash();
  if (page() === "settings") renderWidgetSettings();
}

// ---- the calendar page: a month, the days with events marked and today ringed; the day chosen (today at
// first) and its events under it; ‹ › for the month before and after, 오늘 back. + adds an event, to Google
// Calendar's main calendar, when Google is signed in (설정 › 계정). It reads what 홈 reads (설정 › 위젯). ----
const cal = { y: 0, m: 0, day: "", months: new Map() }; // months: "y-m" → its events (null: not read)
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function openCalendar() {
  const now = new Date();
  Object.assign(cal, { y: now.getFullYear(), m: now.getMonth() + 1, day: isoDay(now) });
  cal.months.clear();
  openPage("calendar", null, "home"); renderCalendarPage(); loadMonth();
}
async function loadMonth() {
  const { y, m } = cal;
  const r = await fetch(`/api/calendar/month?y=${y}&m=${m}`).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  cal.months.set(`${y}-${m}`, r);
  if (page() === "calendar" && cal.y === y && cal.m === m) renderCalendarPage();
}
// step months on; the day chosen is today in this month, else the 1st
function goMonth(step) {
  const d = new Date(cal.y, cal.m - 1 + step, 1), now = new Date();
  cal.y = d.getFullYear(); cal.m = d.getMonth() + 1;
  cal.day = isoDay(cal.y === now.getFullYear() && cal.m === now.getMonth() + 1 ? now : d);
  renderCalendarPage();
  if (!cal.months.has(`${cal.y}-${cal.m}`)) loadMonth();
}
// The days an event is on: an all-day one up to the day before its end, a timed one up to its end.
function daysOf(e) {
  const s = e.allDay ? localDay(e.start) : new Date(e.start);
  const last = e.allDay ? new Date(localDay(e.end) - 1) : new Date(Math.max(Date.parse(e.end || e.start) - 1, Date.parse(e.start)));
  const out = [];
  for (let d = new Date(s.getFullYear(), s.getMonth(), s.getDate()); d <= last && out.length < 62; d.setDate(d.getDate() + 1)) out.push(isoDay(d));
  return out.length ? out : [isoDay(s)];
}
function renderCalendarPage() {
  const data = cal.months.get(`${cal.y}-${cal.m}`), now = new Date(), today = isoDay(now);
  const top = el("div", "main-top");
  top.append(text("h1", "", "일정"));
  if (data?.canAdd) top.append(iconButton("add", "일정 추가", openAddEvent));
  const parts = [backButton(), top];
  if (data && !data.connected) {
    parts.push(text("p", "lede", "Google 캘린더나 iCal 주소를 연결하면 다가오는 일정이 홈에 보여요."),
      actions(button("설정에서 연결", () => openWidgetSettings(Object.assign(openCalendar, { word: "일정" })), "play primary")));
    $("devices-body").replaceChildren(...parts);
    return;
  }
  // the month: its name, ‹ ›, and 오늘 when another month or day is chosen
  const head = el("div", "cal-head"), first = new Date(cal.y, cal.m - 1, 1);
  head.append(text("h2", "", dateOf(first, { year: "numeric", month: "long" })));
  if (cal.day !== today) head.append(button("오늘", () => goMonth((now.getFullYear() - cal.y) * 12 + now.getMonth() + 1 - cal.m)));
  head.append(iconButton("chevron_left", "지난달", () => goMonth(-1)), iconButton("chevron_right", "다음달", () => goMonth(1)));
  const byDay = new Map();
  for (const e of data?.events ?? []) for (const k of daysOf(e)) byDay.set(k, [...(byDay.get(k) ?? []), e]);
  const grid = el("div", "cal-grid");
  for (let i = 0; i < 7; i++) grid.append(text("span", "cal-wd", new Date(2023, 0, 1 + i).toLocaleDateString(locale(), { weekday: "narrow" }))); // 2023-01-01: a Sunday
  for (let i = 0; i < first.getDay(); i++) grid.append(el("span"));
  for (let d = new Date(first); d.getMonth() === first.getMonth(); d.setDate(d.getDate() + 1)) {
    const k = isoDay(d), n = byDay.get(k)?.length ?? 0, b = el("button", `cal-day${k === today ? " today" : ""}`);
    b.type = "button"; b.setAttribute("aria-pressed", String(k === cal.day));
    b.setAttribute("aria-label", `${dateOf(d, { month: "long", day: "numeric", weekday: "long" })}${n ? t(", 일정 {n}개", { n }) : ""}`);
    b.append(text("span", "", String(d.getDate())), el("i", "cal-dots", "<b></b>".repeat(Math.min(n, 3))));
    b.addEventListener("click", () => { cal.day = k; renderCalendarPage(); });
    grid.append(b);
  }
  parts.push(head, grid);
  // the day chosen
  const day = localDay(cal.day), events = byDay.get(cal.day) ?? [];
  parts.push(text("h2", "", dayWord(day) === dateOf(day, { month: "long", day: "numeric", weekday: "short" }) ? dateOf(day) : `${dayWord(day)} · ${dateOf(day, { month: "long", day: "numeric" })}`));
  if (data === undefined) parts.push(el("div", "loading", "불러오는 중…"));
  else if (!data) parts.push(text("p", "lede", "일정을 불러오지 못했어요. 설정에서 연결을 확인해 주세요."), actions(
    button("다시 시도", () => { cal.months.delete(`${cal.y}-${cal.m}`); renderCalendarPage(); setTimeout(loadMonth, 300); }), // 불러오는 중… for a moment, as a widget's
    button("설정에서 확인", () => openWidgetSettings(Object.assign(openCalendar, { word: "일정" })))));
  else if (!events.length) parts.push(text("p", "note", "이 날은 일정이 없어요."));
  else parts.push(groupOf(events.map((e) => {
    const r = row(e.title, e.location ?? "");
    r.classList.add("event");
    r.prepend(text("span", "event-time", e.allDay || isoDay(new Date(e.start)) === cal.day ? eventWhen(e, false) : t("이어서")));
    return r;
  })));
  $("devices-body").replaceChildren(...parts);
}

// 일정 추가: a sheet over the calendar, the day chosen filled in, at the next whole hour for an hour.
function openAddEvent() {
  const d = holdLayer("editing", t("일정 추가")), sheet = el("div", "w-edit"), form = el("div", "form");
  const hh = (h) => `${String(h).padStart(2, "0")}:00`, h = Math.min(new Date().getHours() + 1, 22);
  const title = inputOf("text", t("예: 치과 예약")), date = inputOf("date", "", cal.day), start = inputOf("time", "", hh(h)), end = inputOf("time", "", hh(h + 1)), place = inputOf("text", t("없으면 비워 두세요"));
  title.maxLength = 500; title.autofocus = true; title.spellcheck = true;
  const times = el("div", "cal-times"), err = el("p", "err");
  times.append(field(t("시작"), start), field(t("끝"), end));
  let allDay = false;
  const whole = row(t("하루 종일"), "");
  whole.append(switchFor(false, t("하루 종일"), (v) => { allDay = v; times.hidden = v; }));
  // an hour on when the start moves, as a calendar app does
  start.addEventListener("change", () => { const [a, b] = start.value.split(":").map(Number); if (!Number.isNaN(a)) end.value = `${String(Math.min(a + 1, 23)).padStart(2, "0")}:${String(b).padStart(2, "0")}`; });
  form.append(field(t("제목"), title), field(t("날짜"), date), times, field(t("장소"), place), err);
  const add = button("추가", async () => {
    err.textContent = "";
    if (!title.value.trim()) { err.textContent = t("제목을 적어 주세요"); title.focus(); return; }
    add.disabled = true;
    const r = await post("/api/calendar/event", { title: title.value, date: date.value, allDay, start: start.value, end: end.value, location: place.value });
    add.disabled = false;
    if (!r.ok) { err.textContent = t(whyNot(r) || "추가하지 못했어요"); return; }
    d.close();
    const [y, m] = date.value.split("-").map(Number);
    const undo = async () => { // 되돌리기: off the calendar again, and what shows it read anew
      const u = await post("/api/calendar/event/undo", { id: r.id });
      if (!u.ok) { couldNot("되돌리지 못했어요", u, undo); return; }
      cal.months.delete(`${y}-${m}`);
      if (page() === "calendar" && cal.y === y && cal.m === m) loadMonth();
      loadDash(true);
    };
    toast("일정을 추가했어요", r.id && undo);
    cal.months.delete(`${y}-${m}`);
    if (y === cal.y && m === cal.m) { cal.day = date.value; loadMonth(); } else goMonth((y - cal.y) * 12 + m - cal.m);
    cal.day = date.value; renderCalendarPage();
    loadDash(true); // 홈's soonest events, Kkachi's own cache dropped
  }, "play primary");
  sheet.append(text("h1", "", "일정 추가"), groupOf([form]), groupOf([whole]), text("p", "note", "Google 캘린더의 기본 캘린더에 들어가요."),
    actions(button("취소", () => d.close()), add));
  title.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); add.click(); } });
  d.replaceChildren(sheet);
  d.showModal();
}

// Drawn once every script has run: widgets/*.js register theirs after this file.
addEventListener("DOMContentLoaded", () => { drawDash(); if (page() === "home") showDash(); });
