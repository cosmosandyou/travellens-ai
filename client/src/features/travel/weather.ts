import type { Weather, WeatherDay } from "./types";

async function fetchJSON(url: string): Promise<any> {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok)
    throw new Error(
      `Weather provider returned HTTP ${response.status}. Please try again later.`
    );
  return response.json();
}
export async function fetchWeather(city = "Dublin"): Promise<Weather> {
  const geo = await fetchJSON(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=5&language=en&format=json`
  );
  const place = geo.results?.find(
    (r: any) => r.country_code === "IE" && r.name === city
  );
  if (
    !place ||
    !Number.isFinite(place.latitude) ||
    !Number.isFinite(place.longitude)
  )
    throw new Error(
      "City forecast location is unavailable. Your planner still works without weather."
    );
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
    forecast_days: "16",
    timezone: "Europe/Dublin",
  });
  const forecast = await fetchJSON(
    `https://api.open-meteo.com/v1/forecast?${params}`
  );
  if (!forecast.daily?.time?.length)
    throw new Error(
      "The weather provider returned no forecast. Weather scoring has been excluded."
    );
  const days: WeatherDay[] = forecast.daily.time.flatMap(
    (date: string, i: number) => {
      const values = [
        forecast.daily.temperature_2m_min[i],
        forecast.daily.temperature_2m_max[i],
        forecast.daily.precipitation_probability_max[i],
        forecast.daily.precipitation_sum[i],
        forecast.daily.weather_code[i],
      ];
      if (!values.every(v => typeof v === "number" && Number.isFinite(v)))
        return [];
      return [
        {
          date,
          min: values[0],
          max: values[1],
          rainProbability: values[2],
          precipitation: values[3],
          code: values[4],
        },
      ];
    }
  );
  if (!days.length)
    throw new Error(
      "Forecast values are unavailable; no weather values have been invented."
    );
  return { days, checkedAt: new Date().toISOString(), source: "Open-Meteo" };
}
export function weatherLabel(code: number): string {
  if (code === 0) return "Clear skies";
  if (code <= 3) return "Partly cloudy";
  if (code <= 48) return "Foggy";
  if (code <= 67) return "Rain expected";
  if (code <= 77) return "Snow expected";
  if (code <= 82) return "Rain showers";
  if (code <= 86) return "Snow showers";
  return "Thunderstorms";
}
