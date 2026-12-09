// 홈's calendar widget (src/calendar.ts): events of the next days from an iCal address, repeating ones too,
// or from Google Calendar through the Google sign-in (src/google-calendar.ts).
import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addEvent, calendarEvents, eventsIn, icsUrl, monthEvents, removeEvent, todayStart, upcoming } from "../src/calendar";
import { googleCalendars, googleSignIn } from "../src/google-calendar";

const TZ = "Asia/Seoul";
// a line starting with a space continues the one before (folding)
const cal = (...events: string[]) => ["BEGIN:VCALENDAR", "VERSION:2.0", ...events.flatMap((e) => ["BEGIN:VEVENT", ...e.split("\n"), "END:VEVENT"]), "END:VCALENDAR"].join("\r\n");
const from = todayStart(Date.parse("2026-12-07T03:00:00Z"), TZ); // Monday 7 December in Seoul, 12:00
const week = (ics: string) => eventsIn(ics, from, from + 8 * 86_400_000, TZ);

test("today starts at midnight in the zone", () => {
  expect(new Date(from).toISOString()).toBe("2026-12-06T15:00:00.000Z");
});

test("one-off events: timed in a zone, in UTC, all-day, folded and escaped text; past and cancelled ones are left out", () => {
  const ics = cal(
    "UID:a\nDTSTART;TZID=Asia/Seoul:20261209T190000\nDTEND;TZID=Asia/Seoul:20261209T210000\nSUMMARY:구미 대게집\n  회식\nLOCATION:구미\\, 경북",
    "UID:b\nDTSTART:20261208T000000Z\nDURATION:PT30M\nSUMMARY:통화",
    "UID:c\nDTSTART;VALUE=DATE:20261210\nDTEND;VALUE=DATE:20261212\nSUMMARY:출장",
    "UID:d\nDTSTART;VALUE=DATE:20261201\nSUMMARY:지난 일",
    "UID:e\nDTSTART:20261208T010000Z\nSTATUS:CANCELLED\nSUMMARY:취소됨",
    "UID:f\nDTSTART;TZID=Korea Standard Time:20261211T090000\nSUMMARY:윈도우 시간대\nBEGIN:VALARM\nSUMMARY:알림\nEND:VALARM",
  );
  expect(week(ics)).toEqual([
    { title: "통화", start: "2026-12-08T00:00:00.000Z", end: "2026-12-08T00:30:00.000Z", allDay: false },
    { title: "구미 대게집 회식", start: "2026-12-09T10:00:00.000Z", end: "2026-12-09T12:00:00.000Z", allDay: false, location: "구미, 경북" },
    { title: "출장", start: "2026-12-10", end: "2026-12-12", allDay: true },
    { title: "윈도우 시간대", start: "2026-12-11T00:00:00.000Z", end: "2026-12-11T00:00:00.000Z", allDay: false }, // an unknown zone: the calendar's own
  ]);
});

test("repeating events: weekly on days, with an exception, a moved one and an end", () => {
  const ics = cal(
    "UID:w\nDTSTART;TZID=Asia/Seoul:20261102T100000\nDTEND;TZID=Asia/Seoul:20261102T110000\nRRULE:FREQ=WEEKLY;BYDAY=MO,TH\nEXDATE;TZID=Asia/Seoul:20261210T100000\nSUMMARY:스탠드업",
    "UID:w\nRECURRENCE-ID;TZID=Asia/Seoul:20261207T100000\nDTSTART;TZID=Asia/Seoul:20261207T150000\nDTEND;TZID=Asia/Seoul:20261207T160000\nSUMMARY:스탠드업 (옮김)",
    "UID:d\nDTSTART;TZID=Asia/Seoul:20261201T080000\nRRULE:FREQ=DAILY;INTERVAL=2;COUNT=5\nSUMMARY:약",
    "UID:m\nDTSTART;VALUE=DATE:20260612\nRRULE:FREQ=MONTHLY;BYDAY=2SA\nSUMMARY:둘째 토요일",
    "UID:y\nDTSTART;VALUE=DATE:19950309\nRRULE:FREQ=YEARLY\nSUMMARY:생일",
    "UID:u\nDTSTART:20261101T000000Z\nRRULE:FREQ=DAILY;UNTIL=20261207T235959Z\nSUMMARY:끝남",
  );
  const got = week(ics).map((e) => `${e.start} ${e.title}`);
  expect(got).toEqual([
    "2026-12-06T23:00:00.000Z 약", // 1, 3, 5, 7, 9 December at 8:00: the last two
    "2026-12-07T00:00:00.000Z 끝남",
    "2026-12-07T06:00:00.000Z 스탠드업 (옮김)", // Monday 10:00 moved to 15:00
    "2026-12-08T23:00:00.000Z 약",
    "2026-12-12 둘째 토요일",
    "2026-12-14T01:00:00.000Z 스탠드업", // Thursday the 10th was cancelled
  ]);
});

test("a daylight saving zone keeps the written time", () => {
  const ny = cal("UID:n\nDTSTART;TZID=America/New_York:20261001T090000\nRRULE:FREQ=WEEKLY\nSUMMARY:NY");
  const f = todayStart(Date.parse("2026-11-02T12:00:00Z"), "America/New_York");
  const got = eventsIn(ny, f, f + 7 * 86_400_000, "America/New_York").map((e) => e.start);
  expect(got).toEqual(["2026-11-05T14:00:00.000Z"]); // 9:00 EST, not 10:00
});

test("the calendar is read again after 10 minutes, or after a minute when wanted fresh", async () => {
  const real = globalThis.fetch;
  let asked = 0;
  globalThis.fetch = (async () => { asked++; return new Response(cal("DTSTART:20261207T050000Z\nDTEND:20261207T060000Z\nSUMMARY:점심")); }) as unknown as typeof fetch;
  try {
    const url = "https://example.com/fresh.ics", t0 = Date.parse("2026-12-07T03:00:00Z");
    expect((await upcoming(url, TZ, t0)).map((e) => e.title)).toEqual(["점심"]);
    await upcoming(url, TZ, t0 + 30_000, true); // fresh, but read 30 seconds ago
    await upcoming(url, TZ, t0 + 90_000); // ordinary: the 10 minutes still hold
    expect(asked).toBe(1);
    await upcoming(url, TZ, t0 + 90_000, true); // fresh, read over a minute ago
    expect(asked).toBe(2);
  } finally {
    globalThis.fetch = real;
  }
});

test("webcal addresses are fetched over https", () => {
  expect(icsUrl(" webcal://p01-calendars.icloud.com/x.ics ")).toBe("https://p01-calendars.icloud.com/x.ics");
});

// ---- Google Calendar through the Google sign-in (src/google-calendar.ts): Pi's tokens, only read
const GURL = "https://calendarmcp.googleapis.com/mcp/v1";
const dirs: string[] = [];
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
// Kkachi's agent dir as Pi leaves it: the google-calendar server, and its tokens when signed in
function agentDir(state: object | null) {
  const dir = mkdtempSync(join(tmpdir(), "kkachi-gcal-"));
  dirs.push(dir);
  writeFileSync(join(dir, "mcp.json"), JSON.stringify({ mcpServers: { "google-calendar": { url: GURL, oauth: { clientId: "cid", clientSecret: "csecret" }, kkachi: "google" } } }));
  if (state) writeFileSync(join(dir, "mcp-auth.json"), JSON.stringify({ [`mcp__google_calendar|${GURL}`]: state }));
  return dir;
}
const signedIn = (access: string, refresh: string, expireAt: number) => agentDir({ tokens: { access_token: access, refresh_token: refresh, expires_in: 3599, token_type: "Bearer" }, tokensExpireAt: expireAt });
// Google as fetch answers it: the token endpoint (always "minted"), the calendar list and each calendar's
// events for the access tokens in `good`, and an iCal address
function google(good: string[]) {
  const calls: { url: string; auth: string | null; body?: string }[] = [];
  const fake = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input), auth = new Headers(init?.headers).get("authorization");
    calls.push({ url, auth, body: init?.body ? String(init.body) : undefined });
    if (url === "https://oauth2.googleapis.com/token") return Response.json({ access_token: "minted", expires_in: 3599, token_type: "Bearer" });
    if (url.endsWith(".ics")) return new Response(cal("DTSTART:20261207T050000Z\nDTEND:20261207T060000Z\nSUMMARY:iCal 점심"));
    if (!good.includes(auth?.replace("Bearer ", "") ?? "")) return new Response("", { status: 401 });
    if (init?.method === "POST" && url.endsWith("/calendars/primary/events")) return Response.json({ id: "new" });
    if (init?.method === "DELETE" && url.endsWith("/calendars/primary/events/new")) return new Response(null, { status: 204 });
    if (url.includes("/users/me/calendarList")) return Response.json({ items: LIST });
    const id = decodeURIComponent(url.match(/\/calendars\/([^/]+)\/events\?/)?.[1] ?? "");
    return EVENTS[id] ? Response.json({ items: EVENTS[id] }) : new Response("", { status: 404 });
  }) as unknown as typeof fetch;
  return { calls, fake };
}
async function withFetch<T>(f: typeof fetch, run: () => Promise<T>): Promise<T> {
  const real = globalThis.fetch;
  globalThis.fetch = f;
  try { return await run(); } finally { globalThis.fetch = real; }
}
const LIST = [
  { id: "family@group.calendar.google.com", summary: "가족", selected: true },
  { id: "me@gmail.com", summary: "me@gmail.com", primary: true, selected: true },
  { id: "holidays@group.v.calendar.google.com", summary: "공휴일" }, // not shown in Google Calendar
];
const EVENTS: Record<string, object[]> = {
  "me@gmail.com": [
    { id: "a", iCalUID: "a@google.com", summary: "구미 대게집 회식", location: "구미", start: { dateTime: "2026-12-09T19:00:00+09:00" }, end: { dateTime: "2026-12-09T21:00:00+09:00" } },
    { id: "b", iCalUID: "b@google.com", summary: "출장", start: { date: "2026-12-10" }, end: { date: "2026-12-12" } },
    { id: "c", status: "cancelled", start: { dateTime: "2026-12-08T10:00:00+09:00" }, end: { dateTime: "2026-12-08T11:00:00+09:00" } },
  ],
  "family@group.calendar.google.com": [
    { id: "x", iCalUID: "a@google.com", summary: "구미 대게집 회식", start: { dateTime: "2026-12-09T19:00:00+09:00" }, end: { dateTime: "2026-12-09T21:00:00+09:00" } }, // the same invitation
    { id: "d", iCalUID: "d@google.com", summary: " ", start: { dateTime: "2026-12-08T09:00:00Z" }, end: { dateTime: "2026-12-08T09:30:00Z" } },
  ],
  "holidays@group.v.calendar.google.com": [{ id: "h", summary: "공휴일", start: { date: "2026-12-08" }, end: { date: "2026-12-09" } }],
};
const shown = { source: "google" as const, url: "", googleCalendars: [] };

test("Google Calendar: the calendars shown in Google Calendar, with Pi's token, as iCal's events are", async () => {
  const t0 = Date.parse("2026-12-07T03:00:00Z"), dir = signedIn("pi-token", "r1", t0 + 30 * 60_000);
  const g = google(["pi-token"]);
  const got = await withFetch(g.fake, () => calendarEvents({ ...shown, url: "https://example.com/not-read.ics" }, dir, TZ, t0));
  expect(got).toEqual({
    connected: true, source: "google", events: [
      { title: "(제목 없음)", start: "2026-12-08T09:00:00.000Z", end: "2026-12-08T09:30:00.000Z", allDay: false },
      { title: "구미 대게집 회식", start: "2026-12-09T10:00:00.000Z", end: "2026-12-09T12:00:00.000Z", allDay: false, location: "구미" },
      { title: "출장", start: "2026-12-10", end: "2026-12-12", allDay: true },
    ],
  });
  expect(g.calls.every((c) => c.auth === "Bearer pi-token")).toBe(true);
  expect(g.calls.some((c) => c.url.includes("oauth2") || c.url.includes("holidays") || c.url.endsWith(".ics"))).toBe(false);
  const q = new URL(g.calls.find((c) => c.url.includes("/events?"))!.url).searchParams;
  // the soonest 20 from today, looked for up to a year on
  expect([q.get("timeMin"), q.get("timeMax"), q.get("singleEvents"), q.get("maxResults")]).toEqual(["2026-12-06T15:00:00.000Z", "2027-12-07T15:00:00.000Z", "true", "20"]);
  // read again after 10 minutes, or after a minute when wanted fresh, as an iCal address is
  await withFetch(g.fake, () => calendarEvents(shown, dir, TZ, t0 + 90_000));
  expect(g.calls.length).toBe(3);
  await withFetch(g.fake, () => calendarEvents(shown, dir, TZ, t0 + 90_000, true));
  expect(g.calls.length).toBe(6);
  // calendars chosen: only those, without the list
  const chosen = await withFetch(g.fake, () => calendarEvents({ ...shown, googleCalendars: ["holidays@group.v.calendar.google.com"] }, dir, TZ, t0));
  expect(chosen.events).toEqual([{ title: "공휴일", start: "2026-12-08", end: "2026-12-09", allDay: true }]);
  expect(g.calls.length).toBe(7);
  // 설정 › 위젯's list to choose from, the main calendar first
  expect(await withFetch(g.fake, () => googleCalendars(googleSignIn(dir)!, t0))).toEqual([
    { id: "me@gmail.com", name: "me@gmail.com", shown: true },
    { id: "family@group.calendar.google.com", name: "가족", shown: true },
    { id: "holidays@group.v.calendar.google.com", name: "공휴일", shown: false },
  ]);
});

test("Google Calendar: an expired token is refreshed in memory, and Pi's file is left as it was", async () => {
  const t0 = Date.parse("2026-12-08T03:00:00Z"), dir = signedIn("old", "r2", t0 - 1000);
  const before = readFileSync(join(dir, "mcp-auth.json"), "utf8");
  const g = google(["minted"]), mine = { ...shown, googleCalendars: ["me@gmail.com"] };
  const got = await withFetch(g.fake, () => calendarEvents(mine, dir, TZ, t0));
  expect(got.events.map((e) => e.title)).toEqual(["구미 대게집 회식", "출장"]);
  const refreshes = g.calls.filter((c) => c.url.includes("oauth2"));
  expect(refreshes.length).toBe(1);
  expect(Object.fromEntries(new URLSearchParams(refreshes[0].body))).toEqual({ grant_type: "refresh_token", refresh_token: "r2", client_id: "cid", client_secret: "csecret" });
  expect(g.calls.filter((c) => !c.url.includes("oauth2")).every((c) => c.auth === "Bearer minted")).toBe(true);
  expect(readFileSync(join(dir, "mcp-auth.json"), "utf8")).toBe(before);
  // the token minted here is kept until it expires: no second refresh
  await withFetch(g.fake, () => calendarEvents(mine, dir, TZ, t0 + 11 * 60_000));
  expect(g.calls.filter((c) => c.url.includes("oauth2")).length).toBe(1);
  expect(g.calls.length).toBe(3);
});

test("Google Calendar: a token refused before its time is replaced once, then it is an error", async () => {
  const t0 = Date.parse("2026-12-09T03:00:00Z"), dir = signedIn("revoked", "r3", t0 + 30 * 60_000);
  const g = google(["minted"]);
  const got = await withFetch(g.fake, () => calendarEvents({ ...shown, googleCalendars: ["me@gmail.com"] }, dir, TZ, t0));
  expect(got.events.length).toBe(2);
  expect(g.calls.map((c) => (c.url.includes("oauth2") ? "token" : c.auth))).toEqual(["Bearer revoked", "token", "Bearer minted"]);
  const never = google([]);
  await expect(withFetch(never.fake, () => calendarEvents({ ...shown, googleCalendars: ["family@group.calendar.google.com"] }, dir, TZ, t0))).rejects.toThrow("google calendar 401");
});

test("Google Calendar: an expired token with nothing to refresh it asks for a new sign-in", async () => {
  const t0 = Date.parse("2026-12-12T03:00:00Z"), dir = agentDir({ tokens: { access_token: "old" }, tokensExpireAt: t0 - 1000 });
  const g = google(["old"]);
  await expect(withFetch(g.fake, () => calendarEvents(shown, dir, TZ, t0))).rejects.toThrow("sign in again");
  expect(g.calls).toEqual([]);
});

test("Google Calendar not signed in: the iCal address instead, or nothing", async () => {
  const t0 = Date.parse("2026-12-07T03:00:00Z"), signedOut = agentDir(null), noTokens = agentDir({ clientInformation: {} });
  expect(googleSignIn(signedOut)).toBeNull();
  expect(googleSignIn(noTokens)).toBeNull();
  const g = google(["pi-token"]);
  const ical = await withFetch(g.fake, () => calendarEvents({ ...shown, url: "https://example.com/fallback.ics" }, noTokens, TZ, t0));
  expect([ical.connected, ical.source, ical.events.map((e) => e.title)]).toEqual([true, "ical", ["iCal 점심"]]);
  expect(await withFetch(g.fake, () => calendarEvents(shown, signedOut, TZ, t0))).toEqual({ connected: false, source: null, events: [] });
  expect(g.calls.map((c) => c.url)).toEqual(["https://example.com/fallback.ics"]);
});

test("the iCal address when it is the one chosen, though Google is signed in", async () => {
  const t0 = Date.parse("2026-12-11T03:00:00Z"), dir = signedIn("pi-token", "r4", t0 + 30 * 60_000);
  const g = google(["pi-token"]);
  const got = await withFetch(g.fake, () => calendarEvents({ source: "ical", url: "https://example.com/chosen.ics", googleCalendars: [] }, dir, TZ, t0));
  expect(got.source).toBe("ical");
  expect(g.calls.map((c) => c.url)).toEqual(["https://example.com/chosen.ics"]);
});

// ---- 홈's soonest events however far off, the calendar page's month, and 일정 추가
test("홈 gets the soonest 20 events from today, however far off: none this week is no blank widget", async () => {
  const t0 = Date.parse("2026-12-07T03:00:00Z");
  const ics = cal("UID:far\nDTSTART;TZID=Asia/Seoul:20270301T090000\nRRULE:FREQ=DAILY;COUNT=40\nSUMMARY:아침 운동", "UID:soon\nDTSTART;VALUE=DATE:20270115\nSUMMARY:연차");
  const got = await withFetch((async () => new Response(ics)) as unknown as typeof fetch, () => upcoming("https://example.com/far.ics", TZ, t0));
  expect(got.length).toBe(20);
  expect(got.slice(0, 2).map((e) => `${e.start} ${e.title}`)).toEqual(["2027-01-15 연차", "2027-03-01T00:00:00.000Z 아침 운동"]);
});

test("the calendar page reads a month: Google's, with 일정 추가 when signed in; iCal's; or nothing", async () => {
  const t0 = Date.parse("2026-12-07T03:00:00Z"), dir = signedIn("pi-token", "r5", t0 + 30 * 60_000);
  const g = google(["pi-token"]);
  const dec = await withFetch(g.fake, () => monthEvents(shown, dir, TZ, 2026, 12, t0));
  expect([dec.connected, dec.source, dec.canAdd, dec.events.map((e) => e.title)]).toEqual([true, "google", true, ["(제목 없음)", "구미 대게집 회식", "출장"]]);
  const q = new URL(g.calls.find((c) => c.url.includes("/events?"))!.url).searchParams;
  expect([q.get("timeMin"), q.get("timeMax")]).toEqual(["2026-11-30T15:00:00.000Z", "2026-12-31T15:00:00.000Z"]); // midnight on the 1sts in Seoul
  // December into January: the month after the 12th is the next year's first
  await withFetch(g.fake, () => monthEvents(shown, dir, TZ, 2027, 12, t0));
  expect(new URL(g.calls.at(-1)!.url).searchParams.get("timeMax")).toBe("2027-12-31T15:00:00.000Z");
  const ical = await withFetch(g.fake, () => monthEvents({ source: "ical", url: "https://example.com/month.ics", googleCalendars: [] }, dir, TZ, 2026, 12, t0));
  expect([ical.source, ical.canAdd, ical.events.map((e) => e.title)]).toEqual(["ical", true, ["iCal 점심"]]);
  const none = await monthEvents({ source: "google", url: "", googleCalendars: [] }, agentDir(null), TZ, 2026, 12, t0);
  expect([none.connected, none.canAdd]).toEqual([false, false]);
});

test("일정 추가: into the main Google calendar, timed in Kkachi's zone or all day; 홈 reads its events anew after", async () => {
  const t0 = Date.now(), dir = signedIn("pi-token", "r6", t0 + 30 * 60_000);
  const g = google(["pi-token"]);
  await withFetch(g.fake, () => calendarEvents(shown, dir, TZ, t0)); // 홈's, cached
  await withFetch(g.fake, () => addEvent(dir, TZ, { title: " 치과 ", date: "2026-12-17", allDay: false, start: "15:00", end: "16:00", location: "연세치과" }));
  await withFetch(g.fake, () => addEvent(dir, TZ, { title: "제주 여행", date: "2026-12-24", endDate: "2026-12-26", allDay: true }));
  const added = g.calls.filter((c) => c.url.endsWith("/calendars/primary/events")).map((c) => JSON.parse(c.body!));
  expect(added).toEqual([
    { summary: "치과", location: "연세치과", start: { dateTime: "2026-12-17T15:00:00", timeZone: TZ }, end: { dateTime: "2026-12-17T16:00:00", timeZone: TZ } },
    { summary: "제주 여행", start: { date: "2026-12-24" }, end: { date: "2026-12-27" } }, // all day: the day after the last, as Google wants
  ]);
  const before = g.calls.length;
  await withFetch(g.fake, () => calendarEvents(shown, dir, TZ, t0 + 1000)); // within 10 minutes, but something was added
  expect(g.calls.length).toBeGreaterThan(before);
  // what it will not add
  const no = (e: object, d = dir) => withFetch(g.fake, () => addEvent(d, TZ, { title: "x", date: "2026-12-17", allDay: false, start: "15:00", end: "16:00", ...e })).then(() => "added", (err) => err.message);
  expect(await no({ title: "  " })).toBe("제목을 적어 주세요");
  expect(await no({ date: "17-12-2026" })).toBe("날짜가 올바르지 않아요");
  expect(await no({ start: "16:00", end: "15:00" })).toBe("끝나는 시간이 시작보다 늦어야 해요");
  expect(await no({ allDay: true, endDate: "2026-12-16" })).toBe("끝나는 날이 시작보다 빨라요");
  expect(await no({}, agentDir(null))).toBe("Google 캘린더에 로그인해야 일정을 더할 수 있어요");
});

test("일정 추가's 되돌리기: the event just added is taken off again, once; no other event can be", async () => {
  const t0 = Date.now(), dir = signedIn("pi-token", "r7", t0 + 30 * 60_000);
  const g = google(["pi-token"]);
  const id = await withFetch(g.fake, () => addEvent(dir, TZ, { title: "치과", date: "2026-12-17", allDay: true }));
  expect(id).toBe("new");
  await withFetch(g.fake, () => calendarEvents(shown, dir, TZ, t0)); // 홈's, cached
  const undo = (which: string) => withFetch(g.fake, () => removeEvent(dir, which)).then(() => "removed", (err) => err.message);
  expect(await undo("a")).toBe("되돌릴 일정이 없어요"); // one that was there before
  expect(await undo(id)).toBe("removed");
  expect(g.calls.at(-1)!.url.endsWith("/calendars/primary/events/new")).toBe(true);
  expect(await undo(id)).toBe("되돌릴 일정이 없어요");
  const before = g.calls.length;
  await withFetch(g.fake, () => calendarEvents(shown, dir, TZ, t0 + 1000)); // read anew: something was taken off
  expect(g.calls.length).toBeGreaterThan(before);
});
