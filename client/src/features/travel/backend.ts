import type { Destination, Trip } from "./types";

async function callTrpc<T>(
  path: string,
  input: unknown,
  method: "GET" | "POST" = "POST"
): Promise<T> {
  const request = { json: input };
  const url =
    method === "GET"
      ? `/api/trpc/${path}?input=${encodeURIComponent(JSON.stringify(request))}`
      : `/api/trpc/${path}`;
  const response = await fetch(url, {
    method,
    ...(method === "POST"
      ? {
          headers: { "content-type": "application/json" },
          body: JSON.stringify(request),
        }
      : {}),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.error) {
    const message =
      payload?.error?.json?.message ??
      payload?.error?.message ??
      "The TravelLens backend could not complete that request.";
    throw new Error(message);
  }
  const data = payload?.result?.data;
  return (data && typeof data === "object" && "json" in data ? data.json : data) as T;
}

export async function createShareLink(trip: Trip, destinations: Destination[]) {
  return callTrpc<{ shareId: string; path: string }>("share.create", {
    trip,
    destinations,
  });
}

export interface SharedTripResponse {
  shareId: string;
  title: string;
  trip: Trip;
  destinations: Destination[];
  createdAt: string;
  updatedAt: string;
  lastCheckedAt: string | null;
  latestCheck: {
    checkedAt: string;
    weather: { checkedAt: string; days: unknown[]; source: string };
    messages: string[];
    affectedIds: string[];
  } | null;
}

export async function getSharedTrip(shareId: string) {
  return callTrpc<SharedTripResponse>("share.get", { shareId }, "GET");
}

export async function checkSharedTrip(shareId: string) {
  return callTrpc<NonNullable<SharedTripResponse["latestCheck"]>>("monitor.check", {
    shareId,
  });
}
