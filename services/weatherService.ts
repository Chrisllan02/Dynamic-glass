import { WeatherData, DailyForecast } from "../types";
import { storage, STORAGE_KEYS } from "./storageService";

const CACHE_KEY = 'lumina_weather_v3';
const CACHE_DURATION = 1000 * 60 * 30;
const API_TIMEOUT = 15000;

export interface WeatherPlace { lat: number; lon: number; city: string }
export type WeatherReading = WeatherData & { updatedAt: number; stale: boolean };
interface WeatherCache { place: WeatherPlace; data: WeatherData; updatedAt: number }

export const getWeatherDescription = (code: number): string => {
  const codes: Record<number, string> = {
    0: "Céu limpo",
    1: "Parcialmente nublado", 2: "Parcialmente nublado", 3: "Nublado",
    45: "Nevoeiro", 48: "Nevoeiro",
    51: "Garoa leve", 53: "Garoa", 55: "Garoa densa",
    61: "Chuva leve", 63: "Chuva", 65: "Chuva forte",
    71: "Neve leve", 73: "Neve", 75: "Neve forte",
    77: "Granizo",
    80: "Pancadas de chuva", 81: "Pancadas de chuva", 82: "Tempestade",
    95: "Trovoadas", 96: "Trovoadas com granizo", 99: "Tempestade severa"
  };
  return codes[code] || "Sem descrição";
};

const round = (value: number) => Math.round(value * 100) / 100;

const fetchJson = async (url: string): Promise<any> => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), API_TIMEOUT);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("request failed");
    return await response.json();
  } finally {
    clearTimeout(id);
  }
};

export const searchCity = async (query: string): Promise<{ lat: number, lon: number, name: string, country: string } | null> => {
  const data = await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim().slice(0, 80))}&count=1&language=pt&format=json`);
  const r = data?.results?.[0];
  if (!r || !Number.isFinite(r.latitude) || !Number.isFinite(r.longitude)) return null;
  return { lat: r.latitude, lon: r.longitude, name: String(r.name), country: String(r.country ?? "") };
};

export const getPlace = () => storage.get<WeatherPlace>(STORAGE_KEYS.MANUAL_LOCATION);

const savePlace = async (lat: number, lon: number, city: string) => {
  await storage.set(STORAGE_KEYS.MANUAL_LOCATION, { lat: round(lat), lon: round(lon), city });
};

export const chooseCity = async (query: string): Promise<boolean> => {
  const found = await searchCity(query);
  if (!found) return false;
  await savePlace(found.lat, found.lon, found.name);
  return true;
};

export const useCurrentLocation = (): Promise<void> =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("unavailable"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => savePlace(pos.coords.latitude, pos.coords.longitude, "Perto de você").then(resolve, reject),
      () => reject(new Error("denied")),
      { maximumAge: CACHE_DURATION, timeout: 10000, enableHighAccuracy: false }
    );
  });

export const clearPlace = async (): Promise<void> => {
  await storage.remove(STORAGE_KEYS.MANUAL_LOCATION);
  await storage.remove(CACHE_KEY);
};

const temperature = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < -90 || value > 60) throw new Error("invalid reading");
  return Math.round(value);
};

const fetchWeather = async (place: WeatherPlace): Promise<WeatherData> => {
  const data = await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${round(place.lat)}&longitude=${round(place.lon)}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=celsius&timezone=auto`);
  if (!data?.current || !Array.isArray(data?.daily?.time)) throw new Error("invalid reading");
  const daily: DailyForecast[] = data.daily.time.slice(0, 7).map((date: string, i: number) => {
    const [y, m, d] = date.split('-').map(Number);
    const raw = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(new Date(y, m - 1, d, 12)).replace('.', '');
    const day = raw.charAt(0).toUpperCase() + raw.slice(1);
    return {
      date,
      dayName: i === 0 ? 'Hoje' : day,
      day,
      minTemp: temperature(data.daily.temperature_2m_min?.[i]),
      maxTemp: temperature(data.daily.temperature_2m_max?.[i]),
      weatherCode: Number(data.daily.weather_code?.[i])
    };
  });
  return {
    currentTemp: temperature(data.current.temperature_2m),
    currentCode: Number(data.current.weather_code),
    city: place.city,
    daily
  };
};

export const getWeatherData = async (): Promise<WeatherReading | null> => {
  const place = await getPlace();
  if (!place || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)) return null;
  const cache = await storage.get<WeatherCache>(CACHE_KEY);
  const same = cache && cache.place.lat === place.lat && cache.place.lon === place.lon ? cache : null;
  if (same && Date.now() - same.updatedAt < CACHE_DURATION) {
    return { ...same.data, updatedAt: same.updatedAt, stale: false };
  }
  try {
    const data = await fetchWeather(place);
    const updatedAt = Date.now();
    await storage.set(CACHE_KEY, { place, data, updatedAt });
    return { ...data, updatedAt, stale: false };
  } catch (error) {
    if (same) return { ...same.data, updatedAt: same.updatedAt, stale: true };
    throw error;
  }
};
