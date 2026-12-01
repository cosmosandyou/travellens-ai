import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import {
  parseDataset,
  parsePreferences,
  parseTrips,
  readStorage,
  starterDestinations,
  tripSchema,
  writeStorage,
} from "./data";
import {
  addDays,
  appendDestination,
  canAddDestination,
  demoPreferences,
  generateTrip,
  isClosed,
  transportCost,
  weatherFor,
} from "./engine";
import { fetchWeather } from "./weather";
import type {
  Destination,
  Preferences,
  ScenarioResult,
  Trip,
  Weather,
} from "./types";

interface CheckResult {
  checkedAt: string;
  messages: string[];
  affectedIds: string[];
  tripId: string | null;
  city: string;
}
interface TravelState {
  preferences: Preferences;
  setPreferences: (p: Preferences) => void;
  destinations: Destination[];
  importDestinations: (d: Destination[]) => void;
  resetDataset: () => void;
  savedIds: string[];
  toggleDestination: (id: string) => void;
  savedTrips: Trip[];
  trip: Trip | null;
  setTrip: (trip: Trip | null) => void;
  generate: () => Trip;
  addDestination: (d: Destination, day?: number) => boolean;
  removeActivity: (day: number, id: string) => void;
  replaceActivity: (day: number, id: string, destinationId: string) => void;
  saveTrip: (replace?: boolean) => boolean;
  deleteTrip: (id: string) => void;
  openTrip: (trip: Trip) => void;
  applySimulation: (result: ScenarioResult, replaceSaved: boolean) => void;
  weather: Weather | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshWeather: () => Promise<Weather | null>;
  check: CheckResult | null;
  checking: boolean;
  checkConditions: () => Promise<void>;
  storageAvailable: boolean;
}
const TravelContext = createContext<TravelState | null>(null);
export function TravelProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() =>
    readStorage("preferences", demoPreferences(), parsePreferences)
  );
  const [destinations, setDestinations] = useState<Destination[]>(() =>
    readStorage("dataset-v2", starterDestinations, parseDataset)
  );
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage("saved-destinations", [], v =>
      Array.isArray(v) && v.every(s => typeof s === "string") ? v : []
    )
  );
  const [savedTrips, setSavedTrips] = useState<Trip[]>(() =>
    readStorage("trips", [], parseTrips)
  );
  const [trip, setTrip] = useState<Trip | null>(() =>
    readStorage("draft", null, v =>
      v === null ? null : (tripSchema.parse(v) as Trip)
    )
  );
  const [weather, setWeather] = useState<Weather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [check, setCheck] = useState<CheckResult | null>(() =>
    readStorage("last-check", null, v => {
      const c = v as CheckResult;
      return c &&
        typeof c.checkedAt === "string" &&
        Array.isArray(c.messages) &&
        c.messages.every(m => typeof m === "string") &&
        Array.isArray(c.affectedIds) &&
        typeof c.city === "string"
        ? c
        : null;
    })
  );
  const [checking, setChecking] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const weatherRequest = useRef(false);
  useEffect(() => {
    const okay = [
      writeStorage("preferences", preferences),
      writeStorage("dataset-v2", destinations),
      writeStorage("saved-destinations", savedIds),
      writeStorage("trips", savedTrips),
      writeStorage("draft", trip),
      writeStorage("last-check", check),
    ].every(Boolean);
    setStorageAvailable(okay);
  }, [preferences, destinations, savedIds, savedTrips, trip, check]);
  async function refreshWeather(): Promise<Weather | null> {
    if (weatherRequest.current) return null;
    weatherRequest.current = true;
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const result = await fetchWeather(preferences.city);
      setWeather(result);
      return result;
    } catch (error) {
      setWeather(null);
      setWeatherError(
        error instanceof Error ? error.message : "Weather is unavailable."
      );
      return null;
    } finally {
      setWeatherLoading(false);
      weatherRequest.current = false;
    }
  }
  useEffect(() => {
    void refreshWeather();
  }, [preferences.city]);
  function generate(): Trip {
    const result = generateTrip(destinations, preferences, weather);
    setTrip(result);
    toast.success("Your itinerary is ready", {
      description: "Suggested times and costs are clearly labelled.",
    });
    return result;
  }
  function addDestination(d: Destination, day = 0): boolean {
    let current = trip;
    if (!current || current.preferences.city !== d.city) {
      current = generateTrip([], { ...preferences, city: d.city }, weather);
      current.warnings = [
        "Suggested journey times are planning estimates, not measured routes. Confirm opening and ticket availability.",
      ];
    }
    const reason = canAddDestination(current, d, day, destinations);
    if (reason) {
      toast.error(reason);
      return false;
    }
    setTrip(appendDestination(current, d, day, destinations));
    toast.success(`${d.name} added`, {
      description: `Added to day ${day + 1}. Review costs and times in the planner.`,
    });
    return true;
  }
  function removeActivity(dayIndex: number, id: string) {
    if (!trip) return;
    const updated = {
      ...trip,
      days: trip.days.map((d, i) =>
        i === dayIndex
          ? { ...d, activities: d.activities.filter(a => a.id !== id) }
          : d
      ),
    };
    updated.transportEstimate =
      updated.days.filter(d => d.activities.some(a => a.type === "visit"))
        .length * transportCost(updated.preferences);
    setTrip(updated);
    toast.success("Activity removed from the draft");
  }
  function replaceActivity(
    day: number,
    activityId: string,
    destinationId: string
  ) {
    if (!trip) return;
    const d = destinations.find(d => d.id === destinationId);
    if (!d) return;
    const base = {
      ...trip,
      days: trip.days.map((d, i) =>
        i === day
          ? { ...d, activities: d.activities.filter(a => a.id !== activityId) }
          : d
      ),
    };
    base.transportEstimate =
      base.days.filter(d => d.activities.some(a => a.type === "visit")).length *
      transportCost(base.preferences);
    const reason = canAddDestination(base, d, day, destinations);
    if (reason) {
      toast.error(reason);
      return;
    }
    setTrip(appendDestination(base, d, day, destinations));
    toast.success("Destination replaced in the draft");
  }
  function saveTrip(replace = false): boolean {
    if (
      !trip ||
      !trip.days.some(d => d.activities.some(a => a.type === "visit"))
    ) {
      toast.error("Add at least one destination before saving.");
      return false;
    }
    if (!storageAvailable) {
      toast.error("Browser storage is unavailable. Export your plan instead.");
      return false;
    }
    const exists = savedTrips.some(t => t.id === trip.id);
    if (exists && !replace) return false;
    const next = exists
      ? savedTrips.map(t => (t.id === trip.id ? structuredClone(trip) : t))
      : [...savedTrips, structuredClone(trip)];
    if (!writeStorage("trips", next)) {
      setStorageAvailable(false);
      toast.error("Could not save to this browser. Export your trip instead.");
      return false;
    }
    setSavedTrips(next);
    toast.success(exists ? "Saved trip updated" : "Trip saved on this device");
    return true;
  }
  function applySimulation(result: ScenarioResult, replaceSaved: boolean) {
    const next = { ...result.trip, id: trip?.id ?? result.trip.id };
    if (replaceSaved && savedTrips.some(t => t.id === next.id)) {
      const saved = savedTrips.map(t =>
        t.id === next.id ? structuredClone(next) : t
      );
      if (!writeStorage("trips", saved)) {
        toast.error(
          "Storage unavailable. Original saved trip was not replaced."
        );
        return;
      }
      setSavedTrips(saved);
    }
    setTrip(next);
    setPreferences(result.preferences);
    toast.success(
      replaceSaved
        ? "Adapted itinerary approved and saved"
        : "Adapted itinerary applied to your draft"
    );
  }
  async function checkConditions() {
    setChecking(true);
    try {
      const result = await refreshWeather();
      if (!result) {
        toast.error(
          "Weather check could not complete. Last successful check is unchanged."
        );
        return;
      }
      const active = trip;
      const messages: string[] = [];
      const affectedIds = new Set<string>();
      const dates = active
        ? active.days.map(d => d.date)
        : Array.from({ length: preferences.days }, (_, i) =>
            addDays(preferences.date, i)
          );
      for (const date of dates) {
        const forecast = weatherFor(result, date);
        if (!forecast) {
          messages.push(
            `${date}: no forecast yet. Open-Meteo normally covers up to 16 days; no conditions are assumed.`
          );
          continue;
        }
        if (forecast.rainProbability >= 70 || forecast.precipitation >= 5) {
          const stops =
            active?.days
              .find(d => d.date === date)
              ?.activities.filter(a => a.type === "visit") ?? [];
          for (const stop of stops) {
            const d = destinations.find(d => d.id === stop.destinationId);
            if (d && d.environment !== "indoor") {
              affectedIds.add(d.id);
              messages.push(
                `${date}: ${d.name} may be affected by rain (${forecast.rainProbability}% chance, ${forecast.precipitation} mm forecast). Consider an indoor alternative.`
              );
            }
          }
          if (!stops.length)
            messages.push(
              `${date}: wet forecast (${forecast.rainProbability}% chance of rain). Prefer indoor options when planning.`
            );
        }
      }
      if (!messages.length)
        messages.push(
          "No wet-weather thresholds detected for the trip dates. Forecasts are not guarantees; check again before departure."
        );
      for (const day of active?.days ?? [])
        for (const stop of day.activities) {
          const d = destinations.find(d => d.id === stop.destinationId);
          if (d && isClosed(d, day.date)) {
            affectedIds.add(d.id);
            messages.push(
              `${d.name} is closed according to the existing dataset for ${day.date}. This check does not scrape attraction websites.`
            );
          }
        }
      const next = {
        checkedAt: result.checkedAt,
        messages,
        affectedIds: [...affectedIds],
        tripId: active?.id ?? null,
        city: preferences.city,
      };
      setCheck(next);
      toast.success("Trip conditions checked");
    } finally {
      setChecking(false);
    }
  }
  return (
    <TravelContext.Provider
      value={{
        preferences,
        setPreferences,
        destinations,
        importDestinations: d => {
          setDestinations(d);
          toast.success(`${d.length} destinations imported`, {
            description: "Existing saved trips have not been modified.",
          });
        },
        resetDataset: () => {
          setDestinations(starterDestinations);
          toast.success("Supplied 15-destination Dublin dataset restored");
        },
        savedIds,
        toggleDestination: id =>
          setSavedIds(ids =>
            ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]
          ),
        savedTrips,
        trip,
        setTrip,
        generate,
        addDestination,
        removeActivity,
        replaceActivity,
        saveTrip,
        deleteTrip: id => {
          setSavedTrips(savedTrips.filter(t => t.id !== id));
          toast.success("Saved trip deleted");
        },
        openTrip: t => {
          setTrip(structuredClone(t));
          setPreferences({ ...t.preferences });
          toast.success("Saved trip opened as an editable draft");
        },
        applySimulation,
        weather,
        weatherLoading,
        weatherError,
        refreshWeather,
        check,
        checking,
        checkConditions,
        storageAvailable,
      }}
    >
      {children}
    </TravelContext.Provider>
  );
}
export function useTravel(): TravelState {
  const context = useContext(TravelContext);
  if (!context) throw new Error("TravelProvider is required.");
  return context;
}
