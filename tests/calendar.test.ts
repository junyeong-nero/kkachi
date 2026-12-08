// 홈's calendar widget (src/calendar.ts): events of the next days from an iCal address, repeating ones too.
import { expect, test } from "bun:test";
import { eventsIn, icsUrl, todayStart, upcoming } from "../src/calendar";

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
