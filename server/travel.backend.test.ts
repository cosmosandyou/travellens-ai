import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSharedTrip: vi.fn(),
  insertSharedTrip: vi.fn(),
  getLatestTripCheck: vi.fn(),
  insertTripCheck: vi.fn(),
  markSharedTripChecked: vi.fn(),
  fetchServerWeather: vi.fn(),
}));

vi.mock("./db", () => mocks);
vi.mock("./_core/weather", () => ({
  fetchServerWeather: mocks.fetchServerWeather,
}));

import { appRouter } from "./routers";

const destination = {
  id: "DUB-TEST",
  city: "Dublin",
  country: "Ireland",
  name: "Test Outdoor Stop",
  area: "Dublin",
  description: "A test destination for backend coverage.",
  image: null,
  imageCredit: null,
  imageSource: null,
  imageLicense: null,
  imageAlt: null,
  imageNote: null,
  interests: ["nature"],
  environment: "outdoor",
  admission: 0,
  priceType: "free",
  priceNote: "Free.",
  durationMinutes: 60,
  durationStatus: "estimated",
  accessible: null,
  reviewSentiment: null,
  status: "open",
  hiddenCandidate: false,
  bookingRequired: false,
  crowdingCaution: null,
  cautions: [],
  expectation: null,
  reality: null,
  alternativeId: null,
  hours: null,
  coordinates: null,
  sources: [],
  verifiedAt: null,
  provenance: "pre-researched",
  datasetDate: "2026-12-01",
  proposedCategory: null,
  variableCosts: false,
  reviewNote: null,
};

const trip = {
  id: "backend-test-trip",
  name: "Backend test trip",
  createdAt: "2026-12-01T12:00:00.000Z",
  preferences: {
    city: "Dublin",
    date: "2026-12-02",
    days: 1,
    budget: 50,
    interests: ["nature"],
    transport: "walking-public",
    pace: "balanced",
  },
  days: [
    {
      date: "2026-12-02",
      activities: [
        {
          id: "activity-1",
          type: "visit",
          destinationId: "DUB-TEST",
          title: "Test Outdoor Stop",
          start: 600,
          duration: 60,
          cost: 0,
          costType: "pre-researched",
          note: "Test activity.",
        },
      ],
    },
  ],
  transportEstimate: 5,
  warnings: [],
  simulated: false,
};

const stored = {
  shareId: "A".repeat(24),
  title: trip.name,
  tripJson: JSON.stringify(trip),
  destinationsJson: JSON.stringify([destination]),
  createdAt: new Date("2026-12-01T12:00:00.000Z"),
  updatedAt: new Date("2026-12-01T12:00:00.000Z"),
  lastCheckedAt: null,
};

function caller() {
  return appRouter.createCaller({
    req: {} as never,
    res: {} as never,
    user: null,
  });
}

describe("anonymous itinerary backend", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getLatestTripCheck.mockResolvedValue(undefined);
    mocks.insertSharedTrip.mockResolvedValue(undefined);
    mocks.insertTripCheck.mockResolvedValue(undefined);
    mocks.markSharedTripChecked.mockResolvedValue(undefined);
  });

  it("validates and persists a share payload, then retrieves it by token", async () => {
    const result = await caller().share.create({ trip, destinations: [destination] });

    expect(result.path).toMatch(/^\/shared\/[A-Za-z0-9_-]{32}$/);
    expect(mocks.insertSharedTrip).toHaveBeenCalledOnce();
    const insert = mocks.insertSharedTrip.mock.calls[0][0];
    expect(insert.title).toBe(trip.name);
    expect(JSON.parse(insert.tripJson)).toMatchObject({ id: trip.id });

    mocks.getSharedTrip.mockResolvedValue({ ...stored, shareId: result.shareId });
    const retrieved = await caller().share.get({ shareId: result.shareId });
    expect(retrieved.shareId).toBe(result.shareId);
    expect(retrieved.trip.days[0].activities[0].title).toBe("Test Outdoor Stop");
  });

  it("rejects malformed share tokens and invalid trip payloads", async () => {
    await expect(caller().share.get({ shareId: "not-valid" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    await expect(caller().share.create({ trip: {}, destinations: [] })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("checks server weather on demand and records affected outdoor stops", async () => {
    mocks.getSharedTrip.mockResolvedValue(stored);
    mocks.fetchServerWeather.mockResolvedValue({
      days: [
        {
          date: "2026-12-02",
          min: 5,
          max: 9,
          rainProbability: 90,
          precipitation: 8,
          code: 63,
        },
      ],
      checkedAt: "2026-12-01T12:00:00.000Z",
      source: "Open-Meteo",
    });

    const result = await caller().monitor.check({ shareId: stored.shareId });

    expect(result.affectedIds).toEqual([destination.id]);
    expect(result.messages[0]).toContain("may be affected by rain");
    expect(mocks.insertTripCheck).toHaveBeenCalledOnce();
    expect(mocks.markSharedTripChecked).toHaveBeenCalledWith(
      stored.shareId,
      expect.any(Date)
    );
  });
});
