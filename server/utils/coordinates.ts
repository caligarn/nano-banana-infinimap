import { TileCoordinate, TILE_SIZE } from "@shared/types";

/**
 * Coordinate system utilities for tile management
 */

/**
 * Get the parent tile coordinate (one zoom level up)
 */
export function getParentTile(coord: TileCoordinate): TileCoordinate {
  return {
    z: coord.z - 1,
    x: Math.floor(coord.x / 2),
    y: Math.floor(coord.y / 2),
  };
}

/**
 * Get the four child tiles (one zoom level down)
 */
export function getChildTiles(coord: TileCoordinate): TileCoordinate[] {
  const zc = coord.z + 1;
  return [
    { z: zc, x: coord.x * 2, y: coord.y * 2 },
    { z: zc, x: coord.x * 2 + 1, y: coord.y * 2 },
    { z: zc, x: coord.x * 2, y: coord.y * 2 + 1 },
    { z: zc, x: coord.x * 2 + 1, y: coord.y * 2 + 1 },
  ];
}

/**
 * Get the 3x3 grid of neighbors (including center tile)
 */
export function getNeighborGrid(coord: TileCoordinate): TileCoordinate[] {
  const neighbors: TileCoordinate[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      neighbors.push({
        z: coord.z,
        x: coord.x + dx,
        y: coord.y + dy,
      });
    }
  }
  return neighbors;
}

/**
 * Get the 8 surrounding neighbors (excluding center)
 */
export function getSurroundingNeighbors(coord: TileCoordinate): TileCoordinate[] {
  const neighbors: TileCoordinate[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue; // Skip center
      neighbors.push({
        z: coord.z,
        x: coord.x + dx,
        y: coord.y + dy,
      });
    }
  }
  return neighbors;
}

/**
 * Convert world pixel coordinates to tile coordinates
 */
export function worldToTile(worldX: number, worldY: number, zoom: number): TileCoordinate {
  const scale = Math.pow(2, zoom);
  return {
    z: zoom,
    x: Math.floor(worldX / (TILE_SIZE * scale)),
    y: Math.floor(worldY / (TILE_SIZE * scale)),
  };
}

/**
 * Convert tile coordinates to world pixel coordinates (top-left corner)
 */
export function tileToWorld(coord: TileCoordinate): { x: number; y: number } {
  const scale = Math.pow(2, coord.z);
  return {
    x: coord.x * TILE_SIZE * scale,
    y: coord.y * TILE_SIZE * scale,
  };
}

/**
 * Generate a unique key for a tile coordinate
 */
export function tileKey(coord: TileCoordinate): string {
  return `${coord.z}_${coord.x}_${coord.y}`;
}

/**
 * Parse a tile key back to coordinates
 */
export function parseTileKey(key: string): TileCoordinate | null {
  const parts = key.split("_");
  if (parts.length !== 3) return null;
  const [z, x, y] = parts.map(Number);
  if (isNaN(z) || isNaN(x) || isNaN(y)) return null;
  return { z, x, y };
}

/**
 * Check if two coordinates are equal
 */
export function coordsEqual(a: TileCoordinate, b: TileCoordinate): boolean {
  return a.z === b.z && a.x === b.x && a.y === b.y;
}

/**
 * Check if coordinates are within valid bounds
 */
export function isValidCoordinate(coord: TileCoordinate): boolean {
  if (coord.z < 0 || coord.z > 8) return false;
  const maxTiles = Math.pow(2, coord.z);
  return coord.x >= 0 && coord.x < maxTiles && coord.y >= 0 && coord.y < maxTiles;
}
