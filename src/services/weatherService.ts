import type { WeatherData } from '../types/notch';

export function weatherCodeToLabel(code: number): { tr: string; en: string; kind: 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' } {
  if (code === 0) return { tr: 'Açık Güneşli', en: 'Clear Sky', kind: 'sun' };
  if (code <= 3) return { tr: 'Parçalı Bulutlu', en: 'Partly Cloudy', kind: 'cloud' };
  if (code >= 45 && code <= 48) return { tr: 'Sisli', en: 'Foggy', kind: 'cloud' };
  if (code >= 51 && code <= 67) return { tr: 'Yağmurlu', en: 'Rainy', kind: 'rain' };
  if (code >= 71 && code <= 77) return { tr: 'Karlı', en: 'Snowy', kind: 'snow' };
  if (code >= 80 && code <= 82) return { tr: 'Sağanak', en: 'Showers', kind: 'rain' };
  if (code >= 95) return { tr: 'Fırtınalı', en: 'Thunderstorm', kind: 'storm' };
  return { tr: 'Bulutlu', en: 'Cloudy', kind: 'cloud' };
}

export async function fetchWeather(city: string, lat: number, lon: number): Promise<WeatherData> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP error');
    const json = (await res.json()) as {
      current: { temperature_2m: number; weather_code: number };
      daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[] };
    };
    const label = weatherCodeToLabel(json.current.weather_code);
    const forecast = json.daily.time.slice(0, 5).map((dateStr, i) => {
      const d = new Date(dateStr);
      return {
        day: d.toLocaleDateString('tr-TR', { weekday: 'short' }),
        code: json.daily.weather_code[i] ?? 1,
        high: Math.round(json.daily.temperature_2m_max[i] ?? 18),
        low: Math.round(json.daily.temperature_2m_min[i] ?? 11),
      };
    });
    return {
      city,
      temp: Math.round(json.current.temperature_2m),
      code: json.current.weather_code,
      conditionTr: label.tr,
      conditionEn: label.en,
      high: forecast[0]?.high ?? Math.round(json.current.temperature_2m + 3),
      low: forecast[0]?.low ?? Math.round(json.current.temperature_2m - 4),
      forecast,
    };
  } catch {
    return {
      city,
      temp: 16,
      code: 2,
      conditionTr: 'Parçalı Bulutlu',
      conditionEn: 'Partly Cloudy',
      high: 19,
      low: 11,
      offline: true,
      forecast: [
        { day: 'Pzt', code: 2, high: 19, low: 11 },
        { day: 'Sal', code: 0, high: 21, low: 12 },
        { day: 'Çar', code: 61, high: 15, low: 9 },
        { day: 'Per', code: 1, high: 17, low: 10 },
        { day: 'Cum', code: 0, high: 20, low: 12 },
      ],
    };
  }
}

export async function searchCityCoords(name: string): Promise<{ name: string; lat: number; lon: number } | null> {
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=tr`);
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: Array<{ name: string; latitude: number; longitude: number }> };
    const hit = data.results?.[0];
    return hit ? { name: hit.name, lat: hit.latitude, lon: hit.longitude } : null;
  } catch {
    return null;
  }
}
