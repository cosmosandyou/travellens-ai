import { describe, expect, it } from "vitest";
import {
  parseDataset,
  parsePreferences,
  starterDestinations,
  tripSchema,
} from "./data";
import {
  addDays,
  appendDestination,
  canAddDestination,
  comparableCostDelta,
  demoPreferences,
  generateTrip,
  isClosed,
  openingWindow,
  scoreDestination,
  simulateTrip,
  tripTotals,
} from "./engine";
import type { Destination, Preferences, Weather } from "./types";

const data = starterDestinations;
const p: Preferences = { ...demoPreferences(), date: "2026-12-02" };
const byId = (id: string) => data.find(d => d.id === id)!;
const visits = (trip: ReturnType<typeof generateTrip>) =>
  trip.days.flatMap(d => d.activities).filter(a => a.type === "visit");
const weather: Weather = {
  source: "Open-Meteo",
  checkedAt: "2026-12-01T12:00:00Z",
  days: [
    {
      date: p.date,
      min: 6,
      max: 12,
      precipitation: 0,
      rainProbability: 10,
      code: 1,
    },
  ],
};

describe("Supplied dataset and integrity", () => {
  it("preserves all 15 supplied destination IDs and sources", () => {
    expect(data).toHaveLength(15);
    expect(data.map(d => d.id)).toEqual(
      Array.from(
        { length: 15 },
        (_, i) => `DUB-${String(i + 1).padStart(3, "0")}`
      )
    );
    expect(
      data.every(
        d =>
          d.sources.length > 0 &&
          d.sources.every(s => /^https:\/\//.test(s.url))
      )
    ).toBe(true);
    expect(data.every(d => d.datasetDate === "2026-12-01")).toBe(true);
  });
  it("provides one unique attributed photograph and alt text for every destination", () => {
    expect(data.every(d => d.image && d.imageAlt && d.imageCredit && d.imageSource && d.imageLicense)).toBe(true);
    expect(new Set(data.map(d => d.image)).size).toBe(15);
    expect(data.every(d => d.imageSource?.includes("commons.wikimedia.org/wiki/File:") && d.imageLicense?.startsWith("CC"))).toBe(true);
  });
  it("keeps all visit durations as supplied estimates", () => {
    expect(data.every(d => d.durationStatus === "estimated")).toBe(true);
    expect(byId("DUB-004").durationMinutes).toBe(90);
  });
  it("never invents review scores or coordinates", () => {
    expect(
      data.every(d => d.reviewSentiment === null && d.coordinates === null)
    ).toBe(true);
    expect(byId("DUB-013").reviewNote).toContain(
      "specific pub, not the whole Temple Bar District"
    );
  });
  it("distinguishes zero prices from missing and variable prices", () => {
    expect(byId("DUB-012").admission).toBeNull();
    expect(byId("DUB-014").admission).toBeNull();
    expect(byId("DUB-013").admission).toBe(0);
    expect(byId("DUB-013").variableCosts).toBe(true);
  });
  it("handles missing optional values without inventing zeroes", () => {
    const parsed = parseDataset([
      { id: "test", name: "Example", city: "Dublin", environment: "indoor" },
    ])[0];
    expect(parsed.admission).toBeNull();
    expect(parsed.durationMinutes).toBeNull();
    expect(parsed.verifiedAt).toBeNull();
    expect(parsed.status).toBe("unknown");
    expect(parsed.provenance).toBe("pre-researched");
  });
  it("rejects duplicates, unsafe URLs and invalid prices", () => {
    expect(() => parseDataset([data[0], data[0]])).toThrow();
    expect(() => parseDataset([{ ...data[0], admission: -1 }])).toThrow();
    expect(() =>
      parseDataset([{ ...data[0], image: "javascript:alert(1)" }])
    ).toThrow();
    expect(() =>
      parseDataset([
        { ...data[0], sources: [{ label: "Bad", url: "javascript:alert(1)" }] },
      ])
    ).toThrow();
    expect(() =>
      parseDataset([{ ...data[0], admission: null, priceType: "free" }])
    ).toThrow();
  });
  it("validates real dates, day and budget limits", () => {
    expect(() => parsePreferences({ ...p, date: "2026-02-30" })).toThrow();
    expect(() => parsePreferences({ ...p, days: 0 })).toThrow();
    expect(() => parsePreferences({ ...p, budget: -1 })).toThrow();
  });
});

describe("Explainable suitability", () => {
  it("uses exactly 30/25/20/15/10 default weights", () => {
    expect(
      scoreDestination(data[0], p, weather).factors.map(f => f.baseWeight)
    ).toEqual([30, 25, 20, 15, 10]);
  });
  it("renormalizes only available factors", () => {
    const result = scoreDestination(byId("DUB-001"), p, null);
    expect(
      result.factors.filter(f => f.value !== null).map(f => f.key)
    ).toEqual(["interest", "budget"]);
    expect(
      result.factors.reduce((s, f) => s + f.effectiveWeight, 0)
    ).toBeCloseTo(100);
    expect(
      result.factors.find(f => f.key === "interest")!.effectiveWeight
    ).toBeCloseTo((30 / 55) * 100);
    expect(result.unavailable).toEqual([
      "Weather suitability",
      "Review sentiment",
      "Accessibility & convenience",
    ]);
  });
  it("matches the explained weighted arithmetic exactly", () => {
    const result = scoreDestination(byId("DUB-009"), p, null);
    expect(result.factors.find(f => f.key === "interest")!.value).toBe(75);
    expect(result.score).toBe(Math.round((75 * 30 + 100 * 25) / 55));
    expect(result.classification).toBe("Excellent personal match");
  });
  it("excludes unknown budget factors rather than treating them as free", () => {
    const result = scoreDestination(byId("DUB-012"), p, null);
    expect(result.factors.find(f => f.key === "budget")!.value).toBeNull();
    expect(result.category).toBe("Booking Caution");
  });
  it("recalculates live and simulated weather factors separately", () => {
    const outdoor = byId("DUB-009"),
      indoor = byId("DUB-002");
    const rainOutdoor = scoreDestination(outdoor, p, weather, {
      heavyRain: true,
    });
    const normalOutdoor = scoreDestination(outdoor, p, weather);
    expect(rainOutdoor.score!).toBeLessThan(normalOutdoor.score!);
    expect(rainOutdoor.factors.find(f => f.key === "weather")!.status).toBe(
      "simulated"
    );
    expect(
      scoreDestination(indoor, p, weather, { heavyRain: true }).factors.find(
        f => f.key === "weather"
      )!.value
    ).toBe(100);
  });
  it("labels reported closures and variable venue expenses", () => {
    expect(scoreDestination(byId("DUB-014"), p, null).category).toBe(
      "Temporarily Closed"
    );
    expect(scoreDestination(byId("DUB-013"), p, null).category).toBe(
      "Budget Caution"
    );
  });
  it("handles unavailable evidence and zero selected interests", () => {
    const empty = parseDataset([
      {
        id: "empty",
        name: "No evidence",
        city: "Dublin",
        environment: "indoor",
      },
    ])[0];
    const result = scoreDestination(empty, { ...p, interests: [] }, null);
    expect(result.score).toBeNull();
    expect(result.category).toBe("Insufficient Evidence");
    expect(result.factors.every(f => f.effectiveWeight === 0)).toBe(true);
  });
});

describe("Opening information and closures", () => {
  it("excludes both dataset-reported closures even after the reported end date until verified", () => {
    for (const date of [p.date, "2027-01-10"]) {
      expect(isClosed(byId("DUB-014"), date)).toBe(true);
      expect(isClosed(byId("DUB-015"), date)).toBe(true);
    }
  });
  it("respects verified holiday exceptions and Sunday opening", () => {
    expect(isClosed(byId("DUB-004"), "2026-12-25")).toBe(true);
    expect(isClosed(byId("DUB-002"), "2027-03-26")).toBe(true);
    expect(openingWindow(byId("DUB-002"), "2027-01-01")).toEqual([660, 1010]);
    expect(openingWindow(byId("DUB-002"), "2026-12-06")![0]).toBe(660);
  });
});

describe("Planner, budget and simulations", () => {
  it("generates the one-day €30 demo without closed or unknown-priced stops", () => {
    const trip = generateTrip(data, p, null);
    expect(visits(trip).length).toBeGreaterThan(0);
    expect(
      visits(trip).some(a =>
        ["DUB-014", "DUB-015", "DUB-012"].includes(a.destinationId!)
      )
    ).toBe(false);
    expect(tripTotals(trip).total).toBeLessThanOrEqual(p.budget);
    expect(tripTotals(trip).transport).toBe(6);
    expect(tripTotals(trip).food).toBe(12);
    expect(trip.warnings.some(w => w.includes("unknown admission"))).toBe(true);
  });
  it("makes a heavy-rain plan from indoor alternatives only without mutating original", () => {
    const original = generateTrip(data, p, null);
    const before = JSON.stringify(original);
    const result = simulateTrip(original, "rain", data, null);
    expect(JSON.stringify(original)).toBe(before);
    expect(
      visits(original).some(
        a => byId(a.destinationId!).environment !== "indoor"
      )
    ).toBe(true);
    expect(visits(result.trip).length).toBeGreaterThan(0);
    expect(
      visits(result.trip).every(
        a => byId(a.destinationId!).environment === "indoor"
      )
    ).toBe(true);
    expect(result.affected.length).toBeGreaterThan(0);
    expect(result.trip.simulated).toBe(true);
    expect(result.trip.conditions?.heavyRain).toBe(true);
    expect(
      result.changes.some(c => c.includes("Estimated cost difference"))
    ).toBe(true);
  });
  it("supports reduced budget, closure and three-hour scenarios", () => {
    const original = generateTrip(data, p, null);
    const budget = simulateTrip(original, "budget", data, null);
    expect(budget.preferences.budget).toBe(Math.round(p.budget * 0.6));
    expect(tripTotals(budget.trip).total).toBeLessThanOrEqual(
      budget.preferences.budget
    );
    const closedId = visits(original)[0].destinationId!;
    const closure = simulateTrip(original, "closure", data, null, closedId);
    expect(visits(closure.trip).some(a => a.destinationId === closedId)).toBe(
      false
    );
    const time = simulateTrip(original, "time", data, null);
    expect(
      time.trip.days
        .flatMap(d => d.activities)
        .every(a => a.start + a.duration <= 780)
    ).toBe(true);
  });
  it("never invents filler for very low budgets or exhausted datasets", () => {
    const trip = generateTrip(data, { ...p, days: 7, budget: 0 }, null);
    expect(visits(trip)).toHaveLength(0);
    expect(tripTotals(trip).total).toBe(0);
    expect(trip.days).toHaveLength(7);
    expect(trip.warnings.some(w => w.startsWith("Day"))).toBe(true);
  });
  it("manual unknown-price activities make totals incomplete and cannot add closed stops", () => {
    const empty = generateTrip([], p, null);
    expect(canAddDestination(empty, byId("DUB-014"), 0, data)).toContain(
      "closed"
    );
    const updated = appendDestination(empty, byId("DUB-012"), 0, data);
    expect(tripTotals(updated).complete).toBe(false);
    expect(visits(updated)[0].cost).toBeNull();
    expect(canAddDestination(updated, byId("DUB-012"), 0, data)).toContain(
      "already"
    );
  });
  it("marks variable venue expenses incomplete without generalising a review score", () => {
    const trip = appendDestination(
      generateTrip([], p, null),
      byId("DUB-013"),
      0,
      data
    );
    expect(tripTotals(trip).complete).toBe(false);
    expect(
      scoreDestination(byId("DUB-013"), p, null).factors.find(
        f => f.key === "reviews"
      )!.value
    ).toBeNull();
  });
  it("serialises saved plans with persistent simulated conditions", () => {
    const result = simulateTrip(
      generateTrip(data, p, null),
      "rain",
      data,
      null
    );
    expect(
      tripSchema.parse(JSON.parse(JSON.stringify(result.trip))).conditions
        ?.heavyRain
    ).toBe(true);
  });
  it("keeps generated activities non-overlapping and inside all day windows", () => {
    for (const pace of ["relaxed", "balanced", "packed"] as const)
      for (const days of [1, 3, 7])
        for (const budget of [0, 18, 30, 200])
          for (const transport of [
            "walking",
            "walking-public",
            "cycling",
            "taxi",
          ] as const) {
            const prefs = { ...p, pace, days, budget, transport };
            for (const conditions of [
              {},
              { heavyRain: true },
              { hoursLimit: 3 },
            ]) {
              const trip = generateTrip(data, prefs, null, conditions);
              for (const day of trip.days)
                for (let i = 0; i < day.activities.length; i++) {
                  const a = day.activities[i];
                  expect(a.start).toBeGreaterThanOrEqual(600);
                  const dayEnd =
                    600 +
                    (conditions.hoursLimit ??
                      (pace === "relaxed" ? 5 : pace === "packed" ? 9 : 7)) *
                      60;
                  expect(a.start + a.duration).toBeLessThanOrEqual(
                    Math.min(1200, dayEnd)
                  );
                  if (i)
                    expect(a.start).toBeGreaterThanOrEqual(
                      day.activities[i - 1].start +
                        day.activities[i - 1].duration
                    );
                  if (a.destinationId) {
                    expect(isClosed(byId(a.destinationId), day.date)).toBe(
                      false
                    );
                    const window = openingWindow(
                      byId(a.destinationId),
                      day.date
                    );
                    if (window) {
                      expect(a.start).toBeGreaterThanOrEqual(window[0]);
                      expect(a.start + a.duration).toBeLessThanOrEqual(
                        window[1]
                      );
                    }
                  }
                }
              expect(tripTotals(trip).total).toBeLessThanOrEqual(budget);
              expect(new Set(visits(trip).map(a => a.destinationId)).size).toBe(
                visits(trip).length
              );
            }
          }
  });

  it("retains approved scenario conditions in subsequent adaptations and manual edits", () => {
    const rain = simulateTrip(
      generateTrip(data, p, null),
      "rain",
      data,
      null
    ).trip;
    const budget = simulateTrip(rain, "budget", data, null).trip;
    expect(budget.conditions?.heavyRain).toBe(true);
    expect(
      visits(budget).every(a => byId(a.destinationId!).environment === "indoor")
    ).toBe(true);
    const emptyRain = {
      ...generateTrip([], p, null),
      simulated: true,
      conditions: { heavyRain: true },
    };
    expect(canAddDestination(emptyRain, byId("DUB-001"), 0, data)).toContain(
      "indoor"
    );
    const emptyClosed = {
      ...generateTrip([], p, null),
      simulated: true,
      conditions: { closedId: "DUB-001" },
    };
    expect(canAddDestination(emptyClosed, byId("DUB-001"), 0, data)).toContain(
      "closed"
    );
    const short = {
      ...generateTrip([], p, null),
      simulated: true,
      conditions: { hoursLimit: 1 },
    };
    expect(canAddDestination(short, byId("DUB-001"), 0, data)).toContain(
      "enough time"
    );
  });
  it("suppresses cost-difference claims when the original has unknown expenses", () => {
    const original = appendDestination(
      generateTrip([], p, null),
      byId("DUB-012"),
      0,
      data
    );
    const adapted = simulateTrip(original, "closure", data, null, "DUB-012");
    expect(comparableCostDelta(original, adapted.trip)).toBeNull();
    expect(
      adapted.changes.some(c => c.startsWith("Cost difference unavailable"))
    ).toBe(true);
    expect(
      adapted.changes.some(c => c.startsWith("Estimated cost difference:"))
    ).toBe(false);
  });
  it("advances dates correctly across the end of a month", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});
