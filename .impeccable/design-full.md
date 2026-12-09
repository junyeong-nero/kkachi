---
name: Kkachi
description: Kkachi Home, the home screen of a second brain that lives at home: your notes and your day at a glance, and a box to ask at the top.
colors:
  bg: "oklch(0.992 0.002 240)"
  surface: "oklch(0.962 0.005 240)"
  line: "oklch(0.905 0.007 240)"
  text: "oklch(0.22 0.012 250)"
  muted: "oklch(0.49 0.014 250)"
  accent: "oklch(0.55 0.165 42)"
  accent-soft: "oklch(0.965 0.025 50)"
  accent-ink: "oklch(0.99 0.004 48)"
  danger: "oklch(0.55 0.2 25)"
  ok: "oklch(0.62 0.16 150)"
  bg-dark: "oklch(0.185 0.006 250)"
  surface-dark: "oklch(0.235 0.008 250)"
  line-dark: "oklch(0.31 0.01 250)"
  text-dark: "oklch(0.94 0.005 250)"
  muted-dark: "oklch(0.71 0.012 250)"
  accent-dark: "oklch(0.74 0.14 50)"
  accent-soft-dark: "oklch(0.3 0.06 45)"
  accent-ink-dark: "oklch(0.2 0.03 48)"
  danger-dark: "oklch(0.7 0.17 22)"
  ok-dark: "oklch(0.76 0.16 150)"
  raised-dark: "oklch(0.34 0.01 250)"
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

Single source of truth for the visual system of Kkachi Home (까치 홈, the app on the user's phone: `src/web/index.html`) and of the `/device` page. Interaction design (voice flow, states, latency) lives in [docs/design.md](docs/design.md).

## Overview

**Creative North Star: "The Quiet Home Screen"**

Kkachi is a second brain that lives at home: you talk, and it writes your notes, tidies them and answers from them. Kkachi Home is its face, mostly read, not written in. It opens on 홈: what matters today and what Kkachi has kept (the weather, the calendar, the notes and projects, the rooms) as widgets read at a glance, as on an iPhone's home screen, with a box at the top to ask anything. A conversation, once started, is the whole screen, in the familiar chat layout (your words right, Kkachi's answer left); the notes are a tab away, by shelf, by topic or as a graph. Plain neutral surfaces, one accent, because a tool looked at every day rewards what people already know. (It was "The Quiet Text Assistant" while the conversation was the first screen.)

The brand stays out of the way. The magpie is the app icon and nothing more, and the persimmon left on the tree for it (까치밥: a 홍시, the old custom of leaving the last ripe ones for the magpies) is the only colour with a voice: it means Kkachi is listening or has remembered something. Depth comes from lightness steps rather than shadows, and motion only says where something came from or that a tap was taken.

**Key Characteristics:**
- Calm, clear, quick, trustworthy.
- One accent (ripe persimmon, 홍시) with a fixed meaning.
- Home first: 홈 read at a glance, the box to ask always at its top; a conversation full screen, with no bar over it; the four main pages a tab apart.
- Flat surfaces, lightness steps for depth, one soft shadow in light mode.
- Small, quick motion tied to what just happened; none when the app opens.

### Discovery

- **Artifact**: the home screen of a personal second brain (widgets of the day and of the notes, under a box to ask), its conversations and its notes; text-first with optional dictation and read-aloud (Operate mode). Used one-handed on a phone, and on a tablet or a computer.
- **Who / job**: one person and the second brain that keeps their notes. Primary actions: glance at 홈; ask (type or dictate something, check it, send); read the notes Kkachi keeps.
- **Brief**: clean and neutral like other AI products; the magpie (까치) appears only as the app icon and logo, the way Kitsune uses its fox. An earlier full-screen magpie illustration was rejected as kitschy.
- **Adjectives**: calm, clear, quick, trustworthy. Essence: *quiet home screen*.

### Commitments

- **Aesthetic**: plain neutral surfaces, one accent, content first. Familiar patterns, an iPhone's home screen of widgets and the chat layout (your words right, Kkachi's answer left), because Operate mode rewards familiarity.
- **Signature move**: the mic button that draws your live voice level as a halo while recording, and "remembered" chips in the same persimmon. The persimmon only ever means "Kkachi is listening" or "Kkachi remembered this".
- **Symbol**: a chubby magpie seen from the side, facing right (black head and back, a white belly, a short black beak, a white dot for the eye, the long tail held up behind it), on a teal tile `#5DB8AE`, drawn by hand in `assets/icon/icon-side.svg`: the outline around two circles (the body and the head), a round-ended bar for the tail, a wedge for the beak. It is drawn to be made out small and from far: the beak and the tail are in the outline, so it says bird at 16px before anything inside it is made out, and the eye may be lost without losing the bird. The tile is the teal of a magpie's wing, light enough for the black (8.1:1) and dark enough for the white (2.4:1; a logo is not held to the 3:1 of the interface's marks, and the bird is told by its black): on a see-through background one of the two was always lost, the white belly on a light page, the black body on a dark page and on an iPhone's home screen, which fills what is see-through with black. It replaced the round magpie perched on a branch and looking at the viewer (`icon-perch.svg`, on a transparent background, after a photo of a fluffy long-tailed tit): cute, but a third of its square, and its eyes, feet and branch a pixel or two wide where it is shown small (28px on a device's page, 16px in a tab). Before that, a side-facing head-and-shoulders mark generated with Codex image generation (`icon-b.png` on deep ink `#16181C`, lifted onto mint or transparent by `assets/icon/recolor.py`) looked odd as the app icon, and a stiff, fully frontal magpie looked odder; this one is the whole bird, not a head cut off at the shoulders. Used for the app icon and the header logo only. The older marks and the two unused candidates (perched profile on off-white, in flight on pale teal) are in `assets/icon/`. The PNGs are rendered from `icon-side.svg` (e.g. with `@resvg/resvg-js`): `apple-touch-icon.png` (180) as drawn, a full square, because an iPhone cuts the corners itself; `src/web/icon.png` (512) and `favicon.png` (64, also `services/devices/icon.png`) with `rx="225"` on the tile (22%, inside the 14px of 56 and the 8px of 28 that the pages round it to), because a page and a tab show an image as it is.

## Colors

Near-white and near-black neutrals with a faint cool tint (hue 240 to 250), and one persimmon orange, the 까치밥 left on the tree (it was the teal of the magpie's wing until December 2026). That is the default theme, 까치. All of it is in one file, `src/web/tokens.css`, each colour `light-dark(light, dark)` and `color-scheme` choosing (the phone, or 외형's 화면 as `data-theme`).

A theme (외형 › 테마, a server setting the device pages follow, `data-look`) is three colours each way, as a Codex theme is: the page (`bg`), the ink (`text`) and the accent. The rest is mixed from them in OKLab: `surface` is the page with 4% ink (6.5% dark), `line` 11% (16%), `muted` 66% ink (70%; a theme with pale ink sets more), `raised` the page toward white (a 20% ink step dark), `accent-soft` 9% accent (16%), the focus ring the accent at 35% (40%), and `accent-ink` and the button's words are the page. A theme may set its own red and its fonts: one for everything (Codex, Linear, Notion and GitHub use the system's) and one for reading, the titles, Kkachi's replies and the notes (Claude's is a serif, Noto Serif KR, fetched only while it is chosen). The twelve are 까치, Claude (ivory `#faf9f5` and slate, clay), Codex (white and `#181818`, its blue), Linear, Notion, GitHub, Catppuccin (Latte and Mocha), Dracula (Alucard and Dracula), Tokyo Night (Day and Night), Nord, Solarized and Gruvbox; an accent too faint for words is darkened (light) or lightened (dark) until it reads. `tests/tokens.test.ts` holds every theme to 4.5:1 for words and 3:1 for marks in both modes, and on the glass (docs/widgets.md).

**리퀴드 글래스** (외형, a switch on this device, `data-glass`, any theme): `bg` becomes glass, white at 70% in light and a lighter step at 45% in dark, and `surface` the same at 55% (45%); `line` is the ink at 12% (16%). The page is the wall (the theme's page colour) with the accent's glow from two sides, at 10% (12%): faint, as the words on the glass keep the theme's colours and must read where the glow is strongest. Panes of glass (groups, widgets, the ask box, the composer, the hours strip, segmented tracks) are lit along the rim (`--rim`: white at 75% along the top, a white hairline round, a faint shade along the bottom), carry a sheen across their upper part (`--sheen`, white at 60% fading by 46%, 8% dark) and stand off the wall on a contact and a wide soft shadow (`--lift`); bubbles and inner chips the rim only. Pressed, a widget or tab gives (96%) in 110ms and springs back with a small overshoot (460ms, `cubic-bezier(.3, 1.55, .5, 1)`). On a phone the tab bar floats as a thicker pane of glass (14px from the sides, above the home indicator, 32px corners) and the pages scroll under it; the tab in use sits on a drop of glass (accent at 13%, with the sheen and a lit edge) that runs to the next tab chosen, drawn out up to 35% on the way and settling with a little give (560ms), the arriving icon swelling to 118% and back. It, 홈's ask box and the 위젯 편집 sheet blur what passes behind them (24px, saturate 180%). On Chromium only (Android, desktop), the floating tab bar and the ask box also bend what is behind them along their edges: an SVG displacement map drawn for each one's size and corners (a rim 28px wide, bending up to 28px outward) in their backdrop-filter, their frost thinner (the bar's words and icons keep a soft halo of the page's colour); Safari and Firefox ignore an SVG filter there. No glass library is used: on iPhone they refract a snapshot of the page, which does not follow Kkachi's scrolling panes and costs seconds to capture (docs/widgets.md).

### Primary
- **Ripe Persimmon, 홍시** (`accent`): the tab in use, the mic while recording, the voice halo (`accent-soft`), remembered chips, links in replies, the focus ring (`accent` at 35 to 40%), the caret and the composer's border while typing. `accent-ink` is the icon and text colour on it. In another theme its accent takes this place and this meaning.

### Neutral
- **Paper** (`bg`): the screen, Kkachi's outlined bubble, the tab bar, fields and pills.
- **Mist** (`surface`): your bubble, the composer, grouped lists, segmented tracks, the plain button.
- **Hairline** (`line`): borders, dividers, a pressed row, the disabled send button.
- **Ink** (`text`) and **Slate** (`muted`): words, and everything secondary (states, notes, small headings). `text` is also the filled button: send, the primary pill, a switch that is on.

### Status
- **Ember** (`danger`): errors, a server that does not answer, deleting.
- **Leaf** (`ok`): the light of a device that can be used.

### Named Rules
**The Persimmon Means Listening Rule.** The persimmon appears only when Kkachi is listening or has remembered something (and as the focus ring and the tab in use). Never as decoration, never for a state. `danger` is a true red (hue 22 to 25), kept apart from it, and the graph's shelf colours are low in chroma.

**The Green Is a State Rule.** `ok` green is a device's light, not a second accent.

| Role | Light | Dark |
|---|---|---|
| bg | `oklch(0.992 0.002 240)` | `oklch(0.185 0.006 250)` |
| surface | `oklch(0.961 0.002 242)` | `oklch(0.234 0.006 250)` |
| line | `oklch(0.907 0.003 244)` | `oklch(0.306 0.006 250)` |
| text | `oklch(0.22 0.012 250)` | `oklch(0.94 0.005 250)` |
| muted | `oklch(0.482 0.009 249)` | `oklch(0.713 0.005 250)` |
| accent (ripe persimmon, H≈42 to 50; 5.4:1 on `bg` and 4.8:1 on `accent-soft` in light) | `oklch(0.535 0.165 42)` | `oklch(0.74 0.14 50)` |
| accent-soft | `oklch(0.951 0.013 40)` | `oklch(0.274 0.018 44)` |
| accent-ink (icons and text on the accent: the page) | `oklch(0.992 0.002 240)` | `oklch(0.185 0.006 250)` |
| danger (red, apart from the accent) | `oklch(0.52 0.2 25)` | `oklch(0.74 0.15 22)` |
| ok (the green light: it can be used) | `oklch(0.62 0.16 150)` | `oklch(0.76 0.16 150)` |
| dim (the `/device` lamp's dimmer) | | `oklch(0.1 0.005 250)` |

(The table is 까치's.)

**당겨서 새로고침** on 홈 (home.js), by touch: drawn down from its top, the page follows the finger with growing resistance (up to 128px), and above it a `muted` spinner of twelve ticks fills in one by one, clockwise from the top; past 64px it swells (124%, a spring) and a phone that can ticks. Let go there and the page springs back to rest 52px down while the spinner turns a tick at a time (900ms a turn, the bright tick leading), at least 0.7 seconds while 홈 is read again (the server reading the weather and the calendar anew when over a minute old); then it shrinks away and the page springs home (460ms, the iOS sheet curve). Let go before 64px and it just springs home. Not while the widgets shake, with the keyboard up or a sheet open, nor when 홈 is scrolled down. A screen reader hears that 홈 is up to date, or that it could not be refreshed (also a notice that stays, with why and 다시 시도). 외형 › 테마 is a grid of the themes (three across, four from 600px), each a small page in its own colours and reading font, light or dark as the app is now: `bg` with a `line` hairline, "Aa" in its ink and a 10px dot of its accent, over a `surface` card holding two `muted` lines and a short accent bar; its name under it, the chosen one ringed in 2px of its accent and its name in `text` 600. Under the grid, 리퀴드 글래스 is a row with a switch. A card rests ringed in its accent while in use; hovered it rises 2px, pressed it gives (95%) and springs back, and it opens 테마 고르기.

**테마 고르기** (looks.js), as an iPhone's wallpapers are chosen: the themes full screen, one after another, swiped (scroll snap, one at a time). Each page is 홈 in its theme as wide as 홈 is on this screen, the ask box, this device's widgets and the tab bar (glass when the glass is on; on a computer the rail, with 홈 beside it and what is over the pages beside it too), seen through its page as a window (clip-path) onto a screen fixed behind it, so a swipe passes the next theme over the same widgets, its edge following the finger. Over the pages, in the theme under the finger (its colours crossing over in 320ms): 취소 (a frosted pill) at the left, 적용 (the filled button) at the right, and between them the theme's name in its reading font over four dots of its colours (page, card, ink, accent), each name sliding 72px and fading with the finger; at the bottom a frosted capsule with 밝게/어둡게 (the sun or the moon, turning in as it changes, the previews' colours crossing over in 460ms) and a dot for each theme, the one shown drawn out to 18px, following the finger; at the sides on a computer, round buttons to the one before and after; ←/→, Home/End and Enter work. It opens out of the card pressed: a window from the card's rect to the whole screen (500ms, the iOS sheet curve), the page within settling from 93%, the controls coming in after 220ms. 적용 sets the theme at once and the window closes into the card of the theme shown, which then takes it with a little pop; 취소 or Esc closes the same way, keeping the theme there was. With less motion it fades in and out.

## Typography

**Body Font:** SUIT Variable (with Apple SD Gothic Neo, sans-serif)

**Character:** one Korean-native sans for everything, set plainly; hierarchy comes from four sizes and two weights.

### Hierarchy
- **Headline** (700, 23px, 1.3, -0.015em): the first line of every page (설정, a device, 기기 추가).
- **Title** (700, 19px, 1.35): section headings in pages, the greeting in an empty conversation, headings inside replies.
- **Body** (400, 16px, 1.55): messages, replies, row names (600 there), buttons.
- **Label** (400, 13px, 1.5): states under a row's name, notes, chips, the home pill, small `muted` headings over groups (600).

All sizes follow the 글자 크기 setting (`--scale`, 14 to 24px body). Text fields never go under 16px, so iOS does not zoom.

- **Type**: SUIT Variable (Korean-native sans; not Inter/Pretendard by reflex). Scale ratio 1.2 from 16px: 13 / 16 / 19 / 23. Korean line breaks with `word-break: keep-all`.

### Named Rules
**The Keep-All Rule.** Korean breaks between words (`word-break: keep-all`); names that come from people (devices, conversations) may also break anywhere so they never overflow.

## Layout

One column, phone first. Every screen, 홈, the pages and the conversation, is a centred column of one width, 760px (`--column` in tokens.css), so going from tab to tab on a tablet or a computer a page's title and edges stay where they were; on a screen wide enough for six cells (from 1112px) 홈 alone is wider, up to 1146px, its widgets six across; from 1024px the tab bar becomes a rail at the left. The details are in Craft decisions: **Screens**, **Screens by width** and **Edges**.

- **Spacing**: mostly 8, 10, 12, 14, 16, 20 and 24px, with 3 to 9px insets inside dense controls (chips, segments, table cells). Hallmark's 4px scale is noted, not adopted: the 10 and 14px values set the bubble and card padding, and changing them is a layout change, not a polish.

### Named Rules
**The Two Edges Rule.** A screen's edge is 20px in (32px from 768px), a group's 14px inside its surface; what is seen lines up on them, while tap areas (44px at least) may run past.

## Elevation & Depth

Flat. Depth is a lightness step: `surface` on `bg`, `line` for a pressed row, and in dark mode `raised` a step lighter than its track. Two shadows exist, both in light mode only.

### Shadow Vocabulary
- **Soft lift** (`box-shadow: 0 1px 2px oklch(0.2 0.02 250 / .12)`): the chosen part of a segmented control.
- **Drag lift** (`box-shadow: 12px 0 32px oklch(0.2 0.02 250 / .14)` with the soft lift): a widget being dragged on 홈.

- **Shadow**: one soft elevation `0 1px 2px` in light mode only; dark mode uses lightness steps.

### Named Rules
**The Lightness-Step Rule.** Dark mode has no shadows; a thing above is a step lighter.

## Shapes

Soft, consistent corners and round controls; no hard edges, no decorative outlines.

- **Radius**: 8px (chips, small controls), 14px (bubbles, groups, sheet), pill (buttons, mic).
- Also: 24px for the composer card, 12px for text fields, 11px for a segment inside its 14px track. A bubble's corner nearest its speaker is 4px (bottom right for yours, bottom left for Kkachi's). Pictures in rows and lights are circles.

## Components

Restrained and familiar: system-like rows and pills, each control 44px to tap at least. Full behaviour is in Craft decisions.

### Buttons
- **Shape:** round (pill) for send, mic, photo and every pill; 14px corners for icon buttons and the plain button.
- **Primary:** send and the primary pill are filled `text` with `bg` ink.
- **Hover / Focus:** a `surface` fill on hover (pointer devices only), `line` while pressed, and a 3px `accent` focus ring that appears at once. Pressed icon buttons, mic, send and the home pill give to .94.
- **Secondary:** a pill on `bg` with a `line` border; the plain button is `surface`, 600. Disabled is never opacity alone: send goes `line` with a `muted` arrow.

### Chips
- **Style:** 13px `muted`, a `line` border, 8px corners, under a reply. One that is pressed (a note under a reply, a tag, a topic) is 32px tall and 44px to tap, its rows 12px apart.
- **State:** a remembered note is `accent` on `accent-soft`, 600, no border.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** `surface`, rows divided by hairlines.
- **Shadow Strategy:** none (Elevation & Depth).
- **Internal Padding:** rows 12px 14px; a row is a round picture, a name and a `muted` state, and a control or chevron at the end.

### Inputs / Fields
- **Style:** `bg`, 1px `line`, 12px corners, 44px tall, a small `muted` label above.
- **Focus:** the `accent` ring; in the composer the card's border turns `accent` instead.

### Navigation
- **Style:** a tab bar of four main pages (홈, 대화, 기기, 노트), each a 24px icon over its name (13px, 600), `muted` and outlined, the one in use `accent` and filled (home, chat_bubble, smartphone, description), on `bg` over a hairline. At the bottom on a phone or tablet, on the main pages only (on a tablet the tabs together in the middle); a rail at the left from 1024px, on every screen.

### Icons
- **Icons** are Google's Material Symbols, **Rounded**, weight 400, no fill, at 24px (Apache License 2.0): every icon in Kkachi Home, the weather and the device page, in `currentColor`. Only the tab in use and the stop button's square are filled (hollow, the square reads as a frame, not as stop). They are kept as paths, only the ones used (`src/web/symbols.js`, copied as Google publishes them; the device page keeps its own few), and drawn by `icon(name)`: no icon font, nothing loaded from outside, nothing to flash in. Not icons, and drawn by hand: the app icon (the magpie), the analog clock's face and the pull-to-refresh spinner. Before, they were hand-drawn 2px line icons; one set now, the same shapes as the phone's own apps. The widget sizes in the hold menu are a small square (crop_square drawn at 62%), a wide rectangle and a large square.

### Composer (signature)
One `surface` card with 24px corners: photos waiting, the text box across its width, and a row of buttons, `(photo) ……… (mic) (send)`, the home pill after the photo button only while home does not answer. It grows upward as one piece. While Kkachi answers and nothing waits to be sent, send is the stop button: the same filled disc with a filled square.

### Mic (signature)
Transparent at rest; recording it is `accent` with `accent-ink` and a halo behind it scaled by the voice level; transcribing, an `accent` arc spins around it.

### Switch and segmented control
A 38 by 22px switch, `line` off and `text` on, acting at once. Segmented controls are a `surface` track with the chosen part `raised`. In a group, itself `surface`, the track has a `line` hairline round it: without one the part not chosen was only grey words beside a white button.

### Motion
- **Motion**: `--ease-out: cubic-bezier(.22,1,.36,1)`, 120ms / 200ms. Only transform, opacity, color. Reduced motion keeps color and opacity changes, drops movement. The voice-level halo is a disc behind the mic scaled with transform, never an animated box-shadow, so focus rings appear at once.
  - Small motion only for what just happened, never for a restored conversation: a message sent rises in 8px (220ms), Kkachi's bubble 90ms after it; 새 대화 fades the old turns out (160ms) and the greeting rises in; the send button pops once (scale 1.12) when there is something to send; icon buttons, the mic, send and the home pill give to .94 while held; the home light pulses once when it changes. On the device page an exchange done settles into the list (bright to dim, 26px to its past size, 500ms) and the next rises in; the talk pad gives to .96 while held and breathes (1.04, 1.8s) while waiting for the answer; the connection light blinks slowly while it reconnects. Reduced motion: none of these.
- **What moves** (Kkachi Home; asked for, and added with impeccable's animate and the deslop motion reference): motion says where something came from or that a tap was taken, and nothing plays when the app opens. Reduced motion keeps every fade and drops every movement.
  - A page opened from a main page comes 12px from the right with a fade (260ms). A tab pressed changes the screen at once; pressed again, its page scrolls to the top.
  - A switch moves where it is, its knob widening while held, and its row dims after it (200ms); the list is drawn again only once it has moved. Before, the list was redrawn at once and the switch was never seen to move.
  - Going back brings the main page (or the conversation) 12px from the left with a fade (260ms), the mirror of a page coming in. Reduced motion: the fade only.
  - The toast comes 8px down from the top edge as it fades in. After something that can be taken back (a widget taken off 홈, a memo saved, an event added, a conversation deleted) it stays six seconds with 되돌리기 after its words (700, underlined, 44px to tap); it is as wide as its words, up to the screen. Something asked for that could not be done is a notice that stays until it is closed: what was not done (600) over why, then 다시 시도 (drawn as 되돌리기 is) and × (44px to tap, beside 다시 시도's without running into it). Staying, it does not lie over the page as a passing toast does: it takes a row of its own at the top, 8px above and below, and the screen showing starts under it, so a back button or a title is never covered; it is first in the page, so Tab reaches its buttons first, and a screen reader hears it at once (an alert). 다시 시도 pressed, it stays in place saying 시도 중… (300ms at least, so a try that fails at once is still seen) until the answer brings another notice, or none: then it worked and it goes. The `/device` page is left as it was: it sits lit in a room all day.
  - Moving a widget on 홈 while they shake: the widgets that make room glide to their new cells (240ms, the sheet's curve), and the one let go glides from the finger into its own, settling from its lift. Reduced motion: they change places at once. Where it goes is worked out from the grid (the order that puts its cells under the finger, or nearest it, as the dense grid would lay them out: put anywhere in the order, or trading places with one other widget, the only way to reach a cell the grid filled by moving a widget up into a gap), not by moving it and measuring, which with widgets of different sizes swung between two orders under a still finger; and the pointer is followed on the document, since moving the widget in the grid loses its pointer capture. A widget held and moved on is picked up the same way, the menu closing under the finger with no motion of its own; a touch is followed by its touch events too, since its pointer may be cancelled under the menu that covers it.

## Do's and Don'ts

### Do:
- **Do** keep the persimmon for listening and remembering (The Persimmon Means Listening Rule).
- **Do** make everything pressed at least 44px to tap, and line up what is seen on the two edges.
- **Do** show disabled with colour and cursor (`line` and `muted`), never opacity alone.
- **Do** animate only transform, opacity and colour, with `--ease-out`, and keep the fades under reduced motion.
- **Do** design dark mode per token, with lightness steps for depth.

### Don't:
- **Don't** use the magpie beyond the app icon and logo; a full-screen magpie illustration was rejected as kitschy.
- **Don't** play anything when the app opens or a conversation is restored.
- **Don't** animate box-shadow: the voice halo is a scaled disc, so focus rings appear at once.
- **Don't** put a bar under the composer; in the conversation, the conversation is the screen (홈 is the first screen).
- **Don't** block pinch zoom (no `user-scalable=no`).

## Craft decisions

- **Screens**: Kkachi Home is the face of a second brain that lives at home: the app opens on 홈 (below); the four main pages are 홈, 대화, 기기 and 노트, each a tab of the bar at the bottom (a house, a speech bubble, a phone, a page; see Style). Each main page starts with the bar of 홈: its name as a 23px heading and its buttons at the right as outlined pills (기기: 기기 추가; 노트: 메모 쓰기). 대화 has 홈's ask box under its bar instead of a button, kept at its top, over the conversation going on and the earlier ones. 홈's own top (its ask box and conversations) is taken off in 홈 편집 with a − at its top left as a widget is, and put back first in 위젯 추가 as 대화 (a picture of the box); taken off, 홈 is its widgets. The conversation is a screen of its own, opened from the top of 홈 or from 대화, with no tab bar on a phone, so nothing sits under the composer. 대화 lists the conversations newest first (Pi's session files, `src/conversations.ts`): the first thing said, two lines at most, and when it last went on; the one going on now says 지금 대화 and is semibold; each row ends in a chevron, as every row that opens something does. One tapped is opened again (Pi switches to it) and shown in the transcript. One held down half a second (or right-clicked) lifts as a widget does, on `surface`, with 대화 삭제 (the bin, in `danger`) under it: deleted, it leaves the list at once and the toast offers 되돌리기 (the server sets its file aside for a minute, then removes it); the one going on leaves an empty conversation, and brought back is going on again. 기기 has the devices as a grouped list. 노트's 메모 쓰기 opens a page with a `surface` text box and a filled 저장 pill at its lower right, saved at once as a note in inbox/, the librarian sorting it later); under the bar, a search field (`surface`, 44px, no border) and under it the notes of the memory repo, read only (`src/notes.ts`): grouped under small `muted` headings by where they are kept (프로젝트, 생활·업무, 자료, 정리 전, 보관), each its title and the day it last changed, newest first; while searching, one group of the notes with every word, each with its first matching line (two lines at most). A note opens as a page: its title, `muted` where it is kept and the day, then a row of 이 노트로 대화 (a filled pill), its topic ("건강 ›", when the topic has other notes) and its tags ("#health") as outlined chips, then its Markdown as replies are drawn, then 연결된 노트 (see Notes); a link to another note opens that note here, and the notes linking to it are listed under it (이 노트를 가리키는 노트). The note chips under a reply open their note too, and back from it returns to the conversation. A device, 기기 추가, a note, a memo, 설정 (the gear on 홈) and 홈's own pages open as a page with a `muted` back button above the heading, named for the main page it goes back to ("‹ 홈", "‹ 기기", "‹ 노트"). Every page starts with a 23px heading and at most one `muted` paragraph; no label sits above a heading. The conversation's top bar has the same `muted` back button at the left, to the main page it was opened from (‹ 홈 or ‹ 대화), and a + at the right that starts a new conversation (also on 대화). 홈 (`src/web/home.js`) starts with its bar (홈 as a 23px heading, then at the right 편집, an outlined pill as the other pages' buttons are, and a `muted` gear for 설정; 편집 was a square with a pen, which is a new chat in other apps), then what is done most, fixed in place: a box to ask in a new conversation, which stays at the top on `bg` while 홈 scrolls under it (the composer's card: `surface`, 24px corners, a `line` border that turns `accent` while typing, 19px text, the camera at its lower left, a mic and the filled send button at its lower right; photos wait above the words as 64px thumbnails, as in the composer; sending always starts a new conversation, and the mic opens in that tap and the new conversation around it, taking the words and photos to its composer); under it, apart from it, a group of rows: the conversation going on (its first words, 이어서 말하기 and when) and 지난 대화 with how many (대화). On a wide 홈 (six across, below) the two stand side by side in one band kept at the top on `bg`: the ask box over the first four cells, the rows over the last two, each as tall as the taller (the ask box's buttons stay at its foot); with no conversations yet the ask box takes the whole width. The writing of a memo is called 메모 쓰기 everywhere. Then widgets on a grid of square cells, two across on a phone, three when the grid is 480px wide, four from 640px and six from 960px (12px apart, the cell a half, a third, a quarter or a sixth of 홈, so 150 to 235px on any screen: an iPad mini upright has four, Split View three, a computer or an iPad on its side six; the grid goes by its own width, a container query, not the screen's). Six fit from a 1112px screen (the rail, the sides and six cells of 150px); from there 홈 alone is wider than the column, up to 1146px (`--column-wide`: six cells as large as the column's four, 181px), and the other pages keep theirs, so on a wide screen 홈's title sits further left than theirs. A wide clock keeps its time on one line, its face taking what is left. A list in a widget shows whole rows only: one that does not fit wraps out of sight, so a smaller cell shows fewer rows rather than half of one, filled densely. A widget is small (one cell), wide (two across) or large (two by two): `surface`, 14px corners as the groups above it, 14px inside, no border or shadow (on 리퀴드 글래스 a pane of glass, as everything is); a small `muted` label with a 16px line icon at its top, one large figure (34px, 600, tabular) where it has one, `muted` 13px lines, and lists as 36px rows over hairlines. The widgets: 시계 (small: an analog face on `bg`, hands in `text`; wide: the time large with the date, and the face), 날씨 (the place, the temperature, a line icon with the condition, highs and lows; wide adds the next six hours; large also the next five days), 일정 (the weekday and the day's number; small: the next event; wide and large: the soonest events however far off, as many as fit, each `muted` when (its month too when not this one; an all-day event its day alone, the room being the title's) and the title), 메모 (small: opens the memo page; wide: writes in place, 저장 as a small filled pill at its lower right; not on 홈 at first), 기기 (small: on and all as a figure, under it what that comes to in words, 1대 켜져 있어요 or 모두 꺼져 있어요, since 0/1 over 켜져 있어요 read as the opposite, and a light for each; wide and large: up to four or eight devices, each a `bg` chip with its picture, name and state), 노트 (the library: the number of notes and the latest; wide and large list the latest; a tap opens 노트), 진행 중인 프로젝트 and 정리 전 (not on 홈 at first), and 핀 노트 (a push pin; one note kept on 홈, as many as wanted: `muted` its shelf and day, its title at 19px, and in wide and large its first lines as plain `muted` text, three or eleven; added from a note's page with 홈에 고정, an outlined pill beside 이 노트로 대화 that then says 홈에서 빼기; in 위젯 추가 its button is 노트 고르기, to 노트). A widget that opens something is pressed as a row is (`line`). Each widget is one `registerWidget({...})` (docs/widgets.md); 위젯 추가 reads what its previews need. Held down half a second (or right-clicked), a widget lifts where it is (scale 1.03, a soft wide shadow) over 홈 blurred 14px under `scrim`, with a menu under it, or over it when there is no room (a `raised` card 250px wide, 14px corners, lined up with the widget's nearer edge, growing in from 92%): a row of its sizes as outlined shapes (the one it is on a `surface` pill), then 위젯 편집 (an ⓘ), 홈 편집 (the square and pen) and 위젯 제거 (⊖, in `danger`), each 48px with its icon at the right as on an iPhone; a tap outside or Esc closes it. 위젯 편집 is a sheet from the bottom (22px top corners, `bg`; in the middle, 440px wide, on a wide screen): the name, the widget as it will look, then 크기 and, as segments, how it lays out what it shows at that size (the clock's 종류, 아날로그 or 디지털; the weather's 예보, 시간별 or 며칠; the calendar's 보기, 목록 or 다음 일정; the notes' 보기, 최근 노트 or 보관함; the devices', 모두 or 켜진 것만; a pinned note's, 본문 or 목차), a `muted` note when another size has more to choose, every choice taking effect at once, and 완료. How it looks is the theme's. The layouts: 며칠 on a wide weather is five days across (the day, its weather, the high and the low in `muted`), on a large one five rows each with its low and high either side of a 4px `line` bar, the span `muted` on one scale for all; 다음 일정 is the next event's time in `muted` over its title (19px, 23px large), and what comes after it (그다음 ·, one line, wide; a list, large); 보관함 is each shelf's count (19px) under its name with an 8px dot in the graph's shelf colour, two by two (four across wide; the latest four notes under them large); 목차 is the note's ## and ### headings as a list, ### set in 14px and `muted`. With 홈 편집, or the edit button, the widgets shake (a 0.7° rock, 280ms, neighbours out of step; none under reduced motion): tapped, one opens 위젯 편집; dragged, one follows the finger, lifted (scale 1.04, with the drag lift) while the others move round it, and the page scrolls near its top and bottom; a `muted` disc with − at the top left takes one off (at once; the toast offers 되돌리기, which puts it back where it was, as it was set), and a disc at the lower right steps through its sizes. Held and then moved on without letting go (over 10px), as on an iPhone, a widget starts this at once: the menu goes, they start to shake and it follows the finger or the mouse as a dragged one does; let go without moving, the menu stays. The clock in digits is the date in `muted` over the time (44px small, 64px wide), 오전/오후 set small in `muted` beside it (over it in a small one). The bar then shows + (위젯 추가) at the left and 완료 as a filled pill; 완료, Escape or a tap between the widgets ends it. 위젯 추가 is a page: each widget not on 홈 with its one-line note, its sizes as a segmented control and itself at that size, and 홈에 추가 (a filled pill), which puts it first. What is on 홈, at which size and where, is kept on this device. 날씨 and 일정 open pages of their own: the weather now (a 48px icon and figure), the next twelve hours in a `surface` strip that scrolls sideways, its right end fading out where more follow, six days as rows; the calendar as a month: its name at 19px with ‹ › at the right (and 오늘, an outlined pill, when another month or day is chosen), the weekdays from Sunday in `muted`, the days as 36px circles, today ringed in `text` (1.5px) and the day chosen filled with `text` (the accent means listening, so none here), up to three 5px `muted` dots under a day with events (each day of a longer one); under it the day chosen (오늘 · 12월 9일) and its events, each row its time in `muted` and its title and place. With Google signed in, a + beside the title opens 일정 추가, a sheet as 위젯 편집's: 제목, 날짜, 시작 and 끝 side by side, 장소, then 하루 종일 as a switch row, a `muted` line saying it goes into the main Google calendar, and 취소 and 추가; added, the toast offers 되돌리기, which takes it off the calendar again. They only show: what the widgets need is set in 설정 › 위젯, and a page links there only when it has nothing to show (설정에서 연결 as a filled pill on 일정 with no calendar, 위치 바꾸기 on 날씨 when it could not be read), coming back to the page. A page opened from 홈 goes back to 홈. Whether home answers sits in the composer's tool row, after the photo button, and only when it does not: a pill (one line, cut with … when narrow) saying 집에 연결할 수 없어요 in `danger` with a red light when the server does not answer, or 기기 목록을 못 읽었어요 in `muted` with a grey one when only its devices do not. With all well nothing is there: it said 집, 기기 N대 켜짐 with a green light before, which among the buttons read as a mode to choose. It is read when the app opens, when it comes back to the front and every 30 seconds, and opens 기기. The conversation going on is shown again when the app opens (iOS often closes a home-screen app). With nothing said yet the transcript shows, in its middle, the app's icon (56px), 집에 있는 까치예요 (19px, bold) and one `muted` line on what to ask. Before this there were three tabs in a bar floating over the bottom (대화, 기기, 설정), and five before that (입력, 출력, 연결, 에이전트, 설정): the bar sat right where the thumb reaches for the text box, and the conversation is the thing used most. Then a menu slid in from the left (as in Claude's and ChatGPT's apps) with 기기, 대화 and 노트 as its tabs; they were a menu and a tab away, so they are main pages now, and the bar is back everywhere but the conversation.
- **Screens by width**: written for the phone first; the layout changes at two widths, and the motion stays the same. Below 768px, the phone: everything here. From 768px, a tablet: the tab bar stays at the bottom (touch, often upright), the column (760px on every screen) has 32px at the screen's sides, and your bubble takes at most 75%. Wider than a phone, the bar's four tabs keep their size (at most 108px each) together in the middle, as an iPad's tab bar does, and the floating glass bar is at most 440px across. From 1024px, a computer or a tablet on its side: the tab bar is an 88px rail at the left with a hairline, on every screen (the conversation too), its tabs 64px tall and `surface` on hover; the toast centres over the page. From 1112px, 홈 alone widens to six cells across (up to 1146px), the ask box and the conversations side by side over them (홈, above).
- **Notes (노트)**: under the bar, a three-way segmented control, 목록 · 주제 · 그래프 (remembered on this device). 목록 is the search field and the notes by shelf. 주제: under a small 태그 heading, the tags on more than one note as outlined chips (`#tag` and a `muted` count, most used first), then under each shelf's heading its topics as rows (a round `bg` picture: a page for a topic of one note, a folder for more; its name; the day, or 노트 N개 · the day). A topic is the folder a note is kept in (the folder under a shelf, under the original shelf in archive/, a file of its own on a shelf, inbox/ as one), named for its index note. A topic of one note opens the note; one of more, or a tag, opens as a page: its name, `muted` the shelves and how many, 이 주제로 대화 (이 태그로 대화) as a filled pill, its tags as chips, its notes as a group, then 연결된 노트. A note opened from a topic goes back to it ("‹ 건강"), and a topic opened from a note back to the note. 그래프: on `surface` (14px corners, 64% of the screen's height at most), each note a dot in its shelf's colour (one categorical set, low chroma: 프로젝트 the accent's hue, 생활·업무 teal, 자료 violet, 정리 전 blue, 보관 grey; the graph is the one place colour names a category, with a legend under it), sized by how many lines meet it; a link is a `muted` line, the notes of a topic a fainter dashed one to its index note. Names (12px on screen, with a `surface` halo) show for the six most linked at first and for all when zoomed in, and only where one does not run into another: under its dot, or over it when another name is in the way there, and with no room either way the less linked waits for a closer look; a pointer over a note lights it and its lines and fades the rest. The notes no line reaches are set out in rows under the rest (left round the whole, they made the linked ones a knot in the middle of an empty box). A dot is never under 6px across on screen, and a tap within 22px of one opens the nearest. Dragged to move, pinched or wheeled to zoom, a corner button (전체 보기) fits it again; a tap opens the note. Laid out by force from a fixed spiral, so the same library looks the same each time. 연결된 노트, under a note or a topic, is the same graph small (240px, fitted, every name shown that has room, the page scrolls through it), the note itself a larger dot ringed in `text`; with one or two neighbours it is a list instead (a topic of two has its list already). 이 노트로 대화 starts a new conversation with the notes waiting over the text box as a chip (a page icon and the title, or "건강 · 노트 4개", with ×), the placeholder 이 노트에 대해 물어보세요; they go with the next message and stay over its words in your bubble as chips that open them.
- **Devices (기기)**: a main page, one grouped list of the spare phones and tablets (this app is not among them: it is where they are looked after). A row is a 44px round `bg` picture of what the device is (a phone, a tablet), its name, its state in `muted` (켜져 있어요, 화면을 한 번 눌러야 해요, 꺼져 있어요), a light and a chevron; the whole row opens the device's page and darkens to `line` while pressed. The light repeats the words for the eye and is hidden from screen readers: green when it can be used, a hollow green ring when it is on but waits for a tap on its screen, grey when off. A device that is off has its name and picture `muted` and regular weight. One waiting to be allowed says 허용을 기다려요 and has a filled 허용 pill in place of its light. The list is read again every 5 seconds while 기기, a device's page or 홈 is open.
  - 기기 추가 (the plus): the address to open on the spare phone on a `surface` band with a 복사 pill (it says 복사했어요 for a moment; with no clipboard, the address is selected and a toast says to press and hold it), then four numbered steps, each a title and a `muted` line: 이 주소를 여세요 (in the phone's Safari or Chrome, signed in to the same Tailscale account), 이름을 붙이고 화면을 한 번 누르세요, 여기서 허용하세요, 화면을 켜 두세요. Numbered because they are a sequence.
  - A device's page: its state as a sentence, then **지금 이 방**, what is happening in that room, read when it opens (POST `/api/device/<id>/read`) with a refresh button at the end of the heading: 밝기 (a sun: 어두워요. 불이 꺼진 것 같아요, 어둑해요, 불이 켜진 방 정도로 밝아요, 밝아요, 햇빛처럼 아주 밝아요, with 약 N lx when the camera gives its exposure), 소리 (조용해요, 보통이에요, 시끄러워요, and 가끔 큰 소리가 나요 when the loudest moment stood out; no decibels), 움직임 (when it last moved), 놓인 자세 (how it lies, and the way it faces), 위치 (알아요 and how close, with a 지도 pill that opens the place on a map: not numbers), each a row with its picture and words, 재는 중… or 읽는 중… until they come; and 사진, a row whose 찍기 pill takes one with the back camera and shows it under the group, full width (max 360px tall). Opening a device never takes a photo by itself. One note says the device's own log records that Kkachi Home read it. Then **까치가 쓸 수 있는 것**: one row per part (음성, 스피커, 조명 on a tablet, 카메라, 소리 크기, 움직임 센서, 위치), each its picture, its name, why it cannot be used now when it cannot (기기 화면을 한 번 눌러야 써요, 이 기기에서 쓸 수 없어요), and a switch. A switch that is on for a part that cannot work now has a dimmed track: open to Kkachi, but not working. This is the only place where something is opened to Kkachi or closed. Last, 이 기기 삭제, a `surface` button in `danger`, which asks first. A device that is off shows only its parts and the delete button.
- **Lights**: whether a device can be used is one 10px dot in its list row: `ok` green it is on, grey (`muted` at 45%) it is off. The words stay for screen readers (the dot's label). Green here is a state, not the accent: the persimmon still means only listening and remembered.
- **Edges**: each side of a screen has two lines. The screen's own, 20px in: a heading starts on it, a group fills from one to the other, and what is drawn in the icon button at the end of a heading (refresh, the read-again button of a room) stops on it, the button itself running 14px past. A group's own, 14px inside its surface: a row's picture or first word starts on it, and the control that ends a row stops on it, the same on every screen (a switch's track, the 찍기, 허용 and 복사 pills, the light of a device in the list). A control is at least 44px to tap and that area may run past the line: it is what is seen that lines up. Checked against Material 3 (Lists: one position for each part of a row, controls in the trailing slot, 16dp before it; Switch: it acts at once and sits beside its label), Apple's guidelines (a switch belongs in a list row, whose words are its label; a destructive action asks first) and WCAG 2.2 (target size). The rules are taken from them, not the sizes: the switch (38 by 22px) and the 14px inset are this app's own, and the 44px target is Apple's (Material asks for 48dp).
- **Conversation layout**: transcript / composer. The composer is one `surface` card (24px radius, a `line` border that turns `accent` while typing): the text box across its whole width, and under it a row of 44px buttons, `(photo) ……… (mic) (send)`, photo and mic without a fill or border of their own. While a reply is coming and the box is empty, send is the stop button (a filled square): pressed, the turn ends where it is, keeping what it wrote, with 멈췄어요 in `muted` small type under it; something typed makes it send again, and a message sent takes the reply's place as before. The card grows upwards as one piece as the words get longer (up to 200px of text, then it scrolls), so the buttons stay with it; before, the buttons sat beside a narrow text box that grew alone. A one-line status sits above the card only when there is something to say only when there is something to say (recording, transcribing, an error). Picked or taken photos (up to 4, scaled to 1600px JPEG on the phone) wait as 64px thumbnails with a remove button inside the card, above the words, and appear above your words in your bubble once sent. A photo alone can be sent. The mic is tap to start / tap to stop, or hold and let go; transcribed words are appended to the text box to check and fix, and nothing is sent until you press send (or Enter).
- **Transcript**: last 30 turns of this page, as chat bubbles: yours a light `surface` fill on the right, Kkachi's outlined (`bg` with a `line` border) on the left (fill vs outline keeps them apart without heavy color) with the working dots and activity label inside it. Kkachi's bubble appears once your words are known and is removed if the turn ends without words. Replies are Markdown (marked + DOMPurify, vendored in `src/web/vendor/`); narration before a tool call stays in the bubble as a muted aside. Read-aloud is off by default (per device) and speaks only the first two sentences.
- **Settings**: first a grouped list of categories, each row an icon, its name, what it is set to now in `muted`, and a chevron: 계정 (two groups under small headings, AI and 서비스; 서비스 lists Google, Notion and GitHub, each with a 연결 pill opening its form in the group, then one row per server it added, with a filled 로그인 pill while it wants a sign-in and 연결 해제; signing in opens a `surface` panel under the group with the page to open and a field for the address the browser ended on; the model accounts: one row each with its state and a 연결 or 연결 해제 pill; connecting opens a `surface` panel under the list with the steps, numbered lines in `muted`, a filled pill for the page to open and a field for the code; ChatGPT's device code shows at 23px, bold, selectable), 외형 (언어: 한국어 | English, each written in its own language, the server's settings.lang, so the device pages, dictation and what devices say follow it; the app is written in Korean and src/web/i18n.js looks up each phrase shown, never what people wrote; 화면: 폰 설정대로, 밝게 or 어둡게; 테마, the grid of themes, and 리퀴드 글래스 (Colors); 글자 크기; and 대화, two switch rows kept on this phone, 생각 과정 보기 and 도구 사용 보기: in each reply, in the order they came and in `muted` `t-sm`, the model's thinking as a `생각` disclosure (open while it is written, folded once the answer begins; its text behind a `line` rule on the left) and each tool call as one line, …, ✓ or ✕ in `danger`, its name and its arguments in monospace, cut to one line), 음성 (two groups: 목소리, for when Kkachi speaks: 이 폰에서 읽어 주기 with a switch, 목소리 showing the engine and voice and opening a page of its own (로컬 | 온라인 as a segmented control: Supertonic on Kkachi's server or Edge online; the device's own built-in voice was dropped, being silent on iPhones while their microphone was open, a line on whether words leave the house, then that engine's voices with 들어보기; each engine keeps the voice last chosen in it), and 말 빠르기 as a slider row; 받아쓰기, for when you speak: 받아쓰는 곳 and 다듬기, each a row with a small two-way segment and a short `muted` state under its name, "밖으로 안 나가요" or "Groq 로 나가요", in `danger` when that way is not ready), 모델 (the model and 생각 깊이), 위젯 (a grid of four squares; what 홈's widgets use. Under 날씨 위치, one group chosen as a voice is: radio rows for the place picked (고른 위치) and 시간대 도시 (its city under it), then 이 기기의 위치로 as an action row with a crosshair where the radio is (it saves where the device is now, named 저장한 위치, not 현재 위치: it does not follow the device); under the group, 12px apart, a `surface` search field (다른 도시 찾기, as 노트's) and its results as rows with a pin (the city, `muted` the region and country), then a `muted` line that the place goes to Open-Meteo. Under 캘린더, when Google is signed in with Calendar (계정), first where from, one group chosen as the place is: radio rows Google 캘린더 (`muted`: read with the Google sign-in) and iCal 주소 (`muted` the address's host, or that one is pasted); Google chosen, 보여 줄 캘린더 under a small heading, each of the user's calendars a row with a switch (at first those shown in Google Calendar; the last one on cannot be turned off, a toast says so), and how often it is read. iCal chosen, or Google not signed in: connected, one row (a calendar picture, 캘린더 연결됨, `muted` the address's host, 연결 해제 as an outlined pill) and how often it is read; not, a group with the iCal 주소 field and 연결 (a filled pill; Enter too), and where Google keeps the address, with a line, when Google is not signed in, that signing in reads Google Calendar without an address. Its summary is the place and Google 캘린더, or whether a calendar is connected), 도구. Under them, in a group of its own, 앱 다시 불러오기 (a home-screen app has no reload). One opened is a page of its own with a `muted` back button ("‹ 설정") and its 23px name, its settings as grouped rows and segmented controls under small `muted` headings. 도구 has 기본 (Kkachi's own servers, no controls), 추가한 것 (each with a bin icon button and a switch; a server that failed says why in `danger`) and 추가하기 (the suggestions with an 추가 pill, opening a form in the group: fields with small `muted` labels over 44px inputs on `bg`, a link to where the value comes from, a filled 추가 pill and 취소), then 직접 추가 (주소 or 명령 as a segmented control). Pi is not named anywhere in the app. 새 대화 and the conversations are on 대화.
- **`/device` page**: dark only, because it sits in a room all day. The main screen is for talking to Kkachi; what is open to Kkachi is chosen in Kkachi Home, and the lamp has no controls here (Kkachi picks its colour). The page always fits the screen and never scrolls: the button scales with the height (80 to 136px) and heard and said are cut to a few lines. The talk button sits at the exact centre of the screen: top and bottom padding are equal, and the rows above and below it are equal.
  - a floating bar with the logo and the device name (22px), and at its right the connection as a 12px light: `ok` green connected, a green ring when its screen needs a tap, `danger` red while it reconnects or after it was removed, grey before it is allowed (its words for screen readers and on hover). It took the place of the settings button and sheet
  - low on the screen (the words above get twice the room below it), the talk pad, while this device's voice is open to Kkachi: a circle (`surface` with a `line` border, 80 to 124px by the screen) with its line icon and no title. With the voice closed, one line says so and where to open it
  - while the answer is made, under what was heard: what Kkachi is doing ("생각하는 중", "노트 찾는 중", 17px `muted`), then the answer's words as they are written (`muted`), until its voice starts and the spoken words take over
  - above the button, the words as a lyrics view: each exchange, what was heard in quotes (17px `muted`) and the answer (26px, 600), newest at the bottom just over the button; the sentence being spoken in `text` and the ones before it at 45%; earlier exchanges above it at 40% and 21px, fading out at the top (a mask), and nothing cut: a long answer scrolls, a drag scrolls back through the last 30 exchanges (kept on the device), and new words follow only while the list is at its bottom
  - below the pads, one status line; at the bottom, the input environment: a row of marks (to look at, not to press: on a `surface` pill they read as buttons), one icon per input (음성, 카메라, 소리 크기, 움직임 센서, 위치), dimmed when off or unavailable, on a `line` disc while Kkachi uses it, the accent while listening
  - at the lower right, a log icon button with a small `text` dot when something is new. It opens a bottom sheet, 기록: what happened on this device, newest first, each a `muted` time and a sentence ("오후 3:02 까치가 사진을 찍었어요 (저장 안 함)", "전했어요", "잘 못 들었어요. 다시 말해 주세요"), the last 50, in memory. The lines that used to sit on the screen (how to hold the talk pad, and the last thing Kkachi did) are gone from it: how to use a pad is its label, and what happened is in the log. A press let go at once, as someone new to the room makes, brings 누른 채로 말하고, 떼면 보내요 to the status line for four seconds
  - a phone on its side keeps the button at the centre, with the words on its left and the status and inputs on its right, the input pill turned upright there (its icons one under another)
  - before the device is ready (naming, the start tap, waiting to be allowed), only the message and its button, in the middle
  - 음성: hold the pad to talk; it goes `accent` with `accent-ink` and a voice-level halo only while held, since that is listening, and how each thing said went is in the log. The answer comes a sentence at a time, each said as it arrives. A button and a dial were pads here too, joined to other devices' lamps; they went with the connections

  The accent appears nowhere else on the page. As a lamp (`device_light`, colour and brightness chosen by Kkachi) the whole screen is that one color, dimmed by a `dim` layer, with no button on it; a tap turns it off. An outdated page shows a single "새 버전이 있어요. 눌러서 새로고침" button. Status lines are sentences, never joined with middle dots.
- **Device talk**: no settings. What is said to a device is a turn of Kkachi Home's conversation with its tools, the device that heard it answers, and Kkachi Home shows the turn without reading it aloud (docs/bus.md).
- **Feed bubbles**: a device conversation shows in the transcript like any turn, with "거실에서" in `muted` small type right-aligned above your bubble; a message Kkachi sent to the phone is a Kkachi bubble alone, with "까치가 보냈어요" left-aligned above it.
- **Device photos**: a photo Kkachi took through a device appears in its bubble under the words, full width (max 360px tall).
- **Empty conversation**: the app icon, 집에 있는 까치예요 and one line on what to ask, in the middle; then the composer. Example sentences were rejected as clutter.
- **Raised and scrim**: `raised` is the chosen part of a segmented control (`bg` in light; in dark a step lighter than its `surface` track, so it reads as above it, not pressed in). `scrim` is kept for a sheet over the app (none now). 외형's 화면 can fix light or dark on this device (`data-theme`), whatever the phone says.
- **Touch and zoom**: pinch zoom is the reader's (no `user-scalable=no`); double-tap zoom is off (`touch-action: manipulation`). Everything pressed is 44px at least, also segment labels and the photo's remove button (a 22px disc with a 44px area); a pill (32px to see) and a pressed chip widen that area past what is seen, as the remove button does.
- **States**: mic idle / recording (`accent` with `accent-ink`, level halo) / thinking (dimmed) / speaking (bars) / disabled (mic permission denied). Icon buttons and settings controls have hover (pointer devices), active, focus-visible (3px `accent` ring, instant). Disabled is never opacity alone: send goes `line` with a `muted` arrow and a not-allowed cursor; a button waiting on the server goes `muted` with a progress cursor.
- **When something could not be done**: said where it happened, with why and what to do next, and never only for a moment (it was a toast gone after 1.8 seconds). Why is one of three: 집에 연결할 수 없어요 when home does not answer, 서버에 문제가 생겼어요 when it answers with a fault of its own (its own error text is not shown), or the reason home wrote in refusing (그 뒤에 노트가 바뀌어서 되돌릴 수 없어요), which it sends in the app's words. 다시 시도 is offered for the first two only: a refusal would be refused again. An action (a save, 되돌리기, the stop button, a new conversation, a delete, allowing a device) is a notice that stays (What moves, the toast); 되돌리기 needs it most, its own button being gone once pressed. What asked first (deleting a device, signing out) does not ask again. A setting that could not be saved goes back to what is saved (a switch, a slider, a segment, the language), so the screen never shows a value home does not have; saved on a second try, it moves to it. What could not be read says so where it would have been, with 다시 시도 as an outlined pill: in a widget 불러오지 못했어요 in its middle and the pill at its lower left; in a list (대화, 노트, 계정, 도구, Google's calendars) a row with the pill at its end; on the weather's, the calendar's and a note's page under the sentence (a note that is gone, 404, says it may have been moved and offers nothing to try). Pressed, it says 불러오는 중… for 300ms at least before it is read again. A form (일정 추가, an account's key or code, adding a tool) says it inside itself as before, with the same two reasons when home did not answer or failed. The device list has no button: it is read again every 5 seconds.
- **Keyboard**: Enter sends, Shift+Enter is a new line; outside the text box, hold Space to dictate.
- **Browser surfaces**: selection, caret, and scrollbar use the palette.
- **Dark mode**: designed per token, follows the system; `?theme=light` forces light for review.
- **Docs images** (`docs/banner-light.svg`, `docs/banner-dark.svg`, `docs/architecture-simple.svg`, `docs/architecture.svg`): the same tokens in their light values, SUIT, radius 14px or less on cards and pills for tags. The README header is the banner, as a `<picture>` that follows GitHub's theme: on a transparent background, the app icon (200px, on its own teal tile, its corners cut to a 46px radius) and the name, Kkachi, in SUIT 800 at 196px, `text` (#161b20) in `banner-light.png` and the dark `text` (#f0f3f5) in `banner-dark.png`. The line "A second brain that lives at home." is centred text under it, not in the image. What the product looks like is not in the banner: it is `docs/demo.gif` under the first paragraphs, about 25 seconds of Kkachi Home on a tablet (768 by 1024px, Korean, light), over made-up sample data only (a memory repo of a person's notes about a trip, a half marathon, health, money and a balcony garden, with sample conversations, devices and calendar; never anyone's real notes, places or calendar address). It tells the concept in order: 홈 and its widgets; telling Kkachi of a dentist appointment from the box at the top; the answer, which recalls a sore wisdom tooth from the health note, and the 기억함: 건강 chip; that note with the appointment added; 홈 again, the conversation going on now that one; 노트's graph; and 테마 고르기, swiped from 까치 through Claude and Codex and back, applied, ending on 홈 in Claude. Touches show as a soft white circle, as an iPhone's screen recording can show them. It is recorded from the real app against a mock server (the turn streamed as the server would: looking in the note, writing into it, answering), frame by frame as Chrome paints them (its screencast), and encoded with ffmpeg's palettegen and paletteuse, without dithering, at most 15 frames a second and 1.2 times as fast; about 1.2MB. The banner sources link the icon and SUIT from outside, which GitHub does not load in an image, so render them to PNG after a change, each with its own name: `chrome --headless=new --allow-file-access-from-files --force-device-scale-factor=2 --window-size=960,240 --default-background-color=00000000 --virtual-time-budget=8000 --screenshot=docs/banner-light.png docs/banner-light.svg`. Diagrams read top to bottom from the clients to the services, the accent (#b74100 on #f7ece8, 까치's light accent and accent-soft) for core and for Kkachi Home's path, and dashed lines for core-only or optional links.
