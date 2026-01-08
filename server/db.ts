import { eq, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, tiles, InsertTile, Tile, generationQueue, InsertGenerationJob } from "../drizzle/schema";
import { ENV } from './_core/env';
import { TileCoordinate } from "@shared/types";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============================================================================
// Tile Management Functions
// ============================================================================

/**
 * Get a tile by its coordinates
 */
export async function getTile(coord: TileCoordinate): Promise<Tile | null> {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(tiles)
    .where(and(eq(tiles.z, coord.z), eq(tiles.x, coord.x), eq(tiles.y, coord.y)))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

/**
 * Get multiple tiles by coordinates
 */
export async function getTiles(coords: TileCoordinate[]): Promise<Tile[]> {
  const db = await getDb();
  if (!db) return [];

  const results: Tile[] = [];
  for (const coord of coords) {
    const tile = await getTile(coord);
    if (tile) results.push(tile);
  }
  return results;
}

/**
 * Create or update a tile
 */
export async function upsertTile(tile: InsertTile): Promise<Tile> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getTile({ z: tile.z, x: tile.x, y: tile.y });

  if (existing) {
    // Update existing tile
    const updateData: Partial<InsertTile> = {
      status: tile.status ?? existing.status,
      prompt: tile.prompt ?? existing.prompt,
      stylePreset: tile.stylePreset ?? existing.stylePreset,
      imagePath: tile.imagePath ?? existing.imagePath,
      seed: tile.seed ?? existing.seed,
      contentHash: tile.contentHash ?? existing.contentHash,
      contentVersion: tile.contentVersion ?? existing.contentVersion,
      userId: tile.userId ?? existing.userId,
    };

    await db
      .update(tiles)
      .set(updateData)
      .where(and(eq(tiles.z, tile.z), eq(tiles.x, tile.x), eq(tiles.y, tile.y)));

    return (await getTile({ z: tile.z, x: tile.x, y: tile.y }))!;
  } else {
    // Insert new tile
    await db.insert(tiles).values(tile);
    return (await getTile({ z: tile.z, x: tile.x, y: tile.y }))!;
  }
}

/**
 * Update tile status
 */
export async function updateTileStatus(
  coord: TileCoordinate,
  status: "EMPTY" | "PENDING" | "READY"
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .update(tiles)
    .set({ status })
    .where(and(eq(tiles.z, coord.z), eq(tiles.x, coord.x), eq(tiles.y, coord.y)));
}

/**
 * Delete a tile
 */
export async function deleteTile(coord: TileCoordinate): Promise<void> {
  const db = await getDb();
  if (!db) return;

  await db
    .delete(tiles)
    .where(and(eq(tiles.z, coord.z), eq(tiles.x, coord.x), eq(tiles.y, coord.y)));
}

/**
 * Get all tiles in a specific region
 */
export async function getTilesInRegion(
  z: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
): Promise<Tile[]> {
  const db = await getDb();
  if (!db) return [];

  // For simplicity, fetch all and filter (can be optimized with proper SQL)
  const allTiles = await db.select().from(tiles).where(eq(tiles.z, z));

  return allTiles.filter(
    (tile) => tile.x >= minX && tile.x <= maxX && tile.y >= minY && tile.y <= maxY
  );
}

// ============================================================================
// Generation Queue Functions
// ============================================================================

/**
 * Create a generation job
 */
export async function createGenerationJob(tileId: number): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(generationQueue).values({
    tileId,
    status: "PENDING",
    retryCount: 0,
  });

  return Number(result[0].insertId);
}

/**
 * Update generation job status
 */
export async function updateGenerationJobStatus(
  jobId: number,
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED",
  errorMessage?: string
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  const updateData: any = { status };

  if (status === "PROCESSING") {
    updateData.startedAt = new Date();
  } else if (status === "COMPLETED" || status === "FAILED") {
    updateData.completedAt = new Date();
  }

  if (errorMessage) {
    updateData.errorMessage = errorMessage;
  }

  await db.update(generationQueue).set(updateData).where(eq(generationQueue.id, jobId));
}
