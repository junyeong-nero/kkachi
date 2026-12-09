// 홈's calendar from Google Calendar, through the Google sign-in Kkachi already has (설정 › 계정 › Google,
// the google-calendar MCP server Pi signed in to), so no secret iCal address has to be pasted. It reads, and
// adds an event to the main calendar from the calendar page.
//
// It uses the Calendar REST API rather than the MCP server's tools: the token and its scopes
// (calendar.calendarlist.readonly, calendar.events.readonly, calendar.events to add) are good for both, and the REST answers are
// documented JSON with repeating events already expanded (singleEvents) and all-day events as dates, where
// the MCP server (a preview) answers in text written for a model, behind a session to set up first.
//
// The tokens are Pi's, in <agentDir>/mcp-auth.json, which Pi refreshes and writes under its own locks:
// Kkachi only ever reads that file. When the access token there has expired, Kkachi gets one of its own
// with the refresh token and the client's id and secret (mcp.json) and keeps it in memory. Google does not
// rotate refresh tokens, so Pi's stays good, and Pi's next refresh is its own, as before.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CalEvent } from "./calendar";

const SERVER = "google-calendar"; // the name src/mcp-servers.ts gives it
const API = "https://www.googleapis.com/calendar/v3";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

export type GoogleSignIn = { clientId: string; clientSecret: string; access?: string; expires: number; refresh?: string };
export type GoogleCalendar = { id: string; name: string; shown: boolean }; // shown: ticked in Google Calendar itself

const readJson = (dir: string, name: string): any => { try { return JSON.parse(readFileSync(join(dir, name), "utf8")); } catch { return {}; } };

/** The google-calendar server's OAuth client and Pi's tokens for it, or null when it is not signed in. */
export function googleSignIn(agentDir: string): GoogleSignIn | null {
  const server = readJson(agentDir, "mcp.json").mcpServers?.[SERVER];
  if (!server?.url || !server.oauth?.clientId) return null;
  const url = String(new URL(server.url)), auth = readJson(agentDir, "mcp-auth.json");
  const state = auth[`mcp__${SERVER.replace(/-/g, "_")}|${url}`] ?? auth[url]; // Pi's key, or its older one (the address alone)
  const tokens = state?.tokens;
  if (!tokens?.access_token && !tokens?.refresh_token) return null;
  return { clientId: server.oauth.clientId, clientSecret: server.oauth.clientSecret ?? "", access: tokens.access_token, expires: state.tokensExpireAt ?? Infinity, refresh: tokens.refresh_token };
}

let minted: { access: string; expires: number; refresh: string } | null = null; // Kkachi's own, never written
let minting: Promise<string> | null = null;

/** An access token good for another minute: Pi's, else the one minted here, else a new one. `stale`: one
 * Google has just refused. */
async function accessToken(s: GoogleSignIn, now: number, stale?: string): Promise<string> {
  const good = (token: string | undefined, expires: number) => !!token && token !== stale && expires - 60_000 > now;
  if (good(s.access, s.expires)) return s.access!;
  if (minted && minted.refresh === s.refresh && good(minted.access, minted.expires)) return minted.access;
  if (!s.refresh) throw new Error("google calendar: sign in again");
  const refresh = s.refresh;
  minting ??= (async () => {
    const r = await fetch(TOKEN_URL, {
      method: "POST", signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh, client_id: s.clientId, client_secret: s.clientSecret }),
    });
    if (!r.ok) throw new Error(`google token ${r.status}`); // 400 invalid_grant: signed out or revoked
    const j: any = await r.json();
    minted = { access: j.access_token, expires: now + (Number(j.expires_in) || 3600) * 1000, refresh };
    return minted.access;
  })().finally(() => { minting = null; });
  return minting;
}

/** A Calendar API answer, or null for a calendar that is gone (and for DELETE, which answers nothing). body:
 * sent as JSON with POST. */
async function get(path: string, s: GoogleSignIn, now: number, body?: object, method = body ? "POST" : "GET"): Promise<any> {
  let token = await accessToken(s, now);
  for (let again = true; ; again = false) {
    const r = await fetch(API + path, {
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) }, signal: AbortSignal.timeout(10_000),
      method, ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (r.status === 401 && again) { token = await accessToken(s, now, token); continue; } // expired early or revoked: once more with a new one
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`google calendar ${r.status}`);
    return r.status === 204 ? null : r.json();
  }
}

/** The user's calendars, the main one first. */
export async function googleCalendars(s: GoogleSignIn, now = Date.now()): Promise<GoogleCalendar[]> {
  const items: any[] = (await get("/users/me/calendarList?maxResults=250", s, now))?.items ?? [];
  return items.sort((a, b) => Number(!!b.primary) - Number(!!a.primary))
    .map((c) => ({ id: c.id, name: c.summaryOverride || c.summary || c.id, shown: !!(c.selected || c.primary) }));
}

/** The events overlapping [from, to) in the calendars chosen (none chosen: the ones shown in Google
 * Calendar), as src/calendar.ts gives them, not yet in order. limit: at most so many from each calendar (the
 * soonest). */
export async function googleEvents(s: GoogleSignIn, ids: string[], from: number, to: number, now = Date.now(), limit = 250): Promise<CalEvent[]> {
  const chosen = ids.length ? ids : (await googleCalendars(s, now)).filter((c) => c.shown).map((c) => c.id);
  const q = new URLSearchParams({ timeMin: new Date(from).toISOString(), timeMax: new Date(to).toISOString(), singleEvents: "true", orderBy: "startTime", maxResults: String(limit) });
  const lists = await Promise.all(chosen.map((id) => get(`/calendars/${encodeURIComponent(id)}/events?${q}`, s, now)));
  const seen = new Set<string>(), out: CalEvent[] = [];
  for (const e of lists.flatMap((l) => l?.items ?? [])) {
    if (e.status === "cancelled" || !e.start) continue;
    const allDay = !e.start.dateTime;
    const start = allDay ? e.start.date : new Date(e.start.dateTime).toISOString();
    const key = `${e.iCalUID ?? e.id} ${start}`; // an invitation is in two calendars: once
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      title: String(e.summary ?? "").trim() || "(제목 없음)",
      start,
      end: allDay ? e.end?.date ?? start : new Date(e.end?.dateTime ?? e.start.dateTime).toISOString(), // all-day: the day after, as in iCal
      allDay,
      ...(e.location ? { location: e.location } : {}),
    });
  }
  return out;
}

/** An event added to the main calendar, as the Calendar API takes it (summary, start, end, location). */
export async function googleAddEvent(s: GoogleSignIn, event: object, now = Date.now()) {
  return get("/calendars/primary/events", s, now, event);
}

/** An event taken off the main calendar again (되돌리기 after 일정 추가). */
export async function googleRemoveEvent(s: GoogleSignIn, id: string, now = Date.now()) {
  return get(`/calendars/primary/events/${encodeURIComponent(id)}`, s, now, undefined, "DELETE");
}
