import type {
  Activity,
  Conditions,
  Destination,
  Factor,
  Preferences,
  Scenario,
  ScenarioResult,
  Suitability,
  Trip,
  Weather,
  WeatherDay,
} from "./types";

export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function addDays(date: string, count: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + count);
  return localDate(d);
}
export const demoPreferences = (): Preferences => ({
  city: "Dublin",
  date: localDate(),
  days: 1,
  budget: 30,
  interests: ["nature", "beaches", "photography", "hidden"],
  transport: "walking-public",
  pace: "balanced",
});
export function money(value: number | null): string {
  return value === null
    ? "Unavailable"
    : new Intl.NumberFormat("en-IE", {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 2,
      }).format(value);
}
export function formatTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}
export function formatDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-IE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
export function transportCost(p: Preferences): number {
  return { walking: 0, "walking-public": 6, cycling: 12, taxi: 30 }[
    p.transport
  ];
}
export function weatherFor(
  weather: Weather | null,
  date: string
): WeatherDay | null {
  return weather?.days.find(d => d.date === date) ?? null;
}
function goodFriday(year: number): string {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100;
  const d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return localDate(new Date(year, month - 1, day - 2, 12));
}
export function isClosed(
  d: Destination,
  date: string,
  conditions: Conditions = {}
): boolean {
  if (d.status === "closed" || conditions.closedId === d.id) return true;
  if (d.hours?.closedDates.includes(date.slice(5))) return true;
  if (d.id === "DUB-002" && date === goodFriday(Number(date.slice(0, 4))))
    return true;
  if (
    d.hours &&
    d.hours.weekly[String(new Date(`${date}T12:00:00`).getDay())] === null
  )
    return true;
  return false;
}
export function openingWindow(
  d: Destination,
  date: string
): [number, number] | null {
  if (!d.hours) return null;
  const window = d.hours.weekly[String(new Date(`${date}T12:00:00`).getDay())];
  if (!window) return null;
  if (d.id === "DUB-002" && date.endsWith("-01-01")) return [660, 1010];
  return [...window];
}
export function scoreDestination(
  d: Destination,
  p: Preferences,
  weather: Weather | null,
  conditions: Conditions = {}
): Suitability {
  const matched = p.interests.filter(i => d.interests.includes(i));
  const dayAllowance = p.budget / p.days;
  const availableAdmission = Math.max(0, dayAllowance - 12 - transportCost(p));
  const forecast = weatherFor(weather, p.date);
  const hasWeather = conditions.heavyRain || !!forecast;
  const wet =
    conditions.heavyRain ||
    (forecast &&
      (forecast.rainProbability >= 70 || forecast.precipitation >= 5));
  const outdoorWeather = conditions.heavyRain
    ? 10
    : forecast
      ? Math.max(
          10,
          100 -
            forecast.rainProbability * 0.7 -
            Math.min(20, forecast.precipitation)
        )
      : null;
  const factors: Factor[] = [
    {
      key: "interest",
      label: "Interest match",
      baseWeight: 30,
      effectiveWeight: 0,
      value: p.interests.length
        ? Math.round((matched.length / p.interests.length) * 100)
        : null,
      reason: p.interests.length
        ? `${matched.length} of ${p.interests.length} selected interests match the destination tags. Tags are editorial recommendation logic.`
        : "No interests selected; factor excluded.",
      status: p.interests.length ? "logic" : "unavailable",
    },
    {
      key: "budget",
      label: "Budget suitability",
      baseWeight: 25,
      effectiveWeight: 0,
      value:
        d.admission === null
          ? null
          : d.admission === 0
            ? 100
            : d.admission <= availableAdmission
              ? Math.round(
                  100 - (25 * d.admission) / Math.max(1, availableAdmission)
                )
              : Math.max(
                  0,
                  Math.round((40 * availableAdmission) / d.admission)
                ),
      reason:
        d.admission === null
          ? "Admission unavailable; factor excluded, not treated as free."
          : d.admission === 0
            ? "Free general admission; food and transport remain estimates."
            : `${money(d.admission)} ${d.priceType === "from" ? "advertised minimum" : "admission"} against ${money(availableAdmission)} daily admission allowance after estimated food and transport.`,
      status: d.admission === null ? "unavailable" : "logic",
    },
    {
      key: "weather",
      label: "Weather suitability",
      baseWeight: 20,
      effectiveWeight: 0,
      value: !hasWeather
        ? null
        : d.environment === "indoor"
          ? 100
          : d.environment === "mixed"
            ? Math.round(((outdoorWeather ?? 50) + 100) / 2)
            : Math.round(outdoorWeather ?? 50),
      reason: !hasWeather
        ? "No forecast for this date; factor excluded."
        : conditions.heavyRain
          ? `Simulated heavy rain: ${d.environment === "indoor" ? "indoor shelter preferred" : "outdoor exposure penalised"}.`
          : `${forecast!.rainProbability}% rain probability; ${forecast!.precipitation} mm forecast. ${d.environment === "indoor" ? "Indoor activity provides shelter." : wet ? "Wet conditions reduce outdoor suitability." : "Outdoor suitability adjusted to forecast."}`,
      status: !hasWeather
        ? "unavailable"
        : conditions.heavyRain
          ? "simulated"
          : "live",
    },
    {
      key: "reviews",
      label: "Review sentiment",
      baseWeight: 15,
      effectiveWeight: 0,
      value: d.reviewSentiment,
      reason:
        d.reviewSentiment === null
          ? "No verified review-sentiment evidence. Excluded, never invented."
          : "Imported pre-researched sentiment on a 0–100 scale; see dataset sources.",
      status: d.reviewSentiment === null ? "unavailable" : "verified",
    },
    {
      key: "accessibility",
      label: "Accessibility & convenience",
      baseWeight: 10,
      effectiveWeight: 0,
      value: d.accessible === null ? null : d.accessible ? 100 : 30,
      reason:
        d.accessible === null
          ? "Accessibility evidence unavailable; factor excluded."
          : d.accessible
            ? "Official information describes wheelchair access or lifts. This is not a complete accessibility audit; convenience is not independently measured."
            : "Imported accessibility limitation; check official facilities against your needs.",
      status: d.accessible === null ? "unavailable" : "logic",
    },
  ];
  const availableWeight = factors.reduce(
    (sum, f) => sum + (f.value === null ? 0 : f.baseWeight),
    0
  );
  factors.forEach(f => {
    f.effectiveWeight =
      f.value === null ? 0 : (f.baseWeight / availableWeight) * 100;
  });
  const score = availableWeight
    ? Math.round(
        factors.reduce(
          (sum, f) => sum + ((f.value ?? 0) * f.effectiveWeight) / 100,
          0
        )
      )
    : null;
  const classification =
    score === null
      ? "Insufficient evidence"
      : score >= 85
        ? "Excellent personal match"
        : score >= 70
          ? "Recommended"
          : score >= 50
            ? "Consider alternatives"
            : "Poor personal match";
  let category = "Worth Visiting";
  if (isClosed(d, p.date, conditions)) category = "Temporarily Closed";
  else if (score === null || d.status === "unknown")
    category = "Insufficient Evidence";
  else if (
    d.variableCosts ||
    (d.admission !== null && d.admission > availableAdmission)
  )
    category = "Budget Caution";
  else if (d.bookingRequired) category = "Booking Caution";
  else if (d.crowdingCaution) category = "Crowding Caution";
  else if (score < 50) category = "Poor Personal Match";
  else if (d.hiddenCandidate && matched.includes("hidden"))
    category = "Hidden Gem Candidate";
  else if (score >= 85) category = "Highly Recommended";
  return {
    score,
    classification,
    category,
    factors,
    unavailable: factors.filter(f => f.value === null).map(f => f.label),
  };
}
export function tripTotals(trip: Trip): {
  admission: number;
  food: number;
  transport: number;
  total: number;
  complete: boolean;
  minimum: boolean;
} {
  const activities = trip.days.flatMap(d => d.activities);
  const admission = activities
    .filter(a => a.type === "visit")
    .reduce((s, a) => s + (a.cost ?? 0), 0);
  const food = activities
    .filter(a => a.type !== "visit")
    .reduce((s, a) => s + (a.cost ?? 0), 0);
  return {
    admission,
    food,
    transport: trip.transportEstimate,
    total: admission + food + trip.transportEstimate,
    complete: activities.every(a => a.cost !== null && !a.variableExpense),
    minimum: activities.some(a => a.costType === "minimum"),
  };
}
function distance(a: Destination, b: Destination): number | null {
  if (!a.coordinates || !b.coordinates) return null;
  const rad = Math.PI / 180;
  const lat = (b.coordinates.lat - a.coordinates.lat) * rad,
    lng = (b.coordinates.lng - a.coordinates.lng) * rad;
  const h =
    Math.sin(lat / 2) ** 2 +
    Math.cos(a.coordinates.lat * rad) *
      Math.cos(b.coordinates.lat * rad) *
      Math.sin(lng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
function transferMinutes(
  p: Preferences,
  previous?: Destination,
  next?: Destination
): number {
  const km = previous && next ? distance(previous, next) : null;
  if (km !== null)
    return Math.max(
      10,
      Math.ceil(
        (km /
          (p.transport === "walking"
            ? 4
            : p.transport === "cycling"
              ? 12
              : 15)) *
          60 +
          (p.transport === "walking-public" ? 15 : 5)
      )
    );
  const suburban = [
    "Howth",
    "Malahide",
    "Portmarnock",
    "Skerries",
    "North County Dublin",
  ];
  const regional =
    !!previous &&
    !!next &&
    previous.area !== next.area &&
    (suburban.includes(previous.area) || suburban.includes(next.area));
  return p.transport === "walking"
    ? regional
      ? 150
      : 60
    : p.transport === "cycling"
      ? regional
        ? 75
        : 30
      : regional
        ? 75
        : 40;
}
export function makeActivity(
  d: Destination,
  start: number,
  day: number
): Activity {
  return {
    id: `${d.id}-${day}-${start}`,
    type: "visit",
    destinationId: d.id,
    title: d.name,
    start,
    duration: d.durationMinutes ?? 90,
    cost: d.admission,
    costType:
      d.admission === null
        ? "unavailable"
        : d.priceType === "from"
          ? "minimum"
          : d.provenance === "verified"
            ? "verified"
            : "pre-researched",
    variableExpense: d.variableCosts,
    note: [
      d.durationMinutes === null
        ? "90-minute planning estimate; actual visit duration unavailable."
        : d.durationStatus === "estimated"
          ? "Visit duration is estimated."
          : "Official suggested visit duration.",
      d.bookingRequired
        ? "Timed entry: book and confirm your actual slot."
        : "",
      !d.hours ? "Opening hours unavailable: confirm before visiting." : "",
      d.status === "unknown"
        ? "Operating status unverified: confirm directly."
        : "",
      d.variableCosts
        ? "Optional venue expenses are variable and not included. Budget total is incomplete."
        : "",
    ]
      .filter(Boolean)
      .join(" "),
  };
}
export function generateTrip(
  destinations: Destination[],
  p: Preferences,
  weather: Weather | null,
  conditions: Conditions = {},
  preferredIds: string[] = []
): Trip {
  const warnings = new Set<string>();
  const used = new Set<string>();
  const timeHours =
    conditions.hoursLimit ??
    (p.pace === "relaxed" ? 5 : p.pace === "packed" ? 9 : 7);
  const dailyBudget = p.budget / p.days;
  const transferBase = transportCost(p);
  const days = Array.from({ length: p.days }, (_, index) => {
    const date = addDays(p.date, index);
    const dp = { ...p, date };
    let candidates = destinations.filter(
      d =>
        d.city === p.city && !used.has(d.id) && !isClosed(d, date, conditions)
    );
    const forecast = weatherFor(weather, date);
    const rain =
      conditions.heavyRain ||
      (forecast &&
        (forecast.rainProbability >= 70 || forecast.precipitation >= 5));
    if (rain) candidates = candidates.filter(d => d.environment === "indoor");
    candidates = candidates.filter(
      d =>
        d.admission !== null && d.admission + 12 + transferBase <= dailyBudget
    );
    const matching = candidates.filter(
      d =>
        !p.interests.length ||
        d.interests.some(i => p.interests.includes(i)) ||
        preferredIds.includes(d.id)
    );
    if (matching.length) candidates = matching;
    else if (candidates.length)
      warnings.add(
        "No available destination fully matches your interests and constraints; the best feasible fallback is shown."
      );
    candidates.sort(
      (a, b) =>
        Number(preferredIds.includes(b.id)) -
          Number(preferredIds.includes(a.id)) ||
        (scoreDestination(b, dp, weather, conditions).score ?? -1) -
          (scoreDestination(a, dp, weather, conditions).score ?? -1)
    );
    const limit = p.pace === "relaxed" ? 2 : p.pace === "packed" ? 5 : 3;
    let clock = 600,
      spent = 12 + transferBase;
    const end = Math.min(1200, 600 + timeHours * 60);
    const activities: Activity[] = [];
    let previous: Destination | undefined;
    let visits = 0;
    while (candidates.length && visits < limit) {
      if (previous?.coordinates)
        candidates.sort((a, b) => {
          const da = distance(previous!, a),
            db = distance(previous!, b);
          return da !== null && db !== null ? da - db : 0;
        });
      const d = candidates.shift()!;
      const travel = previous ? transferMinutes(p, previous, d) : 0;
      const window = openingWindow(d, date);
      const duration = d.durationMinutes ?? 90;
      let start = Math.max(clock + travel, window?.[0] ?? clock + travel);
      const needsMeal =
        visits > 0 && start >= 750 && !activities.some(a => a.type === "meal");
      if (needsMeal) start = Math.max(clock + 45 + travel, window?.[0] ?? 0);
      if (
        start + duration > end ||
        (window && start + duration > window[1]) ||
        spent + (d.admission ?? 0) > dailyBudget
      )
        continue;
      if (needsMeal)
        activities.push({
          id: `meal-${index}`,
          type: "meal",
          destinationId: null,
          title: "Lunch & a little breathing room",
          start: clock,
          duration: 45,
          cost: 12,
          costType: "estimated",
          note: "Food allowance only, not a restaurant quote or booking. Choose a café outside the gardens; picnics there are not allowed.",
        });
      activities.push(makeActivity(d, start, index));
      used.add(d.id);
      visits++;
      spent += d.admission ?? 0;
      clock = start + duration;
      previous = d;
      if (!d.hours)
        warnings.add(
          `${d.name}: opening hours are unavailable; times are provisional.`
        );
    }
    if (visits) {
      if (!activities.some(a => a.type === "meal") && clock + 45 <= end) {
        activities.push({
          id: `meal-${index}`,
          type: "meal",
          destinationId: null,
          title: "Lunch & a little breathing room",
          start: Math.max(clock, Math.min(750, end - 45)),
          duration: 45,
          cost: 12,
          costType: "estimated",
          note: "Estimated food allowance, not a verified restaurant price. Eat outside the Botanic Gardens.",
        });
      }
      const finalEnd = Math.max(...activities.map(a => a.start + a.duration));
      if (finalEnd + 30 <= end)
        activities.push({
          id: `rest-${index}`,
          type: "rest",
          destinationId: null,
          title: "Unhurried time, just for you",
          start: finalEnd + 10,
          duration: 20,
          cost: 0,
          costType: "estimated",
          note: "A flexible rest break. No extra paid attraction is assumed.",
        });
    } else
      warnings.add(
        `Day ${index + 1}: no further unique destinations fit the budget, opening hours, weather and time. Import a larger dataset or adjust preferences; no filler stops were invented.`
      );
    return { date, activities: activities.sort((a, b) => a.start - b.start) };
  });
  if (
    destinations.some(
      d =>
        d.city === p.city &&
        !isClosed(d, p.date, conditions) &&
        d.admission === null
    )
  )
    warnings.add(
      "Destinations with unknown admission are omitted from automatic planning, not treated as free. You may add them manually; the total will be labelled incomplete."
    );
  if (!destinations.some(d => d.coordinates))
    warnings.add(
      "Verified attraction coordinates are unavailable. Transfers use conservative planning allowances, not measured routes; confirm journey times. The map is omitted."
    );
  if (!weatherFor(weather, p.date) && !conditions.heavyRain)
    warnings.add(
      "No forecast available for the trip start date; weather factor excluded."
    );
  if (
    days.some(d =>
      d.activities.some(
        a =>
          a.type === "visit" &&
          destinations.find(x => x.id === a.destinationId)?.bookingRequired
      )
    )
  )
    warnings.add(
      "Timed-entry activities are suggestions, not reserved tickets. Confirm the actual slot before travelling."
    );
  return {
    id: crypto.randomUUID(),
    name: `${p.city}, your way`,
    createdAt: new Date().toISOString(),
    preferences: { ...p },
    days,
    transportEstimate:
      days.filter(d => d.activities.some(a => a.type === "visit")).length *
      transferBase,
    conditions: { ...conditions },
    warnings: [...warnings],
    simulated: Object.keys(conditions).length > 0,
  };
}
export function simulateTrip(
  original: Trip,
  scenario: Scenario,
  destinations: Destination[],
  weather: Weather | null,
  closedId?: string
): ScenarioResult {
  const preferences = {
    ...original.preferences,
    interests: [...original.preferences.interests],
  };
  const conditions: Conditions = { ...original.conditions };
  const changes: string[] = [];
  const originalActivities = original.days
    .flatMap(d => d.activities)
    .filter(a => a.type === "visit");
  let affected: string[] = [];
  if (scenario === "rain") {
    conditions.heavyRain = true;
    affected = originalActivities
      .filter(
        a =>
          destinations.find(d => d.id === a.destinationId)?.environment !==
          "indoor"
      )
      .map(a => a.title);
    changes.push(
      "Heavy rain is simulated, not a live forecast. Outdoor visits are removed; available indoor alternatives are ranked using the same explainable weights."
    );
  } else if (scenario === "budget") {
    preferences.budget = Math.round(preferences.budget * 0.6);
    affected = originalActivities.map(a => a.title);
    changes.push(
      `Total budget reduced by 40% to ${money(preferences.budget)}. Admission allowance is recalculated after unchanged estimated food and transport costs.`
    );
  } else if (scenario === "closure") {
    conditions.closedId =
      closedId ?? originalActivities[0]?.destinationId ?? destinations[0]?.id;
    affected = originalActivities
      .filter(a => a.destinationId === conditions.closedId)
      .map(a => a.title);
    changes.push(
      `${destinations.find(d => d.id === conditions.closedId)?.name ?? "The selected attraction"} is treated as closed in this simulation only. It cannot enter the adapted itinerary.`
    );
  } else {
    conditions.hoursLimit = 3;
    affected = originalActivities
      .filter(a => a.start + a.duration > 780)
      .map(a => a.title);
    changes.push(
      "Available time is reduced to 10:00–13:00. Visits that cannot finish within the window are omitted; opening hours still apply."
    );
  }
  const trip = generateTrip(destinations, preferences, weather, conditions);
  trip.simulated = true;
  const newIds = new Set(
    trip.days.flatMap(d => d.activities).map(a => a.destinationId)
  );
  const removed = originalActivities.filter(a => !newIds.has(a.destinationId));
  const originalIds = new Set(originalActivities.map(a => a.destinationId));
  const added = trip.days
    .flatMap(d => d.activities)
    .filter(a => a.type === "visit" && !originalIds.has(a.destinationId));
  removed.forEach(a =>
    changes.push(
      `${a.title} removed because it no longer fits the scenario or available capacity.`
    )
  );
  added.forEach(a =>
    changes.push(
      `${a.title} added as a feasible alternative. ${destinations.find(d => d.id === a.destinationId)?.environment === "indoor" ? "Indoor shelter avoids weather exposure." : ""}`
    )
  );
  if (!removed.length && !added.length)
    changes.push(
      "The selected stops already fit these conditions; the itinerary may be unchanged."
    );
  const delta = comparableCostDelta(original, trip);
  changes.push(
    delta === null
      ? "Cost difference unavailable: one or both plans contain unknown expenses or minimum-only admission prices. Known subtotals are not comparable final trip costs."
      : `Estimated cost difference: ${money(delta)}. Food and transport are estimates, not quotes.`
  );
  return { trip, preferences, conditions, changes, affected };
}

export function comparableCostDelta(
  original: Trip,
  updated: Trip
): number | null {
  const before = tripTotals(original),
    after = tripTotals(updated);
  return before.complete && after.complete && !before.minimum && !after.minimum
    ? after.total - before.total
    : null;
}
export function tripCostLabel(trip: Trip): string {
  const total = tripTotals(trip);
  return `${!total.complete ? "Known subtotal " : total.minimum ? "From " : ""}${money(total.total)}`;
}
export function canAddDestination(
  trip: Trip,
  destination: Destination,
  dayIndex: number,
  allDestinations: Destination[]
): string | null {
  const day = trip.days[dayIndex];
  if (!day) return "Select a valid day.";
  if (isClosed(destination, day.date, trip.conditions))
    return "This destination is closed on the selected date or in the approved simulation.";
  if (trip.conditions?.heavyRain && destination.environment !== "indoor")
    return "The approved heavy-rain simulation only allows indoor destinations.";
  if (
    trip.days.some(day =>
      day.activities.some(a => a.destinationId === destination.id)
    )
  )
    return "This destination is already in the itinerary.";
  const lastEnd = Math.max(
    600,
    ...day.activities.map(a => a.start + a.duration)
  );
  const lastVisit = [...day.activities].reverse().find(a => a.type === "visit");
  const previous = allDestinations.find(d => d.id === lastVisit?.destinationId);
  const window = openingWindow(destination, day.date);
  const start = Math.max(
    lastEnd +
      (lastVisit
        ? transferMinutes(trip.preferences, previous, destination)
        : 0),
    window?.[0] ?? 0
  );
  const end = Math.min(
    1200,
    600 +
      (trip.conditions?.hoursLimit ??
        (trip.preferences.pace === "relaxed"
          ? 5
          : trip.preferences.pace === "packed"
            ? 9
            : 7)) *
        60
  );
  if (
    start + (destination.durationMinutes ?? 90) > end ||
    (window && start + (destination.durationMinutes ?? 90) > window[1])
  )
    return "There is not enough time before closing. Remove a stop or change your dates or pace.";
  return null;
}
export function appendDestination(
  trip: Trip,
  destination: Destination,
  dayIndex: number,
  allDestinations: Destination[]
): Trip {
  const day = trip.days[dayIndex];
  const lastEnd = Math.max(
    600,
    ...day.activities.map(a => a.start + a.duration)
  );
  const lastVisit = [...day.activities].reverse().find(a => a.type === "visit");
  const previous = allDestinations.find(d => d.id === lastVisit?.destinationId);
  const start = Math.max(
    lastEnd +
      (lastVisit
        ? transferMinutes(trip.preferences, previous, destination)
        : 0),
    openingWindow(destination, day.date)?.[0] ?? 0
  );
  const updated = {
    ...trip,
    days: trip.days.map((day, i) =>
      i === dayIndex
        ? {
            ...day,
            activities: [
              ...day.activities,
              makeActivity(destination, start, dayIndex),
            ],
          }
        : day
    ),
  };
  if (!lastVisit) updated.transportEstimate += transportCost(trip.preferences);
  if (tripTotals(updated).total > trip.preferences.budget)
    updated.warnings = [
      ...new Set([
        ...updated.warnings,
        "Manual additions exceed your budget. Review the cost breakdown before saving.",
      ]),
    ];
  return updated;
}
