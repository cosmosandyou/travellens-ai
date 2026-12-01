export const INTERESTS = [
  { id: "nature", label: "Nature & scenic trails" },
  { id: "beaches", label: "Beaches" },
  { id: "adventure", label: "Adventure" },
  { id: "history", label: "History & heritage" },
  { id: "art", label: "Museums & art" },
  { id: "food", label: "Local food" },
  { id: "photography", label: "Photography" },
  { id: "nightlife", label: "Nightlife" },
  { id: "hidden", label: "Hidden gems" },
  { id: "free", label: "Free attractions" },
] as const;
export type Interest = (typeof INTERESTS)[number]["id"];
export type Transport = "walking-public" | "walking" | "cycling" | "taxi";
export type Pace = "relaxed" | "balanced" | "packed";
export type Scenario = "rain" | "budget" | "closure" | "time";
export interface Preferences {
  city: string;
  date: string;
  days: number;
  budget: number;
  interests: Interest[];
  transport: Transport;
  pace: Pace;
}
export interface Source {
  label: string;
  url: string;
}
export interface OpeningHours {
  weekly: Record<string, [number, number] | null>;
  closedDates: string[];
  note: string;
}
export interface Destination {
  id: string;
  city: string;
  country: string;
  name: string;
  area: string;
  description: string;
  image: string | null;
  imageCredit: string | null;
  imageSource: string | null;
  imageLicense: string | null;
  imageAlt: string | null;
  imageNote: string | null;
  interests: Interest[];
  environment: "indoor" | "outdoor" | "mixed";
  admission: number | null;
  priceType: "free" | "from" | "fixed" | "unavailable";
  priceNote: string;
  durationMinutes: number | null;
  durationStatus: "verified" | "estimated" | "unavailable";
  accessible: boolean | null;
  reviewSentiment: number | null;
  status: "open" | "closed" | "unknown";
  hiddenCandidate: boolean;
  bookingRequired: boolean;
  crowdingCaution: string | null;
  cautions: string[];
  expectation: string | null;
  reality: string | null;
  alternativeId: string | null;
  hours: OpeningHours | null;
  coordinates: { lat: number; lng: number; sourceUrl: string } | null;
  sources: Source[];
  verifiedAt: string | null;
  provenance: "verified" | "pre-researched";
  datasetDate: string | null;
  proposedCategory: string | null;
  variableCosts: boolean;
  reviewNote: string | null;
}
export interface WeatherDay {
  date: string;
  min: number;
  max: number;
  rainProbability: number;
  precipitation: number;
  code: number;
}
export interface Weather {
  days: WeatherDay[];
  checkedAt: string;
  source: "Open-Meteo";
}
export interface Conditions {
  heavyRain?: boolean;
  closedId?: string;
  hoursLimit?: number;
}
export interface Factor {
  key: "interest" | "budget" | "weather" | "reviews" | "accessibility";
  label: string;
  baseWeight: number;
  effectiveWeight: number;
  value: number | null;
  reason: string;
  status: "logic" | "verified" | "live" | "simulated" | "unavailable";
}
export interface Suitability {
  score: number | null;
  classification: string;
  category: string;
  factors: Factor[];
  unavailable: string[];
}
export interface Activity {
  id: string;
  type: "visit" | "meal" | "rest";
  destinationId: string | null;
  title: string;
  start: number;
  duration: number;
  cost: number | null;
  costType:
    | "verified"
    | "pre-researched"
    | "minimum"
    | "estimated"
    | "unavailable";
  variableExpense?: boolean;
  note: string;
}
export interface TripDay {
  date: string;
  activities: Activity[];
}
export interface Trip {
  id: string;
  name: string;
  createdAt: string;
  preferences: Preferences;
  days: TripDay[];
  transportEstimate: number;
  warnings: string[];
  simulated: boolean;
  conditions?: Conditions;
}
export interface ScenarioResult {
  trip: Trip;
  preferences: Preferences;
  conditions: Conditions;
  changes: string[];
  affected: string[];
}
