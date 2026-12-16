// Jakarta weather averaged across free, no-key sources:
//   - Open-Meteo models ECMWF IFS / ICON / GFS (api.open-meteo.com)
//   - wttr.in           (wttr.in)              temp/humidity/wind in km/h
//   - MET Norway        (api.met.no)           temp/humidity, wind in m/s (×3.6)
// Candidates tested and rejected: BMKG (no CORS header, browser-blocked),
// 7Timer (implausible readings for Jakarta), Meteostat bulk (data lags by months).
// Sources are fetched in parallel with allSettled: the widget shows the
// average of whichever responded, and only fails when none of them do.

const LAT = -6.2088;
const LON = 106.8456;
const REFRESH_MS = 15 * 60 * 1000;
const SOURCE_ORDER = ['ECMWF', 'ICON', 'GFS', 'wttr.in', 'MET Norway'];

interface Observation {
  source: string;
  tempC: number;
  humidity: number;
  windKph: number;
  condition?: string;
}

export interface WeatherSummary {
  tempC: number;
  humidity: number;
  windKph: number;
  condition: string;
  sources: Observation[];
}

async function fetchJson(url: string, timeoutMs = 6000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function finite(value: unknown): number {
  const n = typeof value === 'string' ? Number.parseFloat(value) : (value as number);
  if (!Number.isFinite(n)) throw new Error('non-numeric value');
  return n;
}

function wmoLabel(code: number): string {
  if (code === 0) return 'Clear';
  if (code === 1 || code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 85 && code <= 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return '—';
}

function metLabel(symbol: string | undefined): string | undefined {
  if (!symbol) return undefined;
  if (symbol.includes('thunder')) return 'Thunderstorm';
  if (symbol.includes('heavyrain')) return 'Heavy rain';
  if (symbol.includes('rain')) return 'Rain';
  if (symbol.includes('drizzle')) return 'Drizzle';
  if (symbol.includes('snow')) return 'Snow';
  if (symbol.includes('fog')) return 'Foggy';
  if (symbol.includes('partlycloudy')) return 'Partly cloudy';
  if (symbol.includes('cloudy')) return 'Cloudy';
  if (symbol.includes('fair')) return 'Fair';
  if (symbol.includes('clearsky')) return 'Clear';
  return symbol.replace(/_/g, ' ');
}

// One Open-Meteo call per weather model (ECMWF / ICON / GFS): each model is
// an independent ensemble member whose reading joins the multi-source average.
async function fromOpenMeteoModel(model: string, source: string, withCode = false): Promise<Observation> {
  const vars = withCode
    ? 'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m'
    : 'temperature_2m,relative_humidity_2m,wind_speed_10m';
  const j = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}&models=${model}` +
      `&current=${vars}&timezone=Asia%2FJakarta`,
  );
  return {
    source,
    tempC: finite(j.current.temperature_2m),
    humidity: finite(j.current.relative_humidity_2m),
    windKph: finite(j.current.wind_speed_10m),
    condition: withCode ? wmoLabel(finite(j.current.weather_code)) : undefined,
  };
}

async function fromWttr(): Promise<Observation> {
  const j = await fetchJson('https://wttr.in/Jakarta?format=j1');
  const c = j.current_condition[0];
  return {
    source: 'wttr.in',
    tempC: finite(c.temp_C),
    humidity: finite(c.humidity),
    windKph: finite(c.windspeedKmph),
    condition: c.weatherDesc?.[0]?.value,
  };
}

async function fromMetNorway(): Promise<Observation> {
  const j = await fetchJson(
    `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${LAT}&lon=${LON}`,
  );
  const t = j.properties.timeseries[0];
  const details = t.data.instant.details;
  const symbol =
    t.data.next_1_hours?.summary?.symbol_code ?? t.data.next_6_hours?.summary?.symbol_code;
  return {
    source: 'MET Norway',
    tempC: finite(details.air_temperature),
    humidity: finite(details.relative_humidity),
    windKph: finite(details.wind_speed) * 3.6, // m/s -> km/h
    condition: metLabel(symbol),
  };
}

const FETCHERS: (() => Promise<Observation>)[] = [
  () => fromOpenMeteoModel('ecmwf_ifs025', 'ECMWF', true),
  () => fromOpenMeteoModel('icon_seamless', 'ICON'),
  () => fromOpenMeteoModel('gfs_seamless', 'GFS'),
  fromWttr,
  fromMetNorway,
];

export function averageObservations(observations: Observation[]): WeatherSummary {
  const avg = (values: number[]): number =>
    values.reduce((sum, v) => sum + v, 0) / values.length;
  return {
    tempC: avg(observations.map((o) => o.tempC)),
    humidity: avg(observations.map((o) => o.humidity)),
    windKph: avg(observations.map((o) => o.windKph)),
    condition:
      [...observations]
        .sort((a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source))
        .find((o) => o.condition)?.condition ?? '—',
    sources: observations,
  };
}

export async function fetchJakartaWeather(): Promise<WeatherSummary> {
  const results = await Promise.allSettled(FETCHERS.map((f) => f()));
  const observations = results
    .filter((r): r is PromiseFulfilledResult<Observation> => r.status === 'fulfilled')
    .map((r) => r.value);
  if (observations.length === 0) throw new Error('all weather sources failed');
  return averageObservations(observations);
}

export function initJakartaWeather(): void {
  const tempEl = document.getElementById('weatherTemp');
  const descEl = document.getElementById('weatherDesc');
  const humidityEl = document.getElementById('weatherHumidity');
  const windEl = document.getElementById('weatherWind');
  const sourcesEl = document.getElementById('weatherSources');
  const retryBtn = document.getElementById('weatherRetry') as HTMLButtonElement | null;
  if (!tempEl || !descEl) return;

  let refreshing = false;

  function render(w: WeatherSummary): void {
    tempEl!.textContent = `${Math.round(w.tempC)}°C`;
    descEl!.textContent = w.condition;
    if (humidityEl) humidityEl.textContent = `${Math.round(w.humidity)}% humidity`;
    if (windEl) windEl.textContent = `wind ${Math.round(w.windKph)} km/h`;
    if (sourcesEl) {
      const ordered = [...w.sources].sort(
        (a, b) => SOURCE_ORDER.indexOf(a.source) - SOURCE_ORDER.indexOf(b.source),
      );
      sourcesEl.textContent = `Average of ${ordered.length} source${ordered.length === 1 ? '' : 's'} — ${ordered
        .map((s) => `${s.source} ${Math.round(s.tempC)}°`)
        .join(' · ')}`;
    }
  }

  async function refresh(): Promise<void> {
    if (refreshing) return;
    refreshing = true;
    if (retryBtn) retryBtn.hidden = true;
    // Progressive: paint each result as it arrives, refining the average,
    // instead of waiting for the slowest source.
    const arrived: Observation[] = [];
    await Promise.allSettled(
      FETCHERS.map((fetchOne) =>
        fetchOne()
          .then((obs) => {
            arrived.push(obs);
            render(averageObservations(arrived));
          })
          .catch(() => {}),
      ),
    );
    if (arrived.length === 0) {
      tempEl!.textContent = '—';
      descEl!.textContent = 'Weather unavailable right now.';
      if (humidityEl) humidityEl.textContent = '';
      if (windEl) windEl.textContent = '';
      if (sourcesEl) sourcesEl.textContent = '';
      if (retryBtn) retryBtn.hidden = false;
    }
    refreshing = false;
  }

  retryBtn?.addEventListener('click', () => {
    void refresh();
  });
  void refresh();
  window.setInterval(() => {
    void refresh();
  }, REFRESH_MS);
}
