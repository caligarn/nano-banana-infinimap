import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, unique } from "drizzle-orm/mysql-core";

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

/**
 * Tiles table stores metadata for each tile in the infinite canvas.
 * Each tile is uniquely identified by its z (zoom), x, y coordinates.
 */
export const tiles = mysqlTable("tiles", {
  id: int("id").autoincrement().primaryKey(),
  /** Zoom level (0-8) */
  z: int("z").notNull(),
  /** Horizontal tile position */
  x: int("x").notNull(),
  /** Vertical tile position */
  y: int("y").notNull(),
  /** Current tile status */
  status: mysqlEnum("status", ["EMPTY", "PENDING", "READY"]).default("EMPTY").notNull(),
  /** User prompt used to generate this tile */
  prompt: text("prompt"),
  /** Style preset used for generation */
  stylePreset: varchar("stylePreset", { length: 64 }),
  /** Path to the tile image in storage */
  imagePath: varchar("imagePath", { length: 512 }),
  /** Random seed for reproducibility */
  seed: varchar("seed", { length: 64 }),
  /** Content hash for change detection */
  contentHash: varchar("contentHash", { length: 64 }),
  /** Version number incremented on regeneration */
  contentVersion: int("contentVersion").default(1).notNull(),
  /** User who created this tile */
  userId: int("userId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  // Ensure each coordinate is unique
  uniqueCoordinate: unique().on(table.z, table.x, table.y),
}));

export type Tile = typeof tiles.$inferSelect;
export type InsertTile = typeof tiles.$inferInsert;

/**
 * Generation queue tracks async tile generation jobs.
 */
export const generationQueue = mysqlTable("generationQueue", {
  id: int("id").autoincrement().primaryKey(),
  /** Reference to the tile being generated */
  tileId: int("tileId").notNull(),
  /** Current job status */
  status: mysqlEnum("status", ["PENDING", "PROCESSING", "COMPLETED", "FAILED"]).default("PENDING").notNull(),
  /** Error message if generation failed */
  errorMessage: text("errorMessage"),
  /** Number of retry attempts */
  retryCount: int("retryCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
});

export type GenerationJob = typeof generationQueue.$inferSelect;
export type InsertGenerationJob = typeof generationQueue.$inferInsert;
