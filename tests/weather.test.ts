// 홈's weather widget (src/weather.ts): Open-Meteo's answer as the widget's forecast.
import { expect, test } from "bun:test";
import { forecast, toForecast } from "../src/weather";

const hours = Array.from({ length: 30 }, (_, i) => `2026-12-07T${String(i % 24).padStart(2, "0")}:00`);
const answer = {
  current: { time: "2026-12-07T14:15", temperature_2m: 7.6, weather_code: 3, is_day: 1 },
  hourly: { time: hours, temperature_2m: hours.map((_, i) => i + 0.4), weather_code: hours.map(() => 61), is_day: hours.map((_, i) => (i % 24 > 6 && i % 24 < 18 ? 1 : 0)) },
  daily: { time: ["2026-12-07", "2026-12-08"], temperature_2m_max: [11.5, 8.2], temperature_2m_min: [3.4, 1], weather_code: [61, 3] },
};

test("the forecast starts at the current hour and rounds temperatures", () => {
  const f = toForecast({ name: "서울", lat: 37.6, lon: 127 }, answer);
  expect(f.now).toEqual({ temp: 8, code: 3, day: true });
  expect(f.today).toEqual({ max: 12, min: 3 });
  expect(f.hours.length).toBe(12);
  expect(f.hours[0]).toEqual({ t: "14:00", temp: 14, code: 61, day: true });
  expect(f.days[1]).toEqual({ date: "2026-12-08", max: 8, min: 1, code: 3 });
});

test("the forecast is asked again after 15 minutes, or after a minute when wanted fresh", async () => {
  const real = globalThis.fetch;
  let asked = 0;
  globalThis.fetch = (async () => { asked++; return Response.json(answer); }) as unknown as typeof fetch;
  try {
    const place = { name: "시험", lat: 1.25, lon: 2.5 }, t0 = Date.parse("2026-12-07T05:00:00Z");
    await forecast(place, "Asia/Seoul", "ko", t0);
    await forecast(place, "Asia/Seoul", "ko", t0 + 30_000, true); // fresh, but read 30 seconds ago
    expect(asked).toBe(1);
    await forecast(place, "Asia/Seoul", "ko", t0 + 90_000); // ordinary: the 15 minutes still hold
    expect(asked).toBe(1);
    await forecast(place, "Asia/Seoul", "ko", t0 + 90_000, true); // fresh, read over a minute ago
    expect(asked).toBe(2);
  } finally {
    globalThis.fetch = real;
  }
});
