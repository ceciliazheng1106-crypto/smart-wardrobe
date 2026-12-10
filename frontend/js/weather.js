// Live weather & temperature helper powered by free, keyless Open-Meteo API
// Works in both public GitHub Pages Demo Mode and self-hosted local mode.

const LS_WEATHER = 'atelier_weather_city_v1';

const PRESET_COORDS = {
  shanghai: { name: 'Shanghai', name_zh: '上海', lat: 31.2304, lon: 121.4737 },
  '上海': { name: 'Shanghai', name_zh: '上海', lat: 31.2304, lon: 121.4737 },
  'san francisco': { name: 'San Francisco', name_zh: '旧金山', lat: 37.7749, lon: -122.4194 },
  '旧金山': { name: 'San Francisco', name_zh: '旧金山', lat: 37.7749, lon: -122.4194 },
  'mountain view': { name: 'Mountain View', name_zh: '山景城', lat: 37.3861, lon: -122.0839 },
  'pittsburgh': { name: 'Pittsburgh', name_zh: '匹兹堡', lat: 40.4406, lon: -79.9959 },
  beijing: { name: 'Beijing', name_zh: '北京', lat: 39.9042, lon: 116.4074 },
  '北京': { name: 'Beijing', name_zh: '北京', lat: 39.9042, lon: 116.4074 },
  tokyo: { name: 'Tokyo', name_zh: '东京', lat: 35.6762, lon: 139.6503 },
  '东京': { name: 'Tokyo', name_zh: '东京', lat: 35.6762, lon: 139.6503 },
  'new york': { name: 'New York', name_zh: '纽约', lat: 40.7128, lon: -74.006 },
  '纽约': { name: 'New York', name_zh: '纽约', lat: 40.7128, lon: -74.006 },
};

export function weatherCodeToEmoji(code) {
  if (code === 0) return '☀️';
  if (code <= 3) return '⛅';
  if (code <= 48) return '🌫️';
  if (code <= 67) return '🌧️';
  if (code <= 77) return '❄️';
  if (code <= 82) return '🌦️';
  if (code >= 95) return '⛈️';
  return '🌤️';
}

export function getDressingAdvice(tempC, lang = 'en') {
  const isEn = lang === 'en';
  if (tempC <= 8) {
    return isEn ? 'Cold · Heavy puffer & warm layers' : '偏冷 · 适合厚羽绒与保暖叠穿';
  }
  if (tempC <= 15) {
    return isEn ? 'Chilly · Knit sweater + jacket or vest' : '微凉 · 适合针织毛衣 + 外套/马甲';
  }
  if (tempC <= 22) {
    return isEn ? 'Mild · Light knit, long sleeve, or cardigan' : '舒适 · 适合薄针织、长袖或开衫';
  }
  return isEn ? 'Warm · Breathable tee, tank, or dress' : '温暖 · 适合短袖、吊带或轻薄裙装';
}

export function loadSavedCity(isDemoMode) {
  try {
    const raw = localStorage.getItem(LS_WEATHER);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return isDemoMode ? PRESET_COORDS['san francisco'] : PRESET_COORDS.shanghai;
}

export function saveCity(cityObj) {
  try {
    localStorage.setItem(LS_WEATHER, JSON.stringify(cityObj));
  } catch (_) {}
}

export async function geocodeCity(query) {
  const q = String(query || '').trim();
  if (!q) throw new Error('Empty city');
  const lower = q.toLowerCase();
  if (PRESET_COORDS[lower]) return PRESET_COORDS[lower];

  const langParam = /[\u4e00-\u9fff]/.test(q) ? 'zh' : 'en';
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=${langParam}&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocoding failed (${res.status})`);
  const data = await res.json();
  const hit = data?.results?.[0];
  if (!hit) throw new Error('City not found');
  return {
    name: hit.name,
    name_zh: hit.name,
    lat: hit.latitude,
    lon: hit.longitude,
  };
}

export async function fetchWeatherForCoords(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather API failed (${res.status})`);
  const data = await res.json();
  const cur = data?.current || {};
  const daily = data?.daily || {};
  return {
    temp: Math.round(Number(cur.temperature_2m ?? 18)),
    code: Number(cur.weather_code ?? 1),
    high: Math.round(Number(daily.temperature_2m_max?.[0] ?? cur.temperature_2m ?? 20)),
    low: Math.round(Number(daily.temperature_2m_min?.[0] ?? cur.temperature_2m ?? 12)),
  };
}
