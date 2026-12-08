// 홈's weather widget: Open-Meteo (open-meteo.com: free, no key), asked by Kkachi's server. The place
// is the one chosen in the app, or else the city of this computer's time zone (Asia/Seoul: Seoul). This
// is the one outside service Kkachi calls by itself; the widget can be removed (docs/philosophy.md).

export type Place = { name: string; lat: number; lon: number };
export type Forecast = {
  place: Place;
  now: { temp: number; code: number; day: boolean };
  today: { max: number; min: number };
  hours: { t: string; temp: number; code: number; day: boolean }[]; // the next 12, local time "HH:00"
  days: { date: string; max: number; min: number; code: number }[]; // today and the next 5
};

const get = async (url: string) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`open-meteo ${r.status}`);
  return r.json() as Promise<any>;
};

/** Places named so, for choosing one (Korean or English names). */
export async function places(query: string, lang: string): Promise<Place[]> {
  const j = await get(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=${lang}&name=${encodeURIComponent(query)}`);
  return (j.results ?? []).map((p: any) => ({ name: [p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : "", p.country].filter(Boolean).join(", "), lat: p.latitude, lon: p.longitude }));
}

const zoneCities = new Map<string, Place>(); // by time zone and language
/** The city of a time zone ("Asia/Seoul" → Seoul), found once. */
async function zonePlace(timeZone: string, lang: string): Promise<Place> {
  const key = `${timeZone} ${lang}`, known = zoneCities.get(key);
  if (known) return known;
  const city = timeZone.split("/").pop()!.replace(/_/g, " ");
  const [p] = await places(city, lang);
  if (!p) throw new Error(`no place for ${timeZone}`);
  zoneCities.set(key, { ...p, name: p.name.split(",")[0] });
  return zoneCities.get(key)!;
}

const cache = new Map<string, { at: number; forecast: Forecast }>();

/** The weather now and soon at the place, asked again after 15 minutes, or after a minute when it is wanted
 * fresh (홈 pulled down to refresh). */
export async function forecast(place: Place | null, timeZone: string, lang: string, now = Date.now(), fresh = false): Promise<Forecast> {
  const p = place ?? await zonePlace(timeZone, lang);
  const key = `${p.lat},${p.lon}`, hit = cache.get(key);
  if (hit && now - hit.at < (fresh ? 60_000 : 15 * 60_000)) return { ...hit.forecast, place: p };
  const j = await get(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&timezone=auto&forecast_days=6`
    + "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min");
  const f = toForecast(p, j);
  cache.set(key, { at: now, forecast: f });
  return f;
}

export function toForecast(place: Place, j: any): Forecast {
  const round = (n: number) => Math.round(n);
  const hourNow = String(j.current.time).slice(0, 13); // "2026-12-07T14"
  const first = Math.max(0, j.hourly.time.findIndex((t: string) => t.slice(0, 13) === hourNow));
  return {
    place,
    now: { temp: round(j.current.temperature_2m), code: j.current.weather_code, day: !!j.current.is_day },
    today: { max: round(j.daily.temperature_2m_max[0]), min: round(j.daily.temperature_2m_min[0]) },
    hours: j.hourly.time.slice(first, first + 12).map((t: string, i: number) => ({
      t: t.slice(11, 16), temp: round(j.hourly.temperature_2m[first + i]), code: j.hourly.weather_code[first + i], day: !!j.hourly.is_day[first + i],
    })),
    days: j.daily.time.map((date: string, i: number) => ({ date, max: round(j.daily.temperature_2m_max[i]), min: round(j.daily.temperature_2m_min[i]), code: j.daily.weather_code[i] })),
  };
}
