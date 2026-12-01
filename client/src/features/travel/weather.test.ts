import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWeather } from "./weather";
const geo = {
  results: [
    { name: "Dublin", country_code: "IE", latitude: 53.35, longitude: -6.26 },
  ],
};
const forecast = {
  daily: {
    time: ["2026-12-02"],
    temperature_2m_min: [5],
    temperature_2m_max: [11],
    precipitation_probability_max: [80],
    precipitation_sum: [7],
    weather_code: [61],
  },
};
function response(body: unknown, status = 200) {
  return { ok: status === 200, status, json: async () => body };
}
afterEach(() => vi.unstubAllGlobals());
describe("Open-Meteo retrieval", () => {
  it("uses city geocoding and returns actual provider values and timestamp", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(response(geo))
      .mockResolvedValueOnce(response(forecast));
    vi.stubGlobal("fetch", fetch);
    const weather = await fetchWeather();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(weather.days[0].rainProbability).toBe(80);
    expect(weather.source).toBe("Open-Meteo");
    expect(Number.isNaN(Date.parse(weather.checkedAt))).toBe(false);
    expect(fetch.mock.calls[1][0]).toContain("latitude=53.35");
  });
  it("does not turn null forecast values into zero", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(response(geo))
        .mockResolvedValueOnce(
          response({ daily: { ...forecast.daily, precipitation_sum: [null] } })
        )
    );
    await expect(fetchWeather()).rejects.toThrow("unavailable");
  });
  it("reports provider errors without a fabricated forecast", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response({}, 503)));
    await expect(fetchWeather()).rejects.toThrow("HTTP 503");
  });
  it("rejects an unavailable city location", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(response({ results: [] }))
    );
    await expect(fetchWeather()).rejects.toThrow("location is unavailable");
  });
});
