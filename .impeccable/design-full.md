---
name: Kkachi
description: Kkachi Home, a quiet text assistant that stays home and is called from anywhere.
colors:
  bg: "oklch(0.992 0.002 240)"
  surface: "oklch(0.962 0.005 240)"
  line: "oklch(0.905 0.007 240)"
  text: "oklch(0.22 0.012 250)"
  muted: "oklch(0.49 0.014 250)"
  accent: "oklch(0.54 0.105 192)"
  accent-soft: "oklch(0.948 0.03 192)"
  accent-ink: "oklch(0.99 0.004 192)"
  danger: "oklch(0.53 0.17 35)"
  ok: "oklch(0.62 0.16 150)"
  bg-dark: "oklch(0.185 0.006 250)"
  surface-dark: "oklch(0.235 0.008 250)"
  line-dark: "oklch(0.31 0.01 250)"
  text-dark: "oklch(0.94 0.005 250)"
  muted-dark: "oklch(0.71 0.012 250)"
  accent-dark: "oklch(0.76 0.095 190)"
  accent-soft-dark: "oklch(0.3 0.045 192)"
  accent-ink-dark: "oklch(0.2 0.03 192)"
  danger-dark: "oklch(0.74 0.13 40)"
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
  menu-row:
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "48px"
---

# DESIGN.md: Kkachi web app

Single source of truth for the visual system of Kkachi Home (까치 홈, the app on the user's phone: `src/web/index.html`) and of the `/device` page. Interaction design (voice flow, states, latency) lives in [docs/design.md](docs/design.md).

## Overview

**Creative North Star: "The Quiet Text Assistant"**

Kkachi Home is one person talking to their own assistant, on a phone held in one hand. The screen is the conversation: plain neutral surfaces, one accent, and the familiar chat layout (your words right, Kkachi's answer left), because a tool used every day rewards what people already know. Everything else waits in a menu at the side.

The brand stays out of the way. The magpie is the app icon and nothing more, and its wing's teal is the only colour with a voice: it means Kkachi is listening or has remembered something. Depth comes from lightness steps rather than shadows, and motion only says where something came from or that a tap was taken.

**Key Characteristics:**
- Calm, clear, quick, trustworthy.
- One accent (magpie-wing teal) with a fixed meaning.
- Content first: conversation full screen, everything else in the menu.
- Flat surfaces, lightness steps for depth, one soft shadow in light mode.
- Small, quick motion tied to what just happened; none when the app opens.

### Discovery

- **Artifact**: mobile AI/conversational interface, text-first with optional dictation and read-aloud (Operate mode). Used one-handed on a phone.
- **Who / job**: one person talking to their own assistant. Primary action: type (or dictate) something, check it, send.
- **Brief**: clean and neutral like other AI products; the magpie (까치) appears only as the app icon and logo, the way Kitsune uses its fox. An earlier full-screen magpie illustration was rejected as kitschy.
- **Adjectives**: calm, clear, quick, trustworthy. Essence: *quiet text assistant*.

### Commitments

- **Aesthetic**: plain neutral surfaces, one accent, content first. Familiar chat patterns (your words right, Kkachi's answer left) because Operate mode rewards familiarity.
- **Signature move**: the mic button that draws your live voice level as a halo while recording, and "remembered" chips in the same magpie-wing teal. Teal only ever means "Kkachi is listening" or "Kkachi remembered this".
- **Symbol**: flat magpie head-and-shoulders mark (black, white belly and wing, one teal wing patch) on pale mint `#CEE8E2`, generated with Codex image generation on deep ink `#16181C` and moved onto mint by `assets/icon/recolor.py` (the black bird disappeared on the ink at home-screen size). Used for the app icon and the header logo only. Source and the two unused candidates (perched profile on off-white, in flight on pale teal) are in `assets/icon/`; `src/web/icon.png` (512), `apple-touch-icon.png` (180), `favicon.png` (64) are resized from `icon-b-mint.png`.

## Colors

Near-white and near-black neutrals with a faint cool tint (hue 240 to 250), and one teal from the magpie's wing. Light and dark are each designed per token.

### Primary
- **Magpie-Wing Teal** (`accent`): the mic while recording, the voice halo (`accent-soft`), remembered chips, links in replies, the focus ring (`accent` at 35 to 40%), the caret and the composer's border while typing. `accent-ink` is the icon and text colour on it.

### Neutral
- **Paper** (`bg`): the screen, Kkachi's outlined bubble, the menu, fields and pills.
- **Mist** (`surface`): your bubble, the composer, grouped lists, segmented tracks, the plain button.
- **Hairline** (`line`): borders, dividers, a pressed row, the disabled send button.
- **Ink** (`text`) and **Slate** (`muted`): words, and everything secondary (states, notes, small headings). `text` is also the filled button: send, the primary pill, a switch that is on.

### Status
- **Ember** (`danger`): errors, a server that does not answer, deleting.
- **Leaf** (`ok`): the light of a device that can be used.

### Named Rules
**The Teal Means Listening Rule.** Teal appears only when Kkachi is listening or has remembered something (and as the focus ring). Never as decoration, never for a state.

**The Green Is a State Rule.** `ok` green is a device's light, not a second accent.

| Role | Light | Dark |
|---|---|---|
| bg | `oklch(0.992 0.002 240)` | `oklch(0.185 0.006 250)` |
| surface | `oklch(0.962 0.005 240)` | `oklch(0.235 0.008 250)` |
| line | `oklch(0.905 0.007 240)` | `oklch(0.31 0.01 250)` |
| text | `oklch(0.22 0.012 250)` | `oklch(0.94 0.005 250)` |
| muted | `oklch(0.49 0.014 250)` | `oklch(0.71 0.012 250)` |
| accent (magpie teal, H≈192) | `oklch(0.54 0.105 192)` | `oklch(0.76 0.095 190)` |
| accent-soft | `oklch(0.948 0.03 192)` | `oklch(0.3 0.045 192)` |
| accent-ink (icons and text on the accent) | `oklch(0.99 0.004 192)` | `oklch(0.2 0.03 192)` |
| danger | `oklch(0.53 0.17 35)` | `oklch(0.74 0.13 40)` |
| ok (the green light: it can be used) | `oklch(0.62 0.16 150)` | `oklch(0.76 0.16 150)` |
| dim (the `/device` lamp's dimmer) | | `oklch(0.1 0.005 250)` |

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

One column, phone first. The conversation and the pages are centred columns (720px for the conversation from 768px, 640px for pages); from 1024px the menu becomes a sidebar. The details are in Craft decisions: **Screens**, **Screens by width** and **Edges**.

- **Spacing**: mostly 8, 10, 12, 14, 16, 20 and 24px, with 3 to 9px insets inside dense controls (chips, segments, table cells). Hallmark's 4px scale is noted, not adopted: the 10 and 14px values set the bubble and card padding, and changing them is a layout change, not a polish.

### Named Rules
**The Two Edges Rule.** A screen's edge is 20px in (32px from 768px), a group's 14px inside its surface; what is seen lines up on them, while tap areas (44px at least) may run past.

## Elevation & Depth

Flat. Depth is a lightness step: `surface` on `bg`, `line` for a pressed row, and in dark mode `raised` a step lighter than its track. Two shadows exist, both in light mode only.

### Shadow Vocabulary
- **Soft lift** (`box-shadow: 0 1px 2px oklch(0.2 0.02 250 / .12)`): the chosen part of a segmented control.
- **Menu edge** (`box-shadow: 1px 0 0 line, 12px 0 32px oklch(0.2 0.02 250 / .14)`): the menu over the conversation on a phone or tablet; a hairline alone in dark mode and as the sidebar.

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
- **Hover / Focus:** a `surface` fill on hover (pointer devices only), `line` while pressed, and a 3px teal focus ring that appears at once. Pressed icon buttons, mic, send and the home pill give to .94.
- **Secondary:** a pill on `bg` with a `line` border; the plain button is `surface`, 600. Disabled is never opacity alone: send goes `line` with a `muted` arrow.

### Chips
- **Style:** 13px `muted`, a `line` border, 8px corners, under a reply.
- **State:** a remembered note is teal on `accent-soft`, 600, no border.

### Cards / Containers
- **Corner Style:** 14px.
- **Background:** `surface`, rows divided by hairlines.
- **Shadow Strategy:** none (Elevation & Depth).
- **Internal Padding:** rows 12px 14px; a row is a round picture, a name and a `muted` state, and a control or chevron at the end.

### Inputs / Fields
- **Style:** `bg`, 1px `line`, 12px corners, 44px tall, a small `muted` label above.
- **Focus:** the teal ring; in the composer the card's border turns `accent` instead.

### Navigation
- **Style:** a menu at the left: a two-icon segmented control (기기, 대화) at its top, 48px rows (icon and word, 600) and grouped lists, 설정 kept at the bottom over a hairline. A drawer over a scrim on phones and tablets; a sidebar from 1024px, which marks the page open beside it.

### Composer (signature)
One `surface` card with 24px corners: photos waiting, the text box across its width, and a row of buttons, `(photo) (home pill) ……… (mic) (send)`. It grows upward as one piece.

### Mic (signature)
Transparent at rest; recording it is teal with `accent-ink` and a halo behind it scaled by the voice level; transcribing, a teal arc spins around it.

### Switch and segmented control
A 38 by 22px switch, `line` off and `text` on, acting at once. Segmented controls are a `surface` track with the chosen part `raised`.

### Motion
- **Motion**: `--ease-out: cubic-bezier(.22,1,.36,1)`, 120ms / 200ms. Only transform, opacity, color. Reduced motion keeps color and opacity changes, drops movement. The voice-level halo is a disc behind the mic scaled with transform, never an animated box-shadow, so focus rings appear at once.
  - Small motion only for what just happened, never for a restored conversation: a message sent rises in 8px (220ms), Kkachi's bubble 90ms after it; 새 대화 fades the old turns out (160ms) and the greeting rises in; the send button pops once (scale 1.12) when there is something to send; icon buttons, the mic, send and the home pill give to .94 while held; the home light pulses once when it changes. On the device page an exchange done settles into the list (bright to dim, 26px to its past size, 500ms) and the next rises in; the talk pad gives to .96 while held and breathes (1.04, 1.8s) while waiting for the answer; the connection light blinks slowly while it reconnects. Reduced motion: none of these.
- **What moves** (Kkachi Home; asked for, and added with impeccable's animate and the deslop motion reference): motion says where something came from or that a tap was taken, and nothing plays when the app opens. Reduced motion keeps every fade and drops every movement.
  - The menu slides in from the left (280ms, an iOS-sheet curve) over a scrim that fades in; dragged, it follows the finger with no easing, and on letting go it opens or closes by how far and how fast it went. A page opened from the menu comes 12px from the right with a fade (260ms).
  - A switch moves where it is, its knob widening while held, and its row dims after it (200ms); the list is drawn again only once it has moved. Before, the list was redrawn at once and the switch was never seen to move.
  - On a computer (the menu a sidebar, see Screens by width) going back to the conversation brings it 12px from the left with a fade (260ms), the mirror of a page coming in; there is no menu to slide in. Reduced motion: the fade only.
  - The toast comes 8px down from the top edge as it fades in. The `/device` page is left as it was: it sits lit in a room all day.

## Do's and Don'ts

### Do:
- **Do** keep teal for listening and remembering (The Teal Means Listening Rule).
- **Do** make everything pressed at least 44px to tap, and line up what is seen on the two edges.
- **Do** show disabled with colour and cursor (`line` and `muted`), never opacity alone.
- **Do** animate only transform, opacity and colour, with `--ease-out`, and keep the fades under reduced motion.
- **Do** design dark mode per token, with lightness steps for depth.

### Don't:
- **Don't** use the magpie beyond the app icon and logo; a full-screen magpie illustration was rejected as kitschy.
- **Don't** play anything when the app opens or a conversation is restored.
- **Don't** animate box-shadow: the voice halo is a scaled disc, so focus rings appear at once.
- **Don't** put a bar under the composer; the conversation is the screen.
- **Don't** block pinch zoom (no `user-scalable=no`).

## Craft decisions

- **Screens**: Kkachi Home is the agent that stays home, called from anywhere: the conversation is the screen, and everything else is in a menu that slides in over it from the left, as the menus of Claude's and ChatGPT's apps do, so nothing sits under the composer. The menu opens with the button at the top left (three lines) or a swipe from the left edge of the screen (the first 24px), and closes with a swipe back, a tap on the scrim, or Escape. It is `bg`, at most 340px or 86% of the screen, with a shadow on its edge (a hairline in dark mode) over a `scrim` (36% in light, 55% in dark); while it is open the rest of the app is inert and focus is on the menu. At its top a small two-way segmented control of icons, 56px each, at its left edge: a phone for 기기 and a speech bubble for 대화, named for screen readers and on hover (대화 first; the one chosen is remembered on this device). 대화 has 새 대화 (a row with its icon) and under it 지난 대화, the conversations newest first (Pi's session files, `src/conversations.ts`): the first thing said, two lines at most, and when it last went on; the one going on now says 지금 대화 and is semibold. One tapped is opened again (Pi switches to it) and shown in the transcript. 기기 has 기기 추가 (a row with a plus) and the devices as a grouped list. Kept at the bottom over a hairline, under both: 설정, with a gear. A device, 기기 추가 and 설정 open as a page over the conversation with a `muted` back button ("‹ 메뉴") above the heading; back shows the menu again, where they were opened from. Every page starts with a 23px heading and at most one `muted` paragraph; no label sits above a heading. The top bar has the menu button at the left and a + at the right that starts a new conversation (also in the menu's 대화 tab). Whether home answers sits in the composer's tool row, after the photo button: a `muted` pill (one line, cut with … when narrow) with a light, 집, 기기 N대 켜짐 (or 집 alone with no devices), and 집에 연결할 수 없어요 in `danger` with a red light when the server does not answer. It is read when the app opens, when it comes back to the front and every 30 seconds, and opens the menu on 기기. There is no bar at the bottom. The conversation going on is shown again when the app opens (iOS often closes a home-screen app). With nothing said yet the transcript shows, in its middle, the app's icon (56px), 집에 있는 까치예요 (19px, bold) and one `muted` line on what to ask. Before this there were three tabs in a bar floating over the bottom (대화, 기기, 설정), and five before that (입력, 출력, 연결, 에이전트, 설정): the bar sat right where the thumb reaches for the text box, and the conversation is the thing used most.
- **Screens by width**: written for the phone first; the layout changes at two widths, and the motion stays the same. Below 768px, the phone: everything here. From 768px, a tablet: the menu still slides in over the conversation (touch, often upright), the transcript and composer column grows to 720px with 32px at the screen's sides (pages too), and your bubble takes at most 75%. From 1024px, a computer or a tablet on its side: the menu stays at the left as a 300px sidebar with a hairline, never over the page: no scrim, swipe or menu button, nothing made inert, and its lists are read as when it is open. A page opens beside it, and the sidebar marks it (설정 and 기기 추가 on `surface`, a device on `line`). Back says ‹ 대화 there, since the menu is already in view; the toast centres over the page.
- **Devices (기기)**: in the menu, one grouped list of the spare phones and tablets (this app is not among them: it is where they are looked after). A row is a 32px round `bg` picture of what the device is (a phone, a tablet), its name, its state in `muted` (켜져 있어요, 화면을 한 번 눌러야 해요, 꺼져 있어요), a light and a chevron; the whole row opens the device's page and darkens to `line` while pressed. The light repeats the words for the eye and is hidden from screen readers: green when it can be used, a hollow green ring when it is on but waits for a tap on its screen, grey when off. A device that is off has its name and picture `muted` and regular weight. One waiting to be allowed says 허용을 기다려요 and has a filled 허용 pill in place of its light. The list is read again every 5 seconds while the menu or a device's page is open.
  - 기기 추가 (the plus): the address to open on the spare phone on a `surface` band with a 복사 pill (it says 복사했어요 for a moment; with no clipboard, the address is selected and a toast says to press and hold it), then four numbered steps, each a title and a `muted` line: 이 주소를 여세요 (in the phone's Safari or Chrome, signed in to the same Tailscale account), 이름을 붙이고 화면을 한 번 누르세요, 여기서 허용하세요, 화면을 켜 두세요. Numbered because they are a sequence.
  - A device's page: its state as a sentence, then **지금 이 방**, what is happening in that room, read when it opens (POST `/api/device/<id>/read`) with a refresh button at the end of the heading: 밝기 (a sun: 어두워요. 불이 꺼진 것 같아요, 어둑해요, 불이 켜진 방 정도로 밝아요, 밝아요, 햇빛처럼 아주 밝아요, with 약 N lx when the camera gives its exposure), 소리 (조용해요, 보통이에요, 시끄러워요, and 가끔 큰 소리가 나요 when the loudest moment stood out; no decibels), 움직임 (when it last moved), 놓인 자세 (how it lies, and the way it faces), 위치 (알아요 and how close, with a 지도 pill that opens the place on a map: not numbers), each a row with its picture and words, 재는 중… or 읽는 중… until they come; and 사진, a row whose 찍기 pill takes one with the back camera and shows it under the group, full width (max 360px tall). Opening a device never takes a photo by itself. One note says the device's own log records that Kkachi Home read it. Then **까치가 쓸 수 있는 것**: one row per part (음성, 스피커, 조명 on a tablet, 카메라, 소리 크기, 움직임 센서, 위치), each its picture, its name, why it cannot be used now when it cannot (기기 화면을 한 번 눌러야 써요, 이 기기에서 쓸 수 없어요), and a switch. A switch that is on for a part that cannot work now has a dimmed track: open to Kkachi, but not working. This is the only place where something is opened to Kkachi or closed. Last, 이 기기 삭제, a `surface` button in `danger`, which asks first. A device that is off shows only its parts and the delete button.
- **Lights**: whether a device can be used is one 10px dot in its list row: `ok` green it is on, grey (`muted` at 45%) it is off. The words stay for screen readers (the dot's label). Green here is a state, not the accent: teal still means only listening and remembered.
- **Edges**: each side of a screen has two lines. The screen's own, 20px in: a heading starts on it, a group fills from one to the other, and what is drawn in the icon button at the end of a heading (refresh, the read-again button of a room) stops on it, the button itself running 14px past. A group's own, 14px inside its surface: a row's picture or first word starts on it, and the control that ends a row stops on it, the same on every screen (a switch's track, the 찍기, 허용 and 복사 pills, the light of a device in the list). A control is at least 44px to tap and that area may run past the line: it is what is seen that lines up. Checked against Material 3 (Lists: one position for each part of a row, controls in the trailing slot, 16dp before it; Switch: it acts at once and sits beside its label), Apple's guidelines (a switch belongs in a list row, whose words are its label; a destructive action asks first) and WCAG 2.2 (target size). The rules are taken from them, not the sizes: the switch (38 by 22px) and the 14px inset are this app's own, and the 44px target is Apple's (Material asks for 48dp).
- **Conversation layout**: transcript / composer. The composer is one `surface` card (24px radius, a `line` border that turns `accent` while typing): the text box across its whole width, and under it a row of 44px buttons, `(photo) ……… (mic) (send)`, photo and mic without a fill or border of their own. The card grows upwards as one piece as the words get longer (up to 200px of text, then it scrolls), so the buttons stay with it; before, the buttons sat beside a narrow text box that grew alone. A one-line status sits above the card only when there is something to say only when there is something to say (recording, transcribing, an error). Picked or taken photos (up to 4, scaled to 1600px JPEG on the phone) wait as 64px thumbnails with a remove button inside the card, above the words, and appear above your words in your bubble once sent. A photo alone can be sent. The mic is tap to start / tap to stop, or hold and let go; transcribed words are appended to the text box to check and fix, and nothing is sent until you press send (or Enter).
- **Transcript**: last 30 turns of this page, as chat bubbles: yours a light `surface` fill on the right, Kkachi's outlined (`bg` with a `line` border) on the left (fill vs outline keeps them apart without heavy color) with the working dots and activity label inside it. Kkachi's bubble appears once your words are known and is removed if the turn ends without words. Replies are Markdown (marked + DOMPurify, vendored in `src/web/vendor/`); narration before a tool call stays in the bubble as a muted aside. Read-aloud is off by default (per device) and speaks only the first two sentences.
- **Settings**: first a grouped list of categories, each row an icon, its name, what it is set to now in `muted`, and a chevron: 계정 (two groups under small headings, AI and 서비스; 서비스 lists Google, Notion and GitHub, each with a 연결 pill opening its form in the group, then one row per server it added, with a filled 로그인 pill while it wants a sign-in and 연결 해제; signing in opens a `surface` panel under the group with the page to open and a field for the address the browser ended on; the model accounts: one row each with its state and a 연결 or 연결 해제 pill; connecting opens a `surface` panel under the list with the steps, numbered lines in `muted`, a filled pill for the page to open and a field for the code; ChatGPT's device code shows at 23px, bold, selectable), 외형 (언어: 한국어 | English, each written in its own language, the server's settings.lang, so the device pages, dictation and what devices say follow it; the app is written in Korean and src/web/i18n.js looks up each phrase shown, never what people wrote; 화면: 폰 설정대로, 밝게 or 어둡게; 글자 크기; and 대화, two switch rows kept on this phone, 생각 과정 보기 and 도구 사용 보기: in each reply, in the order they came and in `muted` `t-sm`, the model's thinking as a `생각` disclosure (open while it is written, folded once the answer begins; its text behind a `line` rule on the left) and each tool call as one line, …, ✓ or ✕ in `danger`, its name and its arguments in monospace, cut to one line), 음성 (two groups: 목소리, for when Kkachi speaks: 이 폰에서 읽어 주기 with a switch, 목소리 showing the engine and voice and opening a page of its own (로컬 | 온라인 as a segmented control: Supertonic on Kkachi's server or Edge online; the device's own built-in voice was dropped, being silent on iPhones while their microphone was open, a line on whether words leave the house, then that engine's voices with 들어보기; each engine keeps the voice last chosen in it), and 말 빠르기 as a slider row; 받아쓰기, for when you speak: 받아쓰는 곳 and 다듬기, each a row with a small two-way segment and a short `muted` state under its name, "밖으로 안 나가요" or "Groq 로 나가요", in `danger` when that way is not ready), 모델 (the model and 생각 깊이), 도구. Under them, in a group of its own, 앱 다시 불러오기 (a home-screen app has no reload). One opened is a page of its own with a `muted` back button ("‹ 설정") and its 23px name, its settings as grouped rows and segmented controls under small `muted` headings. 도구 has 기본 (Kkachi's own servers, no controls), 추가한 것 (each with a bin icon button and a switch; a server that failed says why in `danger`) and 추가하기 (the suggestions with an 추가 pill, opening a form in the group: fields with small `muted` labels over 44px inputs on `bg`, a link to where the value comes from, a filled 추가 pill and 취소), then 직접 추가 (주소 or 명령 as a segmented control). Pi is not named anywhere in the app. 새 대화 and the conversations are in the menu.
- **`/device` page**: dark only, because it sits in a room all day. The main screen is for talking to Kkachi; what is open to Kkachi is chosen in Kkachi Home, and the lamp has no controls here (Kkachi picks its colour). The page always fits the screen and never scrolls: the button scales with the height (80 to 136px) and heard and said are cut to a few lines. The talk button sits at the exact centre of the screen: top and bottom padding are equal, and the rows above and below it are equal.
  - a floating bar with the logo and the device name (22px), and at its right the connection as a 12px light: `ok` green connected, a green ring when its screen needs a tap, `danger` red while it reconnects or after it was removed, grey before it is allowed (its words for screen readers and on hover). It took the place of the settings button and sheet
  - low on the screen (the words above get twice the room below it), the talk pad, while this device's voice is open to Kkachi: a circle (`surface` with a `line` border, 80 to 124px by the screen) with its line icon and no title. With the voice closed, one line says so and where to open it
  - while the answer is made, under what was heard: what Kkachi is doing ("생각하는 중", "노트 찾는 중", 17px `muted`), then the answer's words as they are written (`muted`), until its voice starts and the spoken words take over
  - above the button, the words as a lyrics view: each exchange, what was heard in quotes (17px `muted`) and the answer (26px, 600), newest at the bottom just over the button; the sentence being spoken in `text` and the ones before it at 45%; earlier exchanges above it at 40% and 21px, fading out at the top (a mask), and nothing cut: a long answer scrolls, a drag scrolls back through the last 30 exchanges (kept on the device), and new words follow only while the list is at its bottom
  - below the pads, one status line; at the bottom, the input environment: a pill (to look at, not to press) with one icon per input (음성, 카메라, 소리 크기, 움직임 센서, 위치), dimmed when off or unavailable, on a `line` disc while Kkachi uses it, teal while listening. A tap opens settings
  - at the lower right, a log icon button with a small `text` dot when something is new. It opens a bottom sheet, 기록: what happened on this device, newest first, each a `muted` time and a sentence ("오후 3:02 까치가 사진을 찍었어요 (저장 안 함)", "전했어요", "잘 못 들었어요. 다시 말해 주세요"), the last 50, in memory. The lines that used to sit on the screen (how to hold the talk pad, and the last thing Kkachi did) are gone from it: how to use a pad is its label, and what happened is in the log
  - a phone on its side keeps the button at the centre, with the words on its left and the status and inputs on its right, the input pill turned upright there (its icons one under another)
  - before the device is ready (naming, the start tap, waiting to be allowed), only the message and its button, in the middle
  - 음성: hold the pad to talk; it goes teal with `accent-ink` and a voice-level halo only while held, since that is listening, and how each thing said went is in the log. The answer comes a sentence at a time, each said as it arrives. A button and a dial were pads here too, joined to other devices' lamps; they went with the connections

  Teal appears nowhere else on the page. As a lamp (`device_light`, colour and brightness chosen by Kkachi) the whole screen is that one color, dimmed by a `dim` layer, with no button on it; a tap turns it off. An outdated page shows a single "새 버전이 있어요. 눌러서 새로고침" button. Status lines are sentences, never joined with middle dots.
- **Device talk**: no settings. What is said to a device is a turn of Kkachi Home's conversation with its tools, the device that heard it answers, and Kkachi Home shows the turn without reading it aloud (docs/bus.md).
- **Feed bubbles**: a device conversation shows in the transcript like any turn, with "거실에서" in `muted` small type right-aligned above your bubble; a message Kkachi sent to the phone is a Kkachi bubble alone, with "까치가 보냈어요" left-aligned above it.
- **Device photos**: a photo Kkachi took through a device appears in its bubble under the words, full width (max 360px tall).
- **Empty conversation**: the app icon, 집에 있는 까치예요 and one line on what to ask, in the middle; then the composer. Example sentences were rejected as clutter.
- **Raised and scrim**: `raised` is the chosen part of a segmented control (`bg` in light; in dark a step lighter than its `surface` track, so it reads as above it, not pressed in). `scrim` is under the menu. 외형's 화면 can fix light or dark on this device (`data-theme`), whatever the phone says.
- **Touch and zoom**: pinch zoom is the reader's (no `user-scalable=no`); double-tap zoom is off (`touch-action: manipulation`). Everything pressed is 44px at least, also segment labels and the photo's remove button (a 22px disc with a 44px area).
- **States**: mic idle / recording (teal with `accent-ink`, level halo) / thinking (dimmed) / speaking (bars) / disabled (mic permission denied). Icon buttons and settings controls have hover (pointer devices), active, focus-visible (3px teal ring, instant). Disabled is never opacity alone: send goes `line` with a `muted` arrow and a not-allowed cursor; a button waiting on the server goes `muted` with a progress cursor.
- **Keyboard**: Enter sends, Shift+Enter is a new line; outside the text box, hold Space to dictate.
- **Browser surfaces**: selection, caret, and scrollbar use the palette.
- **Dark mode**: designed per token, follows the system; `?theme=light` forces light for review.
- **Docs images** (`docs/banner-light.svg`, `docs/banner-dark.svg`, `docs/architecture-simple.svg`, `docs/architecture.svg`): the same tokens in their light values, SUIT, radius 14px or less on cards and pills for tags. The README header is the banner, as a `<picture>` that follows GitHub's theme: on a transparent background, the app icon (its mint tile, 200px with a 46px radius: the magpie's black body would vanish on a dark page without it) and the name, Kkachi, in SUIT 800 at 196px, `text` (#161b20) in `banner-light.png` and the dark `text` (#f0f3f5) in `banner-dark.png`. The line "An agent that stays home: call it from anywhere." is centred text under it, not in the image. What the product looks like is not in the banner: it is `docs/demo.gif` under the first paragraph, recorded from Kkachi Home with sample devices on a tablet (768 by 1024px). The banner sources link the icon and SUIT from outside, which GitHub does not load in an image, so render them to PNG after a change, each with its own name: `chrome --headless=new --allow-file-access-from-files --force-device-scale-factor=2 --window-size=960,240 --default-background-color=00000000 --virtual-time-budget=8000 --screenshot=docs/banner-light.png docs/banner-light.svg`. Diagrams read top to bottom from the clients to the services, teal for core, and dashed lines for core-only or optional links.
