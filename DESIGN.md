---
name: Kkachi
description: Kkachi Home, the home screen of a second brain that lives at home: your notes and your day at a glance, and a box to ask at the top.
colors:
  bg: "oklch(0.992 0.002 240)"
  surface: "oklch(0.961 0.002 242)"
  line: "oklch(0.907 0.003 244)"
  text: "oklch(0.22 0.012 250)"
  muted: "oklch(0.482 0.009 249)"
  accent: "oklch(0.535 0.165 42)"
  accent-soft: "oklch(0.951 0.013 40)"
  accent-ink: "oklch(0.992 0.002 240)"
  danger: "oklch(0.52 0.2 25)"
  ok: "oklch(0.62 0.16 150)"
  bg-dark: "oklch(0.185 0.006 250)"
  surface-dark: "oklch(0.234 0.006 250)"
  line-dark: "oklch(0.306 0.006 250)"
  text-dark: "oklch(0.94 0.005 250)"
  muted-dark: "oklch(0.713 0.005 250)"
  accent-dark: "oklch(0.74 0.14 50)"
  accent-soft-dark: "oklch(0.274 0.018 44)"
  accent-ink-dark: "oklch(0.185 0.006 250)"
  danger-dark: "oklch(0.74 0.15 22)"
  ok-dark: "oklch(0.76 0.16 150)"
  raised-dark: "oklch(0.336 0.006 250)"
  dim-dark: "oklch(0.1 0.005 250)"
typography:
  headline:
    fontFamily: "SUIT Variable, Apple SD Gothic Neo, sans-serif"
    fontSize: "23px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  title:
    fontFamily: "SUIT Variable, Apple SD Gothic Neo, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "SUIT Variable, Apple SD Gothic Neo, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "SUIT Variable, Apple SD Gothic Neo, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: "8px"
  field: "12px"
  md: "14px"
  composer: "24px"
  pill: "999px"
spacing:
  "8": "8px"
  "10": "10px"
  "12": "12px"
  "14": "14px"
  "16": "16px"
  "20": "20px"
  "24": "24px"
components:
  button-send:
    backgroundColor: "{colors.text}"
    textColor: "{colors.bg}"
    rounded: "{rounded.pill}"
    size: "44px"
  button-send-disabled:
    backgroundColor: "{colors.line}"
    textColor: "{colors.muted}"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    size: "44px"
  icon-button-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
  pill:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: "7px 12px"
  pill-primary:
    backgroundColor: "{colors.text}"
    textColor: "{colors.bg}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  button-plain:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "13px"
  mic-recording:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  bubble-you:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  bubble-kkachi:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
  composer:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.composer}"
    padding: "4px 6px 6px"
  group:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
  list-row:
    padding: "12px 14px"
  segment:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "3px"
  segment-selected:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
  chip:
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    padding: "3px 8px"
  chip-remembered:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
    rounded: "{rounded.sm}"
    padding: "3px 8px"
  input-field:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "10px 12px"
    height: "44px"
  tab-bar:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.muted}"
    height: "54px"
---

# DESIGN.md: Kkachi web app

<!-- impeccable:design-map -->
Name: Kkachi
Colors: primary: accent oklch(0.535 0.165 42) (홍시, ripe persimmon, in the default theme 까치; every theme is its page, ink and accent both ways, the rest mixed from them, in src/web/tokens.css); secondary: ok oklch(0.62 0.16 150); tertiary: danger oklch(0.52 0.2 25); neutral: bg oklch(0.992 0.002 240); neutral: surface oklch(0.961 0.002 242) (+3 more in the sidecar)
Fonts: SUIT Variable (headline, title, body, label)
Spacing: 8 8px, 10 10px, 12 12px, 14 14px, 16 16px, 20 20px, 24 24px
Radius: sm 8px, field 12px, md 14px, composer 24px, pill 999px
North Star: "The Quiet Home Screen"
Rules:
- The Persimmon Means Listening Rule. The persimmon accent (까치밥, the 홍시 left on the tree for the magpie) appears only when Kkachi is listening or has remembered something, and as the focus ring and the tab in use. `danger` is a true red, kept apart from it. Another theme (외형 › 테마) brings its own accent; it keeps the same meaning.
- The Mixed Theme Rule. A theme is three colours each way (page, ink, accent); surfaces, lines, muted words and the soft accent are mixed from them, never picked one by one, and every theme passes the contrast test light and dark, and on 리퀴드 글래스.
- The Green Is a State Rule. `ok` green is a device's light, not a second accent.
- The Shelf Colour Rule. The five shelf colours (`--shelf-*`, low chroma) name a note's shelf in the note graph and its legend only, nowhere else.
- The Keep-All Rule. Korean breaks between words (`word-break: keep-all`); names that come from people (devices, conversations) may also break anywhere so they never overflow.
- The Two Edges Rule. A screen's edge is 20px in (32px from 768px), a group's 14px inside its surface; what is seen lines up on them, while tap areas (44px at least) may run past.
- The Lightness-Step Rule. Dark mode has no shadows; a thing above is a step lighter.
- The One Icon Set Rule. Every icon is a Material Symbol, Rounded, weight 400, outlined (src/web/symbols.js, drawn by icon(name)); only the tab in use and the stop button's square are filled. No hand-drawn icons, no icon font.
Elevation:
- Soft lift: 0 1px 2px oklch(0.2 0.02 250 / .12)
- Drag lift: 12px 0 32px oklch(0.2 0.02 250 / .14) with the soft lift, on a widget being dragged
- Shadow: one soft elevation 0 1px 2px in light mode only; dark mode uses lightness steps.
Don't:
- Don't use the magpie beyond the app icon and logo; a full-screen magpie illustration was rejected as kitschy.
- Don't play anything when the app opens or a conversation is restored.
- Don't animate box-shadow: the voice halo is a scaled disc, so focus rings appear at once.
- Don't put a bar under the composer; in the conversation, the conversation is the screen (홈, the first screen, is widgets: .impeccable/design-full.md, Screens).
- Don't block pinch zoom (no `user-scalable=no`).
Do:
- Do keep persimmon for listening and remembering (The Persimmon Means Listening Rule).
- Do make everything pressed at least 44px to tap, and line up what is seen on the two edges.
- Do show disabled with colour and cursor (`line` and `muted`), never opacity alone.
- Do animate only transform, opacity and colour, with `--ease-out`, and keep the fades under reduced motion.
- (+1 more)
Map: src/web/index.html
Map: docs/design.md
Map: assets/icon/recolor.py
Map: assets/icon/
Map: src/web/icon.png
Map: src/conversations.ts
Map: src/web/vendor/
Map: docs/banner-light.svg
Full: .impeccable/design-full.md (read a section when you need its detail)
