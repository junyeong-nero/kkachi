// 외형 (.impeccable/design-full.md, Colors): 테마 고르기, and 리퀴드 글래스's refraction on Chromium. Loaded after
// home.js and using its helpers and app.js's (LOOK_NAME, useLook, glass()).
"use strict";

const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SHEET_EASE = "cubic-bezier(.32, .72, 0, 1)"; // as an iOS sheet: quick, then settling
const MOON_PATH = "dark_mode";

// ---- 테마 고르기: the themes one after another, full screen, as an iPhone's wallpapers are chosen. Each page is
// 홈 in its theme, with this device's widgets, and the pages are windows onto a screen fixed behind them
// (clip-path and position: fixed), so a swipe passes the next theme over widgets that stay where they are. Over
// them: 취소, the theme's name and colours (following the finger), 적용, and at the bottom whether light or dark
// is shown and where in the row it is. It grows out of the card pressed in 외형 and goes back into the card of
// the theme shown; 적용 keeps that theme, 취소 (or Esc) the one there was.
let looker = null;
const lookCard = (id) => $("looks")?.querySelector(`.look[data-id="${id}"] .look-stage`);
const seen = (r) => !!r && r.width > 0 && r.bottom > 0 && r.top < innerHeight;
const insetOf = (r) => `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 14px)`;
const WHOLE = "inset(0px 0px 0px 0px round 0px)";

// 홈 as it would look: the ask box, the widgets as placed on this device, and the tab bar (not to be used)
function lookScreen() {
  const screen = el("div", "look-screen"), inner = el("div", "look-in"), fit = el("div", "dash-fit"), grid = el("div", "dash-grid");
  screen.inert = true;
  const ask = el("div", "ask look-ask", `<div class="look-ph"></div><div class="ask-tools"><span class="ask-photo">${icon(PHOTO_PATH)}</span><span class="ask-mic">${icon(MIC_PATH)}</span><span class="ask-send">${icon("arrow_upward")}</span></div>`);
  ask.querySelector(".look-ph").textContent = t("까치에게 새로 물어보기");
  for (const item of dashLayout()) grid.append(tile(item, true));
  fit.append(grid);
  // the conversations beside the ask box, as on a wide 홈 (only there: index.html)
  const top = el("div", "dash-top"), resume = $("dash-resume")?.cloneNode(true);
  top.append(ask);
  if (resume) { resume.removeAttribute("id"); top.append(resume); }
  top.hidden = !topShown(); // taken off 홈 on this device (home.js)
  inner.append(top, fit);
  const tabs = $("tabs").cloneNode(true);
  tabs.removeAttribute("id"); tabs.className = "look-tabs";
  tabs.querySelector(".tab-drop")?.remove();
  for (const b of tabs.querySelectorAll("button")) b.dataset.tab === "home" ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  screen.append(inner, tabs);
  for (const w of grid.children) fillTile(w);
  return screen;
}

function openLooks(from) {
  if (looker) return;
  const ids = Object.keys(LOOK_NAME), d = el("dialog", "looker"), pages = el("div", "looker-pages");
  let index = Math.max(0, ids.indexOf(from)), raf = 0, closing = false, flip = 0;
  looker = d;
  d.setAttribute("aria-label", t("테마 고르기"));
  d.dataset.look = ids[index];
  let dark = theme() === "auto" ? matchMedia("(prefers-color-scheme: dark)").matches : theme() === "dark";
  d.style.colorScheme = dark ? "dark" : "light";
  if (!dashLoaded) loadDash(); // the widgets' data, when 홈 has not read it yet (home.js)

  // the pages, drawn as they come within one of the one shown
  const shells = ids.map((id, i) => {
    const p = el("section", "look-page");
    p.dataset.look = id;
    if (glass()) p.dataset.glass = "";
    p.setAttribute("aria-roledescription", t("테마"));
    p.setAttribute("aria-label", `${t(LOOK_NAME[id])}, ${i + 1}/${ids.length}`);
    pages.append(p);
    return p;
  });
  const draw = (i) => { const p = shells[i]; if (p && !p.firstChild) { lookFont(ids[i]); p.append(lookScreen()); } };

  // over them: 취소 · the names (each in its own theme, with its colours) · 적용
  const cancel = text("button", "looker-cancel", "취소"), apply = text("button", "looker-set", "적용"), names = el("div", "looker-names");
  cancel.type = apply.type = "button";
  const nameEls = ids.map((id) => {
    const n = el("div", "looker-name"), colours = el("span");
    n.dataset.look = id;
    for (const v of ["--bg", "--surface", "--text", "--accent"]) { const dot = el("i"); dot.style.background = `var(${v})`; colours.append(dot); }
    n.append(text("b", "", LOOK_NAME[id]), colours);
    names.append(n);
    return n;
  });
  names.setAttribute("aria-hidden", "true");
  const live = el("span", "sr-only");
  live.setAttribute("aria-live", "polite");
  const top = el("div", "looker-top");
  top.append(cancel, names, apply);
  // at the bottom: light or dark, and a dot for each theme (pressed, it goes there)
  const mode = el("button", "looker-mode"), dots = el("div", "looker-dots"), bottom = el("div", "looker-bottom");
  mode.type = "button";
  const dotEls = ids.map((id, i) => {
    const b = el("button", "", "<i></i>");
    b.type = "button"; b.setAttribute("aria-label", t(LOOK_NAME[id]));
    b.addEventListener("click", () => go(i));
    dots.append(b);
    return b;
  });
  bottom.append(mode, dots);
  // beside, on a computer: the one before and after
  const side = (cls, path, label, step) => { const b = el("button", `looker-side ${cls}`, icon(path)); b.type = "button"; b.setAttribute("aria-label", t(label)); b.addEventListener("click", () => go(index + step)); return b; };
  const prev = side("prev", "chevron_left", "이전 테마", -1), next = side("next", "chevron_right", "다음 테마", 1);
  d.append(pages, top, bottom, prev, next, live);
  d.autofocus = true; // the focus on the whole (its keys work), not a ring on a button the moment it opens
  document.body.append(d);
  d.showModal();

  const width = () => pages.clientWidth || innerWidth;
  const go = (i) => pages.scrollTo({ left: Math.max(0, Math.min(ids.length - 1, i)) * width(), behavior: reduceMotion() ? "auto" : "smooth" });
  // the names and dots follow the finger; the theme under it colours what is over the pages
  const place = () => {
    raf = 0;
    const pos = pages.scrollLeft / width(), still = reduceMotion();
    nameEls.forEach((n, i) => {
      const off = i - pos, a = Math.max(0, 1 - Math.abs(off) * 1.8);
      n.style.opacity = a;
      n.style.visibility = a > 0 ? "visible" : "hidden";
      n.style.transform = still ? "" : `translateX(${off * 72}px) scale(${0.92 + 0.08 * a})`;
    });
    dotEls.forEach((b, i) => { const a = Math.max(0, 1 - Math.abs(i - pos)); b.firstChild.style.width = `${6 + 12 * a}px`; b.firstChild.style.opacity = 0.3 + 0.7 * a; });
    const now = Math.min(ids.length - 1, Math.max(0, Math.round(pos)));
    if (now === index && live.textContent) return;
    if (now !== index) navigator.vibrate?.(4); // a tick as each theme takes the screen, where a phone can
    index = now;
    d.dataset.look = ids[index];
    for (const i of [index - 1, index, index + 1]) draw(i);
    live.textContent = `${t(LOOK_NAME[ids[index]])}, ${index + 1}/${ids.length}`;
    prev.disabled = index === 0; next.disabled = index === ids.length - 1;
    dotEls.forEach((b, i) => (i === index ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  };
  pages.addEventListener("scroll", () => { raf ||= requestAnimationFrame(place); }, { passive: true });
  const onResize = () => { pages.scrollLeft = index * width(); place(); };
  addEventListener("resize", onResize);

  const showMode = () => { mode.innerHTML = icon(dark ? PIC.brightness : MOON_PATH); mode.setAttribute("aria-label", t(dark ? "밝게 보기" : "어둡게 보기")); };
  showMode();
  mode.addEventListener("click", () => {
    dark = !dark;
    d.classList.add("flipping"); // the colours cross over, rather than jump
    d.style.colorScheme = dark ? "dark" : "light";
    showMode();
    if (!reduceMotion()) mode.firstChild.animate([{ rotate: "-90deg", scale: 0.4, opacity: 0 }, { rotate: "0deg", scale: 1, opacity: 1 }], { duration: 460, easing: "cubic-bezier(.3, 1.5, .5, 1)" });
    clearTimeout(flip); flip = setTimeout(() => d.classList.remove("flipping"), 520);
  });

  // in place before it shows: on the theme pressed, it and those either side drawn
  pages.scrollLeft = index * width();
  live.textContent = "";
  place();
  const card = lookCard(from), r = card?.getBoundingClientRect(), motion = !reduceMotion();
  if (motion && seen(r)) {
    d.animate([{ clipPath: insetOf(r), opacity: 0 }, { opacity: 1, offset: 0.3 }, { clipPath: WHOLE, opacity: 1 }], { duration: 500, easing: SHEET_EASE });
    shells[index].firstChild?.animate([{ scale: 0.93 }, { scale: 1 }], { duration: 560, easing: SHEET_EASE });
    top.animate([{ opacity: 0, translate: "0 -10px" }, { opacity: 1, translate: "0 0" }], { duration: 340, delay: 220, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" });
    bottom.animate([{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 340, delay: 260, easing: "cubic-bezier(.22, 1, .36, 1)", fill: "backwards" });
  } else d.animate([{ opacity: 0 }, { opacity: 1 }], { duration: motion ? 200 : 1 });

  // 적용 keeps the theme shown, 취소 the one there was; either way it goes back into the card of the one shown
  const finish = async (keep) => {
    if (closing) return;
    closing = true;
    const id = ids[index], chosen = keep && id !== look();
    if (chosen) { useLook(id); saveSettings({ look: id }).then(() => renderSums()); }
    renderLooks();
    const to = lookCard(id), tr = to?.getBoundingClientRect(), motion = !reduceMotion() && seen(tr);
    for (const n of [top, bottom, prev, next]) n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" });
    const gone = motion
      ? d.animate([{ clipPath: WHOLE, opacity: 1 }, { opacity: 1, offset: 0.6 }, { clipPath: insetOf(tr), opacity: 0 }], { duration: 440, easing: SHEET_EASE, fill: "forwards" })
      : d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: reduceMotion() ? 1 : 220, fill: "forwards" });
    if (motion) shells[index].firstChild?.animate([{ scale: 1 }, { scale: 0.93 }], { duration: 440, easing: SHEET_EASE, fill: "forwards" });
    await gone.finished.catch(() => {});
    removeEventListener("resize", onResize);
    d.close(); d.remove(); looker = null;
    if (chosen && !reduceMotion()) to?.animate([{ scale: 0.94 }, { scale: 1.04, offset: 0.55 }, { scale: 1 }], { duration: 460, easing: "ease-out" }); // the card takes it
    to?.closest("button")?.focus({ preventScroll: true });
  };
  cancel.addEventListener("click", () => finish(false));
  apply.addEventListener("click", () => finish(true));
  d.addEventListener("cancel", (e) => { e.preventDefault(); finish(false); }); // Esc
  d.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); go(index + (e.key === "ArrowRight" ? 1 : -1)); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); go(e.key === "Home" ? 0 : ids.length - 1); }
    else if (e.key === "Enter" && !e.target.closest("button")) { e.preventDefault(); finish(true); }
  });
}

// ---- 리퀴드 글래스 on Chromium (desktop, Android): the floating tab bar and 홈's ask box also bend what is behind
// them along their edges, as Apple's glass does: an SVG displacement map made for each one's size and corners,
// used in its backdrop-filter. Safari ignores an SVG filter there (WebKit bug 245510), as Firefox does, so it is
// set on Chromium only; elsewhere the glass is as index.html draws it.
const REFRACTS = !!navigator.userAgentData?.brands?.some((b) => b.brand === "Chromium") && CSS.supports("backdrop-filter", "url(#a) blur(1px)");
const lenses = new Map(); // (SVG_NS is notes.js's) // the element → { filter, w, h }
let lensDefs = null;
const lensSizes = typeof ResizeObserver === "function" ? new ResizeObserver((entries) => { for (const e of entries) shapeLens(e.target); }) : null;

// A displacement map for a rounded rectangle: grey (no bending) inside, and along a rim as wide as `bevel` the
// red and green channels point outwards from the nearest edge, more so nearer it, so what is behind is drawn
// from a little further out, as through the thick edge of a lens.
function lensMap(w, h, radius, bevel) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h), px = img.data, hw = w / 2, hh = h / 2, r = Math.min(radius, hw, hh);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - hw, dy = y + 0.5 - hh, qx = Math.abs(dx) - (hw - r), qy = Math.abs(dy) - (hh - r);
      let dist, nx = 0, ny = 0;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; dist = r - l; nx = (Math.sign(dx) * qx) / l; ny = (Math.sign(dy) * qy) / l; }
      else if (qx > qy) { dist = r - qx; nx = Math.sign(dx); }
      else { dist = r - qy; ny = Math.sign(dy); }
      const k = Math.max(0, 1 - Math.max(0, dist) / bevel) ** 2, i = (y * w + x) * 4;
      px[i] = 128 + nx * k * 127; px[i + 1] = 128 + ny * k * 127; px[i + 2] = 128; px[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}
function shapeLens(target) {
  const lens = lenses.get(target), w = Math.round(target.offsetWidth), h = Math.round(target.offsetHeight);
  if (!lens || !w || !h || (w === lens.w && h === lens.h)) return;
  lens.w = w; lens.h = h;
  const radius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0, image = lens.filter.firstChild;
  for (const n of [lens.filter, image]) { n.setAttribute("width", w); n.setAttribute("height", h); }
  image.setAttribute("href", lensMap(w, h, radius, Math.min(28, h * 0.45)));
}
function setRefraction() {
  const on = REFRACTS && glass();
  document.documentElement.toggleAttribute("data-refract", on);
  if (!on) return;
  if (!lensDefs) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("aria-hidden", "true"); svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    lensDefs = svg.appendChild(document.createElementNS(SVG_NS, "defs"));
    document.body.append(svg);
  }
  // the tab bar, and each ask box (홈's and 대화's, drawn at different times: an id of its own each)
  for (const [target, name] of [[$("tabs"), "lens-tabs"], ...[...document.querySelectorAll(".ask-dock .ask")].map((a) => [a, ""])]) {
    if (!target || lenses.has(target)) continue;
    const id = name || `lens-ask-${lenses.size}`;
    const filter = document.createElementNS(SVG_NS, "filter"), image = document.createElementNS(SVG_NS, "feImage"), bend = document.createElementNS(SVG_NS, "feDisplacementMap");
    filter.id = id;
    for (const [k, v] of [["x", 0], ["y", 0], ["filterUnits", "userSpaceOnUse"], ["primitiveUnits", "userSpaceOnUse"], ["color-interpolation-filters", "sRGB"]]) filter.setAttribute(k, v);
    for (const [k, v] of [["x", 0], ["y", 0], ["preserveAspectRatio", "none"], ["result", "map"]]) image.setAttribute(k, v);
    for (const [k, v] of [["in", "SourceGraphic"], ["in2", "map"], ["scale", 56], ["xChannelSelector", "R"], ["yChannelSelector", "G"]]) bend.setAttribute(k, v);
    filter.append(image, bend);
    lensDefs.append(filter);
    lenses.set(target, { filter, w: 0, h: 0 });
    target.style.setProperty("--lens", `url(#${id})`);
    shapeLens(target);
    lensSizes?.observe(target);
  }
}
setRefraction();
addEventListener("DOMContentLoaded", setRefraction); // after 홈's ask box is drawn (home.js, on window too and earlier: a listener on document would run first)
