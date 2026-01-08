import fs from "fs/promises";
import path from "path";
import { TileCoordinate } from "@shared/types";
import { tileKey } from "./coordinates";

/**
 * File storage utilities for tile images
 */

const STORAGE_ROOT = path.join(process.cwd(), "storage");
const TILES_DIR = path.join(STORAGE_ROOT, "tiles");
const TEMP_DIR = path.join(STORAGE_ROOT, "temp");
const DEFAULTS_DIR = path.join(STORAGE_ROOT, "defaults");

/**
 * Ensure storage directories exist
 */
export async function ensureStorageDirectories(): Promise<void> {
  await fs.mkdir(TILES_DIR, { recursive: true });
  await fs.mkdir(TEMP_DIR, { recursive: true });
  await fs.mkdir(DEFAULTS_DIR, { recursive: true });
}

/**
 * Get the file path for a tile
 */
export function getTilePath(coord: TileCoordinate): string {
  const filename = `${tileKey(coord)}.webp`;
  return path.join(TILES_DIR, filename);
}

/**
 * Get the relative path for database storage
 */
export function getTileRelativePath(coord: TileCoordinate): string {
  return `tiles/${tileKey(coord)}.webp`;
}

/**
 * Save a tile image to storage
 */
export async function saveTileImage(coord: TileCoordinate, imageBuffer: Buffer): Promise<string> {
  await ensureStorageDirectories();
  const tilePath = getTilePath(coord);
  await fs.writeFile(tilePath, imageBuffer);
  return getTileRelativePath(coord);
}

/**
 * Load a tile image from storage
 */
export async function loadTileImage(coord: TileCoordinate): Promise<Buffer | null> {
  try {
    const tilePath = getTilePath(coord);
    return await fs.readFile(tilePath);
  } catch (error) {
    return null;
  }
}

/**
 * Delete a tile image from storage
 */
export async function deleteTileImage(coord: TileCoordinate): Promise<void> {
  try {
    const tilePath = getTilePath(coord);
    await fs.unlink(tilePath);
  } catch (error) {
    // Ignore errors if file doesn't exist
  }
}

/**
 * Check if a tile image exists
 */
export async function tileImageExists(coord: TileCoordinate): Promise<boolean> {
  try {
    const tilePath = getTilePath(coord);
    await fs.access(tilePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Save a temporary file
 */
export async function saveTempFile(filename: string, buffer: Buffer): Promise<string> {
  await ensureStorageDirectories();
  const tempPath = path.join(TEMP_DIR, filename);
  await fs.writeFile(tempPath, buffer);
  return tempPath;
}

/**
 * Delete a temporary file
 */
export async function deleteTempFile(filename: string): Promise<void> {
  try {
    const tempPath = path.join(TEMP_DIR, filename);
    await fs.unlink(tempPath);
  } catch {
    // Ignore errors
  }
}

/**
 * Get the default placeholder tile path
 */
export function getDefaultTilePath(): string {
  return path.join(DEFAULTS_DIR, "empty-tile.webp");
}

/**
 * Save the default placeholder tile
 */
export async function saveDefaultTile(imageBuffer: Buffer): Promise<void> {
  await ensureStorageDirectories();
  const defaultPath = getDefaultTilePath();
  await fs.writeFile(defaultPath, imageBuffer);
}

/**
 * Load the default placeholder tile
 */
export async function loadDefaultTile(): Promise<Buffer | null> {
  try {
    const defaultPath = getDefaultTilePath();
    return await fs.readFile(defaultPath);
  } catch {
    return null;
  }
}
