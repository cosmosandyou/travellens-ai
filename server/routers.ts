import { randomBytes } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { fetchServerWeather } from "./_core/weather";
import {
  getLatestTripCheck,
  getSharedTrip,
  insertSharedTrip,
  insertTripCheck,
  markSharedTripChecked,
} from "./db";
import { destinationSchema, tripSchema } from "../client/src/features/travel/data";
import { isClosed, weatherFor } from "../client/src/features/travel/engine";
import type { Destination, Trip } from "../client/src/features/travel/types";

const shareIdSchema = z.string().regex(/^[A-Za-z0-9_-]{24,64}$/, "Invalid share link.");
const sharePayloadSchema = z.object({
  trip: z.unknown(),
  destinations: z.unknown(),
});

function parseSharePayload(input: z.infer<typeof sharePayloadSchema>) {
  const trip = tripSchema.safeParse(input.trip);
  const destinations = z.array(destinationSchema).safeParse(input.destinations);
  if (!trip.success || !destinations.success)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "This itinerary could not be validated for sharing.",
    });
  const tripJson = JSON.stringify(trip.data);
  const destinationsJson = JSON.stringify(destinations.data);
  if (tripJson.length + destinationsJson.length > 450_000)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "This itinerary is too large to share.",
    });
  return { trip: trip.data as Trip, destinations: destinations.data as Destination[], tripJson, destinationsJson };
}

async function readSharedTrip(shareId: string) {
  const stored = await getSharedTrip(shareId);
  if (!stored)
    throw new TRPCError({ code: "NOT_FOUND", message: "Shared itinerary not found." });
  try {
    return {
      shareId: stored.shareId,
      title: stored.title,
      trip: tripSchema.parse(JSON.parse(stored.tripJson)) as Trip,
      destinations: z.array(destinationSchema).parse(JSON.parse(stored.destinationsJson)) as Destination[],
      createdAt: stored.createdAt,
      updatedAt: stored.updatedAt,
      lastCheckedAt: stored.lastCheckedAt,
    };
  } catch {
    throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Shared itinerary data is invalid." });
  }
}

async function readLatestCheck(shareId: string) {
  const check = await getLatestTripCheck(shareId);
  if (!check) return null;
  return {
    checkedAt: check.checkedAt,
    weather: JSON.parse(check.weatherJson),
    messages: JSON.parse(check.messagesJson),
    affectedIds: JSON.parse(check.affectedIdsJson),
  };
}

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  share: router({
    create: publicProcedure.input(sharePayloadSchema).mutation(async ({ input }) => {
      const payload = parseSharePayload(input);
      const shareId = randomBytes(24).toString("base64url");
      await insertSharedTrip({
        shareId,
        title: payload.trip.name,
        tripJson: payload.tripJson,
        destinationsJson: payload.destinationsJson,
      });
      return { shareId, path: `/shared/${shareId}` };
    }),
    get: publicProcedure.input(z.object({ shareId: shareIdSchema })).query(async ({ input }) => {
      const shared = await readSharedTrip(input.shareId);
      return { ...shared, latestCheck: await readLatestCheck(input.shareId) };
    }),
  }),
  monitor: router({
    latest: publicProcedure.input(z.object({ shareId: shareIdSchema })).query(async ({ input }) =>
      readLatestCheck(input.shareId)
    ),
    check: publicProcedure.input(z.object({ shareId: shareIdSchema })).mutation(async ({ input }) => {
      const shared = await readSharedTrip(input.shareId);
      const weather = await fetchServerWeather(shared.trip.preferences.city);
      const messages: string[] = [];
      const affectedIds = new Set<string>();
      for (const day of shared.trip.days) {
        const forecast = weatherFor(weather, day.date);
        const stops = day.activities.filter(a => a.type === "visit");
        if (!forecast) {
          messages.push(`${day.date}: no forecast is available for this date.`);
        } else if (forecast.rainProbability >= 70 || forecast.precipitation >= 5) {
          for (const stop of stops) {
            const destination = shared.destinations.find(d => d.id === stop.destinationId);
            if (destination && destination.environment !== "indoor") {
              affectedIds.add(destination.id);
              messages.push(`${day.date}: ${destination.name} may be affected by rain (${forecast.rainProbability}% chance, ${forecast.precipitation} mm forecast).`);
            }
          }
          if (!stops.length) messages.push(`${day.date}: wet forecast detected; prefer indoor options when planning.`);
        }
        for (const stop of stops) {
          const destination = shared.destinations.find(d => d.id === stop.destinationId);
          if (destination && isClosed(destination, day.date)) {
            affectedIds.add(destination.id);
            messages.push(`${destination.name} is reported closed in the shared itinerary data for ${day.date}.`);
          }
        }
      }
      if (!messages.length) messages.push("No wet-weather thresholds or reported closures detected for the shared itinerary dates.");
      const checkedAt = new Date();
      const affected = [...affectedIds];
      await insertTripCheck({
        shareId: input.shareId,
        checkedAt,
        weatherJson: JSON.stringify(weather),
        messagesJson: JSON.stringify(messages),
        affectedIdsJson: JSON.stringify(affected),
      });
      await markSharedTripChecked(input.shareId, checkedAt);
      return { checkedAt, weather, messages, affectedIds: affected };
    }),
  }),
});

export type AppRouter = typeof appRouter;
