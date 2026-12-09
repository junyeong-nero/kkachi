// 홈's calendar widget: the events of the next days from Google Calendar through the Google sign-in
// (src/google-calendar.ts), or from an iCal (ICS) address the user pasted (Google Calendar's secret address
// in iCal format, Apple's or Outlook's published one), read by Kkachi's server.
// Read only. Repeating events are expanded for the common rules (RRULE FREQ DAILY/WEEKLY/MONTHLY/YEARLY
// with INTERVAL, COUNT, UNTIL, BYDAY, BYMONTHDAY), with EXDATE and moved occurrences (RECURRENCE-ID).

import { googleAddEvent, googleEvents, googleRemoveEvent, googleSignIn } from "./google-calendar";

export type CalEvent = { title: string; start: string; end: string; allDay: boolean; location?: string };

type Wall = { y: number; m: number; d: number; h: number; mi: number; s: number }; // a time as written, m 1-12
type When = { wall: Wall; tz: string | null; allDay: boolean }; // tz null: UTC ("Z")
type Prop = { params: Record<string, string>; value: string };
type Raw = { props: Map<string, Prop[]> };

const unescape = (s: string) => s.replace(/\\([\\;,nN])/g, (_, c) => (c === "n" || c === "N" ? "\n" : c));

function components(text: string): Raw[] {
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const out: Raw[] = [];
  let cur: Raw | null = null, depth = 0;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { cur = { props: new Map() }; depth = 0; continue; }
    if (!cur) continue;
    if (line === "END:VEVENT") { out.push(cur); cur = null; continue; }
    if (line.startsWith("BEGIN:")) { depth++; continue; } // VALARM inside an event
    if (line.startsWith("END:")) { depth--; continue; }
    if (depth) continue;
    const colon = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/); // the first colon outside quotes
    if (colon < 0) continue;
    const [name, ...params] = line.slice(0, colon).split(";");
    const p: Record<string, string> = {};
    for (const x of params) { const [k, v = ""] = x.split("="); p[k.toUpperCase()] = v.replace(/^"|"$/g, ""); }
    const key = name.toUpperCase();
    cur.props.set(key, [...(cur.props.get(key) ?? []), { params: p, value: line.slice(colon + 1) }]);
  }
  return out;
}

/** The offset of a time zone from UTC at an instant, in ms (Asia/Seoul: +9 h). */
function offset(ms: number, tz: string): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
    .formatToParts(new Date(ms)).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}
const validZone = (tz: string) => { try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; } };

/** A written time in a zone (null: UTC) as an instant. */
export function instant(w: Wall, tz: string | null): number {
  const guess = Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi, w.s);
  if (!tz) return guess;
  const first = guess - offset(guess, tz);
  return guess - offset(first, tz); // again at the result: the right side of a DST change
}

function when(p: Prop | undefined, fallbackTz: string): When | null {
  const m = p?.value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!p || !m) return null;
  const wall = { y: +m[1], m: +m[2], d: +m[3], h: +(m[4] ?? 0), mi: +(m[5] ?? 0), s: +(m[6] ?? 0) };
  if (!m[4]) return { wall, tz: null, allDay: true };
  const tz = m[7] ? null : p.params.TZID && validZone(p.params.TZID) ? p.params.TZID : fallbackTz; // an unknown (Windows) zone name: the calendar's own
  return { wall, tz, allDay: false };
}

const dayMs = 86_400_000;
const wallOfDay = (ms: number, w: Wall): Wall => { const d = new Date(ms); return { ...w, y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const dayOf = (w: Wall) => Date.UTC(w.y, w.m - 1, w.d);
const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function duration(s: string): number {
  const m = s.match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return 0;
  const ms = (+(m[2] ?? 0) * 7 + +(m[3] ?? 0)) * dayMs + (+(m[4] ?? 0) * 3600 + +(m[5] ?? 0) * 60 + +(m[6] ?? 0)) * 1000;
  return m[1] === "-" ? -ms : ms;
}

/** The days an event repeats on, from its first, as midnight-UTC day numbers, until `stop` (a day). */
function* days(first: Wall, rule: string, stop: number): Generator<number> {
  const r = Object.fromEntries(rule.split(";").map((x) => x.split("=")));
  const interval = Math.max(1, Number(r.INTERVAL) || 1);
  const byDay: { n: number; wd: number }[] = (r.BYDAY ?? "").split(",").filter(Boolean)
    .map((x: string) => { const m = x.match(/^([+-]?\d+)?([A-Z]{2})$/); return m ? { n: Number(m[1] ?? 0), wd: WEEKDAYS.indexOf(m[2]) } : null; }).filter((x: any) => x && x.wd >= 0);
  const byMonthDay: number[] = (r.BYMONTHDAY ?? "").split(",").filter(Boolean).map(Number);
  const start = dayOf(first);
  let guard = 0;
  const ok = (d: number) => d >= start;
  if (r.FREQ === "DAILY") {
    for (let d = start; d <= stop && guard++ < 20_000; d += interval * dayMs) yield d;
  } else if (r.FREQ === "WEEKLY") {
    const wds = byDay.length ? byDay.map((x) => x.wd) : [new Date(start).getUTCDay()];
    const monday = start - ((new Date(start).getUTCDay() + 6) % 7) * dayMs; // weeks start on Monday (WKST=MO)
    for (let w = monday; w <= stop && guard++ < 5_000; w += interval * 7 * dayMs) {
      for (const d of wds.map((wd) => w + ((wd + 6) % 7) * dayMs).sort((a, b) => a - b)) if (ok(d) && d <= stop) yield d;
    }
  } else if (r.FREQ === "MONTHLY" || r.FREQ === "YEARLY") {
    const yearly = r.FREQ === "YEARLY", months = yearly ? 12 * interval : interval;
    for (let i = 0; guard++ < 2_000; i += months) {
      const y = first.y + Math.floor((first.m - 1 + i) / 12), m = (first.m - 1 + i) % 12; // m 0-11
      const monthStart = Date.UTC(y, m, 1);
      if (monthStart > stop) break;
      const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
      let found: number[] = [];
      if (byDay.length) {
        for (const { n, wd } of byDay) {
          const all = [];
          for (let d = 1; d <= last; d++) if (new Date(Date.UTC(y, m, d)).getUTCDay() === wd) all.push(d);
          found.push(...(n > 0 ? [all[n - 1]] : n < 0 ? [all[all.length + n]] : all).filter(Boolean));
        }
      } else if (byMonthDay.length) found = byMonthDay.map((d) => (d < 0 ? last + d + 1 : d)).filter((d) => d >= 1 && d <= last);
      else if (first.d <= last) found = [first.d]; // no 31st or 29 February that month: none
      for (const d of found.sort((a, b) => a - b).map((x) => Date.UTC(y, m, x))) if (ok(d) && d <= stop) yield d;
    }
  } else yield start; // a rule not understood: the first one only
}

/** The events overlapping [from, to) (instants), from an ICS text, soonest first. */
export function eventsIn(ics: string, from: number, to: number, tz: string): CalEvent[] {
  const raws = components(ics);
  const one = (r: Raw, k: string) => r.props.get(k)?.[0];
  const moved = new Map<string, number[]>(); // uid -> the starts replaced by an event of their own
  for (const r of raws) {
    const rid = when(one(r, "RECURRENCE-ID"), tz), uid = one(r, "UID")?.value ?? "";
    if (rid) moved.set(uid, [...(moved.get(uid) ?? []), instant(rid.wall, rid.allDay ? "UTC" : rid.tz)]);
  }
  const out: CalEvent[] = [];
  for (const r of raws) {
    if (one(r, "STATUS")?.value.toUpperCase() === "CANCELLED") continue;
    const start = when(one(r, "DTSTART"), tz);
    if (!start) continue;
    const zone = start.allDay ? "UTC" : start.tz; // an all-day event: its days as written
    const t0 = instant(start.wall, zone);
    const endW = when(one(r, "DTEND"), tz), dur = one(r, "DURATION");
    const length = endW ? instant(endW.wall, endW.allDay ? "UTC" : endW.tz) - t0 : dur ? duration(dur.value) : start.allDay ? dayMs : 0;
    const uid = one(r, "UID")?.value ?? "";
    const skip = new Set<number>([...(r.props.get("EXDATE") ?? []).flatMap((p) => p.value.split(",").map((v) => {
      const w = when({ params: p.params, value: v }, tz);
      return w ? instant(w.wall, w.allDay ? "UTC" : w.tz) : NaN;
    })), ...(one(r, "RECURRENCE-ID") ? [] : moved.get(uid) ?? [])]);
    const rule = one(r, "RRULE")?.value;
    const until = rule?.match(/UNTIL=([0-9TZ]+)/)?.[1], count = Number(rule?.match(/COUNT=(\d+)/)?.[1] ?? Infinity);
    const untilMs = until ? (() => { const w = when({ params: {}, value: until }, tz); return w ? instant(w.wall, w.allDay ? "UTC" : w.tz) + (w.allDay ? dayMs - 1 : 0) : Infinity; })() : Infinity;
    // a margin of 2 days: an instant in the window can be on the day before or after in the event's own zone
    const starts = rule ? days(start.wall, rule, Math.floor(to / dayMs) * dayMs + 2 * dayMs) : [dayOf(start.wall)];
    let n = 0;
    for (const day of starts) {
      const t = instant(wallOfDay(day, start.wall), zone);
      if (t > untilMs || ++n > count) break;
      if (skip.has(t)) continue;
      // all-day: from midnight here (the window's zone) on that day
      const s = start.allDay ? instant(wallOfDay(day, { ...start.wall, h: 0, mi: 0, s: 0 }), tz) : t;
      const e = s + length;
      if (e > from && s < to || (length === 0 && s >= from && s < to)) {
        const iso = (ms: number) => new Date(ms).toISOString();
        const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);
        const location = one(r, "LOCATION")?.value;
        out.push({
          title: unescape(one(r, "SUMMARY")?.value ?? "").trim() || "(제목 없음)",
          start: start.allDay ? date(day) : iso(s),
          end: start.allDay ? date(day + length) : iso(e),
          allDay: start.allDay,
          ...(location ? { location: unescape(location) } : {}),
        });
      }
      if (t >= to) break;
    }
  }
  return soonest(out, tz);
}

/** Soonest first (an all-day event from midnight in the zone, before a timed one at that time), at most 100. */
function soonest(events: CalEvent[], tz: string): CalEvent[] {
  const at = (e: CalEvent) => (e.allDay ? instant(wallOfDay(Date.parse(e.start), { y: 0, m: 0, d: 0, h: 0, mi: 0, s: 0 }), tz) : Date.parse(e.start));
  return events.sort((a, b) => at(a) - at(b) || Number(b.allDay) - Number(a.allDay)).slice(0, 100);
}

// The address as pasted: webcal:// is https:// for fetch.
export const icsUrl = (url: string) => url.trim().replace(/^webcal:\/\//i, "https://");
export const validIcsUrl = (url: string) => /^(https?|webcal):\/\/[^\s]+$/i.test(url.trim());

// 홈 shows the soonest events, as many as its widget has room for: the first NEXT from today, looked for up to
// AHEAD days on. The calendar page reads a month at a time.
const AHEAD = 366, NEXT = 20;
let cache: { url: string; at: number; text: string } | null = null;
let googleCache: { key: string; from: number; at: number; events: CalEvent[] } | null = null;
// Read again after 10 minutes, or after a minute when wanted fresh (홈 pulled down to refresh).
const old = (at: number, now: number, fresh: boolean) => now - at > (fresh ? 60_000 : 10 * 60_000);

/** Midnight today in a zone, as an instant. */
export function todayStart(now: number, tz: string): number {
  const off = offset(now, tz), local = new Date(now + off);
  return instant({ y: local.getUTCFullYear(), m: local.getUTCMonth() + 1, d: local.getUTCDate(), h: 0, mi: 0, s: 0 }, tz);
}

/** The address's calendar, read again when old. */
async function icsText(url: string, now: number, fresh: boolean): Promise<string> {
  if (!cache || cache.url !== url || old(cache.at, now, fresh)) {
    const r = await fetch(icsUrl(url), { signal: AbortSignal.timeout(10_000), headers: { Accept: "text/calendar" } });
    if (!r.ok) throw new Error(`calendar ${r.status}`);
    const text = await r.text();
    if (!text.includes("BEGIN:VCALENDAR")) throw new Error("not an iCal calendar");
    cache = { url, at: now, text };
  }
  return cache.text;
}

/** The soonest events from the address, from today on. */
export async function upcoming(url: string, tz: string, now = Date.now(), fresh = false): Promise<CalEvent[]> {
  const from = todayStart(now, tz);
  return soonest(eventsIn(await icsText(url, now, fresh), from, from + AHEAD * dayMs, tz), tz).slice(0, NEXT);
}

/** Midnight on the first of a month (m: 1 to 12, may run past 12) in a zone. */
const monthStart = (y: number, m: number, tz: string) => instant({ y: y + Math.floor((m - 1) / 12), m: ((m - 1) % 12) + 1, d: 1, h: 0, mi: 0, s: 0 }, tz);

export type CalendarSource = "google" | "ical";
export type CalendarChoice = { source: CalendarSource; url: string; googleCalendars: string[] }; // src/settings.ts

/** What 홈's calendar shows: Google Calendar when chosen and signed in, else the iCal address (when Google is
 * chosen but signed out too), else nothing. `source`: the one read. */
export async function calendarEvents(c: CalendarChoice, agentDir: string, tz: string, now = Date.now(), fresh = false): Promise<{ connected: boolean; source: CalendarSource | null; events: CalEvent[] }> {
  const google = c.source === "google" ? googleSignIn(agentDir) : null;
  if (google) {
    const from = todayStart(now, tz), key = c.googleCalendars.join("\n");
    if (!googleCache || googleCache.key !== key || googleCache.from !== from || old(googleCache.at, now, fresh)) {
      const events = await googleEvents(google, c.googleCalendars, from, from + AHEAD * dayMs, now, NEXT);
      googleCache = { key, from, at: now, events: soonest(events, tz).slice(0, NEXT) };
    }
    return { connected: true, source: "google", events: googleCache.events };
  }
  if (c.url) return { connected: true, source: "ical", events: await upcoming(c.url, tz, now, fresh) };
  return { connected: false, source: null, events: [] };
}

/** The calendar page's month (m: 1 to 12): every event in it from the same source as 홈's, in order. `canAdd`:
 * Google is signed in, so an event can be added (to its main calendar). Not cached: read when the page asks. */
export async function monthEvents(c: CalendarChoice, agentDir: string, tz: string, y: number, m: number, now = Date.now()) {
  const signedIn = googleSignIn(agentDir), google = c.source === "google" ? signedIn : null;
  const from = monthStart(y, m, tz), to = monthStart(y, m + 1, tz), canAdd = !!signedIn;
  if (google) return { connected: true, source: "google" as const, canAdd, events: soonest(await googleEvents(google, c.googleCalendars, from, to, now), tz) };
  if (c.url) return { connected: true, source: "ical" as const, canAdd, events: soonest(eventsIn(await icsText(c.url, now, false), from, to, tz), tz) };
  return { connected: false, source: null, canAdd, events: [] as CalEvent[] };
}

export type NewEvent = { title: string; date: string; allDay: boolean; start?: string; end?: string; endDate?: string; location?: string };
const added = new Set<string>(); // the events added here since core started: the only ones 되돌리기 may take off again
/** An event added to the signed-in Google account's main calendar; 홈 reads its calendar anew after. Returns
 * its id, for 되돌리기. */
export async function addEvent(agentDir: string, tz: string, e: NewEvent): Promise<string> {
  const google = googleSignIn(agentDir);
  if (!google) throw new Error("Google 캘린더에 로그인해야 일정을 더할 수 있어요");
  const day = /^\d{4}-\d{2}-\d{2}$/, time = /^\d{2}:\d{2}$/, title = String(e.title ?? "").trim();
  if (!title || title.length > 500) throw new Error("제목을 적어 주세요");
  if (!day.test(e.date) || (e.endDate && !day.test(e.endDate))) throw new Error("날짜가 올바르지 않아요");
  const endDate = e.endDate || e.date;
  if (endDate < e.date) throw new Error("끝나는 날이 시작보다 빨라요");
  if (!e.allDay && (!time.test(e.start ?? "") || !time.test(e.end ?? "") || `${endDate}T${e.end}` <= `${e.date}T${e.start}`)) throw new Error("끝나는 시간이 시작보다 늦어야 해요");
  const next = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + dayMs).toISOString().slice(0, 10); // all-day: the day after, as Google wants
  const made = await googleAddEvent(google, {
    summary: title, ...(e.location?.trim() ? { location: e.location.trim().slice(0, 500) } : {}),
    start: e.allDay ? { date: e.date } : { dateTime: `${e.date}T${e.start}:00`, timeZone: tz },
    end: e.allDay ? { date: next(endDate) } : { dateTime: `${endDate}T${e.end}:00`, timeZone: tz },
  });
  googleCache = null;
  const id = String(made?.id ?? "");
  if (id) added.add(id);
  return id;
}

/** 되돌리기 after 일정 추가: an event added here is taken off the calendar again. */
export async function removeEvent(agentDir: string, id: string) {
  const google = googleSignIn(agentDir);
  if (!google || !added.has(id)) throw new Error("되돌릴 일정이 없어요");
  await googleRemoveEvent(google, id);
  added.delete(id);
  googleCache = null;
}
