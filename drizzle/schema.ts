import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const sharedTrips = mysqlTable("shared_trips", {
  shareId: varchar("shareId", { length: 64 }).primaryKey(),
  title: varchar("title", { length: 180 }).notNull(),
  tripJson: text("tripJson").notNull(),
  destinationsJson: text("destinationsJson").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastCheckedAt: timestamp("lastCheckedAt"),
});

export type SharedTrip = typeof sharedTrips.$inferSelect;
export type InsertSharedTrip = typeof sharedTrips.$inferInsert;

export const tripChecks = mysqlTable("trip_checks", {
  id: int("id").autoincrement().primaryKey(),
  shareId: varchar("shareId", { length: 64 }).notNull(),
  checkedAt: timestamp("checkedAt").defaultNow().notNull(),
  weatherJson: text("weatherJson").notNull(),
  messagesJson: text("messagesJson").notNull(),
  affectedIdsJson: text("affectedIdsJson").notNull(),
});

export type TripCheck = typeof tripChecks.$inferSelect;
export type InsertTripCheck = typeof tripChecks.$inferInsert;
